import { assessGoogleSitePropertyMapping } from '@/lib/platform/google/site-property-mapping'
import type { GoogleAnalyticsProviderKey } from '@/lib/platform/google/types'

export type Ga4GbpConnectionAuthorizationSnapshot = {
  customerAccountId: string
  managedSiteId: string
  provider: GoogleAnalyticsProviderKey
  propertyRef: string
  verificationState: string
  dataState: string
}

export type IngestAuthorizationScope = {
  customerAccountId: string
  managedSiteId: string
  authorizedHosts: string[]
  siteCanonicalUrl?: string | null
}

export type IngestAuthorizationDenial = {
  errorClass: string
  reason: string
  dataState: string
}

/**
 * GA4/GBP ingest requires verified provider property access and site mapping — PARTIAL dataState alone is insufficient.
 */
export function assertVerifiedGa4GbpIngestAuthorization(
  connection: Ga4GbpConnectionAuthorizationSnapshot,
  scope: IngestAuthorizationScope,
):
  | { ok: true }
  | { ok: false; denial: IngestAuthorizationDenial } {
  if (connection.provider !== 'GA4' && connection.provider !== 'GBP') {
    return {
      ok: false,
      denial: {
        errorClass: 'NOT_SUPPORTED',
        reason: 'Provider not supported by GA4/GBP ingest gate',
        dataState: 'NOT_CONNECTED',
      },
    }
  }
  if (
    connection.customerAccountId !== scope.customerAccountId ||
    connection.managedSiteId !== scope.managedSiteId
  ) {
    return {
      ok: false,
      denial: {
        errorClass: 'FORBIDDEN',
        reason: 'Connection does not belong to the ingest tenant scope',
        dataState: 'NOT_CONNECTED',
      },
    }
  }

  const mapping = assessGoogleSitePropertyMapping({
    provider: connection.provider,
    propertyRef: connection.propertyRef,
    authorizedHosts: scope.authorizedHosts,
    siteCanonicalUrl: scope.siteCanonicalUrl,
  })
  if (!mapping.ok) {
    return {
      ok: false,
      denial: {
        errorClass: 'VALIDATION',
        reason: mapping.message,
        dataState: connection.dataState,
      },
    }
  }
  if (!mapping.value.siteMappingOk) {
    return {
      ok: false,
      denial: {
        errorClass: 'PROPERTY_MAPPING_DENIED',
        reason: mapping.value.limitations[0] ?? 'Property-to-site mapping not authorized',
        dataState: connection.dataState,
      },
    }
  }

  if (connection.verificationState !== 'VERIFIED') {
    return {
      ok: false,
      denial: {
        errorClass: 'PENDING_VERIFICATION',
        reason: `${connection.provider} property verification is pending; ingest is not authorized`,
        dataState: connection.dataState,
      },
    }
  }

  if (connection.dataState !== 'READY') {
    return {
      ok: false,
      denial: {
        errorClass: 'NOT_READY',
        reason: `${connection.provider} connection is not READY for provider ingest`,
        dataState: connection.dataState,
      },
    }
  }

  return { ok: true }
}