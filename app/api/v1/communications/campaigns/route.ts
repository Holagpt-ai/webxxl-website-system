import { NextResponse } from 'next/server'
import { createCommunicationCampaign, listCommunicationCampaigns } from '@/lib/platform/comms/campaign-service'
import { commsRouteError, commsServiceResponse } from '@/lib/platform/comms/http'
import { requireCommsApiActor } from '@/lib/platform/comms/route-auth'

export async function GET(request: Request) {
  try {
    const actor = await requireCommsApiActor('comms.read')
    const url = new URL(request.url)
    const take = Number(url.searchParams.get('take') ?? undefined)
    const result = await listCommunicationCampaigns({
      customerAccountId: actor.customerAccountId,
      take: Number.isFinite(take) ? take : undefined,
      cursor: url.searchParams.get('cursor') ?? undefined,
    })
    return commsServiceResponse(result)
  } catch (error) {
    return commsRouteError(error)
  }
}

export async function POST(request: Request) {
  try {
    const actor = await requireCommsApiActor('comms.write')
    let body: Record<string, unknown>
    try {
      const parsed = (await request.json()) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new SyntaxError('not an object')
      body = parsed as Record<string, unknown>
    } catch {
      return NextResponse.json({ code: 'VALIDATION', message: 'Request body must be a JSON object' }, { status: 400 })
    }
    const str = (value: unknown) => (typeof value === 'string' ? value : undefined)

    const result = await createCommunicationCampaign({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      channel: body.channel,
      purpose: body.purpose,
      name: str(body.name),
      subject: str(body.subject),
      bodyText: str(body.bodyText),
      bodyHtml: str(body.bodyHtml),
      senderIdentityId: str(body.senderIdentityId),
      audienceContactIds: Array.isArray(body.audienceContactIds) ? (body.audienceContactIds as string[]) : undefined,
      idempotencyKey: str(body.idempotencyKey),
      managedSiteId: str(body.managedSiteId),
    })
    return commsServiceResponse(result, 201)
  } catch (error) {
    return commsRouteError(error)
  }
}
