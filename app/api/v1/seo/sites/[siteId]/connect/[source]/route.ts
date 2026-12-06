import { NextResponse } from 'next/server'
import { startGoogleSeoOAuthConnect } from '@/lib/platform/google/oauth-connect-service'
import { seoRouteError, seoServiceResponse } from '@/lib/platform/seo/http'
import { requireSeoApiActor } from '@/lib/platform/seo/route-auth'

type Params = { params: Promise<{ siteId: string; source: string }> }

export async function POST(request: Request, { params }: Params) {
  try {
    const actor = await requireSeoApiActor('seo.configure')
    const { siteId, source } = await params

    let propertyRef: string | undefined
    const raw = await request.text()
    if (raw.trim()) {
      let body: unknown
      try {
        body = JSON.parse(raw) as unknown
      } catch {
        return NextResponse.json({ code: 'VALIDATION', message: 'Request body must be valid JSON' }, { status: 400 })
      }
      if (body && typeof body === 'object' && !Array.isArray(body)) {
        const candidate = (body as { propertyRef?: unknown }).propertyRef
        if (candidate !== undefined && typeof candidate !== 'string') {
          return NextResponse.json({ code: 'VALIDATION', message: 'propertyRef must be a string' }, { status: 400 })
        }
        propertyRef = candidate
      }
    }

    const started = await startGoogleSeoOAuthConnect({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      managedSiteId: siteId,
      source,
      propertyRef,
    })
    return seoServiceResponse(started)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Missing SEO permission:')) {
      return NextResponse.json({ code: 'FORBIDDEN', message: error.message }, { status: 403 })
    }
    return seoRouteError(error)
  }
}
