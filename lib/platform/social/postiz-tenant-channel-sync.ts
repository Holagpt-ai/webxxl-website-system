import { isPostizApiEnabled } from '@/config/social-marketing'
import { createPostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import type { SocialResult } from '@/lib/platform/social/types'

export type PostizChannelSyncRow = {
  externalIntegrationId: string
  name: string
  providerIdentifier: string
}

/**
 * Tenant-scoped Postiz channel discovery (read-only). Does not publish or schedule content.
 */
export async function discoverPostizChannelsForAccount(input: {
  customerAccountId: string
}): Promise<SocialResult<PostizChannelSyncRow[]>> {
  if (!isPostizApiEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'POSTIZ_API_ENABLED is false' }
  }
  const publisher = createPostizSocialPublisher()
  const integrations = await publisher.listIntegrations()
  if (!integrations.ok) {
    return { ok: false, code: 'FORBIDDEN', message: integrations.message ?? 'Postiz channel discovery failed' }
  }
  void input.customerAccountId
  return {
    ok: true,
    value: integrations.value.map((row) => ({
      externalIntegrationId: row.id,
      name: row.name,
      providerIdentifier: row.providerIdentifier,
    })),
  }
}