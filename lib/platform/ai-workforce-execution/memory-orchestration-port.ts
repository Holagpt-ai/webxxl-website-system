import { newAiWorkforceApprovalId, newAiWorkforcePreparationId } from '@/lib/platform/ai-workforce-execution/durable-ids'
import type { AiWorkforcePreparationApprovalRecord } from '@/lib/platform/ai-workforce-execution/approval-records'
import type { WorkforceOrchestrationPort } from '@/lib/platform/ai-workforce-execution/orchestration-port'
import { verifyAccountWorkforcePreparationApproval } from '@/lib/platform/ai-workforce-execution/approval-records'
import {
  idempotencyScope,
  type AiWorkforceOrchestrationStore,
} from '@/lib/platform/ai-workforce-execution/store'
import type { AiWorkforcePreparation } from '@/lib/platform/ai-workforce-execution/types'

export function createMemoryOrchestrationPort(store: AiWorkforceOrchestrationStore): WorkforceOrchestrationPort {
  return {
    kind: 'memory',
    async nextId() {
      return newAiWorkforcePreparationId()
    },
    async nextApprovalId() {
      return newAiWorkforceApprovalId()
    },
    async findPreparationById(id) {
      return store.preparations.get(id) ?? null
    },
    async findPreparationByIdempotency(customerAccountId, idempotencyKey) {
      const scope = idempotencyScope(customerAccountId, idempotencyKey)
      const id = store.byIdempotency.get(scope)
      if (!id) return null
      return store.preparations.get(id) ?? null
    },
    async bindApprovalAndPreparationAtomic(input) {
      const verified = await this.consumeApprovalAtomic({
        approvalId: input.approvalId,
        customerAccountId: input.customerAccountId,
        preparationId: input.preparationId,
        actionHash: input.actionHash,
        decision: input.decision,
        at: input.at,
      })
      if (!verified.ok) return verified
      const current = store.preparations.get(input.preparationId)
      if (!current || current.status !== 'PENDING_APPROVAL') {
        return { ok: false, code: 'APPROVAL_ALREADY_BOUND', message: 'Preparation already has a human decision' }
      }
      const updated = { ...current, ...input.preparationUpdate, replayed: false }
      store.preparations.set(updated.id, updated)
      return verified
    },
    async savePreparation(preparation) {
      const existing = store.preparations.get(preparation.id)
      if (existing && existing.status !== 'PENDING_APPROVAL' && preparation.status !== existing.status) {
        throw Object.assign(new Error('Terminal preparation is immutable'), { code: 'CONFLICT' })
      }
      store.preparations.set(preparation.id, preparation)
      store.byIdempotency.set(
        idempotencyScope(preparation.customerAccountId, preparation.idempotencyKey),
        preparation.id,
      )
    },
    async getApproval(id) {
      return store.approvals.get(id) ?? null
    },
    async saveApproval(approval) {
      store.approvals.set(approval.id, approval)
    },
    async consumeApprovalAtomic(input) {
      const verified = verifyAccountWorkforcePreparationApproval(store, {
        approvalId: input.approvalId,
        customerAccountId: input.customerAccountId,
        preparationId: input.preparationId,
        actionHash: input.actionHash,
        decision: input.decision,
        consume: true,
        at: input.at,
      })
      if (!verified.ok) return { ok: false, code: verified.code, message: verified.message }
      return { ok: true, approval: verified.value.approval }
    },
    async isAccountPaused(customerAccountId) {
      return store.pauses.get(customerAccountId)?.active === true
    },
    async upsertAccountPause(input) {
      store.pauses.set(input.customerAccountId, {
        customerAccountId: input.customerAccountId,
        active: input.active,
        reason: input.reason,
        setByUserId: input.setByUserId,
        updatedAt: input.updatedAt.toISOString(),
      })
    },
    async periodUsageSubunits(customerAccountId, periodKey) {
      let total = 0
      for (const row of store.budget.values()) {
        if (row.customerAccountId === customerAccountId && row.periodKey === periodKey) {
          total += row.amountSubunits
        }
      }
      return total
    },
    async reserveBudgetAtomic(input) {
      const scope = idempotencyScope(input.customerAccountId, input.idempotencyKey)
      const prior = store.budget.get(scope)
      if (prior) {
        if (prior.requestFingerprint && prior.requestFingerprint !== input.requestFingerprint) {
          return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Budget idempotency fingerprint mismatch' }
        }
        return { ok: true }
      }
      let used = 0
      for (const row of store.budget.values()) {
        if (row.customerAccountId === input.customerAccountId && row.periodKey === input.periodKey) {
          used += row.amountSubunits
        }
      }
      if (used + input.amountSubunits > input.hardCeilingSubunits) {
        return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Account AI preparation ceiling exceeded' }
      }
      store.budget.set(scope, {
        idempotencyKey: input.idempotencyKey,
        customerAccountId: input.customerAccountId,
        amountSubunits: input.amountSubunits,
        periodKey: input.periodKey,
        requestFingerprint: input.requestFingerprint,
      })
      return { ok: true }
    },
  }
}