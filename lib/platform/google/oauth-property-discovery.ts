import { validateGooglePropertyRef } from '@/lib/platform/google/property-ref'
import type { GoogleAnalyticsProviderKey } from '@/lib/platform/google/types'
import type { SeoResult } from '@/lib/platform/seo/types'

export type GoogleOAuthDiscoveryTransport = {
  getJson(input: { url: string; accessToken: string }): Promise<{ status: number; json: unknown }>
}

function ga4PropertyNumericId(propertyRef: string): string | null {
  const match = propertyRef.match(/^properties\/(\d+)/)
  return match?.[1] ?? null
}

function gbpLocationNumericId(propertyRef: string): string | null {
  const direct = propertyRef.match(/^locations\/(\d+)$/)
  if (direct) return direct[1]!
  const nested = propertyRef.match(/^accounts\/\d+\/locations\/(\d+)$/)
  return nested?.[1] ?? null
}

/**
 * Verifies the requested property/location appears in a provider list response.
 * Live discovery runs only when a transport is supplied (mock in tests; egress flags gate production).
 */
export async function verifyGoogleOAuthPropertyDiscovery(input: {
  provider: GoogleAnalyticsProviderKey
  propertyRef: string
  accessToken: string | null
  transport?: GoogleOAuthDiscoveryTransport
}): Promise<SeoResult<{ ownershipVerified: boolean }>> {
  const validated = validateGooglePropertyRef(input.provider, input.propertyRef)
  if (!validated.ok) return validated

  if (!input.accessToken || !input.transport) {
    return { ok: true, value: { ownershipVerified: false } }
  }

  if (input.provider === 'GA4') {
    const propertyId = ga4PropertyNumericId(validated.value.normalizedRef)
    if (!propertyId) {
      return { ok: false, code: 'VALIDATION', message: 'GA4 property id could not be resolved' }
    }
    const response = await input.transport.getJson({
      url: 'https://analyticsadmin.googleapis.com/v1beta/accountSummaries?pageSize=200',
      accessToken: input.accessToken,
    })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, code: 'FORBIDDEN', message: 'GA4 property discovery authorization failed' }
    }
    if (response.status >= 400) {
      return { ok: false, code: 'FORBIDDEN', message: `GA4 property discovery HTTP ${response.status}` }
    }
    const json = response.json as { accountSummaries?: Array<{ propertySummaries?: Array<{ property?: string }> }> }
    const refs = (json.accountSummaries ?? []).flatMap((row) =>
      (row.propertySummaries ?? []).map((p) => p.property ?? ''),
    )
    const discovered = refs.some((ref) => ref === `properties/${propertyId}` || ref.endsWith(`/properties/${propertyId}`))
    return { ok: true, value: { ownershipVerified: discovered } }
  }

  if (input.provider === 'GBP') {
    const locationId = gbpLocationNumericId(validated.value.normalizedRef)
    if (!locationId) {
      return { ok: false, code: 'VALIDATION', message: 'GBP location id could not be resolved' }
    }
    const response = await input.transport.getJson({
      url: 'https://mybusinessbusinessinformation.googleapis.com/v1/locations?pageSize=100&readMask=name',
      accessToken: input.accessToken,
    })
    if (response.status === 401 || response.status === 403) {
      return { ok: false, code: 'FORBIDDEN', message: 'GBP location discovery authorization failed' }
    }
    if (response.status >= 400) {
      return { ok: false, code: 'FORBIDDEN', message: `GBP location discovery HTTP ${response.status}` }
    }
    const json = response.json as { locations?: Array<{ name?: string }> }
    const discovered = (json.locations ?? []).some((row) => {
      const name = row.name ?? ''
      return name === `locations/${locationId}` || name.endsWith(`/locations/${locationId}`)
    })
    return { ok: true, value: { ownershipVerified: discovered } }
  }

  return { ok: true, value: { ownershipVerified: false } }
}

export function propertyKindForGoogleProvider(provider: GoogleAnalyticsProviderKey): string {
  switch (provider) {
    case 'GSC':
      return 'gsc_site'
    case 'GA4':
      return 'ga4_property'
    case 'GBP':
      return 'gbp_location'
  }
}