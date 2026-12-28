import type { Localized } from '@/lib/i18n/localize'

/**
 * Webstar pricing — v4 (locked).
 * $50 one-time setup on monthly billing; yearly = 2 months free and setup waived.
 * Every plan is a complete website with no page limits. Hosting + SSL included.
 * Domain ($20/yr) and business email ($5/mo) are add-ons.
 *
 * Change prices, plans, badges and promotions here — no component changes needed.
 */
export type PriceModel = 'fixed' | 'startingAt' | 'contact' | 'free'

export type PricingPlan = {
  id: string
  slug: string
  name: Localized
  description: Localized
  priceModel: PriceModel
  priceMonthly?: number | null
  priceAnnual?: number | null
  setupFee?: number | null
  displayPrice?: Localized
  currency: string
  features: Localized<string[]>
  highlighted?: boolean
  badge?: Localized
  promotion?: Localized
  enabled: boolean
  showOnHome: boolean
  ctaLabel: Localized
  ctaHref?: string
}

export const pricingSettings = {
  currency: 'USD',
  showPreliminaryNotice: false,
}

export const pricingPlans: PricingPlan[] = [
  {
    id: 'plan_get_online',
    slug: 'get-online',
    name: { en: 'Get Online', es: 'Ponte en línea' },
    description: { en: 'A complete website, built for you.', es: 'Un sitio web completo, hecho por nosotros.' },
    priceModel: 'fixed',
    priceMonthly: 19.99,
    priceAnnual: 199.9,
    setupFee: 50,
    currency: 'USD',
    features: {
      en: [
        'Complete website built for you',
        'Hosting + SSL (the padlock) included',
        'Quote form, click-to-call and booking link',
        'Google profile setup',
        'Free social media scheduler — all your socials',
        '2 edits per month',
        '2-business-day response',
      ],
      es: [
        'Sitio web completo hecho por nosotros',
        'Hosting + SSL (el candado) incluidos',
        'Formulario de cotización, llamada con un toque y enlace de reservas',
        'Configuración de tu perfil de Google',
        'Programador de redes sociales gratis — todas tus redes',
        '2 cambios al mes',
        'Respuesta en 2 días hábiles',
      ],
    },
    enabled: true,
    showOnHome: true,
    ctaLabel: { en: 'Get Started', es: 'Comenzar' },
  },
  {
    id: 'plan_get_customers',
    slug: 'get-customers',
    name: { en: 'Get Customers', es: 'Consigue clientes' },
    description: { en: 'Everything you need to win more customers.', es: 'Todo para conseguir más clientes.' },
    priceModel: 'fixed',
    priceMonthly: 44.99,
    priceAnnual: 449.9,
    setupFee: 50,
    currency: 'USD',
    features: {
      en: [
        'Everything in Get Online',
        'Google profile managed for you',
        'Review requests sent to your customers',
        'Free social media scheduler — all your socials',
        'Lead inbox (all your requests in one place)',
        'Full online booking',
        'Monthly report',
        '4 edits per month',
        'Next-business-day response',
      ],
      es: [
        'Todo lo de Ponte en línea',
        'Perfil de Google administrado por nosotros',
        'Solicitudes de reseñas a tus clientes',
        'Programador de redes sociales gratis — todas tus redes',
        'Bandeja de clientes (todas tus solicitudes en un solo lugar)',
        'Reservas en línea completas',
        'Informe mensual',
        '4 cambios al mes',
        'Respuesta al siguiente día hábil',
      ],
    },
    highlighted: true,
    badge: { en: 'Most Popular', es: 'Más popular' },
    enabled: true,
    showOnHome: true,
    ctaLabel: { en: 'Get Started', es: 'Comenzar' },
  },
  {
    id: 'plan_grow',
    slug: 'grow',
    name: { en: 'Grow', es: 'Crece' },
    description: { en: 'Sell online and bring customers back.', es: 'Vende en línea y haz que tus clientes regresen.' },
    priceModel: 'fixed',
    priceMonthly: 89.99,
    priceAnnual: 899.9,
    setupFee: 50,
    currency: 'USD',
    features: {
      en: [
        'Everything in Get Customers',
        'Free social media scheduler — all your socials',
        'Online store, up to 50 products',
        'Automatic follow-ups with leads',
        'Campaigns to bring customers back',
        '8 edits per month',
        'Same-day response',
      ],
      es: [
        'Todo lo de Consigue clientes',
        'Programador de redes sociales gratis — todas tus redes',
        'Tienda en línea, hasta 50 productos',
        'Seguimiento automático a tus clientes potenciales',
        'Campañas para que tus clientes regresen',
        '8 cambios al mes',
        'Respuesta el mismo día',
      ],
    },
    enabled: true,
    showOnHome: true,
    ctaLabel: { en: 'Get Started', es: 'Comenzar' },
  },
]

