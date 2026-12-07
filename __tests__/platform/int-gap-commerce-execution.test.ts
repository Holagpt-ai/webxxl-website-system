import { afterEach, describe, expect, it, vi } from 'vitest'
import {
  createCheckout,
  createPurchaseOrder,
  ensureCatalogSkeleton,
  expireStaleCheckoutForOrder,
  ingestPaymentWebhook,
  configureProductPrice,
} from '@/lib/platform/commerce/engine'
import { executeManagedServiceProvisioning } from '@/lib/platform/commerce/managed-provisioning-execution'
import { activateSubscriptionOnInitialCapture } from '@/lib/platform/commerce/lifecycle'
import { createMemoryCommerceStore } from '@/lib/platform/commerce/memory-store'
import type { FundingMembership } from '@/lib/platform/billing-authz'
import { signCommerceWebhook } from '@/lib/platform/commerce/providers'
import {
  ABMED_AESTHETICS_ACCOUNT_ID,
  ABMED_GROUP_ID,
  BILLING_OWNER_USER_ID,
} from '@/lib/platform/fixtures/abmed'

const ENV_KEYS = [
  'COMMERCE_CHECKOUT_ENABLED',
  'COMMERCE_PROVIDER_MODE',
  'COMMERCE_MOCK_WEBHOOK_SECRET',
  'COMMERCE_WEBHOOK_PROCESSING_ENABLED',
  'COMMERCE_FULFILLMENT_ENABLED',
  'COMMERCE_PROVISIONING_ENABLED',
  'COMMERCE_MOCK_PROVISIONING_ENABLED',
  'COMMERCE_WORKFLOW_ENQUEUE_ENABLED',
  'WORKFLOW_DURABLE_EXECUTION_ENABLED',
]

const payer = { userId: BILLING_OWNER_USER_ID, platformRole: 'CUSTOMER' as const }
const admin = { userId: 'user_staff_admin', platformRole: 'ADMIN' as const }
const from = new Date('2020-01-01T00:00:00.000Z')

function store() {
  return createMemoryCommerceStore({
    billingGroups: [
      { id: ABMED_GROUP_ID, name: 'ABMED Group', slug: 'abmed', status: 'ACTIVE', defaultCurrency: 'USD' },
    ],
    roles: [{ billingGroupId: ABMED_GROUP_ID, userId: BILLING_OWNER_USER_ID, role: 'GROUP_OWNER' }],
    memberships: [ABMED_AESTHETICS_ACCOUNT_ID].map((customerAccountId): FundingMembership => ({
      billingGroupId: ABMED_GROUP_ID,
      customerAccountId,
      status: 'ACTIVE',
      validFrom: from,
      validTo: null,
      walletUseAllowed: true,
    })),
    operating: [],
    policies: [],
    projects: [{ id: 'project_aesthetics', customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID }],
    wallets: [],
  })
}

function enableMockCommerce(extra?: Record<string, string>) {
  process.env.COMMERCE_CHECKOUT_ENABLED = 'true'
  process.env.COMMERCE_PROVIDER_MODE = 'mock'
  process.env.COMMERCE_MOCK_WEBHOOK_SECRET = 'test-only-mock-secret'
  process.env.COMMERCE_WEBHOOK_PROCESSING_ENABLED = 'true'
  process.env.COMMERCE_FULFILLMENT_ENABLED = 'true'
  if (extra) {
    for (const [key, value] of Object.entries(extra)) process.env[key] = value
  }
}

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key]
  vi.resetModules()
  vi.unstubAllGlobals()
})

