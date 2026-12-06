import { lookup } from 'node:dns/promises'
import { SEO_CRAWL_MAX_BODY_BYTES } from '@/config/seo-backend'
import { classifyNonPublicDestination } from '@/lib/platform/seo/crawl-authorization'
import type { CrawlHttpResponse, CrawlHttpTransport } from '@/lib/platform/seo/bounded-crawler'

const CRAWL_REQUEST_TIMEOUT_MS = 10_000
const CRAWL_USER_AGENT = 'WebXXL-SEO-Crawler/1.0 (+https://webxxl.com)'

async function readBoundedBody(res: Response, maxBytes: number): Promise<string> {
  if (!res.body) return ''
  const reader = res.body.getReader()
  const chunks: Uint8Array[] = []
  let total = 0
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    if (value) {
      total += value.byteLength
      if (total > maxBytes) {
        await reader.cancel()
        break
      }
      chunks.push(value)
    }
  }
  return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString('utf8')
}

/**
 * Production transport for bounded crawls. Redirects are never followed here (the bounded crawler
 * validates every hop), and resolved addresses are re-checked to block DNS pointing at private ranges.
 * Only constructed by the execute route after SEO_CRAWLER_ENABLED is confirmed.
 */
export function createFetchCrawlTransport(): CrawlHttpTransport {
  return {
    async fetch(url: string): Promise<CrawlHttpResponse> {
      const parsed = new URL(url)
      const addresses = await lookup(parsed.hostname, { all: true })
      for (const entry of addresses) {
        const check = classifyNonPublicDestination(entry.address)
        if (!check.ok) {
          throw new Error('Crawl target resolves to a non-public address')
        }
      }

      const controller = new AbortController()
      const timer = setTimeout(() => controller.abort(), CRAWL_REQUEST_TIMEOUT_MS)
      try {
        const res = await fetch(url, {
          method: 'GET',
          redirect: 'manual',
          signal: controller.signal,
          headers: { 'User-Agent': CRAWL_USER_AGENT, Accept: 'text/html,application/xhtml+xml' },
        })
        const headers: Record<string, string> = {}
        res.headers.forEach((value, key) => {
          headers[key] = value
        })
        const contentType = headers['content-type'] ?? ''
        const isRedirect = res.status >= 300 && res.status < 400
        const body =
          isRedirect || (contentType && !/text\/html|application\/xhtml/i.test(contentType))
            ? ''
            : await readBoundedBody(res, SEO_CRAWL_MAX_BODY_BYTES)
        return { status: res.status, headers, body, finalUrl: url }
      } finally {
        clearTimeout(timer)
      }
    },
  }
}
