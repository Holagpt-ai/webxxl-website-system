import { prisma } from '@/lib/db'
import {
  dispatchStatusLabelFromOutcome,
  mapMessagingProviderLifecycleToOutcome,
  type MessagingLifecycleSignal,
} from '@/lib/platform/comms/dispatch-reconcile-policy'
import {
  reconcileCommsDispatchDeliveryStatus,
  type DeliveryReconcileOutcome,
  type DeliveryStatusReconcileDeps,
} from '@/lib/platform/comms/delivery-status-reconcile'
import type { CommsResult } from '@/lib/platform/comms/types'

export type AppliedDeliveryReconcileOutcome = DeliveryReconcileOutcome & {
  localStatusAfter: string
  persisted: boolean
}

function lifecycleFromMappedStatus(mapped: string): MessagingLifecycleSignal {
  const normalized = mapped.toUpperCase()
  if (normalized === 'DELIVERED') return 'delivered'
  if (normalized === 'ACCEPTED') return 'accepted'
  if (normalized === 'FAILED') return 'failed'
  return 'unknown'
}

function carrierDeliveryEvidence(providerKey: string, rawStatus: string): boolean {
  if (providerKey === 'twilio') {
    return rawStatus.toLowerCase() === 'delivered'
  }
  if (providerKey === 'resend') {
    const normalized = rawStatus.toLowerCase()
    return normalized === 'delivered' || normalized === 'sent'
  }
  return false
}

function statusFromOutcome(outcome: ReturnType<typeof mapMessagingProviderLifecycleToOutcome>): string {
  return dispatchStatusLabelFromOutcome(outcome)
}

/**
 * Read-only provider status fetch, then persist attempt status when policy allows (no resend/wallet mutation).
 */
export async function applyCommsDispatchDeliveryReconcile(
  input: {
    customerAccountId: string
    dispatchAttemptId: string
    actorUserId: string
    persist?: boolean
  },
  deps: DeliveryStatusReconcileDeps = {},
): Promise<CommsResult<AppliedDeliveryReconcileOutcome>> {
  const reconcile = await reconcileCommsDispatchDeliveryStatus(
    {
      customerAccountId: input.customerAccountId,
      dispatchAttemptId: input.dispatchAttemptId,
      actorUserId: input.actorUserId,
    },
    deps,
  )
  if (!reconcile.ok) return reconcile

  const lifecycle = lifecycleFromMappedStatus(reconcile.value.providerStatus)
  const outcome = mapMessagingProviderLifecycleToOutcome({
    lifecycle,
    carrierDeliveryEvidence: carrierDeliveryEvidence(
      reconcile.value.providerKey,
      reconcile.value.providerRawStatus,
    ),
  })
  const nextStatus = statusFromOutcome(outcome)
  let persisted = false

  const attempt = await prisma.communicationDispatchAttempt.findFirst({
    where: { id: input.dispatchAttemptId, customerAccountId: input.customerAccountId },
    select: { detail: true },
  })
  const priorDetail =
    attempt?.detail && typeof attempt.detail === 'object' && !Array.isArray(attempt.detail)
      ? (attempt.detail as Record<string, unknown>)
      : {}
  const deliveryReconcileDetail = {
    providerStatus: reconcile.value.providerStatus,
    providerRawStatus: reconcile.value.providerRawStatus,
    reconciledAt: reconcile.value.reconciledAt,
    ...(outcome.kind === 'RECONCILIATION_REQUIRED' ? { reason: outcome.reason } : {}),
  }

  if (input.persist !== false && outcome.kind !== 'RECONCILIATION_REQUIRED') {
    const updated = await prisma.communicationDispatchAttempt.updateMany({
      where: {
        id: input.dispatchAttemptId,
        customerAccountId: input.customerAccountId,
      },
      data: {
        status: nextStatus as never,
        detail: { ...priorDetail, deliveryReconcile: deliveryReconcileDetail },
      },
    })
    persisted = updated.count === 1
  } else if (input.persist !== false && outcome.kind === 'RECONCILIATION_REQUIRED') {
    const updated = await prisma.communicationDispatchAttempt.updateMany({
      where: {
        id: input.dispatchAttemptId,
        customerAccountId: input.customerAccountId,
        status: { not: 'DELIVERED' },
      },
      data: {
        status: 'RECONCILIATION_REQUIRED',
        detail: { ...priorDetail, deliveryReconcile: deliveryReconcileDetail },
      },
    })
    persisted = updated.count === 1
  }

  return {
    ok: true,
    value: {
      ...reconcile.value,
      localStatusAfter: persisted ? nextStatus : reconcile.value.localStatus,
      persisted,
    },
  }
}
