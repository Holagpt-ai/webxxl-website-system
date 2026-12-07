import { afterEach, describe, expect, it, vi } from 'vitest'
import { canApplyDeliveryReconcileStatusTransition } from '@/lib/platform/comms/dispatch-delivery-status-transitions'
import { applyCommsDispatchDeliveryReconcile } from '@/lib/platform/comms/dispatch-delivery-reconcile-apply'
import {
  FUTURE_INCLUSION_ACTIVATION_MANIFEST,
  INTEGRATION_ACTIVATION_MANIFEST,
} from '@/lib/platform/integration-execution/activation-manifest'

const hoisted = vi.hoisted(() => ({
  dispatchFind: vi.fn(),
  dispatchUpdate: vi.fn().mockResolvedValue({ count: 1 }),
  senderFind: vi.fn(),
}))

vi.mock('@/lib/db', () => ({
  prisma: {
    communicationDispatchAttempt: {
      findFirst: hoisted.dispatchFind,
      updateMany: hoisted.dispatchUpdate,
    },
    senderIdentity: { findFirst: hoisted.senderFind },
  },
}))

describe('PR #160 corrections', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
    vi.clearAllMocks()
  })

  describe('activation manifest — GA4/GSC/GBP future-only', () => {
    it('excludes Google ingest from launch manifest and keeps them in FUTURE INCLUSION only', () => {
      const googleInLaunch = INTEGRATION_ACTIVATION_MANIFEST.filter((row) =>
        /Google (Analytics|Search Console|Business Profile)/i.test(row.integration),
      )
      expect(googleInLaunch).toHaveLength(0)
      expect(
        FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Google Analytics 4')),
      ).toBe(true)
      expect(
        FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Google Search Console')),
      ).toBe(true)
      expect(
        FUTURE_INCLUSION_ACTIVATION_MANIFEST.some((row) => row.integration.includes('Google Business Profile')),
      ).toBe(true)
    })
  })

  describe('dispatch delivery status transitions', () => {
    it('blocks downgrades and terminal delivery mutation', () => {
      expect(canApplyDeliveryReconcileStatusTransition('DELIVERED', 'ACCEPTED_BY_PROVIDER')).toBe(false)
      expect(canApplyDeliveryReconcileStatusTransition('DELIVERED', 'RECONCILIATION_REQUIRED')).toBe(false)
      expect(canApplyDeliveryReconcileStatusTransition('ACCEPTED_BY_PROVIDER', 'DELIVERED')).toBe(true)
      expect(canApplyDeliveryReconcileStatusTransition('FAILED', 'DELIVERED')).toBe(false)
    })
  })

  describe('applyCommsDispatchDeliveryReconcile atomic persist', () => {
    it('does not downgrade DELIVERED when provider returns stale accepted status', async () => {
      vi.stubEnv('TWILIO_ADAPTER_ENABLED', '1')
      vi.stubEnv('WALLET_PROVIDER_MOCK_TRANSPORT_ENABLED', 'true')
      const updatedAt = new Date('2026-01-01T00:00:00.000Z')
      hoisted.dispatchFind
        .mockResolvedValueOnce({
          id: 'att_delivered',
          customerAccountId: 'acct',
          status: 'DELIVERED',
          providerKey: 'twilio',
          providerMessageRef: 'SM999',
          intent: { channel: 'SMS', senderIdentityId: 'sender_1', customerAccountId: 'acct' },
        })
        .mockResolvedValueOnce({
          status: 'DELIVERED',
          detail: { reservationId: 'wallet_res_1' },
          updatedAt,
        })
      hoisted.senderFind.mockResolvedValue({
        id: 'sender_1',
        customerAccountId: 'acct',
        channel: 'SMS',
        providerKey: 'twilio',
        revokedAt: null,
      })

      const smsTransport = {
        getJson: async () => ({ status: 200, json: { status: 'queued' } }),
        postJson: async () => ({ status: 501, json: {} }),
      }

      const result = await applyCommsDispatchDeliveryReconcile(
        { customerAccountId: 'acct', dispatchAttemptId: 'att_delivered', actorUserId: 'u1' },
        { transports: { sms: smsTransport } },
      )

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.localStatusAfter).toBe('DELIVERED')
        expect(result.value.statusTransitionApplied).toBe(false)
      }
      expect(hoisted.dispatchUpdate).toHaveBeenCalledWith(
        expect.objectContaining({
          where: expect.objectContaining({ status: 'DELIVERED', updatedAt }),
          data: expect.objectContaining({
            detail: expect.objectContaining({ reservationId: 'wallet_res_1' }),
          }),
        }),
      )
      const updateArg = hoisted.dispatchUpdate.mock.calls[0]?.[0]
      expect(updateArg?.data?.status).toBeUndefined()
    })

    it('fails optimistic persist when concurrent status changes', async () => {
      vi.stubEnv('TWILIO_ADAPTER_ENABLED', '1')
      vi.stubEnv('WALLET_PROVIDER_MOCK_TRANSPORT_ENABLED', 'true')
      const updatedAt = new Date('2026-01-02T00:00:00.000Z')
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
          detail: { reservationId: 'wallet_res_2' },
          updatedAt,
        })
      hoisted.dispatchUpdate.mockResolvedValueOnce({ count: 0 })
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
        { customerAccountId: 'acct', dispatchAttemptId: 'att_1', actorUserId: 'u1' },
        { transports: { sms: smsTransport } },
      )

      expect(result.ok).toBe(true)
      if (result.ok) {
        expect(result.value.persisted).toBe(false)
        expect(result.value.statusTransitionApplied).toBe(false)
        expect(result.value.localStatusAfter).toBe('ACCEPTED_BY_PROVIDER')
      }
    })
  })
})