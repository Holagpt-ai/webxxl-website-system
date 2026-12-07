import { randomUUID } from 'node:crypto'
import type { Prisma } from '@prisma/client'
import { isCustomerAiExecutionEnabled, isCustomerAiPilotTestSyntheticEnabled } from '@/config/customer-ai-workforce'
import { prisma } from '@/lib/db'
import { invokeRegisteredToolRead } from '@/lib/platform/ai-tools/tool-runtime'
import { createPrismaOrchestrationPort } from '@/lib/platform/ai-workforce-execution/prisma-orchestration-port'
import { denyBillingGroupSiblingCustomerAiAccess } from '@/lib/platform/customer-ai-workforce/account-isolation'
import {
  releaseCustomerAiModelUsageBudget,
  reserveCustomerAiModelUsageBudget,
  settleCustomerAiModelUsageBudget,
} from '@/lib/platform/customer-ai-workforce/execution-budget'
import { buildCustomerAiExecutionRequestFingerprint } from '@/lib/platform/customer-ai-workforce/execution-fingerprint'
import { authorizeCustomerAiToolCall } from '@/lib/platform/customer-ai-workforce/execution-gateway'
import {
  estimateInferenceReservationSubunits,
  runProviderNeutralModelInferenceAsync,
  verifiedInferenceSettlementSubunits,
} from '@/lib/platform/customer-ai-workforce/model-inference'
import { resolveModelProviderConfig } from '@/lib/platform/customer-ai-workforce/model-provider-registry'
import { isPilotReceptionistAllowedKnowledgeClassification } from '@/lib/platform/customer-ai-workforce/pilot-knowledge-scope'
import { detectCustomerAiPromptInjection } from '@/lib/platform/customer-ai-workforce/pilot-prep-gates'
import { buildRetrievalResult } from '@/lib/platform/customer-ai-workforce/retrieval-contract'
import type { CustomerAiStore } from '@/lib/platform/customer-ai-workforce/store'
import type { CustomerAiError, CustomerAiResult } from '@/lib/platform/customer-ai-workforce/types'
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
    | 'LIVE_INFERENCE'
    | 'PROVIDER_BLOCKED'
  output: Record<string, unknown>
  liveInference: boolean
  externalEffects: false
  replayed?: boolean
}

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

const WORKFLOW_WORKER_ID_PREFIX = 'workflow-worker:'

const UNVERIFIED_SENSITIVE_CONTENT_PATTERNS = [
  /\b(PHI|HIPAA|ePHI)\b/i,
  /\bpatient\s+(record|chart|history|diagnosis|ssn)\b/i,
  /\bmedical\s+record\b/i,
  /\bregulated\s+healthcare\b/i,
  /\bclinical\.readPhi\b/i,
]

export function isWorkflowWorkerServiceIdentity(actorId: string): boolean {
  return actorId.startsWith(WORKFLOW_WORKER_ID_PREFIX)
}

/** Trusted AUTO-10 worker execution — not customer-facing intake. */
export function isTrustedInternalWorkflowWorkerContext(
  ctx: HandlerExecutionContext,
  payload: Record<string, unknown>,
): boolean {
  if (!isWorkflowWorkerServiceIdentity(ctx.workerId)) return false
  if (!ctx.leaseToken || ctx.leaseFence < 1) return false
  if (ctx.job.jobKind !== 'CUSTOMER_AI_EMPLOYEE_EXECUTE') return false
  if (ctx.job.sourceType !== 'CustomerAiExecutionRecord') return false
  const executionRecordId = payload.executionRecordId
  if (typeof executionRecordId !== 'string' || executionRecordId.length === 0) return false
  if (ctx.job.sourceId && ctx.job.sourceId !== executionRecordId) return false
  return true
}

