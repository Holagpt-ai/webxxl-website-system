import { afterEach, describe, expect, it, vi } from 'vitest'

vi.mock('@/lib/db', () => ({
  prisma: {
    seoProviderSyncRun: { upsert: vi.fn().mockResolvedValue({ id: 'sync' }) },
    siteAnalyticsConnection: { findFirst: vi.fn().mockResolvedValue(null) },
    communicationDispatchAttempt: { findFirst: vi.fn().mockResolvedValue(null) },
  },
}))
import { buildAnalyticsProviderSyncJobIdempotencyKey } from '@/lib/platform/analytics/ids'
import { runAnalyticsProviderIngest } from '@/lib/platform/analytics/ingestion/provider-ingest'
import { parseGa4SessionRows } from '@/lib/platform/seo/ga4-http'
import { parseGbpDailyMetricSeries } from '@/lib/platform/seo/gbp-http'
import { prepareLicensedRankIngest } from '@/lib/platform/seo/licensed-rank-provider-contract'
import { resolveModelProviderConfig } from '@/lib/platform/customer-ai-workforce/model-provider-registry'
import { runProviderNeutralModelInference } from '@/lib/platform/customer-ai-workforce/model-inference'
import { getHostingProvider } from '@/lib/infrastructure/providers/stubs'
import { discoverPostizChannelsForAccount } from '@/lib/platform/social/postiz-tenant-channel-sync'
import {
  FUTURE_INCLUSION_ACTIVATION_MANIFEST,
  INTEGRATION_ACTIVATION_MANIFEST,
  PENDING_MIGRATIONS_INVENTORY,
} from '@/lib/platform/integration-execution/activation-manifest'

describe('Provider integration completion', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('parses GA4 and GBP provider responses without network', () => {
    const ga4 = parseGa4SessionRows({
      rows: [{ dimensionValues: [{ value: '20260101' }], metricValues: [{ value: '42' }] }],
    })
    expect(ga4).toEqual([{ date: '2026-01-01', sessions: 42 }])
    const gbp = parseGbpDailyMetricSeries({
      timeSeries: { datedValues: [{ date: { year: 2026, month: 1, day: 2 }, value: '7' }] },
    })
    expect(gbp).toEqual([{ date: '2026-01-02', value: 7 }])
  })

  it('blocks GA4 ingest when live transport flag is off', async () => {
    vi.stubEnv('ANALYTICS_INGESTION_ENABLED', '1')
    vi.stubEnv('ANALYTICS_PROVIDER_FETCH_ENABLED', '1')
    vi.stubEnv('WORKFLOW_EXTERNAL_EFFECTS_ENABLED', '1')
    vi.stubEnv('SEO_GA4_API_ENABLED', '1')
    vi.stubEnv('SEO_GOOGLE_OAUTH_ENABLED', '1')
    const outcome = await runAnalyticsProviderIngest({
      customerAccountId: 'acct',
      managedSiteId: 'site',
      provider: 'GA4',
      idempotencyKey: buildAnalyticsProviderSyncJobIdempotencyKey({
        managedSiteId: 'site',
        provider: 'GA4',
        periodDate: '2026-01-01',
      }),
      connectionDataState: 'READY',
    })
    expect(outcome.status).toBe('BLOCKED')
    expect(outcome.reason).toMatch(/GA4 live transport/i)
    expect(outcome.externalFetchAttempted).toBe(false)
  })

  it('blocks licensed rank ingest until owner selects provider', () => {
    vi.stubEnv('SEO_RANK_PROVIDER_ENABLED', '1')
    const rank = prepareLicensedRankIngest({
      customerAccountId: 'a',
      managedSiteId: 's',
      query: 'widgets',
      locale: 'en',
      idempotencyKey: 'rk1',
    })
    expect(rank.status).toBe('BLOCKED')
    expect(rank.reason).toMatch(/not selected/i)
  })

  it('keeps live model inference blocked without owner authorization', () => {
    vi.stubEnv('CUSTOMER_AI_EXECUTION_ENABLED', '1')
    vi.stubEnv('CUSTOMER_AI_MODEL_PROVIDER_KEY', 'openai_compatible')
    const cfg = resolveModelProviderConfig()
    expect(cfg.ok).toBe(true)
    if (cfg.ok) expect(cfg.liveAuthorized).toBe(false)
    const inference = runProviderNeutralModelInference({ taskKind: 'draft', locale: 'en' })
    expect(inference.ok).toBe(false)
  })

  it('uses neutral infrastructure contracts without live provisioning', async () => {
    const hosting = getHostingProvider('neutral')
    const provision = await hosting.requestProvisioning()
    expect(provision.ok).toBe(false)
    if (!provision.ok) expect(provision.error).toBe('not_configured')
  })

  it('blocks Postiz discovery when API flag is off', async () => {
    const rows = await discoverPostizChannelsForAccount({ customerAccountId: 'acct' })
    expect(rows.ok).toBe(false)
  })

  it('ships activation manifest and migration inventory', () => {
    expect(INTEGRATION_ACTIVATION_MANIFEST.length).toBeGreaterThanOrEqual(5)
    expect(INTEGRATION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Google Analytics'))).toBe(
      false,
    )
    expect(FUTURE_INCLUSION_ACTIVATION_MANIFEST).toHaveLength(7)
    expect(FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('keyword rank'))).toBe(true)
    expect(INTEGRATION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('keyword rank'))).toBe(false)
    expect(PENDING_MIGRATIONS_INVENTORY).toHaveLength(3)
    expect(PENDING_MIGRATIONS_INVENTORY).toContain('20261206200000_int_gap_ai_workforce_durable')
  })
})