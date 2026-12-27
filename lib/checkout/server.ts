import { siteConfig } from '@/config/site'
import {
  formatCents,
  type CheckoutDetails,
  type OrderTotals,
} from './pricing'

const STRIPE_API = 'https://api.stripe.com/v1'
/** Flexible billing mode lets one subscription mix monthly and yearly items. */
const STRIPE_VERSION = '2025-06-30.basil'

export const stripeConfigured = () => Boolean(process.env.STRIPE_SECRET_KEY)

const intervalLabel = (interval: string) => (interval === 'once' ? 'one-time' : `per ${interval}`)

export function orderSummaryText(order: OrderTotals, details: CheckoutDetails, locale: string): string {
  const lines = order.lines.map((line) => {
    const name = line.name.en
    const amount = line.waived ? 'Free (annual plan)' : `${formatCents(line.cents)} ${intervalLabel(line.interval)}`
    return `- ${name}: ${amount}`
  })
  return [
    'New checkout order request from the Webstar website (no payment was taken):',
    '',
    `Business: ${details.businessName}`,
    `Owner: ${details.ownerName}`,
    `Email: ${details.email}`,
    `Phone: ${details.phone}`,
    `City: ${details.city || 'Not specified'}`,
    `Industry: ${details.industry || 'Not specified'}`,
    `Language: ${locale}`,
    '',
    `Plan: ${order.plan.name.en} (${order.billing === 'annual' ? 'annual' : 'monthly'} billing)`,
    ...lines,
    '',
    `Due today: ${formatCents(order.dueTodayCents)}`,
    `Then every month: ${formatCents(order.monthlyCents)}`,
    `Then every year: ${formatCents(order.yearlyCents)}`,
  ].join('\n')
}

/** Emails the order summary through Resend. Returns false instead of throwing so the UI can be honest. */
export async function emailOrderSummary(order: OrderTotals, details: CheckoutDetails, locale: string): Promise<boolean> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return false
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Webstar <${process.env.LEADS_FROM_EMAIL ?? 'onboarding@resend.dev'}>`,
        to: [siteConfig.email],
        reply_to: details.email,
        subject: `[Webstar] Checkout order request — ${details.businessName}`,
        text: orderSummaryText(order, details, locale),
      }),
    })
    return res.ok
  } catch {
    return false
  }
}

type StripeSessionResult = { ok: true; url: string } | { ok: false }

/** Creates a subscription Checkout Session. Amounts always come from the server-side recompute. */
export async function createStripeSession(
  order: OrderTotals,
  details: CheckoutDetails,
  locale: string,
  origin: string,
): Promise<StripeSessionResult> {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key) return { ok: false }

  const params = new URLSearchParams()
  params.set('mode', 'subscription')
  params.set('customer_email', details.email)
  params.set('locale', locale === 'es' ? 'es' : 'en')
  params.set('success_url', `${origin}${locale === 'es' ? '/es' : ''}/checkout/success?session_id={CHECKOUT_SESSION_ID}`)
  params.set('cancel_url', `${origin}${locale === 'es' ? '/es' : ''}/checkout/cancel`)
  params.set('subscription_data[billing_mode][type]', 'flexible')
  params.set('metadata[plan]', order.plan.slug)
  params.set('metadata[billing]', order.billing)
  params.set('metadata[addons]', order.addons.map((a) => a.id).join(','))
  params.set('metadata[business]', details.businessName)
  params.set('metadata[owner]', details.ownerName)
  params.set('metadata[phone]', details.phone)
  params.set('metadata[city]', details.city)
  params.set('metadata[industry]', details.industry)
  params.set('metadata[locale]', locale)
  params.set('subscription_data[metadata][plan]', order.plan.slug)
  params.set('subscription_data[metadata][business]', details.businessName)

  order.lines.forEach((line, index) => {
    if (line.cents <= 0) return
    const prefix = `line_items[${index}]`
    params.set(`${prefix}[quantity]`, '1')
    params.set(`${prefix}[price_data][currency]`, 'usd')
    params.set(`${prefix}[price_data][unit_amount]`, String(line.cents))
    params.set(`${prefix}[price_data][product_data][name]`, line.key === 'plan' ? `Webstar ${line.name.en}` : line.name.en)
    if (line.interval !== 'once') {
      params.set(`${prefix}[price_data][recurring][interval]`, line.interval)
    }
  })

  try {
    const res = await fetch(`${STRIPE_API}/checkout/sessions`, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${key}`,
        'Content-Type': 'application/x-www-form-urlencoded',
        'Stripe-Version': STRIPE_VERSION,
      },
      body: params,
    })
    if (!res.ok) return { ok: false }
    const session = (await res.json()) as { url?: string }
    return session.url ? { ok: true, url: session.url } : { ok: false }
  } catch {
    return { ok: false }
  }
}

export type VerifiedSession = { paid: boolean; email?: string }

/** Reads the session back from Stripe so the success page never claims a payment that did not happen. */
export async function retrieveStripeSession(sessionId: string): Promise<VerifiedSession | null> {
  const key = process.env.STRIPE_SECRET_KEY
  if (!key || !/^cs_[A-Za-z0-9_]+$/.test(sessionId)) return null
  try {
    const res = await fetch(`${STRIPE_API}/checkout/sessions/${sessionId}`, {
      headers: { Authorization: `Bearer ${key}`, 'Stripe-Version': STRIPE_VERSION },
      cache: 'no-store',
    })
    if (!res.ok) return null
    const session = (await res.json()) as { status?: string; payment_status?: string; customer_details?: { email?: string } }
    return {
      paid: session.status === 'complete' && (session.payment_status === 'paid' || session.payment_status === 'no_payment_required'),
      email: session.customer_details?.email,
    }
  } catch {
    return null
  }
}
