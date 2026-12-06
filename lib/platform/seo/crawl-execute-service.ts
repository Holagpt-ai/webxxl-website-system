import { isSeoCrawlerEnabled } from '@/config/seo-backend'
import { prisma } from '@/lib/db'
import { runBoundedSiteCrawl, type CrawlHttpTransport } from '@/lib/platform/seo/bounded-crawler'
import { isSyntheticCrawlTestBypass } from '@/lib/platform/seo/crawl-test-gate'
import type { SeoResult } from '@/lib/platform/seo/types'

export async function executePreparedSeoCrawlRun(input: {
  crawlRunId: string
  customerAccountId: string
  managedSiteId: string
  transport: CrawlHttpTransport
  testBypassLiveNetworkGate?: boolean
}): Promise<SeoResult<{ crawlRunId: string; pagesCrawled: number; status: string }>> {
  const run = await prisma.seoCrawlRun.findFirst({
    where: {
      id: input.crawlRunId,
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId,
    },
  })
  if (!run) return { ok: false, code: 'NOT_FOUND', message: 'Crawl run not found' }
  if (run.status === 'COMPLETED') {
    return { ok: true, value: { crawlRunId: run.id, pagesCrawled: run.pagesCrawled, status: run.status } }
  }
  if (run.status === 'BLOCKED') {
    return { ok: false, code: 'CRAWL_BLOCKED', message: run.errorCode ?? 'Crawl run blocked' }
  }
  if (run.status === 'RUNNING') {
    return { ok: false, code: 'CONFLICT', message: 'Crawl run is already executing' }
  }

  const site = await prisma.managedSite.findFirst({
    where: { id: input.managedSiteId, customerAccountId: input.customerAccountId },
    select: { canonicalUrl: true },
  })
  if (!site?.canonicalUrl) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Managed site canonical URL required' }
  }

  let seedUrl: URL
  try {
    seedUrl = new URL(site.canonicalUrl)
  } catch {
    return { ok: false, code: 'VALIDATION', message: 'Invalid canonical URL' }
  }

  const testBypass = isSyntheticCrawlTestBypass(input.testBypassLiveNetworkGate)
  if (!isSeoCrawlerEnabled() && !testBypass) {
    return { ok: false, code: 'CRAWL_BLOCKED', message: 'SEO_CRAWLER_ENABLED is false' }
  }

  // Compare-and-set so concurrent execute calls cannot double-run the same prepared run.
  const claimed = await prisma.seoCrawlRun.updateMany({
    where: {
      id: run.id,
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId,
      status: { in: ['PREPARED', 'FAILED'] },
    },
    data: { status: 'RUNNING', startedAt: new Date(), errorCode: null },
  })
  if (claimed.count !== 1) {
    return { ok: false, code: 'CONFLICT', message: 'Crawl run is not in an executable state' }
  }

  let crawl: Awaited<ReturnType<typeof runBoundedSiteCrawl>>
  try {
    crawl = await runBoundedSiteCrawl({
      seedUrl: seedUrl.toString(),
      allowedHosts: [seedUrl.hostname],
      transport: input.transport,
      maxPages: run.maxPages,
      maxDepth: run.maxDepth,
      testBypassLiveNetworkGate: input.testBypassLiveNetworkGate,
    })
  } catch {
    await prisma.seoCrawlRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', finishedAt: new Date(), errorCode: 'TRANSPORT_ERROR' },
    })
    return { ok: false, code: 'CRAWL_BLOCKED', message: 'Crawl transport failed' }
  }

  if (!crawl.ok) {
    await prisma.seoCrawlRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', finishedAt: new Date(), errorCode: crawl.code },
    })
    return crawl
  }

  if (crawl.value.pages.length === 0 && crawl.value.blockedReason) {
    await prisma.seoCrawlRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', finishedAt: new Date(), errorCode: 'CRAWL_BLOCKED' },
    })
    return { ok: false, code: 'CRAWL_BLOCKED', message: crawl.value.blockedReason }
  }

  const crawled = crawl.value

  try {
  await prisma.$transaction(async (tx) => {
    for (const page of crawled.pages) {
      const findings: Array<{ ruleId: string; severity: string; detail: Record<string, unknown> }> = []
      if (!page.parsed.title) {
        findings.push({ ruleId: 'MISSING_TITLE', severity: 'MEDIUM', detail: {} })
      }
      if (!page.parsed.metaDescription) {
        findings.push({ ruleId: 'MISSING_META_DESCRIPTION', severity: 'LOW', detail: {} })
      }
      if (!page.parsed.h1) {
        findings.push({ ruleId: 'MISSING_H1', severity: 'MEDIUM', detail: {} })
      }
      if (findings.length === 0) {
        findings.push({ ruleId: 'CRAWL_PAGE_OBSERVED', severity: 'INFO', detail: {} })
      }
      for (const finding of findings) {
        await tx.seoPageFinding.create({
          data: {
            customerAccountId: input.customerAccountId,
            managedSiteId: input.managedSiteId,
            crawlRunId: run.id,
            ruleId: finding.ruleId,
            ruleVersion: '1',
            severity: finding.severity,
            url: page.url,
            detail: {
              ...finding.detail,
              httpStatus: page.httpStatus,
              parsed: page.parsed,
              redirectChain: page.redirectChain,
              xRobotsTag: page.xRobotsTag ?? null,
            },
          },
        })
      }
    }
    await tx.seoCrawlRun.update({
      where: { id: run.id },
      data: {
        status: 'COMPLETED',
        finishedAt: new Date(),
        pagesCrawled: crawled.pages.length,
        bytesDownloaded: crawled.bytesDownloaded,
      },
    })
  })
  } catch (error) {
    await prisma.seoCrawlRun.update({
      where: { id: run.id },
      data: { status: 'FAILED', finishedAt: new Date(), errorCode: 'PERSIST_FAILED' },
    })
    throw error
  }

  return {
    ok: true,
    value: { crawlRunId: run.id, pagesCrawled: crawled.pages.length, status: 'COMPLETED' },
  }
}