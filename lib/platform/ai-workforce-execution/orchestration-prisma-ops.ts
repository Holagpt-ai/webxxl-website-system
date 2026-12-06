import type {
  AiWorkforceApprovalStatus,
  AiWorkforcePreparationStatus,
  Prisma,
} from '@prisma/client'
import type { AiWorkforcePreparationApprovalRecord } from '@/lib/platform/ai-workforce-execution/approval-records'
import type { AiWorkforcePreparation } from '@/lib/platform/ai-workforce-execution/types'

export type OrchestrationTx = Prisma.TransactionClient

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

export async function insertPreparationRecord(
  tx: OrchestrationTx,
  preparation: AiWorkforcePreparation,
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const data = preparationRowData(preparation)
  try {
    await tx.aiWorkforcePreparationRecord.create({ data })
    return { ok: true }
  } catch (error) {
    if (!isP2002(error)) throw error
    const raced = await tx.aiWorkforcePreparationRecord.findUnique({
      where: {
        customerAccountId_idempotencyKey: {
          customerAccountId: preparation.customerAccountId,
          idempotencyKey: preparation.idempotencyKey,
        },
      },
    })
    if (!raced) return { ok: false, code: 'CONFLICT', message: 'Preparation idempotency race' }
    if (raced.requestFingerprint !== preparation.requestFingerprint) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with a different request' }
    }
    if (raced.id !== preparation.id) {
      return { ok: false, code: 'CONFLICT', message: 'Preparation identifier conflict' }
    }
    return { ok: true }
  }
}

export async function updatePreparationDecision(
  tx: OrchestrationTx,
  input: {
    preparationId: string
    customerAccountId: string
    expectedStatus: 'PENDING_APPROVAL'
    next: Pick<
      AiWorkforcePreparation,
      'status' | 'approvalId' | 'approverUserId' | 'workflow' | 'coverageState'
    >
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const updated = await tx.aiWorkforcePreparationRecord.updateMany({
    where: {
      id: input.preparationId,
      customerAccountId: input.customerAccountId,
      status: input.expectedStatus,
    },
    data: {
      status: input.next.status as AiWorkforcePreparationStatus,
      approvalId: input.next.approvalId,
      approverUserId: input.next.approverUserId,
      workflowJson: input.next.workflow as object,
      coverageState: input.next.coverageState,
    },
  })
  if (updated.count !== 1) {
    return { ok: false, code: 'APPROVAL_ALREADY_BOUND', message: 'Preparation already has a human decision' }
  }
  return { ok: true }
}

export async function insertApprovalRecord(
  tx: OrchestrationTx,
  approval: AiWorkforcePreparationApprovalRecord,
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  try {
    await tx.aiWorkforcePreparationApprovalRecord.create({
      data: {
        id: approval.id,
        preparationId: approval.preparationId,
        customerAccountId: approval.customerAccountId,
        toolKey: approval.toolKey,
        actionHash: approval.actionHash,
        allowedDecision: approval.allowedDecision,
        status: approval.status as AiWorkforceApprovalStatus,
        issuerUserId: approval.issuerUserId,
        expiresAt: new Date(approval.expiresAt),
        useCount: approval.useCount,
        maxUses: approval.maxUses,
      },
    })
    return { ok: true }
  } catch (error) {
    if (!isP2002(error)) throw error
    const existing = await tx.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id: approval.id } })
    if (!existing || existing.preparationId !== approval.preparationId) {
      return { ok: false, code: 'CONFLICT', message: 'Approval identifier conflict' }
    }
    return { ok: true }
  }
}

export async function bindApprovalAndPreparationTx(
  tx: OrchestrationTx,
  input: {
    approvalId: string
    customerAccountId: string
    preparationId: string
    actionHash: string
    decision: 'APPROVED' | 'REJECTED'
    at: Date
    preparationUpdate: Pick<
      AiWorkforcePreparation,
      'status' | 'approvalId' | 'approverUserId' | 'workflow' | 'coverageState'
    >
  },
): Promise<
  | { ok: true; approval: AiWorkforcePreparationApprovalRecord }
  | { ok: false; code: string; message: string }
> {
  const row = await tx.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id: input.approvalId } })
  if (!row) return { ok: false, code: 'FORGED_APPROVAL', message: 'Approval ID not found' }
  if (row.customerAccountId !== input.customerAccountId) {
    return { ok: false, code: 'TENANT_MISMATCH', message: 'Approval account mismatch' }
  }
  if (row.preparationId !== input.preparationId) {
    return { ok: false, code: 'APPROVAL_PREPARATION_MISMATCH', message: 'Approval does not match preparation' }
  }
  if (row.actionHash !== input.actionHash) {
    return { ok: false, code: 'ACTION_HASH_MISMATCH', message: 'Approval hash does not match the prepared action' }
  }
  if (row.allowedDecision !== input.decision) {
    return { ok: false, code: 'APPROVAL_DECISION_MISMATCH', message: 'Approval was not issued for this decision' }
  }
  if (row.expiresAt.getTime() <= input.at.getTime()) {
    await tx.aiWorkforcePreparationApprovalRecord.update({
      where: { id: row.id },
      data: { status: 'EXPIRED' },
    })
    return { ok: false, code: 'APPROVAL_EXPIRED', message: 'Approval expired' }
  }

  const consumed = await tx.aiWorkforcePreparationApprovalRecord.updateMany({
    where: {
      id: input.approvalId,
      status: 'ACTIVE',
      useCount: { lt: row.maxUses },
      expiresAt: { gt: input.at },
    },
    data: { useCount: { increment: 1 }, status: 'CONSUMED' },
  })
  if (consumed.count !== 1) {
    return { ok: false, code: 'APPROVAL_EXHAUSTED', message: 'Approval is no longer active' }
  }

  const prep = await updatePreparationDecision(tx, {
    preparationId: input.preparationId,
    customerAccountId: input.customerAccountId,
    expectedStatus: 'PENDING_APPROVAL',
    next: input.preparationUpdate,
  })
  if (!prep.ok) {
    throw new Error(`bind_approval_prep_failed:${prep.code}`)
  }

  const after = await tx.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id: input.approvalId } })
  if (!after) return { ok: false, code: 'APPROVAL_INVALID', message: 'Approval not active' }
  return {
    ok: true,
    approval: {
      id: after.id,
      preparationId: after.preparationId,
      customerAccountId: after.customerAccountId,
      toolKey: after.toolKey,
      actionHash: after.actionHash,
      allowedDecision: after.allowedDecision as 'APPROVED' | 'REJECTED',
      status: after.status === 'ACTIVE' ? 'ACTIVE' : after.status === 'CONSUMED' ? 'CONSUMED' : 'EXPIRED',
      issuerUserId: after.issuerUserId,
      expiresAt: after.expiresAt.toISOString(),
      useCount: after.useCount,
      maxUses: after.maxUses,
      createdAt: after.createdAt.toISOString(),
    },
  }
}

