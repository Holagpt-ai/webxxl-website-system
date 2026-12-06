import { isAnalyticsGscLiveTransportEnabled } from '@/config/analytics-backend'
import type { GscHttpTransport } from '@/lib/platform/seo/gsc-http'

const GSC_API_ORIGIN = 'https://searchconsole.googleapis.com/'
const GSC_REQUEST_TIMEOUT_MS = 15_000

/**
 * Live Google Search Console transport. `accessTokenRef` carries the already-resolved bearer token
 * (resolved from an opaque secretRef by the caller); it is never logged or returned.
 * Only the Search Console API origin is reachable.
 */
export function createFetchGscTransport(): GscHttpTransport {
  return {
    async postJson({ url, body, accessTokenRef }) {
      if (!url.startsWith(GSC_API_ORIGIN)) {
        return { status: 400, json: {}, errorMessage: 'GSC transport refuses non-Search-Console URLs' }
      }
      if (!accessTokenRef) {
        return { status: 401, json: {}, errorMessage: 'GSC access token missing' }
      }
      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), GSC_REQUEST_TIMEOUT_MS)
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
          errorMessage: res.ok ? undefined : `GSC HTTP ${res.status}`,
        }
      } catch {
        return { status: 503, json: {}, errorMessage: 'GSC request failed' }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}

/** Returns the live transport only when ANALYTICS_GSC_LIVE_TRANSPORT_ENABLED is on; otherwise a no-network refusal. */
export function createGatedGscTransport(): GscHttpTransport {
  if (!isAnalyticsGscLiveTransportEnabled()) {
    return {
      async postJson() {
        return { status: 503, json: {}, errorMessage: 'GSC live transport not activated for this deployment' }
      },
    }
  }
  return createFetchGscTransport()
}
