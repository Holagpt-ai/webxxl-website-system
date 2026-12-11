import type { Prisma } from '@prisma/client'
import { customerAiUsagePeriodKey } from '@/config/customer-ai-workforce'

type Tx = Prisma.TransactionClient

function isP2002(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

async function loadReservation(
  tx: Tx,
  input: { customerAccountId: string; employeeId: string; idempotencyKey: string },
) {
  return tx.customerAiExecutionBudgetReservation.findUnique({
    where: {
      customerAccountId_employeeId_idempotencyKey: {
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        idempotencyKey: input.idempotencyKey,
      },
    },
  })
}

async function incrementCounters(
  tx: Tx,
  input: {
    customerAccountId: string
    employeeId: string
    periodKey: string
    deltaSubunits: number
    accountUsedBefore: number
    employeeTokensBefore: number
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  if (input.deltaSubunits === 0) return { ok: true }
  const accountCounter = await tx.customerAiAccountBudgetCounter.findUnique({
    where: { customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey: input.periodKey } },
  })
  if (!accountCounter) {
    if (input.deltaSubunits < 0) return { ok: false, code: 'CONFLICT', message: 'Account counter missing for release' }
    await tx.customerAiAccountBudgetCounter.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        reservedSubunits: input.deltaSubunits,
        executionCount: 1,
      },
    })
  } else {
    const accountInc = await tx.customerAiAccountBudgetCounter.updateMany({
      where: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        reservedSubunits: accountCounter.reservedSubunits,
      },
      data: { reservedSubunits: { increment: input.deltaSubunits }, executionCount: { increment: input.deltaSubunits > 0 ? 1 : 0 } },
    })
    if (accountInc.count !== 1) {
      return { ok: false, code: 'CONFLICT', message: 'Concurrent account budget race' }
    }
  }
  const employeeCounter = await tx.customerAiEmployeeUsageCounter.findUnique({
    where: { employeeId_periodKey: { employeeId: input.employeeId, periodKey: input.periodKey } },
  })
  if (!employeeCounter) {
    if (input.deltaSubunits < 0) return { ok: false, code: 'CONFLICT', message: 'Employee counter missing for release' }
    await tx.customerAiEmployeeUsageCounter.create({
      data: {
        employeeId: input.employeeId,
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        tokensReserved: input.deltaSubunits,
        toolCallsAuthorized: 0,
      },
    })
  } else {
    const employeeInc = await tx.customerAiEmployeeUsageCounter.updateMany({
      where: { employeeId: input.employeeId, periodKey: input.periodKey, tokensReserved: employeeCounter.tokensReserved },
      data: { tokensReserved: { increment: input.deltaSubunits } },
    })
    if (employeeInc.count !== 1) {
      return { ok: false, code: 'CONFLICT', message: 'Concurrent employee budget race' }
    }
  }
  return { ok: true }
}

/** Conservative pre-inference reservation (consumed=false until settlement). */
export async function reserveCustomerAiModelUsageBudget(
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
): Promise<{ ok: true; reservedSubunits: number } | { ok: false; code: string; message: string }> {
  const periodKey = input.periodKey ?? customerAiUsagePeriodKey()
  if (input.tokenSubunits < 1) return { ok: true, reservedSubunits: 0 }

  const existing = await loadReservation(tx, input)
  if (existing) {
    if (existing.requestFingerprint !== input.requestFingerprint) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
    }
    if (existing.consumed) return { ok: true, reservedSubunits: existing.amountSubunits }
    return { ok: true, reservedSubunits: existing.amountSubunits }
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

  try {
    await tx.customerAiExecutionBudgetReservation.create({
      data: {
        customerAccountId: input.customerAccountId,
        employeeId: input.employeeId,
        periodKey,
        idempotencyKey: input.idempotencyKey,
        requestFingerprint: input.requestFingerprint,
        amountSubunits: input.tokenSubunits,
        consumed: false,
      },
    })
  } catch (error) {
    if (!isP2002(error)) throw error
    const raced = await loadReservation(tx, input)
    if (!raced || raced.requestFingerprint !== input.requestFingerprint) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
    }
    if (raced.consumed) return { ok: true, reservedSubunits: raced.amountSubunits }
    return { ok: true, reservedSubunits: raced.amountSubunits }
  }

  const inc = await incrementCounters(tx, {
    customerAccountId: input.customerAccountId,
    employeeId: input.employeeId,
    periodKey,
    deltaSubunits: input.tokenSubunits,
    accountUsedBefore: accountUsed,
    employeeTokensBefore: employeeTokens,
  })
  if (!inc.ok) return inc
  return { ok: true, reservedSubunits: input.tokenSubunits }
}

