import { createHash } from 'node:crypto'
import type { CrmConsentChannel, CrmConsentPurpose } from '@prisma/client'
import {
  COMMS_LIST_DEFAULT_TAKE,
  COMMS_LIST_MAX_TAKE,
  COMMS_QUOTE_MAX_RECIPIENTS,
} from '@/config/comms-backend'
import { prisma } from '@/lib/db'
import { prepareCommunicationIntent } from '@/lib/platform/comms/gateway-service'
import type { CommsResult } from '@/lib/platform/comms/types'
import { normalizeEmail, normalizePhone } from '@/lib/platform/crm/normalize'

export const COMMUNICATION_CAMPAIGN_CHANNELS = ['SMS', 'EMAIL'] as const
export const COMMUNICATION_CAMPAIGN_POLICY_VERSION = 'comms-campaign-policy-v1'
const CAMPAIGN_APPROVAL_TTL_MS = 7 * 24 * 60 * 60 * 1000
const MAX_NAME = 200
const MAX_BODY = 10_000

export type CampaignContentInput = {
  name?: string
  subject?: string
  bodyText?: string
  bodyHtml?: string
  senderIdentityId?: string
  audienceContactIds?: string[]
}

function isCampaignChannel(value: unknown): value is (typeof COMMUNICATION_CAMPAIGN_CHANNELS)[number] {
  return typeof value === 'string' && (COMMUNICATION_CAMPAIGN_CHANNELS as readonly string[]).includes(value)
}

function computeRevisionHash(input: {
  channel: string
  purpose: string
  subject: string | null
  bodyText: string
  bodyHtml: string | null
  senderIdentityId: string | null
  audienceContactIds: string[]
}): string {
  return createHash('sha256')
    .update(JSON.stringify({ ...input, audienceContactIds: [...input.audienceContactIds].sort() }))
    .digest('hex')
}

function normalizeAudience(raw: unknown): CommsResult<string[]> {
  if (!Array.isArray(raw) || raw.length === 0) {
    return { ok: false, code: 'VALIDATION', message: 'audienceContactIds must be a non-empty array' }
  }
  const ids = [...new Set(raw.map((v) => (typeof v === 'string' ? v.trim() : '')))]
  if (ids.some((id) => !id)) {
    return { ok: false, code: 'VALIDATION', message: 'audienceContactIds must contain non-empty strings' }
  }
  if (ids.length > COMMS_QUOTE_MAX_RECIPIENTS) {
    return { ok: false, code: 'VALIDATION', message: `Audience exceeds ${COMMS_QUOTE_MAX_RECIPIENTS} recipients` }
  }
  return { ok: true, value: ids }
}

async function validateAudienceAndSender(input: {
  customerAccountId: string
  channel: CrmConsentChannel
  audienceContactIds: string[]
  senderIdentityId: string | null
}): Promise<CommsResult<true>> {
  // Every audience member must belong to this CustomerAccount; sibling accounts are never reachable.
  const owned = await prisma.crmContact.count({
    where: { id: { in: input.audienceContactIds }, customerAccountId: input.customerAccountId },
  })
  if (owned !== input.audienceContactIds.length) {
    return { ok: false, code: 'FORBIDDEN', message: 'Audience contains contacts outside the operating account' }
  }
  if (input.senderIdentityId) {
    const sender = await prisma.senderIdentity.findFirst({
      where: { id: input.senderIdentityId, customerAccountId: input.customerAccountId, revokedAt: null },
      select: { channel: true },
    })
    if (!sender) return { ok: false, code: 'NOT_FOUND', message: 'Sender identity not found for account' }
    if (sender.channel !== input.channel) {
      return { ok: false, code: 'FORBIDDEN', message: 'Sender identity channel mismatch' }
    }
  }
  return { ok: true, value: true }
}

