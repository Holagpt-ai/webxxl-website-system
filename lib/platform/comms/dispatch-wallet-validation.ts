import type { CrmConsentChannel, CrmConsentPurpose } from '@prisma/client'
import type { PrismaClient } from '@prisma/client'
import { resolveVerifiedCommunicationQuoteCost } from '@/lib/platform/comms/quote-cost-snapshot'
import type { CommsResult } from '@/lib/platform/comms/types'

type ReservationRow = {
  id: string
  originAccountId: string
  campaignId: string | null
  channel: string | null
  usagePurpose: string | null
  amount: number
  rateVersion: string | null
  requestFingerprint: string | null
  status: string
}

export async function validateDispatchWalletReservation(
  db: PrismaClient,
  input: {
    customerAccountId: string
    intentId: string
    channel: CrmConsentChannel
    purpose: CrmConsentPurpose
    contentHash: string
    quoteId: string | null
    recipientNormalizedAddress: string
    reservation: ReservationRow
  },
): Promise<CommsResult<{ authorizedCredits: number; rateVersion: string }>> {
  const reservation = input.reservation
  if (reservation.status !== 'HELD') {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation is not HELD' }
  }
  if (reservation.campaignId !== input.intentId || reservation.originAccountId !== input.customerAccountId) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation is not bound to this intent and account' }
  }
  if (reservation.channel && reservation.channel !== input.channel) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation channel does not match intent' }
  }
  if (reservation.usagePurpose && reservation.usagePurpose !== input.purpose) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation purpose does not match intent' }
  }

  const settled = await db.messageUsage.findFirst({
    where: { reservationId: reservation.id, status: 'SETTLED' },
    select: { id: true },
  })
  if (settled) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation already settled' }
  }

  const inFlightDispatch = await db.communicationDispatchAttempt.findFirst({
    where: {
      customerAccountId: input.customerAccountId,
      intentId: input.intentId,
      status: { in: ['ACCEPTED_BY_PROVIDER', 'DELIVERED', 'RECONCILIATION_REQUIRED'] },
    },
    select: { id: true, detail: true },
  })
  if (inFlightDispatch) {
    return { ok: false, code: 'CONFLICT', message: 'Reservation already tied to a provider dispatch outcome' }
  }

  if (!input.quoteId) {
    return { ok: false, code: 'FORBIDDEN', message: 'Intent missing bound communication quote for wallet verification' }
  }

  const quote = await db.communicationQuote.findFirst({
    where: { id: input.quoteId, customerAccountId: input.customerAccountId },
  })
  if (!quote) {
    return { ok: false, code: 'NOT_FOUND', message: 'Communication quote not found for wallet verification' }
  }
  if (quote.channel !== input.channel || quote.purpose !== input.purpose) {
    return { ok: false, code: 'FORBIDDEN', message: 'Quote channel/purpose mismatch' }
  }
  if (quote.contentHash && quote.contentHash !== input.contentHash) {
    return { ok: false, code: 'FORBIDDEN', message: 'Quote content hash does not match intent' }
  }

  const verifiedCost = resolveVerifiedCommunicationQuoteCost({
    channel: quote.channel,
    purpose: quote.purpose,
    contentHash: quote.contentHash,
    recipientCount: quote.recipientCount,
    eligibleCount: quote.eligibleCount,
    estimatedUnits: quote.estimatedUnits,
    maxApprovedCredits: quote.maxApprovedCredits,
    ratePlanVersion: quote.ratePlanVersion,
    unitCostVersion: quote.unitCostVersion,
    detail: quote.detail,
  })
  if (!verifiedCost.ok) {
    return { ok: false, code: 'FORBIDDEN', message: 'Server-authorized communication cost unavailable' }
  }
  if (input.contentHash !== verifiedCost.contentHash) {
    return { ok: false, code: 'FORBIDDEN', message: 'Intent content hash does not match verified quote cost' }
  }
  if (quote.recipientCount !== 1 || quote.eligibleCount !== 1) {
    return { ok: false, code: 'FORBIDDEN', message: 'Dispatch wallet verification requires single-recipient quote' }
  }

  if (reservation.amount < verifiedCost.authorizedCredits) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation amount insufficient for authorized cost' }
  }
  if (reservation.rateVersion && reservation.rateVersion !== verifiedCost.rateVersion) {
    return { ok: false, code: 'FORBIDDEN', message: 'Wallet reservation rate version mismatch' }
  }

  return {
    ok: true,
    value: { authorizedCredits: verifiedCost.authorizedCredits, rateVersion: verifiedCost.rateVersion },
  }
}