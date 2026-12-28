import type { Metadata } from 'next'
import { siteConfig } from '@/config/site'
import { homeSeo, PHONE_HREF, planOptions } from '@/content/home/copy'
import { demos } from '@/content/home/demos'
import { resolveLocale } from '@/lib/i18n/server'
import { t } from '@/lib/i18n/localize'
import { buildMetadata } from '@/lib/seo'
import { JsonLd } from '@/components/blocks/breadcrumbs'
import { Hero } from '@/components/home-v2/hero'
import { Comparison } from '@/components/home-v2/comparison'
import { Examples } from '@/components/home-v2/examples'
import { Steps, Benefits } from '@/components/home-v2/steps-benefits'
import { Pricing } from '@/components/home-v2/pricing'
import { WithWithout } from '@/components/home-v2/with-without'
import { Scheduler } from '@/components/home-v2/scheduler'
import { FaqAndForm } from '@/components/home-v2/faq-and-form'
import { LeadProvider } from '@/components/home-v2/lead-form'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<{ type?: string; plan?: string }>
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return buildMetadata({
    locale,
    path: '/',
    title: t(homeSeo.title, locale).replace(/ \| Webstar$/, ''),
    description: t(homeSeo.description, locale),
  })
}

export default async function HomePage({ params, searchParams }: Props) {
  const locale = await resolveLocale(params)
  const { type, plan } = await searchParams
  const initialType = demos.some((d) => d.businessType === type) ? (type as string) : ''
  const initialPlan = planOptions.some((p) => p.value === plan) ? (plan as string) : ''

  return (
    <LeadProvider initialPlan={initialPlan}>
      <Hero locale={locale} />
      <Comparison locale={locale} />
      <Examples locale={locale} />
      <Steps locale={locale} />
      <Benefits locale={locale} />
      <Scheduler locale={locale} />
      <WithWithout locale={locale} />
      <Pricing locale={locale} />
      <FaqAndForm locale={locale} initialType={initialType} />
      <JsonLd
        data={{
          '@context': 'https://schema.org',
          '@type': 'LocalBusiness',
          name: siteConfig.name,
          url: siteConfig.url,
          email: siteConfig.email,
          telephone: PHONE_HREF.replace('tel:', ''),
          description: t(homeSeo.description, locale),
          areaServed: 'US',
          priceRange: '$19.99-$89.99/mo',
          availableLanguage: ['English', 'Spanish'],
          makesOffer: [
            { '@type': 'Offer', name: 'Get Online', price: '19.99', priceCurrency: 'USD' },
            { '@type': 'Offer', name: 'Get Customers', price: '44.99', priceCurrency: 'USD' },
            { '@type': 'Offer', name: 'Grow', price: '89.99', priceCurrency: 'USD' },
          ],
        }}
      />
    </LeadProvider>
  )
}
