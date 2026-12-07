import { isResendLiveTransportEnabled, isResendTransportEnabled, isTwilioAdapterEnabled, isTwilioLiveTransportEnabled } from '@/config/wallet-backend'
import { prisma } from '@/lib/db'
import type { CommsErrorCode, CommsResult } from '@/lib/platform/comms/types'
import { createResendEmailProvider } from '@/lib/platform/providers/resend-email'
import { createTwilioSmsProvider } from '@/lib/platform/providers/twilio-sms'
import type { HttpJsonTransport } from '@/lib/platform/providers/messaging-transport'
import type { ProviderAuthContext } from '@/lib/platform/providers/types'

export type DeliveryReconcileOutcome = {
  attemptId: string
  channel: string
  providerKey: string
  localStatus: string
  providerStatus: string
  providerRawStatus: string
  reconciledAt: string
}

export type DeliveryStatusReconcileDeps = {
  transports?: { sms?: HttpJsonTransport; email?: HttpJsonTransport }
}

function mapProviderStatusError(code: string): CommsErrorCode {
  if (code === 'UNAUTHORIZED' || code === 'DENIED') return 'FORBIDDEN'
  if (code === 'NOT_CONFIGURED') return 'NOT_CONFIGURED'
  return 'NOT_CONFIGURED'
}

/**
 * Read-only delivery status reconciliation for Twilio/Resend attempts (no resend/send or wallet mutation).
 */
export async function reconcileCommsDispatchDeliveryStatus(
  input: {
    customerAccountId: string
    dispatchAttemptId: string
    actorUserId: string
  },
  deps: DeliveryStatusReconcileDeps = {},
): Promise<CommsResult<DeliveryReconcileOutcome>> {
  const attempt = await prisma.communicationDispatchAttempt.findFirst({
    where: { id: input.dispatchAttemptId, customerAccountId: input.customerAccountId },
    include: { intent: true },
  })
  if (!attempt) {
    return { ok: false, code: 'NOT_FOUND', message: 'Dispatch attempt not found for account' }
  }
  if (!attempt.providerMessageRef) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'No provider message reference to reconcile' }
  }
  if (attempt.providerKey && attempt.providerKey !== 'twilio' && attempt.providerKey !== 'resend') {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Provider does not support delivery status reconcile' }
  }

  const channel = attempt.intent.channel
  const context: ProviderAuthContext = {
    customerAccountId: input.customerAccountId,
    actorId: input.actorUserId,
    actorType: 'USER',
    requestId: `delivery-reconcile:${attempt.id}`,
    idempotencyKey: `delivery-reconcile:${attempt.id}`,
  }

  if (channel === 'SMS') {
    if (!isTwilioAdapterEnabled()) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'Twilio adapter not enabled' }
    }
    if (!attempt.intent.senderIdentityId) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'Sender identity required for Twilio status lookup' }
    }
    const sender = await prisma.senderIdentity.findFirst({
      where: {
        id: attempt.intent.senderIdentityId,
        customerAccountId: input.customerAccountId,
        channel: 'SMS',
        providerKey: 'twilio',
        revokedAt: null,
      },
    })
    if (!sender) {
      return { ok: false, code: 'FORBIDDEN', message: 'Authorized Twilio sender mapping not found for account' }
    }
    const twilio = createTwilioSmsProvider({
      transport: deps.transports?.sms,
      allowLiveTransport: isTwilioLiveTransportEnabled(),
    })
    const status = await twilio.fetchMessageDeliveryStatus(context, {
      providerMessageRef: attempt.providerMessageRef,
    })
    if (!status.ok) {
      return { ok: false, code: mapProviderStatusError(status.code), message: status.message ?? 'Twilio status denied' }
    }
    return {
      ok: true,
      value: {
        attemptId: attempt.id,
        channel,
        providerKey: 'twilio',
        localStatus: attempt.status,
        providerStatus: status.value.mappedStatus,
        providerRawStatus: status.value.rawStatus,
        reconciledAt: new Date().toISOString(),
      },
    }
  }

  if (channel === 'EMAIL') {
    if (!isResendTransportEnabled()) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'Resend transport not enabled' }
    }
    if (!attempt.intent.senderIdentityId) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'Sender identity required for Resend status lookup' }
    }
    const sender = await prisma.senderIdentity.findFirst({
      where: {
        id: attempt.intent.senderIdentityId,
        customerAccountId: input.customerAccountId,
        channel: 'EMAIL',
        providerKey: 'resend',
        revokedAt: null,
      },
    })
    if (!sender) {
      return { ok: false, code: 'FORBIDDEN', message: 'Authorized Resend sender mapping not found for account' }
    }
    const resend = createResendEmailProvider({
      transport: deps.transports?.email,
      allowLiveTransport: isResendLiveTransportEnabled(),
    })
    const status = await resend.fetchMessageDeliveryStatus(context, {
      providerMessageRef: attempt.providerMessageRef,
    })
    if (!status.ok) {
      return { ok: false, code: mapProviderStatusError(status.code), message: status.message ?? 'Resend status denied' }
    }
    return {
      ok: true,
      value: {
        attemptId: attempt.id,
        channel,
        providerKey: 'resend',
        localStatus: attempt.status,
        providerStatus: status.value.mappedStatus,
        providerRawStatus: status.value.rawStatus,
        reconciledAt: new Date().toISOString(),
      },
    }
  }

  return {
    ok: false,
    code: 'NOT_CONFIGURED',
    message: `Delivery status reconcile not implemented for channel ${channel}`,
  }
}