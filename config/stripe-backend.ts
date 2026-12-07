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