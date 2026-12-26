import { isSeoGa4ApiEnabled, isSeoGbpApiEnabled, isSeoGoogleOauthEnabled, isSeoGscApiEnabled } from '@/config/seo-backend'
import { prisma } from '@/lib/db'
import { validateGoogleOAuthSecretRef } from '@/lib/platform/google/credential-ref'
import {
  propertyKindForGoogleProvider,
  verifyGoogleOAuthPropertyDiscovery,
  type GoogleOAuthDiscoveryTransport,
} from '@/lib/platform/google/oauth-property-discovery'
import { createGoogleOAuthTokenBroker } from '@/lib/platform/google/oauth-token-vault'
import { validateGooglePropertyRef } from '@/lib/platform/google/property-ref'
import type { GoogleAnalyticsProviderKey } from '@/lib/platform/google/types'
import { resolveGoogleOAuthDiscoveryTransport } from '@/lib/platform/google/oauth-discovery-transport'
import { resolveGoogleAccessTokenFromBoundBundleRef } from '@/lib/platform/google/token-resolver'
import { assessGoogleSitePropertyMapping } from '@/lib/platform/google/site-property-mapping'
import { verifyAndConsumeSignedOAuthState } from '@/lib/platform/oauth/oauth-state-store'
import { createSignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { matchGscPropertyToSite, parseGscPropertyRef } from '@/lib/platform/seo/property-match'
import { requireManagedSiteInAccount } from '@/lib/platform/seo/site-scope'
import type { SeoResult } from '@/lib/platform/seo/types'

export const GOOGLE_SEO_OAUTH_PURPOSE = 'google_seo_connect'
export const GOOGLE_SEO_OAUTH_SOURCES = ['gsc', 'ga4', 'gbp'] as const
export type GoogleSeoOAuthSource = (typeof GOOGLE_SEO_OAUTH_SOURCES)[number]

const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'

const GOOGLE_OAUTH_SCOPES_BY_SOURCE: Record<GoogleSeoOAuthSource, string> = {
  gsc: 'https://www.googleapis.com/auth/webmasters.readonly',
  ga4: 'https://www.googleapis.com/auth/analytics.readonly',
  gbp: 'https://www.googleapis.com/auth/business.manage',
}

function googleOAuthScopeForSource(source: GoogleSeoOAuthSource): string {
  return GOOGLE_OAUTH_SCOPES_BY_SOURCE[source]
}

function googleAnalyticsProviderForOAuthSource(source: GoogleSeoOAuthSource): GoogleAnalyticsProviderKey {
  switch (source) {
    case 'gsc':
      return 'GSC'
    case 'ga4':
      return 'GA4'
    case 'gbp':
      return 'GBP'
  }
}

/**
 * Exchanges the authorization code and persists the resulting credentials in an external secret store.
 * Returns only an opaque handle (secretRef); raw tokens must never be stored in Webstar rows.
 */
export type GoogleOAuthTokenBroker = {
  exchangeAndStore(input: {
    code: string
    redirectUri: string
    customerAccountId: string
    managedSiteId: string
    propertyRef: string
  }): Promise<
    | { ok: true; secretRef: string }
    | { ok: false; code: 'NOT_CONFIGURED' | 'UNAVAILABLE' | 'DENIED'; message: string }
  >
}

/** Default broker fails closed until the owner provisions a secret-vault writer. */
export const unconfiguredGoogleOAuthTokenBroker: GoogleOAuthTokenBroker = {
  async exchangeAndStore() {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'Google OAuth token vault writer is not configured; credentials were not stored',
    }
  },
}

export function isGoogleSeoOAuthSource(value: string): value is GoogleSeoOAuthSource {
  return (GOOGLE_SEO_OAUTH_SOURCES as readonly string[]).includes(value)
}

function providerApiFlagEnabled(source: GoogleSeoOAuthSource): boolean {
  switch (source) {
    case 'gsc':
      return isSeoGscApiEnabled()
    case 'ga4':
      return isSeoGa4ApiEnabled()
    case 'gbp':
      return isSeoGbpApiEnabled()
  }
}

function authBaseUrl(): string {
  return (process.env.AUTH_URL || 'http://localhost:3000').replace(/\/$/, '')
}

export function googleSeoOAuthRedirectUri(managedSiteId: string): string {
  const override = process.env.GOOGLE_SEO_OAUTH_REDIRECT_URI?.trim()
  if (override) return override.replace('{siteId}', managedSiteId)
  return `${authBaseUrl()}/api/v1/seo/sites/${managedSiteId}/google/oauth/callback`
}

function oauthClientId(): string | null {
  return process.env.GOOGLE_OAUTH_CLIENT_ID?.trim() || null
}

