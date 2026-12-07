import { ANALYTICS_INGESTION_MAX_BACKFILL_DAYS } from '@/config/analytics-backend'
import { getManagedSiteForAccount } from '@/lib/managed-sites/queries'
import { prisma } from '@/lib/db'
import { assertVerifiedGa4GbpIngestAuthorization } from '@/lib/platform/google/ingest-authorization'
import { persistGbpDailyMetric } from '@/lib/platform/analytics/ingestion/persist-observations'
import type { ProviderIngestOutcome, ProviderIngestScope } from '@/lib/platform/analytics/ingestion/provider-ingest'
import { upsertAnalyticsSyncRun } from '@/lib/platform/analytics/ingestion/sync-run-persist'
import { GBP_PERFORMANCE_DAILY_METRIC, queryGbpDailyMetrics, type GbpHttpTransport } from '@/lib/platform/seo/gbp-http'
import { resolveAuthorizedCrawlHosts } from '@/lib/platform/seo/site-scope'

function backfillDays(requested?: number): number {
  const raw = requested ?? 1
  return Math.max(1, Math.min(raw, ANALYTICS_INGESTION_MAX_BACKFILL_DAYS))
}

export type GbpIngestDeps = {
  transport: GbpHttpTransport
  resolveAccessTokenRef: (input: {
    customerAccountId: string
    managedSiteId: string
    provider: 'GBP'
    propertyRef: string
    secretRef: string | null
  }) => Promise<string | null>
}

export async function runGbpProviderIngest(
  scope: ProviderIngestScope,
  deps: GbpIngestDeps,
): Promise<ProviderIngestOutcome & { persistedMetrics?: number }> {
  const connection = await prisma.siteAnalyticsConnection.findFirst({
    where: {
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GBP',
      revokedAt: null,
    },
  })
  if (!connection) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GBP',
      idempotencyKey: scope.idempotencyKey,
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      errorClass: 'NO_CONNECTION',
      processedAt: new Date(),
    })
    return {
      provider: 'GBP',
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      reason: 'No verified GBP connection',
      externalFetchAttempted: false,
    }
  }

  const managedSite = await getManagedSiteForAccount(scope.managedSiteId, scope.customerAccountId)
  const authorizedHosts = managedSite
    ? resolveAuthorizedCrawlHosts({ domain: managedSite.domain })
    : []
  const authz = assertVerifiedGa4GbpIngestAuthorization(
    {
      customerAccountId: connection.customerAccountId,
      managedSiteId: connection.managedSiteId,
      provider: 'GBP',
      propertyRef: connection.propertyRef,
      verificationState: connection.verificationState,
      dataState: connection.dataState,
    },
    {
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      authorizedHosts,
      siteCanonicalUrl: managedSite?.domain,
    },
  )
  if (!authz.ok) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GBP',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: connection.dataState,
      errorClass: authz.denial.errorClass,
      processedAt: new Date(),
    })
    return {
      provider: 'GBP',
      status: 'BLOCKED',
      dataState: connection.dataState,
      reason: authz.denial.reason,
      externalFetchAttempted: false,
    }
  }

  const tokenRef = await deps.resolveAccessTokenRef({
    customerAccountId: scope.customerAccountId,
    managedSiteId: scope.managedSiteId,
    provider: 'GBP',
    propertyRef: connection.propertyRef,
    secretRef: connection.secretRef,
  })
  if (!tokenRef) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GBP',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: connection.dataState,
      errorClass: 'NOT_CONFIGURED',
      processedAt: new Date(),
    })
    return {
      provider: 'GBP',
      status: 'BLOCKED',
      dataState: connection.dataState,
      reason: 'GBP OAuth token not configured',
      externalFetchAttempted: false,
    }
  }

  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - backfillDays(scope.backfillDays))
  const startDate = start.toISOString().slice(0, 10)
  const endDate = end.toISOString().slice(0, 10)

  const queried = await queryGbpDailyMetrics({
    transport: deps.transport,
    propertyRef: connection.propertyRef,
    startDate,
    endDate,
    accessTokenRef: tokenRef,
  })
  const externalFetchAttempted = true
  if (!queried.ok) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GBP',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: 'FETCHING',
      errorClass: queried.code,
      processedAt: new Date(),
    })
    return {
      provider: 'GBP',
      status: 'BLOCKED',
      dataState: 'FETCHING',
      reason: queried.message,
      externalFetchAttempted,
    }
  }

  const observedAt = new Date()
  let persistedMetrics = 0
  for (const row of queried.rows) {
    if (row.value == null) continue
    await persistGbpDailyMetric({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      dateIso: row.date,
      value: row.value,
      dataState: 'READY',
      propertyRef: connection.propertyRef,
      dailyMetric: GBP_PERFORMANCE_DAILY_METRIC,
      observedAt,
    })
    persistedMetrics += 1
  }

  const hasEvidence = persistedMetrics > 0
  await upsertAnalyticsSyncRun({
    customerAccountId: scope.customerAccountId,
    managedSiteId: scope.managedSiteId,
    provider: 'GBP',
    idempotencyKey: scope.idempotencyKey,
    status: hasEvidence ? 'COMPLETED' : 'PARTIAL',
    dataState: hasEvidence ? 'READY' : 'PARTIAL',
    errorClass: hasEvidence ? null : 'NO_ROWS',
    processedAt: new Date(),
  })

  return {
    provider: 'GBP',
    status: hasEvidence ? 'COMPLETED' : 'PARTIAL',
    dataState: hasEvidence ? 'READY' : 'PARTIAL',
    reason: hasEvidence
      ? `Persisted ${persistedMetrics} GBP daily metric rows`
      : 'GBP response contained no persistable metric rows',
    externalFetchAttempted,
    persistedMetrics,
  }
}