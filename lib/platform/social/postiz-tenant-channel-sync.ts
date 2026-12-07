import { prisma } from '@/lib/db'
import { isPostizApiEnabled } from '@/config/social-marketing'
import {
  assertExternalIntegrationInTenantBoundaryPrisma,
  resolvePostizTenantBoundaryFromPrisma,
} from '@/lib/platform/social/postiz-isolation-prisma'
import { createPostizSocialPublisherForCustomer } from '@/lib/platform/social/postiz-tenant-publisher'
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
  /** Test-only: resolve workspace secret without production env gates. */
  ignoreEnvGates?: boolean
}): Promise<SocialResult<PostizChannelSyncRow[]>> {
  if (!isPostizApiEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'POSTIZ_API_ENABLED is false' }
  }

  const tenantPublisher = await createPostizSocialPublisherForCustomer({
    customerAccountId: input.customerAccountId,
    ignoreEnvGates: input.ignoreEnvGates,
  })
  if (!tenantPublisher.ok) {
    return {
      ok: false,
      code: tenantPublisher.code,
      message: tenantPublisher.message ?? 'Tenant Postiz publisher could not be created',
    }
  }

  const boundary = tenantPublisher.value.boundary
  if (!boundary) {
    return {
      ok: false,
      code: 'WORKSPACE_ISOLATION_REQUIRED',
      message: 'Tenant Postiz workspace boundary could not be established',
    }
  }
  if (boundary.workspaceMappingId !== tenantPublisher.value.workspaceMappingId) {
    return {
      ok: false,
      code: 'WORKSPACE_ISOLATION_REQUIRED',
      message: 'Ambiguous Postiz workspace mapping for customer account',
    }
  }

  const integrations = await tenantPublisher.value.publisher.listIntegrations()
  if (!integrations.ok) {
    return { ok: false, code: 'FORBIDDEN', message: integrations.message ?? 'Postiz channel discovery failed' }
  }

  const rows: PostizChannelSyncRow[] = []
  for (const row of integrations.value) {
    const sibling = await prisma.businessSocialConnection.findFirst({
      where: {
        externalChannelRef: row.id,
        connectionState: 'CONNECTED',
        revokedAt: null,
        customerAccountId: { not: input.customerAccountId },
      },
      select: { id: true },
    })
    if (sibling) continue

    const allowed = assertExternalIntegrationInTenantBoundaryPrisma(boundary, row.id)
    if (!allowed.ok) continue

    rows.push({
      externalIntegrationId: row.id,
      name: row.name,
      providerIdentifier: row.providerIdentifier,
    })
  }

  return { ok: true, value: rows }
}