const UNVERIFIED_FREE_TEXT_PAYLOAD_KEYS = new Set([
  'prompt',
  'untrustedPrompt',
  'message',
  'content',
  'userMessage',
  'text',
  'body',
  'instructions',
  'query',
  'draft',
  'userContent',
])

const KNOWLEDGE_BOUND_ALLOWED_PAYLOAD_KEYS = new Set(['knowledgeItemId', 'locale'])
const CHAT_BOUND_ALLOWED_PAYLOAD_KEYS = new Set(['chatSessionId', 'locale'])
const TOOL_READ_ALLOWED_PAYLOAD_KEYS = new Set(['locale'])

function scanPayloadForUnverifiedMaterial(payload: Record<string, unknown>, depth = 0): string | null {
  if (depth > 4) return 'Nested payload exceeds allowed depth'
  for (const [key, value] of Object.entries(payload)) {
    if (UNVERIFIED_FREE_TEXT_PAYLOAD_KEYS.has(key) || key.endsWith('Prompt') || key.endsWith('Message')) {
      return `Unverified payload field: ${key}`
    }
    if (typeof value === 'string') {
      if (detectUnverifiedSensitiveContent(value)) return 'Healthcare boundary'
      if (value.trim().length > 0 && (key === 'note' || key === 'summary' || key === 'excerpt')) {
        return `Unverified payload field: ${key}`
      }
    }
    if (value && typeof value === 'object' && !Array.isArray(value)) {
      const nested = scanPayloadForUnverifiedMaterial(value as Record<string, unknown>, depth + 1)
      if (nested) return nested
    }
    if (Array.isArray(value)) {
      for (const item of value) {
        if (typeof item === 'string') {
          if (detectUnverifiedSensitiveContent(item)) return 'Healthcare boundary'
          if (item.trim().length > 32) return 'Unverified payload array content'
        }
      }
    }
  }
  return null
}

export type ExecutionMaterialBinding = 'knowledge' | 'chat' | 'tool' | 'unbound'

export function validateExecutionMaterial(
  input: RunCustomerAiEmployeeTaskInput,
): { ok: true; binding: ExecutionMaterialBinding } | { ok: false; message: string } {
  const payload = sanitizedExecutionInputPayload(input.inputPayload)
  const materialScan = scanPayloadForUnverifiedMaterial(payload)
  if (materialScan) return { ok: false, message: materialScan }

  const knowledgeItemId = typeof payload.knowledgeItemId === 'string' ? payload.knowledgeItemId : null
  const chatSessionId = typeof payload.chatSessionId === 'string' ? payload.chatSessionId : null
  const prompt = input.untrustedPrompt?.trim() ?? ''

  if (prompt && (knowledgeItemId || chatSessionId)) {
    return { ok: false, message: 'Trusted binding cannot authorize unrelated client prompt content' }
  }

  if (knowledgeItemId) {
    if (input.taskKind !== 'KNOWLEDGE_RETRIEVAL') {
      return { ok: false, message: 'Knowledge binding requires KNOWLEDGE_RETRIEVAL task' }
    }
    for (const key of Object.keys(payload)) {
      if (!KNOWLEDGE_BOUND_ALLOWED_PAYLOAD_KEYS.has(key)) {
        return { ok: false, message: `Unverified payload field: ${key}` }
      }
    }
    return { ok: true, binding: 'knowledge' }
  }

  if (chatSessionId) {
    if (prompt) {
      return { ok: false, message: 'Trusted binding cannot authorize unrelated client prompt content' }
    }
    for (const key of Object.keys(payload)) {
      if (!CHAT_BOUND_ALLOWED_PAYLOAD_KEYS.has(key)) {
        return { ok: false, message: `Unverified payload field: ${key}` }
      }
    }
    return { ok: true, binding: 'chat' }
  }

  if (prompt) {
    return { ok: false, message: 'Unverified prompt content requires trusted server-bound context' }
  }

  if (input.taskKind === 'TOOL_READ' && input.toolKey) {
    for (const key of Object.keys(payload)) {
      if (!TOOL_READ_ALLOWED_PAYLOAD_KEYS.has(key)) {
        return { ok: false, message: `Unverified payload field: ${key}` }
      }
    }
    return { ok: true, binding: 'tool' }
  }

  return { ok: true, binding: 'unbound' }
}

