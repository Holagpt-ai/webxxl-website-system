import type { PrismaClient } from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import type { CommsErrorCode } from '@/lib/platform/comms/types'

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

const TERMINAL_RELEASE_CLAIM = new Set(['BLOCKED', 'AWAITING_WALLET', 'FAILED'])

/**
 * Atomically claims the intent for one in-flight provider dispatch.
 * Unique intentId prevents concurrent different idempotency keys from both calling the provider.
 */
export async function acquireCommunicationIntentDispatchClaim(
  input: { intentId: string; customerAccountId: string; idempotencyKey: string },
  db: PrismaClient = defaultPrisma,
): Promise<{ ok: true } | { ok: false; code: CommsErrorCode; message: string }> {
  try {
    await db.communicationIntentDispatchClaim.create({
      data: {
        intentId: input.intentId,
        customerAccountId: input.customerAccountId,
        idempotencyKey: input.idempotencyKey,
      },
    })
    return { ok: true }
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const existing = await db.communicationIntentDispatchClaim.findUnique({
      where: { intentId: input.intentId },
    })
    if (!existing) {
      return { ok: false, code: 'CONFLICT', message: 'Dispatch claim race; retry' }
    }
    if (existing.customerAccountId !== input.customerAccountId) {
      return { ok: false, code: 'FORBIDDEN', message: 'Dispatch claim tenant mismatch' }
    }
    if (existing.idempotencyKey === input.idempotencyKey) {
      return { ok: true }
    }
    return {
      ok: false,
      code: 'CONFLICT',
      message: 'Intent already claimed by an in-flight dispatch attempt',
    }
  }
}

export async function releaseCommunicationIntentDispatchClaim(
  intentId: string,
  attemptStatus: string,
  db: PrismaClient = defaultPrisma,
): Promise<void> {
  if (!TERMINAL_RELEASE_CLAIM.has(attemptStatus)) return
  try {
    await db.communicationIntentDispatchClaim.delete({ where: { intentId } })
  } catch {
    // Claim may already be absent on idempotent replay.
  }
}