async function resolveConnectPropertyRef(input: {
  source: GoogleSeoOAuthSource
  propertyRef?: string
  authorizedHosts: string[]
  siteCanonicalUrl?: string | null
}): Promise<SeoResult<{ normalizedRef: string }>> {
  const provider = googleAnalyticsProviderForOAuthSource(input.source)
  if (input.source === 'gsc') {
    const requestedRef = input.propertyRef?.trim() || `sc-domain:${input.authorizedHosts[0]}`
    const validated = validateGooglePropertyRef('GSC', requestedRef)
    if (!validated.ok) return validated
    const matched = matchGscPropertyToSite({
      propertyRef: validated.value.normalizedRef,
      authorizedHosts: input.authorizedHosts,
      siteCanonicalUrl: input.siteCanonicalUrl,
    })
    if (!matched.ok) return matched
    return { ok: true, value: { normalizedRef: validated.value.normalizedRef } }
  }

  const requestedRef = input.propertyRef?.trim()
  if (!requestedRef) {
    return { ok: false, code: 'VALIDATION', message: `propertyRef is required for ${provider} connect` }
  }
  const validated = validateGooglePropertyRef(provider, requestedRef)
  if (!validated.ok) return validated
  const mapping = assessGoogleSitePropertyMapping({
    provider,
    propertyRef: validated.value.normalizedRef,
    authorizedHosts: input.authorizedHosts,
    siteCanonicalUrl: input.siteCanonicalUrl,
  })
  if (!mapping.ok) return mapping
  if (!mapping.value.siteMappingOk) {
    return { ok: false, code: 'VALIDATION', message: mapping.value.limitations[0] ?? 'Site property mapping failed' }
  }
  return { ok: true, value: { normalizedRef: validated.value.normalizedRef } }
}

export async function startGoogleSeoOAuthConnect(input: {
  customerAccountId: string
  actorUserId: string
  managedSiteId: string
  source: string
  propertyRef?: string
}): Promise<SeoResult<{ state: string; authorizeUrl: string; propertyRef: string; source: GoogleSeoOAuthSource }>> {
  if (!isSeoGoogleOauthEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SEO_GOOGLE_OAUTH_ENABLED is false' }
  }
  if (!isGoogleSeoOAuthSource(input.source)) {
    return { ok: false, code: 'VALIDATION', message: 'Unsupported Google connect source' }
  }
  if (!providerApiFlagEnabled(input.source)) {
    return { ok: false, code: 'NOT_CONFIGURED', message: `Provider API flag disabled for ${input.source}` }
  }

  const site = await requireManagedSiteInAccount({
    siteId: input.managedSiteId,
    customerAccountId: input.customerAccountId,
  })
  if (!site.ok) return site

  const property = await resolveConnectPropertyRef({
    source: input.source,
    propertyRef: input.propertyRef,
    authorizedHosts: site.value.authorizedHosts,
    siteCanonicalUrl: site.value.domain,
  })
  if (!property.ok) return property

  const clientId = oauthClientId()
  if (!clientId) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'GOOGLE_OAUTH_CLIENT_ID is not configured' }
  }

  const signed = createSignedOAuthState({
    purpose: GOOGLE_SEO_OAUTH_PURPOSE,
    customerAccountId: input.customerAccountId,
    actorUserId: input.actorUserId,
    managedSiteId: input.managedSiteId,
    providerSource: input.source,
    propertyRef: property.value.normalizedRef,
  })
  if (!signed.ok) {
    return { ok: false, code: 'NOT_CONFIGURED', message: signed.message }
  }

  const authorize = new URL(GOOGLE_AUTHORIZE_URL)
  authorize.searchParams.set('client_id', clientId)
  authorize.searchParams.set('redirect_uri', googleSeoOAuthRedirectUri(input.managedSiteId))
  authorize.searchParams.set('response_type', 'code')
  authorize.searchParams.set('scope', googleOAuthScopeForSource(input.source))
  authorize.searchParams.set('access_type', 'offline')
  authorize.searchParams.set('prompt', 'consent')
  authorize.searchParams.set('state', signed.state)

  return {
    ok: true,
    value: {
      state: signed.state,
      authorizeUrl: authorize.toString(),
      propertyRef: property.value.normalizedRef,
      source: input.source,
    },
  }
}

