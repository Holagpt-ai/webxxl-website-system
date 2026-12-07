import { NextResponse } from 'next/server'
import { discoverPostizChannelsForAccount } from '@/lib/platform/social/postiz-tenant-channel-sync'
import { socialRouteError } from '@/lib/platform/social/http'
import { requireSocialApiActor } from '@/lib/platform/social/route-auth'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

export async function POST() {
  try {
    const actor = await requireSocialApiActor()
    const result = await discoverPostizChannelsForAccount({
      customerAccountId: actor.customerAccountId,
    })
    if (!result.ok) {
      return NextResponse.json(
        { code: result.code, message: result.message },
        { status: socialResultHttpStatus(result.code) },
      )
    }
    return NextResponse.json(
      {
        customerAccountId: actor.customerAccountId,
        assessedAt: new Date().toISOString(),
        channels: result.value,
        readOnly: true,
      },
      { status: 200 },
    )
  } catch (error) {
    return socialRouteError(error)
  }
}