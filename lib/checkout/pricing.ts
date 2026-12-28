import { getPlans } from '@/config/pricing'
import type { Localized } from '@/lib/i18n/localize'

/**
 * Single source of truth for checkout math. The client uses it for the running total
 * and the server recomputes from the same function, so a tampered request can never
 * change what is charged. All amounts are integer cents.
 */

export type Billing = 'monthly' | 'annual'
export type Interval = 'month' | 'year'

export const SETUP_FEE_CENTS = 5000

export type CheckoutPlan = {
  slug: string
  name: Localized
  description: Localized
  features: Localized<string[]>
  monthlyCents: number
  annualCents: number
  popular: boolean
}

export const checkoutPlans: CheckoutPlan[] = getPlans()
  .filter((p) => p.priceModel === 'fixed' && p.priceMonthly != null && p.priceAnnual != null)
  .map((p) => ({
    slug: p.slug,
    name: p.name,
    description: p.description,
    features: p.features,
    monthlyCents: Math.round(p.priceMonthly! * 100),
    annualCents: Math.round(p.priceAnnual! * 100),
    popular: Boolean(p.highlighted),
  }))

export type CheckoutAddon = {
  id: 'domain' | 'email' | 'location' | 'seo' | 'social'
  name: Localized
  description: Localized
  cents: number
  interval: Interval
}

export const checkoutAddons: CheckoutAddon[] = [
  {
    id: 'domain',
    name: { en: 'Domain registration', es: 'Registro de dominio' },
    description: { en: 'We register and manage your domain.', es: 'Registramos y gestionamos tu dominio.' },
    cents: 2000,
    interval: 'year',
  },
  {
    id: 'email',
    name: { en: 'Business email', es: 'Correo empresarial' },
    description: { en: 'Professional email @yourdomain.', es: 'Correo profesional @tudominio.' },
    cents: 500,
    interval: 'month',
  },
  {
    id: 'location',
    name: { en: 'Extra location', es: 'Ubicación adicional' },
    description: { en: 'Add one more location to your site.', es: 'Agrega otra ubicación a tu sitio.' },
    cents: 4000,
    interval: 'month',
  },
  {
    id: 'seo',
    name: { en: 'SEO Labs', es: 'SEO Labs' },
    description: { en: 'Done-for-you search engine optimization.', es: 'Optimización para buscadores hecha por nosotros.' },
    cents: 29000,
    interval: 'month',
  },
  {
    id: 'social',
    name: { en: 'Social Labs', es: 'Social Labs' },
    description: { en: 'Done-for-you posting service — we create and manage your social content. The scheduler tool is already free with every plan.', es: 'Servicio de publicación hecho por nosotros: creamos y gestionamos tu contenido social. La herramienta ya es gratis en todos los planes.' },
    cents: 19000,
    interval: 'month',
  },
]

export const DEFAULT_PLAN = 'get-customers'

export function findPlan(slug: string | null | undefined): CheckoutPlan | undefined {
  return checkoutPlans.find((p) => p.slug === slug)
}

export function parseBilling(value: string | null | undefined): Billing {
  return value === 'annual' || value === 'yearly' ? 'annual' : 'monthly'
}

export type OrderLine = {
  key: string
  name: Localized
  cents: number
  interval: Interval | 'once'
  /** True when the line is intentionally free (annual setup). */
  waived?: boolean
}

export type OrderInput = { plan: string; billing: Billing; addons: string[] }

export type OrderTotals = {
  plan: CheckoutPlan
  billing: Billing
  addons: CheckoutAddon[]
  lines: OrderLine[]
  /** Charged right now: first plan period + setup + first month of monthly add-ons + first year of domain. */
  dueTodayCents: number
  /** Recurring every month after today. */
  monthlyCents: number
  /** Recurring every year after today. */
  yearlyCents: number
}

/** Returns null when the plan is unknown. Unknown or duplicate add-ons are dropped. */
export function computeOrder(input: OrderInput): OrderTotals | null {
  const plan = findPlan(input.plan)
  if (!plan) return null
  const billing: Billing = input.billing === 'annual' ? 'annual' : 'monthly'
  const addons = checkoutAddons.filter((a) => input.addons.includes(a.id))

  const planCents = billing === 'annual' ? plan.annualCents : plan.monthlyCents
  const setupCents = billing === 'annual' ? 0 : SETUP_FEE_CENTS

  const lines: OrderLine[] = [
    { key: 'plan', name: plan.name, cents: planCents, interval: billing === 'annual' ? 'year' : 'month' },
    { key: 'setup', name: { en: 'One-time setup', es: 'Configuración única' }, cents: setupCents, interval: 'once', waived: billing === 'annual' },
    ...addons.map((a) => ({ key: a.id, name: a.name, cents: a.cents, interval: a.interval })),
  ]

  const monthlyAddons = addons.filter((a) => a.interval === 'month').reduce((sum, a) => sum + a.cents, 0)
  const yearlyAddons = addons.filter((a) => a.interval === 'year').reduce((sum, a) => sum + a.cents, 0)

  return {
    plan,
    billing,
    addons,
    lines,
    dueTodayCents: planCents + setupCents + monthlyAddons + yearlyAddons,
    monthlyCents: (billing === 'monthly' ? plan.monthlyCents : 0) + monthlyAddons,
    yearlyCents: (billing === 'annual' ? plan.annualCents : 0) + yearlyAddons,
  }
}

export function formatCents(cents: number): string {
  return `$${(cents / 100).toFixed(2)}`
}

export type CheckoutDetails = {
  businessName: string
  ownerName: string
  email: string
  phone: string
  city: string
  industry: string
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const cap = (value: unknown, max: number) => (typeof value === 'string' ? value.trim().slice(0, max) : '')

/** Normalises untrusted details. Returns null when a required field is missing or invalid. */
export function parseDetails(raw: Partial<Record<keyof CheckoutDetails, unknown>>): CheckoutDetails | null {
  const details: CheckoutDetails = {
    businessName: cap(raw.businessName, 160),
    ownerName: cap(raw.ownerName, 120),
    email: cap(raw.email, 200),
    phone: cap(raw.phone, 40),
    city: cap(raw.city, 120),
    industry: cap(raw.industry, 80),
  }
  if (!details.businessName || !details.ownerName) return null
  if (!EMAIL.test(details.email)) return null
  if (details.phone.replace(/\D/g, '').length < 7) return null
  return details
}