/** Persisted on execution records; excluded from customer payload validation at worker replay. */
const PERSISTED_EXECUTION_INTERNAL_JSON_KEYS = new Set([
  'initiatingActorUserId',
  'serverDataClassification',
  'approvalId',
])

export function reconstructTaskInputFromExecutionRecord(
  record: {
    customerAccountId: string
    employeeId: string
    managedSiteId: string | null
    taskKind: string
    toolKey: string | null
    idempotencyKey: string
    inputJson: unknown
  },
  initiatingActorUserId: string,
): RunCustomerAiEmployeeTaskInput {
  const inputJson = (record.inputJson ?? {}) as Record<string, unknown>
  const taskPayload: Record<string, unknown> = {}
  for (const [key, value] of Object.entries(inputJson)) {
    if (PERSISTED_EXECUTION_INTERNAL_JSON_KEYS.has(key)) continue
    taskPayload[key] = value
  }
  if (record.taskKind === 'TOOL_READ') {
    delete taskPayload.locale
  }
  return {
    customerAccountId: record.customerAccountId,
    employeeId: record.employeeId,
    managedSiteId: record.managedSiteId,
    actorUserId: initiatingActorUserId,
    taskKind: record.taskKind as RunCustomerAiEmployeeTaskInput['taskKind'],
    toolKey: record.toolKey ?? undefined,
    idempotencyKey: record.idempotencyKey,
    locale: typeof taskPayload.locale === 'string' ? taskPayload.locale : 'en',
    approvalId: typeof inputJson.approvalId === 'string' ? inputJson.approvalId : undefined,
    inputPayload: sanitizedExecutionInputPayload(taskPayload),
  }
}

function materializePersistedExecutionPayload(
  input: RunCustomerAiEmployeeTaskInput,
  binding: ExecutionMaterialBinding,
): Record<string, unknown> {
  const payload = sanitizedExecutionInputPayload(input.inputPayload)
  if (binding === 'knowledge') {
    return {
      knowledgeItemId: payload.knowledgeItemId,
      locale: input.locale ?? (typeof payload.locale === 'string' ? payload.locale : 'en'),
    }
  }
  if (binding === 'chat') {
    return {
      chatSessionId: payload.chatSessionId,
      locale: input.locale ?? (typeof payload.locale === 'string' ? payload.locale : 'en'),
    }
  }
  if (binding === 'tool') {
    return typeof payload.locale === 'string' ? { locale: payload.locale } : {}
  }
  return {}
}

function sanitizedExecutionInputPayload(payload: Record<string, unknown> | undefined): Record<string, unknown> {
  if (!payload) return {}
  const {
    dataClassification: _clientClassification,
    serverDataClassification: _clientServerClassification,
    ...rest
  } = payload
  return rest
}

function detectUnverifiedSensitiveContent(text: string): boolean {
  return UNVERIFIED_SENSITIVE_CONTENT_PATTERNS.some((pattern) => pattern.test(text))
}

