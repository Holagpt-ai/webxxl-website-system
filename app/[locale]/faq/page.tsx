import type { Metadata } from 'next'
import { faq } from '@/content/home/copy'
import { l } from '@/content/types'
import { getPageContext, resolveLocale } from '@/lib/i18n/server'
import { t } from '@/lib/i18n/localize'
import { buildMetadata } from '@/lib/seo'
import { PageHero } from '@/components/blocks/page-hero'
import { FaqSection } from '@/components/blocks/faq-section'
import { CtaBand } from '@/components/blocks/cta-band'

type Props = { params: Promise<{ locale: string }> }

const copy = {
  eyebrow: l('FAQ', 'Preguntas frecuentes'),
  title: l('Questions owners ask us', 'Preguntas que nos hacen los dueños'),
  description: l(
    'Straight answers about timing, what we need from you, editing, Spanish support and cancelling.',
    'Respuestas claras sobre tiempos, lo que necesitamos de ti, cambios, soporte en español y cancelaciones.',
  ),
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return buildMetadata({ locale, path: '/faq', title: t(copy.eyebrow, locale), description: t(copy.description, locale) })
}

export default async function FaqPage({ params }: Props) {
  const { locale } = await getPageContext(params)
  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[{ label: t(copy.eyebrow, locale), href: '/faq' }]}
        eyebrow={t(copy.eyebrow, locale)}
        title={t(copy.title, locale)}
        description={t(copy.description, locale)}
      />
      <FaqSection
        title={t(faq.title, locale)}
        items={faq.items.map((item) => ({ question: t(item.q, locale), answer: t(item.a, locale) }))}
      />
      <CtaBand locale={locale} />
    </>
  )
}
