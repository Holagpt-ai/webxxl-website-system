import { NextResponse } from 'next/server'
import { socialRouteError } from '@/lib/platform/social/http'
import { completeSocialOAuthCallback } from '@/lib/platform/social/oauth-connect-service'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

export async function GET(request: Request) {
  try {
    const url = new URL(request.url)
    const state = url.searchParams.get('state')
    const externalIntegrationId = url.searchParams.get('integration_id') || url.searchParams.get('integrationId')
    const displayName = url.searchParams.get('name') || url.searchParams.get('displayName') || 'Connected channel'
    const platform = url.searchParams.get('platform') || 'unknown'
    const managedSiteId = url.searchParams.get('managedSiteId') || undefined
    const returnPath = url.searchParams.get('returnPath') || '/dashboard/marketing'

    if (!state || !externalIntegrationId) {
      return NextResponse.json(
        { code: 'INVALID_CALLBACK', message: 'state and integration_id required' },
        { status: 400 },
      )
    }

    const completed = await completeSocialOAuthCallback({
      state,
      externalIntegrationId,
      displayName,
      platform,
      managedSiteId,
    })
    if (!completed.ok) {
      return NextResponse.json(
        { code: completed.code, message: completed.message },
        { status: socialResultHttpStatus(completed.code) },
      )
    }

    const redirect = new URL(returnPath, process.env.AUTH_URL || url.origin)
    redirect.searchParams.set('socialConnectionId', completed.value.connectionId)
    return NextResponse.redirect(redirect)
  } catch (error) {
    return socialRouteError(error)
  }
}