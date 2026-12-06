import type { CommunicationDispatchStatus, CommunicationIntentStatus } from '@prisma/client'
import { isEmailSendEnabled, isSmsSendEnabled } from '@/config/comms-backend'
import { isResendLiveTransportEnabled, isTwilioLiveTransportEnabled } from '@/config/wallet-backend'
import { prisma } from '@/lib/db'
import { messageMaterialMatchesDigest } from '@/lib/platform/comms/approved-message-digest'
import {
  acquireCommunicationIntentDispatchClaim,
  releaseCommunicationIntentDispatchClaim,
} from '@/lib/platform/comms/dispatch-claim'
import { validateDispatchWalletReservation } from '@/lib/platform/comms/dispatch-wallet-validation'
import { commsProviderDispatchBlocked } from '@/lib/platform/comms/execution-gates'
import { authorizeOutboundCommunication, authorizeOutboundDispatchRetry } from '@/lib/platform/comms/outbound-authorization-gateway'
import type { CommsResult } from '@/lib/platform/comms/types'
import { loadOutboundAuthorizationInput } from '@/lib/platform/comms-execution/outbound-auth-loader'
import { createResendEmailProvider } from '@/lib/platform/providers/resend-email'
import { createTwilioSmsProvider } from '@/lib/platform/providers/twilio-sms'
import type { HttpJsonTransport } from '@/lib/platform/providers/messaging-transport'
import type { ProviderAuthContext } from '@/lib/platform/providers/types'

/** Dispatch statuses where a provider message may exist; another attempt requires reconciliation instead. */
const PROVIDER_MAY_HAVE_MESSAGE = new Set<string>([
  'DISPATCHING',
  'ACCEPTED_BY_PROVIDER',
  'DELIVERED',
  'RECONCILIATION_REQUIRED',
])

export type DispatchMessageContent = {
  /** SMS body. */
  body?: string
  /** Email subject and html. */
  subject?: string
  html?: string
}

export type DispatchCommunicationInput = {
  customerAccountId: string
  actorUserId: string
  intentId: string
  /** Dispatch-attempt idempotency key (distinct from the intent's prepare key). */
  idempotencyKey: string
  /** Must reproduce the intent's content fingerprint. */
  contentVersion: string
  policyVersion: string
  message: DispatchMessageContent
  /**
   * Mock HTTP transports. Providers only honor them under the test-only mock gate;
   * with no transport, dispatch records BLOCKED (LIVE_TRANSPORT_NOT_ACTIVATED).
   */
  transports?: { sms?: HttpJsonTransport; email?: HttpJsonTransport }
}

export type DispatchCommunicationOutcome = {
  attemptId: string
  status: CommunicationDispatchStatus
  intentStatus: string
  providerMessageRef: string | null
  replayed: boolean
  blockedReason?: string
}

type AttemptRow = {
  id: string
  intentId: string
  customerAccountId: string
  status: CommunicationDispatchStatus
  providerMessageRef: string | null
  detail: unknown
}

function blockedReasonFromDetail(detail: unknown): string | undefined {
  if (detail && typeof detail === 'object' && 'reason' in detail) {
    const reason = (detail as { reason?: unknown }).reason
    return typeof reason === 'string' ? reason : undefined
  }
  return undefined
}

function isUniqueViolation(error: unknown): boolean {
  return typeof error === 'object' && error !== null && (error as { code?: string }).code === 'P2002'
}

async function currentIntentStatus(intentId: string, customerAccountId: string, fallback: string): Promise<string> {
  const row = await prisma.communicationIntent.findFirst({
    where: { id: intentId, customerAccountId },
    select: { status: true },
  })
  return row?.status ?? fallback
}

async function replayOutcome(
  attempt: AttemptRow,
  intentStatus: string,
): Promise<CommsResult<DispatchCommunicationOutcome>> {
  return {
    ok: true,
    value: {
      attemptId: attempt.id,
      status: attempt.status,
      intentStatus,
      providerMessageRef: attempt.providerMessageRef,
      replayed: true,
      blockedReason: blockedReasonFromDetail(attempt.detail),
    },
  }
}

