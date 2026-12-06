import {
  isPostizApiEnabled,
  isPostizLivePublishingEnabled,
  isSocialMarketingEnabled,
  marketingStudioDefaultPeriodKey,
} from '@/config/social-marketing'
import { prisma } from '@/lib/db'
import { consumeSocialApprovalForSchedulingAtomic } from '@/lib/platform/social/approval-persist-service'
import { reservePostizApiQuotaSlot } from '@/lib/platform/social/marketing-studio-quota'
import { assertPostizExternalIntegrationForSchedulePrisma } from '@/lib/platform/social/postiz-isolation-prisma'
import { socialProviderDispatchBlocked, socialProviderReconcileBlocked } from '@/lib/platform/social/execution-gates'
import {
  applyReconcileOutcomeToPublicationStatus,
  mapPostizPostStateToReconcileOutcome,
} from '@/lib/platform/social/publication-reconcile-policy'
import { authorizeSocialSchedulingRequestPrisma } from '@/lib/platform/social/scheduling-authorization-prisma'
import { computeSchedulingRequestFingerprint } from '@/lib/platform/social/scheduling-fingerprint'
import { assertSocialCampaignTransition } from '@/lib/platform/social/transitions'
import type { SocialCampaignStatus } from '@/lib/platform/social/types'
import type { SocialResult } from '@/lib/platform/social/types'
import type { PostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import type { SocialPublication, SocialSchedulingIntent } from '@prisma/client'

export type ScheduleCampaignPrismaInput = {
  campaignId: string
  customerAccountId: string
  actorUserId: string
  channelId: string
  approvalId: string
  idempotencyKey: string
  scheduledAt: Date
}

async function transitionCampaignStatusPrisma(
  campaignId: string,
  customerAccountId: string,
  to: SocialCampaignStatus,
): Promise<void> {
  const campaign = await prisma.socialCampaign.findFirst({ where: { id: campaignId, customerAccountId } })
  if (!campaign) return
  const check = assertSocialCampaignTransition(campaign.status as SocialCampaignStatus, to)
  if (!check.ok) return
  await prisma.socialCampaign.update({ where: { id: campaign.id }, data: { status: to } })
}

type IntentWithPublication = {
  intent: SocialSchedulingIntent
  publication: SocialPublication
}

async function replayExistingScheduling(
  existing: IntentWithPublication,
): Promise<SocialResult<IntentWithPublication>> {
  const { intent, publication } = existing
  if (intent.status === 'UNKNOWN' || publication.status === 'RECONCILIATION_REQUIRED') {
    return {
      ok: false,
      code: 'RECONCILIATION_REQUIRED',
      message: intent.lastErrorCode ?? 'Provider outcome unknown; reconciliation required',
    }
  }
  if (intent.status === 'FAILED' || publication.status === 'FAILED') {
    return {
      ok: false,
      code: intent.lastErrorCode ?? 'FAILED',
      message: 'Prior scheduling attempt failed',
    }
  }
  return { ok: true, value: { intent, publication } }
}

export async function scheduleApprovedSocialCampaignPrisma(
  publisher: PostizSocialPublisher,
  input: ScheduleCampaignPrismaInput,
): Promise<SocialResult<IntentWithPublication>> {
  if (!isSocialMarketingEnabled()) {
    return { ok: false, code: 'SOCIAL_MARKETING_DISABLED', message: 'Marketing Studio disabled' }
  }

  const dispatchBlock = socialProviderDispatchBlocked()
  if (dispatchBlock) return dispatchBlock

  if (!isPostizApiEnabled() || !isPostizLivePublishingEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Postiz live publishing disabled at gateway' }
  }

  const existing = await prisma.socialSchedulingIntent.findUnique({
    where: { idempotencyKey: input.idempotencyKey },
    include: { publications: { take: 1, orderBy: { createdAt: 'desc' } } },
  })
  if (existing) {
    if (existing.customerAccountId !== input.customerAccountId) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key conflict' }
    }
    const auth = await authorizeSocialSchedulingRequestPrisma(input)
    if (!auth.ok) return auth
    const expectedFp = computeSchedulingRequestFingerprint({
      customerAccountId: input.customerAccountId,
      campaignId: input.campaignId,
      revisionId: auth.value.revisionId,
      approvalId: input.approvalId,
      channelId: input.channelId,
      scheduledAt: input.scheduledAt,
      contentHash: auth.value.contentHash,
    })
    const replayFp = computeSchedulingRequestFingerprint({
      customerAccountId: existing.customerAccountId,
      campaignId: existing.campaignId,
      revisionId: existing.revisionId,
      approvalId: existing.approvalId,
      channelId: existing.channelId,
      scheduledAt: existing.scheduledAt,
      contentHash: auth.value.contentHash,
    })
    if (expectedFp !== replayFp) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key reused with different request' }
    }
    const publication = existing.publications[0]
    if (!publication) {
      return { ok: false, code: 'IDEMPOTENCY_CONFLICT', message: 'Idempotency key conflict' }
    }
    return replayExistingScheduling({ intent: existing, publication })
  }

  const auth = await authorizeSocialSchedulingRequestPrisma(input)
  if (!auth.ok) return auth

  const campaign = await prisma.socialCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
    include: { revisions: { where: { id: auth.value.revisionId }, take: 1 } },
  })
  if (!campaign?.revisions[0]) {
    return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' }
  }
  const revision = campaign.revisions[0]

  const connection = await prisma.businessSocialConnection.findFirst({
    where: { id: input.channelId, customerAccountId: input.customerAccountId },
  })
  if (!connection) {
    return { ok: false, code: 'NOT_FOUND', message: 'Social connection not found' }
  }

  const integrationAllowed = await assertPostizExternalIntegrationForSchedulePrisma(
    input.customerAccountId,
    connection.externalChannelRef,
  )
  if (!integrationAllowed.ok) return integrationAllowed

  await transitionCampaignStatusPrisma(campaign.id, input.customerAccountId, 'SCHEDULING')

  const periodKey = marketingStudioDefaultPeriodKey()

  const claimed = await prisma.$transaction(async (tx) => {
    const quota = await reservePostizApiQuotaSlot(tx, {
      customerAccountId: input.customerAccountId,
      periodKey,
    })
    if (!quota.ok) {
      return quota
    }

    const consumed = await consumeSocialApprovalForSchedulingAtomic(tx, {
      approvalId: input.approvalId,
      campaignId: input.campaignId,
      revisionId: revision.id,
      contentHash: revision.contentHash,
    })
    if (!consumed.ok) {
      return consumed
    }

    const intent = await tx.socialSchedulingIntent.create({
      data: {
        idempotencyKey: input.idempotencyKey,
        campaignId: input.campaignId,
        revisionId: revision.id,
        approvalId: input.approvalId,
        customerAccountId: input.customerAccountId,
        channelId: input.channelId,
        scheduledAt: input.scheduledAt,
        status: 'DISPATCHED',
        dispatchLeaseOwner: input.actorUserId,
      },
    })
    const publication = await tx.socialPublication.create({
      data: {
        campaignId: input.campaignId,
        revisionId: revision.id,
        schedulingIntentId: intent.id,
        customerAccountId: input.customerAccountId,
        channelId: input.channelId,
        status: 'PENDING',
      },
    })
    await tx.marketingStudioUsage.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey,
        operation: 'postiz_api',
        units: 1,
        source: 'schedule.dispatch.quota.prisma',
        idempotencyKey: `postiz:${input.idempotencyKey}`,
      },
    })
    await tx.marketingStudioUsage.create({
      data: {
        customerAccountId: input.customerAccountId,
        periodKey,
        operation: 'schedule',
        units: 1,
        source: 'schedule.live.prisma',
        idempotencyKey: `schedule:${input.idempotencyKey}`,
      },
    })
    await tx.socialPublicationEvent.create({
      data: {
        publicationId: publication.id,
        eventKind: 'DISPATCH_STARTED',
        detail: { channelId: input.channelId, approvalConsumed: true },
      },
    })
    return { ok: true as const, value: { intent, publication } }
  })

  if (!claimed.ok) {
    await transitionCampaignStatusPrisma(input.campaignId, input.customerAccountId, 'FAILED')
    return claimed
  }
  const created = claimed.value

  const caption =
    campaign.locale === 'es' && revision.captionEs ? revision.captionEs : revision.captionEn

  const dispatch = await publisher.schedulePost({
    customerAccountId: input.customerAccountId,
    externalIntegrationId: connection.externalChannelRef,
    caption,
    scheduledAt: input.scheduledAt,
    platformType: connection.platform as never,
    idempotencyKey: input.idempotencyKey,
  })

  if (!dispatch.ok) {
    if (dispatch.code === 'UNKNOWN') {
      await prisma.$transaction([
        prisma.socialSchedulingIntent.update({
          where: { id: created.intent.id },
          data: { status: 'UNKNOWN', lastErrorCode: 'UNKNOWN', updatedAt: new Date() },
        }),
        prisma.socialPublication.update({
          where: { id: created.publication.id },
          data: { status: 'RECONCILIATION_REQUIRED', updatedAt: new Date() },
        }),
        prisma.socialPublicationEvent.create({
          data: {
            publicationId: created.publication.id,
            eventKind: 'PROVIDER_UNKNOWN',
            detail: { message: dispatch.message },
          },
        }),
      ])
      return { ok: false, code: 'RECONCILIATION_REQUIRED', message: dispatch.message }
    }
    await prisma.$transaction([
      prisma.socialSchedulingIntent.update({
        where: { id: created.intent.id },
        data: { status: 'FAILED', lastErrorCode: dispatch.code, updatedAt: new Date() },
      }),
      prisma.socialPublication.update({
        where: { id: created.publication.id },
        data: { status: 'FAILED', updatedAt: new Date() },
      }),
    ])
    await transitionCampaignStatusPrisma(input.campaignId, input.customerAccountId, 'FAILED')
    return dispatch
  }

  const updated = await prisma.$transaction(async (tx) => {
    const intent = await tx.socialSchedulingIntent.update({
      where: { id: created.intent.id },
      data: {
        status: 'ACKNOWLEDGED',
        externalPostRef: dispatch.value.externalPostId,
        updatedAt: new Date(),
      },
    })
    const publication = await tx.socialPublication.update({
      where: { id: created.publication.id },
      data: {
        status: 'SCHEDULED',
        externalPostRef: dispatch.value.externalPostId,
        updatedAt: new Date(),
      },
    })
    await tx.socialPublicationEvent.create({
      data: {
        publicationId: publication.id,
        eventKind: 'PROVIDER_SCHEDULED',
        detail: { externalPostId: dispatch.value.externalPostId },
      },
    })
    return { intent, publication }
  })

  await transitionCampaignStatusPrisma(input.campaignId, input.customerAccountId, 'SCHEDULED')
  return { ok: true, value: updated }
}

