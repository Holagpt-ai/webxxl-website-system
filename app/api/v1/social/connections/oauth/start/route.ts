import { NextResponse } from 'next/server'
import { socialRouteError } from '@/lib/platform/social/http'
import { startSocialOAuthConnect } from '@/lib/platform/social/oauth-connect-service'
import { requireSocialApiActor } from '@/lib/platform/social/route-auth'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

export async function POST(request: Request) {
  try {
    const actor = await requireSocialApiActor()
    const body = (await request.json()) as {
      platform?: string
      managedSiteId?: string
      returnPath?: string
    }
    if (!body.platform?.trim()) {
      return NextResponse.json({ code: 'INVALID_BODY', message: 'platform is required' }, { status: 400 })
    }
    const started = await startSocialOAuthConnect({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      managedSiteId: body.managedSiteId,
      platform: body.platform.trim(),
      returnPath: body.returnPath,
    })
    if (!started.ok) {
      return NextResponse.json(
        { code: started.code, message: started.message },
        { status: socialResultHttpStatus(started.code) },
      )
    }
    return NextResponse.json(started.value, { status: 200 })
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ code: 'INVALID_BODY', message: 'Invalid JSON body' }, { status: 400 })
    }
    return socialRouteError(error)
  }
}