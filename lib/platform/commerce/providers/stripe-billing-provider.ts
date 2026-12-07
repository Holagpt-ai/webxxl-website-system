import { createHmac, timingSafeEqual } from 'node:crypto'
import {
  isStripeHttpTransportMockEnabled,
  resolveStripeSecretKey,
  resolveStripeWebhookSecret,
  stripeCheckoutCancelUrl,
  stripeCheckoutSuccessUrl,
} from '@/config/stripe-backend'
import { isCommerceSubscriptionProviderEnabled } from '@/config/commerce-backend'
import type { BillingProvider, CheckoutCreateInput, ProviderCallResult, VerifiedWebhook } from '@/lib/platform/commerce/providers'

export type StripeHttpTransport = {
  postForm(
    path: string,
    headers: Record<string, string>,
    body: URLSearchParams,
  ): Promise<{ status: number; json: unknown }>
}

function defaultStripeTransport(): StripeHttpTransport {
  if (isStripeHttpTransportMockEnabled()) {
    return {
      async postForm(_path, _headers, body) {
        const orderId = body.get('metadata[orderId]') ?? 'order'
        return {
          status: 200,
          json: { id: `cs_mock_${orderId}`, expires_at: Math.floor(Date.now() / 1000) + 1800 },
        }
      },
    }
  }
  return {
    async postForm(path, headers, body) {
      const secret = resolveStripeSecretKey()
      if (!secret) return { status: 503, json: { error: { message: 'not configured' } } }
      const res = await fetch(`https://api.stripe.com${path}`, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${secret}`,
          'Content-Type': 'application/x-www-form-urlencoded',
          ...headers,
        },
        body: body.toString(),
      })
      const json = (await res.json().catch(() => ({}))) as unknown
      return { status: res.status, json }
    },
  }
}

export function verifyStripeWebhookSignature(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) return false
  const parts = Object.fromEntries(
    signatureHeader.split(',').map((piece) => {
      const [k, v] = piece.split('=')
      return [k, v]
    }),
  ) as { t?: string; v1?: string }
  if (!parts.t || !parts.v1) return false
  const payload = `${parts.t}.${rawBody}`
  const expected = createHmac('sha256', secret).update(payload, 'utf8').digest('hex')
  const left = Buffer.from(expected)
  const right = Buffer.from(parts.v1)
  if (left.length !== right.length) return false
  try {
    return timingSafeEqual(left, right)
  } catch {
    return false
  }
}

function mapStripeEventToVerified(event: Record<string, unknown>): VerifiedWebhook | null {
  const id = typeof event.id === 'string' ? event.id : ''
  const type = typeof event.type === 'string' ? event.type : ''
  if (!id || !type) return null
  const dataObj = event.data as { object?: Record<string, unknown> } | undefined
  const object = dataObj?.object ?? {}
  const metadata = (object.metadata ?? {}) as Record<string, string>
  const orderId = metadata.orderId ?? metadata.commerceOrderId
  const amountMinor =
    typeof object.amount_total === 'number'
      ? object.amount_total
      : typeof object.amount_received === 'number'
        ? object.amount_received
        : typeof object.amount === 'number'
          ? object.amount
          : undefined
  const currency = typeof object.currency === 'string' ? object.currency.toUpperCase() : undefined
  const checkoutRef = typeof object.id === 'string' && type.startsWith('checkout.') ? object.id : metadata.checkoutSessionId
  const externalPaymentRef =
    typeof object.payment_intent === 'string'
      ? object.payment_intent
      : typeof object.id === 'string' && type.includes('payment_intent')
        ? object.id
        : undefined

  if (type === 'checkout.session.completed' || type === 'payment_intent.succeeded') {
    return {
      externalEventId: id,
      eventType: 'payment.captured',
      sequence: Math.floor(Date.now() / 1000),
      orderId: orderId || undefined,
      checkoutRef: checkoutRef || undefined,
      amountMinor,
      currency,
      externalPaymentRef,
    }
  }
  if (type === 'charge.refunded') {
    return {
      externalEventId: id,
      eventType: 'payment.refunded',
      sequence: Math.floor(Date.now() / 1000),
      orderId: orderId || undefined,
      externalPaymentRef,
      amountMinor,
      currency,
    }
  }
  if (type === 'charge.dispute.created') {
    return {
      externalEventId: id,
      eventType: 'payment.disputed',
      sequence: Math.floor(Date.now() / 1000),
      orderId: orderId || undefined,
      externalPaymentRef,
    }
  }
  if (type === 'customer.subscription.deleted' || type === 'customer.subscription.updated') {
    return {
      externalEventId: id,
      eventType: type === 'customer.subscription.deleted' ? 'subscription.cancelled' : 'subscription.updated',
      sequence: Math.floor(Date.now() / 1000),
      orderId: orderId || undefined,
      externalSubscriptionRef: typeof object.id === 'string' ? object.id : undefined,
    }
  }
  return null
}

export function createStripeBillingProvider(deps: { transport?: StripeHttpTransport } = {}): BillingProvider {
  const transport = deps.transport ?? defaultStripeTransport()
  return {
    key: 'stripe',
    async createCheckout(input: CheckoutCreateInput): Promise<ProviderCallResult<{ externalCheckoutRef: string; expiresAt: Date }>> {
      if (!isStripeHttpTransportMockEnabled() && !resolveStripeSecretKey()) {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
      const successUrl = stripeCheckoutSuccessUrl()
      const cancelUrl = stripeCheckoutCancelUrl()
      if (!isStripeHttpTransportMockEnabled() && (!successUrl || !cancelUrl)) {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
      if (input.amountMinor < 1 || !input.currency) return { ok: false, error: 'NOT_CONFIGURED' }
      const params = new URLSearchParams()
      params.set('mode', 'payment')
      params.set('client_reference_id', input.orderPublicId)
      params.set('success_url', successUrl ?? 'https://example.invalid/commerce/success')
      params.set('cancel_url', cancelUrl ?? 'https://example.invalid/commerce/cancel')
      params.set('metadata[orderId]', input.orderId)
      params.set('metadata[idempotencyKey]', input.idempotencyKey)
      params.set('line_items[0][quantity]', '1')
      params.set('line_items[0][price_data][currency]', input.currency.toLowerCase())
      params.set('line_items[0][price_data][unit_amount]', String(input.amountMinor))
      params.set('line_items[0][price_data][product_data][name]', `Order ${input.orderPublicId}`)
      const res = await transport.postForm('/v1/checkout/sessions', { 'Idempotency-Key': input.idempotencyKey }, params)
      if (res.status >= 400) return { ok: false, error: 'NOT_CONFIGURED' }
      const json = res.json as { id?: string; expires_at?: number; url?: string }
      if (!json.id) return { ok: false, error: 'NOT_CONFIGURED' }
      const expiresAt = json.expires_at ? new Date(json.expires_at * 1000) : new Date(Date.now() + 30 * 60_000)
      return { ok: true, value: { externalCheckoutRef: json.id, expiresAt } }
    },
    async getPaymentStatus(externalPaymentRef) {
      if (!resolveStripeSecretKey() && !isStripeHttpTransportMockEnabled()) {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
      const params = new URLSearchParams()
      const res = await transport.postForm(`/v1/payment_intents/${encodeURIComponent(externalPaymentRef)}`, {}, params)
      if (res.status >= 400) return { ok: true, value: { status: 'UNKNOWN' } }
      const json = res.json as { status?: string }
      if (json.status === 'succeeded') return { ok: true, value: { status: 'CAPTURED' } }
      if (json.status === 'processing' || json.status === 'requires_capture') {
        return { ok: true, value: { status: 'PENDING' } }
      }
      if (json.status === 'canceled') return { ok: true, value: { status: 'FAILED' } }
      return { ok: true, value: { status: 'UNKNOWN' } }
    },
    async refund() {
      return { ok: false, error: 'NOT_CONFIGURED' }
    },
    async createSubscription() {
      if (!isCommerceSubscriptionProviderEnabled()) return { ok: false, error: 'NOT_CONFIGURED' }
      return { ok: false, error: 'NOT_CONFIGURED' }
    },
    async cancelSubscription() {
      if (!isCommerceSubscriptionProviderEnabled()) return { ok: false, error: 'NOT_CONFIGURED' }
      return { ok: false, error: 'NOT_CONFIGURED' }
    },
    async verifyWebhook(rawBody, signature) {
      const secret = resolveStripeWebhookSecret()
      if (!secret && !isStripeHttpTransportMockEnabled()) {
        return { ok: false, error: 'SIGNATURE_INVALID' }
      }
      if (secret && !verifyStripeWebhookSignature(rawBody, signature, secret)) {
        return { ok: false, error: 'SIGNATURE_INVALID' }
      }
      let event: Record<string, unknown>
      try {
        event = JSON.parse(rawBody) as Record<string, unknown>
      } catch {
        return { ok: false, error: 'SIGNATURE_INVALID' }
      }
      const mapped = mapStripeEventToVerified(event)
      if (!mapped) return { ok: false, error: 'SIGNATURE_INVALID' }
      return { ok: true, value: mapped }
    },
  }
}