export async function reserveWorkforceBudgetTx(
  tx: OrchestrationTx,
  input: {
    customerAccountId: string
    periodKey: string
    idempotencyKey: string
    requestFingerprint: string
    amountSubunits: number
    hardCeilingSubunits: number
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const existingReservation = await tx.aiWorkforceBudgetReservation.findUnique({
    where: {
      customerAccountId_periodKey_idempotencyKey: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        idempotencyKey: input.idempotencyKey,
      },
    },
  })
  if (existingReservation) {
    if (existingReservation.requestFingerprint !== input.requestFingerprint) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Budget idempotency fingerprint mismatch' }
    }
    if (existingReservation.amountSubunits !== input.amountSubunits) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Budget reservation amount mismatch' }
    }
    return { ok: true }
  }

  let period = await tx.aiWorkforceBudgetPeriod.findUnique({
    where: {
      customerAccountId_periodKey: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
      },
    },
  })
  if (!period) {
    try {
      await tx.aiWorkforceBudgetPeriod.create({
        data: {
          customerAccountId: input.customerAccountId,
          periodKey: input.periodKey,
          usedSubunits: 0,
        },
      })
      period = { usedSubunits: 0, customerAccountId: input.customerAccountId, periodKey: input.periodKey, updatedAt: new Date() }
    } catch (error) {
      if (!isP2002(error)) throw error
      period = await tx.aiWorkforceBudgetPeriod.findUnique({
        where: {
          customerAccountId_periodKey: {
            customerAccountId: input.customerAccountId,
            periodKey: input.periodKey,
          },
        },
      })
    }
  }
  const used = period?.usedSubunits ?? 0
  if (used + input.amountSubunits > input.hardCeilingSubunits) {
    return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Account AI preparation ceiling exceeded' }
  }

  try {
    await tx.aiWorkforceBudgetReservation.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        idempotencyKey: input.idempotencyKey,
        requestFingerprint: input.requestFingerprint,
        amountSubunits: input.amountSubunits,
      },
    })
  } catch (error) {
    if (!isP2002(error)) throw error
    const raced = await tx.aiWorkforceBudgetReservation.findUnique({
      where: {
        customerAccountId_periodKey_idempotencyKey: {
          customerAccountId: input.customerAccountId,
          periodKey: input.periodKey,
          idempotencyKey: input.idempotencyKey,
        },
      },
    })
    if (!raced) return { ok: false, code: 'CONFLICT', message: 'Budget reservation race' }
    if (
      raced.requestFingerprint !== input.requestFingerprint ||
      raced.amountSubunits !== input.amountSubunits
    ) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Budget idempotency fingerprint mismatch' }
    }
    return { ok: true }
  }

  const inc = await tx.aiWorkforceBudgetPeriod.updateMany({
    where: {
      customerAccountId: input.customerAccountId,
      periodKey: input.periodKey,
      usedSubunits: used,
    },
    data: { usedSubunits: { increment: input.amountSubunits } },
  })
  if (inc.count !== 1) {
    throw Object.assign(new Error('BUDGET_RACE'), { code: 'BUDGET_RACE' })
  }
  return { ok: true }
}

function preparationRowData(preparation: AiWorkforcePreparation) {
  return {
    id: preparation.id,
    customerAccountId: preparation.customerAccountId,
    managedSiteId: preparation.managedSiteId,
    actorUserId: preparation.actorUserId,
    toolKey: preparation.toolKey,
    domain: preparation.domain,
    locale: preparation.locale,
    idempotencyKey: preparation.idempotencyKey,
    requestFingerprint: preparation.requestFingerprint,
    actionHash: preparation.actionHash,
    status: preparation.status as AiWorkforcePreparationStatus,
    executionState: preparation.executionState,
    coverageState: preparation.coverageState,
    estimatedInternalSubunits: preparation.estimatedInternalSubunits,
    outbound: preparation.outbound,
    moneyEffect: preparation.moneyEffect,
    liveInference: preparation.liveInference,
    persistenceLabel:
      preparation.persistence === 'DURABLE_PREPARATION' ? 'DURABLE_PREPARATION' : 'IN_MEMORY_PREPARATION',
    externalEffectCount: preparation.externalEffectCount,
    workflowJson: preparation.workflow as object,
    draftJson: preparation.draft as Prisma.InputJsonValue,
    approvalId: preparation.approvalId,
    approverUserId: preparation.approverUserId,
  }
}