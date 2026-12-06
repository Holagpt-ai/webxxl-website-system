import { NextResponse } from 'next/server'
import {
  approveCommunicationCampaign,
  cancelCommunicationCampaign,
  dispatchCommunicationCampaign,
  getCommunicationCampaign,
  updateCommunicationCampaign,
} from '@/lib/platform/comms/campaign-service'
import { commsRouteError, commsServiceResponse } from '@/lib/platform/comms/http'
import { requireCommsApiActor } from '@/lib/platform/comms/route-auth'

type Params = { params: Promise<{ id: string }> }

const ACTIONS = ['approve', 'dispatch', 'cancel'] as const
type CampaignAction = (typeof ACTIONS)[number]

export async function GET(_request: Request, { params }: Params) {
  try {
    const actor = await requireCommsApiActor('comms.read')
    const { id } = await params
    const result = await getCommunicationCampaign({ customerAccountId: actor.customerAccountId, campaignId: id })
    return commsServiceResponse(result)
  } catch (error) {
    return commsRouteError(error)
  }
}

/**
 * PATCH with `{ action: 'approve' | 'dispatch' | 'cancel' }` runs a lifecycle step.
 * PATCH without `action` edits content (creates a new revision and revokes prior approvals).
 */
export async function PATCH(request: Request, { params }: Params) {
  try {
    const { id } = await params
    let body: Record<string, unknown>
    try {
      const parsed = (await request.json()) as unknown
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) throw new SyntaxError('not an object')
      body = parsed as Record<string, unknown>
    } catch {
      return NextResponse.json({ code: 'VALIDATION', message: 'Request body must be a JSON object' }, { status: 400 })
    }

    if (body.action !== undefined) {
      if (!ACTIONS.includes(body.action as CampaignAction)) {
        return NextResponse.json(
          { code: 'VALIDATION', message: 'action must be one of approve, dispatch, cancel' },
          { status: 400 },
        )
      }
      // Approval and dispatch are owner-level (comms.admin); approval never comes from the request body.
      const actor = await requireCommsApiActor('comms.admin')
      if (body.action === 'approve') {
        return commsServiceResponse(
          await approveCommunicationCampaign({
            customerAccountId: actor.customerAccountId,
            approverUserId: actor.userId,
            campaignId: id,
          }),
        )
      }
      if (body.action === 'dispatch') {
        return commsServiceResponse(
          await dispatchCommunicationCampaign({
            customerAccountId: actor.customerAccountId,
            actorUserId: actor.userId,
            campaignId: id,
          }),
        )
      }
      return commsServiceResponse(
        await cancelCommunicationCampaign({ customerAccountId: actor.customerAccountId, campaignId: id }),
      )
    }

    const actor = await requireCommsApiActor('comms.write')
    const str = (value: unknown) => (typeof value === 'string' ? value : undefined)
    return commsServiceResponse(
      await updateCommunicationCampaign({
        customerAccountId: actor.customerAccountId,
        actorUserId: actor.userId,
        campaignId: id,
        name: str(body.name),
        subject: str(body.subject),
        bodyText: str(body.bodyText),
        bodyHtml: str(body.bodyHtml),
        senderIdentityId: str(body.senderIdentityId),
        audienceContactIds: Array.isArray(body.audienceContactIds) ? (body.audienceContactIds as string[]) : undefined,
      }),
    )
  } catch (error) {
    return commsRouteError(error)
  }
}
