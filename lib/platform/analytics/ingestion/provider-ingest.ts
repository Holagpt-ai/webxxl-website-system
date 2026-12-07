import {
  isAnalyticsIngestionEnabled,
  isAnalyticsProviderFetchEnabled,
  isAnalyticsGa4LiveTransportEnabled,
  isAnalyticsGbpLiveTransportEnabled,
  isAnalyticsGscLiveTransportEnabled,
  ANALYTICS_INGESTION_MAX_BACKFILL_DAYS,
} from '@/config/analytics-backend'
import {
  isSeoGa4ApiEnabled,
  isSeoGbpApiEnabled,
  isSeoGscApiEnabled,
  isSeoRankProviderEnabled,
} from '@/config/seo-backend'
import { isWorkflowExternalEffectsEnabled } from '@/config/workflow-backend'
import { prepareAnalyticsProviderSync } from '@/lib/platform/analytics/ingestion/sync-intent'
import { upsertAnalyticsSyncRun } from '@/lib/platform/analytics/ingestion/sync-run-persist'
import { runGa4ProviderIngest, type Ga4IngestDeps } from '@/lib/platform/analytics/ingestion/ga4-ingest'
import { runGbpProviderIngest, type GbpIngestDeps } from '@/lib/platform/analytics/ingestion/gbp-ingest'
import { runGscProviderIngest, noopGscTransport, type GscIngestDeps } from '@/lib/platform/analytics/ingestion/gsc-ingest'
import { createGatedGa4Transport } from '@/lib/platform/seo/ga4-fetch-transport'
import { createGatedGbpTransport } from '@/lib/platform/seo/gbp-fetch-transport'
import { resolveGoogleAccessTokenForIngest, resolveGoogleAccessTokenFromSecretRef } from '@/lib/platform/google/token-resolver'
import { createGatedGscTransport } from '@/lib/platform/seo/gsc-fetch-transport'
import type { SeoAnalyticsProvider } from '@prisma/client'

export type ProviderIngestScope = {
  customerAccountId: string
  managedSiteId: string
  provider: SeoAnalyticsProvider
  idempotencyKey: string
  connectionDataState: string
  backfillDays?: number
}

export type ProviderIngestOutcome = {
  provider: SeoAnalyticsProvider
  status: 'SKIPPED' | 'BLOCKED' | 'COMPLETED' | 'PARTIAL'
  dataState: string
  reason: string
  externalFetchAttempted: boolean
}

export type ProviderIngestRuntimeDeps = {
  gsc?: Partial<GscIngestDeps> & { allowNetwork?: boolean }
  ga4?: Partial<Ga4IngestDeps> & { allowNetwork?: boolean }
  gbp?: Partial<GbpIngestDeps> & { allowNetwork?: boolean }
}

function providerApiEnabled(provider: SeoAnalyticsProvider): boolean {
  switch (provider) {
    case 'GSC':
      return isSeoGscApiEnabled()
    case 'GA4':
      return isSeoGa4ApiEnabled()
    case 'GBP':
      return isSeoGbpApiEnabled()
    case 'RANK_VENDOR':
      return isSeoRankProviderEnabled()
    case 'WEBXXL_EVENTS':
      return true
    default:
      return false
  }
}

export function boundedBackfillDays(requested?: number): number {
  const raw = requested ?? 1
  return Math.max(1, Math.min(raw, ANALYTICS_INGESTION_MAX_BACKFILL_DAYS))
}

function externalFetchGateOpen(): boolean {
  return isAnalyticsProviderFetchEnabled() && isWorkflowExternalEffectsEnabled()
}

async function recordBlocked(scope: ProviderIngestScope, input: {
  reason: string
  dataState: string
  errorClass: string
}): Promise<ProviderIngestOutcome> {
  await upsertAnalyticsSyncRun({
    customerAccountId: scope.customerAccountId,
    managedSiteId: scope.managedSiteId,
    provider: scope.provider,
    idempotencyKey: scope.idempotencyKey,
    status: 'BLOCKED',
    dataState: input.dataState as never,
    errorClass: input.errorClass,
    processedAt: new Date(),
  })
  return {
    provider: scope.provider,
    status: 'BLOCKED',
    dataState: input.dataState,
    reason: input.reason,
    externalFetchAttempted: false,
  }
}

