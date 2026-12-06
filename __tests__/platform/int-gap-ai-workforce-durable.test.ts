import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  ABMED_AESTHETICS_ACCOUNT_ID,
  ABMED_PHYSICIANS_ACCOUNT_ID,
} from '@/lib/platform/fixtures/abmed'
import { createMemoryOrchestrationPort } from '@/lib/platform/ai-workforce-execution/memory-orchestration-port'
import {
  bindHumanApprovedActionAsync,
  issueAccountWorkforcePreparationApprovalAsync,
  prepareAccountWorkforceActionAsync,
} from '@/lib/platform/ai-workforce-execution/orchestration-async'
import { createAiWorkforceOrchestrationStore } from '@/lib/platform/ai-workforce-execution/store'
import { commitCustomerAiModelUsageBudget } from '@/lib/platform/customer-ai-workforce/execution-budget'
import { classifyToolRuntimeMode } from '@/lib/platform/ai-tools/tool-runtime'

const AESTHETICS = ABMED_AESTHETICS_ACCOUNT_ID
const OPERATOR = 'user_abmed_aesthetics_operator'
const STAFF = 'user_abmed_staff_operator'

describe('INT-GAP-AI durable safeguards', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('replays durable preparation idempotency across port rehydration', async () => {
    const store = createAiWorkforceOrchestrationStore()
    const port = createMemoryOrchestrationPort(store)
    const first = await prepareAccountWorkforceActionAsync(port, {
      customerAccountId: AESTHETICS,
      actorUserId: OPERATOR,
      toolKey: 'crm.contacts.search',
      idempotencyKey: 'durable-replay-1',
    })
    expect(first.ok).toBe(true)
    const secondPort = createMemoryOrchestrationPort(store)
    const second = await prepareAccountWorkforceActionAsync(secondPort, {
      customerAccountId: AESTHETICS,
      actorUserId: OPERATOR,
      toolKey: 'crm.contacts.search',
      idempotencyKey: 'durable-replay-1',
    })
    expect(second.ok).toBe(true)
    if (!second.ok || !first.ok) return
    expect(second.value.replayed).toBe(true)
    expect(second.value.id).toBe(first.value.id)
  })

  it('atomically exhausts workforce preparation approvals', async () => {
    const store = createAiWorkforceOrchestrationStore()
    const port = createMemoryOrchestrationPort(store)
    const prepared = await prepareAccountWorkforceActionAsync(port, {
      customerAccountId: AESTHETICS,
      actorUserId: OPERATOR,
      toolKey: 'communications.requestApproval',
      idempotencyKey: 'approval-atomic',
    })
    expect(prepared.ok).toBe(true)
    if (!prepared.ok) return
    const issued = await issueAccountWorkforcePreparationApprovalAsync(port, {
      customerAccountId: AESTHETICS,
      preparationId: prepared.value.id,
      issuerUserId: STAFF,
      issuerIsStaff: true,
      allowedDecision: 'APPROVED',
    })
    expect(issued.ok).toBe(true)
    if (!issued.ok) return
    const bound = await bindHumanApprovedActionAsync(port, {
      customerAccountId: AESTHETICS,
      preparationId: prepared.value.id,
      approverUserId: STAFF,
      approverIsStaff: true,
      approvalId: issued.value.approvalId,
      actionHash: prepared.value.actionHash,
      decision: 'APPROVED',
    })
    expect(bound.ok).toBe(true)
    const exhausted = await port.consumeApprovalAtomic({
      approvalId: issued.value.approvalId,
      customerAccountId: AESTHETICS,
      preparationId: prepared.value.id,
      actionHash: prepared.value.actionHash,
      decision: 'APPROVED',
      at: new Date(),
    })
    expect(exhausted.ok).toBe(false)
    if (exhausted.ok) return
    expect(exhausted.code).toBe('APPROVAL_EXHAUSTED')
  })

  it('rejects concurrent AI execution budget overspend', async () => {
    const tx = {
      customerAiExecutionBudgetReservation: {
        findUnique: vi.fn().mockResolvedValue(null),
        create: vi.fn(),
      },
      customerAiAccountBudgetCounter: {
        findUnique: vi.fn().mockResolvedValue({ reservedSubunits: 49_999, executionCount: 1 }),
        create: vi.fn(),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
      customerAiEmployeeUsageCounter: {
        findUnique: vi.fn().mockResolvedValue({ tokensReserved: 0 }),
        create: vi.fn(),
        updateMany: vi.fn(),
      },
    }
    const result = await commitCustomerAiModelUsageBudget(tx as never, {
      customerAccountId: AESTHETICS,
      employeeId: 'emp_test',
      tokenSubunits: 2,
      accountHardCeilingSubunits: 50_000,
      employeeHardCeilingSubunits: 10_000,
      idempotencyKey: 'exec-budget-1',
      requestFingerprint: 'fp_budget',
      periodKey: '2026-12',
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('BUDGET_EXCEEDED')
  })

  it('classifies prohibited and approval-required tools', () => {
    expect(classifyToolRuntimeMode('db.rawQuery')).toBe('PROHIBITED')
    expect(classifyToolRuntimeMode('crm.tasks.create')).toBe('APPROVAL_REQUIRED')
    expect(classifyToolRuntimeMode('crm.contacts.search')).toBe('READ_ONLY')
  })

  it('denies cross-tenant preparation via sibling billing group', async () => {
    const store = createAiWorkforceOrchestrationStore()
    const port = createMemoryOrchestrationPort(store)
    const siblings = new Map<string, string[]>([['group_abmed', [AESTHETICS, ABMED_PHYSICIANS_ACCOUNT_ID]]])
    const result = await prepareAccountWorkforceActionAsync(port, {
      customerAccountId: AESTHETICS,
      actorUserId: OPERATOR,
      toolKey: 'crm.contacts.search',
      idempotencyKey: 'sibling-durable',
      targetAccountId: ABMED_PHYSICIANS_ACCOUNT_ID,
      operatingMemberships: [{ userId: OPERATOR, customerAccountId: AESTHETICS }],
      billingGroupSiblingAccounts: siblings,
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('FORBIDDEN')
  })
})