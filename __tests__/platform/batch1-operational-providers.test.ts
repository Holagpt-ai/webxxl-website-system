import { afterEach, describe, expect, it, vi } from 'vitest'

const hoisted = vi.hoisted(() => ({
  socialPublicationCount: vi.fn().mockResolvedValue(0),
  dispatchCount: vi.fn().mockResolvedValue(0),
  dispatchFind: vi.fn(),
  dispatchUpdate: vi.fn().mockResolvedValue({ count: 1 }),
  senderFind: vi.fn(),
  dispatchAttemptFind: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
  prisma: {
    socialPublication: { count: hoisted.socialPublicationCount },
    communicationDispatchAttempt: {
      count: hoisted.dispatchCount,
      findFirst: hoisted.dispatchFind,
      updateMany: hoisted.dispatchUpdate,
    },
    senderIdentity: { findFirst: hoisted.senderFind, findMany: vi.fn().mockResolvedValue([]) },
    businessSocialConnection: { findFirst: vi.fn().mockResolvedValue(null), findMany: vi.fn().mockResolvedValue([]) },
    postizWorkspaceMapping: { findFirst: vi.fn().mockResolvedValue(null) },
    chatwootTenantMapping: { findFirst: vi.fn().mockResolvedValue(null) },
    chatwootConversationMapping: { count: vi.fn().mockResolvedValue(0) },
  },
}))

import { applyCommsDispatchDeliveryReconcile } from '@/lib/platform/comms/dispatch-delivery-reconcile-apply'
import {
  BATCH1_OPERATIONAL_PROVIDER_KEYS,
  buildBatch1OperationalProviderSummary,
} from '@/lib/platform/integration-execution/batch1-operational-providers'
import {
  FUTURE_INCLUSION_ACTIVATION_MANIFEST,
  INTEGRATION_ACTIVATION_MANIFEST,
} from '@/lib/platform/integration-execution/activation-manifest'
import { INTEGRATION_SCOPE } from '@/lib/platform/integration-execution/scope-completion'

describe('Batch 1 — existing providers operational backend', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('records seven owner-approved future inclusions', () => {
    expect(FUTURE_INCLUSION_ACTIVATION_MANIFEST).toHaveLength(7)
    expect(INTEGRATION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Domain registration'))).toBe(
      false,
    )
    expect(
      FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Domain registration')),
    ).toBe(true)
    expect(
      FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Google Analytics 4')),
    ).toBe(true)
    expect(FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('keyword rank'))).toBe(
      true,
    )
  })

  it('scopes batch1 operational surfaces in integration scope ledger', () => {
    expect(INTEGRATION_SCOPE.batch1OperationalProviders.summaryHttp).toBe('IMPLEMENTED_SOURCE')
    expect(BATCH1_OPERATIONAL_PROVIDER_KEYS).toEqual(['postiz', 'chatwoot', 'twilio', 'resend'])
  })

  it('builds tenant-scoped operational summary with pending counters', async () => {
    vi.stubEnv('COMMS_BACKEND_ENABLED', 'true')
    vi.stubEnv('COMMS_INTEGRATION_GATES_ENABLED', 'true')
    vi.stubEnv('SOCIAL_MARKETING_ENABLED', 'true')
    vi.stubEnv('SOCIAL_EXECUTION_GATES_ENABLED', 'true')
    hoisted.socialPublicationCount.mockResolvedValueOnce(2)
    hoisted.dispatchCount.mockResolvedValueOnce(1)

    const summary = await buildBatch1OperationalProviderSummary('acct_batch1')
    expect(summary.batch).toBe('BATCH1_EXISTING_PROVIDERS_OPERATIONAL')
    expect(summary.customerAccountId).toBe('acct_batch1')
    expect(summary.pendingOperationalWork.socialPublicationsReconciliationRequired).toBe(2)
    expect(summary.pendingOperationalWork.commsDispatchReconciliationRequired).toBe(1)
    expect(summary.operationalHttp.dispatchDeliveryReconcile).toContain('delivery-reconcile')
    expect(summary.liveEgressBlocked).toBe(true)
  })

  it('persists dispatch delivery reconcile when provider status is definitive', async () => {
    vi.stubEnv('TWILIO_ADAPTER_ENABLED', '1')
    vi.stubEnv('SMS_SEND_ENABLED', '0')
    vi.stubEnv('WALLET_PROVIDER_MOCK_TRANSPORT_ENABLED', 'true')
    hoisted.dispatchFind
      .mockResolvedValueOnce({
        id: 'att_1',
        customerAccountId: 'acct',
        status: 'ACCEPTED_BY_PROVIDER',
        providerKey: 'twilio',
        providerMessageRef: 'SM123',
        intent: { channel: 'SMS', senderIdentityId: 'sender_1', customerAccountId: 'acct' },
      })
      .mockResolvedValueOnce({
        status: 'ACCEPTED_BY_PROVIDER',
        detail: { reservationId: 'res_1' },
        updatedAt: new Date('2026-01-03T00:00:00.000Z'),
      })
    hoisted.senderFind.mockResolvedValue({
      id: 'sender_1',
      customerAccountId: 'acct',
      channel: 'SMS',
      providerKey: 'twilio',
      revokedAt: null,
    })

    const smsTransport = {
      getJson: async () => ({ status: 200, json: { status: 'delivered' } }),
      postJson: async () => ({ status: 501, json: {} }),
    }

    const result = await applyCommsDispatchDeliveryReconcile(
      {
        customerAccountId: 'acct',
        dispatchAttemptId: 'att_1',
        actorUserId: 'user_1',
      },
      { transports: { sms: smsTransport } },
    )

    expect(result.ok).toBe(true)
    if (result.ok) {
      expect(result.value.providerKey).toBe('twilio')
      expect(result.value.persisted).toBe(true)
      expect(result.value.localStatusAfter).toBe('DELIVERED')
      expect(result.value.statusTransitionApplied).toBe(true)
    }
    expect(hoisted.dispatchUpdate).toHaveBeenCalled()
  })
})