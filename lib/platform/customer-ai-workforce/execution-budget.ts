import type { Prisma } from '@prisma/client'
import { customerAiUsagePeriodKey } from '@/config/customer-ai-workforce'

type Tx = Prisma.TransactionClient

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

export async function commitCustomerAiModelUsageBudget(
  tx: Tx,
  input: {
    customerAccountId: string
    employeeId: string
    periodKey?: string
    idempotencyKey: string
    requestFingerprint: string
    tokenSubunits: number
    accountHardCeilingSubunits: number
    employeeHardCeilingSubunits: number
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const periodKey = input.periodKey ?? customerAiUsagePeriodKey()
  if (input.tokenSubunits < 1) return { ok: true }

  const existing = await tx.customerAiExecutionBudgetReservation.findUnique({
    where: {
      customerAccountId_employeeId_idempotencyKey: {
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        idempotencyKey: input.idempotencyKey,
      },
    },
  })
  if (existing) {
    if (existing.requestFingerprint !== input.requestFingerprint) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
    }
    if (existing.consumed) return { ok: true }
  }

  const accountCounter = await tx.customerAiAccountBudgetCounter.findUnique({
    where: { customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey } },
  })
  const accountUsed = accountCounter?.reservedSubunits ?? 0
  if (accountUsed + input.tokenSubunits > input.accountHardCeilingSubunits) {
    return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Account AI execution budget exhausted' }
  }

  const employeeCounter = await tx.customerAiEmployeeUsageCounter.findUnique({
    where: { employeeId_periodKey: { employeeId: input.employeeId, periodKey } },
  })
  const employeeTokens = employeeCounter?.tokensReserved ?? 0
  if (employeeTokens + input.tokenSubunits > input.employeeHardCeilingSubunits) {
    return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Employee AI execution budget exhausted' }
  }

  if (!existing) {
    try {
      await tx.customerAiExecutionBudgetReservation.create({
        data: {
          customerAccountId: input.customerAccountId,
          employeeId: input.employeeId,
          periodKey,
          idempotencyKey: input.idempotencyKey,
          requestFingerprint: input.requestFingerprint,
          amountSubunits: input.tokenSubunits,
          consumed: true,
        },
      })
    } catch (error) {
      if (!isP2002(error)) throw error
      const raced = await tx.customerAiExecutionBudgetReservation.findUnique({
        where: {
          customerAccountId_employeeId_idempotencyKey: {
            customerAccountId: input.customerAccountId,
            employeeId: input.employeeId,
            idempotencyKey: input.idempotencyKey,
          },
        },
      })
      if (!raced || raced.requestFingerprint !== input.requestFingerprint) {
        return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
      }
      if (raced.consumed) return { ok: true }
    }
  } else if (!existing.consumed) {
    await tx.customerAiExecutionBudgetReservation.update({
      where: { id: existing.id },
      data: { consumed: true, amountSubunits: input.tokenSubunits },
    })
  }

  if (!accountCounter) {
    await tx.customerAiAccountBudgetCounter.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey,
        reservedSubunits: input.tokenSubunits,
        executionCount: 1,
      },
    })
  } else {
    const accountInc = await tx.customerAiAccountBudgetCounter.updateMany({
      where: {
        customerAccountId: input.customerAccountId,
        periodKey,
        reservedSubunits: accountUsed,
      },
      data: { reservedSubunits: { increment: input.tokenSubunits }, executionCount: { increment: 1 } },
    })
    if (accountInc.count !== 1) {
      return { ok: false, code: 'CONFLICT', message: 'Concurrent account budget race' }
    }
  }

  if (!employeeCounter) {
    await tx.customerAiEmployeeUsageCounter.create({
      data: {
        employeeId: input.employeeId,
        customerAccountId: input.customerAccountId,
        periodKey,
        tokensReserved: input.tokenSubunits,
        toolCallsAuthorized: 0,
      },
    })
  } else {
    await tx.customerAiEmployeeUsageCounter.updateMany({
      where: { employeeId: input.employeeId, periodKey, tokensReserved: employeeTokens },
      data: { tokensReserved: { increment: input.tokenSubunits } },
    })
  }

  return { ok: true }
}