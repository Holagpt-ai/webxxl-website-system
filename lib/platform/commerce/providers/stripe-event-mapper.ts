import type Stripe from 'stripe'
import type { VerifiedWebhook } from '@/lib/platform/commerce/providers'

function orderMetadata(object: Stripe.MetadataParam | null | undefined): string | undefined {
  const meta = object as Record<string, string> | undefined
  return meta?.orderId ?? meta?.commerceOrderId
}

function sessionCheckoutRef(session: Stripe.Checkout.Session): string | undefined {
  return typeof session.id === 'string' ? session.id : undefined
}

function paymentIntentRef(session: Stripe.Checkout.Session): string | undefined {
  const pi = session.payment_intent
  if (typeof pi === 'string') return pi
  if (pi && typeof pi === 'object' && 'id' in pi && typeof pi.id === 'string') return pi.id
  return undefined
}

function subscriptionRef(session: Stripe.Checkout.Session): string | undefined {
  const sub = session.subscription
  if (typeof sub === 'string') return sub
  if (sub && typeof sub === 'object' && 'id' in sub && typeof sub.id === 'string') return sub.id
  return undefined
}

function mapPaidCheckoutSession(event: Stripe.Event, session: Stripe.Checkout.Session): VerifiedWebhook | null {
  const paymentStatus = session.payment_status
  if (paymentStatus !== 'paid' && paymentStatus !== 'no_payment_required') return null
  const orderId = orderMetadata(session.metadata)
  const amountMinor = session.amount_total ?? undefined
  const currency = session.currency ? session.currency.toUpperCase() : undefined
  return {
    externalEventId: event.id,
    eventType: 'payment.captured',
    sequence: event.created,
    orderId,
    checkoutRef: sessionCheckoutRef(session),
    amountMinor: amountMinor ?? undefined,
    currency,
    externalPaymentRef: paymentIntentRef(session),
    externalSubscriptionRef: subscriptionRef(session),
  }
}

