import { NextResponse } from 'next/server'
import { completeGoogleSeoOAuthCallback } from '@/lib/platform/google/oauth-connect-service'
import { seoResultHttpStatus } from '@/lib/platform/seo/seo-api-map'
import { seoRouteError } from '@/lib/platform/seo/http'
import { requireSeoApiActor } from '@/lib/platform/seo/route-auth'

type Params = { params: Promise<{ siteId: string }> }

/** Only same-origin relative return paths are honored. */
function safeReturnPath(raw: string | null, siteId: string): string {
  const fallback = `/dashboard/seo/connections?siteId=${encodeURIComponent(siteId)}`
  if (!raw || !raw.startsWith('/') || raw.startsWith('//')) return fallback
  return raw
}

export async function GET(request: Request, { params }: Params) {
  try {
    const actor = await requireSeoApiActor('seo.configure')
    const { siteId } = await params
    const url = new URL(request.url)
    const state = url.searchParams.get('state')
    const code = url.searchParams.get('code')
    const oauthError = url.searchParams.get('error')

    if (oauthError) {
      return NextResponse.json(
        { code: 'OAUTH_DENIED', message: 'Google authorization was not granted' },
        { status: 400 },
      )
    }
    if (!state || !code) {
      return NextResponse.json({ code: 'INVALID_CALLBACK', message: 'state and code required' }, { status: 400 })
    }

    const completed = await completeGoogleSeoOAuthCallback({
      state,
      code,
      managedSiteId: siteId,
      sessionCustomerAccountId: actor.customerAccountId,
      sessionUserId: actor.userId,
    })
    if (!completed.ok) {
      return NextResponse.json(
        { code: completed.code, message: completed.message },
        { status: seoResultHttpStatus(completed.code) },
      )
    }

    const redirect = new URL(
      safeReturnPath(url.searchParams.get('returnPath'), siteId),
      process.env.AUTH_URL || url.origin,
    )
    redirect.searchParams.set('googleConnectionId', completed.value.connectionId)
    return NextResponse.redirect(redirect)
  } catch (error) {
    if (error instanceof Error && error.message.startsWith('Missing SEO permission:')) {
      return NextResponse.json({ code: 'FORBIDDEN', message: error.message }, { status: 403 })
    }
    return seoRouteError(error)
  }
}
