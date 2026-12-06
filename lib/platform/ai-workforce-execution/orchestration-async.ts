import { workforceDefaultBudgetPeriodKey } from '@/config/workforce'
import { denyBillingGroupSiblingCustomerAiAccess } from '@/lib/platform/customer-ai-workforce/account-isolation'
import { detectCustomerAiPromptInjection } from '@/lib/platform/customer-ai-workforce/pilot-prep-gates'
import { isPilotReceptionistAllowedKnowledgeClassification } from '@/lib/platform/customer-ai-workforce/pilot-knowledge-scope'
import {
  AI_WORKFORCE_ACCOUNT_HARD_CEILING_SUBUNITS,
  AI_WORKFORCE_ACCOUNT_SOFT_CEILING_SUBUNITS,
  AI_WORKFORCE_DRAFT_COST_SUBUNITS,
  AI_WORKFORCE_READ_COST_SUBUNITS,
} from '@/lib/platform/ai-workforce-execution/constants'
import type { WorkforceOrchestrationPort } from '@/lib/platform/ai-workforce-execution/orchestration-port'
import {
  workforceActionHash,
  workforceRequestFingerprint,
} from '@/lib/platform/ai-workforce-execution/orchestration'
import { resolveServerChannelCoverageState } from '@/lib/platform/ai-workforce-execution/coverage-resolver'
import { resolveServerAuthorizedSourceRecordIds } from '@/lib/platform/ai-workforce-execution/source-records-resolver'
import { composeToolDraft, resolveComposedTool } from '@/lib/platform/ai-workforce-execution/tool-bindings'
import type {
  AiWorkforceLocale,
  AiWorkforcePreparation,
  AiWorkforceResult,
  BindHumanApprovedActionInput,
  PrepareAccountWorkforceActionInput,
} from '@/lib/platform/ai-workforce-execution/types'
import { describeWorkflowHandoff } from '@/lib/platform/ai-workforce-execution/workflow-visibility'
import { assertPositiveIntegerSubunits } from '@/lib/platform/workforce/amount-validation'
import { isInternalAgentIdentity } from '@/lib/platform/workforce/operator-auth'

function fail(code: string, message: string): AiWorkforceResult<never> {
  return { ok: false, code, message }
}

function resolveLocale(locale: string | undefined): AiWorkforceResult<AiWorkforceLocale> {
  const value = locale ?? 'en'
  if (value === 'en' || value === 'es') return { ok: true, value }
  return fail('VALIDATION', 'Locale must be en or es')
}

function persistenceLabel(port: WorkforceOrchestrationPort): AiWorkforcePreparation['persistence'] {
  return port.kind === 'prisma' ? 'DURABLE_PREPARATION' : 'IN_MEMORY_PREPARATION'
}

export async function pauseAccountWorkforceAsync(
  port: WorkforceOrchestrationPort,
  input: { customerAccountId: string; operatorUserId: string; operatorIsStaff: boolean; reason?: string },
): Promise<AiWorkforceResult<{ paused: true }>> {
  if (isInternalAgentIdentity(input.operatorUserId)) {
    return fail('AGENT_IMPERSONATION_DENIED', 'Agents cannot pause account workforce execution')
  }
  if (!input.operatorIsStaff) {
    return fail('FORBIDDEN', 'Staff operator role required to pause account workforce preparation')
  }
  await port.upsertAccountPause({
    customerAccountId: input.customerAccountId,
    active: true,
    reason: input.reason,
    setByUserId: input.operatorUserId,
    updatedAt: new Date(),
  })
  return { ok: true, value: { paused: true } }
}

export async function resumeAccountWorkforceAsync(
  port: WorkforceOrchestrationPort,
  input: { customerAccountId: string; operatorUserId: string; operatorIsStaff: boolean },
): Promise<AiWorkforceResult<{ paused: false }>> {
  if (isInternalAgentIdentity(input.operatorUserId)) {
    return fail('AGENT_IMPERSONATION_DENIED', 'Agents cannot resume account workforce execution')
  }
  if (!input.operatorIsStaff) {
    return fail('FORBIDDEN', 'Staff operator role required to resume account workforce preparation')
  }
  const paused = await port.isAccountPaused(input.customerAccountId)
  if (!paused) return fail('NOT_FOUND', 'Active account pause not found')
  await port.upsertAccountPause({
    customerAccountId: input.customerAccountId,
    active: false,
    setByUserId: input.operatorUserId,
    updatedAt: new Date(),
  })
  return { ok: true, value: { paused: false } }
}