export async function runAnalyticsProviderIngest(
  scope: ProviderIngestScope,
  deps: ProviderIngestRuntimeDeps = {},
): Promise<ProviderIngestOutcome> {
  if (!isAnalyticsIngestionEnabled()) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: scope.provider,
      idempotencyKey: scope.idempotencyKey,
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      errorClass: 'INGESTION_DISABLED',
      processedAt: new Date(),
    })
    return {
      provider: scope.provider,
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      reason: 'Analytics ingestion disabled',
      externalFetchAttempted: false,
    }
  }

  const apiEnabled = providerApiEnabled(scope.provider)
  const intent = prepareAnalyticsProviderSync({
    provider: scope.provider,
    connectionDataState: scope.connectionDataState,
    idempotencyKey: scope.idempotencyKey,
    providerApiEnabled: apiEnabled,
  })

  if (intent.status === 'SKIPPED') {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: scope.provider,
      idempotencyKey: scope.idempotencyKey,
      status: 'SKIPPED',
      dataState: intent.dataState,
      errorClass: 'NOT_CONNECTED',
      processedAt: new Date(),
    })
    return {
      provider: scope.provider,
      status: 'SKIPPED',
      dataState: intent.dataState,
      reason: intent.reason ?? 'Skipped',
      externalFetchAttempted: false,
    }
  }

  if (scope.provider === 'RANK_VENDOR') {
    const { prepareLicensedRankIngest } = await import('@/lib/platform/seo/licensed-rank-provider-contract')
    const rank = prepareLicensedRankIngest({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      query: '*',
      locale: 'en',
      idempotencyKey: scope.idempotencyKey,
    })
    return recordBlocked(scope, {
      reason: rank.reason,
      dataState: 'NOT_CONNECTED',
      errorClass: rank.status === 'BLOCKED' ? rank.errorClass : 'NOT_CONNECTED',
    })
  }

  if (scope.provider === 'WEBXXL_EVENTS') {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: scope.provider,
      idempotencyKey: scope.idempotencyKey,
      status: 'SKIPPED',
      dataState: 'READY',
      errorClass: 'FIRST_PARTY_ONLY',
      processedAt: new Date(),
    })
    return {
      provider: scope.provider,
      status: 'SKIPPED',
      dataState: 'READY',
      reason: 'First-party events use capture API and aggregation jobs, not provider fetch',
      externalFetchAttempted: false,
    }
  }

  if (!externalFetchGateOpen()) {
    return recordBlocked(scope, {
      reason: 'External provider fetch disabled by flags',
      dataState: 'FETCHING',
      errorClass: 'EXTERNAL_EFFECTS_DISABLED',
    })
  }

  if (scope.provider === 'GSC') {
    const allowNetwork = deps.gsc?.allowNetwork ?? isAnalyticsGscLiveTransportEnabled()
    if (!allowNetwork) {
      return recordBlocked(scope, {
        reason: 'GSC live transport not activated for this deployment',
        dataState: 'FETCHING',
        errorClass: 'NOT_CONFIGURED',
      })
    }
    const gscDeps: GscIngestDeps = {
      // Injected transport wins (tests). Otherwise use the live transport only when the flag is on.
      transport:
        deps.gsc?.transport ??
        (isAnalyticsGscLiveTransportEnabled() ? createGatedGscTransport() : noopGscTransport),
      resolveAccessTokenRef:
        deps.gsc?.resolveAccessTokenRef ??
        (async ({ secretRef }) => resolveGoogleAccessTokenFromSecretRef(secretRef)),
    }
    return runGscProviderIngest(scope, gscDeps)
  }

  if (scope.provider === 'GA4') {
    const allowNetwork = deps.ga4?.allowNetwork ?? isAnalyticsGa4LiveTransportEnabled()
    if (!allowNetwork) {
      return recordBlocked(scope, {
        reason: 'GA4 live transport not activated for this deployment',
        dataState: 'FETCHING',
        errorClass: 'NOT_CONFIGURED',
      })
    }
    const ga4Deps: Ga4IngestDeps = {
      transport: deps.ga4?.transport ?? createGatedGa4Transport(),
      resolveAccessTokenRef:
        deps.ga4?.resolveAccessTokenRef ??
        (async (input) =>
          resolveGoogleAccessTokenForIngest({
            customerAccountId: input.customerAccountId,
            managedSiteId: input.managedSiteId,
            provider: 'GA4',
            propertyRef: input.propertyRef,
            secretRef: input.secretRef,
          })),
    }
    return runGa4ProviderIngest(scope, ga4Deps)
  }

  if (scope.provider === 'GBP') {
    const allowNetwork = deps.gbp?.allowNetwork ?? isAnalyticsGbpLiveTransportEnabled()
    if (!allowNetwork) {
      return recordBlocked(scope, {
        reason: 'GBP live transport not activated for this deployment',
        dataState: 'FETCHING',
        errorClass: 'NOT_CONFIGURED',
      })
    }
    const gbpDeps: GbpIngestDeps = {
      transport: deps.gbp?.transport ?? createGatedGbpTransport(),
      resolveAccessTokenRef:
        deps.gbp?.resolveAccessTokenRef ??
        (async (input) =>
          resolveGoogleAccessTokenForIngest({
            customerAccountId: input.customerAccountId,
            managedSiteId: input.managedSiteId,
            provider: 'GBP',
            propertyRef: input.propertyRef,
            secretRef: input.secretRef,
          })),
    }
    return runGbpProviderIngest(scope, gbpDeps)
  }

  return recordBlocked(scope, {
    reason: 'Unsupported analytics provider',
    dataState: 'NOT_CONNECTED',
    errorClass: 'NOT_SUPPORTED',
  })
}
