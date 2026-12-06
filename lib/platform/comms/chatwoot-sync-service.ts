import type { CommsConversationStatus } from '@prisma/client'
import { isChatwootApiEnabled } from '@/config/comms-backend'
import { prisma } from '@/lib/db'
import type { CommsResult } from '@/lib/platform/comms/types'
import { createChatwootConversationProvider } from '@/lib/platform/providers/chatwoot-conversation'
import type { ChatwootHttpTransport } from '@/lib/platform/providers/chatwoot-http'
import type { ProviderAuthContext } from '@/lib/platform/providers/types'

export const CHATWOOT_SYNC_MAX_CONVERSATIONS = 100

/** Env handles are limited to Chatwoot variables so a stored ref cannot read unrelated secrets. */
const ENV_HANDLE_NAME = /^CHATWOOT_[A-Z0-9_]+$/

export function resolveChatwootApiTokenFromRef(credentialSecretRef: string | null): string | null {
  const ref = credentialSecretRef?.trim()
  if (ref?.startsWith('env:')) {
    const name = ref.slice('env:'.length)
    if (!ENV_HANDLE_NAME.test(name)) return null
    return process.env[name]?.trim() || null
  }
  if (ref) return null
  return process.env.CHATWOOT_API_ACCESS_TOKEN?.trim() || null
}

function mapConversationStatus(raw: string): CommsConversationStatus {
  switch (raw.toLowerCase()) {
    case 'pending':
      return 'PENDING'
    case 'resolved':
      return 'RESOLVED'
    case 'snoozed':
      return 'SNOOZED'
    default:
      return 'OPEN'
  }
}

export type ChatwootSyncOutcome = {
  syncedAt: string
  inboxesSynced: number
  inboxesSkippedUnauthorized: number
  conversationsSynced: number
  conversationsSkippedUnauthorizedInbox: number
}

/**
 * Pull-sync of inbox and conversation metadata for one CustomerAccount (read-only toward Chatwoot).
 * Only inboxes in the tenant mapping's authorizedInboxIds are persisted; everything else is skipped and counted.
 */
export async function syncChatwootForAccount(input: {
  customerAccountId: string
  actorUserId: string
  /** Injected in tests; defaults to the fetch transport against CHATWOOT_BASE_URL. */
  transport?: ChatwootHttpTransport
  baseUrl?: string
}): Promise<CommsResult<ChatwootSyncOutcome>> {
  if (!isChatwootApiEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'CHATWOOT_API_ENABLED is false' }
  }

  const mapping = await prisma.chatwootTenantMapping.findFirst({
    where: { customerAccountId: input.customerAccountId, revokedAt: null },
    orderBy: { updatedAt: 'desc' },
  })
  if (!mapping || mapping.verificationState === 'REVOKED') {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Chatwoot tenant mapping not configured for account' }
  }

  const baseUrl = input.baseUrl ?? process.env.CHATWOOT_BASE_URL?.trim()
  if (!baseUrl && !input.transport) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'CHATWOOT_BASE_URL is not configured' }
  }
  const token = resolveChatwootApiTokenFromRef(mapping.credentialSecretRef)
  if (!token) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Chatwoot API credentials not configured' }
  }

  const authorizedInboxIds = new Set(
    (Array.isArray(mapping.authorizedInboxIds) ? mapping.authorizedInboxIds : []).map((id) => String(id)),
  )

  const provider = createChatwootConversationProvider({
    baseUrl: baseUrl ?? 'http://localhost',
    transport: input.transport,
    resolveApiAccessToken: async () => token,
    resolveExternalAccountId: async () => mapping.externalAccountId,
  })
  const context: ProviderAuthContext = {
    customerAccountId: input.customerAccountId,
    actorId: input.actorUserId,
    actorType: 'USER',
    requestId: `chatwoot-sync:${mapping.id}`,
    idempotencyKey: `chatwoot-sync:${mapping.id}:${Date.now()}`,
  }

  const inboxes = await provider.listInboxes(context)
  if (!inboxes.ok) {
    return {
      ok: false,
      code: inboxes.code === 'NOT_CONFIGURED' ? 'NOT_CONFIGURED' : 'FORBIDDEN',
      message: inboxes.message,
    }
  }

  const now = new Date()
  const syncedInboxChannels = new Map<string, string>()
  let inboxesSkippedUnauthorized = 0
  for (const inbox of inboxes.value) {
    if (!authorizedInboxIds.has(inbox.id)) {
      inboxesSkippedUnauthorized += 1
      continue
    }
    await prisma.chatwootInboxMapping.upsert({
      where: {
        tenantMappingId_externalInboxId: { tenantMappingId: mapping.id, externalInboxId: inbox.id },
      },
      create: {
        customerAccountId: input.customerAccountId,
        tenantMappingId: mapping.id,
        externalInboxId: inbox.id,
        channelType: inbox.channelType,
        verificationState: 'VERIFIED',
      },
      update: { channelType: inbox.channelType, verificationState: 'VERIFIED' },
    })
    syncedInboxChannels.set(inbox.id, inbox.channelType)
  }

  let conversationsSynced = 0
  let conversationsSkippedUnauthorizedInbox = 0
  if (syncedInboxChannels.size > 0) {
    const conversations = await provider.listConversations(context)
    if (conversations.ok) {
      for (const conversation of conversations.value.slice(0, CHATWOOT_SYNC_MAX_CONVERSATIONS)) {
        const channel = syncedInboxChannels.get(conversation.inboxId)
        if (channel === undefined) {
          conversationsSkippedUnauthorizedInbox += 1
          continue
        }
        const status = mapConversationStatus(conversation.status)
        await prisma.chatwootConversationMapping.upsert({
          where: {
            customerAccountId_externalConversationId: {
              customerAccountId: input.customerAccountId,
              externalConversationId: conversation.id,
            },
          },
          create: {
            customerAccountId: input.customerAccountId,
            tenantMappingId: mapping.id,
            externalConversationId: conversation.id,
            externalInboxId: conversation.inboxId,
            channel,
            webxxlStatus: status,
            assignedUserRef: conversation.assigneeId ?? null,
            lastSyncAt: now,
            coverageState: 'SYNCED',
          },
          update: {
            webxxlStatus: status,
            assignedUserRef: conversation.assigneeId ?? null,
            lastSyncAt: now,
            coverageState: 'SYNCED',
            syncError: null,
          },
        })
        conversationsSynced += 1
      }
    }
  }

  await prisma.chatwootTenantMapping.update({
    where: { id: mapping.id },
    data: {
      lastVerifiedAt: now,
      ...(syncedInboxChannels.size > 0 ? { verificationState: 'VERIFIED' as const } : {}),
    },
  })
  await prisma.communicationAuditEvent.create({
    data: {
      customerAccountId: input.customerAccountId,
      actorUserId: input.actorUserId,
      operation: 'chatwoot.sync',
      resourceRef: mapping.id,
      detail: {
        inboxesSynced: syncedInboxChannels.size,
        inboxesSkippedUnauthorized,
        conversationsSynced,
        conversationsSkippedUnauthorizedInbox,
      },
    },
  })

  return {
    ok: true,
    value: {
      syncedAt: now.toISOString(),
      inboxesSynced: syncedInboxChannels.size,
      inboxesSkippedUnauthorized,
      conversationsSynced,
      conversationsSkippedUnauthorizedInbox,
    },
  }
}
