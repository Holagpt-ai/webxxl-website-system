import { afterEach, describe, expect, it, vi } from 'vitest'
import { buildCustomerAiExecutionRequestFingerprint } from '@/lib/platform/customer-ai-workforce/execution-fingerprint'
import { runProviderNeutralModelInference } from '@/lib/platform/customer-ai-workforce/model-inference'
import { recoverStaleCustomerAiExecutions } from '@/lib/platform/customer-ai-workforce/employee-execution-service'
import { runCustomerAiEmployeeExecutionWorkflow } from '@/lib/platform/customer-ai-workforce/employee-execution-service'
import { getWorkflowHandler } from '@/lib/platform/workflow/handlers/registry'

vi.mock('@/lib/db', () => ({
  prisma: {
    customerAiExecutionRecord: {
      findMany: vi.fn(),
      findUnique: vi.fn(),
      updateMany: vi.fn(),
    },
  },
}))

describe('INT-GAP-AI execution corrections', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  it('rejects healthcare classification before persistence paths', async () => {
    const { runCustomerAiEmployeeTask } = await import(
      '@/lib/platform/customer-ai-workforce/employee-execution-service'
    )
    const store = {
      findEmployeeById: vi.fn().mockResolvedValue({
        id: 'emp_a',
        customerAccountId: 'acct_a',
        emergencyPaused: false,
        status: 'ACTIVE',
      }),
    } as never
    const result = await runCustomerAiEmployeeTask(store, {
      customerAccountId: 'acct_a',
      employeeId: 'emp_a',
      actorUserId: 'user_a',
      taskKind: 'MODEL_INFERENCE',
      idempotencyKey: 'phi-1',
      inputPayload: { dataClassification: 'PHI' },
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.error).toBe('POLICY_BLOCKED')
  })

  it('fingerprints include managed site and actor fields', () => {
    const a = buildCustomerAiExecutionRequestFingerprint(
      {
        customerAccountId: 'acct_a',
        employeeId: 'emp_a',
        managedSiteId: 'site_a',
        actorUserId: 'user_a',
        taskKind: 'TOOL_READ',
        toolKey: 'crm.contacts.search',
        idempotencyKey: 'k1',
      },
      'GENERAL_BUSINESS',
    )
    const b = buildCustomerAiExecutionRequestFingerprint(
      {
        customerAccountId: 'acct_a',
        employeeId: 'emp_a',
        managedSiteId: 'site_b',
        actorUserId: 'user_a',
        taskKind: 'TOOL_READ',
        toolKey: 'crm.contacts.search',
        idempotencyKey: 'k1',
      },
      'GENERAL_BUSINESS',
    )
    expect(a).not.toBe(b)
  })

  it('blocks live provider when execution flag is on without mock synthetic', () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    const result = runProviderNeutralModelInference({ taskKind: 'MODEL_INFERENCE', locale: 'en' })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.kind).toBe('BLOCKED')
    if (result.kind !== 'BLOCKED') return
    expect(result.code).toBe('PROVIDER_NOT_AUTHORIZED')
  })

  it('recovers stale executions with lease and status predicates', async () => {
    const { prisma } = await import('@/lib/db')
    vi.mocked(prisma.customerAiExecutionRecord.findMany).mockResolvedValueOnce([
      { id: 'exec_1', leaseToken: 'lease_1' },
    ] as never)
    vi.mocked(prisma.customerAiExecutionRecord.updateMany).mockResolvedValueOnce({ count: 1 })
    const count = await recoverStaleCustomerAiExecutions(new Date())
    expect(count).toBe(1)
    expect(prisma.customerAiExecutionRecord.updateMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ leaseToken: 'lease_1', status: { in: ['QUEUED', 'RUNNING'] } }),
      }),
    )
  })

  it('registers CUSTOMER_AI_EMPLOYEE_EXECUTE workflow handler', () => {
    const handler = getWorkflowHandler('CUSTOMER_AI_EMPLOYEE_EXECUTE')
    expect(handler).toBe(runCustomerAiEmployeeExecutionWorkflow)
  })

  it('mock inference attributes usage when synthetic pilot flag is enabled', () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_PILOT_TEST_SYNTHETIC', 'true')
    const result = runProviderNeutralModelInference({ taskKind: 'MODEL_INFERENCE', locale: 'en' })
    expect(result.ok).toBe(true)
    if (!result.ok) return
    expect(result.kind).toBe('MOCK')
    expect(result.tokensAttributed).toBeGreaterThan(0)
    expect(result.structuredOutput).toBeTruthy()
  })

  it('workflow handler denies tenant mismatch', async () => {
    const { prisma } = await import('@/lib/db')
    vi.mocked(prisma.customerAiExecutionRecord.findUnique).mockResolvedValueOnce({
      id: 'exec_1',
      customerAccountId: 'acct_a',
      status: 'RUNNING',
      leaseToken: 'lease',
      leaseExpiresAt: new Date(Date.now() + 60_000),
    } as never)
    const result = await runCustomerAiEmployeeExecutionWorkflow(
      {
        job: { customerAccountId: 'acct_b' } as never,
        attemptNumber: 1,
        leaseToken: 'x',
        leaseFence: 1,
        workerId: 'w',
      },
      { executionRecordId: 'exec_1' },
    )
    expect(result.outcome).toBe('FAILED_TERMINAL')
    if (result.outcome !== 'FAILED_TERMINAL') return
    expect(result.errorCode).toBe('TENANT_MISMATCH')
  })
})