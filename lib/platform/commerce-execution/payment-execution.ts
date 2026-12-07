import { authorizeCancel } from '@/lib/platform/commerce/lifecycle'
import type { CommerceActor, CommerceResult } from '@/lib/platform/commerce/types'
import type { CommerceStore } from '@/lib/platform/commerce/store'

const SYSTEM_ACTOR: CommerceActor = { userId: 'system:commerce-expiry', platformRole: 'ADMIN' }

function isTrustedExpiryActor(actor: CommerceActor): boolean {
  return actor.platformRole === 'ADMIN' || actor.platformRole === 'STAFF'
}

/**
 * Expires mock-isolated or provider-less stale READY checkouts using CAS store semantics.
 * Never treats local expiresAt as verified termination for live external provider handoffs.
 */
export async function expireStaleCheckoutForOrder(
  store: CommerceStore,
  input: { orderId: string; now?: Date; actor?: CommerceActor },
): Promise<CommerceResult<{ checkoutExpired: boolean; orderCancelled: boolean }>> {
  const now = input.now ?? new Date()
  const actor = input.actor ?? SYSTEM_ACTOR
  const order = await store.findOrder(input.orderId)
  if (!order) return { ok: false, error: 'ORDER_NOT_FOUND' }
  if (!isTrustedExpiryActor(actor)) {
    const auth = await authorizeCancel(store, actor, order)
    if (!auth.ok) return auth
  }

  const outcome = await store.atomicExpireStaleCheckoutsForOrder({
    orderId: input.orderId,
    now,
    cancelReason: 'CHECKOUT_EXPIRED',
  })

  if (outcome.kind === 'not_found') return { ok: false, error: 'ORDER_NOT_FOUND' }
  if (outcome.kind === 'payment_captured') {
    return {
      ok: false,
      error: 'PAYMENT_NOT_CONFIRMED',
      message: 'Payment is captured; checkout expiry cannot cancel this order.',
    }
  }
  if (outcome.kind === 'provider_settlement_uncertain') {
    return {
      ok: false,
      error: 'NOT_CONFIGURED',
      message:
        'Checkout was handed to a payment provider; local expiresAt cannot confirm external termination without verified provider expiration or cancellation evidence.',
    }
  }
  if (outcome.kind === 'concurrent_conflict') {
    return {
      ok: false,
      error: 'FORBIDDEN_TRANSITION',
      message: 'Checkout expiry lost a concurrent state race.',
    }
  }
  if (outcome.kind === 'no_stale_checkouts') {
    return { ok: true, value: { checkoutExpired: false, orderCancelled: false } }
  }
  return {
    ok: true,
    value: {
      checkoutExpired: outcome.expiredCheckoutIds.length > 0,
      orderCancelled: outcome.orderCancelled,
    },
  }
}