async function recordBlockedAttempt(input: {
  intent: { id: string; status: string }
  customerAccountId: string
  idempotencyKey: string
  reason: string
  attemptStatus?: 'BLOCKED' | 'AWAITING_WALLET'
  providerKey?: string
}): Promise<CommsResult<DispatchCommunicationOutcome>> {
  const attemptStatus = input.attemptStatus ?? 'BLOCKED'
  let attempt: AttemptRow
  try {
    attempt = await prisma.communicationDispatchAttempt.create({
      data: {
        intentId: input.intent.id,
        customerAccountId: input.customerAccountId,
        status: attemptStatus,
        providerKey: input.providerKey,
        idempotencyKey: input.idempotencyKey,
        detail: { reason: input.reason },
      },
    })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const raced = await prisma.communicationDispatchAttempt.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
    if (!raced || raced.customerAccountId !== input.customerAccountId || raced.intentId !== input.intent.id) {
      return { ok: false, code: 'CONFLICT', message: 'Dispatch idempotency key conflict' }
    }
    return replayOutcome(raced, input.intent.status)
  }

  let intentStatus = input.intent.status
  if (attemptStatus === 'AWAITING_WALLET' && input.intent.status !== 'AWAITING_WALLET') {
    await prisma.communicationIntent.updateMany({
      where: { id: input.intent.id, customerAccountId: input.customerAccountId },
      data: { status: 'AWAITING_WALLET' },
    })
    intentStatus = 'AWAITING_WALLET'
  }

  return {
    ok: true,
    value: {
      attemptId: attempt.id,
      status: attempt.status,
      intentStatus,
      providerMessageRef: null,
      replayed: false,
      blockedReason: input.reason,
    },
  }
}

/**
 * Guarded dispatch for one prepared single-recipient intent.
 *
 * Re-checks (server-side, never from the request): tenant ownership, DB approval evidence, consent,
 * suppression, sender verification, content fingerprint, and a HELD wallet reservation. Idempotency is
 * enforced on the dispatch key so a retry can never produce a second provider send.
 * Live provider transport is not activated here; only injected mock transports under the test gate can
 * reach ACCEPTED_BY_PROVIDER. Wallet settlement is left to the reconciliation bridge.
 */
