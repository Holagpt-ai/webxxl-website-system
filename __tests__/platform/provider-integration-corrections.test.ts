import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const prismaMock = vi.hoisted(() => ({
  seoMetricObservation: { upsert: vi.fn().mockResolvedValue({ id: 'metric' }) },
  seoProviderSyncRun: { upsert: vi.fn().mockResolvedValue({ id: 'sync' }) },
  siteAnalyticsConnection: { findFirst: vi.fn() },
  socialProviderWorkspaceMapping: { findFirst: vi.fn() },
  businessSocialConnection: { findMany: vi.fn(), findFirst: vi.fn() },
  communicationDispatchAttempt: { findFirst: vi.fn() },
  senderIdentity: { findFirst: vi.fn() },
  siteAnalyticsConnectionUpdate: vi.fn(),
}))

vi.mock('@/lib/managed-sites/queries', () => ({
  getManagedSiteForAccount: vi.fn().mockResolvedValue({ domain: 'example.test' }),
}))

vi.mock('@/lib/db', () => ({
  prisma: {
    seoMetricObservation: { upsert: prismaMock.seoMetricObservation.upsert },
    seoProviderSyncRun: { upsert: prismaMock.seoProviderSyncRun.upsert },
    siteAnalyticsConnection: {
      findFirst: prismaMock.siteAnalyticsConnection.findFirst,
      create: vi.fn(),
      update: vi.fn(),
    },
    oAuthStateNonce: { create: vi.fn().mockResolvedValue({ id: 'nonce' }) },
    socialProviderWorkspaceMapping: { findFirst: prismaMock.socialProviderWorkspaceMapping.findFirst },
    businessSocialConnection: {
      findMany: prismaMock.businessSocialConnection.findMany,
      findFirst: prismaMock.businessSocialConnection.findFirst,
    },
    communicationDispatchAttempt: { findFirst: prismaMock.communicationDispatchAttempt.findFirst },
    senderIdentity: { findFirst: prismaMock.senderIdentity.findFirst },
  },
}))

