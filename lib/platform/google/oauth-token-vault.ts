import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto'
import type { PrismaClient } from '@prisma/client'
import { prisma as defaultPrisma } from '@/lib/db'
import type { GoogleOAuthTokenBroker } from '@/lib/platform/google/oauth-connect-service'

const BUNDLE_REF_PREFIX = 'google-oauth-bundle:'

type StoredTokenBundle = {
  accessToken: string
  refreshToken: string | null
  expiresAt: number
  scope: string
}

function vaultKey(): Buffer | null {
  const secret = process.env.GOOGLE_OAUTH_TOKEN_VAULT_KEY?.trim() || process.env.AUTH_SECRET?.trim()
  if (!secret) return null
  return createHash('sha256').update(`google-oauth-vault:${secret}`).digest()
}

/** @internal Vitest-only helper for roundtrip assertions. */
export function encryptGoogleOAuthBundleForTest(bundle: StoredTokenBundle): string | null {
  return encryptBundle(bundle)
}

function encryptBundle(bundle: StoredTokenBundle): string | null {
  const key = vaultKey()
  if (!key) return null
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const plaintext = JSON.stringify(bundle)
  const enc = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return Buffer.concat([iv, tag, enc]).toString('base64url')
}

export function decryptGoogleOAuthBundle(ciphertext: string): StoredTokenBundle | null {
  const key = vaultKey()
  if (!key) return null
  try {
    const raw = Buffer.from(ciphertext, 'base64url')
    const iv = raw.subarray(0, 12)
    const tag = raw.subarray(12, 28)
    const enc = raw.subarray(28)
    const decipher = createDecipheriv('aes-256-gcm', key, iv)
    decipher.setAuthTag(tag)
    const json = Buffer.concat([decipher.update(enc), decipher.final()]).toString('utf8')
    return JSON.parse(json) as StoredTokenBundle
  } catch {
    return null
  }
}

async function exchangeGoogleCode(input: {
  code: string
  redirectUri: string
}): Promise<
  | { ok: true; bundle: StoredTokenBundle }
  | { ok: false; code: 'NOT_CONFIGURED' | 'DENIED' | 'UNAVAILABLE'; message: string }
> {
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'Google OAuth client credentials not configured' }
  }
  const body = new URLSearchParams({
    code: input.code,
    client_id: clientId,
    client_secret: clientSecret,
    redirect_uri: input.redirectUri,
    grant_type: 'authorization_code',
  })
  let res: Response
  try {
    res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
  } catch {
    return { ok: false, code: 'UNAVAILABLE', message: 'Google token exchange unreachable' }
  }
  const json = (await res.json()) as {
    access_token?: string
    refresh_token?: string
    expires_in?: number
    scope?: string
    error?: string
  }
  if (!res.ok || !json.access_token) {
    const denied = res.status === 400 || res.status === 401
    return {
      ok: false,
      code: denied ? 'DENIED' : 'UNAVAILABLE',
      message: json.error ?? `Google token exchange failed (${res.status})`,
    }
  }
  const expiresAt = Math.floor(Date.now() / 1000) + (json.expires_in ?? 3600)
  return {
    ok: true,
    bundle: {
      accessToken: json.access_token,
      refreshToken: json.refresh_token ?? null,
      expiresAt,
      scope: json.scope ?? '',
    },
  }
}

export function createGoogleOAuthTokenBroker(db: PrismaClient = defaultPrisma): GoogleOAuthTokenBroker {
  return {
    async exchangeAndStore(input) {
      if (!vaultKey()) {
        return {
          ok: false,
          code: 'NOT_CONFIGURED',
          message: 'Google OAuth token vault key not configured (GOOGLE_OAUTH_TOKEN_VAULT_KEY or AUTH_SECRET)',
        }
      }
      const exchanged = await exchangeGoogleCode({ code: input.code, redirectUri: input.redirectUri })
      if (!exchanged.ok) return exchanged

      const ciphertext = encryptBundle(exchanged.bundle)
      if (!ciphertext) {
        return { ok: false, code: 'NOT_CONFIGURED', message: 'Unable to encrypt OAuth token bundle' }
      }

      const row = await db.googleProviderOAuthBundle.upsert({
        where: {
          customerAccountId_managedSiteId_propertyRef: {
            customerAccountId: input.customerAccountId,
            managedSiteId: input.managedSiteId,
            propertyRef: input.propertyRef,
          },
        },
        create: {
          customerAccountId: input.customerAccountId,
          managedSiteId: input.managedSiteId,
          propertyRef: input.propertyRef,
          ciphertext,
          expiresAt: new Date(exchanged.bundle.expiresAt * 1000),
        },
        update: {
          ciphertext,
          expiresAt: new Date(exchanged.bundle.expiresAt * 1000),
          revokedAt: null,
        },
      })
      return { ok: true, secretRef: `${BUNDLE_REF_PREFIX}${row.id}` }
    },
  }
}

export async function refreshGoogleAccessTokenFromBundleRef(
  secretRef: string,
  db: PrismaClient = defaultPrisma,
): Promise<string | null> {
  if (!secretRef.startsWith(BUNDLE_REF_PREFIX)) return null
  const id = secretRef.slice(BUNDLE_REF_PREFIX.length)
  const row = await db.googleProviderOAuthBundle.findFirst({
    where: { id, revokedAt: null },
  })
  if (!row) return null
  const bundle = decryptGoogleOAuthBundle(row.ciphertext)
  if (!bundle) return null
  const now = Math.floor(Date.now() / 1000)
  if (bundle.expiresAt > now + 60) {
    return bundle.accessToken
  }
  if (!bundle.refreshToken) return null
  const clientId = process.env.GOOGLE_OAUTH_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_OAUTH_CLIENT_SECRET?.trim()
  if (!clientId || !clientSecret) return null
  const body = new URLSearchParams({
    client_id: clientId,
    client_secret: clientSecret,
    refresh_token: bundle.refreshToken,
    grant_type: 'refresh_token',
  })
  let res: Response
  try {
    res = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    })
  } catch {
    return null
  }
  const json = (await res.json()) as { access_token?: string; expires_in?: number }
  if (!res.ok || !json.access_token) return null
  const refreshed: StoredTokenBundle = {
    ...bundle,
    accessToken: json.access_token,
    expiresAt: now + (json.expires_in ?? 3600),
  }
  const ciphertext = encryptBundle(refreshed)
  if (!ciphertext) return json.access_token
  await db.googleProviderOAuthBundle.update({
    where: { id: row.id },
    data: { ciphertext, expiresAt: new Date(refreshed.expiresAt * 1000) },
  })
  return json.access_token
}

export async function revokeGoogleOAuthBundle(secretRef: string, db: PrismaClient = defaultPrisma): Promise<boolean> {
  if (!secretRef.startsWith(BUNDLE_REF_PREFIX)) return false
  const id = secretRef.slice(BUNDLE_REF_PREFIX.length)
  const row = await db.googleProviderOAuthBundle.findFirst({ where: { id } })
  if (!row) return false
  const bundle = decryptGoogleOAuthBundle(row.ciphertext)
  if (bundle?.accessToken) {
    try {
      await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(bundle.accessToken)}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      })
    } catch {
      // Best-effort provider revocation; local revoke still applies.
    }
  }
  await db.googleProviderOAuthBundle.update({
    where: { id: row.id },
    data: { revokedAt: new Date(), ciphertext: '' },
  })
  return true
}