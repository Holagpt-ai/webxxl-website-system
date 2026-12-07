import type {
  AiWorkforceApprovalStatus,
  AiWorkforcePreparationRecord as PrismaPrep,
  AiWorkforcePreparationStatus,
  Prisma,
} from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import type { AiWorkforcePreparationApprovalRecord } from '@/lib/platform/ai-workforce-execution/approval-records'
import { newAiWorkforceApprovalId, newAiWorkforcePreparationId } from '@/lib/platform/ai-workforce-execution/durable-ids'
import type { WorkforceOrchestrationPort } from '@/lib/platform/ai-workforce-execution/orchestration-port'
import {
  bindApprovalAndPreparationTx,
  insertApprovalRecord,
  insertPreparationRecord,
  reserveWorkforceBudgetTx,
  updatePreparationDecision,
} from '@/lib/platform/ai-workforce-execution/orchestration-prisma-ops'
import type {
  AiWorkforceCoverageState,
  AiWorkforceDomain,
  AiWorkforceLocale,
  AiWorkforcePreparation,
  AiWorkforcePreparationStatus as PrepStatus,
  WorkflowHandoffVisibility,
} from '@/lib/platform/ai-workforce-execution/types'

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

function mapPrepStatus(status: AiWorkforcePreparationStatus): PrepStatus {
  return status as PrepStatus
}

function toPreparation(row: PrismaPrep): AiWorkforcePreparation {
  return {
    id: row.id,
    customerAccountId: row.customerAccountId,
    managedSiteId: row.managedSiteId,
    actorUserId: row.actorUserId,
    toolKey: row.toolKey,
    domain: row.domain as AiWorkforceDomain,
    locale: row.locale as AiWorkforceLocale,
    idempotencyKey: row.idempotencyKey,
    requestFingerprint: row.requestFingerprint,
    actionHash: row.actionHash,
    status: mapPrepStatus(row.status),
    executionState: 'DISABLED',
    coverageState: row.coverageState as AiWorkforceCoverageState,
    customerChargeUsd: 0,
    estimatedInternalSubunits: row.estimatedInternalSubunits,
    outbound: 'BLOCKED',
    moneyEffect: 'NONE',
    liveInference: 'DISABLED',
    persistence:
      row.persistenceLabel === 'DURABLE_PREPARATION' ? 'DURABLE_PREPARATION' : 'IN_MEMORY_PREPARATION',
    externalEffectCount: 0,
    workflow: row.workflowJson as WorkflowHandoffVisibility,
    draft: row.draftJson as Record<string, unknown>,
    approvalId: row.approvalId,
    approverUserId: row.approverUserId,
    replayed: false,
    createdAt: row.createdAt.toISOString(),
  }
}

function toApproval(row: {
  id: string
  preparationId: string
  customerAccountId: string
  toolKey: string
  actionHash: string
  allowedDecision: string
  status: AiWorkforceApprovalStatus
  issuerUserId: string
  expiresAt: Date
  useCount: number
  maxUses: number
  createdAt: Date
}): AiWorkforcePreparationApprovalRecord {
  const status =
    row.status === 'ACTIVE'
      ? 'ACTIVE'
      : row.status === 'CONSUMED'
        ? 'CONSUMED'
        : row.status === 'EXPIRED'
          ? 'EXPIRED'
          : 'REVOKED'
  return {
    id: row.id,
    preparationId: row.preparationId,
    customerAccountId: row.customerAccountId,
    toolKey: row.toolKey,
    actionHash: row.actionHash,
    allowedDecision: row.allowedDecision as 'APPROVED' | 'REJECTED',
    status,
    issuerUserId: row.issuerUserId,
    expiresAt: row.expiresAt.toISOString(),
    useCount: row.useCount,
    maxUses: row.maxUses,
    createdAt: row.createdAt.toISOString(),
  }
}

