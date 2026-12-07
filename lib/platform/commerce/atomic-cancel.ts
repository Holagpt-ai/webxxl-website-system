import { isCommerceMockProviderEnabled } from '@/config/commerce-backend'
import type { CheckoutRecord, OrderRecord } from '@/lib/platform/commerce/types'

export const UNPAID_CANCELLABLE_ORDER_STATUSES: OrderRecord['status'][] = ['PENDING', 'CHECKOUT_CREATED', 'PAYMENT_PENDING']

/** Provider handoff exists; local settlement cannot be confirmed without live provider APIs (disabled). */
export function hasUnconfirmedProviderCheckout(checkouts: CheckoutRecord[]): boolean {
  return checkouts.some(
    (checkout) =>
      Boolean(checkout.externalCheckoutRef) &&
      checkout.status !== 'CANCELLED' &&
      checkout.status !== 'EXPIRED' &&
      checkout.status !== 'DISABLED',
  )
}

/** Isolated mock adapter: local expiresAt may mark checkout EXPIRED in non-production tests only. */
export function isMockCheckoutLocallyExpirable(checkout: CheckoutRecord): boolean {
  return checkout.providerKey === 'mock' && isCommerceMockProviderEnabled()
}

/**
 * Provider handoff with external ref cannot be terminated from local expiresAt alone.
 * Mock checkouts are exempt when mock provider mode is enabled.
 */
export function requiresVerifiedProviderCheckoutExpiry(checkout: CheckoutRecord): boolean {
  if (!checkout.externalCheckoutRef) return false
  if (checkout.status === 'CANCELLED' || checkout.status === 'EXPIRED' || checkout.status === 'DISABLED') {
    return false
  }
  return !isMockCheckoutLocallyExpirable(checkout)
}

export function isCheckoutReadyAndValid(checkout: CheckoutRecord, now: Date): boolean {
  return checkout.status === 'READY' && checkout.expiresAt.getTime() > now.getTime()
}

export function findStaleReadyCheckouts(checkouts: CheckoutRecord[], now: Date): CheckoutRecord[] {
  return checkouts.filter((checkout) => checkout.status === 'READY' && checkout.expiresAt.getTime() <= now.getTime())
}

export type AtomicExpireStaleCheckoutsOutcome =
  | { kind: 'not_found' }
  | { kind: 'payment_captured'; order: OrderRecord }
  | { kind: 'provider_settlement_uncertain'; order: OrderRecord }
  | { kind: 'no_stale_checkouts'; order: OrderRecord }
  | {
      kind: 'expired'
      order: OrderRecord
      expiredCheckoutIds: string[]
      orderCancelled: boolean
    }
  | { kind: 'concurrent_conflict'; order: OrderRecord }

export type AtomicCancelUnpaidOutcome =
  | { kind: 'cancelled'; order: OrderRecord; priorStatus: OrderRecord['status'] }
  | { kind: 'already_cancelled'; order: OrderRecord }
  | { kind: 'payment_captured'; order: OrderRecord }
  | { kind: 'status_not_cancellable'; order: OrderRecord }
  | { kind: 'provider_checkout_unconfirmed'; order: OrderRecord }
  | { kind: 'not_found' }
  | { kind: 'concurrent_conflict'; order: OrderRecord }
