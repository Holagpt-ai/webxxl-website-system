/** Env-backed handles are limited to Google credential variables so a stored ref cannot read unrelated secrets. */
const ENV_HANDLE_NAME = /^(GOOGLE|GSC|SEO_GOOGLE)_[A-Z0-9_]+$/

import type { PrismaClient } from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import { refreshGoogleAccessTokenFromBundleRef } from '@/lib/platform/google/oauth-token-vault'
import type { GoogleAnalyticsProviderKey } from '@/lib/platform/google/types'

const BUNDLE_REF_PREFIX = 'google-oauth-bundle:'

export type GoogleIngestTokenBinding = {
  customerAccountId: string
  managedSiteId: string
  provider: GoogleAnalyticsProviderKey
  propertyRef: string
  secretRef: string | null
}

/** Resolve opaque secretRef handles to access tokens without persisting raw OAuth material in DB rows. */
export async function resolveGoogleAccessTokenFromSecretRef(secretRef: string | null): Promise<string | null> {
  if (!secretRef?.trim()) return null
  const ref = secretRef.trim()
  if (ref.startsWith('google-oauth-bundle:')) {
    return refreshGoogleAccessTokenFromBundleRef(ref)
  }
  if (ref.startsWith('env:')) {
    const envName = ref.slice('env:'.length)
    if (!ENV_HANDLE_NAME.test(envName)) return null
    return process.env[envName]?.trim() || null
  }
  if (ref.startsWith('test:')) {
    if (process.env.NODE_ENV === 'production') return null
    return ref.slice('test:'.length) || null
  }
  return null
}

async function assertConnectionOwnsSecretRef(
  input: GoogleIngestTokenBinding,
  db: PrismaClient,
): Promise<boolean> {
  const link = await db.siteAnalyticsConnection.findFirst({
    where: {
      customerAccountId: input.customerAccountId,
      managedSiteId: input.managedSiteId,
      provider: input.provider,
      propertyRef: input.propertyRef,
      secretRef: input.secretRef,
      revokedAt: null,
    },
    select: { id: true },
  })
  return Boolean(link)
}

/**
 * Resolves tokens immediately after vault persistence (before SiteAnalyticsConnection exists).
 * Bundle refs must match customerAccountId, managedSiteId, and propertyRef on GoogleProviderOAuthBundle.
 */
export async function resolveGoogleAccessTokenFromBoundBundleRef(
  input: {
    customerAccountId: string
    managedSiteId: string
    propertyRef: string
    secretRef: string | null
  },
  db: PrismaClient = defaultPrisma,
): Promise<string | null> {
  const ref = input.secretRef?.trim()
  if (!ref) return null

  if (ref.startsWith(BUNDLE_REF_PREFIX)) {
    const bundleId = ref.slice(BUNDLE_REF_PREFIX.length)
    const bundle = await db.googleProviderOAuthBundle.findFirst({
      where: {
        id: bundleId,
        customerAccountId: input.customerAccountId,
        managedSiteId: input.managedSiteId,
        propertyRef: input.propertyRef,
        revokedAt: null,
      },
    })
    if (!bundle) return null
    return refreshGoogleAccessTokenFromBundleRef(ref, db)
  }

  if (ref.startsWith('test:')) {
    if (process.env.NODE_ENV === 'production') return null
    return ref.slice('test:'.length) || null
  }

  return null
}

/**
 * Tenant-bound OAuth token resolution for provider ingest and post-connect discovery.
 * Rejects credential references that do not match account, site, provider, and propertyRef.
 */
export async function resolveGoogleAccessTokenForIngest(
  input: GoogleIngestTokenBinding,
  db: PrismaClient = defaultPrisma,
): Promise<string | null> {
  const ref = input.secretRef?.trim()
  if (!ref) return null

  const ownsRef = await assertConnectionOwnsSecretRef(input, db)
  if (!ownsRef) return null

  if (ref.startsWith(BUNDLE_REF_PREFIX)) {
    const bundleId = ref.slice(BUNDLE_REF_PREFIX.length)
    const bundle = await db.googleProviderOAuthBundle.findFirst({
      where: {
        id: bundleId,
        customerAccountId: input.customerAccountId,
        managedSiteId: input.managedSiteId,
        propertyRef: input.propertyRef,
        revokedAt: null,
      },
    })
    if (!bundle) return null
    return refreshGoogleAccessTokenFromBundleRef(ref, db)
  }

  if (ref.startsWith('test:') && process.env.NODE_ENV === 'production') {
    return null
  }

  return resolveGoogleAccessTokenFromSecretRef(ref)
}