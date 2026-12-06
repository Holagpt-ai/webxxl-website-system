import { NextResponse } from 'next/server'
import { isPostizLivePublishingEnabled, isSocialExecutionGatesEnabled } from '@/config/social-marketing'
import { createPostizSocialPublisherForCustomer } from '@/lib/platform/social/postiz-tenant-publisher'
import { prepareGuardedSchedulingIntentPersist } from '@/lib/platform/social/prepare-guarded-scheduling-persist'
import { scheduleApprovedSocialCampaignPrisma } from '@/lib/platform/social/scheduling-gateway-prisma'
import { socialRouteError } from '@/lib/platform/social/http'
import { requireSocialApiActor, SocialApiError } from '@/lib/platform/social/route-auth'
import { socialResultHttpStatus } from '@/lib/platform/social/social-api-map'

type Params = { params: Promise<{ id: string }> }

export async function POST(request: Request, { params }: Params) {
  try {
    const { id: campaignId } = await params
    const actor = await requireSocialApiActor()

    if (!isSocialExecutionGatesEnabled()) {
      return NextResponse.json(
        {
          code: 'NOT_CONFIGURED',
          message:
            'POSTIZ_LIVE_PUBLISHING_ENABLED is false and SOCIAL_EXECUTION_GATES_ENABLED is false; enable execution gates for guarded scheduling prep.',
          intentPersisted: false,
          schedulingOccurred: false,
          publishingOccurred: false,
        },
        { status: 503 },
      )
    }

    const body = (await request.json()) as {
      channelId?: string
      approvalId?: string
      idempotencyKey?: string
      scheduledAt?: string
    }
    if (!body.channelId || !body.approvalId || !body.idempotencyKey || !body.scheduledAt) {
      return NextResponse.json(
        { code: 'INVALID_BODY', message: 'channelId, approvalId, idempotencyKey, and scheduledAt required' },
        { status: 400 },
      )
    }
    const scheduledAt = new Date(body.scheduledAt)
    if (Number.isNaN(scheduledAt.getTime())) {
      return NextResponse.json({ code: 'INVALID_BODY', message: 'scheduledAt is invalid' }, { status: 400 })
    }

    if (isPostizLivePublishingEnabled()) {
      const tenant = await createPostizSocialPublisherForCustomer({
        customerAccountId: actor.customerAccountId,
      })
      if (!tenant.ok) {
        return NextResponse.json(
          {
            code: tenant.code,
            message: tenant.message,
            intentPersisted: false,
            schedulingOccurred: false,
            publishingOccurred: false,
          },
          { status: socialResultHttpStatus(tenant.code) },
        )
      }
      const live = await scheduleApprovedSocialCampaignPrisma(tenant.value.publisher, {
        campaignId,
        customerAccountId: actor.customerAccountId,
        actorUserId: actor.userId,
        channelId: body.channelId,
        approvalId: body.approvalId,
        idempotencyKey: body.idempotencyKey,
        scheduledAt,
      })
      if (!live.ok) {
        return NextResponse.json(
          {
            code: live.code,
            message: live.message,
            intentPersisted: false,
            schedulingOccurred: true,
            publishingOccurred: false,
          },
          { status: socialResultHttpStatus(live.code) },
        )
      }
      const publicationPublished = live.value.publication.status === 'PUBLISHED'
      return NextResponse.json(
        {
          campaignId,
          intentId: live.value.intent.id,
          publicationId: live.value.publication.id,
          intentStatus: live.value.intent.status,
          publicationStatus: live.value.publication.status,
          externalPostRef: live.value.intent.externalPostRef,
          intentPersisted: true,
          schedulingOccurred: true,
          publishingOccurred: publicationPublished,
          code: 'PROVIDER_SCHEDULED',
          message: publicationPublished
            ? 'Post published with provider'
            : 'Post scheduled with provider; publication not verified yet',
        },
        { status: 200 },
      )
    }

    const prep = await prepareGuardedSchedulingIntentPersist({
      campaignId,
      customerAccountId: actor.customerAccountId,
      actorUserId: actor.userId,
      channelId: body.channelId,
      approvalId: body.approvalId,
      idempotencyKey: body.idempotencyKey,
      scheduledAt,
    })
    if (!prep.ok) {
      return NextResponse.json(
        { code: prep.code, message: prep.message, intentPersisted: false },
        { status: socialResultHttpStatus(prep.code) },
      )
    }

    return NextResponse.json(
      {
        campaignId,
        ...prep.value,
        intentPersisted: true,
        executionGatesEnabled: true,
        code: prep.value.dispatchBlocked.code,
        message: prep.value.dispatchBlocked.message,
      },
      { status: 202 },
    )
  } catch (error) {
    if (error instanceof SyntaxError) {
      return NextResponse.json({ code: 'INVALID_BODY', message: 'Invalid JSON body' }, { status: 400 })
    }
    return socialRouteError(error)
  }
}