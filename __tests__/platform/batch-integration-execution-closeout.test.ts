import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { createSignedOAuthState, verifySignedOAuthState } from '@/lib/platform/oauth/signed-state'
import { createPostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import type { PostizHttpTransport } from '@/lib/platform/providers/postiz-http'
import { executePreparedSeoCrawlRun } from '@/lib/platform/seo/crawl-execute-service'
import { commsProviderDispatchBlocked } from '@/lib/platform/comms/execution-gates'
import { allRepositoryMigrationFolders } from '@/lib/platform/pilot/migration-repository-chain'
import { validateMigrationOrderingSafeguards } from '@/lib/platform/pilot/migration-ordering-safeguards'

describe('Integration execution closeout', () => {
  beforeEach(() => {
    vi.stubEnv('AUTH_SECRET', 'integration-closeout-test-secret')
    vi.stubEnv('OAUTH_STATE_SIGNING_SECRET', 'integration-closeout-test-secret')
  })
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('signs and verifies OAuth state for tenant-bound callbacks', () => {
    const created = createSignedOAuthState({
      purpose: 'social_postiz_connect',
      customerAccountId: 'acct_a',
      actorUserId: 'user_a',
      channelPlatform: 'instagram',
    })
    expect(created.ok).toBe(true)
    if (!created.ok) return
    const verified = verifySignedOAuthState(created.state, 'social_postiz_connect')
    expect(verified.ok).toBe(true)
    if (verified.ok) {
      expect(verified.payload.customerAccountId).toBe('acct_a')
    }
    expect(verifySignedOAuthState(created.state, 'wrong_purpose').ok).toBe(false)
  })

  it('replaces social schedule 501 stub with guarded live dispatch path', () => {
    const src = readFileSync(
      join(process.cwd(), 'app/api/v1/social/campaigns/[id]/schedule/route.ts'),
      'utf8',
    )
    expect(src).not.toContain('PENDING_PILOT')
    expect(src).toContain('scheduleApprovedSocialCampaignPrisma')
  })

  it('mock Postiz publisher schedules without live env credentials', async () => {
    const transport: PostizHttpTransport = async ({ method, path }) => {
      if (method === 'POST' && path === '/posts') {
        return { status: 200, json: { posts: [{ id: 'post_mock_1', state: 'SCHEDULED' }] } }
      }
      return { status: 200, json: { posts: [] } }
    }
    const publisher = createPostizSocialPublisher({
      transport,
      secretResolver: () => 'test-api-key',
      ignoreEnvGates: true,
    })
    const scheduled = await publisher.schedulePost({
      customerAccountId: 'acct_test',
      externalIntegrationId: 'int_1',
      caption: 'Test',
      scheduledAt: new Date('2026-12-07T12:00:00Z'),
      platformType: 'instagram',
      idempotencyKey: 'idem-1',
    })
    expect(scheduled.ok).toBe(true)
  })

  it('includes integration_execution_campaigns migration in repository chain', () => {
    const folders = allRepositoryMigrationFolders()
    const result = validateMigrationOrderingSafeguards()
    expect(result.folderCount).toBe(folders.length)
    expect(folders.some((f) => f.includes('integration_execution_campaigns'))).toBe(true)
  })
})

describe('Integration execution closeout (gates)', () => {
  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it('comms dispatch gate blocks outbound when integration flags default off', () => {
    vi.stubEnv('COMMS_INTEGRATION_GATES_ENABLED', 'false')
    const blocked = commsProviderDispatchBlocked()
    expect(blocked?.ok).toBe(false)
    if (blocked && !blocked.ok) {
      expect(blocked.code).toBe('NOT_CONFIGURED')
    }
  })

  it('crawl execute service exports bounded crawl runner (no live network without flag)', () => {
    const src = readFileSync(join(process.cwd(), 'lib/platform/seo/crawl-execute-service.ts'), 'utf8')
    expect(src).toContain('isSeoCrawlerEnabled()')
    expect(src).toContain('runBoundedSiteCrawl')
    expect(typeof executePreparedSeoCrawlRun).toBe('function')
  })
})