/**
 * Honest scope ledger for consolidated integration PR #156.
 * Distinguishes shipped source from provider-blocked gaps.
 */

export const INTEGRATION_SCOPE = {
  batch1OperationalProviders: {
    summaryHttp: 'IMPLEMENTED_SOURCE',
    postizChannelDiscoverHttp: 'IMPLEMENTED_SOURCE',
    commsDeliveryReconcileHttp: 'IMPLEMENTED_SOURCE',
    futureInclusionManifest: 'IMPLEMENTED_SOURCE',
  },
  social: {
    postizSchedule: 'IMPLEMENTED_SOURCE',
    postizReconcile: 'IMPLEMENTED_SOURCE',
    postizOAuth: 'IMPLEMENTED_SOURCE',
    postizChannelDiscover: 'IMPLEMENTED_SOURCE',
  },
  seo: {
    googleOAuthVault: 'IMPLEMENTED_SOURCE',
    crawlExecute: 'IMPLEMENTED_SOURCE',
    gscIngestTransport: 'IMPLEMENTED_SOURCE',
    opportunityLifecycle: 'IMPLEMENTED_SOURCE',
    googlePlacesDiscovery: 'IMPLEMENTED_ADAPTER',
    rankVendorIngest: 'DEFERRED_POST_LAUNCH',
    ga4LiveIngest: 'IMPLEMENTED_FLAG_GATED',
    gbpLiveIngest: 'IMPLEMENTED_FLAG_GATED',
  },
  comms: {
    dispatchIntegrity: 'IMPLEMENTED_SOURCE',
    twilioLiveTransport: 'IMPLEMENTED_FLAG_GATED',
    resendLiveTransport: 'IMPLEMENTED_FLAG_GATED',
    deliveryStatusReconcileHttp: 'IMPLEMENTED_SOURCE',
    chatwootSyncHttp: 'MERGED_PRIOR_BATCHES',
  },
  analytics: {
    gscProviderIngest: 'IMPLEMENTED_FLAG_GATED',
    ga4ProviderIngest: 'IMPLEMENTED_FLAG_GATED',
    gbpProviderIngest: 'IMPLEMENTED_FLAG_GATED',
    rankVendorIngest: 'DEFERRED_POST_LAUNCH',
    firstPartyCapture: 'MERGED_PRIOR_BATCHES',
  },
} as const