import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { hashApprovedMessageMaterial, messageMaterialMatchesDigest } from '@/lib/platform/comms/approved-message-digest'
import { resolveSafeReturnPath } from '@/lib/platform/oauth/safe-return-path'
import { createSignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { classifyNonPublicDestination } from '@/lib/platform/seo/crawl-authorization'
import { INTEGRATION_SCOPE } from '@/lib/platform/integration-execution/scope-completion'

vi.mock('@/lib/db', () => ({
  prisma: {
    communicationIntentDispatchClaim: {
      create: vi.fn(),
      findUnique: vi.fn(),
      delete: vi.fn(),
    },
    businessSocialConnection: {
      findFirst: vi.fn(),
    },
    oAuthStateNonce: {
      create: vi.fn(),
    },
    socialCampaignApproval: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
      update: vi.fn(),
    },
    communicationDispatchAttempt: {
      findUnique: vi.fn(),
      findFirst: vi.fn(),
      create: vi.fn(),
      updateMany: vi.fn(),
    },
    communicationIntent: {
      findFirst: vi.fn(),
      updateMany: vi.fn(),
    },
    communicationAuditEvent: { create: vi.fn() },
    senderIdentity: { findFirst: vi.fn() },
    creditReservation: { findFirst: vi.fn() },
    communicationQuote: { findFirst: vi.fn() },
  },
}))

