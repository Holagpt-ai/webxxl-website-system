import { describe, expect, it } from 'vitest'
import { computeOrder, formatCents, parseDetails } from '@/lib/checkout/pricing'

describe('checkout pricing math', () => {
  it('monthly Get Online, no add-ons: plan + $50 setup due today', () => {
    const o = computeOrder({ plan: 'get-online', billing: 'monthly', addons: [] })!
    expect(formatCents(o.dueTodayCents)).toBe('$69.99')
    expect(formatCents(o.monthlyCents)).toBe('$19.99')
    expect(o.yearlyCents).toBe(0)
  })

  it('monthly Get Customers + email + domain', () => {
    const o = computeOrder({ plan: 'get-customers', billing: 'monthly', addons: ['email', 'domain'] })!
    // 44.99 + 50 setup + 5 email (first month) + 20 domain (first year)
    expect(formatCents(o.dueTodayCents)).toBe('$119.99')
    expect(formatCents(o.monthlyCents)).toBe('$49.99')
    expect(formatCents(o.yearlyCents)).toBe('$20.00')
  })

  it('annual Grow + SEO Labs: setup waived, plan billed yearly', () => {
    const o = computeOrder({ plan: 'grow', billing: 'annual', addons: ['seo'] })!
    expect(o.lines.find((l) => l.key === 'setup')?.cents).toBe(0)
    expect(formatCents(o.dueTodayCents)).toBe('$1189.90')
    expect(formatCents(o.monthlyCents)).toBe('$290.00')
    expect(formatCents(o.yearlyCents)).toBe('$899.90')
  })

  it('annual is exactly 10x monthly for every plan (2 months free)', () => {
    for (const slug of ['get-online', 'get-customers', 'grow']) {
      const m = computeOrder({ plan: slug, billing: 'monthly', addons: [] })!
      const a = computeOrder({ plan: slug, billing: 'annual', addons: [] })!
      expect(a.plan.annualCents).toBe(m.plan.monthlyCents * 10)
    }
  })

  it('all add-ons on monthly Grow', () => {
    const o = computeOrder({ plan: 'grow', billing: 'monthly', addons: ['domain', 'email', 'location', 'seo', 'social'] })!
    // monthly add-ons 5+40+290+190 = 525; due = 89.99 + 50 + 525 + 20
    expect(formatCents(o.dueTodayCents)).toBe('$684.99')
    expect(formatCents(o.monthlyCents)).toBe('$614.99')
  })

  it('ignores unknown add-ons and rejects unknown plans', () => {
    expect(computeOrder({ plan: 'nope', billing: 'monthly', addons: [] })).toBeNull()
    const o = computeOrder({ plan: 'grow', billing: 'monthly', addons: ['bogus', 'email', 'email'] })!
    expect(o.addons.map((a) => a.id)).toEqual(['email'])
  })

  it('validates details', () => {
    const ok = { businessName: 'A', ownerName: 'B', email: 'a@b.co', phone: '239-205-0449', city: '', industry: '' }
    expect(parseDetails(ok)).not.toBeNull()
    expect(parseDetails({ ...ok, email: 'bad' })).toBeNull()
    expect(parseDetails({ ...ok, phone: '12' })).toBeNull()
    expect(parseDetails({ ...ok, businessName: '' })).toBeNull()
  })
})
