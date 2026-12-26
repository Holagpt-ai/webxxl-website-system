/**
 * ESM env bridge for scripts (mirrors config/legacy-env.ts).
 */

export function readEnv(env, webstarKey, legacyWebxxlKey) {
  const primary = env[webstarKey]?.trim();
  if (primary) return primary;
  const legacy = env[legacyWebxxlKey]?.trim();
  return legacy || undefined;
}

export function readEnvFlag(env, webstarKey, legacyWebxxlKey) {
  return readEnv(env, webstarKey, legacyWebxxlKey) === '1';
}

export function readEnvFirst(env, keys) {
  for (const key of keys) {
    const v = env[key]?.trim();
    if (v) return v;
  }
  return undefined;
}

export const STAGING_DATABASE_IDENTITY_ENV_KEYS = [
  'WEBSTAR_STAGING_DATABASE_IDENTITY',
  'WEBXXL_STAGING_DATABASE_IDENTITY',
  'STAGING_DATABASE_IDENTITY',
];

export const PRODUCTION_DATABASE_IDENTITY_ENV_KEYS = [
  'WEBSTAR_PRODUCTION_DATABASE_IDENTITY',
  'WEBXXL_PRODUCTION_DATABASE_IDENTITY',
  'PRODUCTION_DATABASE_IDENTITY',
];

export const STAGING_BOUNDARIES_CONFIRMED_ENV_KEYS = [
  'WEBSTAR_STAGING_BOUNDARIES_CONFIRMED',
  'WEBXXL_STAGING_BOUNDARIES_CONFIRMED',
];

export const STAGING_PILOT_FIXTURE_APPLY_ENV_KEYS = [
  'WEBSTAR_STAGING_PILOT_FIXTURE_APPLY_AUTHORIZED',
  'WEBXXL_STAGING_PILOT_FIXTURE_APPLY_AUTHORIZED',
];

export const STAGING_DB_URL_ENV_KEYS = [
  'WEBSTAR_STAGING_DATABASE_URL',
  'WEBXXL_STAGING_DATABASE_URL',
  'STAGING_DATABASE_URL',
  'DATABASE_URL_STAGING',
];

export const STAGING_APP_URL_ENV_KEYS = ['WEBSTAR_STAGING_APP_URL', 'WEBXXL_STAGING_APP_URL'];

export const APP_BASE_URL_ENV_KEYS = ['WEBSTAR_APP_BASE_URL', 'WEBXXL_APP_BASE_URL'];

export const SITE_LEAD_INTAKE_BASE_URL_ENV_KEYS = [
  'WEBSTAR_SITE_LEAD_INTAKE_BASE_URL',
  'WEBXXL_SITE_LEAD_INTAKE_BASE_URL',
];

export const SITE_LEAD_INTAKE_PUBLIC_KEY_ENV_KEYS = [
  'WEBSTAR_SITE_LEAD_INTAKE_PUBLIC_KEY_ID',
  'WEBXXL_SITE_LEAD_INTAKE_PUBLIC_KEY_ID',
];

export const DEPLOYMENT_EVIDENCE_ENV_KEYS = ['WEBSTAR_DEPLOYMENT_EVIDENCE', 'WEBXXL_DEPLOYMENT_EVIDENCE'];

export const DEPLOYMENT_REPORT_ENV_KEYS = ['WEBSTAR_DEPLOYMENT_REPORT', 'WEBXXL_DEPLOYMENT_REPORT'];