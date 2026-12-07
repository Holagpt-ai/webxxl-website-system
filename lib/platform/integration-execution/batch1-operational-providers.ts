import { prisma } from '@/lib/db'
import { buildChatwootIntegrationReadiness } from '@/lib/platform/comms/chatwoot-readiness-service'
import { buildMessagingProviderReadiness } from '@/lib/platform/comms/messaging-provider-readiness'
import { buildPostizProviderReadiness } from '@/lib/platform/social/postiz-provider-readiness'

export const BATCH1_OPERATIONAL_PROVIDER_KEYS = ['postiz', 'chatwoot', 'twilio', 'resend'] as const

export type Batch1OperationalProviderSummary = {
  batch: 'BATCH1_EXISTING_PROVIDERS_OPERATIONAL'
  customerAccountId: string
  assessedAt: string
  providers: (typeof BATCH1_OPERATIONAL_PROVIDER_KEYS)[number][]
  postiz: Awaited<ReturnType<typeof buildPostizProviderReadiness>>
  chatwoot: Awaited<ReturnType<typeof buildChatwootIntegrationReadiness>>
  messaging: Awaited<ReturnType<typeof buildMessagingProviderReadiness>>
  pendingOperationalWork: {
    socialPublicationsReconciliationRequired: number
    commsDispatchReconciliationRequired: number
  }
  operationalHttp: {
    postizChannelDiscover: 'POST /api/v1/social/channels/discover'
    postizPublicationReconcile: 'POST /api/v1/social/publications/{id}/reconcile'
    chatwootAccountSync: 'POST /api/v1/communications/connections/sync'
    commsProviderReadiness: 'GET /api/v1/communications/provider-readiness'
    socialProviderReadiness: 'GET /api/v1/social/provider-readiness'
    dispatchDeliveryReconcile: 'POST /api/v1/communications/dispatch-attempts/{id}/delivery-reconcile'
    batch1OperationalSummary: 'GET /api/v1/integrations/batch1-operational/summary'
  }
  liveEgressBlocked: true
}

export async function buildBatch1OperationalProviderSummary(
  customerAccountId: string,
): Promise<Batch1OperationalProviderSummary> {
  const assessedAt = new Date().toISOString()
  const [postiz, chatwoot, messaging, socialPending, commsPending] = await Promise.all([
    buildPostizProviderReadiness(customerAccountId),
    buildChatwootIntegrationReadiness(customerAccountId),
    buildMessagingProviderReadiness(customerAccountId),
    prisma.socialPublication.count({
      where: { customerAccountId, status: 'RECONCILIATION_REQUIRED' },
    }),
    prisma.communicationDispatchAttempt.count({
      where: {
        customerAccountId,
        status: 'RECONCILIATION_REQUIRED',
        providerKey: { in: ['twilio', 'resend'] },
      },
    }),
  ])

  return {
    batch: 'BATCH1_EXISTING_PROVIDERS_OPERATIONAL',
    customerAccountId,
    assessedAt,
    providers: [...BATCH1_OPERATIONAL_PROVIDER_KEYS],
    postiz,
    chatwoot,
    messaging,
    pendingOperationalWork: {
      socialPublicationsReconciliationRequired: socialPending,
      commsDispatchReconciliationRequired: commsPending,
    },
    operationalHttp: {
      postizChannelDiscover: 'POST /api/v1/social/channels/discover',
      postizPublicationReconcile: 'POST /api/v1/social/publications/{id}/reconcile',
      chatwootAccountSync: 'POST /api/v1/communications/connections/sync',
      commsProviderReadiness: 'GET /api/v1/communications/provider-readiness',
      socialProviderReadiness: 'GET /api/v1/social/provider-readiness',
      dispatchDeliveryReconcile: 'POST /api/v1/communications/dispatch-attempts/{id}/delivery-reconcile',
      batch1OperationalSummary: 'GET /api/v1/integrations/batch1-operational/summary',
    },
    liveEgressBlocked: true,
  }
}