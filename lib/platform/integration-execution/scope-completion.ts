/**
 * Honest scope ledger for consolidated integration PR #156.
 * Distinguishes shipped source from provider-blocked gaps.
 */

export const INTEGRATION_SCOPE = {
  social: {
    postizSchedule: 'IMPLEMENTED_SOURCE',
    postizReconcile: 'IMPLEMENTED_SOURCE',
    postizOAuth: 'IMPLEMENTED_SOURCE',
  },
  seo: {
    googleOAuthVault: 'IMPLEMENTED_SOURCE',
    crawlExecute: 'IMPLEMENTED_SOURCE',
    gscIngestTransport: 'IMPLEMENTED_SOURCE',
    opportunityLifecycle: 'IMPLEMENTED_SOURCE',
    googlePlacesDiscovery: 'IMPLEMENTED_ADAPTER',
    rankVendorIngest: 'BLOCKED_LICENSED_PROVIDER',
    ga4LiveIngest: 'BLOCKED_NOT_WIRED',
    gbpLiveIngest: 'BLOCKED_NOT_WIRED',
  },
  comms: {
    dispatchIntegrity: 'IMPLEMENTED_SOURCE',
    twilioLiveTransport: 'IMPLEMENTED_FLAG_GATED',
    resendLiveTransport: 'IMPLEMENTED_FLAG_GATED',
  },
  analytics: {
    gscProviderIngest: 'IMPLEMENTED_FLAG_GATED',
    ga4ProviderIngest: 'BLOCKED_NOT_WIRED',
    gbpProviderIngest: 'BLOCKED_NOT_WIRED',
    rankVendorIngest: 'BLOCKED_LICENSED_PROVIDER',
    firstPartyCapture: 'MERGED_PRIOR_BATCHES',
  },
} as const