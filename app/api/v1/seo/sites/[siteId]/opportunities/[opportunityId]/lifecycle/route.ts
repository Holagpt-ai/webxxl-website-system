import { NextResponse } from 'next/server'
import { seoRouteError, seoServiceResponse } from '@/lib/platform/seo/http'
import {
  applySeoOpportunityLifecycle,
  isSeoOpportunityLifecycleAction,
} from '@/lib/platform/seo/opportunity-lifecycle-service'
import { requireSeoApiActor } from '@/lib/platform/seo/route-auth'

type Params = { params: Promise<{ siteId: string; opportunityId: string }> }

export async function PATCH(request: Request, { params }: Params) {
  try {
    const actor = await requireSeoApiActor('seo.opportunity.manage')
    const { siteId, opportunityId } = await params

    let body: { action?: unknown; reason?: unknown }
    try {
      body = (await request.json()) as { action?: unknown; reason?: unknown }
    } catch {
      return NextResponse.json({ code: 'VALIDATION', message: 'Request body must be valid JSON' }, { status: 400 })
    }
    if (!isSeoOpportunityLifecycleAction(body.action)) {
      return NextResponse.json(
        { code: 'VALIDATION', message: 'action must be one of accept, dismiss, execute' },
        { status: 400 },
      )
    }
    if (body.reason !== undefined && typeof body.reason !== 'string') {
      return NextResponse.json({ code: 'VALIDATION', message: 'reason must be a string' }, { status: 400 })
    }

    const result = await applySeoOpportunityLifecycle({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      managedSiteId: siteId,
      opportunityId,
      action: body.action,
      reason: body.reason,
    })
    return seoServiceResponse(result)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Missing SEO permission:')) {
      return NextResponse.json({ code: 'FORBIDDEN', message: error.message }, { status: 403 })
    }
    return seoRouteError(error)
  }
}
