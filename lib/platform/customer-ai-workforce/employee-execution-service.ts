import { randomUUID } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import {
  customerAiUsagePeriodKey,
  isCustomerAiExecutionEnabled,
} from '@/config/customer-ai-workforce'
import { prisma } from '@/lib/db'
import { invokeRegisteredToolRead } from '@/lib/platform/ai-tools/tool-runtime'
import { createPrismaOrchestrationPort } from '@/lib/platform/ai-workforce-execution/prisma-orchestration-port'
import { denyBillingGroupSiblingCustomerAiAccess } from '@/lib/platform/customer-ai-workforce/account-isolation'
import { commitCustomerAiModelUsageBudget } from '@/lib/platform/customer-ai-workforce/execution-budget'
import { buildCustomerAiExecutionRequestFingerprint } from '@/lib/platform/customer-ai-workforce/execution-fingerprint'
import { authorizeCustomerAiToolCall } from '@/lib/platform/customer-ai-workforce/execution-gateway'
import { runProviderNeutralModelInference } from '@/lib/platform/customer-ai-workforce/model-inference'
import { detectCustomerAiPromptInjection } from '@/lib/platform/customer-ai-workforce/pilot-prep-gates'
import { buildRetrievalResult } from '@/lib/platform/customer-ai-workforce/retrieval-contract'
import type { CustomerAiStore } from '@/lib/platform/customer-ai-workforce/store'
import type { CustomerAiResult } from '@/lib/platform/customer-ai-workforce/types'
import { maybeEnqueueCustomerAiEmployeeExecution } from '@/lib/platform/customer-ai-workforce/employee-execution-workflow'
import { prismaCustomerAiStore } from '@/lib/platform/customer-ai-workforce/prisma-store'
import type { HandlerExecutionContext, HandlerExecutionResult } from '@/lib/platform/workflow/types'

const EXECUTION_LEASE_MS = 120_000
const DEFAULT_ACCOUNT_HARD_CEILING_SUBUNITS = 50_000
const DEFAULT_EMPLOYEE_TOKEN_CEILING = 10_000

export type RunCustomerAiEmployeeTaskInput = {
  customerAccountId: string
  employeeId: string
  managedSiteId?: string | null
  actorUserId: string
  taskKind: 'TOOL_READ' | 'KNOWLEDGE_RETRIEVAL' | 'STRUCTURED_PREP' | 'MODEL_INFERENCE'
  toolKey?: string
  idempotencyKey: string
  locale?: string
  untrustedPrompt?: string
  approvalId?: string | null
  inputPayload?: Record<string, unknown>
  billingGroupSiblingAccounts?: Map<string, string[]>
  operatingMemberships?: Array<{ userId: string; customerAccountId: string }>
}

export type CustomerAiExecutionOutcome = {
  executionId: string
  publicId: string
  status: string
  provenanceKind:
    | 'EXECUTION_DISABLED'
    | 'DETERMINISTIC_TEMPLATE'
    | 'SERVER_QUERY'
    | 'SYNTHETIC_TEST'
    | 'MOCK_INFERENCE'
    | 'PROVIDER_BLOCKED'
  output: Record<string, unknown>
  liveInference: false
  externalEffects: false
  replayed?: boolean
}

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

function resolveServerDataClassification(input: RunCustomerAiEmployeeTaskInput): string {
  const client = input.inputPayload?.dataClassification
  if (typeof client === 'string') return client
  return 'GENERAL_BUSINESS'
}

async function assertManagedSiteForAccount(customerAccountId: string, managedSiteId: string | null | undefined) {
  if (!managedSiteId) return { ok: true as const }
  const site = await prisma.managedSite.findFirst({
    where: { id: managedSiteId, customerAccountId },
    select: { id: true },
  })
  if (!site) return { ok: false as const, code: 'NOT_FOUND', message: 'Managed site not found for account' }
  return { ok: true as const }
}