export async function createCommunicationCampaign(input: {
  customerAccountId: string
  actorUserId: string
  channel: unknown
  purpose: unknown
  idempotencyKey?: string
  managedSiteId?: string
} & CampaignContentInput): Promise<CommsResult<{ campaignId: string; revisionId: string; status: string; contentHash: string }>> {
  const name = input.name?.trim()
  if (!name || name.length > MAX_NAME) {
    return { ok: false, code: 'VALIDATION', message: 'name is required (max 200 characters)' }
  }
  if (!isCampaignChannel(input.channel)) {
    return { ok: false, code: 'VALIDATION', message: 'channel must be SMS or EMAIL' }
  }
  if (input.purpose !== 'MARKETING' && input.purpose !== 'TRANSACTIONAL') {
    return { ok: false, code: 'VALIDATION', message: 'purpose must be MARKETING or TRANSACTIONAL' }
  }
  const channel = input.channel as CrmConsentChannel
  const purpose = input.purpose as CrmConsentPurpose
  const bodyText = input.bodyText?.trim()
  if (!bodyText || bodyText.length > MAX_BODY) {
    return { ok: false, code: 'VALIDATION', message: 'bodyText is required (max 10000 characters)' }
  }
  if (channel === 'EMAIL' && !input.subject?.trim()) {
    return { ok: false, code: 'VALIDATION', message: 'subject is required for email campaigns' }
  }
  const audience = normalizeAudience(input.audienceContactIds)
  if (!audience.ok) return audience

  if (input.idempotencyKey) {
    const existing = await prisma.communicationCampaign.findUnique({
      where: { createIdempotencyKey: input.idempotencyKey },
      include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
    })
    if (existing) {
      const revision = existing.revisions[0]
      if (existing.customerAccountId !== input.customerAccountId || !revision) {
        return { ok: false, code: 'CONFLICT', message: 'Idempotency key conflict' }
      }
      return {
        ok: true,
        value: {
          campaignId: existing.id,
          revisionId: revision.id,
          status: existing.status,
          contentHash: revision.contentHash,
        },
      }
    }
  }

  const checked = await validateAudienceAndSender({
    customerAccountId: input.customerAccountId,
    channel,
    audienceContactIds: audience.value,
    senderIdentityId: input.senderIdentityId ?? null,
  })
  if (!checked.ok) return checked

  if (input.managedSiteId) {
    const site = await prisma.managedSite.findFirst({
      where: { id: input.managedSiteId, customerAccountId: input.customerAccountId },
      select: { id: true },
    })
    if (!site) return { ok: false, code: 'FORBIDDEN', message: 'Managed site not owned by operating account' }
  }

  const subject = input.subject?.trim() ?? null
  const bodyHtml = input.bodyHtml?.trim() || null
  const senderIdentityId = input.senderIdentityId ?? null
  const contentHash = computeRevisionHash({
    channel,
    purpose,
    subject,
    bodyText,
    bodyHtml,
    senderIdentityId,
    audienceContactIds: audience.value,
  })

  const created = await prisma.$transaction(async (tx) => {
    const campaign = await tx.communicationCampaign.create({
      data: {
        customerAccountId: input.customerAccountId,
        managedSiteId: input.managedSiteId ?? null,
        createdByUserId: input.actorUserId,
        name,
        channel,
        purpose,
        status: 'DRAFT',
        createIdempotencyKey: input.idempotencyKey ?? null,
      },
    })
    const revision = await tx.communicationCampaignRevision.create({
      data: {
        campaignId: campaign.id,
        revisionNumber: 1,
        contentHash,
        subject,
        bodyText,
        bodyHtml,
        senderIdentityId,
        audienceContactIds: audience.value,
        contentVersion: `campaign:${campaign.id}:r1`,
        createdByUserId: input.actorUserId,
      },
    })
    await tx.communicationCampaign.update({ where: { id: campaign.id }, data: { activeRevisionId: revision.id } })
    return { campaign, revision }
  })

  return {
    ok: true,
    value: {
      campaignId: created.campaign.id,
      revisionId: created.revision.id,
      status: created.campaign.status,
      contentHash,
    },
  }
}

export async function listCommunicationCampaigns(input: {
  customerAccountId: string
  take?: number
  cursor?: string
}): Promise<CommsResult<{ campaigns: Awaited<ReturnType<typeof prisma.communicationCampaign.findMany>>; nextCursor?: string }>> {
  const take = Math.min(Math.max(Number(input.take ?? COMMS_LIST_DEFAULT_TAKE) || COMMS_LIST_DEFAULT_TAKE, 1), COMMS_LIST_MAX_TAKE)
  const rows = await prisma.communicationCampaign.findMany({
    where: { customerAccountId: input.customerAccountId },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: take + 1,
    ...(input.cursor ? { cursor: { id: input.cursor }, skip: 0 } : {}),
  })
  const page = rows.slice(0, take)
  return { ok: true, value: { campaigns: page, nextCursor: rows.length > take ? rows[take]!.id : undefined } }
}