export function createPrismaOrchestrationPort(db = defaultPrisma): WorkforceOrchestrationPort {
  return {
    kind: 'prisma',
    async nextId() {
      return newAiWorkforcePreparationId()
    },
    async nextApprovalId() {
      return newAiWorkforceApprovalId()
    },
    async findPreparationById(id) {
      const row = await db.aiWorkforcePreparationRecord.findUnique({ where: { id } })
      return row ? toPreparation(row) : null
    },
    async findPreparationByIdempotency(customerAccountId, idempotencyKey) {
      const row = await db.aiWorkforcePreparationRecord.findUnique({
        where: { customerAccountId_idempotencyKey: { customerAccountId, idempotencyKey } },
      })
      return row ? toPreparation(row) : null
    },
    async savePreparation(preparation) {
      const existing = await db.aiWorkforcePreparationRecord.findUnique({ where: { id: preparation.id } })
      if (!existing) {
        const inserted = await db.$transaction((tx) => insertPreparationRecord(tx, preparation))
        if (!inserted.ok) throw Object.assign(new Error(inserted.message), { code: inserted.code })
        return
      }
      if (existing.customerAccountId !== preparation.customerAccountId) {
        throw Object.assign(new Error('Tenant mismatch on preparation update'), { code: 'FORBIDDEN' })
      }
      if (existing.status !== 'PENDING_APPROVAL') {
        if (existing.requestFingerprint !== preparation.requestFingerprint) {
          throw Object.assign(new Error('Terminal preparation is immutable'), { code: 'FORBIDDEN' })
        }
        return
      }
      const updated = await updatePreparationDecision(db, {
        preparationId: preparation.id,
        customerAccountId: preparation.customerAccountId,
        expectedStatus: 'PENDING_APPROVAL',
        next: preparation,
      })
      if (!updated.ok) {
        throw Object.assign(new Error(updated.message), { code: updated.code })
      }
    },
    async getApproval(id) {
      const row = await db.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id } })
      return row ? toApproval(row) : null
    },
    async saveApproval(approval) {
      const inserted = await db.$transaction((tx) => insertApprovalRecord(tx, approval))
      if (!inserted.ok) throw Object.assign(new Error(inserted.message), { code: inserted.code })
    },
    async consumeApprovalAtomic(input) {
      const row = await db.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id: input.approvalId } })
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
        await db.aiWorkforcePreparationApprovalRecord.update({
          where: { id: row.id },
          data: { status: 'EXPIRED' },
        })
        return { ok: false, code: 'APPROVAL_EXPIRED', message: 'Approval expired' }
      }
      const consumed = await db.aiWorkforcePreparationApprovalRecord.updateMany({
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
      const after = await db.aiWorkforcePreparationApprovalRecord.findUnique({ where: { id: input.approvalId } })
      if (!after) return { ok: false, code: 'APPROVAL_INVALID', message: 'Approval not active' }
      return { ok: true, approval: toApproval(after) }
    },
    async bindApprovalAndPreparationAtomic(input) {
      try {
        return await db.$transaction((tx) => bindApprovalAndPreparationTx(tx, input))
      } catch {
        return { ok: false, code: 'CONFLICT', message: 'Approval binding transaction failed' }
      }
    },
    async isAccountPaused(customerAccountId) {
      const row = await db.aiWorkforceAccountPause.findUnique({ where: { customerAccountId } })
      return row?.active === true
    },
    async upsertAccountPause(input) {
      await db.aiWorkforceAccountPause.upsert({
        where: { customerAccountId: input.customerAccountId },
        create: {
          customerAccountId: input.customerAccountId,
          active: input.active,
          reason: input.reason ?? null,
          setByUserId: input.setByUserId,
          updatedAt: input.updatedAt,
        },
        update: {
          active: input.active,
          reason: input.reason ?? null,
          setByUserId: input.setByUserId,
          updatedAt: input.updatedAt,
        },
      })
    },
    async periodUsageSubunits(customerAccountId, periodKey) {
      const row = await db.aiWorkforceBudgetPeriod.findUnique({
        where: { customerAccountId_periodKey: { customerAccountId, periodKey } },
      })
      return row?.usedSubunits ?? 0
    },
    async reserveBudgetAtomic(input) {
      try {
        return await db.$transaction((tx) => reserveWorkforceBudgetTx(tx, input))
      } catch (error) {
        const code = (error as { code?: string }).code
        if (code === 'BUDGET_RACE') {
          return { ok: false, code: 'CONFLICT', message: 'Budget reservation race; retry' }
        }
        throw error
      }
    },
  }
}