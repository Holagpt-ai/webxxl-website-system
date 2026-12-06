import { isPostizApiEnabled, isSocialMarketingEnabled, isSocialOAuthConnectEnabled } from '@/config/social-marketing'
import { prisma } from '@/lib/db'
import { verifyAndConsumeSignedOAuthState } from '@/lib/platform/oauth/oauth-state-store'
import { resolveSafeReturnPath } from '@/lib/platform/oauth/safe-return-path'
import { createSignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { createPostizSocialPublisher, type PostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import { requireManagedSiteInAccount } from '@/lib/platform/seo/site-scope'
import type { SocialResult } from '@/lib/platform/social/types'

const OAUTH_PURPOSE = 'social_postiz_connect'

function defaultPublisher(): PostizSocialPublisher {
  return createPostizSocialPublisher()
}

async function verifyPostizIntegrationOwnership(input: {
  publisher: PostizSocialPublisher
  externalIntegrationId: string
  platform: string
}): Promise<SocialResult<{ displayName: string; platform: string }>> {
  const listed = await input.publisher.listIntegrations()
  if (!listed.ok) return listed
  const match = listed.value.find(
    (row) => row.id === input.externalIntegrationId && row.providerIdentifier === input.platform,
  )
  if (!match) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: 'Integration not found in Postiz workspace or platform mismatch',
    }
  }
  return { ok: true, value: { displayName: match.name, platform: match.providerIdentifier } }
}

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

  if (input.managedSiteId) {
    const site = await requireManagedSiteInAccount({
      siteId: input.managedSiteId,
      customerAccountId: input.customerAccountId,
    })
    if (!site.ok) return site
  }

  const signed = createSignedOAuthState({
    purpose: OAUTH_PURPOSE,
    customerAccountId: input.customerAccountId,
    actorUserId: input.actorUserId,
    managedSiteId: input.managedSiteId,
    channelPlatform: input.platform,
    returnPath: resolveSafeReturnPath(input.returnPath, '/dashboard/marketing'),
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
  const authorize = new URL('/integrations/create', base.replace(/\/$/, ''))
  authorize.searchParams.set('state', signed.state)
  authorize.searchParams.set('platform', input.platform)
  authorize.searchParams.set('redirect_uri', returnUrl.toString())

  return { ok: true, value: { state: signed.state, authorizeUrl: authorize.toString() } }
}

export async function completeSocialOAuthCallback(input: {
  state: string
  externalIntegrationId: string
  sessionCustomerAccountId: string
  sessionUserId: string
  publisher?: PostizSocialPublisher
}): Promise<SocialResult<{ connectionId: string; returnPath: string }>> {
  const verified = await verifyAndConsumeSignedOAuthState(input.state, OAUTH_PURPOSE)
  if (!verified.ok) return verified

  if (!isSocialOAuthConnectEnabled()) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'SOCIAL_OAUTH_CONNECT_ENABLED is false' }
  }

  const {
    customerAccountId,
    actorUserId,
    managedSiteId,
    channelPlatform,
    returnPath,
  } = verified.payload

  if (
    customerAccountId !== input.sessionCustomerAccountId ||
    actorUserId !== input.sessionUserId ||
    !channelPlatform
  ) {
    return { ok: false, code: 'FORBIDDEN', message: 'OAuth state does not match the initiating session' }
  }

  if (managedSiteId) {
    const site = await requireManagedSiteInAccount({ siteId: managedSiteId, customerAccountId })
    if (!site.ok) return site
  }

  const publisher = input.publisher ?? defaultPublisher()
  const trusted = await verifyPostizIntegrationOwnership({
    publisher,
    externalIntegrationId: input.externalIntegrationId,
    platform: channelPlatform,
  })
  if (!trusted.ok) return trusted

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

  const existingForTenant = await prisma.businessSocialConnection.findFirst({
    where: {
      customerAccountId,
      externalChannelRef: input.externalIntegrationId,
    },
  })
  if (existingForTenant && existingForTenant.connectionState === 'CONNECTED' && existingForTenant.revokedAt === null) {
    return { ok: true, value: { connectionId: existingForTenant.id, returnPath: resolveSafeReturnPath(returnPath) } }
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
      platform: trusted.value.platform,
      externalChannelRef: input.externalIntegrationId,
      displayName: trusted.value.displayName,
      connectionState: 'CONNECTED',
      lastVerifiedAt: new Date(),
      secretRef: `postiz:integration:${input.externalIntegrationId}`,
    },
    update: {
      managedSiteId: managedSiteId ?? null,
      displayName: trusted.value.displayName,
      platform: trusted.value.platform,
      connectionState: 'CONNECTED',
      revokedAt: null,
      lastVerifiedAt: new Date(),
    },
  })

  return {
    ok: true,
    value: { connectionId: connection.id, returnPath: resolveSafeReturnPath(returnPath) },
  }
}

export async function revokeSocialConnection(input: {
  customerAccountId: string
  connectionId: string
  actorUserId: string
}): Promise<SocialResult<{ connectionId: string }>> {
  const row = await prisma.businessSocialConnection.findFirst({
    where: { id: input.connectionId, customerAccountId: input.customerAccountId },
  })
  if (!row) return { ok: false, code: 'NOT_FOUND', message: 'Connection not found' }
  if (row.connectionState === 'REVOKED') {
    return { ok: true, value: { connectionId: row.id } }
  }
  await prisma.businessSocialConnection.update({
    where: { id: row.id },
    data: { connectionState: 'REVOKED', revokedAt: new Date() },
  })
  return { ok: true, value: { connectionId: row.id } }
}