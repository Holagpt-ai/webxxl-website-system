import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'

export type OAuthStatePayload = {
  purpose: string
  customerAccountId: string
  actorUserId: string
  managedSiteId?: string
  channelPlatform?: string
  connectionId?: string
  providerSource?: string
  propertyRef?: string
  returnPath?: string
  nonce: string
  exp: number
}

function signingSecret(): string | null {
  const secret = process.env.OAUTH_STATE_SIGNING_SECRET?.trim() || process.env.AUTH_SECRET?.trim()
  return secret || null
}

function encodePayload(payload: OAuthStatePayload): string {
  return Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url')
}

function decodePayload(encoded: string): OAuthStatePayload | null {
  try {
    const json = Buffer.from(encoded, 'base64url').toString('utf8')
    const parsed = JSON.parse(json) as OAuthStatePayload
    if (!parsed?.purpose || !parsed.customerAccountId || !parsed.actorUserId || !parsed.nonce || !parsed.exp) {
      return null
    }
    return parsed
  } catch {
    return null
  }
}

export function createSignedOAuthState(
  input: Omit<OAuthStatePayload, 'nonce' | 'exp'> & { ttlSeconds?: number },
): { ok: true; state: string } | { ok: false; code: string; message: string } {
  const secret = signingSecret()
  if (!secret) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'OAuth state signing secret not configured' }
  }
  const ttl = input.ttlSeconds ?? 600
  const payload: OAuthStatePayload = {
    ...input,
    nonce: randomBytes(16).toString('hex'),
    exp: Math.floor(Date.now() / 1000) + ttl,
  }
  const encoded = encodePayload(payload)
  const sig = createHmac('sha256', secret).update(encoded).digest('base64url')
  return { ok: true, state: `${encoded}.${sig}` }
}

export function verifySignedOAuthState(
  state: string,
  expectedPurpose: string,
): { ok: true; payload: OAuthStatePayload } | { ok: false; code: string; message: string } {
  const secret = signingSecret()
  if (!secret) {
    return { ok: false, code: 'NOT_CONFIGURED', message: 'OAuth state signing secret not configured' }
  }
  const parts = state.split('.')
  if (parts.length !== 2) {
    return { ok: false, code: 'INVALID_STATE', message: 'Malformed OAuth state' }
  }
  const [encoded, sig] = parts
  const expectedSig = createHmac('sha256', secret).update(encoded).digest('base64url')
  const a = Buffer.from(sig)
  const b = Buffer.from(expectedSig)
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return { ok: false, code: 'INVALID_STATE', message: 'OAuth state signature mismatch' }
  }
  const payload = decodePayload(encoded)
  if (!payload) {
    return { ok: false, code: 'INVALID_STATE', message: 'OAuth state payload invalid' }
  }
  if (payload.purpose !== expectedPurpose) {
    return { ok: false, code: 'INVALID_STATE', message: 'OAuth state purpose mismatch' }
  }
  if (payload.exp < Math.floor(Date.now() / 1000)) {
    return { ok: false, code: 'STATE_EXPIRED', message: 'OAuth state expired' }
  }
  return { ok: true, payload }
}