import { isAnalyticsGbpLiveTransportEnabled } from '@/config/analytics-backend'
import type { GbpHttpTransport } from '@/lib/platform/seo/gbp-http'

const GBP_API_ORIGIN = 'https://businessprofileperformance.googleapis.com/'
const GBP_REQUEST_TIMEOUT_MS = 15_000

export function createFetchGbpTransport(): GbpHttpTransport {
  return {
    async getJson({ url, accessTokenRef }) {
      if (!url.startsWith(GBP_API_ORIGIN)) {
        return { status: 400, json: {}, errorMessage: 'GBP transport refuses non-Business Profile Performance API URLs' }
      }
      if (!accessTokenRef) {
        return { status: 401, json: {}, errorMessage: 'GBP access token missing' }
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), GBP_REQUEST_TIMEOUT_MS)
      try {
        const res = await fetch(url, {
          method: 'GET',
          signal: controller.signal,
          headers: { Authorization: `Bearer ${accessTokenRef}` },
        })
        let json: unknown = {}
        try {
          json = await res.json()
        } catch {
          json = {}
        }
        return {
          status: res.status,
          json: res.ok ? json : {},
          errorMessage: res.ok ? undefined : `GBP HTTP ${res.status}`,
        }
      } catch {
        return { status: 503, json: {}, errorMessage: 'GBP request failed' }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

export function createGatedGbpTransport(): GbpHttpTransport {
  if (!isAnalyticsGbpLiveTransportEnabled()) {
    return {
      async getJson() {
        return { status: 503, json: {}, errorMessage: 'GBP live transport not activated for this deployment' }
      },
    }
  }
  return createFetchGbpTransport()
}