export async function resolveTrustedServerDataClassification(
  store: CustomerAiStore,
  input: RunCustomerAiEmployeeTaskInput,
): Promise<{ ok: true; classification: string } | { ok: false; message: string }> {
  const payload = input.inputPayload ?? {}
  if (typeof payload.dataClassification === 'string' || typeof payload.serverDataClassification === 'string') {
    return { ok: false, message: 'Client-supplied data classification is not trusted' }
  }

  const knowledgeItemId = typeof payload.knowledgeItemId === 'string' ? payload.knowledgeItemId : null
  if (knowledgeItemId) {
    const item = await store.findKnowledgeById(knowledgeItemId)
    if (!item || item.customerAccountId !== input.customerAccountId) {
      return { ok: false, message: 'Knowledge binding could not be verified' }
    }
    if (!isPilotReceptionistAllowedKnowledgeClassification(item.classification)) {
      return { ok: false, message: 'Healthcare boundary' }
    }
    return { ok: true, classification: item.classification.trim().toUpperCase() }
  }

  const chatSessionId = typeof payload.chatSessionId === 'string' ? payload.chatSessionId : null
  if (chatSessionId) {
    const session = await store.findChatSessionById(chatSessionId)
    if (!session || session.customerAccountId !== input.customerAccountId) {
      return { ok: false, message: 'Chat session binding could not be verified' }
    }
    if (!isPilotReceptionistAllowedKnowledgeClassification(session.dataClassification)) {
      return { ok: false, message: 'Healthcare boundary' }
    }
    return { ok: true, classification: session.dataClassification.trim().toUpperCase() }
  }

  const prompt = input.untrustedPrompt?.trim() ?? ''
  if (prompt) {
    if (detectUnverifiedSensitiveContent(prompt)) {
      return { ok: false, message: 'Healthcare boundary' }
    }
    return { ok: false, message: 'Unverified prompt content requires trusted server-bound context' }
  }

  if (input.taskKind === 'TOOL_READ' && input.toolKey) {
    return { ok: true, classification: 'GENERAL_BUSINESS' }
  }

  if (input.taskKind === 'KNOWLEDGE_RETRIEVAL') {
    return { ok: false, message: 'Knowledge retrieval requires a bound knowledge item or chat session' }
  }

  return { ok: false, message: 'Data classification is unverified' }
}

export async function assertActorAuthorizedForExecution(
  store: CustomerAiStore,
  customerAccountId: string,
  actorUserId: string,
): Promise<CustomerAiResult<true>> {
  if (isWorkflowWorkerServiceIdentity(actorUserId)) {
    return {
      ok: false,
      error: 'FORBIDDEN',
      message: 'Service identity cannot authorize customer-facing execution intake',
    }
  }
  const user = await prisma.user.findUnique({ where: { id: actorUserId }, select: { role: true } })
  if (user && store.isStaff(actorUserId, user.role)) {
    return { ok: true, value: true }
  }
  if (await store.hasOperatingMembership(actorUserId, customerAccountId)) {
    return { ok: true, value: true }
  }
  return { ok: false, error: 'FORBIDDEN', message: 'Actor not authorized for account execution' }
}

type CustomerAiExecutionGuardResult =
  | { ok: true; serverClassification: string; materialBinding: ExecutionMaterialBinding }
  | { ok: false; error: CustomerAiError; message: string }