export async function prepareAccountWorkforceActionAsync(
  port: WorkforceOrchestrationPort,
  input: PrepareAccountWorkforceActionInput,
): Promise<AiWorkforceResult<AiWorkforcePreparation>> {
  if (!input.customerAccountId || !input.actorUserId || !input.toolKey || !input.idempotencyKey) {
    return fail('VALIDATION', 'Account, actor, tool, and idempotency key are required')
  }
  if (input.liveExecutionRequested) {
    return fail('EXECUTION_DISABLED', 'Live AI execution remains disabled')
  }
  if (input.untrustedPrompt) {
    const injection = detectCustomerAiPromptInjection(input.untrustedPrompt)
    if (injection) return fail('POLICY_BLOCKED', injection)
  }

  const operatingAccountId = input.operatingAccountId ?? input.customerAccountId
  if (operatingAccountId !== input.customerAccountId) {
    return fail('TENANT_MISMATCH', 'Operating account must match the workforce account')
  }
  if (input.targetAccountId && input.targetAccountId !== input.customerAccountId) {
    const sibling = denyBillingGroupSiblingCustomerAiAccess({
      actorUserId: input.actorUserId,
      operatingAccountId: input.customerAccountId,
      recordAccountId: input.targetAccountId,
      operatingMemberships: input.operatingMemberships ?? [],
      billingGroupSiblingAccounts: input.billingGroupSiblingAccounts ?? new Map(),
    })
    if (!sibling.ok) return fail(sibling.error, sibling.message ?? 'Sibling account access denied')
  }

  const classification = input.serverClassification ?? 'GENERAL_BUSINESS'
  if (classification === 'PHI' || classification === 'REGULATED_HEALTHCARE') {
    return fail('POLICY_BLOCKED', 'Regulated data is outside the AI workforce preparation boundary')
  }

  const locale = resolveLocale(input.locale)
  if (!locale.ok) return locale

  const binding = resolveComposedTool(input.toolKey)
  if (binding.effect === 'DENIED') {
    return fail(binding.denialReason ?? 'POLICY_BLOCKED', 'Tool is not available for preparation')
  }
  if (binding.domain === 'knowledge' && !isPilotReceptionistAllowedKnowledgeClassification(classification)) {
    return fail('POLICY_BLOCKED', 'Knowledge retrieval is limited to approved business classifications')
  }

  const fingerprint = workforceRequestFingerprint(input, locale.value)
  const existing = await port.findPreparationByIdempotency(input.customerAccountId, input.idempotencyKey)
  if (existing) {
    if (existing.requestFingerprint !== fingerprint) {
      return fail('IDEMPOTENCY_CONFLICT', 'Idempotency key reused with a different request')
    }
    return { ok: true, value: { ...existing, replayed: true } }
  }

  if (await port.isAccountPaused(input.customerAccountId)) {
    return fail('PAUSED', 'Account workforce preparation is paused')
  }

  const amount = binding.effect === 'DRAFT' ? AI_WORKFORCE_DRAFT_COST_SUBUNITS : AI_WORKFORCE_READ_COST_SUBUNITS
  const amountCheck = assertPositiveIntegerSubunits(amount, 'estimatedInternalSubunits')
  if (!amountCheck.ok) return fail(amountCheck.code, amountCheck.message)

  const hardCeiling = input.costCeilingSubunits ?? AI_WORKFORCE_ACCOUNT_HARD_CEILING_SUBUNITS
  const hardCheck = assertPositiveIntegerSubunits(hardCeiling, 'costCeilingSubunits')
  if (!hardCheck.ok) return fail(hardCheck.code, hardCheck.message)
  const periodKey = workforceDefaultBudgetPeriodKey()
  const used = await port.periodUsageSubunits(input.customerAccountId, periodKey)
  if (used + amount > hardCeiling) {
    return fail('BUDGET_EXCEEDED', 'Account AI preparation ceiling exceeded. Customer charge remains 0.')
  }

  const reserved = await port.reserveBudgetAtomic({
    customerAccountId: input.customerAccountId,
    periodKey,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint: fingerprint,
    amountSubunits: amount,
    hardCeilingSubunits: hardCeiling,
  })
  if (!reserved.ok) return reserved

  const serverChannelCoverage = resolveServerChannelCoverageState({
    customerAccountId: input.customerAccountId,
    toolKey: input.toolKey,
  })
  const serverVerifiedSourceRecordIds = resolveServerAuthorizedSourceRecordIds({
    customerAccountId: input.customerAccountId,
    toolKey: input.toolKey,
    candidateRecordIds: input.sourceRecordIds ?? [],
  })
  const composed = composeToolDraft(input.toolKey, {
    ...input,
    locale: locale.value,
    serverChannelCoverage,
    serverVerifiedSourceRecordIds,
  })
  if (!composed) return fail('FAILED', 'Tool composer missing')

  let coverageState = composed.coverageState
  const softCeiling = input.softCeilingSubunits ?? AI_WORKFORCE_ACCOUNT_SOFT_CEILING_SUBUNITS
  if (used + amount > softCeiling) coverageState = 'SOFT_CEILING'

  const draft = composed.draft
  const hash = workforceActionHash({
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId ?? null,
    toolKey: input.toolKey,
    locale: locale.value,
    draft,
  })
  const preparation: AiWorkforcePreparation = {
    id: await port.nextId(),
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId ?? null,
    actorUserId: input.actorUserId,
    toolKey: input.toolKey,
    domain: binding.domain,
    locale: locale.value,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint: fingerprint,
    actionHash: hash,
    status: binding.effect === 'DRAFT' ? 'PENDING_APPROVAL' : 'PREPARED',
    executionState: 'DISABLED',
    coverageState,
    customerChargeUsd: 0,
    estimatedInternalSubunits: amount,
    outbound: 'BLOCKED',
    moneyEffect: 'NONE',
    liveInference: 'DISABLED',
    persistence: persistenceLabel(port),
    externalEffectCount: 0,
    workflow: describeWorkflowHandoff({ idempotencyKey: input.idempotencyKey, actionHash: hash }),
    draft,
    approvalId: null,
    approverUserId: null,
    replayed: false,
    createdAt: new Date().toISOString(),
  }
  try {
    await port.savePreparation(preparation)
  } catch (error) {
    if (typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002') {
      const raced = await port.findPreparationByIdempotency(input.customerAccountId, input.idempotencyKey)
      if (raced) {
        if (raced.requestFingerprint !== fingerprint) {
          return fail('IDEMPOTENCY_CONFLICT', 'Idempotency key reused with a different request')
        }
        return { ok: true, value: { ...raced, replayed: true } }
      }
    }
    throw error
  }
  return { ok: true, value: preparation }
}

