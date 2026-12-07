import { createHmac, timingSafeEqual } from 'node:crypto'
import type Stripe from 'stripe'
import {
  isCommerceSubscriptionProviderEnabled,
} from '@/config/commerce-backend'
import {
  isStripeHttpTransportMockEnabled,
  resolveStripeBillingPortalReturnUrl,
  resolveStripeSecretKey,
  resolveStripeWebhookSecret,
  stripeCheckoutCancelUrl,
  stripeCheckoutSuccessUrl,
} from '@/config/stripe-backend'
import type { BillingProvider, CheckoutCreateInput, ProviderCallResult, VerifiedWebhook } from '@/lib/platform/commerce/providers'
import { constructStripeWebhookEvent, createStripeSdk, type StripeSdkDeps } from '@/lib/platform/commerce/providers/stripe-client'
import { mapStripeEventToVerified } from '@/lib/platform/commerce/providers/stripe-event-mapper'

export type StripeMockState = {
  sessions: Map<string, Stripe.Checkout.Session>
  paymentIntents: Map<string, Stripe.PaymentIntent>
  subscriptions: Map<string, Stripe.Subscription>
  refunds: Map<string, Stripe.Refund>
}

export type StripeProviderDeps = StripeSdkDeps & {
  mockState?: StripeMockState
}

function verifyStripeWebhookSignatureLocal(rawBody: string, signatureHeader: string | null, secret: string): boolean {
  if (!signatureHeader || !secret) return false
  const entries = signatureHeader.split(',').map((piece) => piece.trim())
  const parts: Record<string, string[]> = {}
  for (const entry of entries) {
    const [k, v] = entry.split('=')
    if (k && v) {
      parts[k] = parts[k] ?? []
      parts[k].push(v)
    }
  }
  const timestamp = parts.t?.[0]
  const signatures = parts.v1 ?? []
  if (!timestamp || signatures.length === 0) return false
  const payload = `${timestamp}.${rawBody}`
  const expected = createHmac('sha256', secret).update(payload, 'utf8').digest('hex')
  return signatures.some((candidate) => {
    const left = Buffer.from(expected)
    const right = Buffer.from(candidate)
    if (left.length !== right.length) return false
    try {
      return timingSafeEqual(left, right)
    } catch {
      return false
    }
  })
}

function freshMockState(): StripeMockState {
  return {
    sessions: new Map(),
    paymentIntents: new Map(),
    subscriptions: new Map(),
    refunds: new Map(),
  }
}

function mockStripeFromState(state: StripeMockState): Stripe {
  const api = {
    checkout: {
      sessions: {
        async create(params: Stripe.Checkout.SessionCreateParams, options?: Stripe.RequestOptions) {
          const id = `cs_mock_${params.client_reference_id ?? options?.idempotencyKey ?? 'session'}`
          const url = `https://checkout.stripe.test/${id}`
          const session: Stripe.Checkout.Session = {
            id,
            object: 'checkout.session',
            url,
            expires_at: Math.floor(Date.now() / 1000) + 1800,
            mode: params.mode ?? 'payment',
            payment_status: 'unpaid',
            amount_total: params.line_items?.[0]?.price_data?.unit_amount ?? null,
            currency: params.line_items?.[0]?.price_data?.currency ?? null,
            metadata: (params.metadata ?? {}) as Stripe.MetadataParam,
            payment_intent: null,
            subscription: null,
            status: 'open',
          } as Stripe.Checkout.Session
          state.sessions.set(id, session)
          return session
        },
        async retrieve(id: string) {
          const session = state.sessions.get(id)
          if (!session) throw new Error('No such checkout session')
          return session
        },
      },
    },
    paymentIntents: {
      async retrieve(id: string) {
        const intent = state.paymentIntents.get(id)
        if (!intent) throw new Error('No such payment_intent')
        return intent
      },
    },
    refunds: {
      async create(params: Stripe.RefundCreateParams, options?: Stripe.RequestOptions) {
        const id = `re_mock_${options?.idempotencyKey ?? Math.random()}`
        const refund: Stripe.Refund = {
          id,
          object: 'refund',
          amount: params.amount ?? null,
          payment_intent: params.payment_intent as string,
          status: 'succeeded',
        } as Stripe.Refund
        state.refunds.set(id, refund)
        return refund
      },
    },
    subscriptions: {
      async create(params: Stripe.SubscriptionCreateParams) {
        const meta = params.metadata as Record<string, string> | undefined
        const id = `sub_mock_${meta?.orderId ?? 'sub'}`
        const sub: Stripe.Subscription = {
          id,
          object: 'subscription',
          status: 'active',
          metadata: (params.metadata ?? {}) as Stripe.MetadataParam,
          cancel_at_period_end: false,
          current_period_start: Math.floor(Date.now() / 1000),
          current_period_end: Math.floor(Date.now() / 1000) + 2_592_000,
        } as Stripe.Subscription
        state.subscriptions.set(id, sub)
        return sub
      },
      async update(id: string, params: Stripe.SubscriptionUpdateParams) {
        const sub = state.subscriptions.get(id)
        if (!sub) throw new Error('No such subscription')
        const next = {
          ...sub,
          cancel_at_period_end: params.cancel_at_period_end ?? sub.cancel_at_period_end,
          status: params.cancel_at_period_end ? 'active' : sub.status,
        }
        state.subscriptions.set(id, next)
        return next
      },
      async cancel(id: string) {
        const sub = state.subscriptions.get(id)
        if (!sub) throw new Error('No such subscription')
        const next = { ...sub, status: 'canceled' as const }
        state.subscriptions.set(id, next)
        return next
      },
    },
    billingPortal: {
      sessions: {
        async create(params: Stripe.BillingPortal.SessionCreateParams) {
          return {
            id: 'bps_mock',
            object: 'billing_portal.session',
            url: `https://billing.stripe.test/${params.customer}`,
          } as Stripe.BillingPortal.Session
        },
      },
    },
    webhooks: {
      constructEvent(rawBody: string, signature: string, secret: string) {
        if (!verifyStripeWebhookSignatureLocal(rawBody, signature, secret)) {
          throw new Error('Invalid signature')
        }
        return JSON.parse(rawBody) as Stripe.Event
      },
    },
  }
  return api as unknown as Stripe
}

