import Stripe from 'stripe'
import {
  isStripeHttpTransportMockEnabled,
  resolveStripeSecretKey,
  stripeWebhookToleranceSeconds,
} from '@/config/stripe-backend'

export type StripeSdkDeps = {
  stripe?: Stripe
}

export function assertStripeSecretKeyMode(secretKey: string): void {
  const isLive = secretKey.startsWith('sk_live')
  const expectLive = process.env.STRIPE_EXPECT_LIVE_MODE === '1' || process.env.STRIPE_EXPECT_LIVE_MODE === 'true'
  const expectTest = process.env.STRIPE_EXPECT_TEST_MODE === '1' || process.env.STRIPE_EXPECT_TEST_MODE === 'true'
  if (expectLive && !isLive) {
    throw new Error('STRIPE_EXPECT_LIVE_MODE requires an sk_live secret key')
  }
  if (expectTest && isLive) {
    throw new Error('STRIPE_EXPECT_TEST_MODE rejects sk_live secret keys')
  }
}

export function createStripeSdk(deps: StripeSdkDeps = {}): Stripe | null {
  if (deps.stripe) return deps.stripe
  if (isStripeHttpTransportMockEnabled()) return null
  const secret = resolveStripeSecretKey()
  if (!secret) return null
  assertStripeSecretKeyMode(secret)
  return new Stripe(secret, {
    apiVersion: '2025-02-24.acacia',
    timeout: 30_000,
    maxNetworkRetries: 2,
    typescript: true,
  })
}

export function constructStripeWebhookEvent(
  stripe: Stripe | null,
  rawBody: string,
  signatureHeader: string | null,
  webhookSecret: string,
  mockParse?: (rawBody: string) => Stripe.Event,
): Stripe.Event | null {
  if (!signatureHeader || !webhookSecret) return null
  if (mockParse) {
    try {
      return mockParse(rawBody)
    } catch {
      return null
    }
  }
  if (!stripe) return null
  try {
    return stripe.webhooks.constructEvent(rawBody, signatureHeader, webhookSecret, stripeWebhookToleranceSeconds())
  } catch {
    return null
  }
}