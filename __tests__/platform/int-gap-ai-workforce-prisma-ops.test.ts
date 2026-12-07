import { describe, expect, it, vi } from 'vitest'
import {
  bindApprovalAndPreparationTx,
  reserveWorkforceBudgetTx,
} from '@/lib/platform/ai-workforce-execution/orchestration-prisma-ops'
import type { AiWorkforcePreparation } from '@/lib/platform/ai-workforce-execution/types'

type BudgetReservation = {
  customerAccountId: string
  periodKey: string
  idempotencyKey: string
  requestFingerprint: string
  amountSubunits: number
}

function createBudgetTxHarness() {
  const reservations = new Map<string, BudgetReservation>()
  const periods = new Map<string, number>()
  const key = (a: string, p: string, k: string) => `${a}|${p}|${k}`
  const periodKey = (a: string, p: string) => `${a}|${p}`

  const tx = {
    aiWorkforceBudgetReservation: {
      findUnique: vi.fn(async ({ where }: { where: { customerAccountId_periodKey_idempotencyKey: BudgetReservation } }) => {
        const w = where.customerAccountId_periodKey_idempotencyKey
        return reservations.get(key(w.customerAccountId, w.periodKey, w.idempotencyKey)) ?? null
      }),
      create: vi.fn(async ({ data }: { data: BudgetReservation }) => {
        const k = key(data.customerAccountId, data.periodKey, data.idempotencyKey)
        if (reservations.has(k)) {
          const err = new Error('unique') as Error & { code: string }
          err.code = 'P2002'
          throw err
        }
        reservations.set(k, data)
      }),
    },
    aiWorkforceBudgetPeriod: {
      findUnique: vi.fn(async ({ where }: { where: { customerAccountId_periodKey: { customerAccountId: string; periodKey: string } } }) => {
        const used = periods.get(periodKey(where.customerAccountId_periodKey.customerAccountId, where.customerAccountId_periodKey.periodKey))
        if (used === undefined) return null
        return { usedSubunits: used }
      }),
      create: vi.fn(async ({ data }: { data: { customerAccountId: string; periodKey: string; usedSubunits: number } }) => {
        const pk = periodKey(data.customerAccountId, data.periodKey)
        if (periods.has(pk)) {
          const err = new Error('unique') as Error & { code: string }
          err.code = 'P2002'
          throw err
        }
        periods.set(pk, data.usedSubunits)
      }),
      updateMany: vi.fn(async ({ where, data }: { where: { usedSubunits: number }; data: { usedSubunits: { increment: number } } }) => {
        const entries = [...periods.entries()]
        const match = entries.find(([, used]) => used === where.usedSubunits)
        if (!match) return { count: 0 }
        periods.set(match[0], match[1] + data.usedSubunits.increment)
        return { count: 1 }
      }),
    },
  }
  return { tx: tx as never, reservations, periods }
}

describe('INT-GAP-AI prisma orchestration ops', () => {
  it('rejects budget replay when fingerprint changes', async () => {
    const { tx } = createBudgetTxHarness()
  const input = {
      customerAccountId: 'acct_a',
      periodKey: '2026-12',
      idempotencyKey: 'prep-1',
      requestFingerprint: 'fp_a',
      amountSubunits: 2,
      hardCeilingSubunits: 100,
    }
    expect(await reserveWorkforceBudgetTx(tx, input)).toEqual({ ok: true })
    const conflict = await reserveWorkforceBudgetTx(tx, {
      ...input,
      requestFingerprint: 'fp_b',
    })
    expect(conflict.ok).toBe(false)
    if (conflict.ok) return
    expect(conflict.code).toBe('IDEMPOTENCY_CONFLICT')
  })

  it('accepts idempotent budget reservation replay with matching fingerprint', async () => {
    const { tx } = createBudgetTxHarness()
    const input = {
      customerAccountId: 'acct_a',
      periodKey: '2026-12',
      idempotencyKey: 'prep-1',
      requestFingerprint: 'fp_a',
      amountSubunits: 2,
      hardCeilingSubunits: 100,
    }
    expect(await reserveWorkforceBudgetTx(tx, input)).toEqual({ ok: true })
    expect(await reserveWorkforceBudgetTx(tx, input)).toEqual({ ok: true })
  })

  it('rolls back consumed approval when preparation is not pending', async () => {
    const approvals = new Map<string, { id: string; status: string; useCount: number; maxUses: number; expiresAt: Date; preparationId: string; customerAccountId: string; actionHash: string; allowedDecision: string; toolKey: string; issuerUserId: string; createdAt: Date }>()
    const preparations = new Map<string, { id: string; status: string; customerAccountId: string }>()
    approvals.set('apr_1', {
      id: 'apr_1',
      preparationId: 'prep_1',
      customerAccountId: 'acct_a',
      toolKey: 't',
      actionHash: 'hash',
      allowedDecision: 'APPROVED',
      status: 'ACTIVE',
      issuerUserId: 'staff',
      expiresAt: new Date(Date.now() + 60_000),
      useCount: 0,
      maxUses: 1,
      createdAt: new Date(),
    })
    preparations.set('prep_1', { id: 'prep_1', status: 'APPROVED_EFFECT_BLOCKED', customerAccountId: 'acct_a' })

    const tx = {
      aiWorkforcePreparationApprovalRecord: {
        findUnique: vi.fn(async ({ where }: { where: { id: string } }) => approvals.get(where.id) ?? null),
        updateMany: vi.fn(async () => ({ count: 1 })),
        update: vi.fn(),
      },
      aiWorkforcePreparationRecord: {
        updateMany: vi.fn(async () => ({ count: 0 })),
      },
    }

    await expect(
      bindApprovalAndPreparationTx(tx as never, {
        approvalId: 'apr_1',
        customerAccountId: 'acct_a',
        preparationId: 'prep_1',
        actionHash: 'hash',
        decision: 'APPROVED',
        at: new Date(),
        preparationUpdate: {
          status: 'APPROVED_EFFECT_BLOCKED',
          approvalId: 'apr_1',
          approverUserId: 'staff',
          workflow: {} as AiWorkforcePreparation['workflow'],
          coverageState: 'PREPARATION_ONLY',
        },
      }),
    ).rejects.toThrow()
  })
})