function resolveStripe(deps: StripeProviderDeps): Stripe | null {
  if (deps.stripe) return deps.stripe
  if (isStripeHttpTransportMockEnabled()) {
    return mockStripeFromState(deps.mockState ?? freshMockState())
  }
  return createStripeSdk(deps)
}

function checkoutMode(input: CheckoutCreateInput): 'payment' | 'subscription' {
  if (input.checkoutMode) return input.checkoutMode
  if (input.billingInterval && input.billingInterval !== 'NONE') return 'subscription'
  return 'payment'
}

export function createStripeBillingProvider(deps: StripeProviderDeps = {}): BillingProvider {
  const stripe = resolveStripe(deps)
  return {
    key: 'stripe',
    async createCheckout(input) {
      if (!stripe && !isStripeHttpTransportMockEnabled() && !resolveStripeSecretKey()) {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      const successUrl = stripeCheckoutSuccessUrl()
      const cancelUrl = stripeCheckoutCancelUrl()
      if (!isStripeHttpTransportMockEnabled() && (!successUrl || !cancelUrl)) {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
      if (input.amountMinor < 1 || !input.currency) return { ok: false, error: 'NOT_CONFIGURED' }
      const mode = checkoutMode(input)
      const params: Stripe.Checkout.SessionCreateParams = {
        mode,
        client_reference_id: input.orderPublicId,
        success_url: successUrl ?? 'https://example.invalid/commerce/success',
        cancel_url: cancelUrl ?? 'https://example.invalid/commerce/cancel',
        metadata: {
          orderId: input.orderId,
          idempotencyKey: input.idempotencyKey,
        },
      }
      if (mode === 'subscription') {
        if (!isCommerceSubscriptionProviderEnabled()) return { ok: false, error: 'NOT_CONFIGURED' }
        if (input.externalPriceRef) {
          params.line_items = [{ price: input.externalPriceRef, quantity: 1 }]
        } else {
          params.line_items = [
            {
              quantity: 1,
              price_data: {
                currency: input.currency.toLowerCase(),
                unit_amount: input.amountMinor,
                recurring: {
                  interval: input.billingInterval === 'YEAR' ? 'year' : 'month',
                },
                product_data: { name: `Order ${input.orderPublicId}` },
              },
            },
          ]
        }
      } else {
        params.line_items = [
          {
            quantity: 1,
            price_data: {
              currency: input.currency.toLowerCase(),
              unit_amount: input.amountMinor,
              product_data: { name: `Order ${input.orderPublicId}` },
            },
          },
        ]
      }
      try {
        const session = await client.checkout.sessions.create(params, { idempotencyKey: input.idempotencyKey })
        if (!session.id) return { ok: false, error: 'NOT_CONFIGURED' }
        const expiresAt = session.expires_at ? new Date(session.expires_at * 1000) : new Date(Date.now() + 30 * 60_000)
        const hostedCheckoutUrl = session.url ?? null
        if (!hostedCheckoutUrl) return { ok: false, error: 'NOT_CONFIGURED' }
        return {
          ok: true,
          value: { externalCheckoutRef: session.id, expiresAt, hostedCheckoutUrl },
        }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async retrieveCheckout(externalCheckoutRef) {
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        const session = await client.checkout.sessions.retrieve(externalCheckoutRef)
        return {
          ok: true,
          value: {
            hostedCheckoutUrl: session.url ?? null,
            status: session.status ?? 'unknown',
            paymentStatus: session.payment_status ?? null,
            expired: session.status === 'expired',
          },
        }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async getPaymentStatus(externalPaymentRef) {
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        const intent = await client.paymentIntents.retrieve(externalPaymentRef)
        if (intent.status === 'succeeded') return { ok: true, value: { status: 'CAPTURED' } }
        if (intent.status === 'processing' || intent.status === 'requires_capture') {
          return { ok: true, value: { status: 'PENDING' } }
        }
        if (intent.status === 'canceled') return { ok: true, value: { status: 'FAILED' } }
        return { ok: true, value: { status: 'UNKNOWN' } }
      } catch {
        return { ok: true, value: { status: 'UNKNOWN' } }
      }
    },
    async refund(input) {
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      if (input.amountMinor < 1) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        const refund = await client.refunds.create(
          {
            payment_intent: input.externalPaymentRef,
            amount: input.amountMinor,
          },
          { idempotencyKey: `refund:${input.externalPaymentRef}:${input.amountMinor}` },
        )
        if (!refund.id) return { ok: false, error: 'NOT_CONFIGURED' }
        return { ok: true, value: { externalRefundRef: refund.id } }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async createSubscription(input) {
      if (!isCommerceSubscriptionProviderEnabled()) return { ok: false, error: 'NOT_CONFIGURED' }
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        const sub = await client.subscriptions.create({
          customer: `cus_${input.orderId}`,
          metadata: { orderId: input.orderId },
          items: [
            {
              price_data: {
                currency: 'usd',
                unit_amount: 100,
                recurring: { interval: input.billingInterval === 'YEAR' ? 'year' : 'month' },
                product: `prod_order_${input.orderId}`,
              },
            },
          ],
        })
        return { ok: true, value: { externalSubscriptionRef: sub.id } }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async cancelSubscription(input) {
      if (!isCommerceSubscriptionProviderEnabled()) return { ok: false, error: 'NOT_CONFIGURED' }
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        if (input.cancelAtPeriodEnd) {
          await client.subscriptions.update(input.externalSubscriptionRef, { cancel_at_period_end: true })
          return { ok: true, value: { cancelled: true } }
        }
        await client.subscriptions.cancel(input.externalSubscriptionRef)
        return { ok: true, value: { cancelled: true } }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async createBillingPortalSession(input) {
      const client = stripe ?? resolveStripe(deps)
      if (!client) return { ok: false, error: 'NOT_CONFIGURED' }
      const returnUrl = input.returnUrl ?? resolveStripeBillingPortalReturnUrl()
      if (!returnUrl) return { ok: false, error: 'NOT_CONFIGURED' }
      try {
        const session = await client.billingPortal.sessions.create({
          customer: input.externalCustomerId,
          return_url: returnUrl,
        })
        if (!session.url) return { ok: false, error: 'NOT_CONFIGURED' }
        return { ok: true, value: { url: session.url } }
      } catch {
        return { ok: false, error: 'NOT_CONFIGURED' }
      }
    },
    async verifyWebhook(rawBody, signature) {
      const secret = resolveStripeWebhookSecret()
      const mockMode = isStripeHttpTransportMockEnabled()
      if (!secret && !mockMode) {
        return { ok: false, error: 'SIGNATURE_INVALID' }
      }
      const webhookSecret = secret ?? 'whsec_mock'
      const client = stripe ?? resolveStripe(deps)
      let event: Stripe.Event | null = null
      if (mockMode && !secret) {
        if (!verifyStripeWebhookSignatureLocal(rawBody, signature, webhookSecret)) {
          return { ok: false, error: 'SIGNATURE_INVALID' }
        }
        try {
          event = JSON.parse(rawBody) as Stripe.Event
        } catch {
          return { ok: false, error: 'SIGNATURE_INVALID' }
        }
      } else {
        event = constructStripeWebhookEvent(client, rawBody, signature, webhookSecret, mockMode
          ? (body) => {
              if (!verifyStripeWebhookSignatureLocal(body, signature, webhookSecret)) {
                throw new Error('bad sig')
              }
              return JSON.parse(body) as Stripe.Event
            }
          : undefined)
      }
      if (!event) return { ok: false, error: 'SIGNATURE_INVALID' }
      const mapped = mapStripeEventToVerified(event)
      if (!mapped) return { ok: false, error: 'SIGNATURE_INVALID' }
      return { ok: true, value: mapped as VerifiedWebhook }
    },
  }
}