export async function completeGoogleSeoOAuthCallback(input: {
  state: string
  code: string
  /** Site id taken from the callback route path; must equal the signed state binding. */
  managedSiteId: string
  /** Session actor; must equal the actor who started the flow. */
  sessionCustomerAccountId: string
  sessionUserId: string
  broker?: GoogleOAuthTokenBroker
  discoveryTransport?: GoogleOAuthDiscoveryTransport
}): Promise<SeoResult<{ connectionId: string; propertyRef: string; dataState: string }>> {
  if (!isSeoGoogleOauthEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SEO_GOOGLE_OAUTH_ENABLED is false' }
  }

  const verified = await verifyAndConsumeSignedOAuthState(input.state, GOOGLE_SEO_OAUTH_PURPOSE)
  if (!verified.ok) {
    return {
      ok: false,
      code: verified.code === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : 'FORBIDDEN',
      message: verified.message,
    }
  }
  const { customerAccountId, actorUserId, managedSiteId, propertyRef, providerSource } = verified.payload

  if (
    customerAccountId !== input.sessionCustomerAccountId ||
    actorUserId !== input.sessionUserId ||
    managedSiteId !== input.managedSiteId ||
    !propertyRef ||
    !providerSource ||
    !isGoogleSeoOAuthSource(providerSource)
  ) {
    return { ok: false, code: 'FORBIDDEN', message: 'OAuth state does not match the current session or site' }
  }

  if (!providerApiFlagEnabled(providerSource)) {
    return { ok: false, code: 'NOT_CONFIGURED', message: `Provider API flag disabled for ${providerSource}` }
  }

  const site = await requireManagedSiteInAccount({ siteId: managedSiteId, customerAccountId })
  if (!site.ok) return site

  const resolvedProperty = await resolveConnectPropertyRef({
    source: providerSource,
    propertyRef,
    authorizedHosts: site.value.authorizedHosts,
    siteCanonicalUrl: site.value.domain,
  })
  if (!resolvedProperty.ok) return resolvedProperty
  if (resolvedProperty.value.normalizedRef !== propertyRef.trim()) {
    return { ok: false, code: 'FORBIDDEN', message: 'OAuth property reference does not match validated site binding' }
  }

  const analyticsProvider = googleAnalyticsProviderForOAuthSource(providerSource)
  let propertyKind = propertyKindForGoogleProvider(analyticsProvider)
  if (providerSource === 'gsc') {
    const parsed = parseGscPropertyRef(propertyRef)
    if (!parsed.ok) return parsed
    propertyKind = parsed.value.kind
  }

  const broker = input.broker ?? createGoogleOAuthTokenBroker()
  const stored = await broker.exchangeAndStore({
    code: input.code,
    redirectUri: googleSeoOAuthRedirectUri(managedSiteId),
    customerAccountId,
    managedSiteId,
    propertyRef,
  })
  if (!stored.ok) {
    return {
      ok: false,
      code: stored.code === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : 'FORBIDDEN',
      message: stored.message,
    }
  }
  const secretCheck = validateGoogleOAuthSecretRef(stored.secretRef)
  if (!secretCheck.ok) return secretCheck
  if (!secretCheck.value.configured) {
    return { ok: false, code: 'VALIDATION', message: 'Token broker returned an empty secret reference' }
  }

  const discoveryTransport = resolveGoogleOAuthDiscoveryTransport(input.discoveryTransport)
  const accessToken = await resolveGoogleAccessTokenFromBoundBundleRef({
    customerAccountId,
    managedSiteId,
    propertyRef,
    secretRef: stored.secretRef,
  })
  const discovery = await verifyGoogleOAuthPropertyDiscovery({
    provider: analyticsProvider,
    propertyRef,
    accessToken,
    transport: discoveryTransport,
  })
  if (!discovery.ok) return discovery

  const verificationState = discovery.value.ownershipVerified ? 'VERIFIED' : 'PENDING'
  const dataState = discovery.value.ownershipVerified ? ('READY' as const) : ('PARTIAL' as const)

  const existing = await prisma.siteAnalyticsConnection.findFirst({
    where: { customerAccountId, managedSiteId, provider: analyticsProvider, propertyRef },
    select: { id: true },
  })

  const connection = existing
    ? await prisma.siteAnalyticsConnection.update({
        where: { id: existing.id },
        data: {
          secretRef: stored.secretRef,
          revokedAt: null,
          verificationState,
          dataState,
          readScopes: [googleOAuthScopeForSource(providerSource)],
        },
      })
    : await prisma.siteAnalyticsConnection.create({
        data: {
          customerAccountId,
          managedSiteId,
          provider: analyticsProvider,
          propertyRef,
          propertyKind,
          secretRef: stored.secretRef,
          verificationState,
          dataState,
          readScopes: [googleOAuthScopeForSource(providerSource)],
        },
      })

  return { ok: true, value: { connectionId: connection.id, propertyRef, dataState } }
}