export async function reconcileSocialPublicationPrisma(
  publisher: PostizSocialPublisher,
  publicationId: string,
  customerAccountId: string,
): Promise<SocialResult<SocialPublication>> {
  const reconcileBlock = socialProviderReconcileBlocked()
  if (reconcileBlock) return reconcileBlock

  const publication = await prisma.socialPublication.findFirst({
    where: { id: publicationId, customerAccountId },
  })
  if (!publication) {
    return { ok: false, code: 'NOT_FOUND', message: 'Publication not found' }
  }
  if (!publication.externalPostRef) {
    return { ok: false, code: 'NO_EXTERNAL_REF', message: 'No provider reference to reconcile' }
  }

  const channel = await prisma.businessSocialConnection.findFirst({
    where: { id: publication.channelId, customerAccountId },
  })
  if (!channel) {
    return { ok: false, code: 'NOT_FOUND', message: 'Social connection not found' }
  }
  const integrationAllowed = await assertPostizExternalIntegrationForSchedulePrisma(
    customerAccountId,
    channel.externalChannelRef,
  )
  if (!integrationAllowed.ok) return integrationAllowed

  const status = await publisher.getPostStatus(publication.externalPostRef)
  if (!status.ok) {
    if (status.code === 'UNKNOWN') {
      const updated = await prisma.socialPublication.update({
        where: { id: publication.id },
        data: { status: 'RECONCILIATION_REQUIRED', updatedAt: new Date() },
      })
      return { ok: false, code: 'RECONCILIATION_REQUIRED', message: status.message }
    }
    return status
  }

  const outcome = mapPostizPostStateToReconcileOutcome({
    state: status.value.state,
    releaseURL: status.value.releaseURL,
    publishDate: status.value.publishDate,
  })

  if (outcome.kind === 'RECONCILIATION_REQUIRED') {
    await prisma.$transaction([
      prisma.socialPublication.update({
        where: { id: publication.id },
        data: { status: 'RECONCILIATION_REQUIRED', updatedAt: new Date() },
      }),
      prisma.socialPublicationEvent.create({
        data: {
          publicationId: publication.id,
          eventKind: 'RECONCILE_AMBIGUOUS',
          detail: { reason: outcome.reason },
        },
      }),
    ])
    return { ok: false, code: 'RECONCILIATION_REQUIRED', message: outcome.reason }
  }

  const nextStatus = applyReconcileOutcomeToPublicationStatus(publication.status as never, outcome)
  const updated = await prisma.socialPublication.update({
    where: { id: publication.id },
    data: {
      status: nextStatus,
      publishedUrl: outcome.kind === 'PUBLISHED' ? outcome.publishedUrl : publication.publishedUrl,
      publishedAt: outcome.kind === 'PUBLISHED' ? outcome.publishedAt : publication.publishedAt,
      updatedAt: new Date(),
    },
  })

  if (outcome.kind === 'PUBLISHED') {
    await transitionCampaignStatusPrisma(publication.campaignId, customerAccountId, 'PUBLISHED')
  }

  return { ok: true, value: updated }
}