export async function getCommunicationCampaign(input: { customerAccountId: string; campaignId: string }) {
  const campaign = await prisma.communicationCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
    include: {
      revisions: { orderBy: { revisionNumber: 'desc' }, take: 5 },
      approvals: { orderBy: { createdAt: 'desc' }, take: 5 },
    },
  })
  if (!campaign) return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' } as const
  return { ok: true, value: campaign } as const
}

/** Editing creates a new immutable revision, resets to DRAFT, and revokes approvals bound to older content. */
export async function updateCommunicationCampaign(input: {
  customerAccountId: string
  actorUserId: string
  campaignId: string
} & CampaignContentInput): Promise<CommsResult<{ campaignId: string; revisionId: string; revisionNumber: number; status: string; contentHash: string }>> {
  const campaign = await prisma.communicationCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
    include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
  })
  if (!campaign) return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' }
  const current = campaign.revisions[0]
  if (!current) return { ok: false, code: 'CONFLICT', message: 'Campaign has no revision' }
  if (campaign.status === 'ENQUEUED' || campaign.status === 'CANCELLED') {
    return { ok: false, code: 'CONFLICT', message: `Campaign in status ${campaign.status} cannot be edited` }
  }

  const name = input.name !== undefined ? input.name.trim() : campaign.name
  if (!name || name.length > MAX_NAME) {
    return { ok: false, code: 'VALIDATION', message: 'name must be 1-200 characters' }
  }
  const bodyText = input.bodyText !== undefined ? input.bodyText.trim() : current.bodyText
  if (!bodyText || bodyText.length > MAX_BODY) {
    return { ok: false, code: 'VALIDATION', message: 'bodyText must be 1-10000 characters' }
  }
  const subject = input.subject !== undefined ? input.subject.trim() || null : current.subject
  if (campaign.channel === 'EMAIL' && !subject) {
    return { ok: false, code: 'VALIDATION', message: 'subject is required for email campaigns' }
  }
  const bodyHtml = input.bodyHtml !== undefined ? input.bodyHtml.trim() || null : current.bodyHtml
  const senderIdentityId = input.senderIdentityId !== undefined ? input.senderIdentityId : current.senderIdentityId
  let audienceContactIds = (current.audienceContactIds as string[]) ?? []
  if (input.audienceContactIds !== undefined) {
    const audience = normalizeAudience(input.audienceContactIds)
    if (!audience.ok) return audience
    audienceContactIds = audience.value
  }

  const checked = await validateAudienceAndSender({
    customerAccountId: input.customerAccountId,
    channel: campaign.channel,
    audienceContactIds,
    senderIdentityId,
  })
  if (!checked.ok) return checked

  const contentHash = computeRevisionHash({
    channel: campaign.channel,
    purpose: campaign.purpose,
    subject,
    bodyText,
    bodyHtml,
    senderIdentityId,
    audienceContactIds,
  })
  if (contentHash === current.contentHash && name === campaign.name) {
    return {
      ok: true,
      value: {
        campaignId: campaign.id,
        revisionId: current.id,
        revisionNumber: current.revisionNumber,
        status: campaign.status,
        contentHash,
      },
    }
  }

  const revisionNumber = current.revisionNumber + 1
  const result = await prisma.$transaction(async (tx) => {
    const revision = await tx.communicationCampaignRevision.create({
      data: {
        campaignId: campaign.id,
        revisionNumber,
        contentHash,
        subject,
        bodyText,
        bodyHtml,
        senderIdentityId,
        audienceContactIds,
        contentVersion: `campaign:${campaign.id}:r${revisionNumber}`,
        createdByUserId: input.actorUserId,
      },
    })
    await tx.communicationCampaignApproval.updateMany({
      where: { campaignId: campaign.id, status: { in: ['PENDING', 'APPROVED'] } },
      data: { status: 'REVOKED' },
    })
    const updated = await tx.communicationCampaign.update({
      where: { id: campaign.id },
      data: { name, status: 'DRAFT', activeRevisionId: revision.id, approvedRevisionId: null, errorCode: null },
    })
    return { revision, updated }
  })

  return {
    ok: true,
    value: {
      campaignId: campaign.id,
      revisionId: result.revision.id,
      revisionNumber,
      status: result.updated.status,
      contentHash,
    },
  }
}

