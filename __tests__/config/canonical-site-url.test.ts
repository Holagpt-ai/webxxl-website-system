import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { afterEach, describe, expect, it, vi } from 'vitest'

/** The retired brand domains must never appear in canonical configuration. */
const RETIRED_DOMAIN = /webb?xxl\.com/i

describe('canonical site URL', () => {
  const original = process.env.NEXT_PUBLIC_SITE_URL

  afterEach(() => {
    if (original === undefined) delete process.env.NEXT_PUBLIC_SITE_URL
    else process.env.NEXT_PUBLIC_SITE_URL = original
    vi.resetModules()
  })

  it('falls back to https://webstar.website when NEXT_PUBLIC_SITE_URL is absent', async () => {
    vi.resetModules()
    delete process.env.NEXT_PUBLIC_SITE_URL
    const { siteConfig } = await import('@/config/site')
    expect(siteConfig.url).toBe('https://webstar.website')
    expect(siteConfig.url).not.toMatch(RETIRED_DOMAIN)
  })

  it('reads the canonical URL and email from the central brand config', () => {
    const brand = readFileSync(resolve(process.cwd(), 'config/brand.ts'), 'utf8')
    const site = readFileSync(resolve(process.cwd(), 'config/site.ts'), 'utf8')
    expect(brand).toContain('https://webstar.website')
    expect(brand).toContain('hello@webstar.website')
    expect(brand).not.toMatch(RETIRED_DOMAIN)
    expect(site).toContain('BRAND.url')
    expect(site).not.toMatch(RETIRED_DOMAIN)
  })
})
