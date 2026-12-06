import { isSeoGoogleOauthEnabled } from '@/config/seo-backend'
import { prisma } from '@/lib/db'
import { validateGoogleOAuthSecretRef } from '@/lib/platform/google/credential-ref'
import { validateGooglePropertyRef } from '@/lib/platform/google/property-ref'
import { verifyAndConsumeSignedOAuthState } from '@/lib/platform/oauth/oauth-state-store'
import { createSignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { createGoogleOAuthTokenBroker } from '@/lib/platform/google/oauth-token-vault'
import { matchGscPropertyToSite, parseGscPropertyRef } from '@/lib/platform/seo/property-match'
import { requireManagedSiteInAccount } from '@/lib/platform/seo/site-scope'
import type { SeoResult } from '@/lib/platform/seo/types'

export const GOOGLE_SEO_OAUTH_PURPOSE = 'google_seo_connect'
export const GOOGLE_SEO_OAUTH_SOURCES = ['gsc'] as const
export type GoogleSeoOAuthSource = (typeof GOOGLE_SEO_OAUTH_SOURCES)[number]

const GSC_READONLY_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly'
const GOOGLE_AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'

/**
 * Exchanges the authorization code and persists the resulting credentials in an external secret store.
 * Returns only an opaque handle (secretRef); raw tokens must never be stored in WebXXL rows.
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

  const site = await requireManagedSiteInAccount({
    siteId: input.managedSiteId,
    customerAccountId: input.customerAccountId,
  })
  if (!site.ok) return site

  const requestedRef = input.propertyRef?.trim() || `sc-domain:${site.value.authorizedHosts[0]}`
  const validated = validateGooglePropertyRef('GSC', requestedRef)
  if (!validated.ok) return validated
  const matched = matchGscPropertyToSite({
    propertyRef: validated.value.normalizedRef,
    authorizedHosts: site.value.authorizedHosts,
  })
  if (!matched.ok) return matched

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
    propertyRef: validated.value.normalizedRef,
  })
  if (!signed.ok) {
    return { ok: false, code: 'NOT_CONFIGURED', message: signed.message }
  }

  const authorize = new URL(GOOGLE_AUTHORIZE_URL)
  authorize.searchParams.set('client_id', clientId)
  authorize.searchParams.set('redirect_uri', googleSeoOAuthRedirectUri(input.managedSiteId))
  authorize.searchParams.set('response_type', 'code')
  authorize.searchParams.set('scope', GSC_READONLY_SCOPE)
  authorize.searchParams.set('access_type', 'offline')
  authorize.searchParams.set('prompt', 'consent')
  authorize.searchParams.set('state', signed.state)

  return {
    ok: true,
    value: {
      state: signed.state,
      authorizeUrl: authorize.toString(),
      propertyRef: validated.value.normalizedRef,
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
    providerSource !== 'gsc'
  ) {
    return { ok: false, code: 'FORBIDDEN', message: 'OAuth state does not match the current session or site' }
  }

  const site = await requireManagedSiteInAccount({ siteId: managedSiteId, customerAccountId })
  if (!site.ok) return site

  const matched = matchGscPropertyToSite({ propertyRef, authorizedHosts: site.value.authorizedHosts })
  if (!matched.ok) return matched
  const parsed = parseGscPropertyRef(propertyRef)
  if (!parsed.ok) return parsed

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

  const existing = await prisma.siteAnalyticsConnection.findFirst({
    where: { customerAccountId, managedSiteId, provider: 'GSC', propertyRef },
    select: { id: true },
  })

  // Credentials bound, but no property ownership proof and no data fetched yet.
  const dataState = 'PARTIAL' as const
  const connection = existing
    ? await prisma.siteAnalyticsConnection.update({
        where: { id: existing.id },
        data: {
          secretRef: stored.secretRef,
          revokedAt: null,
          verificationState: 'PENDING',
          dataState,
        },
      })
    : await prisma.siteAnalyticsConnection.create({
        data: {
          customerAccountId,
          managedSiteId,
          provider: 'GSC',
          propertyRef,
          propertyKind: parsed.value.kind,
          secretRef: stored.secretRef,
          verificationState: 'PENDING',
          dataState,
        },
      })

  return { ok: true, value: { connectionId: connection.id, propertyRef, dataState } }
}
