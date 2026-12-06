import { NextResponse } from 'next/server'
import { isChatwootApiEnabled } from '@/config/comms-backend'
import { syncChatwootForAccount } from '@/lib/platform/comms/chatwoot-sync-service'
import { commsRouteError, commsServiceResponse } from '@/lib/platform/comms/http'
import { requireCommsApiActor } from '@/lib/platform/comms/route-auth'

export async function POST() {
  try {
    const actor = await requireCommsApiActor('comms.admin')
    if (!isChatwootApiEnabled()) {
      return NextResponse.json(
        { code: 'NOT_CONFIGURED', message: 'CHATWOOT_API_ENABLED is false; Chatwoot sync is disabled' },
        { status: 503 },
      )
    }
    const result = await syncChatwootForAccount({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
    })
    return commsServiceResponse(result)
  } catch (error) {
    return commsRouteError(error)
  }
}
