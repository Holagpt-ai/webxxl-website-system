import { afterEach, describe, expect, it, vi } from 'vitest'
import { invokeGroqChatCompletion } from '@/lib/platform/customer-ai-workforce/providers/groq-inference-client'
import { runProviderNeutralModelInference, runProviderNeutralModelInferenceAsync } from '@/lib/platform/customer-ai-workforce/model-inference'
import { resolveModelProviderConfig } from '@/lib/platform/customer-ai-workforce/model-provider-registry'
import { createCheckout, createPurchaseOrder, ensureCatalogSkeleton, ingestPaymentWebhook, configureProductPrice } from '@/lib/platform/commerce/engine'
import { createMemoryCommerceStore } from '@/lib/platform/commerce/memory-store'
import { getBillingProvider } from '@/lib/platform/commerce/providers'
import { createStripeBillingProvider } from '@/lib/platform/commerce/providers/stripe-billing-provider'
import { ABMED_AESTHETICS_ACCOUNT_ID, ABMED_GROUP_ID, BILLING_OWNER_USER_ID } from '@/lib/platform/fixtures/abmed'
import type { FundingMembership } from '@/lib/platform/billing-authz'

const payer = { userId: BILLING_OWNER_USER_ID, platformRole: 'CUSTOMER' as const }
const admin = { userId: 'user_staff_admin', platformRole: 'ADMIN' as const }
const from = new Date('2020-01-01T00:00:00.000Z')

function commerceStore() {
  return createMemoryCommerceStore({
    billingGroups: [{ id: ABMED_GROUP_ID, name: 'ABMED', slug: 'abmed', status: 'ACTIVE', defaultCurrency: 'USD' }],
    roles: [{ billingGroupId: ABMED_GROUP_ID, userId: BILLING_OWNER_USER_ID, role: 'GROUP_OWNER' }],
    memberships: [
      {
        billingGroupId: ABMED_GROUP_ID,
        customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID,
        status: 'ACTIVE',
        validFrom: from,
        validTo: null,
        walletUseAllowed: true,
      } satisfies FundingMembership,
    ],
    operating: [],
    policies: [],
    projects: [{ id: 'project_aesthetics', customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID }],
    wallets: [],
  })
}

afterEach(() => {
  vi.unstubAllEnvs()
  const keys = [
    'CUSTOMER_AI_EXECUTION_ENABLED',
    'CUSTOMER_AI_PILOT_TEST_SYNTHETIC',
    'CUSTOMER_AI_MODEL_PROVIDER_KEY',
    'CUSTOMER_AI_MODEL_ID',
    'CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED',
    'GROQ_API_KEY',
    'GROQ_HTTP_TRANSPORT_MOCK_ENABLED',
    'COMMERCE_CHECKOUT_ENABLED',
    'COMMERCE_LIVE_PROVIDER_ENABLED',
    'COMMERCE_WEBHOOK_PROCESSING_ENABLED',
    'COMMERCE_PROVIDER_MODE',
    'STRIPE_SECRET_KEY',
    'STRIPE_WEBHOOK_SECRET',
    'STRIPE_HTTP_TRANSPORT_MOCK_ENABLED',
    'STRIPE_CHECKOUT_SUCCESS_URL',
    'STRIPE_CHECKOUT_CANCEL_URL',
  ]
  for (const key of keys) delete process.env[key]
})

