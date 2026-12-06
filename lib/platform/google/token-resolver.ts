/** Env-backed handles are limited to Google credential variables so a stored ref cannot read unrelated secrets. */
const ENV_HANDLE_NAME = /^(GOOGLE|GSC|SEO_GOOGLE)_[A-Z0-9_]+$/

import { refreshGoogleAccessTokenFromBundleRef } from '@/lib/platform/google/oauth-token-vault'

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