export async function approveCommunicationCampaign(input: {
  customerAccountId: string
  approverUserId: string
  campaignId: string
}): Promise<CommsResult<{ campaignId: string; approvalId: string; revisionId: string; expiresAt: string }>> {
  const campaign = await prisma.communicationCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
    include: { revisions: { orderBy: { revisionNumber: 'desc' }, take: 1 } },
  })
  if (!campaign) return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' }
  const revision = campaign.revisions[0]
  if (!revision || campaign.activeRevisionId !== revision.id) {
    return { ok: false, code: 'CONFLICT', message: 'Active revision is not the latest revision' }
  }
  if (campaign.status !== 'DRAFT' && campaign.status !== 'AWAITING_APPROVAL') {
    return { ok: false, code: 'CONFLICT', message: `Campaign in status ${campaign.status} cannot be approved` }
  }

  const expiresAt = new Date(Date.now() + CAMPAIGN_APPROVAL_TTL_MS)
  const approval = await prisma.$transaction(async (tx) => {
    const row = await tx.communicationCampaignApproval.create({
      data: {
        campaignId: campaign.id,
        revisionId: revision.id,
        status: 'APPROVED',
        approverUserId: input.approverUserId,
        contentHash: revision.contentHash,
        policyVersion: COMMUNICATION_CAMPAIGN_POLICY_VERSION,
        expiresAt,
        decidedAt: new Date(),
      },
    })
    await tx.communicationCampaign.update({
      where: { id: campaign.id },
      data: { status: 'APPROVED', approvedRevisionId: revision.id },
    })
    return row
  })

  return {
    ok: true,
    value: {
      campaignId: campaign.id,
      approvalId: approval.id,
      revisionId: revision.id,
      expiresAt: expiresAt.toISOString(),
    },
  }
}

export async function cancelCommunicationCampaign(input: {
  customerAccountId: string
  campaignId: string
}): Promise<CommsResult<{ campaignId: string; status: string }>> {
  const campaign = await prisma.communicationCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
  })
  if (!campaign) return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' }
  if (campaign.status === 'ENQUEUED') {
    return { ok: false, code: 'CONFLICT', message: 'Enqueued campaigns must be cancelled per intent' }
  }
  await prisma.$transaction([
    prisma.communicationCampaignApproval.updateMany({
      where: { campaignId: campaign.id, status: { in: ['PENDING', 'APPROVED'] } },
      data: { status: 'REVOKED' },
    }),
    prisma.communicationCampaign.update({ where: { id: campaign.id }, data: { status: 'CANCELLED' } }),
  ])
  return { ok: true, value: { campaignId: campaign.id, status: 'CANCELLED' } }
}

export type CampaignDispatchRecipientOutcome = {
  crmContactId: string
  intentId?: string
  intentStatus?: string
  skippedReason?: string
}

/**
 * Enqueue stub: prepares one CommunicationIntent per audience contact from the approved revision.
 * No provider send happens here; every intent still passes consent/suppression/sender/wallet gates at
 * intent dispatch. The campaign approval row (DB evidence bound to the content hash) is recorded as the
 * human approval on each prepared intent that is waiting for one.
 */
export async function dispatchCommunicationCampaign(input: {
  customerAccountId: string
  actorUserId: string
  campaignId: string
}): Promise<
  CommsResult<{
    campaignId: string
    status: string
    intents: CampaignDispatchRecipientOutcome[]
  }>