const MIN_TTL_SECONDS = 60
const MAX_TTL_SECONDS = 7 * 24 * 60 * 60

export async function issueAccountWorkforcePreparationApprovalAsync(
  port: WorkforceOrchestrationPort,
  input: {
    customerAccountId: string
    preparationId: string
    issuerUserId: string
    issuerIsStaff: boolean
    allowedDecision: 'APPROVED' | 'REJECTED'
    ttlSeconds?: number
    at?: Date
  },
): Promise<AiWorkforceResult<{ approvalId: string; expiresAt: string }>> {
  if (!input.issuerIsStaff) {
    return fail('FORBIDDEN', 'Staff operator role required to issue workforce preparation approvals')
  }
  const preparation = await port.findPreparationById(input.preparationId)
  if (!preparation || preparation.customerAccountId !== input.customerAccountId) {
    return fail('NOT_FOUND', 'Preparation not found for this account')
  }
  if (preparation.status !== 'PENDING_APPROVAL') {
    return fail('NOT_CONSEQUENTIAL', 'Only pending-approval preparations accept issued approvals')
  }
  const ttl = input.ttlSeconds ?? 3600
  if (!Number.isFinite(ttl) || ttl < MIN_TTL_SECONDS || ttl > MAX_TTL_SECONDS) {
    return fail('VALIDATION', `ttlSeconds must be between ${MIN_TTL_SECONDS} and ${MAX_TTL_SECONDS}`)
  }
  const at = input.at ?? new Date()
  const expiresAt = new Date(at.getTime() + Math.floor(ttl) * 1000)
  const approvalId = (await port.nextApprovalId?.()) ?? `aiw_apr_${await port.nextId()}`
  await port.saveApproval({
    id: approvalId,
    preparationId: preparation.id,
    customerAccountId: preparation.customerAccountId,
    toolKey: preparation.toolKey,
    actionHash: preparation.actionHash,
    allowedDecision: input.allowedDecision,
    status: 'ACTIVE',
    issuerUserId: input.issuerUserId,
    expiresAt: expiresAt.toISOString(),
    useCount: 0,
    maxUses: 1,
    createdAt: at.toISOString(),
  })
  return { ok: true, value: { approvalId, expiresAt: expiresAt.toISOString() } }
}

