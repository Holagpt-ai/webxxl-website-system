import { createHash, randomUUID } from 'node:crypto'
import {
  customerAiUsagePeriodKey,
  isCustomerAiExecutionEnabled,
  isCustomerAiPilotTestSyntheticEnabled,
} from '@/config/customer-ai-workforce'
import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import { invokeRegisteredToolRead } from '@/lib/platform/ai-tools/tool-runtime'
import { denyBillingGroupSiblingCustomerAiAccess } from '@/lib/platform/customer-ai-workforce/account-isolation'
import { reserveCustomerAiExecutionBudget } from '@/lib/platform/customer-ai-workforce/execution-budget'
import { authorizeCustomerAiToolCall } from '@/lib/platform/customer-ai-workforce/execution-gateway'
import { detectCustomerAiPromptInjection } from '@/lib/platform/customer-ai-workforce/pilot-prep-gates'
import { buildRetrievalResult } from '@/lib/platform/customer-ai-workforce/retrieval-contract'
import type { CustomerAiStore } from '@/lib/platform/customer-ai-workforce/store'
import type { CustomerAiResult } from '@/lib/platform/customer-ai-workforce/types'

const EXECUTION_LEASE_MS = 120_000
const DEFAULT_HARD_CEILING_SUBUNITS = 50_000

export type RunCustomerAiEmployeeTaskInput = {
  customerAccountId: string
  employeeId: string
  managedSiteId?: string | null
  actorUserId: string
  taskKind: 'TOOL_READ' | 'KNOWLEDGE_RETRIEVAL' | 'STRUCTURED_PREP'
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
  provenanceKind: 'EXECUTION_DISABLED' | 'DETERMINISTIC_TEMPLATE' | 'SERVER_QUERY' | 'SYNTHETIC_TEST'
  output: Record<string, unknown>
  liveInference: false
  externalEffects: false
  replayed?: boolean
}

function fingerprint(input: RunCustomerAiEmployeeTaskInput): string {
  return createHash('sha256')
    .update(
      JSON.stringify({
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        taskKind: input.taskKind,
        toolKey: input.toolKey ?? null,
        locale: input.locale ?? 'en',
      }),
    )
    .digest('hex')
}

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

export async function runCustomerAiEmployeeTask(
  store: CustomerAiStore,
  input: RunCustomerAiEmployeeTaskInput,
): Promise<CustomerAiResult<CustomerAiExecutionOutcome>> {
  if (input.untrustedPrompt) {
    const injection = detectCustomerAiPromptInjection(input.untrustedPrompt)
    if (injection) return { ok: false, error: 'POLICY_BLOCKED', message: injection }
  }

  const employee = await store.findEmployeeById(input.employeeId)
  if (!employee || employee.customerAccountId !== input.customerAccountId) {
    return { ok: false, error: 'TENANT_MISMATCH', message: 'Employee scope mismatch' }
  }
  if (employee.emergencyPaused || employee.status !== 'ACTIVE') {
    return { ok: false, error: 'EXECUTION_DISABLED', message: 'Employee not active' }
  }

  const requestFingerprint = fingerprint(input)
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

  const classification = input.inputPayload?.dataClassification
  if (classification === 'PHI' || classification === 'REGULATED_HEALTHCARE') {
    return { ok: false, error: 'POLICY_BLOCKED', message: 'Healthcare boundary' }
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
        inputJson: (input.inputPayload ?? {}) as Prisma.InputJsonValue,
        provenanceKind: 'EXECUTION_DISABLED',
        leaseOwner: input.actorUserId,
        leaseToken,
        leaseExpiresAt,
        claimedAt: new Date(),
      },
    })
    recordId = created.id
  } catch (error) {
    if (!isP2002(error)) throw error
    return { ok: false, error: 'VALIDATION', message: 'Duplicate execution enqueue race' }
  }

  const claimed = await prisma.customerAiExecutionRecord.updateMany({
    where: {
      id: recordId,
      status: 'QUEUED',
      leaseToken,
      leaseExpiresAt: { gt: new Date() },
    },
    data: { status: 'RUNNING' },
  })
  if (claimed.count !== 1) {
    return { ok: false, error: 'VALIDATION', message: 'Execution claim failed' }
  }

  const budget = await prisma.$transaction((tx) =>
    reserveCustomerAiExecutionBudget(tx, {
      customerAccountId: input.customerAccountId,
      amountSubunits: 1,
      hardCeilingSubunits: DEFAULT_HARD_CEILING_SUBUNITS,
      periodKey: customerAiUsagePeriodKey(),
    }),
  )
  if (!budget.ok) {
    await prisma.customerAiExecutionRecord.update({
      where: { id: recordId },
      data: { status: 'FAILED', failureClass: budget.code, completedAt: new Date() },
    })
    return {
      ok: false,
      error: 'POLICY_BLOCKED',
      message: budget.message,
    }
  }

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

    await prisma.customerAiExecutionRecord.update({
      where: { id: recordId },
      data: {
        status: 'SUCCEEDED',
        provenanceKind: 'EXECUTION_DISABLED',
        outputJson: output as Prisma.InputJsonValue,
        completedAt: new Date(),
        leaseToken: null,
        leaseExpiresAt: null,
      },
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

  if (input.toolKey) {
    const toolAuth = await authorizeCustomerAiToolCall(store, {
      employeeId: input.employeeId,
      customerAccountId: input.customerAccountId,
      toolKey: input.toolKey,
      accessMode: 'READ',
    })
    if (!toolAuth.ok) {
      await prisma.customerAiExecutionRecord.update({
        where: { id: recordId },
        data: { status: 'FAILED', failureClass: toolAuth.error, completedAt: new Date() },
      })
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
      await prisma.customerAiExecutionRecord.update({
        where: { id: recordId },
        data: { status: 'FAILED', failureClass: toolResult.code, completedAt: new Date() },
      })
      return { ok: false, error: 'FORBIDDEN', message: toolResult.message }
    }

    const provenanceKind =
      toolResult.data.synthesis === 'SERVER_QUERY'
        ? 'SERVER_QUERY'
        : isCustomerAiPilotTestSyntheticEnabled()
          ? 'SYNTHETIC_TEST'
          : 'DETERMINISTIC_TEMPLATE'

    await prisma.customerAiExecutionRecord.update({
      where: { id: recordId },
      data: {
        status: 'SUCCEEDED',
        provenanceKind,
        outputJson: toolResult.data as Prisma.InputJsonValue,
        completedAt: new Date(),
        leaseToken: null,
        leaseExpiresAt: null,
      },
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

  await prisma.customerAiExecutionRecord.update({
    where: { id: recordId },
    data: {
      status: 'SUCCEEDED',
      provenanceKind: 'DETERMINISTIC_TEMPLATE',
      outputJson: { message: 'No tool requested', synthesis: 'DETERMINISTIC_TEMPLATE' } as Prisma.InputJsonValue,
      completedAt: new Date(),
    },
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

export async function recoverStaleCustomerAiExecutions(now = new Date()): Promise<number> {
  const stale = await prisma.customerAiExecutionRecord.findMany({
    where: {
      status: { in: ['CLAIMED', 'RUNNING'] },
      leaseExpiresAt: { lt: now },
    },
    take: 50,
    select: { id: true },
  })
  if (stale.length === 0) return 0
  const res = await prisma.customerAiExecutionRecord.updateMany({
    where: { id: { in: stale.map((s) => s.id) } },
    data: { status: 'RECONCILIATION_REQUIRED', failureClass: 'LEASE_EXPIRED' },
  })
  return res.count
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