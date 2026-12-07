import { isSeoGoogleOauthPropertyDiscoveryLiveTransportEnabled } from '@/config/seo-backend'
import type { GoogleOAuthDiscoveryTransport } from '@/lib/platform/google/oauth-property-discovery'

const ANALYTICS_ADMIN_ORIGIN = 'https://analyticsadmin.googleapis.com/'
const GBP_BUSINESS_INFORMATION_ORIGIN = 'https://mybusinessbusinessinformation.googleapis.com/'
const DISCOVERY_REQUEST_TIMEOUT_MS = 15_000

const ALLOWED_ORIGINS = [ANALYTICS_ADMIN_ORIGIN, GBP_BUSINESS_INFORMATION_ORIGIN] as const

export function createFetchGoogleOAuthDiscoveryTransport(): GoogleOAuthDiscoveryTransport {
  return {
    async getJson({ url, accessToken }) {
      if (!ALLOWED_ORIGINS.some((origin) => url.startsWith(origin))) {
        return { status: 400, json: {} }
      }
      if (!accessToken.trim()) {
        return { status: 401, json: {} }
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), DISCOVERY_REQUEST_TIMEOUT_MS)
      try {
        const res = await fetch(url, {
          signal: controller.signal,
          headers: { Authorization: `Bearer ${accessToken}` },
        })
        let json: unknown = {}
        try {
          json = await res.json()
        } catch {
          json = {}
        }
        return { status: res.status, json }
      } catch {
        return { status: 503, json: {} }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

/** Production discovery transport when SEO_GOOGLE_OAUTH_PROPERTY_DISCOVERY_LIVE_TRANSPORT_ENABLED is on. */
export function resolveGoogleOAuthDiscoveryTransport(
  override?: GoogleOAuthDiscoveryTransport,
): GoogleOAuthDiscoveryTransport | undefined {
  if (override) return override
  if (!isSeoGoogleOauthPropertyDiscoveryLiveTransportEnabled()) return undefined
  return createFetchGoogleOAuthDiscoveryTransport()
}