import { getManagedSiteForAccount } from '@/lib/managed-sites/queries'
import { prisma } from '@/lib/db'
import { assertVerifiedGa4GbpIngestAuthorization } from '@/lib/platform/google/ingest-authorization'
import { persistGa4SessionMetric } from '@/lib/platform/analytics/ingestion/persist-observations'
import type { ProviderIngestOutcome, ProviderIngestScope } from '@/lib/platform/analytics/ingestion/provider-ingest'
import { upsertAnalyticsSyncRun } from '@/lib/platform/analytics/ingestion/sync-run-persist'
import { ANALYTICS_INGESTION_MAX_BACKFILL_DAYS } from '@/config/analytics-backend'

function backfillDays(requested?: number): number {
  const raw = requested ?? 1
  return Math.max(1, Math.min(raw, ANALYTICS_INGESTION_MAX_BACKFILL_DAYS))
}
import { normalizeGa4ApiDate, queryGa4DailySessions, type Ga4HttpTransport } from '@/lib/platform/seo/ga4-http'
import { resolveAuthorizedCrawlHosts } from '@/lib/platform/seo/site-scope'

export type Ga4IngestDeps = {
  transport: Ga4HttpTransport
  resolveAccessTokenRef: (input: {
    customerAccountId: string
    managedSiteId: string
    provider: 'GA4'
    propertyRef: string
    secretRef: string | null
  }) => Promise<string | null>
}

export async function runGa4ProviderIngest(
  scope: ProviderIngestScope,
  deps: Ga4IngestDeps,
): Promise<ProviderIngestOutcome & { persistedMetrics?: number }> {
  const connection = await prisma.siteAnalyticsConnection.findFirst({
    where: {
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GA4',
      revokedAt: null,
    },
  })
  if (!connection) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GA4',
      idempotencyKey: scope.idempotencyKey,
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      errorClass: 'NO_CONNECTION',
      processedAt: new Date(),
    })
    return {
      provider: 'GA4',
      status: 'SKIPPED',
      dataState: 'NOT_CONNECTED',
      reason: 'No verified GA4 connection',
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
      provider: 'GA4',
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
      provider: 'GA4',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: connection.dataState,
      errorClass: authz.denial.errorClass,
      processedAt: new Date(),
    })
    return {
      provider: 'GA4',
      status: 'BLOCKED',
      dataState: connection.dataState,
      reason: authz.denial.reason,
      externalFetchAttempted: false,
    }
  }

  const tokenRef = await deps.resolveAccessTokenRef({
    customerAccountId: scope.customerAccountId,
    managedSiteId: scope.managedSiteId,
    provider: 'GA4',
    propertyRef: connection.propertyRef,
    secretRef: connection.secretRef,
  })
  if (!tokenRef) {
    await upsertAnalyticsSyncRun({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      provider: 'GA4',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: connection.dataState,
      errorClass: 'NOT_CONFIGURED',
      processedAt: new Date(),
    })
    return {
      provider: 'GA4',
      status: 'BLOCKED',
      dataState: connection.dataState,
      reason: 'GA4 OAuth token not configured',
      externalFetchAttempted: false,
    }
  }

  const end = new Date()
  const start = new Date(end)
  start.setUTCDate(start.getUTCDate() - backfillDays(scope.backfillDays))
  const startDate = start.toISOString().slice(0, 10)
  const endDate = end.toISOString().slice(0, 10)

  const queried = await queryGa4DailySessions({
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
      provider: 'GA4',
      idempotencyKey: scope.idempotencyKey,
      status: 'BLOCKED',
      dataState: 'FETCHING',
      errorClass: queried.code,
      processedAt: new Date(),
    })
    return {
      provider: 'GA4',
      status: 'BLOCKED',
      dataState: 'FETCHING',
      reason: queried.message,
      externalFetchAttempted,
    }
  }

  const observedAt = new Date()
  let persistedMetrics = 0
  for (const row of queried.rows) {
    if (row.sessions == null) continue
    const dateIso = normalizeGa4ApiDate(row.date)
    if (!dateIso) continue
    await persistGa4SessionMetric({
      customerAccountId: scope.customerAccountId,
      managedSiteId: scope.managedSiteId,
      dateIso,
      sessions: row.sessions,
      dataState: 'READY',
      propertyRef: connection.propertyRef,
      observedAt,
    })
    persistedMetrics += 1
  }

  const hasEvidence = persistedMetrics > 0
  await upsertAnalyticsSyncRun({
    customerAccountId: scope.customerAccountId,
    managedSiteId: scope.managedSiteId,
    provider: 'GA4',
    idempotencyKey: scope.idempotencyKey,
    status: hasEvidence ? 'COMPLETED' : 'PARTIAL',
    dataState: hasEvidence ? 'READY' : 'PARTIAL',
    errorClass: hasEvidence ? null : 'NO_ROWS',
    processedAt: new Date(),
  })

  return {
    provider: 'GA4',
    status: hasEvidence ? 'COMPLETED' : 'PARTIAL',
    dataState: hasEvidence ? 'READY' : 'PARTIAL',
    reason: hasEvidence
      ? `Persisted ${persistedMetrics} GA4 session daily metrics`
      : 'GA4 response contained no persistable session rows',
    externalFetchAttempted,
    persistedMetrics,
  }
}