async function assertAccountNotPaused(customerAccountId: string) {
  const paused = await createPrismaOrchestrationPort().isAccountPaused(customerAccountId)
  if (paused) return { ok: false as const, code: 'EXECUTION_DISABLED', message: 'Account workforce preparation is paused' }
  return { ok: true as const }
}

async function failExecution(
  recordId: string,
  leaseToken: string,
  failureClass: string,
  status: 'FAILED' | 'CANCELLED' = 'FAILED',
) {
  await prisma.customerAiExecutionRecord.updateMany({
    where: { id: recordId, leaseToken, status: { in: ['QUEUED', 'RUNNING'] } },
    data: { status, failureClass, completedAt: new Date(), leaseToken: null, leaseExpiresAt: null },
  })
}

async function completeExecution(
  recordId: string,
  leaseToken: string,
  data: {
    status: 'SUCCEEDED' | 'FAILED' | 'RECONCILIATION_REQUIRED'
    provenanceKind: string
    outputJson: Prisma.InputJsonValue
    failureClass?: string
  },
) {
  await prisma.customerAiExecutionRecord.updateMany({
    where: {
      id: recordId,
      leaseToken,
      status: 'RUNNING',
    },
    data: {
      status: data.status,
      provenanceKind: data.provenanceKind,
      outputJson: data.outputJson,
      failureClass: data.failureClass ?? null,
      completedAt: new Date(),
      leaseToken: null,
      leaseExpiresAt: null,
    },
  })
}

