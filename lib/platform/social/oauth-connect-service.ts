import { isPostizApiEnabled, isSocialMarketingEnabled, isSocialOAuthConnectEnabled } from '@/config/social-marketing'
import { prisma } from '@/lib/db'
import { createSignedOAuthState, verifySignedOAuthState } from '@/lib/platform/oauth/signed-state'
import type { SocialResult } from '@/lib/platform/social/types'

const OAUTH_PURPOSE = 'social_postiz_connect'

export async function startSocialOAuthConnect(input: {
  customerAccountId: string
  actorUserId: string
  managedSiteId?: string
  platform: string
  returnPath?: string
}): Promise<SocialResult<{ state: string; authorizeUrl: string }>> {
  if (!isSocialMarketingEnabled()) {
    return { ok: false, code: 'SOCIAL_MARKETING_DISABLED', message: 'Marketing Studio disabled' }
  }
  if (!isSocialOAuthConnectEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SOCIAL_OAUTH_CONNECT_ENABLED is false' }
  }
  if (!isPostizApiEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'POSTIZ_API_ENABLED is false' }
  }

  const signed = createSignedOAuthState({
    purpose: OAUTH_PURPOSE,
    customerAccountId: input.customerAccountId,
    actorUserId: input.actorUserId,
    managedSiteId: input.managedSiteId,
    channelPlatform: input.platform,
  })
  if (!signed.ok) return signed

  const base = process.env.POSTIZ_OAUTH_CONNECT_BASE_URL?.trim() || process.env.NEXT_PUBLIC_SCHEDULER_URL?.trim()
  if (!base) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'POSTIZ_OAUTH_CONNECT_BASE_URL or NEXT_PUBLIC_SCHEDULER_URL required',
    }
  }
  const returnUrl = new URL('/api/v1/social/connections/oauth/callback', process.env.AUTH_URL || 'http://localhost:3000')
  returnUrl.searchParams.set('returnPath', input.returnPath || '/dashboard/marketing')
  const authorize = new URL('/integrations/create', base.replace(/\/$/, ''))
  authorize.searchParams.set('state', signed.state)
  authorize.searchParams.set('platform', input.platform)
  authorize.searchParams.set('redirect_uri', returnUrl.toString())

  return { ok: true, value: { state: signed.state, authorizeUrl: authorize.toString() } }
}

export async function completeSocialOAuthCallback(input: {
  state: string
  externalIntegrationId: string
  displayName: string
  platform: string
  managedSiteId?: string
}): Promise<SocialResult<{ connectionId: string }>> {
  const verified = verifySignedOAuthState(input.state, OAUTH_PURPOSE)
  if (!verified.ok) return verified

  if (!isSocialOAuthConnectEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SOCIAL_OAUTH_CONNECT_ENABLED is false' }
  }

  const { customerAccountId, managedSiteId: stateSiteId } = verified.payload
  const managedSiteId = input.managedSiteId || stateSiteId

  const workspace = await prisma.socialProviderWorkspaceMapping.findFirst({
    where: { customerAccountId, providerKey: 'postiz' },
    orderBy: { updatedAt: 'desc' },
  })
  if (!workspace) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'Postiz workspace mapping required before channel connect',
    }
  }

  const connection = await prisma.businessSocialConnection.upsert({
    where: {
      customerAccountId_externalChannelRef: {
        customerAccountId,
        externalChannelRef: input.externalIntegrationId,
      },
    },
    create: {
      customerAccountId,
      managedSiteId: managedSiteId ?? null,
      workspaceMappingId: workspace.id,
      providerKey: 'postiz',
      platform: input.platform,
      externalChannelRef: input.externalIntegrationId,
      displayName: input.displayName,
      connectionState: 'CONNECTED',
      lastVerifiedAt: new Date(),
      secretRef: `postiz:integration:${input.externalIntegrationId}`,
    },
    update: {
      displayName: input.displayName,
      connectionState: 'CONNECTED',
      revokedAt: null,
      lastVerifiedAt: new Date(),
    },
  })

  return { ok: true, value: { connectionId: connection.id } }
}

export async function revokeSocialConnection(input: {
  customerAccountId: string
  connectionId: string
}): Promise<SocialResult<{ connectionId: string }>> {
  const row = await prisma.businessSocialConnection.findFirst({
    where: { id: input.connectionId, customerAccountId: input.customerAccountId },
  })
  if (!row) return { ok: false, code: 'NOT_FOUND', message: 'Connection not found' }
  await prisma.businessSocialConnection.update({
    where: { id: row.id },
    data: { connectionState: 'REVOKED', revokedAt: new Date() },
  })
  return { ok: true, value: { connectionId: row.id } }
}