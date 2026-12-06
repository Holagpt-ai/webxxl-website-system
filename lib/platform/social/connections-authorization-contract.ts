import {
  isPostizApiEnabled,
  isPostizLivePublishingEnabled,
  isSocialExecutionGatesEnabled,
  isSocialMarketingEnabled,
  isSocialOAuthConnectEnabled,
} from '@/config/social-marketing'
import type { BusinessSocialConnection, SocialChannelConnectionState } from '@prisma/client'

export type SocialConnectionAuthorizationRow = {
  connectionId: string
  platform: string
  displayName: string
  connectionState: SocialChannelConnectionState
  oauthConnectAvailable: boolean
  authorizationState: 'CONNECTED' | 'PENDING' | 'REVOKED' | 'UNAVAILABLE'
  dispatchAllowed: false
  blockReason?: string
}

export type SocialConnectionsAuthorizationContract = {
  assessedAt: string
  moduleEnabled: boolean
  executionGatesEnabled: boolean
  livePublishingEnabled: boolean
  postizApiEnabled: boolean
  oauthConnectEnabled: boolean
  oauthConnectDeferredReason: string
  oauthStartPath: '/api/v1/social/connections/oauth/start'
  providerReadinessPath: '/api/v1/social/provider-readiness'
  rows: SocialConnectionAuthorizationRow[]
}

function authorizationState(state: SocialChannelConnectionState): SocialConnectionAuthorizationRow['authorizationState'] {
  if (state === 'CONNECTED') return 'CONNECTED'
  if (state === 'REVOKED' || state === 'EXPIRED') return 'REVOKED'
  if (state === 'NOT_CONNECTED' || state === 'PENDING_AUTHORIZATION') return 'PENDING'
  return 'UNAVAILABLE'
}

function blockReason(state: SocialChannelConnectionState): string | undefined {
  if (state === 'REVOKED' || state === 'EXPIRED') return 'CHANNEL_REVOKED'
  if (state !== 'CONNECTED') return 'CHANNEL_NOT_CONNECTED'
  if (!isSocialExecutionGatesEnabled()) return 'EXECUTION_GATES_DISABLED'
  if (!isPostizApiEnabled()) return 'POSTIZ_API_DISABLED'
  if (!isPostizLivePublishingEnabled()) return 'LIVE_PUBLISHING_DISABLED'
  return 'OWNER_ACTIVATION_REQUIRED'
}

export function buildSocialConnectionsAuthorizationContract(
  connections: BusinessSocialConnection[],
): SocialConnectionsAuthorizationContract {
  const moduleEnabled = isSocialMarketingEnabled()
  const oauthConnectEnabled = isSocialOAuthConnectEnabled()
  const rows: SocialConnectionAuthorizationRow[] = connections.map((row) => {
    const authState = authorizationState(row.connectionState)
    const reason = blockReason(row.connectionState)
    return {
      connectionId: row.id,
      platform: row.platform,
      displayName: row.displayName,
      connectionState: row.connectionState,
      oauthConnectAvailable: oauthConnectEnabled && isPostizApiEnabled() && authState !== 'CONNECTED',
      authorizationState: authState,
      dispatchAllowed: false,
      blockReason: authState === 'CONNECTED' ? reason : reason,
    }
  })

  return {
    assessedAt: new Date().toISOString(),
    moduleEnabled,
    executionGatesEnabled: isSocialExecutionGatesEnabled(),
    livePublishingEnabled: isPostizLivePublishingEnabled(),
    postizApiEnabled: isPostizApiEnabled(),
    oauthConnectEnabled,
    oauthConnectDeferredReason: oauthConnectEnabled
      ? 'OAuth start available when POSTIZ_API_ENABLED and workspace mapping exist.'
      : 'Set SOCIAL_OAUTH_CONNECT_ENABLED=true after owner authorizes external connect.',
    oauthStartPath: '/api/v1/social/connections/oauth/start',
    providerReadinessPath: '/api/v1/social/provider-readiness',
    rows,
  }
}