export async function runCustomerAiEmployeeTask(
  store: CustomerAiStore,
  input: RunCustomerAiEmployeeTaskInput,
): Promise<CustomerAiResult<CustomerAiExecutionOutcome>> {
  if (input.untrustedPrompt) {
    const injection = detectCustomerAiPromptInjection(input.untrustedPrompt)
    if (injection) return { ok: false, error: 'POLICY_BLOCKED', message: injection }
  }

  const serverClassification = resolveServerDataClassification(input)
  if (serverClassification === 'PHI' || serverClassification === 'REGULATED_HEALTHCARE') {
    return { ok: false, error: 'POLICY_BLOCKED', message: 'Healthcare boundary' }
  }

  const employee = await store.findEmployeeById(input.employeeId)
  if (!employee || employee.customerAccountId !== input.customerAccountId) {
    return { ok: false, error: 'TENANT_MISMATCH', message: 'Employee scope mismatch' }
  }
  if (employee.emergencyPaused || employee.status !== 'ACTIVE') {
    return { ok: false, error: 'EXECUTION_DISABLED', message: 'Employee not active' }
  }

  const pause = await assertAccountNotPaused(input.customerAccountId)
  if (!pause.ok) return { ok: false, error: 'EXECUTION_DISABLED', message: pause.message }

  const site = await assertManagedSiteForAccount(input.customerAccountId, input.managedSiteId)
  if (!site.ok) return { ok: false, error: 'NOT_FOUND', message: site.message }

  if (input.operatingMemberships && input.billingGroupSiblingAccounts) {
    const operating = input.operatingMemberships.some(
      (m) => m.userId === input.actorUserId && m.customerAccountId === input.customerAccountId,
    )
    if (!operating) {
      return { ok: false, error: 'FORBIDDEN', message: 'Actor not authorized for account execution' }
    }
  }

  const requestFingerprint = buildCustomerAiExecutionRequestFingerprint(input, serverClassification)
  const existing = await prisma.customerAiExecutionRecord.findUnique({
    where: {
      customerAccountId_idempotencyKey: {
        customerAccountId: input.customerAccountId,
        idempotencyKey: input.idempotencyKey,
      },
    },
  })
  if (existing) {
    if (existing.requestFingerprint !== requestFingerprint) {
      return { ok: false, error: 'VALIDATION', message: 'Idempotency key reused with different request' }
    }
    return {
      ok: true,
      value: {
        executionId: existing.id,
        publicId: existing.publicId,
        status: existing.status,
        provenanceKind: existing.provenanceKind as CustomerAiExecutionOutcome['provenanceKind'],
        output: (existing.outputJson ?? {}) as Record<string, unknown>,
        liveInference: false,
        externalEffects: false,
        replayed: true,
      },
    }
  }

  const publicId = `cai_exec_${randomUUID().replace(/-/g, '').slice(0, 16)}`
  const leaseToken = randomUUID()
  const leaseExpiresAt = new Date(Date.now() + EXECUTION_LEASE_MS)

  let recordId: string
  try {
    const created = await prisma.customerAiExecutionRecord.create({
      data: {
        publicId,
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        managedSiteId: input.managedSiteId ?? null,
        taskKind: input.taskKind,
        toolKey: input.toolKey ?? null,
        status: 'QUEUED',
        idempotencyKey: input.idempotencyKey,
        requestFingerprint,
        inputJson: {
          ...(input.inputPayload ?? {}),
          serverDataClassification: serverClassification,
        } as Prisma.InputJsonValue,
        provenanceKind: 'EXECUTION_DISABLED',
        leaseOwner: input.actorUserId,
        leaseToken,
        leaseExpiresAt,
      },
    })
    recordId = created.id
  } catch (error) {
    if (!isP2002(error)) throw error
    const raced = await prisma.customerAiExecutionRecord.findUnique({
      where: {
        customerAccountId_idempotencyKey: {
          customerAccountId: input.customerAccountId,
          idempotencyKey: input.idempotencyKey,
        },
      },
    })
    if (raced && raced.requestFingerprint === requestFingerprint) {
      return {
        ok: true,
        value: {
          executionId: raced.id,
          publicId: raced.publicId,
          status: raced.status,
          provenanceKind: raced.provenanceKind as CustomerAiExecutionOutcome['provenanceKind'],
          output: (raced.outputJson ?? {}) as Record<string, unknown>,
          liveInference: false,
          externalEffects: false,
          replayed: true,
        },
      }
    }
    return { ok: false, error: 'VALIDATION', message: 'Idempotency conflict' }
  }

  const enqueue = await maybeEnqueueCustomerAiEmployeeExecution({
    executionRecordId: recordId,
    customerAccountId: input.customerAccountId,
    employeeId: input.employeeId,
    managedSiteId: input.managedSiteId,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint,
  })
  if (enqueue.queued) {
    return {
      ok: true,
      value: {
        executionId: recordId,
        publicId,
        status: 'QUEUED',
        provenanceKind: 'EXECUTION_DISABLED',
        output: { workflowJobId: enqueue.workflowJobId, workflow: 'CUSTOMER_AI_EMPLOYEE_EXECUTE' },
        liveInference: false,
        externalEffects: false,
      },
    }
  }

  const claimed = await prisma.customerAiExecutionRecord.updateMany({
    where: {
      id: recordId,
      status: 'QUEUED',
      leaseToken,
      leaseExpiresAt: { gt: new Date() },
    },
    data: { status: 'RUNNING', claimedAt: new Date() },
  })
  if (claimed.count !== 1) {
    return { ok: false, error: 'VALIDATION', message: 'Execution claim failed' }
  }

  return executeClaimedCustomerAiEmployeeTask(store, input, {
    recordId,
    publicId,
    leaseToken,
    requestFingerprint,
  })
}

