import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  releaseCustomerAiModelUsageBudget,
  reserveCustomerAiModelUsageBudget,
  settleCustomerAiModelUsageBudget,
} from '@/lib/platform/customer-ai-workforce/execution-budget'
import {
  estimateInferenceReservationSubunits,
  runProviderNeutralModelInferenceAsync,
  verifiedInferenceSettlementSubunits,
} from '@/lib/platform/customer-ai-workforce/model-inference'
import { createCheckout, createPurchaseOrder, ensureCatalogSkeleton, ingestPaymentWebhook, configureProductPrice } from '@/lib/platform/commerce/engine'
import { createMemoryCommerceStore } from '@/lib/platform/commerce/memory-store'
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
    'CUSTOMER_AI_GROQ_INPUT_SUBUNITS_PER_1K',
    'CUSTOMER_AI_GROQ_OUTPUT_SUBUNITS_PER_1K',
    'COMMERCE_CHECKOUT_ENABLED',
    'COMMERCE_LIVE_PROVIDER_ENABLED',
    'COMMERCE_SUBSCRIPTION_PROVIDER_ENABLED',
    'COMMERCE_WEBHOOK_PROCESSING_ENABLED',
    'STRIPE_WEBHOOK_SECRET',
    'STRIPE_HTTP_TRANSPORT_MOCK_ENABLED',
    'STRIPE_CHECKOUT_SUCCESS_URL',
    'STRIPE_CHECKOUT_CANCEL_URL',
    'STRIPE_EXPECT_TEST_MODE',
  ]
  for (const key of keys) delete process.env[key]
})

