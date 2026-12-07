import { applyCommsDispatchDeliveryReconcile } from '@/lib/platform/comms/dispatch-delivery-reconcile-apply'
import { commsRouteError, commsServiceResponse } from '@/lib/platform/comms/http'
import { requireCommsApiActor } from '@/lib/platform/comms/route-auth'

type Params = { params: Promise<{ attemptId: string }> }

export async function POST(_request: Request, { params }: Params) {
  try {
    const { attemptId } = await params
    const actor = await requireCommsApiActor('comms.admin')
    const result = await applyCommsDispatchDeliveryReconcile({
      customerAccountId: actor.customerAccountId,
      dispatchAttemptId: attemptId,
      actorUserId: actor.userId,
      persist: true,
    })
    return commsServiceResponse(result)
  } catch (error) {
    return commsRouteError(error)
  }
}