export async function executeClaimedCustomerAiEmployeeTask(
  store: CustomerAiStore,
  input: RunCustomerAiEmployeeTaskInput,
  execution: { recordId: string; publicId: string; leaseToken: string; requestFingerprint: string },
): Promise<CustomerAiResult<CustomerAiExecutionOutcome>> {
  const { recordId, publicId, leaseToken, requestFingerprint } = execution

  if (!isCustomerAiExecutionEnabled()) {
    const output =
      input.taskKind === 'KNOWLEDGE_RETRIEVAL'
        ? buildRetrievalResult({
            accountId: input.customerAccountId,
            employeeId: input.employeeId,
            locale: input.locale ?? 'en',
            chunks: [],
          })
        : {
            taskKind: input.taskKind,
            message: 'AI execution remains disabled; preparation-only outcome persisted',
            synthesis: 'DETERMINISTIC_TEMPLATE' as const,
          }
    await completeExecution(recordId, leaseToken, {
      status: 'SUCCEEDED',
      provenanceKind: 'EXECUTION_DISABLED',
      outputJson: output as Prisma.InputJsonValue,
    })
    return {
      ok: true,
      value: {
        executionId: recordId,
        publicId,
        status: 'SUCCEEDED',
        provenanceKind: 'EXECUTION_DISABLED',
        output,
        liveInference: false,
        externalEffects: false,
      },
    }
  }

  if (input.taskKind === 'MODEL_INFERENCE' || input.taskKind === 'STRUCTURED_PREP') {
    const inference = runProviderNeutralModelInference({
      taskKind: input.taskKind,
      locale: input.locale ?? 'en',
      promptExcerpt: input.untrustedPrompt?.slice(0, 200),
    })
    if (!inference.ok) {
      const provenanceKind = inference.kind === 'BLOCKED' ? 'PROVIDER_BLOCKED' : 'EXECUTION_DISABLED'
      await completeExecution(recordId, leaseToken, {
        status: inference.kind === 'BLOCKED' ? 'FAILED' : 'SUCCEEDED',
        provenanceKind,
        outputJson: { message: inference.message, synthesis: provenanceKind },
        failureClass: inference.kind === 'BLOCKED' ? inference.code : undefined,
      })
      if (inference.kind === 'BLOCKED') {
        return { ok: false, error: 'EXECUTION_DISABLED', message: inference.message }
      }
      return {
        ok: true,
        value: {
          executionId: recordId,
          publicId,
          status: 'SUCCEEDED',
          provenanceKind: 'EXECUTION_DISABLED',
          output: { message: inference.message },
          liveInference: false,
          externalEffects: false,
        },
      }
    }
    const budget = await prisma.$transaction((tx) =>
      commitCustomerAiModelUsageBudget(tx, {
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        idempotencyKey: input.idempotencyKey,
        requestFingerprint,
        tokenSubunits: inference.tokensAttributed,
        accountHardCeilingSubunits: DEFAULT_ACCOUNT_HARD_CEILING_SUBUNITS,
        employeeHardCeilingSubunits: DEFAULT_EMPLOYEE_TOKEN_CEILING,
      }),
    )
    if (!budget.ok) {
      await failExecution(recordId, leaseToken, budget.code)
      return { ok: false, error: 'POLICY_BLOCKED', message: budget.message }
    }
    await completeExecution(recordId, leaseToken, {
      status: 'SUCCEEDED',
      provenanceKind: 'MOCK_INFERENCE',
      outputJson: inference.structuredOutput as Prisma.InputJsonValue,
    })
    return {
      ok: true,
      value: {
        executionId: recordId,
        publicId,
        status: 'SUCCEEDED',
        provenanceKind: 'MOCK_INFERENCE',
        output: inference.structuredOutput,
        liveInference: false,
        externalEffects: false,
      },
    }
  }

  if (input.toolKey) {
    const toolAuth = await authorizeCustomerAiToolCall(store, {
      employeeId: input.employeeId,
      customerAccountId: input.customerAccountId,
      toolKey: input.toolKey,
      accessMode: 'READ',
    })
    if (!toolAuth.ok) {
      await failExecution(recordId, leaseToken, toolAuth.error)
      return toolAuth
    }

    const grants = await prisma.agentToolGrant.findMany({
      where: { customerAccountId: input.customerAccountId, actorId: input.actorUserId },
    })
    const toolResult = await invokeRegisteredToolRead(prisma, {
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId,
      actorId: input.actorUserId,
      actorType: 'USER',
      toolKey: input.toolKey,
      requestId: recordId,
      approvalId: input.approvalId,
      inputHash: requestFingerprint,
      grants: grants.map((g) => ({
        actorId: g.actorId,
        actorType: g.actorType as 'USER' | 'AGENT',
        customerAccountId: g.customerAccountId,
        managedSiteId: g.managedSiteId ?? undefined,
        toolKey: g.toolKey,
        approvalRequired: g.approvalRequired,
        expiresAt: g.expiresAt,
      })),
      employeeId: input.employeeId,
      customerAiStore: store,
    })
    if (!toolResult.ok) {
      await failExecution(recordId, leaseToken, toolResult.code)
      return { ok: false, error: 'FORBIDDEN', message: toolResult.message }
    }

    const provenanceKind = toolResult.data.synthesis === 'SERVER_QUERY' ? 'SERVER_QUERY' : 'DETERMINISTIC_TEMPLATE'
    await completeExecution(recordId, leaseToken, {
      status: 'SUCCEEDED',
      provenanceKind,
      outputJson: toolResult.data as Prisma.InputJsonValue,
    })
    return {
      ok: true,
      value: {
        executionId: recordId,
        publicId,
        status: 'SUCCEEDED',
        provenanceKind,
        output: toolResult.data,
        liveInference: false,
        externalEffects: false,
      },
    }
  }

  await completeExecution(recordId, leaseToken, {
    status: 'SUCCEEDED',
    provenanceKind: 'DETERMINISTIC_TEMPLATE',
    outputJson: { message: 'No tool requested', synthesis: 'DETERMINISTIC_TEMPLATE' },
  })
  return {
    ok: true,
    value: {
      executionId: recordId,
      publicId,
      status: 'SUCCEEDED',
      provenanceKind: 'DETERMINISTIC_TEMPLATE',
      output: { synthesis: 'DETERMINISTIC_TEMPLATE' },
      liveInference: false,
      externalEffects: false,
    },
  }
}