/**
 * Plain-language explanations shown in hover/tap tooltips on pricing
 * feature bullets. Keyed by the exact feature string per locale —
 * features without an entry simply show no info icon.
 */
export const featureTooltips: Localized<Record<string, string>> = { en: {}, es: {} }

export const includedInEveryPlan: Localized<string[]> = {
  en: [
    'Complete website, no page limits',
    'Free social media scheduler for all your socials',
    'Hosting + SSL (the padlock) included',
    'Real human support',
    'No long-term contract',
    'Cancel anytime',
  ],
  es: [
    'Sitio web completo, sin límite de páginas',
    'Programador de redes sociales gratis para todas tus redes',
    'Hosting + SSL (el candado) incluidos',
    'Soporte humano real',
    'Sin contrato a largo plazo',
    'Cancela cuando quieras',
  ],
}

/** Monthly add-ons that plug into any plan ("Add power when you need it"). */
export type PricingAddon = {
  id: string
  name: Localized
  price: Localized
  description: Localized
}

export const pricingAddons: PricingAddon[] = [
  {
    id: 'addon_domain',
    name: { en: 'Domain registration', es: 'Registro de dominio' },
    price: { en: '$20/yr', es: '$20/año' },
    description: {
      en: 'We register and manage your domain for you. Already own one? We connect it free.',
      es: 'Registramos y gestionamos tu dominio por ti. ¿Ya tienes uno? Lo conectamos gratis.',
    },
  },
  {
    id: 'addon_email',
    name: { en: 'Business email', es: 'Correo empresarial' },
    price: { en: '$5/mo', es: '$5/mes' },
    description: {
      en: 'Professional email @yourdomain, set up and managed for you.',
      es: 'Correo profesional @tudominio, configurado y gestionado por nosotros.',
    },
  },
]

/** Done-for-you services ("Labs") — our team runs your marketing. */
export const pricingLabs: PricingAddon[] = [
  {
    id: 'lab_seo',
    name: { en: 'SEO service', es: 'Servicio SEO' },
    price: { en: 'From $290/mo', es: 'Desde $290/mes' },
    description: {
      en: 'Done-for-you search engine optimization that compounds every month.',
      es: 'Optimización para buscadores hecha por nosotros, que crece cada mes.',
    },
  },
  {
    id: 'lab_social',
    name: { en: 'Social media management', es: 'Gestión de redes sociales' },
    price: { en: 'From $190/mo', es: 'Desde $190/mes' },
    description: {
      en: 'Done-for-you posting service: we create, schedule and manage your social content end to end. The scheduler tool itself is already free with every plan.',
      es: 'Servicio de publicación hecho por nosotros: creamos, programamos y gestionamos tu contenido social de principio a fin. La herramienta ya es gratis en todos los planes.',
    },
  },
  {
    id: 'lab_content',
    name: { en: 'Content & video', es: 'Contenido y video' },
    price: { en: 'Custom quote', es: 'Cotización personalizada' },
    description: {
      en: 'Video, photography and AI-accelerated content for your brand.',
      es: 'Video, fotografía y contenido acelerado con IA para tu marca.',
    },
  },
  {
    id: 'lab_shopify',
    name: { en: 'Shopify store build & migration', es: 'Tienda Shopify y migración' },
    price: { en: 'Custom quote', es: 'Cotización personalizada' },
    description: {
      en: 'Custom Shopify theme, app integrations, and full migration from your current platform — products, customers and SEO redirects handled.',
      es: 'Tema Shopify a medida, integración de apps y migración completa desde tu plataforma actual: productos, clientes y redirecciones SEO.',
    },
  },
]

export function getPlans(options: { homeOnly?: boolean } = {}): PricingPlan[] {
  return pricingPlans.filter((p) => p.enabled && (!options.homeOnly || p.showOnHome))
}
