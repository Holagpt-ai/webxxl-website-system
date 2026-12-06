import type { Prisma } from '@prisma/client'
import { customerAiUsagePeriodKey } from '@/config/customer-ai-workforce'

type Tx = Prisma.TransactionClient

export async function reserveCustomerAiExecutionBudget(
  tx: Tx,
  input: {
    customerAccountId: string
    amountSubunits: number
    hardCeilingSubunits: number
    periodKey?: string
  },
): Promise<{ ok: true; usedAfter: number } | { ok: false; code: string; message: string }> {
  const periodKey = input.periodKey ?? customerAiUsagePeriodKey()
  const existing = await tx.customerAiAccountBudgetCounter.findUnique({
    where: { customerAccountId_periodKey: { customerAccountId: input.customerAccountId, periodKey } },
  })
  const used = existing?.reservedSubunits ?? 0
  if (used + input.amountSubunits > input.hardCeilingSubunits) {
    return { ok: false, code: 'BUDGET_EXCEEDED', message: 'AI execution budget exhausted' }
  }
  if (!existing) {
    await tx.customerAiAccountBudgetCounter.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey,
        reservedSubunits: input.amountSubunits,
        executionCount: 1,
      },
    })
    return { ok: true, usedAfter: input.amountSubunits }
  }
  const updated = await tx.customerAiAccountBudgetCounter.updateMany({
    where: {
      customerAccountId: input.customerAccountId,
      periodKey,
      reservedSubunits: used,
    },
    data: {
      reservedSubunits: { increment: input.amountSubunits },
      executionCount: { increment: 1 },
    },
  })
  if (updated.count !== 1) {
    return { ok: false, code: 'CONFLICT', message: 'Concurrent budget reservation race' }
  }
  return { ok: true, usedAfter: used + input.amountSubunits }
}