> {
  const campaign = await prisma.communicationCampaign.findFirst({
    where: { id: input.campaignId, customerAccountId: input.customerAccountId },
  })
  if (!campaign) return { ok: false, code: 'NOT_FOUND', message: 'Campaign not found' }
  if (campaign.status !== 'APPROVED' && campaign.status !== 'ENQUEUED') {
    return { ok: false, code: 'FORBIDDEN', message: 'Campaign must be approved before dispatch' }
  }
  if (!campaign.approvedRevisionId || campaign.approvedRevisionId !== campaign.activeRevisionId) {
    return { ok: false, code: 'FORBIDDEN', message: 'Approved revision does not match the active revision' }
  }

  const revision = await prisma.communicationCampaignRevision.findFirst({
    where: { id: campaign.approvedRevisionId, campaignId: campaign.id },
  })
  const approval = await prisma.communicationCampaignApproval.findFirst({
    where: { campaignId: campaign.id, revisionId: campaign.approvedRevisionId, status: 'APPROVED' },
    orderBy: { decidedAt: 'desc' },
  })
  if (!revision || !approval) {
    return { ok: false, code: 'FORBIDDEN', message: 'Approval evidence not found for approved revision' }
  }
  if (approval.contentHash !== revision.contentHash) {
    return { ok: false, code: 'FORBIDDEN', message: 'Approval content hash does not match the revision' }
  }
  if (approval.expiresAt <= new Date()) {
    return { ok: false, code: 'FORBIDDEN', message: 'Campaign approval expired' }
  }

  const audience = (revision.audienceContactIds as string[]) ?? []
  const identityType = campaign.channel === 'EMAIL' ? 'EMAIL' : 'PHONE'
  const outcomes: CampaignDispatchRecipientOutcome[] = []

  for (const contactId of audience) {
    const identity = await prisma.crmContactChannelIdentity.findFirst({
      where: {
        customerAccountId: input.customerAccountId,
        contactId,
        identityType,
      },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
      select: { normalizedValue: true },
    })
    if (!identity) {
      outcomes.push({ crmContactId: contactId, skippedReason: 'NO_CHANNEL_IDENTITY' })
      continue
    }
    const recipientAddress =
      campaign.channel === 'EMAIL' ? normalizeEmail(identity.normalizedValue) : normalizePhone(identity.normalizedValue)

    const prepared = await prepareCommunicationIntent({
      customerAccountId: input.customerAccountId,
      actorUserId: input.actorUserId,
      channel: campaign.channel,
      purpose: campaign.purpose,
      senderIdentityId: revision.senderIdentityId ?? undefined,
      recipientAddress,
      crmContactId: contactId,
      contentVersion: revision.contentVersion,
      policyVersion: approval.policyVersion,
      idempotencyKey: `campaign:${campaign.id}:rev:${revision.id}:contact:${contactId}`,
      managedSiteId: campaign.managedSiteId ?? undefined,
    })
    if (!prepared.ok) {
      outcomes.push({ crmContactId: contactId, skippedReason: prepared.code })
      continue
    }

    let intentStatus = prepared.value.status
    if (intentStatus === 'PENDING_APPROVAL' || intentStatus === 'DRAFT') {
      const hasApproval = await prisma.communicationApproval.findFirst({
        where: { intentId: prepared.value.intentId, customerAccountId: input.customerAccountId, decision: 'APPROVED' },
        select: { id: true },
      })
      if (!hasApproval) {
        await prisma.communicationApproval.create({
          data: {
            intentId: prepared.value.intentId,
            customerAccountId: input.customerAccountId,
            approverUserId: approval.approverUserId,
            decision: 'APPROVED',
            reason: `campaign_approval:${approval.id}`,
          },
        })
      }
      await prisma.communicationIntent.updateMany({
        where: {
          id: prepared.value.intentId,
          customerAccountId: input.customerAccountId,
          status: { in: ['PENDING_APPROVAL', 'DRAFT'] },
        },
        data: { status: 'APPROVED' },
      })
      intentStatus = 'APPROVED'
    }
    outcomes.push({ crmContactId: contactId, intentId: prepared.value.intentId, intentStatus })
  }

  const enqueued = outcomes.filter((o) => o.intentId).length
  const status = enqueued > 0 ? 'ENQUEUED' : 'APPROVED'
  await prisma.communicationCampaign.update({
    where: { id: campaign.id },
    data: { status, errorCode: enqueued > 0 ? null : 'NO_ELIGIBLE_RECIPIENTS' },
  })

  return { ok: true, value: { campaignId: campaign.id, status, intents: outcomes } }
}