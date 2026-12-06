import { NextResponse } from 'next/server'
import { dispatchCommunicationIntent } from '@/lib/platform/comms/dispatch-service'
import { commsResultHttpStatus } from '@/lib/platform/comms/comms-api-map'
import { commsRouteError } from '@/lib/platform/comms/http'
import { requireCommsApiActor } from '@/lib/platform/comms/route-auth'

// Next.js requires one slug name per path segment; the sibling intent routes use [id] for the intent id.
type Params = { params: Promise<{ id: string }> }

const NON_FINAL_STATUSES = new Set(['BLOCKED', 'AWAITING_WALLET', 'DISPATCHING', 'RECONCILIATION_REQUIRED'])

export async function POST(request: Request, { params }: Params) {
  try {
    const actor = await requireCommsApiActor('comms.admin')
    const { id: intentId } = await params

    let body: {
      idempotencyKey?: unknown
      contentVersion?: unknown
      policyVersion?: unknown
      body?: unknown
      subject?: unknown
      html?: unknown
    }
    try {
      body = (await request.json()) as typeof body
    } catch {
      return NextResponse.json({ code: 'VALIDATION', message: 'Request body must be valid JSON' }, { status: 400 })
    }

    const str = (value: unknown) => (typeof value === 'string' ? value : undefined)
    const idempotencyKey = str(body.idempotencyKey)
    const contentVersion = str(body.contentVersion)
    const policyVersion = str(body.policyVersion)
    if (!idempotencyKey || !contentVersion || !policyVersion) {
      return NextResponse.json(
        { code: 'VALIDATION', message: 'idempotencyKey, contentVersion and policyVersion are required' },
        { status: 400 },
      )
    }

    const result = await dispatchCommunicationIntent({
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      intentId,
      idempotencyKey,
      contentVersion,
      policyVersion,
      message: { body: str(body.body), subject: str(body.subject), html: str(body.html) },
    })
    if (!result.ok) {
      return NextResponse.json({ code: result.code, message: result.message }, { status: commsResultHttpStatus(result.code) })
    }
    return NextResponse.json(
      { dispatch: result.value },
      { status: NON_FINAL_STATUSES.has(result.value.status) ? 202 : 200 },
    )
  } catch (error) {
    return commsRouteError(error)
  }
}
