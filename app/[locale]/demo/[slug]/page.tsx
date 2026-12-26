import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { Playfair_Display, Poppins } from 'next/font/google'
import { demos } from '@/content/home/demos'
import { locales } from '@/lib/i18n/config'
import { resolveLocale } from '@/lib/i18n/server'
import { t } from '@/lib/i18n/localize'
import { buildMetadata } from '@/lib/seo'
import { DemoSite } from '@/components/home-v2/demo-site'

const serif = Playfair_Display({ subsets: ['latin'], variable: '--font-demo-serif', display: 'swap' })
const display = Poppins({ subsets: ['latin'], weight: ['600', '700'], variable: '--font-demo-display', display: 'swap' })

type Props = { params: Promise<{ locale: string; slug: string }> }

export const dynamicParams = false

export function generateStaticParams() {
  return locales.flatMap((l) => demos.map((d) => ({ locale: l.code, slug: d.slug })))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const locale = await resolveLocale(params)
  const demo = demos.find((d) => d.slug === slug)
  if (!demo) return {}
  return buildMetadata({
    locale,
    path: `/demo/${slug}`,
    title: `${demo.business} — ${locale === 'es' ? 'Diseño de ejemplo' : 'Example design'}`,
    description: t(demo.heroSub, locale),
    noIndex: true,
  })
}

export default async function DemoPage({ params }: Props) {
  const { slug } = await params
  const locale = await resolveLocale(params)
  const demo = demos.find((d) => d.slug === slug)
  if (!demo) notFound()
  return <DemoSite demo={demo} locale={locale} fontClass={`${serif.variable} ${display.variable}`} />
}