export async function settleCustomerAiModelUsageBudget(
  tx: Tx,
  input: {
    customerAccountId: string
    employeeId: string
    periodKey?: string
    idempotencyKey: string
    requestFingerprint: string
    verifiedTokenSubunits: number
    accountHardCeilingSubunits: number
    employeeHardCeilingSubunits: number
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const periodKey = input.periodKey ?? customerAiUsagePeriodKey()
  const existing = await loadReservation(tx, input)
  if (!existing) {
    return { ok: false, code: 'NOT_FOUND', message: 'Missing budget reservation for settlement' }
  }
  if (existing.requestFingerprint !== input.requestFingerprint) {
    return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
  }
  if (existing.consumed) return { ok: true }

  const actual = Math.max(1, input.verifiedTokenSubunits)
  const reserved = existing.amountSubunits
  const delta = actual - reserved

  if (delta > 0) {
    const accountCounter = await tx.customerAiAccountBudgetCounter.findUnique({
      where: { customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey } },
    })
    const accountUsed = accountCounter?.reservedSubunits ?? 0
    if (accountUsed + delta > input.accountHardCeilingSubunits) {
      return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Verified usage exceeds account ceiling' }
    }
    const employeeCounter = await tx.customerAiEmployeeUsageCounter.findUnique({
      where: { employeeId_periodKey: { employeeId: input.employeeId, periodKey } },
    })
    const employeeTokens = employeeCounter?.tokensReserved ?? 0
    if (employeeTokens + delta > input.employeeHardCeilingSubunits) {
      return { ok: false, code: 'BUDGET_EXCEEDED', message: 'Verified usage exceeds employee ceiling' }
    }
    const inc = await incrementCounters(tx, {
      customerAccountId: input.customerAccountId,
      employeeId: input.employeeId,
      periodKey,
      deltaSubunits: delta,
      accountUsedBefore: accountUsed,
      employeeTokensBefore: employeeTokens,
    })
    if (!inc.ok) return inc
  } else if (delta < 0) {
    const accountCounter = await tx.customerAiAccountBudgetCounter.findUnique({
      where: { customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey } },
    })
    const employeeCounter = await tx.customerAiEmployeeUsageCounter.findUnique({
      where: { employeeId_periodKey: { employeeId: input.employeeId, periodKey } },
    })
    const inc = await incrementCounters(tx, {
      customerAccountId: input.customerAccountId,
      employeeId: input.employeeId,
      periodKey,
      deltaSubunits: delta,
      accountUsedBefore: accountCounter?.reservedSubunits ?? 0,
      employeeTokensBefore: employeeCounter?.tokensReserved ?? 0,
    })
    if (!inc.ok) return inc
  }

  await tx.customerAiExecutionBudgetReservation.update({
    where: { id: existing.id },
    data: { consumed: true, amountSubunits: actual },
  })
  return { ok: true }
}

export async function releaseCustomerAiModelUsageBudget(
  tx: Tx,
  input: {
    customerAccountId: string
    employeeId: string
    idempotencyKey: string
    requestFingerprint: string
  },
): Promise<{ ok: true } | { ok: false; code: string; message: string }> {
  const existing = await loadReservation(tx, input)
  if (!existing) return { ok: true }
  if (existing.requestFingerprint !== input.requestFingerprint) {
    return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Execution budget fingerprint mismatch' }
  }
  if (existing.consumed) return { ok: true }

  const accountCounter = await tx.customerAiAccountBudgetCounter.findUnique({
    where: {
      customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey: existing.periodKey },
    },
  })
  const employeeCounter = await tx.customerAiEmployeeUsageCounter.findUnique({
    where: { employeeId_periodKey: { employeeId: input.employeeId, periodKey: existing.periodKey } },
  })
  const inc = await incrementCounters(tx, {
    customerAccountId: input.customerAccountId,
    employeeId: input.employeeId,
    periodKey: existing.periodKey,
    deltaSubunits: -existing.amountSubunits,
    accountUsedBefore: accountCounter?.reservedSubunits ?? 0,
    employeeTokensBefore: employeeCounter?.tokensReserved ?? 0,
  })
  if (!inc.ok) return inc
  await tx.customerAiExecutionBudgetReservation.delete({ where: { id: existing.id } })
  return { ok: true }
}

/** Post-inference atomic commit (mock / legacy tests). */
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
  const reserved = await reserveCustomerAiModelUsageBudget(tx, input)
  if (!reserved.ok) return reserved
  if (reserved.reservedSubunits < 1) return { ok: true }
  return settleCustomerAiModelUsageBudget(tx, {
    customerAccountId: input.customerAccountId,
    employeeId: input.employeeId,
    periodKey: input.periodKey,
    idempotencyKey: input.idempotencyKey,
    requestFingerprint: input.requestFingerprint,
    verifiedTokenSubunits: input.tokenSubunits,
    accountHardCeilingSubunits: input.accountHardCeilingSubunits,
    employeeHardCeilingSubunits: input.employeeHardCeilingSubunits,
  })
}