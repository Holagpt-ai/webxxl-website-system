import { lookup } from 'node:dns/promises'
import type { ClientRequest } from 'node:http'
import https from 'node:https'
import { SEO_CRAWL_MAX_BODY_BYTES } from '@/config/seo-backend'
import { classifyNonPublicDestination } from '@/lib/platform/seo/crawl-authorization'
import type { CrawlHttpResponse, CrawlHttpTransport } from '@/lib/platform/seo/bounded-crawler'

const CRAWL_REQUEST_TIMEOUT_MS = 10_000
const CRAWL_USER_AGENT = 'Webstar-SEO-Crawler/1.0 (+https://webstar.website)'

async function resolvePublicAddress(hostname: string): Promise<string> {
  const addresses = await lookup(hostname, { all: true })
  for (const entry of addresses) {
    const check = classifyNonPublicDestination(entry.address)
    if (check.ok) {
      return entry.address
    }
  }
  throw new Error('Crawl target resolves only to non-public addresses')
}

async function readBoundedBody(res: import('node:http').IncomingMessage, maxBytes: number): Promise<string> {
  const chunks: Buffer[] = []
  let total = 0
  for await (const chunk of res) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk)
    total += buf.byteLength
    if (total > maxBytes) break
    chunks.push(buf)
  }
  return Buffer.concat(chunks).toString('utf8')
}

function pinnedHttpsGet(url: string, pinnedIp: string): Promise<CrawlHttpResponse> {
  return new Promise((resolve, reject) => {
    const parsed = new URL(url)
    if (parsed.protocol !== 'https:') {
      reject(new Error('Only HTTPS crawl targets are permitted'))
      return
    }
    let req!: ClientRequest
    const timer = setTimeout(() => {
      req.destroy(new Error('Crawl request timed out'))
    }, CRAWL_REQUEST_TIMEOUT_MS)
    req = https.request(
      {
        host: pinnedIp,
        servername: parsed.hostname,
        path: `${parsed.pathname}${parsed.search}`,
        method: 'GET',
        headers: {
          Host: parsed.hostname,
          'User-Agent': CRAWL_USER_AGENT,
          Accept: 'text/html,application/xhtml+xml',
        },
        rejectUnauthorized: true,
      },
      async (res) => {
        clearTimeout(timer)
        try {
          const headers: Record<string, string> = {}
          for (const [key, value] of Object.entries(res.headers)) {
            if (typeof value === 'string') headers[key] = value
          }
          const contentType = headers['content-type'] ?? ''
          const isRedirect = res.statusCode !== undefined && res.statusCode >= 300 && res.statusCode < 400
          const body =
            isRedirect || (contentType && !/text\/html|application\/xhtml/i.test(contentType))
              ? ''
              : await readBoundedBody(res, SEO_CRAWL_MAX_BODY_BYTES)
          resolve({
            status: res.statusCode ?? 0,
            headers,
            body,
            finalUrl: url,
          })
        } catch (error) {
          reject(error)
        }
      },
    )
    req.on('error', (error: Error) => {
      clearTimeout(timer)
      reject(error)
    })
    req.end()
  })
}

/**
 * Production transport for bounded crawls. Resolves DNS immediately before connect and pins the
 * connection to the validated public address (mitigates DNS rebinding / TOCTOU).
 */
export function createFetchCrawlTransport(): CrawlHttpTransport {
  return {
    async fetch(url: string): Promise<CrawlHttpResponse> {
      const parsed = new URL(url)
      const pinnedIp = await resolvePublicAddress(parsed.hostname)
      return pinnedHttpsGet(url, pinnedIp)
    },
  }
}