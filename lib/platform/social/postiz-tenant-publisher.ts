import { prisma } from '@/lib/db'
import { createPostizSocialPublisher, type PostizSocialPublisher } from '@/lib/platform/providers/postiz-social'
import type { PostizHttpTransport } from '@/lib/platform/providers/postiz-http'
import {
  assertExternalIntegrationInTenantBoundaryPrisma,
  resolvePostizTenantBoundaryFromPrisma,
  type PostizTenantBoundaryPrisma,
} from '@/lib/platform/social/postiz-isolation-prisma'
import type { SocialResult } from '@/lib/platform/social/types'

function resolveWorkspaceSecret(secretRef: string): string | null {
  const trimmed = secretRef.trim()
  if (trimmed.startsWith('env:')) {
    const envName = trimmed.slice('env:'.length)
    return process.env[envName]?.trim() || null
  }
  if (trimmed.startsWith('test:')) {
    if (process.env.NODE_ENV === 'production') return null
    return trimmed.slice('test:'.length) || null
  }
  return null
}

export async function createPostizSocialPublisherForCustomer(input: {
  customerAccountId: string
  transport?: PostizHttpTransport
  ignoreEnvGates?: boolean
}): Promise<
  SocialResult<{
    publisher: PostizSocialPublisher
    boundary: PostizTenantBoundaryPrisma | null
    workspaceMappingId: string
    apiKey: string
  }>
> {
  const mapping = await prisma.socialProviderWorkspaceMapping.findFirst({
    where: {
      customerAccountId: input.customerAccountId,
      providerKey: 'postiz',
      connectionState: 'CONNECTED',
      revokedAt: null,
    },
    orderBy: { updatedAt: 'desc' },
  })
  if (!mapping) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'Connected Postiz workspace mapping required for tenant provider access',
    }
  }

  const apiKey = resolveWorkspaceSecret(mapping.secretRef)
  if (!apiKey && !input.ignoreEnvGates) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'Tenant Postiz API secret could not be resolved from workspace mapping',
    }
  }
  if (!apiKey) {
    return {
      ok: false,
      code: 'NOT_CONFIGURED',
      message: 'Tenant-specific Postiz authorization could not be established',
    }
  }

  const publisher = createPostizSocialPublisher({
    transport: input.transport,
    ignoreEnvGates: input.ignoreEnvGates,
    apiKeyOverride: apiKey,
  })

  const boundary = await resolvePostizTenantBoundaryFromPrisma(input.customerAccountId)
  if (boundary.ok && boundary.value.workspaceMappingId !== mapping.id) {
    return {
      ok: false,
      code: 'WORKSPACE_ISOLATION_REQUIRED',
      message: 'Ambiguous Postiz workspace mapping for customer account',
    }
  }

  return {
    ok: true,
    value: {
      publisher,
      boundary: boundary.ok ? boundary.value : null,
      workspaceMappingId: mapping.id,
      apiKey,
    },
  }
}

export async function verifyPostizIntegrationForCustomerWorkspace(input: {
  customerAccountId: string
  externalIntegrationId: string
  platform: string
  publisher: PostizSocialPublisher
  boundary: PostizTenantBoundaryPrisma | null
  allowNewIntegration?: boolean
}): Promise<SocialResult<{ displayName: string; platform: string }>> {
  const sibling = await prisma.businessSocialConnection.findFirst({
    where: {
      externalChannelRef: input.externalIntegrationId,
      connectionState: 'CONNECTED',
      revokedAt: null,
      customerAccountId: { not: input.customerAccountId },
    },
    select: { id: true, customerAccountId: true },
  })
  if (sibling) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: 'Integration is already attached to a sibling customer account',
    }
  }

  const listed = await input.publisher.listIntegrations()
  if (!listed.ok) return listed

  const inWorkspace = listed.value.find(
    (row) => row.id === input.externalIntegrationId && row.providerIdentifier === input.platform,
  )
  if (!inWorkspace) {
    return {
      ok: false,
      code: 'FORBIDDEN',
      message: 'Integration not found in authorized Postiz workspace',
    }
  }

  if (!input.allowNewIntegration) {
    if (!input.boundary) {
      return {
        ok: false,
        code: 'WORKSPACE_ISOLATION_REQUIRED',
        message: 'Tenant Postiz boundary required for integration authorization',
      }
    }
    const allowed = assertExternalIntegrationInTenantBoundaryPrisma(input.boundary, input.externalIntegrationId)
    if (!allowed.ok) return allowed
  }

  return { ok: true, value: { displayName: inWorkspace.name, platform: inWorkspace.providerIdentifier } }
}