import type { Prisma } from '@prisma/client'
import { prisma } from '@/lib/db'
import {
  canApplyDeliveryReconcileStatusTransition,
} from '@/lib/platform/comms/dispatch-delivery-status-transitions'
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
  statusTransitionApplied: boolean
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

function mergeDispatchAttemptDetail(
  prior: Record<string, unknown>,
  deliveryReconcile: Record<string, unknown>,
): Record<string, unknown> {
  return { ...prior, deliveryReconcile }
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

  const attempt = await prisma.communicationDispatchAttempt.findFirst({
    where: { id: input.dispatchAttemptId, customerAccountId: input.customerAccountId },
    select: { status: true, detail: true, updatedAt: true },
  })
  if (!attempt) {
    return { ok: false, code: 'NOT_FOUND', message: 'Dispatch attempt not found for account' }
  }

  const currentStatus = attempt.status
  const priorDetail =
    attempt.detail && typeof attempt.detail === 'object' && !Array.isArray(attempt.detail)
      ? (attempt.detail as Record<string, unknown>)
      : {}

  const lifecycle = lifecycleFromMappedStatus(reconcile.value.providerStatus)
  const outcome = mapMessagingProviderLifecycleToOutcome({
    lifecycle,
    carrierDeliveryEvidence: carrierDeliveryEvidence(
      reconcile.value.providerKey,
      reconcile.value.providerRawStatus,
    ),
  })
  const proposedStatus = statusFromOutcome(outcome)
  const deliveryReconcileDetail = {
    providerStatus: reconcile.value.providerStatus,
    providerRawStatus: reconcile.value.providerRawStatus,
    reconciledAt: reconcile.value.reconciledAt,
    ...(outcome.kind === 'RECONCILIATION_REQUIRED' ? { reason: outcome.reason } : {}),
  }
  const nextDetail = mergeDispatchAttemptDetail(priorDetail, deliveryReconcileDetail)

  if (input.persist === false) {
    return {
      ok: true,
      value: {
        ...reconcile.value,
        localStatusAfter: currentStatus,
        persisted: false,
        statusTransitionApplied: false,
      },
    }
  }

  const statusTransitionAllowed = canApplyDeliveryReconcileStatusTransition(currentStatus, proposedStatus)
  const nextStatus = statusTransitionAllowed ? proposedStatus : currentStatus
  const detailJson = nextDetail as Prisma.InputJsonValue
  const data: Prisma.CommunicationDispatchAttemptUpdateManyMutationInput =
    statusTransitionAllowed && nextStatus !== currentStatus
      ? { status: nextStatus as never, detail: detailJson }
      : { detail: detailJson }

  const updated = await prisma.communicationDispatchAttempt.updateMany({
    where: {
      id: input.dispatchAttemptId,
      customerAccountId: input.customerAccountId,
      status: currentStatus,
      updatedAt: attempt.updatedAt,
    },
    data,
  })

  const persisted = updated.count === 1
  const statusTransitionApplied = persisted && statusTransitionAllowed && nextStatus !== currentStatus

  return {
    ok: true,
    value: {
      ...reconcile.value,
      localStatus: currentStatus,
      localStatusAfter: persisted ? nextStatus : currentStatus,
      persisted,
      statusTransitionApplied,
    },
  }
}