export async function runCustomerAiEmployeeExecutionWorkflow(
  ctx: HandlerExecutionContext,
  payload: Record<string, unknown>,
): Promise<HandlerExecutionResult> {
  const executionRecordId = typeof payload.executionRecordId === 'string' ? payload.executionRecordId : null
  if (!executionRecordId) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'MISSING_EXECUTION_RECORD' }
  }
  const record = await prisma.customerAiExecutionRecord.findUnique({ where: { id: executionRecordId } })
  if (!record) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'EXECUTION_NOT_FOUND' }
  }
  if (ctx.job.customerAccountId && ctx.job.customerAccountId !== record.customerAccountId) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'TENANT_MISMATCH' }
  }
  if (record.status === 'SUCCEEDED' || record.status === 'FAILED' || record.status === 'CANCELLED') {
    return { outcome: 'COMPLETED', resultRef: `execution_terminal:${record.id}` }
  }
  if (record.status === 'RECONCILIATION_REQUIRED') {
    return { outcome: 'RETRY', errorClass: 'TRANSIENT', errorCode: 'RECONCILIATION_REQUIRED', retryAfterMs: 15_000 }
  }

  const workerLeaseExpiresAt = new Date(Date.now() + EXECUTION_LEASE_MS)
  if (record.status === 'QUEUED') {
    const claimed = await prisma.customerAiExecutionRecord.updateMany({
      where: {
        id: record.id,
        status: 'QUEUED',
        leaseExpiresAt: { gt: new Date() },
      },
      data: {
        status: 'RUNNING',
        leaseToken: ctx.leaseToken,
        leaseOwner: ctx.workerId,
        leaseExpiresAt: workerLeaseExpiresAt,
        claimedAt: new Date(),
      },
    })
    if (claimed.count !== 1) {
      return { outcome: 'RETRY', errorClass: 'TRANSIENT', errorCode: 'CLAIM_RACE', retryAfterMs: 5_000 }
    }
  } else if (record.status === 'RUNNING') {
    if (record.leaseToken !== ctx.leaseToken) {
      return { outcome: 'RETRY', errorClass: 'TRANSIENT', errorCode: 'LEASE_MISMATCH', retryAfterMs: 5_000 }
    }
    if (!record.leaseExpiresAt || record.leaseExpiresAt < new Date()) {
      return { outcome: 'RETRY', errorClass: 'TRANSIENT', errorCode: 'LEASE_EXPIRED', retryAfterMs: 5_000 }
    }
  } else {
    return { outcome: 'RETRY', errorClass: 'TRANSIENT', errorCode: 'UNEXPECTED_STATUS', retryAfterMs: 5_000 }
  }

  const inputJson = (record.inputJson ?? {}) as Record<string, unknown>
  const actorUserId = record.leaseOwner ?? ctx.workerId
  const taskInput: RunCustomerAiEmployeeTaskInput = {
    customerAccountId: record.customerAccountId,
    employeeId: record.employeeId,
    managedSiteId: record.managedSiteId,
    actorUserId,
    taskKind: record.taskKind as RunCustomerAiEmployeeTaskInput['taskKind'],
    toolKey: record.toolKey ?? undefined,
    idempotencyKey: record.idempotencyKey,
    locale: typeof inputJson.locale === 'string' ? inputJson.locale : 'en',
    untrustedPrompt: typeof inputJson.untrustedPrompt === 'string' ? inputJson.untrustedPrompt : undefined,
    approvalId: typeof inputJson.approvalId === 'string' ? inputJson.approvalId : undefined,
    inputPayload: inputJson,
  }

  const result = await executeClaimedCustomerAiEmployeeTask(prismaCustomerAiStore, taskInput, {
    recordId: record.id,
    publicId: record.publicId,
    leaseToken: ctx.leaseToken,
    requestFingerprint: record.requestFingerprint,
  })
  if (!result.ok) {
    if (result.error === 'POLICY_BLOCKED') {
      return { outcome: 'BLOCKED', errorCode: result.error }
    }
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: result.error }
  }
  return { outcome: 'COMPLETED', resultRef: `execution:${record.id}:${result.value.status}` }
}

