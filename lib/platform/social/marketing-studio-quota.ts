import type { Prisma } from '@prisma/client'
import { marketingStudioQuotaPolicy } from '@/config/social-marketing'

type Tx = Prisma.TransactionClient

/**
 * Atomically increments the period counter before an external Postiz API call.
 * Rolls back with the surrounding transaction when quota is exhausted.
 */
export async function reservePostizApiQuotaSlot(
  tx: Tx,
  input: { customerAccountId: string; periodKey: string },
): Promise<{ ok: true; usedAfter: number } | { ok: false; code: string; message: string }> {
  const policy = marketingStudioQuotaPolicy()
  const limit = policy.providerApiCallsPerAccountMonth

  const existing = await tx.marketingStudioQuotaCounter.findUnique({
    where: {
      customerAccountId_periodKey_operation: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        operation: 'postiz_api',
      },
    },
  })

  if (!existing) {
    try {
      await tx.marketingStudioQuotaCounter.create({
        data: {
          customerAccountId: input.customerAccountId,
          periodKey: input.periodKey,
          operation: 'postiz_api',
          usedUnits: 1,
        },
      })
      return { ok: true, usedAfter: 1 }
    } catch (error) {
      if (typeof error === 'object' && error !== null && (error as { code?: string }).code !== 'P2002') {
        throw error
      }
    }
  }

  const reserved = await tx.marketingStudioQuotaCounter.updateMany({
    where: {
      customerAccountId: input.customerAccountId,
      periodKey: input.periodKey,
      operation: 'postiz_api',
      usedUnits: { lt: limit },
    },
    data: { usedUnits: { increment: 1 } },
  })
  if (reserved.count !== 1) {
    return { ok: false, code: 'QUOTA_EXCEEDED', message: 'Postiz API quota exceeded' }
  }

  const row = await tx.marketingStudioQuotaCounter.findUnique({
    where: {
      customerAccountId_periodKey_operation: {
        customerAccountId: input.customerAccountId,
        periodKey: input.periodKey,
        operation: 'postiz_api',
      },
    },
  })
  return { ok: true, usedAfter: row?.usedUnits ?? limit }
}