describe('Batch 2 — Groq inference', () => {
  it('rejects live inference when provider disabled', async () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
  vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'groq')
    const outcome = await runProviderNeutralModelInferenceAsync({
      customerAccountId: 'acct',
      idempotencyKey: 'idem-1',
      taskKind: 'STRUCTURED_PREP',
      locale: 'en',
    })
    expect(outcome.ok).toBe(false)
  })

  it('runs mocked Groq inference with structured JSON', async () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'groq')
    vi.stubEnv('CUSTOMER_AI_MODEL_ID', 'llama-test')
    vi.stubEnv('CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED', 'true')
    vi.stubEnv('GROQ_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const outcome = await runProviderNeutralModelInferenceAsync(
      {
        customerAccountId: 'acct',
        idempotencyKey: 'idem-2',
        taskKind: 'STRUCTURED_PREP',
        locale: 'es',
      },
      {
        transport: {
          async postJson() {
            return {
              status: 200,
              json: {
                choices: [
                  {
                    message: {
                      content: JSON.stringify({
                        synthesis: 'LIVE',
                        taskKind: 'STRUCTURED_PREP',
                        locale: 'es',
                        summary: 'Resumen de prueba',
                      }),
                    },
                  },
                ],
                usage: { prompt_tokens: 12, completion_tokens: 24, total_tokens: 36 },
                model: 'llama-test',
              },
            }
          },
        },
      },
    )
    expect(outcome.ok).toBe(true)
    if (outcome.ok) {
      expect(outcome.liveProvider).toBe(true)
      expect(outcome.tokensAttributed).toBe(36)
      expect(outcome.structuredOutput.locale).toBe('es')
    }
  })

  it('blocks healthcare content in untrusted prompts', async () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'groq')
    vi.stubEnv('CUSTOMER_AI_MODEL_ID', 'llama-test')
    vi.stubEnv('CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED', 'true')
    const blocked = await runProviderNeutralModelInferenceAsync({
      customerAccountId: 'acct',
      idempotencyKey: 'idem-3',
      taskKind: 'MODEL_INFERENCE',
      locale: 'en',
      untrustedPrompt: 'Summarize HIPAA patient record for export',
    })
    expect(blocked.ok).toBe(false)
  })

  it('handles Groq rate limits with retry then success', async () => {
    vi.stubEnv('GROQ_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    let calls = 0
    const result = await invokeGroqChatCompletion(
      {
        customerAccountId: 'acct',
        idempotencyKey: 'idem-4',
        modelId: 'llama-test',
        taskKind: 'draft',
        locale: 'en',
        maxOutputTokens: 256,
      },
      {
        transport: {
          async postJson() {
            calls += 1
            if (calls === 1) return { status: 429, json: { error: { type: 'rate_limit' } } }
            return {
              status: 200,
              json: {
                choices: [{ message: { content: JSON.stringify({ synthesis: 'x', taskKind: 'draft', locale: 'en', summary: 's' }) } }],
                usage: { prompt_tokens: 1, completion_tokens: 1, total_tokens: 2 },
              },
            }
          },
        },
      },
    )
    expect(result.ok).toBe(true)
    expect(calls).toBeGreaterThan(1)
  })

  it('keeps synthetic mock path for isolated tests', () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_PILOT_TEST_SYNTHETIC', 'true')
    const mock = runProviderNeutralModelInference({ taskKind: 'draft', locale: 'en' })
    expect(mock.ok).toBe(true)
    if (mock.ok) expect(mock.liveProvider).toBe(false)
  })

  it('resolves Groq config when authorized', () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'groq')
    vi.stubEnv('CUSTOMER_AI_MODEL_ID', 'llama-test')
    vi.stubEnv('CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED', 'true')
    vi.stubEnv('GROQ_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const cfg = resolveModelProviderConfig()
    expect(cfg.ok).toBe(true)
    if (cfg.ok) {
      expect(cfg.config.providerKey).toBe('groq')
      expect(cfg.liveAuthorized).toBe(true)
    }
  })
})

