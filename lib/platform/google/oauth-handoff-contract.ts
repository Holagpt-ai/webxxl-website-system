import { isGoogleProviderReadinessEnabled } from '@/config/google-integration'
import { isSeoGoogleOauthEnabled } from '@/config/seo-backend'
import { isGoogleSeoOAuthSource } from '@/lib/platform/google/oauth-connect-service'
import { assessGoogleSiteReadiness } from '@/lib/platform/google/readiness-assess'
import { loadGoogleConnectionsForAccount } from '@/lib/platform/google/prisma-load'
import type { GoogleAnalyticsProviderKey } from '@/lib/platform/google/types'

export type GoogleOAuthHandoffProviderRow = {
  provider: GoogleAnalyticsProviderKey
  readinessState: string
  /** True only for a supported provider with SEO_GOOGLE_OAUTH_ENABLED on and readiness not blocked. */
  oauthStartAvailable: boolean
  connectPath?: string
  blockedReason?: string
  readinessAssessPath: string
  assessOperationPath: string
}

export type GoogleOAuthHandoffContract = {
  managedSiteId: string
  customerAccountId: string
  assessedAt: string
  /** Mirrors SEO_GOOGLE_OAUTH_ENABLED; per-provider availability is on each row. */
  oauthConnectionEnabled: boolean
  oauthStartDeferredReason: string
  readinessModuleEnabled: boolean
  providers: GoogleOAuthHandoffProviderRow[]
  limitations: string[]
}

export async function buildGoogleOAuthHandoffContract(input: {
  customerAccountId: string
  managedSiteId: string
  authorizedHosts: string[]
  siteCanonicalUrl?: string | null
}): Promise<GoogleOAuthHandoffContract> {
  const connections = await loadGoogleConnectionsForAccount({
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId,
  })
  const readiness = assessGoogleSiteReadiness({
    customerAccountId: input.customerAccountId,
    managedSiteId: input.managedSiteId,
    authorizedHosts: input.authorizedHosts,
    siteCanonicalUrl: input.siteCanonicalUrl,
    connections,
  })

  const basePath = `/api/v1/seo/sites/${input.managedSiteId}/google`
  const oauthConnectionEnabled = isSeoGoogleOauthEnabled()
  const providers: GoogleOAuthHandoffProviderRow[] = readiness.providers.map((row) => {
    let blockedReason: string | undefined
    if (!row.platformFlags.oauthEnabled) {
      blockedReason = 'SEO_GOOGLE_OAUTH_ENABLED is false'
    } else if (row.readinessState === 'BLOCKED') {
      blockedReason = 'Provider readiness blocked'
    } else if (row.readinessState === 'NOT_SUPPORTED') {
      blockedReason = 'Provider ingest not supported in current release'
    } else if (!isGoogleSeoOAuthSource(row.provider.toLowerCase() as string)) {
      blockedReason = 'Provider OAuth connect is not supported in current release'
    }
    const oauthStartAvailable = blockedReason === undefined
    return {
      provider: row.provider as GoogleAnalyticsProviderKey,
      readinessState: row.readinessState,
      oauthStartAvailable,
      connectPath: oauthStartAvailable ? `/api/v1/seo/sites/${input.managedSiteId}/connect/${row.provider.toLowerCase()}` : undefined,
      blockedReason,
      readinessAssessPath: `${basePath}/readiness`,
      assessOperationPath: `${basePath}/readiness/assess`,
    }
  })

  const limitations = oauthConnectionEnabled
    ? [
        'Google Search Console, GA4, and GBP connect use provider-specific OAuth scopes; credentials are bound by opaque secret reference only.',
        'Live property/location discovery requires owner-authorized Google API egress; otherwise connections stay PARTIAL until verified.',
        'Use readiness GET and bounded assess POST for stored connection state.',
      ]
    : [
        'Customer OAuth start is not exposed; owner authorization is required before live Google connection.',
        'Use readiness GET and bounded assess POST for stored connection state only.',
      ]
  if (!isGoogleProviderReadinessEnabled()) {
    limitations.unshift('GOOGLE_PROVIDER_READINESS_ENABLED is false for this deployment.')
  }

  return {
    managedSiteId: input.managedSiteId,
    customerAccountId: input.customerAccountId,
    assessedAt: readiness.assessedAt,
    oauthConnectionEnabled,
    oauthStartDeferredReason: oauthConnectionEnabled
      ? 'Google OAuth connect is enabled for supported providers (Search Console).'
      : 'Google OAuth connect HTTP is owner-gated. Readiness contracts document provider state without starting OAuth.',
    readinessModuleEnabled: isGoogleProviderReadinessEnabled(),
    providers,
    limitations,
  }
}