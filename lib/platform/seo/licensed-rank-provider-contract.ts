import { isSeoRankProviderEnabled } from '@/config/seo-backend'

export type LicensedRankProviderKey = 'unselected' | 'semrush' | 'ahrefs' | 'moz' | 'dataforseo'

export type LicensedRankIngestRequest = {
  customerAccountId: string
  managedSiteId: string
  query: string
  locale: string
  idempotencyKey: string
}

export type LicensedRankIngestOutcome =
  | { status: 'BLOCKED'; reason: string; errorClass: 'NOT_CONNECTED' | 'NOT_CONFIGURED' | 'LICENSE_REQUIRED' }
  | { status: 'SKIPPED'; reason: string }

/**
 * Provider-neutral rank-data contract (post-launch only per owner decision 2026-12-07).
 * No paid vendor (DataForSEO, Semrush, Ahrefs, Moz) is selected, subscribed, or activated pre-launch.
 */
export function prepareLicensedRankIngest(_input: LicensedRankIngestRequest): LicensedRankIngestOutcome {
  if (!isSeoRankProviderEnabled()) {
    return {
      status: 'BLOCKED',
      reason: 'SEO_RANK_PROVIDER_ENABLED is false',
      errorClass: 'NOT_CONFIGURED',
    }
  }
  const vendor = (process.env.SEO_RANK_PROVIDER_KEY ?? 'unselected').trim()
  if (vendor === 'unselected' || !vendor) {
    return {
      status: 'BLOCKED',
      reason: 'Licensed keyword-rank provider not selected by owner (SEO_RANK_PROVIDER_KEY)',
      errorClass: 'LICENSE_REQUIRED',
    }
  }
  return {
    status: 'BLOCKED',
    reason: `Rank ingest adapter for ${vendor} requires owner subscription and API credentials`,
    errorClass: 'NOT_CONNECTED',
  }
}