export function mapStripeEventToVerified(event: Stripe.Event): VerifiedWebhook | null {
  if (!event.id || !event.type) return null
  const sequence = event.created

  if (event.type === 'checkout.session.completed') {
    const session = event.data.object as Stripe.Checkout.Session
    return mapPaidCheckoutSession(event, session)
  }

  if (event.type === 'checkout.session.async_payment_succeeded') {
    const session = event.data.object as Stripe.Checkout.Session
    const orderId = orderMetadata(session.metadata)
    return {
      externalEventId: event.id,
      eventType: 'payment.captured',
      sequence,
      orderId,
      checkoutRef: sessionCheckoutRef(session),
      amountMinor: session.amount_total ?? undefined,
      currency: session.currency ? session.currency.toUpperCase() : undefined,
      externalPaymentRef: paymentIntentRef(session),
      externalSubscriptionRef: subscriptionRef(session),
    }
  }

  if (event.type === 'checkout.session.async_payment_failed') {
    const session = event.data.object as Stripe.Checkout.Session
    return {
      externalEventId: event.id,
      eventType: 'payment.failed',
      sequence,
      orderId: orderMetadata(session.metadata),
      checkoutRef: sessionCheckoutRef(session),
      externalPaymentRef: paymentIntentRef(session),
    }
  }

  if (event.type === 'checkout.session.expired') {
    const session = event.data.object as Stripe.Checkout.Session
    return {
      externalEventId: event.id,
      eventType: 'checkout.expired',
      sequence,
      orderId: orderMetadata(session.metadata),
      checkoutRef: sessionCheckoutRef(session),
    }
  }

  if (event.type === 'payment_intent.succeeded') {
    const intent = event.data.object as Stripe.PaymentIntent
    const orderId = orderMetadata(intent.metadata)
    return {
      externalEventId: event.id,
      eventType: 'payment.captured',
      sequence,
      orderId,
      amountMinor: intent.amount_received ?? intent.amount ?? undefined,
      currency: intent.currency ? intent.currency.toUpperCase() : undefined,
      externalPaymentRef: intent.id,
    }
  }

  if (event.type === 'payment_intent.payment_failed') {
    const intent = event.data.object as Stripe.PaymentIntent
    return {
      externalEventId: event.id,
      eventType: 'payment.failed',
      sequence,
      orderId: orderMetadata(intent.metadata),
      externalPaymentRef: intent.id,
    }
  }

  if (event.type === 'charge.refunded') {
    const charge = event.data.object as Stripe.Charge
    const orderId = orderMetadata(charge.metadata)
    return {
      externalEventId: event.id,
      eventType: 'payment.refunded',
      sequence,
      orderId,
      externalPaymentRef: typeof charge.payment_intent === 'string' ? charge.payment_intent : charge.id,
      amountMinor: charge.amount_refunded ?? undefined,
      currency: charge.currency ? charge.currency.toUpperCase() : undefined,
    }
  }

  if (event.type === 'charge.dispute.created') {
    const dispute = event.data.object as Stripe.Dispute
    const charge = dispute.charge
    const paymentRef = typeof charge === 'string' ? charge : undefined
    return {
      externalEventId: event.id,
      eventType: 'payment.disputed',
      sequence,
      externalPaymentRef: paymentRef,
      amountMinor: dispute.amount ?? undefined,
      currency: dispute.currency ? dispute.currency.toUpperCase() : undefined,
    }
  }

  if (event.type === 'invoice.paid') {
    const invoice = event.data.object as Stripe.Invoice
    const orderId = orderMetadata(invoice.metadata)
    const sub = invoice.subscription
    const subRef = typeof sub === 'string' ? sub : sub && typeof sub === 'object' && 'id' in sub ? String(sub.id) : undefined
    return {
      externalEventId: event.id,
      eventType: invoice.billing_reason === 'subscription_create' ? 'payment.captured' : 'subscription.renewed',
      sequence,
      orderId,
      amountMinor: invoice.amount_paid ?? undefined,
      currency: invoice.currency ? invoice.currency.toUpperCase() : undefined,
      externalPaymentRef: typeof invoice.payment_intent === 'string' ? invoice.payment_intent : undefined,
      externalInvoiceRef: invoice.id,
      externalSubscriptionRef: subRef,
      periodStart: invoice.period_start ? new Date(invoice.period_start * 1000).toISOString() : undefined,
      periodEnd: invoice.period_end ? new Date(invoice.period_end * 1000).toISOString() : undefined,
    }
  }

  if (event.type === 'invoice.payment_failed') {
    const invoice = event.data.object as Stripe.Invoice
    return {
      externalEventId: event.id,
      eventType: 'subscription.past_due',
      sequence,
      orderId: orderMetadata(invoice.metadata),
      externalInvoiceRef: invoice.id,
      externalSubscriptionRef:
        typeof invoice.subscription === 'string' ? invoice.subscription : undefined,
    }
  }

  if (event.type === 'customer.subscription.updated') {
    const subscription = event.data.object as Stripe.Subscription
    const orderId = orderMetadata(subscription.metadata)
    const cancelAtPeriodEnd = subscription.cancel_at_period_end
    return {
      externalEventId: event.id,
      eventType: cancelAtPeriodEnd ? 'subscription.cancel_scheduled' : 'subscription.updated',
      sequence,
      orderId,
      externalSubscriptionRef: subscription.id,
      periodStart: subscription.current_period_start
        ? new Date(subscription.current_period_start * 1000).toISOString()
        : undefined,
      periodEnd: subscription.current_period_end
        ? new Date(subscription.current_period_end * 1000).toISOString()
        : undefined,
    }
  }

  if (event.type === 'customer.subscription.deleted') {
    const subscription = event.data.object as Stripe.Subscription
    return {
      externalEventId: event.id,
      eventType: 'subscription.cancelled',
      sequence,
      orderId: orderMetadata(subscription.metadata),
      externalSubscriptionRef: subscription.id,
    }
  }

  return null
}