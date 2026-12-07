export function resolveStripeSecretKey(): string | null {
  const key = process.env.STRIPE_SECRET_KEY?.trim()
  return key ? key : null
}

export function resolveStripeWebhookSecret(): string | null {
  const secret = process.env.STRIPE_WEBHOOK_SECRET?.trim()
  return secret ? secret : null
}

export function stripeCheckoutSuccessUrl(): string | null {
  return process.env.STRIPE_CHECKOUT_SUCCESS_URL?.trim() || null
}

export function stripeCheckoutCancelUrl(): string | null {
  return process.env.STRIPE_CHECKOUT_CANCEL_URL?.trim() || null
}

export function isStripeHttpTransportMockEnabled(): boolean {
  const raw = process.env.STRIPE_HTTP_TRANSPORT_MOCK_ENABLED
  return raw === '1' || raw?.toLowerCase() === 'true'
}

export function stripeWebhookToleranceSeconds(): number {
  const raw = Number(process.env.STRIPE_WEBHOOK_TOLERANCE_SECONDS ?? '300')
  return Number.isFinite(raw) && raw >= 0 ? Math.min(raw, 900) : 300
}

export function resolveStripeBillingPortalReturnUrl(): string | null {
  return process.env.STRIPE_BILLING_PORTAL_RETURN_URL?.trim() || stripeCheckoutSuccessUrl()
}