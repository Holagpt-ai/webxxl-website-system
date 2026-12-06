const DEFAULT_FALLBACK = '/dashboard'

/** Only same-origin relative paths; rejects protocol-relative and off-site redirects. */
export function resolveSafeReturnPath(raw: string | null | undefined, fallback = DEFAULT_FALLBACK): string {
  const base = fallback.startsWith('/') ? fallback : `/${fallback}`
  const trimmed = raw?.trim()
  if (!trimmed || !trimmed.startsWith('/') || trimmed.startsWith('//')) {
    return base
  }
  if (trimmed.includes('://') || trimmed.includes('\\')) {
    return base
  }
  return trimmed
}