async function enforceCustomerAiExecutionGuards(
  store: CustomerAiStore,
  input: RunCustomerAiEmployeeTaskInput,
): Promise<CustomerAiExecutionGuardResult> {
  if (input.untrustedPrompt) {
    const injection = detectCustomerAiPromptInjection(input.untrustedPrompt)
    if (injection) return { ok: false, error: 'POLICY_BLOCKED', message: injection }
  }

  const material = validateExecutionMaterial(input)
  if (!material.ok) {
    return { ok: false, error: 'POLICY_BLOCKED', message: material.message }
  }

  const classified = await resolveTrustedServerDataClassification(store, input)
  if (!classified.ok) {
    return { ok: false, error: 'POLICY_BLOCKED', message: classified.message }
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

  const auth = await assertActorAuthorizedForExecution(store, input.customerAccountId, input.actorUserId)
  if (!auth.ok) {
    return { ok: false, error: auth.error, message: auth.message ?? 'Forbidden' }
  }

  if (input.billingGroupSiblingAccounts && input.operatingMemberships) {
    const sibling = denyBillingGroupSiblingCustomerAiAccess({
      actorUserId: input.actorUserId,
      operatingAccountId: input.customerAccountId,
      recordAccountId: input.customerAccountId,
      operatingMemberships: input.operatingMemberships,
      billingGroupSiblingAccounts: input.billingGroupSiblingAccounts,
    })
    if (!sibling.ok) {
      return { ok: false, error: sibling.error, message: sibling.message ?? 'Forbidden' }
    }
  }

  return { ok: true, serverClassification: classified.classification, materialBinding: material.binding }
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
  const guards = await enforceCustomerAiExecutionGuards(store, input)
  if (!guards.ok) {
    return { ok: false, error: guards.error, message: guards.message }
  }
  const { serverClassification, materialBinding } = guards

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
          ...materializePersistedExecutionPayload(input, materialBinding),
          initiatingActorUserId: input.actorUserId,
          ...(input.approvalId ? { approvalId: input.approvalId } : {}),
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

  const guards = await enforceCustomerAiExecutionGuards(store, input)
  if (!guards.ok) {
    await failExecution(recordId, leaseToken, guards.error)
    return { ok: false, error: guards.error, message: guards.message }
  }
  if (buildCustomerAiExecutionRequestFingerprint(input, guards.serverClassification) !== requestFingerprint) {
    await failExecution(recordId, leaseToken, 'POLICY_BLOCKED')
    return {
      ok: false,
      error: 'POLICY_BLOCKED',
      message: 'Execution fingerprint no longer matches trusted classification',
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
    const providerCfg = resolveModelProviderConfig()
    const reservationSubunits =
      providerCfg.ok && providerCfg.liveAuthorized && !isCustomerAiPilotTestSyntheticEnabled()
        ? estimateInferenceReservationSubunits({
            promptExcerpt: input.untrustedPrompt?.slice(0, 200),
            untrustedPrompt: input.untrustedPrompt,
            maxOutputTokens: providerCfg.config.maxOutputTokens,
          })
        : 0

  if (reservationSubunits > 0) {
      const reserved = await prisma.$transaction((tx) =>
        reserveCustomerAiModelUsageBudget(tx, {
          customerAccountId: input.customerAccountId,
          employeeId: input.employeeId,
          idempotencyKey: input.idempotencyKey,
          requestFingerprint,
          tokenSubunits: reservationSubunits,
          accountHardCeilingSubunits: DEFAULT_ACCOUNT_HARD_CEILING_SUBUNITS,
          employeeHardCeilingSubunits: DEFAULT_EMPLOYEE_TOKEN_CEILING,
        }),
      )
      if (!reserved.ok) {
        await failExecution(recordId, leaseToken, reserved.code)
        return { ok: false, error: 'POLICY_BLOCKED', message: reserved.message }
      }
    }

    const inference = await runProviderNeutralModelInferenceAsync({
      customerAccountId: input.customerAccountId,
      idempotencyKey: input.idempotencyKey,
      taskKind: input.taskKind,
      locale: input.locale ?? 'en',
      promptExcerpt: input.untrustedPrompt?.slice(0, 200),
      untrustedPrompt: input.untrustedPrompt,
    })
    if (!inference.ok) {
      if (reservationSubunits > 0) {
        await prisma.$transaction((tx) =>
          releaseCustomerAiModelUsageBudget(tx, {
            customerAccountId: input.customerAccountId,
            employeeId: input.employeeId,
            idempotencyKey: input.idempotencyKey,
            requestFingerprint,
          }),
        )
      }
      const provenanceKind =
        inference.kind === 'BLOCKED' || inference.kind === 'PROVIDER_ERROR' || inference.kind === 'INVALID_OUTPUT'
          ? 'PROVIDER_BLOCKED'
          : 'EXECUTION_DISABLED'
      await completeExecution(recordId, leaseToken, {
        status: provenanceKind === 'PROVIDER_BLOCKED' ? 'FAILED' : 'SUCCEEDED',
        provenanceKind,
        outputJson: { message: inference.message, synthesis: provenanceKind },
        failureClass: 'code' in inference ? inference.code : undefined,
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
    const settlementSubunits =
      inference.kind === 'LIVE'
        ? verifiedInferenceSettlementSubunits({
            totalTokens: inference.tokensAttributed,
            inputTokens: inference.inputTokens ?? inference.tokensAttributed,
            outputTokens: inference.outputTokens ?? 1,
          })
        : inference.tokensAttributed

    const budget =
      reservationSubunits > 0
        ? await prisma.$transaction((tx) =>
            settleCustomerAiModelUsageBudget(tx, {
              customerAccountId: input.customerAccountId,
              employeeId: input.employeeId,
              idempotencyKey: input.idempotencyKey,
              requestFingerprint,
              verifiedTokenSubunits: settlementSubunits,
              accountHardCeilingSubunits: DEFAULT_ACCOUNT_HARD_CEILING_SUBUNITS,
              employeeHardCeilingSubunits: DEFAULT_EMPLOYEE_TOKEN_CEILING,
            }),
          )
        : await prisma.$transaction((tx) =>
            (async () => {
              const { commitCustomerAiModelUsageBudget } = await import(
                '@/lib/platform/customer-ai-workforce/execution-budget'
              )
              return commitCustomerAiModelUsageBudget(tx, {
                customerAccountId: input.customerAccountId,
                employeeId: input.employeeId,
                idempotencyKey: input.idempotencyKey,
                requestFingerprint,
                tokenSubunits: settlementSubunits,
                accountHardCeilingSubunits: DEFAULT_ACCOUNT_HARD_CEILING_SUBUNITS,
                employeeHardCeilingSubunits: DEFAULT_EMPLOYEE_TOKEN_CEILING,
              })
            })(),
          )
    if (!budget.ok) {
      await failExecution(recordId, leaseToken, budget.code)
      return { ok: false, error: 'POLICY_BLOCKED', message: budget.message }
    }
    const provenanceKind = inference.kind === 'LIVE' ? 'LIVE_INFERENCE' : 'MOCK_INFERENCE'
    await completeExecution(recordId, leaseToken, {
      status: 'SUCCEEDED',
      provenanceKind,
      outputJson: inference.structuredOutput as Prisma.InputJsonValue,
    })
    return {
      ok: true,
      value: {
        executionId: recordId,
        publicId,
        status: 'SUCCEEDED',
        provenanceKind,
        output: inference.structuredOutput,
        liveInference: inference.liveProvider,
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

  if (!isTrustedInternalWorkflowWorkerContext(ctx, payload)) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'WORKFLOW_WORKER_UNAUTHORIZED' }
  }

  const pause = await assertAccountNotPaused(record.customerAccountId)
  if (!pause.ok) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'EXECUTION_DISABLED' }
  }

  const inputJson = (record.inputJson ?? {}) as Record<string, unknown>
  const initiatingActorUserId =
    typeof inputJson.initiatingActorUserId === 'string' ? inputJson.initiatingActorUserId : null
  if (!initiatingActorUserId) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'MISSING_INITIATING_ACTOR' }
  }
  const actorAuth = await assertActorAuthorizedForExecution(
    prismaCustomerAiStore,
    record.customerAccountId,
    initiatingActorUserId,
  )
  if (!actorAuth.ok) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'FORBIDDEN' }
  }

  const employee = await prismaCustomerAiStore.findEmployeeById(record.employeeId)
  if (!employee || employee.customerAccountId !== record.customerAccountId || employee.status !== 'ACTIVE' || employee.emergencyPaused) {
    return { outcome: 'FAILED_TERMINAL', errorClass: 'PERMANENT', errorCode: 'EXECUTION_DISABLED' }
  }

  const taskInput = reconstructTaskInputFromExecutionRecord(record, initiatingActorUserId)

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