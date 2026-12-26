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
    en: 'Webstar — Websites that grow your business, with CRM built in',
    es: 'Webstar — Sitios web que hacen crecer tu negocio, con CRM integrado',
  } as Localized,
  defaultDescription: {
    en: 'Webstar builds websites, CRM, lead capture, campaigns, hosting and domains for local businesses — one connected system with real human support.',
    es: 'Webstar crea sitios web, CRM, captación de clientes, campañas, hosting y dominios para negocios locales: un sistema conectado con soporte humano real.',
  } as Localized,
  twitterHandle: undefined as string | undefined,
}
