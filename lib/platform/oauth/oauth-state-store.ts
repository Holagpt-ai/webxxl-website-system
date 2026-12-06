import type { PrismaClient } from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import type { OAuthStatePayload } from '@/lib/platform/oauth/signed-state'
import { verifySignedOAuthState } from '@/lib/platform/oauth/signed-state'

function nonceKey(purpose: string, nonce: string): string {
  return `${purpose}:${nonce}`
}

/**
 * Verifies signature/expiry then atomically consumes the nonce (single-use).
 * Replay of the same state after consumption returns STATE_ALREADY_USED.
 */
export async function verifyAndConsumeSignedOAuthState(
  state: string,
  expectedPurpose: string,
  db: PrismaClient = defaultPrisma,
): Promise<{ ok: true; payload: OAuthStatePayload } | { ok: false; code: string; message: string }> {
  const verified = verifySignedOAuthState(state, expectedPurpose)
  if (!verified.ok) return verified

  try {
    await db.oAuthStateNonce.create({
      data: {
        id: nonceKey(expectedPurpose, verified.payload.nonce),
        purpose: expectedPurpose,
        nonce: verified.payload.nonce,
        expiresAt: new Date(verified.payload.exp * 1000),
      },
    })
    return verified
  } catch (error) {
    if (typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002') {
      return { ok: false, code: 'STATE_ALREADY_USED', message: 'OAuth state was already consumed' }
    }
    throw error
  }
}