export async function bindHumanApprovedActionAsync(
  port: WorkforceOrchestrationPort,
  input: BindHumanApprovedActionInput,
): Promise<AiWorkforceResult<AiWorkforcePreparation>> {
  if (isInternalAgentIdentity(input.approverUserId)) {
    return fail('AGENT_IMPERSONATION_DENIED', 'Agents cannot approve workforce actions')
  }
  if (!input.approverIsStaff) {
    return fail('FORBIDDEN', 'Staff operator role required to bind workforce approvals')
  }
  if (!input.approvalId || !input.actionHash) {
    return fail('APPROVAL_REQUIRED', 'Server approval id and action hash are required')
  }
  const current = await port.findPreparationById(input.preparationId)
  if (!current || current.customerAccountId !== input.customerAccountId) {
    return fail('NOT_FOUND', 'Preparation not found for this account')
  }
  if (current.actionHash !== input.actionHash) {
    return fail('ACTION_HASH_MISMATCH', 'Approval hash does not match the prepared action')
  }
  if (current.status === 'PREPARED') {
    return fail('NOT_CONSEQUENTIAL', 'Read preparations do not accept an approval binding')
  }
  if (current.status === 'APPROVED_EFFECT_BLOCKED' || current.status === 'REJECTED') {
    if (current.approvalId === input.approvalId) {
      return { ok: true, value: { ...current, replayed: true, externalEffectCount: 0 } }
    }
    return fail('APPROVAL_ALREADY_BOUND', 'Preparation already has a human decision')
  }
  if (await port.isAccountPaused(input.customerAccountId)) {
    return fail('PAUSED', 'Paused accounts cannot bind new workforce actions')
  }

  const preparationUpdate = {
    status: (input.decision === 'APPROVED' ? 'APPROVED_EFFECT_BLOCKED' : 'REJECTED') as AiWorkforcePreparation['status'],
    approvalId: input.approvalId,
    approverUserId: input.approverUserId,
    workflow: describeWorkflowHandoff({
      idempotencyKey: current.idempotencyKey,
      actionHash: current.actionHash,
    }),
    coverageState: current.coverageState,
  }
  if (port.bindApprovalAndPreparationAtomic) {
    const bound = await port.bindApprovalAndPreparationAtomic({
      approvalId: input.approvalId,
      customerAccountId: input.customerAccountId,
      preparationId: input.preparationId,
      actionHash: input.actionHash,
      decision: input.decision,
      at: new Date(),
      preparationUpdate,
    })
    if (!bound.ok) return bound
    const refreshed = await port.findPreparationById(input.preparationId)
    if (!refreshed) return fail('NOT_FOUND', 'Preparation missing after bind')
    return { ok: true, value: { ...refreshed, ...preparationUpdate, replayed: false } }
  }

  const verified = await port.consumeApprovalAtomic({
    approvalId: input.approvalId,
    customerAccountId: input.customerAccountId,
    preparationId: input.preparationId,
    actionHash: input.actionHash,
    decision: input.decision,
    at: new Date(),
  })
  if (!verified.ok) return verified
  const updated: AiWorkforcePreparation = { ...current, ...preparationUpdate, replayed: false }
  await port.savePreparation(updated)
  return { ok: true, value: updated }
}