export async function recoverStaleCustomerAiExecutions(now = new Date()): Promise<number> {
  const stale = await prisma.customerAiExecutionRecord.findMany({
    where: {
      status: { in: ['QUEUED', 'RUNNING'] },
      leaseExpiresAt: { lt: now },
    },
    take: 50,
    select: { id: true, leaseToken: true },
  })
  if (stale.length === 0) return 0
  let count = 0
  for (const row of stale) {
    const res = await prisma.customerAiExecutionRecord.updateMany({
      where: {
        id: row.id,
        leaseToken: row.leaseToken ?? undefined,
        status: { in: ['QUEUED', 'RUNNING'] },
      },
      data: { status: 'RECONCILIATION_REQUIRED', failureClass: 'LEASE_EXPIRED' },
    })
    count += res.count
  }
  return count
}

export function assertSiblingDenial(input: {
  actorUserId: string
  operatingAccountId: string
  targetAccountId: string
  operatingMemberships: Array<{ userId: string; customerAccountId: string }>
  billingGroupSiblingAccounts: Map<string, string[]>
}): CustomerAiResult<true> {
  const denial = denyBillingGroupSiblingCustomerAiAccess({
    actorUserId: input.actorUserId,
    operatingAccountId: input.operatingAccountId,
    recordAccountId: input.targetAccountId,
    operatingMemberships: input.operatingMemberships,
    billingGroupSiblingAccounts: input.billingGroupSiblingAccounts,
  })
  if (!denial.ok) return { ok: false, error: denial.error, message: denial.message ?? 'Forbidden' }
  return { ok: true, value: true }
}