async function paidDomainOrder(db: ReturnType<typeof store>) {
  await ensureCatalogSkeleton(db)
  const priced = await configureProductPrice(db, {
    actor: admin,
    productKey: 'website.hosting',
    currency: 'USD',
    amountMinor: 2900,
    billingInterval: 'MONTH',
    priceVersion: 'int-gap-host-v1',
    effectiveFrom: from,
    providerKey: 'mock',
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
    expectedTotalMinor: 2900,
    currency: 'USD',
    idempotencyKey: `order-${Math.random()}`,
  })
  if (!created.ok) throw new Error(created.error)
  await createCheckout(db, {
    actor: payer,
    orderId: created.value.order.id,
    idempotencyKey: `chk-${Math.random()}`,
    providerKey: 'mock',
  })
  const body = JSON.stringify({
    id: `evt_${Math.random()}`,
    eventType: 'payment.captured',
    sequence: 1,
    orderId: created.value.order.id,
    amountMinor: 2900,
    currency: 'USD',
    externalPaymentRef: `mock_pay_${created.value.order.publicId}`,
  })
  const wh = await ingestPaymentWebhook(db, {
    providerKey: 'mock',
    rawBody: body,
    signature: signCommerceWebhook(body, 'test-only-mock-secret'),
  })
  if (!wh.ok) throw new Error(wh.error)
  return created.value.order
}