import { runGa4ProviderIngest } from '@/lib/platform/analytics/ingestion/ga4-ingest'
import { runGbpProviderIngest } from '@/lib/platform/analytics/ingestion/gbp-ingest'
import {
  completeGoogleSeoOAuthCallback,
  startGoogleSeoOAuthConnect,
  type GoogleOAuthTokenBroker,
} from '@/lib/platform/google/oauth-connect-service'
import { createSignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { GOOGLE_SEO_OAUTH_PURPOSE } from '@/lib/platform/google/oauth-connect-service'
import { normalizeGa4ApiDate, parseGa4SessionRows } from '@/lib/platform/seo/ga4-http'
import { GBP_PERFORMANCE_DAILY_METRIC, toGbpLocationResource } from '@/lib/platform/seo/gbp-http'
import { reconcileCommsDispatchDeliveryStatus } from '@/lib/platform/comms/delivery-status-reconcile'
import { discoverPostizChannelsForAccount } from '@/lib/platform/social/postiz-tenant-channel-sync'
import type { PostizHttpTransport } from '@/lib/platform/providers/postiz-http'

describe('PR #159 provider connectivity corrections', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  beforeEach(() => {
    process.env.OAUTH_STATE_SIGNING_SECRET = 'test-oauth-signing-secret'
    process.env.GOOGLE_OAUTH_CLIENT_ID = 'google-client-id.test'
  })

  it('isolates Postiz channel discovery from sibling accounts and unauthorized integrations', async () => {
    vi.stubEnv('POSTIZ_API_ENABLED', '1')
    prismaMock.socialProviderWorkspaceMapping.findFirst.mockResolvedValue({
      id: 'map_a',
      customerAccountId: 'acct_a',
      providerKey: 'postiz',
      connectionState: 'CONNECTED',
      revokedAt: null,
      secretRef: 'test:postiz-key-a',
      externalWorkspaceRef: 'ws_a',
    })
    prismaMock.businessSocialConnection.findMany.mockResolvedValue([
      {
        customerAccountId: 'acct_a',
        providerKey: 'postiz',
        connectionState: 'CONNECTED',
        workspaceMappingId: 'map_a',
        externalChannelRef: 'int_allowed',
      },
    ])
    prismaMock.businessSocialConnection.findFirst.mockImplementation(
      async (args: { where?: { externalChannelRef?: string; customerAccountId?: { not?: string } } }) => {
        if (
          args.where?.customerAccountId?.not &&
          args.where.externalChannelRef === 'int_allowed'
        ) {
          return { id: 'sibling_conn' }
        }
        return null
      },
    )

    const transport: PostizHttpTransport = async () => ({
      status: 200,
      json: {
        integrations: [
          { id: 'int_allowed', name: 'Allowed', providerIdentifier: 'linkedin' },
          { id: 'int_foreign', name: 'Foreign', providerIdentifier: 'x' },
        ],
      },
    })

    const { createPostizSocialPublisherForCustomer } = await import('@/lib/platform/social/postiz-tenant-publisher')
    const original = createPostizSocialPublisherForCustomer
    vi.spyOn(await import('@/lib/platform/social/postiz-tenant-publisher'), 'createPostizSocialPublisherForCustomer').mockImplementation(
      async (input) => original({ ...input, transport, ignoreEnvGates: true }),
    )

    const rows = await discoverPostizChannelsForAccount({ customerAccountId: 'acct_a', ignoreEnvGates: true })
    expect(rows.ok).toBe(true)
    if (rows.ok) {
      expect(rows.value.map((r) => r.externalIntegrationId)).toEqual([])
    }
  })

  it('persists GA4 sessions with normalized YYYY-MM-DD dates', async () => {
    expect(normalizeGa4ApiDate('20260102')).toBe('2026-01-02')
    expect(parseGa4SessionRows({ rows: [{ dimensionValues: [{ value: 'bad' }], metricValues: [{ value: '1' }] }] })).toEqual(
      [],
    )

    prismaMock.siteAnalyticsConnection.findFirst.mockResolvedValue({
      customerAccountId: 'acct',
      managedSiteId: 'site',
      propertyRef: 'properties/999',
      secretRef: 'test:token',
      dataState: 'READY',
      verificationState: 'VERIFIED',
    })

    const outcome = await runGa4ProviderIngest(
      {
        customerAccountId: 'acct',
        managedSiteId: 'site',
        provider: 'GA4',
        connectionDataState: 'READY',
        idempotencyKey: 'ga4:1',
        backfillDays: 1,
      },
      {
        transport: {
          async postJson() {
            return {
              status: 200,
              json: {
                rows: [{ dimensionValues: [{ value: '20260102' }], metricValues: [{ value: '42' }] }],
              },
            }
          },
        },
        resolveAccessTokenRef: async () => 'token',
      },
    )

    expect(outcome.status).toBe('COMPLETED')
    expect(prismaMock.seoMetricObservation.upsert).toHaveBeenCalled()
    const createArg = prismaMock.seoMetricObservation.upsert.mock.calls[0]?.[0]?.create
    expect(createArg?.date).toEqual(new Date('2026-01-02T00:00:00.000Z'))
    expect(createArg?.metricDefinition).toBe('ga4.sessions')
  })

  it('persists GBP desktop search impressions with provider metric identity and normalized location', async () => {
    expect(toGbpLocationResource('accounts/1/locations/77')).toBe('locations/77')
    prismaMock.siteAnalyticsConnection.findFirst.mockResolvedValue({
      customerAccountId: 'acct',
      managedSiteId: 'site',
      propertyRef: 'accounts/12/locations/34',
      secretRef: 'test:token',
      dataState: 'READY',
      verificationState: 'VERIFIED',
    })

    const outcome = await runGbpProviderIngest(
      {
        customerAccountId: 'acct',
        managedSiteId: 'site',
        provider: 'GBP',
        connectionDataState: 'READY',
        idempotencyKey: 'gbp:1',
        backfillDays: 1,
      },
      {
        transport: {
          async getJson({ url }) {
            expect(url).toContain('locations/34:getDailyMetricsTimeSeries')
            return {
              status: 200,
              json: {
                timeSeries: {
                  datedValues: [{ date: { year: 2026, month: 1, day: 3 }, value: '11' }],
                },
              },
            }
          },
        },
        resolveAccessTokenRef: async () => 'token',
      },
    )

    expect(outcome.status).toBe('COMPLETED')
    const createArg = prismaMock.seoMetricObservation.upsert.mock.calls[0]?.[0]?.create
    expect(createArg?.metricDefinition).toBe(`gbp.${GBP_PERFORMANCE_DAILY_METRIC}`)
    expect(createArg?.sourceRef).toContain(GBP_PERFORMANCE_DAILY_METRIC)
  })

  it('issues provider-specific Google OAuth scopes for GA4 connect start', async () => {
    vi.stubEnv('SEO_GOOGLE_OAUTH_ENABLED', '1')
    vi.stubEnv('SEO_GA4_API_ENABLED', '1')
    vi.stubEnv('SEO_GSC_API_ENABLED', '1')
    vi.stubEnv('SEO_GBP_API_ENABLED', '1')

    const { requireManagedSiteInAccount } = await import('@/lib/platform/seo/site-scope')
    vi.spyOn(await import('@/lib/platform/seo/site-scope'), 'requireManagedSiteInAccount').mockResolvedValue({
      ok: true,
      value: {
        id: 'site-1',
        customerAccountId: 'acct',
        domain: 'example.test',
        name: 'Site',
        authorizedHosts: ['example.test'],
      },
    })

    const started = await startGoogleSeoOAuthConnect({
      customerAccountId: 'acct',
      actorUserId: 'user',
      managedSiteId: 'site-1',
      source: 'ga4',
      propertyRef: 'properties/123456789',
    })
    expect(started.ok).toBe(true)
    if (started.ok) {
      expect(started.value.authorizeUrl).toContain('analytics.readonly')
      expect(started.value.authorizeUrl).not.toContain('webmasters.readonly')
    }
  })

  it('completes GA4 OAuth with tenant vault broker and optional discovery verification', async () => {
    vi.stubEnv('SEO_GOOGLE_OAUTH_ENABLED', '1')
    vi.stubEnv('SEO_GA4_API_ENABLED', '1')

    const signed = createSignedOAuthState({
      purpose: GOOGLE_SEO_OAUTH_PURPOSE,
      customerAccountId: 'acct',
      actorUserId: 'user',
      managedSiteId: 'site-1',
      providerSource: 'ga4',
      propertyRef: 'properties/123456789',
    })
    expect(signed.ok).toBe(true)
    if (!signed.ok) return

    const broker: GoogleOAuthTokenBroker = {
      async exchangeAndStore() {
        return { ok: true, secretRef: 'test:ga4-token' }
      },
    }

    const { requireManagedSiteInAccount } = await import('@/lib/platform/seo/site-scope')
    vi.spyOn(await import('@/lib/platform/seo/site-scope'), 'requireManagedSiteInAccount').mockResolvedValue({
      ok: true,
      value: {
        id: 'site-1',
        customerAccountId: 'acct',
        domain: 'example.test',
        name: 'Site',
        authorizedHosts: ['example.test'],
      },
    })

    const { prisma } = await import('@/lib/db')
    prismaMock.siteAnalyticsConnection.findFirst.mockResolvedValue(null)
    const create = vi.mocked(prisma.siteAnalyticsConnection.create).mockResolvedValue({ id: 'conn1' } as never)

    const completed = await completeGoogleSeoOAuthCallback({
      state: signed.state,
      code: 'auth-code',
      managedSiteId: 'site-1',
      sessionCustomerAccountId: 'acct',
      sessionUserId: 'user',
      broker,
      discoveryTransport: {
        async getJson() {
          return {
            status: 200,
            json: { accountSummaries: [{ propertySummaries: [{ property: 'properties/123456789' }] }] },
          }
        },
      },
    })

    expect(completed.ok).toBe(true)
    if (completed.ok) {
      expect(completed.value.dataState).toBe('READY')
    }
    expect(create).toHaveBeenCalled()
    const data = create.mock.calls[0]?.[0]?.data
    expect(data?.provider).toBe('GA4')
    expect(JSON.stringify(data?.readScopes ?? '')).toContain('analytics.readonly')
  })

  it('reconciles Twilio and Resend message delivery status via provider message ref', async () => {
    vi.stubEnv('TWILIO_ADAPTER_ENABLED', '1')
    vi.stubEnv('RESEND_TRANSPORT_ENABLED', '1')
    vi.stubEnv('WALLET_PROVIDER_MOCK_TRANSPORT_ENABLED', 'true')

    prismaMock.communicationDispatchAttempt.findFirst.mockResolvedValueOnce({
      id: 'att_sms',
      customerAccountId: 'acct',
      status: 'ACCEPTED_BY_PROVIDER',
      providerKey: 'twilio',
      providerMessageRef: 'SM123',
      intent: { channel: 'SMS', senderIdentityId: 'sender_sms', customerAccountId: 'acct' },
    })
    prismaMock.senderIdentity.findFirst.mockResolvedValueOnce({
      id: 'sender_sms',
      customerAccountId: 'acct',
      channel: 'SMS',
      providerKey: 'twilio',
      senderRef: '+15550001',
    })

    const sms = await reconcileCommsDispatchDeliveryStatus(
      { customerAccountId: 'acct', dispatchAttemptId: 'att_sms', actorUserId: 'user' },
      {
        transports: {
          sms: {
            async getJson() {
              return { status: 200, json: { status: 'delivered' } }
            },
            async postJson() {
              return { status: 200, json: {} }
            },
          },
        },
      },
    )
    expect(sms.ok).toBe(true)
    if (sms.ok) {
      expect(sms.value.providerStatus).toBe('DELIVERED')
      expect(sms.value.providerRawStatus).toBe('delivered')
    }

    prismaMock.communicationDispatchAttempt.findFirst.mockResolvedValueOnce({
      id: 'att_email',
      customerAccountId: 'acct',
      status: 'RECONCILIATION_REQUIRED',
      providerKey: 'resend',
      providerMessageRef: 'em_abc',
      intent: { channel: 'EMAIL', senderIdentityId: 'sender_email', customerAccountId: 'acct' },
    })
    prismaMock.senderIdentity.findFirst.mockResolvedValueOnce({
      id: 'sender_email',
      customerAccountId: 'acct',
      channel: 'EMAIL',
      providerKey: 'resend',
      senderRef: 'hello@customer.test',
    })

    const email = await reconcileCommsDispatchDeliveryStatus(
      { customerAccountId: 'acct', dispatchAttemptId: 'att_email', actorUserId: 'user' },
      {
        transports: {
          email: {
            async getJson() {
              return { status: 200, json: { last_event: 'delivered' } }
            },
            async postJson() {
              return { status: 200, json: {} }
            },
          },
        },
      },
    )
    expect(email.ok).toBe(true)
    if (email.ok) expect(email.value.providerStatus).toBe('DELIVERED')
  })

  it('fails closed when Twilio adapter is disabled', async () => {
    prismaMock.communicationDispatchAttempt.findFirst.mockResolvedValue({
      id: 'att',
      customerAccountId: 'acct',
      providerMessageRef: 'SM1',
      providerKey: 'twilio',
      status: 'ACCEPTED_BY_PROVIDER',
      intent: { channel: 'SMS', senderIdentityId: 's', customerAccountId: 'acct' },
    })
    const result = await reconcileCommsDispatchDeliveryStatus({
      customerAccountId: 'acct',
      dispatchAttemptId: 'att',
      actorUserId: 'user',
    })
    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.code).toBe('NOT_CONFIGURED')
  })
})