describe('Batch 2 — Stripe commerce', () => {
  async function signStripe(rawBody: string, secret: string) {
    const t = Math.floor(Date.now() / 1000)
    const { createHmac } = await import('node:crypto')
    const sig = createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest('hex')
    return `t=${t},v1=${sig}`
  }

  it('creates checkout with server-controlled amount via Stripe mock SDK', async () => {
    vi.stubEnv('COMMERCE_CHECKOUT_ENABLED', 'true')
    vi.stubEnv('COMMERCE_LIVE_PROVIDER_ENABLED', 'true')
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    vi.stubEnv('STRIPE_CHECKOUT_SUCCESS_URL', 'https://example.invalid/success')
    vi.stubEnv('STRIPE_CHECKOUT_CANCEL_URL', 'https://example.invalid/cancel')
    const provider = createStripeBillingProvider()
    const created = await provider.createCheckout({
      orderId: 'ord_1',
      orderPublicId: 'pub_1',
      amountMinor: 2500,
      currency: 'USD',
      idempotencyKey: 'chk_idem',
    })
    expect(created.ok).toBe(true)
    if (created.ok) expect(created.value.hostedCheckoutUrl).toBeTruthy()
    expect(getBillingProvider('stripe').key).toBe('stripe')
  })

  it('rejects invalid webhook signatures', async () => {
    const provider = createStripeBillingProvider()
    const verified = await provider.verifyWebhook('{}', 't=1,v1=bad')
    expect(verified.ok).toBe(false)
  })

  it('processes verified Stripe payment webhook once', async () => {
    vi.stubEnv('COMMERCE_CHECKOUT_ENABLED', 'true')
    vi.stubEnv('COMMERCE_LIVE_PROVIDER_ENABLED', 'true')
    vi.stubEnv('COMMERCE_WEBHOOK_PROCESSING_ENABLED', 'true')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_test_batch2')
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const db = commerceStore()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1500,
      billingInterval: 'NONE',
      priceVersion: 'batch2-v1',
      creditAmount: 100,
      effectiveFrom: from,
      providerKey: 'stripe',
      externalPriceRef: null,
    })
    if (!priced.ok) throw new Error(priced.error)
    const created = await createPurchaseOrder(db, {
      actor: payer,
      billingGroupId: ABMED_GROUP_ID,
      customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID,
      projectId: 'project_aesthetics',
      productPriceId: priced.value.id,
      quantity: 1,
      expectedTotalMinor: 1500,
      currency: 'USD',
      idempotencyKey: 'batch2-order',
    })
    if (!created.ok) throw new Error(created.error)
    await createCheckout(db, {
      actor: payer,
      orderId: created.value.order.id,
      idempotencyKey: 'batch2-chk',
      providerKey: 'stripe',
    })
    const body = JSON.stringify({
      id: 'evt_batch2_1',
      type: 'checkout.session.completed',
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: (await db.listCheckouts(created.value.order.id))[0]?.externalCheckoutRef ?? 'cs_test',
          metadata: { orderId: created.value.order.id },
          amount_total: 1500,
          currency: 'usd',
          payment_status: 'paid',
          payment_intent: 'pi_batch2',
        },
      },
    })
    const sig = await signStripe(body, 'whsec_test_batch2')
    const provider = createStripeBillingProvider()
    const first = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body, signature: sig })
    const second = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body, signature: sig })
    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    if (second.ok) expect(second.value.duplicate).toBe(true)
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).toBe('PAID')
    void provider
  })

  it('rejects price tampering in webhook payload', async () => {
    vi.stubEnv('COMMERCE_CHECKOUT_ENABLED', 'true')
    vi.stubEnv('COMMERCE_LIVE_PROVIDER_ENABLED', 'true')
    vi.stubEnv('COMMERCE_WEBHOOK_PROCESSING_ENABLED', 'true')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_tamper')
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const db = commerceStore()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1500,
      billingInterval: 'NONE',
      priceVersion: 'batch2-tamper',
      creditAmount: 100,
      effectiveFrom: from,
      providerKey: 'stripe',
      externalPriceRef: null,
    })
    if (!priced.ok) throw new Error(priced.error)
    const created = await createPurchaseOrder(db, {
      actor: payer,
      billingGroupId: ABMED_GROUP_ID,
      customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID,
      projectId: 'project_aesthetics',
      productPriceId: priced.value.id,
      quantity: 1,
      expectedTotalMinor: 1500,
      currency: 'USD',
      idempotencyKey: 'batch2-tamper-order',
    })
    if (!created.ok) throw new Error(created.error)
    await createCheckout(db, { actor: payer, orderId: created.value.order.id, idempotencyKey: 'chk-tamper', providerKey: 'stripe' })
    const body = JSON.stringify({
      id: 'evt_tamper',
      type: 'checkout.session.completed',
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          metadata: { orderId: created.value.order.id },
          amount_total: 1,
          currency: 'usd',
          payment_status: 'paid',
        },
      },
    })
    const sig = await signStripe(body, 'whsec_tamper')
    const result = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body, signature: sig })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('PRICE_MISMATCH')
  })
})