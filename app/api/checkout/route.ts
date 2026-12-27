import { NextResponse } from 'next/server'
import { computeOrder, parseBilling, parseDetails } from '@/lib/checkout/pricing'
import { createStripeSession, emailOrderSummary, stripeConfigured } from '@/lib/checkout/server'

export const dynamic = 'force-dynamic'

type Body = {
  plan?: unknown
  billing?: unknown
  addons?: unknown
  details?: Record<string, unknown>
  locale?: unknown
  /** Honeypot: must stay empty. */
  website_url?: unknown
}

/**
 * POST /api/checkout
 * - STRIPE_SECRET_KEY present: creates a Stripe Checkout Session and returns { status: 'redirect', url }.
 * - Missing: emails the order summary through Resend and returns { status: 'unavailable', emailed }.
 * Prices are always recomputed here from the plan catalog; client totals are never trusted.
 */
export async function POST(request: Request) {
  let body: Body
  try {
    body = (await request.json()) as Body
  } catch {
    return NextResponse.json({ status: 'invalid' }, { status: 400 })
  }

  if (body.website_url) return NextResponse.json({ status: 'unavailable', emailed: false })

  const addons = Array.isArray(body.addons) ? body.addons.filter((a): a is string => typeof a === 'string') : []
  const order = computeOrder({
    plan: typeof body.plan === 'string' ? body.plan : '',
    billing: parseBilling(typeof body.billing === 'string' ? body.billing : null),
    addons,
  })
  const details = parseDetails(body.details ?? {})
  if (!order || !details) return NextResponse.json({ status: 'invalid' }, { status: 400 })

  const locale = body.locale === 'es' ? 'es' : 'en'

  if (!stripeConfigured()) {
    const emailed = await emailOrderSummary(order, details, locale)
    return NextResponse.json({ status: 'unavailable', emailed })
  }

  const forwardedHost = request.headers.get('x-forwarded-host') ?? request.headers.get('host')
  const proto = request.headers.get('x-forwarded-proto') ?? 'https'
  const origin = forwardedHost ? `${proto}://${forwardedHost}` : new URL(request.url).origin

  const session = await createStripeSession(order, details, locale, origin)
  if (!session.ok) {
    const emailed = await emailOrderSummary(order, details, locale)
    return NextResponse.json({ status: 'error', emailed }, { status: 502 })
  }
  return NextResponse.json({ status: 'redirect', url: session.url })
}