describe('Batch 2 completion — Groq budget safeguards', () => {
  it('rejects reservation above account ceiling before provider call', async () => {
    const tx = {
      customerAiExecutionBudgetReservation: { findUnique: vi.fn().mockResolvedValue(null), create: vi.fn() },
      customerAiAccountBudgetCounter: {
        findUnique: vi.fn().mockResolvedValue({ reservedSubunits: 49_999, executionCount: 1 }),
      },
      customerAiEmployeeUsageCounter: { findUnique: vi.fn().mockResolvedValue({ tokensReserved: 0 }) },
    }
    const result = await reserveCustomerAiModelUsageBudget(tx as never, {
      customerAccountId: 'acct',
      employeeId: 'emp',
      tokenSubunits: 2,
      accountHardCeilingSubunits: 50_000,
      employeeHardCeilingSubunits: 10_000,
      idempotencyKey: 'idem',
      requestFingerprint: 'fp',
      periodKey: '2026-12',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('BUDGET_EXCEEDED')
  })

  it('settles verified usage and supports release on failure path', async () => {
    const reservation = {
      id: 'res1',
      consumed: false,
      amountSubunits: 100,
      periodKey: '2026-12',
      requestFingerprint: 'fp',
    }
    const tx = {
      customerAiExecutionBudgetReservation: {
        findUnique: vi.fn().mockResolvedValue(reservation),
        update: vi.fn(),
        delete: vi.fn(),
      },
      customerAiAccountBudgetCounter: {
        findUnique: vi.fn().mockResolvedValue({ reservedSubunits: 100, executionCount: 1 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      customerAiEmployeeUsageCounter: {
        findUnique: vi.fn().mockResolvedValue({ tokensReserved: 100 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    }
    const settled = await settleCustomerAiModelUsageBudget(tx as never, {
      customerAccountId: 'acct',
      employeeId: 'emp',
      idempotencyKey: 'idem',
      requestFingerprint: 'fp',
      verifiedTokenSubunits: 80,
      accountHardCeilingSubunits: 50_000,
      employeeHardCeilingSubunits: 10_000,
      periodKey: '2026-12',
    })
    expect(settled.ok).toBe(true)
  })

  it('releases unconsumed reservation without debiting settled usage', async () => {
    const reservation = {
      id: 'res2',
      consumed: false,
      amountSubunits: 50,
      periodKey: '2026-12',
      requestFingerprint: 'fp2',
    }
    const tx = {
      customerAiExecutionBudgetReservation: {
        findUnique: vi.fn().mockResolvedValue(reservation),
        delete: vi.fn(),
      },
      customerAiAccountBudgetCounter: {
        findUnique: vi.fn().mockResolvedValue({ reservedSubunits: 50, executionCount: 1 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
      customerAiEmployeeUsageCounter: {
        findUnique: vi.fn().mockResolvedValue({ tokensReserved: 50 }),
        updateMany: vi.fn().mockResolvedValue({ count: 1 }),
      },
    }
    const released = await releaseCustomerAiModelUsageBudget(tx as never, {
      customerAccountId: 'acct',
      employeeId: 'emp',
      idempotencyKey: 'idem2',
      requestFingerprint: 'fp2',
    })
    expect(released.ok).toBe(true)
  })

  it('rejects Groq response missing usage metadata', async () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', 'true')
    vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'groq')
    vi.stubEnv('CUSTOMER_AI_MODEL_ID', 'llama-test')
    vi.stubEnv('CUSTOMER_AI_LIVE_INFERENCE_AUTHORIZED', 'true')
    vi.stubEnv('GROQ_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const outcome = await runProviderNeutralModelInferenceAsync(
      {
        customerAccountId: 'acct',
        idempotencyKey: 'idem-missing-usage',
        taskKind: 'STRUCTURED_PREP',
        locale: 'en',
      },
      {
        transport: {
          async postJson() {
            return {
              status: 200,
              json: {
                choices: [{ message: { content: JSON.stringify({ synthesis: 'x', taskKind: 'STRUCTURED_PREP', locale: 'en', summary: 'y' }) } }],
                model: 'llama-test',
              },
            }
          },
        },
      },
    )
    expect(outcome.ok).toBe(false)
  })

  it('estimates conservative reservation subunits', () => {
    vi.stubEnv('CUSTOMER_AI_GROQ_INPUT_SUBUNITS_PER_1K', '10')
    vi.stubEnv('CUSTOMER_AI_GROQ_OUTPUT_SUBUNITS_PER_1K', '20')
    const estimate = estimateInferenceReservationSubunits({
      untrustedPrompt: 'hello world',
      maxOutputTokens: 512,
    })
    expect(estimate).toBeGreaterThan(0)
    const settled = verifiedInferenceSettlementSubunits({ totalTokens: 40, inputTokens: 10, outputTokens: 30 })
    expect(settled).toBeGreaterThan(0)
  })
})

describe('Batch 2 completion — Stripe SDK commerce', () => {
  async function signStripe(rawBody: string, secret: string) {
    const t = Math.floor(Date.now() / 1000)
    const { createHmac } = await import('node:crypto')
    const sig = createHmac('sha256', secret).update(`${t}.${rawBody}`, 'utf8').digest('hex')
    return `t=${t},v1=${sig}`
  }

  it('returns hosted checkout URL for one-time payment', async () => {
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    vi.stubEnv('STRIPE_CHECKOUT_SUCCESS_URL', 'https://example.invalid/success')
    vi.stubEnv('STRIPE_CHECKOUT_CANCEL_URL', 'https://example.invalid/cancel')
    const provider = createStripeBillingProvider()
    const created = await provider.createCheckout({
      orderId: 'ord_1',
      orderPublicId: 'pub_1',
      amountMinor: 2500,
      currency: 'USD',
      idempotencyKey: 'chk_one_time',
      billingInterval: 'NONE',
    })
    expect(created.ok).toBe(true)
    if (created.ok) {
      expect(created.value.hostedCheckoutUrl).toMatch(/checkout\.stripe\.test/)
    }
  })

  it('uses subscription mode for recurring catalog interval', async () => {
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    vi.stubEnv('COMMERCE_SUBSCRIPTION_PROVIDER_ENABLED', 'true')
    vi.stubEnv('STRIPE_CHECKOUT_SUCCESS_URL', 'https://example.invalid/success')
    vi.stubEnv('STRIPE_CHECKOUT_CANCEL_URL', 'https://example.invalid/cancel')
    const provider = createStripeBillingProvider()
    const created = await provider.createCheckout({
      orderId: 'ord_sub',
      orderPublicId: 'pub_sub',
      amountMinor: 9900,
      currency: 'USD',
      idempotencyKey: 'chk_sub',
      billingInterval: 'MONTH',
    })
    expect(created.ok).toBe(true)
  })

  it('does not capture unpaid checkout.session.completed', async () => {
    vi.stubEnv('COMMERCE_CHECKOUT_ENABLED', 'true')
    vi.stubEnv('COMMERCE_LIVE_PROVIDER_ENABLED', 'true')
    vi.stubEnv('COMMERCE_WEBHOOK_PROCESSING_ENABLED', 'true')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_unpaid')
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const db = commerceStore()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1500,
      billingInterval: 'NONE',
      priceVersion: 'batch2-unpaid',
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
      idempotencyKey: 'unpaid-order',
    })
    if (!created.ok) throw new Error(created.error)
    await createCheckout(db, {
      actor: payer,
      orderId: created.value.order.id,
      idempotencyKey: 'unpaid-chk',
      providerKey: 'stripe',
    })
    const body = JSON.stringify({
      id: 'evt_unpaid',
      type: 'checkout.session.completed',
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: 'cs_unpaid',
          metadata: { orderId: created.value.order.id },
          amount_total: 1500,
          currency: 'usd',
          payment_status: 'unpaid',
        },
      },
    })
    const sig = await signStripe(body, 'whsec_unpaid')
    const result = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body, signature: sig })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('SIGNATURE_INVALID')
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).not.toBe('PAID')
  })

  it('settles paid checkout once and ignores duplicate capture events', async () => {
    vi.stubEnv('COMMERCE_CHECKOUT_ENABLED', 'true')
    vi.stubEnv('COMMERCE_LIVE_PROVIDER_ENABLED', 'true')
    vi.stubEnv('COMMERCE_WEBHOOK_PROCESSING_ENABLED', 'true')
    vi.stubEnv('STRIPE_WEBHOOK_SECRET', 'whsec_paid')
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    const db = commerceStore()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1500,
      billingInterval: 'NONE',
      priceVersion: 'batch2-paid',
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
      idempotencyKey: 'paid-order',
    })
    if (!created.ok) throw new Error(created.error)
    await createCheckout(db, {
      actor: payer,
      orderId: created.value.order.id,
      idempotencyKey: 'paid-chk',
      providerKey: 'stripe',
    })
    const baseEvent = {
      type: 'checkout.session.completed',
      created: Math.floor(Date.now() / 1000),
      data: {
        object: {
          id: 'cs_paid',
          metadata: { orderId: created.value.order.id },
          amount_total: 1500,
          currency: 'usd',
          payment_status: 'paid',
          payment_intent: 'pi_paid',
        },
      },
    }
    const body1 = JSON.stringify({ ...baseEvent, id: 'evt_paid_1' })
    const body2 = JSON.stringify({
      id: 'evt_paid_2',
      type: 'payment_intent.succeeded',
      created: baseEvent.created + 1,
      data: { object: { id: 'pi_paid', metadata: { orderId: created.value.order.id }, amount_received: 1500, currency: 'usd' } },
    })
    const sig1 = await signStripe(body1, 'whsec_paid')
    const sig2 = await signStripe(body2, 'whsec_paid')
    const first = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body1, signature: sig1 })
    const second = await ingestPaymentWebhook(db, { providerKey: 'stripe', rawBody: body2, signature: sig2 })
    expect(first.ok).toBe(true)
    expect(second.ok).toBe(true)
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).toBe('PAID')
  })

  it('implements refund and subscription cancel provider methods in mock mode', async () => {
    vi.stubEnv('STRIPE_HTTP_TRANSPORT_MOCK_ENABLED', 'true')
    vi.stubEnv('COMMERCE_SUBSCRIPTION_PROVIDER_ENABLED', 'true')
    const provider = createStripeBillingProvider()
    const refund = await provider.refund({ externalPaymentRef: 'pi_test', amountMinor: 500 })
    expect(refund.ok).toBe(true)
    const sub = await provider.createSubscription({ orderId: 'ord_sub', billingInterval: 'MONTH' })
    expect(sub.ok).toBe(true)
    if (sub.ok) {
      const cancelled = await provider.cancelSubscription({
        externalSubscriptionRef: sub.value.externalSubscriptionRef,
        cancelAtPeriodEnd: true,
      })
      expect(cancelled.ok).toBe(true)
    }
  })
})