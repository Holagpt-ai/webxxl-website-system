import { isAnalyticsGa4LiveTransportEnabled } from '@/config/analytics-backend'
import type { Ga4HttpTransport } from '@/lib/platform/seo/ga4-http'

const GA4_API_ORIGIN = 'https://analyticsdata.googleapis.com/'
const GA4_REQUEST_TIMEOUT_MS = 15_000

export function createFetchGa4Transport(): Ga4HttpTransport {
  return {
    async postJson({ url, body, accessTokenRef }) {
      if (!url.startsWith(GA4_API_ORIGIN)) {
        return { status: 400, json: {}, errorMessage: 'GA4 transport refuses non-Analytics Data API URLs' }
      }
      if (!accessTokenRef) {
        return { status: 401, json: {}, errorMessage: 'GA4 access token missing' }
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), GA4_REQUEST_TIMEOUT_MS)
      try {
        const res = await fetch(url, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            Authorization: `Bearer ${accessTokenRef}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(body),
        })
        let json: unknown = {}
        try {
          json = await res.json()
        } catch {
          json = {}
        }
        return {
          status: res.status,
          json: (res.ok ? json : {}) as never,
          errorMessage: res.ok ? undefined : `GA4 HTTP ${res.status}`,
        }
      } catch {
        return { status: 503, json: {}, errorMessage: 'GA4 request failed' }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

export function createGatedGa4Transport(): Ga4HttpTransport {
  if (!isAnalyticsGa4LiveTransportEnabled()) {
    return {
      async postJson() {
        return { status: 503, json: {}, errorMessage: 'GA4 live transport not activated for this deployment' }
      },
    }
  }
  return createFetchGa4Transport()
}