import { BRAND } from '@/config/brand'
import type { Localized } from '@/lib/i18n/localize'

export const siteConfig = {
  name: BRAND.name,
  /** Set NEXT_PUBLIC_SITE_URL in production; used for canonical URLs, sitemap and Open Graph. */
  url: (process.env.NEXT_PUBLIC_SITE_URL ?? BRAND.url).replace(/\/$/, ''),
  email: BRAND.email,
  responseTime: { en: 'We reply within one business day.', es: 'Respondemos en un día hábil.' } as Localized,
  hours: { en: 'Monday–Friday, 9am–6pm', es: 'Lunes a viernes, 9am–6pm' } as Localized,
  defaultTitle: {
    en: 'Webstar — Small business websites in 5 days for $50, free social scheduler included',
    es: 'Webstar — Sitios web para negocios en 5 días por $50, programador social gratis incluido',
  } as Localized,
  defaultDescription: {
    en: 'Webstar builds your small business website in 5 days for $50, then $19.99/mo — hosting, quote requests to your phone and a free social media scheduler included. English and Spanish support, 30-day money-back guarantee.',
    es: 'Webstar crea el sitio web de tu negocio en 5 días por $50, después $19.99/mes: hosting, cotizaciones a tu teléfono y programador de redes sociales gratis incluidos. Atención en inglés y español, garantía de 30 días.',
  } as Localized,
  twitterHandle: undefined as string | undefined,
}