describe('integration execution corrections', () => {
  const prevAuth = process.env.AUTH_SECRET

  beforeEach(() => {
    process.env.AUTH_SECRET = 'test-oauth-signing-secret-32chars-min'
    vi.clearAllMocks()
  })

  afterEach(() => {
    process.env.AUTH_SECRET = prevAuth
  })

  it('rejects OAuth state replay after nonce consumption', async () => {
    const { prisma } = await import('@/lib/db')
    const { verifyAndConsumeSignedOAuthState } = await import('@/lib/platform/oauth/oauth-state-store')
    const created = createSignedOAuthState({
      purpose: 'social_postiz_connect',
      customerAccountId: 'acct_a',
      actorUserId: 'user_a',
      channelPlatform: 'linkedin',
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    vi.mocked(prisma.oAuthStateNonce.create).mockResolvedValueOnce({} as never)
    const first = await verifyAndConsumeSignedOAuthState(created.state, 'social_postiz_connect')
    expect(first.ok).toBe(true)
    vi.mocked(prisma.oAuthStateNonce.create).mockRejectedValueOnce({ code: 'P2002' })
    const second = await verifyAndConsumeSignedOAuthState(created.state, 'social_postiz_connect')
    expect(second.ok).toBe(false)
    if (second.ok) return
    expect(second.code).toBe('STATE_ALREADY_USED')
  })

  it('rejects tampered OAuth state signatures', async () => {
    const created = createSignedOAuthState({
      purpose: 'social_postiz_connect',
      customerAccountId: 'acct_a',
      actorUserId: 'user_a',
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    const [encoded] = created.state.split('.')
    const tampered = `${encoded}x.bad`
    const { verifyAndConsumeSignedOAuthState } = await import('@/lib/platform/oauth/oauth-state-store')
    const verified = await verifyAndConsumeSignedOAuthState(tampered, 'social_postiz_connect')
    expect(verified.ok).toBe(false)
  })

  it('rejects external redirect return paths', () => {
    expect(resolveSafeReturnPath('https://evil.example/phish')).toBe('/dashboard')
    expect(resolveSafeReturnPath('//evil.example')).toBe('/dashboard')
    expect(resolveSafeReturnPath('/dashboard/marketing')).toBe('/dashboard/marketing')
  })

  it('consumes approval atomically only once under contention', async () => {
    const { prisma } = await import('@/lib/db')
    const { consumeSocialApprovalForSchedulingAtomic } = await import(
      '@/lib/platform/social/approval-persist-service'
    )
    vi.mocked(prisma.socialCampaignApproval.findFirst).mockResolvedValue({
      id: 'appr_1',
      revisionId: 'rev_1',
      contentHash: 'hash_a',
      status: 'APPROVED',
      expiresAt: new Date(Date.now() + 60_000),
      useCount: 0,
      maxUses: 1,
    } as never)
    vi.mocked(prisma.socialCampaignApproval.updateMany).mockResolvedValueOnce({ count: 1 })
    const first = await consumeSocialApprovalForSchedulingAtomic(prisma as never, {
      approvalId: 'appr_1',
      campaignId: 'camp_1',
      revisionId: 'rev_1',
      contentHash: 'hash_a',
    })
    expect(first.ok).toBe(true)

    vi.mocked(prisma.socialCampaignApproval.findFirst).mockResolvedValue({
      id: 'appr_1',
      revisionId: 'rev_1',
      contentHash: 'hash_a',
      status: 'APPROVED',
      expiresAt: new Date(Date.now() + 60_000),
      useCount: 1,
      maxUses: 1,
    } as never)
    const exhausted = await consumeSocialApprovalForSchedulingAtomic(prisma as never, {
      approvalId: 'appr_1',
      campaignId: 'camp_1',
      revisionId: 'rev_1',
      contentHash: 'hash_a',
    })
    expect(exhausted.ok).toBe(false)
    if (exhausted.ok) return
    expect(exhausted.code).toBe('APPROVAL_EXHAUSTED')
  })

  it('rejects substituted dispatch message bodies', () => {
    const digest = hashApprovedMessageMaterial({ channel: 'SMS', body: 'Hello approved' })
    expect(messageMaterialMatchesDigest(digest, { channel: 'SMS', body: 'Hello approved' })).toBe(true)
    expect(messageMaterialMatchesDigest(digest, { channel: 'SMS', body: 'Evil substitute' })).toBe(false)
  })

  it('blocks crawl to private destinations', () => {
    const blocked = classifyNonPublicDestination('127.0.0.1')
    expect(blocked.ok).toBe(false)
    const publicOk = classifyNonPublicDestination('8.8.8.8')
    expect(publicOk.ok).toBe(true)
  })

  it('documents provider-blocked rank and GA4 ingest honestly', () => {
    expect(INTEGRATION_SCOPE.seo.rankVendorIngest).toBe('BLOCKED_LICENSED_PROVIDER')
    expect(INTEGRATION_SCOPE.analytics.ga4ProviderIngest).toBe('BLOCKED_NOT_WIRED')
  })

  it('enforces single active dispatch claim per intent across idempotency keys', async () => {
    const { prisma } = await import('@/lib/db')
    const { acquireCommunicationIntentDispatchClaim } = await import('@/lib/platform/comms/dispatch-claim')
    vi.mocked(prisma.communicationIntentDispatchClaim.create).mockResolvedValueOnce({} as never)
    const first = await acquireCommunicationIntentDispatchClaim({
      intentId: 'intent_1',
      customerAccountId: 'acct_a',
      idempotencyKey: 'dispatch_key_a',
    })
    expect(first.ok).toBe(true)

    vi.mocked(prisma.communicationIntentDispatchClaim.create).mockRejectedValueOnce({ code: 'P2002' })
    vi.mocked(prisma.communicationIntentDispatchClaim.findUnique).mockResolvedValueOnce({
      intentId: 'intent_1',
      customerAccountId: 'acct_a',
      idempotencyKey: 'dispatch_key_a',
    } as never)
    const second = await acquireCommunicationIntentDispatchClaim({
      intentId: 'intent_1',
      customerAccountId: 'acct_a',
      idempotencyKey: 'dispatch_key_b',
    })
    expect(second.ok).toBe(false)
    if (second.ok) return
    expect(second.code).toBe('CONFLICT')
  })

  it('denies sibling Postiz integration attachment', async () => {
    const { prisma } = await import('@/lib/db')
    const { verifyPostizIntegrationForCustomerWorkspace } = await import(
      '@/lib/platform/social/postiz-tenant-publisher'
    )
    vi.mocked(prisma.businessSocialConnection.findFirst).mockResolvedValueOnce({
      id: 'conn_other',
      customerAccountId: 'acct_b',
    } as never)
    const publisher = {
      listIntegrations: vi.fn().mockResolvedValue({
        ok: true,
        value: [{ id: 'int_sibling', name: 'Other', providerIdentifier: 'linkedin' }],
      }),
    }
    const result = await verifyPostizIntegrationForCustomerWorkspace({
      customerAccountId: 'acct_a',
      externalIntegrationId: 'int_sibling',
      platform: 'linkedin',
      publisher: publisher as never,
      boundary: null,
      allowNewIntegration: true,
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.code).toBe('FORBIDDEN')
  })

  it('atomically rejects concurrent Postiz quota overspend', async () => {
    const { reservePostizApiQuotaSlot } = await import('@/lib/platform/social/marketing-studio-quota')
    const tx = {
      marketingStudioQuotaCounter: {
        findUnique: vi.fn().mockResolvedValue({
          usedUnits: 100,
          customerAccountId: 'acct_a',
          periodKey: '2026-12',
          operation: 'postiz_api',
        }),
        create: vi.fn(),
        updateMany: vi.fn().mockResolvedValue({ count: 0 }),
      },
    }
    const atLimit = await reservePostizApiQuotaSlot(tx as never, {
      customerAccountId: 'acct_a',
      periodKey: '2026-12',
    })
    expect(atLimit.ok).toBe(false)
    if (atLimit.ok) return
    expect(atLimit.code).toBe('QUOTA_EXCEEDED')
  })

  it('rejects wallet reservation bound to a different intent', async () => {
    const { validateDispatchWalletReservation } = await import('@/lib/platform/comms/dispatch-wallet-validation')
    const db = {
      messageUsage: { findFirst: vi.fn().mockResolvedValue(null) },
      communicationDispatchAttempt: { findFirst: vi.fn().mockResolvedValue(null) },
      communicationQuote: { findFirst: vi.fn() },
    }
    const result = await validateDispatchWalletReservation(db as never, {
      customerAccountId: 'acct_a',
      intentId: 'intent_1',
      channel: 'SMS',
      purpose: 'MARKETING',
      contentHash: 'hash_a',
      quoteId: 'quote_1',
      recipientNormalizedAddress: '+15551234567',
      reservation: {
        id: 'res_1',
        originAccountId: 'acct_a',
        campaignId: 'intent_other',
        channel: 'SMS',
        usagePurpose: 'MARKETING',
        amount: 99,
        rateVersion: 'wallet-rate-v1',
        requestFingerprint: null,
        status: 'HELD',
      },
    })
    expect(result.ok).toBe(false)
    if (result.ok) return
    expect(result.message).toContain('bound')
  })

  it('does not report publishingOccurred for provider-scheduled (non-published) responses', () => {
    const src = readFileSync(
      join(process.cwd(), 'app/api/v1/social/campaigns/[id]/schedule/route.ts'),
      'utf8',
    )
    expect(src).toContain("live.value.publication.status === 'PUBLISHED'")
    expect(src).toContain('publishingOccurred: publicationPublished')
  })

  it('encrypts Google OAuth bundles without exposing raw tokens in secretRef', async () => {
    process.env.GOOGLE_OAUTH_TOKEN_VAULT_KEY = 'vault-key-for-unit-tests'
    const { decryptGoogleOAuthBundle } = await import('@/lib/platform/google/oauth-token-vault')
    const payload = {
      accessToken: 'ya29.mock',
      refreshToken: '1//mock',
      expiresAt: Math.floor(Date.now() / 1000) + 3600,
      scope: 'webmasters.readonly',
    }
    const { encryptGoogleOAuthBundleForTest } = await import('@/lib/platform/google/oauth-token-vault')
    const cipher = encryptGoogleOAuthBundleForTest(payload)
    expect(cipher).toBeTruthy()
    if (!cipher) return
    expect(cipher.startsWith('ya29.')).toBe(false)
    const roundtrip = decryptGoogleOAuthBundle(cipher)
    expect(roundtrip?.accessToken).toBe('ya29.mock')
  })
})