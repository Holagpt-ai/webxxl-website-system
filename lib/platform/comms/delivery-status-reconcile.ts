import { isResendTransportEnabled, isTwilioAdapterEnabled } from '@/config/wallet-backend'
import { prisma } from '@/lib/db'
import type { CommsResult } from '@/lib/platform/comms/types'
import { createResendEmailProvider } from '@/lib/platform/providers/resend-email'
import { createTwilioSmsProvider } from '@/lib/platform/providers/twilio-sms'
import type { ProviderAuthContext } from '@/lib/platform/providers/types'

export type DeliveryReconcileOutcome = {
  attemptId: string
  channel: string
  providerKey: string
  localStatus: string
  providerStatus: string
  reconciledAt: string
}

/**
 * Read-only delivery status reconciliation for Twilio/Resend attempts (no resend/send).
 */
export async function reconcileCommsDispatchDeliveryStatus(input: {
  customerAccountId: string
  dispatchAttemptId: string
  actorUserId: string
}): Promise<CommsResult<DeliveryReconcileOutcome>> {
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
    const twilio = createTwilioSmsProvider()
    const status = await twilio.describeStatus(context)
    if (!status.ok) return { ok: false, code: 'FORBIDDEN', message: status.message ?? 'Twilio status denied' }
    return {
      ok: true,
      value: {
        attemptId: attempt.id,
        channel,
        providerKey: 'twilio',
        localStatus: attempt.status,
        providerStatus: status.value.status,
        reconciledAt: new Date().toISOString(),
      },
    }
  }

  if (channel === 'EMAIL') {
    if (!isResendTransportEnabled()) {
      return { ok: false, code: 'NOT_CONFIGURED', message: 'Resend transport not enabled' }
    }
    const resend = createResendEmailProvider()
    const status = await resend.describeStatus(context)
    if (!status.ok) return { ok: false, code: 'FORBIDDEN', message: status.message ?? 'Resend status denied' }
    return {
      ok: true,
      value: {
        attemptId: attempt.id,
        channel,
        providerKey: 'resend',
        localStatus: attempt.status,
        providerStatus: status.value.status,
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