/**
 * Read rebranded WEBSTAR_* env vars first, then legacy WEBXXL_* (Dec 2026 transition).
 */

export type EnvSource = Record<string, string | undefined> | NodeJS.ProcessEnv

export function readEnv(
  env: EnvSource,
  webstarKey: string,
  legacyWebxxlKey: string,
): string | undefined {
  const primary = env[webstarKey]?.trim()
  if (primary) return primary
  const legacy = env[legacyWebxxlKey]?.trim()
  return legacy || undefined
}

export function readEnvFlag(
  env: EnvSource,
  webstarKey: string,
  legacyWebxxlKey: string,
): boolean {
  return readEnv(env, webstarKey, legacyWebxxlKey) === '1'
}

/** First non-empty value among ordered keys (WEBSTAR before WEBXXL before neutral). */
export function readEnvFirst(env: EnvSource, keys: readonly string[]): string | undefined {
  for (const key of keys) {
    const v = env[key]?.trim()
    if (v) return v
  }
  return undefined
}

export const STAGING_DATABASE_IDENTITY_ENV_KEYS = [
  'WEBSTAR_STAGING_DATABASE_IDENTITY',
  'WEBXXL_STAGING_DATABASE_IDENTITY',
  'STAGING_DATABASE_IDENTITY',
] as const

export const PRODUCTION_DATABASE_IDENTITY_ENV_KEYS = [
  'WEBSTAR_PRODUCTION_DATABASE_IDENTITY',
  'WEBXXL_PRODUCTION_DATABASE_IDENTITY',
  'PRODUCTION_DATABASE_IDENTITY',
] as const

export const STAGING_BOUNDARIES_CONFIRMED_ENV_KEYS = [
  'WEBSTAR_STAGING_BOUNDARIES_CONFIRMED',
  'WEBXXL_STAGING_BOUNDARIES_CONFIRMED',
] as const

export const STAGING_PILOT_FIXTURE_APPLY_ENV_KEYS = [
  'WEBSTAR_STAGING_PILOT_FIXTURE_APPLY_AUTHORIZED',
  'WEBXXL_STAGING_PILOT_FIXTURE_APPLY_AUTHORIZED',
] as const

export const STAGING_DB_URL_ENV_KEYS = [
  'WEBSTAR_STAGING_DATABASE_URL',
  'WEBXXL_STAGING_DATABASE_URL',
  'STAGING_DATABASE_URL',
  'DATABASE_URL_STAGING',
] as const

export const STAGING_APP_URL_ENV_KEYS = [
  'WEBSTAR_STAGING_APP_URL',
  'WEBXXL_STAGING_APP_URL',
] as const

export const APP_BASE_URL_ENV_KEYS = ['WEBSTAR_APP_BASE_URL', 'WEBXXL_APP_BASE_URL'] as const

export const SITE_LEAD_INTAKE_BASE_URL_ENV_KEYS = [
  'WEBSTAR_SITE_LEAD_INTAKE_BASE_URL',
  'WEBXXL_SITE_LEAD_INTAKE_BASE_URL',
] as const

export const SITE_LEAD_INTAKE_PUBLIC_KEY_ENV_KEYS = [
  'WEBSTAR_SITE_LEAD_INTAKE_PUBLIC_KEY_ID',
  'WEBXXL_SITE_LEAD_INTAKE_PUBLIC_KEY_ID',
] as const

export const DEPLOYMENT_EVIDENCE_ENV_KEYS = [
  'WEBSTAR_DEPLOYMENT_EVIDENCE',
  'WEBXXL_DEPLOYMENT_EVIDENCE',
] as const

export const DEPLOYMENT_REPORT_ENV_KEYS = [
  'WEBSTAR_DEPLOYMENT_REPORT',
  'WEBXXL_DEPLOYMENT_REPORT',
] as const