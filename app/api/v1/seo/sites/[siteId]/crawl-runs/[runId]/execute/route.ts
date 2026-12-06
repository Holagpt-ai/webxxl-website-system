import { NextResponse } from 'next/server'
import { isSeoCrawlerEnabled } from '@/config/seo-backend'
import { executePreparedSeoCrawlRun } from '@/lib/platform/seo/crawl-execute-service'
import { createFetchCrawlTransport } from '@/lib/platform/seo/crawl-fetch-transport'
import { seoRouteError, seoServiceResponse } from '@/lib/platform/seo/http'
import { requireSeoApiActor } from '@/lib/platform/seo/route-auth'

type Params = { params: Promise<{ siteId: string; runId: string }> }

export async function POST(_request: Request, { params }: Params) {
  try {
    const actor = await requireSeoApiActor('seo.scan.prepare')
    const { siteId, runId } = await params

    if (!isSeoCrawlerEnabled()) {
      return NextResponse.json(
        { code: 'CRAWL_BLOCKED', message: 'SEO_CRAWLER_ENABLED is false; crawl execution is disabled' },
        { status: 503 },
      )
    }

    const result = await executePreparedSeoCrawlRun({
      crawlRunId: runId,
      customerAccountId: actor.customerAccountId,
      managedSiteId: siteId,
      transport: createFetchCrawlTransport(),
    })
    return seoServiceResponse(result)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Missing SEO permission:')) {
      return NextResponse.json({ code: 'FORBIDDEN', message: error.message }, { status: 403 })
    }
    return seoRouteError(error)
  }
}
