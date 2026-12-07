import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/managed-sites/queries', () => ({
  getManagedSiteForAccount: vi.fn().mockResolvedValue({ domain: 'example.test' }),
}))

vi.mock('@/lib/platform/google/oauth-token-vault', () => ({
  refreshGoogleAccessTokenFromBundleRef: vi.fn().mockResolvedValue('ya29.bound-token'),
}))

const prismaMock = vi.hoisted(() => ({
  siteAnalyticsConnection: { findFirst: vi.fn() },
  googleProviderOAuthBundle: { findFirst: vi.fn() },
  seoMetricObservation: { upsert: vi.fn().mockResolvedValue({ id: 'm' }) },
  seoProviderSyncRun: { upsert: vi.fn().mockResolvedValue({ id: 's' }) },
}))

vi.mock('@/lib/db', () => ({
  prisma: {
    siteAnalyticsConnection: { findFirst: prismaMock.siteAnalyticsConnection.findFirst },
    googleProviderOAuthBundle: { findFirst: prismaMock.googleProviderOAuthBundle.findFirst },
    seoMetricObservation: { upsert: prismaMock.seoMetricObservation.upsert },
    seoProviderSyncRun: { upsert: prismaMock.seoProviderSyncRun.upsert },
  },
}))

import { runGa4ProviderIngest } from '@/lib/platform/analytics/ingestion/ga4-ingest'
import { assertVerifiedGa4GbpIngestAuthorization } from '@/lib/platform/google/ingest-authorization'
import { createFetchGoogleOAuthDiscoveryTransport } from '@/lib/platform/google/oauth-discovery-transport'
import { resolveGoogleAccessTokenForIngest } from '@/lib/platform/google/token-resolver'

const verifiedGa4Connection = {
  customerAccountId: 'acct_a',
  managedSiteId: 'site_a',
  propertyRef: 'properties/123456789',
  secretRef: 'google-oauth-bundle:bundle_a',
  dataState: 'READY',
  verificationState: 'VERIFIED',
}

describe('Google ingest authorization safeguards', () => {
  afterEach(() => {
    vi.clearAllMocks()
    vi.unstubAllEnvs()
  })

  it('blocks GA4 ingest when verification is PENDING even if dataState is PARTIAL', async () => {
    const denial = assertVerifiedGa4GbpIngestAuthorization(
      {
        ...verifiedGa4Connection,
        provider: 'GA4',
        verificationState: 'PENDING',
        dataState: 'PARTIAL',
      },
      {
        customerAccountId: 'acct_a',
        managedSiteId: 'site_a',
        authorizedHosts: ['example.test'],
      },
    )
    expect(denial.ok).toBe(false)
    if (denial.ok) return
    expect(denial.denial.errorClass).toBe('PENDING_VERIFICATION')
  })

  it('blocks GA4 ingest at runtime when verification is still PENDING', async () => {
    prismaMock.siteAnalyticsConnection.findFirst.mockResolvedValue({
      ...verifiedGa4Connection,
      verificationState: 'PENDING',
      dataState: 'PARTIAL',
    })

    const outcome = await runGa4ProviderIngest(
      {
        customerAccountId: 'acct_a',
        managedSiteId: 'site_a',
        provider: 'GA4',
        connectionDataState: 'PARTIAL',
        idempotencyKey: 'ga4:pending',
      },
      {
        transport: { async postJson() { return { status: 200, json: { rows: [] } } } },
        resolveAccessTokenRef: async () => 'token',
      },
    )

    expect(outcome.status).toBe('BLOCKED')
    expect(outcome.reason).toMatch(/verification is pending/i)
    expect(prismaMock.seoMetricObservation.upsert).not.toHaveBeenCalled()
  })

  it('runs verified GA4 ingest when connection and token binding match tenant scope', async () => {
    prismaMock.siteAnalyticsConnection.findFirst.mockImplementation(async (args: { where?: Record<string, unknown> }) => {
      const where = args.where ?? {}
      if (where.provider === 'GA4' || where.secretRef === verifiedGa4Connection.secretRef) {
        return verifiedGa4Connection
      }
      return null
    })
    prismaMock.googleProviderOAuthBundle.findFirst.mockResolvedValue({ id: 'bundle_a' })

    const outcome = await runGa4ProviderIngest(
      {
        customerAccountId: 'acct_a',
        managedSiteId: 'site_a',
        provider: 'GA4',
        connectionDataState: 'READY',
        idempotencyKey: 'ga4:verified',
        backfillDays: 1,
      },
      {
        transport: {
          async postJson() {
            return {
              status: 200,
              json: {
                rows: [{ dimensionValues: [{ value: '20260102' }], metricValues: [{ value: '5' }] }],
              },
            }
          },
        },
        resolveAccessTokenRef: async (input) => resolveGoogleAccessTokenForIngest(input),
      },
    )

    expect(outcome.status).toBe('COMPLETED')
    expect(prismaMock.seoMetricObservation.upsert).toHaveBeenCalled()
  })

  it('rejects cross-tenant credential resolution for ingest', async () => {
    prismaMock.siteAnalyticsConnection.findFirst.mockResolvedValue(null)
    const token = await resolveGoogleAccessTokenForIngest({
      customerAccountId: 'acct_a',
      managedSiteId: 'site_a',
      provider: 'GA4',
      propertyRef: 'properties/123456789',
      secretRef: 'google-oauth-bundle:bundle_other',
    })
    expect(token).toBeNull()
  })

  it('refuses discovery transport URLs outside official Google API origins', async () => {
    const transport = createFetchGoogleOAuthDiscoveryTransport()
    const res = await transport.getJson({
      url: 'https://evil.example.com/v1beta/accountSummaries',
      accessToken: 'token',
    })
    expect(res.status).toBe(400)
  })
})