describe('INT-GAP-COMMERCE execution gaps', () => {
  it('never marks managed services ACTIVE; mock provisioning leaves PREPARED with external ref', async () => {
    enableMockCommerce({
      COMMERCE_PROVISIONING_ENABLED: 'true',
      COMMERCE_MOCK_PROVISIONING_ENABLED: 'true',
    })
    const db = store()
    const order = await paidDomainOrder(db)
    const fulfillment = db.fulfillments.find((f) => f.orderId === order.id)
    expect(fulfillment?.status).toBe('PREPARED')
    expect(fulfillment?.kind).toBe('SERVICE')
    const services = await db.listProjectServicesByOrder(order.id)
    expect(services.every((s) => s.status === 'PREPARED')).toBe(true)
    expect(services.some((s) => s.status === 'COMPLETED')).toBe(false)
    if (fulfillment) {
      const audits = await db.listAudit('CommerceOrder', order.id)
      expect(audits.some((a) => a.action === 'MANAGED_PROVISIONING_MOCK_PREPARED')).toBe(true)
    }
    const product = await db.findProduct((await db.listItems(order.id))[0]!.productId)
    if (!product) throw new Error('missing product')
    const direct = await executeManagedServiceProvisioning(db, { order, product })
    expect(direct.kind).toBe('MOCK_PREPARED')
  })

  it('requires reconciliation when provisioning flag is on without mock provider authorization', async () => {
    enableMockCommerce({ COMMERCE_PROVISIONING_ENABLED: 'true' })
    const db = store()
    const order = await paidDomainOrder(db)
    const fulfillment = db.fulfillments.find((f) => f.orderId === order.id)
    expect(fulfillment?.lastError).toBe('RECONCILIATION_REQUIRED')
    expect(fulfillment?.status).toBe('PREPARED')
    expect(order.status).not.toBe('FULFILLED')
  })

  it('expires stale READY checkouts and cancels still-unpaid orders', async () => {
    enableMockCommerce()
    const db = store()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1000,
      billingInterval: 'NONE',
      priceVersion: 'int-gap-exp-v1',
      creditAmount: 200,
      effectiveFrom: from,
      providerKey: 'mock',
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
      expectedTotalMinor: 1000,
      currency: 'USD',
      idempotencyKey: 'expiry-order',
    })
    if (!created.ok) throw new Error(created.error)
    const checkout = await createCheckout(db, {
      actor: payer,
      orderId: created.value.order.id,
      idempotencyKey: 'expiry-chk',
      providerKey: 'mock',
    })
    if (!checkout.ok) throw new Error(checkout.error)
    const checkouts = await db.listCheckouts(created.value.order.id)
    const ready = checkouts.find((c) => c.status === 'READY')
    if (!ready) throw new Error('no ready checkout')
    ready.expiresAt = new Date('2019-01-01T00:00:00.000Z')
    await db.saveCheckout(ready)

    const expired = await expireStaleCheckoutForOrder(db, {
      orderId: created.value.order.id,
      now: new Date('2020-06-01T00:00:00.000Z'),
    })
    expect(expired.ok).toBe(true)
    if (expired.ok) {
      expect(expired.value.checkoutExpired).toBe(true)
      expect(expired.value.orderCancelled).toBe(true)
    }
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).toBe('CANCELLED')
  })

  it('activates INCOMPLETE subscriptions on verified capture when subscription provider events are not configured', async () => {
    const db = store()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'website.subscription',
      currency: 'USD',
      amountMinor: 4000,
      billingInterval: 'MONTH',
      priceVersion: 'int-gap-sub-v1',
      effectiveFrom: from,
    })
    if (!priced.ok) throw new Error(priced.error)
    const created = await createPurchaseOrder(db, {
      actor: payer,
      billingGroupId: ABMED_GROUP_ID,
      customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID,
      projectId: 'project_aesthetics',
      productPriceId: priced.value.id,
      quantity: 1,
      expectedTotalMinor: 4000,
      currency: 'USD',
      idempotencyKey: 'sub-activate',
    })
    if (!created.ok) throw new Error(created.error)
    const capturedAt = new Date('2026-10-01T12:00:00.000Z')
    await db.saveSubscription({
      id: 'sub_test',
      publicId: 'sub_pub',
      billingGroupId: ABMED_GROUP_ID,
      customerAccountId: ABMED_AESTHETICS_ACCOUNT_ID,
      projectId: 'project_aesthetics',
      orderId: created.value.order.id,
      productId: priced.value.productId,
      productPriceId: priced.value.id,
      status: 'INCOMPLETE',
      providerKey: 'disabled',
      externalSubscriptionRef: null,
      billingInterval: 'MONTH',
      currentPeriodStart: null,
      currentPeriodEnd: null,
      cancelAt: null,
      cancelledAt: null,
      renewalMetadata: null,
      createdAt: capturedAt,
      updatedAt: capturedAt,
    })
    await activateSubscriptionOnInitialCapture(db, created.value.order.id, capturedAt)
    const sub = await db.findSubscriptionByOrder(created.value.order.id)
    expect(sub?.status).toBe('ACTIVE')
    expect(sub?.currentPeriodStart?.toISOString()).toBe(capturedAt.toISOString())
  })

  it('blocks local expiry when an external provider checkout remains unconfirmed', async () => {
    enableMockCommerce()
    const db = store()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1000,
      billingInterval: 'NONE',
      priceVersion: 'int-gap-ext-exp-v1',
      creditAmount: 200,
      effectiveFrom: from,
      providerKey: 'mock',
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
      expectedTotalMinor: 1000,
      currency: 'USD',
      idempotencyKey: 'ext-expiry-order',
    })
    if (!created.ok) throw new Error(created.error)
    const past = new Date('2019-01-01T00:00:00.000Z')
    const now = new Date('2020-06-01T00:00:00.000Z')
    await db.saveCheckout({
      id: 'chk_ext_stripe',
      publicId: 'pub_ext_stripe',
      orderId: created.value.order.id,
      providerKey: 'stripe',
      status: 'READY',
      externalCheckoutRef: 'cs_live_unverified',
      expiresAt: past,
      idempotencyKey: 'ext-chk',
      failureCode: null,
      createdAt: past,
      updatedAt: past,
    })

    const result = await expireStaleCheckoutForOrder(db, {
      orderId: created.value.order.id,
      now,
    })
    expect(result.ok).toBe(false)
    if (!result.ok) {
      expect(result.error).toBe('NOT_CONFIGURED')
      expect(result.message).toMatch(/provider/i)
    }
    const checkout = (await db.listCheckouts(created.value.order.id)).find((c) => c.id === 'chk_ext_stripe')
    expect(checkout?.status).toBe('READY')
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).not.toBe('CANCELLED')
  })

  it('does not cancel orders when payment is already captured', async () => {
    enableMockCommerce()
    const db = store()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1000,
      billingInterval: 'NONE',
      priceVersion: 'int-gap-cap-exp-v1',
      creditAmount: 200,
      effectiveFrom: from,
      providerKey: 'mock',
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
      expectedTotalMinor: 1000,
      currency: 'USD',
      idempotencyKey: 'cap-expiry-order',
    })
    if (!created.ok) throw new Error(created.error)
    await createCheckout(db, {
      actor: payer,
      orderId: created.value.order.id,
      idempotencyKey: 'cap-exp-chk',
      providerKey: 'mock',
    })
    const checkouts = await db.listCheckouts(created.value.order.id)
    const ready = checkouts.find((c) => c.status === 'READY')
    if (!ready) throw new Error('no checkout')
    ready.expiresAt = new Date('2019-01-01T00:00:00.000Z')
    await db.saveCheckout(ready)
    const payment = await db.findPaymentByOrder(created.value.order.id)
    if (!payment) throw new Error('no payment')
    payment.status = 'CAPTURED'
    payment.capturedAt = new Date('2020-01-01T00:00:00.000Z')
    await db.savePayment(payment)

    const result = await expireStaleCheckoutForOrder(db, {
      orderId: created.value.order.id,
      now: new Date('2020-06-01T00:00:00.000Z'),
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toBe('PAYMENT_NOT_CONFIRMED')
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).not.toBe('CANCELLED')
  })

  it('expires only stale mock checkouts when another valid checkout remains', async () => {
    enableMockCommerce()
    const db = store()
    await ensureCatalogSkeleton(db)
    const priced = await configureProductPrice(db, {
      actor: admin,
      productKey: 'messaging.credits',
      currency: 'USD',
      amountMinor: 1000,
      billingInterval: 'NONE',
      priceVersion: 'int-gap-dual-chk-v1',
      creditAmount: 200,
      effectiveFrom: from,
      providerKey: 'mock',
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
      expectedTotalMinor: 1000,
      currency: 'USD',
      idempotencyKey: 'dual-chk-order',
    })
    if (!created.ok) throw new Error(created.error)
    const now = new Date('2020-06-01T00:00:00.000Z')
    await db.saveCheckout({
      id: 'chk_stale_mock',
      publicId: 'pub_stale',
      orderId: created.value.order.id,
      providerKey: 'mock',
      status: 'READY',
      externalCheckoutRef: 'mock_cs_stale',
      expiresAt: new Date('2019-01-01T00:00:00.000Z'),
      idempotencyKey: 'stale-chk',
      failureCode: null,
      createdAt: now,
      updatedAt: now,
    })
    await db.saveCheckout({
      id: 'chk_valid_mock',
      publicId: 'pub_valid',
      orderId: created.value.order.id,
      providerKey: 'mock',
      status: 'READY',
      externalCheckoutRef: 'mock_cs_valid',
      expiresAt: new Date('2030-01-01T00:00:00.000Z'),
      idempotencyKey: 'valid-chk',
      failureCode: null,
      createdAt: now,
      updatedAt: now,
    })

    const result = await expireStaleCheckoutForOrder(db, { orderId: created.value.order.id, now })
    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.checkoutExpired).toBe(true)
      expect(result.value.orderCancelled).toBe(false)
    }
    const stale = (await db.listCheckouts(created.value.order.id)).find((c) => c.id === 'chk_stale_mock')
    const valid = (await db.listCheckouts(created.value.order.id)).find((c) => c.id === 'chk_valid_mock')
    expect(stale?.status).toBe('EXPIRED')
    expect(valid?.status).toBe('READY')
    const order = await db.findOrder(created.value.order.id)
    expect(order?.status).not.toBe('CANCELLED')
  })

  it('rejects invalid webhook signatures before mutating payment state', async () => {
    enableMockCommerce()
    const db = store()
    const order = await paidDomainOrder(db)
    const paymentBefore = await db.findPaymentByOrder(order.id)
    const body = JSON.stringify({
      id: 'evt_bad_sig',
      eventType: 'payment.failed',
      sequence: 99,
      orderId: order.id,
    })
    const bad = await ingestPaymentWebhook(db, {
      providerKey: 'mock',
      rawBody: body,
      signature: 'invalid',
    })
    expect(bad.ok).toBe(false)
    const paymentAfter = await db.findPaymentByOrder(order.id)
    expect(paymentAfter?.status).toBe(paymentBefore?.status)
  })

})