import { UNPAID_CANCELLABLE_ORDER_STATUSES } from '@/lib/platform/commerce/atomic-cancel'
import { cancelUnpaidOrder } from '@/lib/platform/commerce/lifecycle'
import type { CommerceActor, CommerceResult } from '@/lib/platform/commerce/types'
import type { CommerceStore } from '@/lib/platform/commerce/store'

const SYSTEM_ACTOR: CommerceActor = { userId: 'system:commerce-expiry', platformRole: 'ADMIN' }

/**
 * Marks READY checkouts past expiresAt as EXPIRED and cancels unpaid orders when safe.
 */
export async function expireStaleCheckoutForOrder(
  store: CommerceStore,
  input: { orderId: string; now?: Date; actor?: CommerceActor },
): Promise<CommerceResult<{ checkoutExpired: boolean; orderCancelled: boolean }>> {
  const now = input.now ?? new Date()
  const order = await store.findOrder(input.orderId)
  if (!order) return { ok: false, error: 'ORDER_NOT_FOUND' }
  let checkoutExpired = false
  const checkouts = await store.listCheckouts(input.orderId)
  for (const checkout of checkouts) {
    if (checkout.status === 'READY' && checkout.expiresAt.getTime() <= now.getTime()) {
      checkout.status = 'EXPIRED'
      checkout.updatedAt = now
      await store.saveCheckout(checkout)
      checkoutExpired = true
    }
  }
  if (!checkoutExpired) {
    return { ok: true, value: { checkoutExpired: false, orderCancelled: false } }
  }
  if (!UNPAID_CANCELLABLE_ORDER_STATUSES.includes(order.status)) {
    return { ok: true, value: { checkoutExpired: true, orderCancelled: false } }
  }
  const cancelled = await cancelUnpaidOrder(store, {
    actor: input.actor ?? SYSTEM_ACTOR,
    orderId: input.orderId,
    reason: 'CHECKOUT_EXPIRED',
  })
  if (!cancelled.ok) {
    return { ok: true, value: { checkoutExpired: true, orderCancelled: false } }
  }
  return { ok: true, value: { checkoutExpired: true, orderCancelled: !cancelled.value.idempotent } }
}