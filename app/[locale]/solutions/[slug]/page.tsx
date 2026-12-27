import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'
import { localizePath } from '@/lib/i18n/localize'
import { getService, getServices } from '@/content/services'
import { localeCodes } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { resolveLocale } from '@/lib/i18n/server'
import { topLevelServices } from '@/lib/routes'
import { ServicePage, serviceMetadata } from '@/components/templates/service-page'

type Props = { params: Promise<{ locale: string; slug: string }> }

export const dynamicParams = false

/** Short slugs used in older footer and marketing links; each redirects to its canonical page. */
const slugAliases: Record<string, string> = {
  websites: '/solutions/website-design',
  seo: '/#benefits',
  leads: '/solutions/lead-capture',
  'social-media': '/solutions/campaigns',
  'sell-bookings': '/solutions/ecommerce',
}

export function generateStaticParams() {
  return localeCodes.flatMap((locale) => [
    ...getServices()
      .filter((s) => !topLevelServices[s.slug])
      .map((s) => ({ locale, slug: s.slug })),
    ...Object.keys(slugAliases).map((slug) => ({ locale, slug })),
  ])
}

async function load(params: Props['params']) {
  const locale = await resolveLocale(params)
  const { slug } = await params
  const alias = slugAliases[slug]
  if (alias) redirect(localizePath(locale, alias))
  const service = getService(slug)
  if (!service || topLevelServices[slug]) notFound()
  return { locale, service }
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { locale, service } = await load(params)
  return serviceMetadata(service, locale)
}

export default async function SolutionDetailPage({ params }: Props) {
  const { locale, service } = await load(params)
  const dict = getDictionary(locale)
  return <ServicePage service={service} locale={locale} parent={{ label: dict.nav.solutions, href: '/solutions' }} />
}