export async function dispatchCommunicationIntent(
  input: DispatchCommunicationInput,
): Promise<CommsResult<DispatchCommunicationOutcome>> {
  const intent = await prisma.communicationIntent.findFirst({
    where: { id: input.intentId, customerAccountId: input.customerAccountId },
    include: {
      recipients: true,
      approvals: { where: { decision: 'APPROVED', customerAccountId: input.customerAccountId }, take: 1 },
      dispatchAttempts: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  })
  if (!intent) return { ok: false, code: 'NOT_FOUND', message: 'Intent not found' }

  if (intent.contentVersion && intent.contentVersion !== input.contentVersion) {
    return { ok: false, code: 'FORBIDDEN', message: 'contentVersion does not match prepared intent' }
  }
  if (intent.policyVersion && intent.policyVersion !== input.policyVersion) {
    return { ok: false, code: 'FORBIDDEN', message: 'policyVersion does not match prepared intent' }
  }

  const material = {
    channel: intent.channel,
    body: input.message.body,
    subject: input.message.subject,
    html: input.message.html,
  }
  const expectedDigest =
    intent.approvedMessageDigest ??
    (typeof intent.quoteId === 'string'
      ? ((
          await prisma.communicationQuote.findFirst({
            where: { id: intent.quoteId, customerAccountId: input.customerAccountId },
            select: { detail: true },
          })
        )?.detail as { approvedMessageDigest?: string } | null)?.approvedMessageDigest
      : null)

  if (intent.approvalRequired) {
    if (!expectedDigest) {
      return { ok: false, code: 'FORBIDDEN', message: 'Approved message digest not bound to intent' }
    }
    if (!messageMaterialMatchesDigest(expectedDigest, material)) {
      return { ok: false, code: 'FORBIDDEN', message: 'Dispatch message does not match approved content' }
    }
  } else if (expectedDigest && !messageMaterialMatchesDigest(expectedDigest, material)) {
    return { ok: false, code: 'FORBIDDEN', message: 'Dispatch message does not match approved content' }
  }

  // Idempotent replay never re-evaluates gates or touches the provider.
  const existing = await prisma.communicationDispatchAttempt.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
  })
  if (existing) {
    if (existing.customerAccountId !== input.customerAccountId || existing.intentId !== intent.id) {
      return { ok: false, code: 'CONFLICT', message: 'Dispatch idempotency key bound to another intent' }
    }
    return replayOutcome(existing, intent.status)
  }

  const gateBlock = commsProviderDispatchBlocked()
  if (gateBlock && !gateBlock.ok) {
    return recordBlockedAttempt({
      intent,
      customerAccountId: input.customerAccountId,
      idempotencyKey: input.idempotencyKey,
      reason: gateBlock.code,
    })
  }

  const latest = intent.dispatchAttempts[0]
  if (latest) {
    if (PROVIDER_MAY_HAVE_MESSAGE.has(latest.status)) {
      return { ok: false, code: 'CONFLICT', message: 'Intent already dispatched or awaiting reconciliation' }
    }
    const retry = authorizeOutboundDispatchRetry({
      priorDispatchStatus: latest.status,
      idempotencyKey: input.idempotencyKey,
      sameFingerprint: true,
      // BLOCKED / AWAITING_WALLET attempts are written before any provider call.
      providerSendConfirmedAbsent: latest.status === 'BLOCKED' || latest.status === 'AWAITING_WALLET',
    })
    if (!retry.ok) return retry
    if (!retry.value.allowRetry && latest.status !== 'AWAITING_WALLET') {
      return { ok: false, code: 'CONFLICT', message: 'Prior dispatch outcome requires reconciliation' }
    }
  }

  const blocked = (reason: string, attemptStatus?: 'BLOCKED' | 'AWAITING_WALLET', providerKey?: string) =>
    recordBlockedAttempt({
      intent,
      customerAccountId: input.customerAccountId,
      idempotencyKey: input.idempotencyKey,
      reason,
      attemptStatus,
      providerKey,
    })

  if (intent.status === 'BLOCKED' || intent.status === 'CANCELLED' || intent.status === 'FAILED') {
    return blocked(`INTENT_${intent.status}`)
  }
  if (intent.channel !== 'SMS' && intent.channel !== 'EMAIL') {
    return blocked('CHANNEL_NOT_SUPPORTED')
  }
  if ((intent.channel === 'SMS' && !isSmsSendEnabled()) || (intent.channel === 'EMAIL' && !isEmailSendEnabled())) {
    return blocked('CHANNEL_SEND_DISABLED')
  }
  if (intent.approvalRequired && intent.approvals.length === 0) {
    return blocked('APPROVAL_REQUIRED')
  }
  if (!intent.senderIdentityId) return blocked('SENDER_REQUIRED')
  if (intent.recipients.length !== 1) {
    return { ok: false, code: 'VALIDATION', message: 'Dispatch requires a single-recipient intent' }
  }
  const recipient = intent.recipients[0]!
  if (recipient.customerAccountId !== input.customerAccountId) {
    return { ok: false, code: 'FORBIDDEN', message: 'Recipient does not belong to the operating account' }
  }

  // Trusted DB re-load of consent, suppression, sender and fingerprint facts.
  const loaded = await loadOutboundAuthorizationInput({
    customerAccountId: input.customerAccountId,
    actorUserId: input.actorUserId,
    channel: intent.channel,
    purpose: intent.purpose,
    recipientAddress: recipient.normalizedAddress,
    crmContactId: recipient.crmContactId ?? undefined,
    senderIdentityId: intent.senderIdentityId,
    contentVersion: input.contentVersion,
    policyVersion: input.policyVersion,
    idempotencyKey: intent.idempotencyKey,
    dataClassification: intent.dataClassification,
    quoteId: intent.quoteId ?? undefined,
  })
  if (!loaded.ok) return loaded
  if (loaded.value.contentFingerprint !== intent.contentHash) {
    return { ok: false, code: 'FORBIDDEN', message: 'Content fingerprint does not match the prepared intent' }
  }

  const auth = authorizeOutboundCommunication({
    ...loaded.value,
    // Chatwoot tenant mapping is not a prerequisite for Twilio/Resend; sender gates are enforced in authorize.
    providerConnected: true,
  })
  if (!auth.ok) return auth
  if (auth.value.policyDecision !== 'ALLOW_PREPARATION') {
    return blocked(auth.value.policyDecision)
  }

  // Wallet: an existing HELD, unexpired reservation bound to this intent is mandatory. Dispatch never reserves.
  const reservation = await prisma.creditReservation.findFirst({
    where: {
      originAccountId: input.customerAccountId,
      campaignId: intent.id,
      status: 'HELD',
      expiresAt: { gt: new Date() },
    },
    select: {
      id: true,
      originAccountId: true,
      campaignId: true,
      channel: true,
      usagePurpose: true,
      amount: true,
      rateVersion: true,
      requestFingerprint: true,
      status: true,
    },
  })
  if (!reservation) {
    return blocked('WALLET_RESERVATION_REQUIRED', 'AWAITING_WALLET')
  }

  const walletCheck = await validateDispatchWalletReservation(prisma, {
    customerAccountId: input.customerAccountId,
    intentId: intent.id,
    channel: intent.channel,
    purpose: intent.purpose,
    contentHash: intent.contentHash,
    quoteId: intent.quoteId,
    recipientNormalizedAddress: recipient.normalizedAddress,
    reservation,
  })
  if (!walletCheck.ok) {
    if (walletCheck.code === 'FORBIDDEN' && walletCheck.message.includes('insufficient')) {
      return blocked('WALLET_RESERVATION_INVALID')
    }
    return walletCheck
  }

  const claim = await acquireCommunicationIntentDispatchClaim({
    intentId: intent.id,
    customerAccountId: input.customerAccountId,
    idempotencyKey: input.idempotencyKey,
  })
  if (!claim.ok) {
    const raced = await prisma.communicationDispatchAttempt.findUnique({
      where: { idempotencyKey: input.idempotencyKey },
    })
    if (raced && raced.intentId === intent.id) {
      return replayOutcome(raced, intent.status)
    }
    return { ok: false, code: claim.code, message: claim.message }
  }

  const sender = await prisma.senderIdentity.findFirst({
    where: { id: intent.senderIdentityId, customerAccountId: input.customerAccountId, revokedAt: null },
  })
  if (!sender) {
    await releaseCommunicationIntentDispatchClaim(intent.id, 'BLOCKED')
    return { ok: false, code: 'NOT_FOUND', message: 'Sender identity not found for account' }
  }

  const providerKey = intent.channel === 'SMS' ? 'twilio' : 'resend'

  // Claim the idempotency key before any provider call so a crash never allows a duplicate send.
  let attempt: AttemptRow
  try {
    attempt = await prisma.communicationDispatchAttempt.create({
      data: {
        intentId: intent.id,
        customerAccountId: input.customerAccountId,
        status: 'DISPATCHING',
        providerKey,
        idempotencyKey: input.idempotencyKey,
        detail: { reservationId: reservation.id },
      },
    })
  } catch (error) {
    if (!isUniqueViolation(error)) throw error
    const raced = await prisma.communicationDispatchAttempt.findUnique({ where: { idempotencyKey: input.idempotencyKey } })
    if (!raced || raced.customerAccountId !== input.customerAccountId || raced.intentId !== intent.id) {
      return { ok: false, code: 'CONFLICT', message: 'Dispatch idempotency key conflict' }
    }
    return replayOutcome(raced, intent.status)
  }

  const finalize = async (
    status: CommunicationDispatchStatus,
    intentStatus: CommunicationIntentStatus,
    extra: { providerMessageRef?: string | null; reason?: string } = {},
  ): Promise<CommsResult<DispatchCommunicationOutcome>> => {
    await prisma.communicationDispatchAttempt.updateMany({
      where: { id: attempt.id, customerAccountId: input.customerAccountId },
      data: {
        status,
        providerMessageRef: extra.providerMessageRef ?? null,
        detail: { reservationId: reservation.id, ...(extra.reason ? { reason: extra.reason } : {}) },
      },
    })
    await prisma.communicationIntent.updateMany({
      where: { id: intent.id, customerAccountId: input.customerAccountId },
      data: { status: intentStatus },
    })
    await prisma.communicationAuditEvent.create({
      data: {
        customerAccountId: input.customerAccountId,
        actorUserId: input.actorUserId,
        operation: 'intent.dispatch',
        resourceRef: intent.id,
        detail: { attemptId: attempt.id, status, providerKey, reason: extra.reason ?? null },
      },
    })
    await releaseCommunicationIntentDispatchClaim(intent.id, status)
    return {
      ok: true,
      value: {
        attemptId: attempt.id,
        status,
        intentStatus,
        providerMessageRef: extra.providerMessageRef ?? null,
        replayed: false,
        blockedReason: extra.reason,
      },
    }
  }

  const providerContext: ProviderAuthContext = {
    customerAccountId: input.customerAccountId,
    actorId: input.actorUserId,
    actorType: 'USER',
    requestId: attempt.id,
    idempotencyKey: input.idempotencyKey,
  }
  try {
    let prepared:
      | { ok: true; status: string; externalMessageRef?: string }
      | { ok: false; code: string; message: string }

    if (intent.channel === 'SMS') {
      if (!input.message.body?.trim()) {
        return finalize('BLOCKED', intent.status, { reason: 'MESSAGE_BODY_REQUIRED' })
      }
      const sms = createTwilioSmsProvider({
        transport: input.transports?.sms,
        allowLiveTransport: isTwilioLiveTransportEnabled(),
      })
      const result = await sms.prepareSend(providerContext, {
        messagingTenantRef: sender.providerSubaccountRef ?? '',
        senderRef: sender.senderRef,
        to: recipient.normalizedAddress,
        body: input.message.body,
      })
      prepared = result.ok
        ? { ok: true, status: result.value.status, externalMessageRef: result.value.externalMessageRef }
        : { ok: false, code: result.code, message: result.message }
    } else {
      const domain = sender.senderRef.split('@')[1]
      if (!input.message.subject?.trim() || !input.message.html?.trim()) {
        return finalize('BLOCKED', intent.status, { reason: 'MESSAGE_CONTENT_REQUIRED' })
      }
      if (!domain) {
        return finalize('BLOCKED', intent.status, { reason: 'SENDER_DOMAIN_UNRESOLVED' })
      }
      const email = createResendEmailProvider({
        transport: input.transports?.email,
        allowLiveTransport: isResendLiveTransportEnabled(),
      })
      const result = await email.prepareSend(providerContext, {
        verifiedDomainRef: `@${domain}`,
        from: sender.senderRef,
        to: [recipient.normalizedAddress],
        subject: input.message.subject,
        html: input.message.html,
      })
      prepared = result.ok
        ? { ok: true, status: result.value.status, externalMessageRef: result.value.externalMessageRef }
        : { ok: false, code: result.code, message: result.message }
    }

    if (!prepared.ok) {
      const noSendOccurred =
        prepared.code === 'NOT_CONFIGURED' || prepared.code === 'DENIED' || prepared.code === 'UNAUTHORIZED'
      if (prepared.code === 'UNKNOWN') {
        return finalize('RECONCILIATION_REQUIRED', 'RECONCILIATION_REQUIRED', { reason: prepared.code })
      }
      return noSendOccurred
        ? finalize('BLOCKED', intent.status, { reason: prepared.code })
        : finalize('RECONCILIATION_REQUIRED', 'RECONCILIATION_REQUIRED', { reason: prepared.code })
    }
    if (prepared.status === 'ACCEPTED' || prepared.status === 'DELIVERED') {
      return finalize('ACCEPTED_BY_PROVIDER', 'ACCEPTED_BY_PROVIDER', {
        providerMessageRef: prepared.externalMessageRef ?? null,
      })
    }
    if (prepared.status === 'FAILED') {
      return finalize('FAILED', 'FAILED', { reason: 'PROVIDER_REJECTED' })
    }
    if (prepared.status === 'UNKNOWN') {
      return finalize('RECONCILIATION_REQUIRED', 'RECONCILIATION_REQUIRED', { reason: 'PROVIDER_STATUS_UNKNOWN' })
    }
    if (prepared.status === 'PREPARED') {
      return finalize('BLOCKED', intent.status, { reason: 'LIVE_TRANSPORT_NOT_ACTIVATED' })
    }
    return finalize('RECONCILIATION_REQUIRED', 'RECONCILIATION_REQUIRED', { reason: 'PROVIDER_STATUS_UNKNOWN' })
  } catch {
    // Outcome unknown after the claim: never retry blindly.
    return finalize('RECONCILIATION_REQUIRED', 'RECONCILIATION_REQUIRED', { reason: 'PROVIDER_CALL_THREW' })
  }
}
