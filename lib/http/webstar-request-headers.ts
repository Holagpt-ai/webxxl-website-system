/**
 * Signed-request and intake headers: prefer x-webstar-*; accept legacy x-webxxl-* during transition.
 */

export const WEBSTAR_REQUEST_HEADERS = {
  signature: 'x-webstar-signature',
  timestamp: 'x-webstar-timestamp',
  leadIntakeKey: 'x-webstar-lead-intake-key',
  captureKey: 'x-webstar-capture-key',
  chatwootSignature: 'x-webstar-chatwoot-signature',
  chatwootTimestamp: 'x-webstar-chatwoot-timestamp',
  submissionId: 'x-webstar-submission-id',
  actorId: 'x-webstar-actor-id',
} as const

export const LEGACY_WEBXXL_REQUEST_HEADERS = {
  signature: 'x-webxxl-signature',
  timestamp: 'x-webxxl-timestamp',
  leadIntakeKey: 'x-webxxl-lead-intake-key',
  captureKey: 'x-webxxl-capture-key',
  chatwootSignature: 'x-webxxl-chatwoot-signature',
  chatwootTimestamp: 'x-webxxl-chatwoot-timestamp',
  submissionId: 'x-webxxl-submission-id',
  actorId: 'x-webxxl-actor-id',
} as const

export function getRequestHeader(request: Request, webstar: string, legacy: string): string | null {
  return request.headers.get(webstar) ?? request.headers.get(legacy)
}

/** Outbound: send canonical Webstar headers plus legacy aliases (same values). */
export function withLegacyWebxxlHeaders(headers: Record<string, string>): Record<string, string> {
  const pairs: [string, string][] = [
    [WEBSTAR_REQUEST_HEADERS.signature, LEGACY_WEBXXL_REQUEST_HEADERS.signature],
    [WEBSTAR_REQUEST_HEADERS.timestamp, LEGACY_WEBXXL_REQUEST_HEADERS.timestamp],
    [WEBSTAR_REQUEST_HEADERS.leadIntakeKey, LEGACY_WEBXXL_REQUEST_HEADERS.leadIntakeKey],
    [WEBSTAR_REQUEST_HEADERS.captureKey, LEGACY_WEBXXL_REQUEST_HEADERS.captureKey],
    [WEBSTAR_REQUEST_HEADERS.chatwootSignature, LEGACY_WEBXXL_REQUEST_HEADERS.chatwootSignature],
    [WEBSTAR_REQUEST_HEADERS.chatwootTimestamp, LEGACY_WEBXXL_REQUEST_HEADERS.chatwootTimestamp],
    [WEBSTAR_REQUEST_HEADERS.submissionId, LEGACY_WEBXXL_REQUEST_HEADERS.submissionId],
    [WEBSTAR_REQUEST_HEADERS.actorId, LEGACY_WEBXXL_REQUEST_HEADERS.actorId],
  ]
  const out = { ...headers }
  for (const [webstar, legacy] of pairs) {
    const value = out[webstar] ?? out[legacy]
    if (value) {
      out[webstar] = value
      out[legacy] = value
    }
  }
  return out
}