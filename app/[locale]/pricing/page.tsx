import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { isEnabled } from '@/config/features'
import { getPlans } from '@/config/pricing'
import { pricingPage } from '@/content/pages'
import { getPageContext, resolveLocale } from '@/lib/i18n/server'
import { t } from '@/lib/i18n/localize'
import { buildMetadata } from '@/lib/seo'
import { Section, SectionHeader } from '@/components/site/primitives'
import { PageHero } from '@/components/blocks/page-hero'
import { PricingCards } from '@/components/blocks/pricing-cards'
import { FeatureGrid } from '@/components/blocks/cards'
import { FaqSection } from '@/components/blocks/faq-section'
import { CtaBand } from '@/components/blocks/cta-band'
import { l } from '@/content/types'

type Props = { params: Promise<{ locale: string }> }

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return buildMetadata({ locale, path: '/pricing', title: t(pricingPage.eyebrow, locale), description: t(pricingPage.description, locale) })
}

export default async function PricingPage({ params }: Props) {
  if (!isEnabled('pricing')) notFound()
  const { locale, dict } = await getPageContext(params)
  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[{ label: dict.nav.pricing, href: '/pricing' }]}
        eyebrow={t(pricingPage.eyebrow, locale)}
        title={t(pricingPage.title, locale)}
        description={t(pricingPage.description, locale)}
      />
      <Section labelledBy="plans-title">
        <h2 id="plans-title" className="sr-only">
          {dict.nav.pricing}
        </h2>
        <PricingCards plans={getPlans()} locale={locale} />
      </Section>

      <Section tone="muted" labelledBy="compare-title">
        <SectionHeader
          id="compare-title"
          eyebrow={t(l('Compare', 'Compara'), locale)}
          title={t(l('Webstar vs doing it yourself vs an agency', 'Webstar contra hacerlo tú o una agencia'), locale)}
          description={t(l('Annual plans: 2 months free and the $50 setup waived — Get Online $199.90/yr, Get Customers $449.90/yr, Grow $899.90/yr.', 'Planes anuales: 2 meses gratis y sin la tarifa inicial de $50. Ponte en línea $199.90/año, Consigue Clientes $449.90/año, Crece $899.90/año.'), locale)}
        />
        <div className="mt-10 overflow-x-auto rounded-2xl border bg-card">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead>
              <tr className="border-b">
                <th className="p-4 font-semibold">{t(l('What you get', 'Lo que recibes'), locale)}</th>
                <th className="bg-primary p-4 font-semibold text-primary-foreground">Webstar</th>
                <th className="p-4 font-semibold">{t(l('DIY builders', 'Hazlo tú mismo'), locale)}</th>
                <th className="p-4 font-semibold">{t(l('Agencies', 'Agencias'), locale)}</th>
              </tr>
            </thead>
            <tbody>
              {[
                [l('Built for you, live in 5 days', 'Hecho por nosotros, en línea en 5 días'), '✓', '✕', '✕'],
                [l('Complete website, no page limits', 'Sitio completo, sin límite de páginas'), '✓', '✓', '✓'],
                [l('Free social media scheduler included', 'Programador de redes sociales gratis incluido'), '✓', '✕', '✕'],
                [l('Quote requests straight to your phone', 'Cotizaciones directo a tu teléfono'), '✓', '✕', '✓'],
                [l('Edits done for you every month', 'Cambios hechos por nosotros cada mes'), '✓', '✕', '✓'],
                [l('English & Spanish support', 'Soporte en inglés y español'), '✓', '✕', '✕'],
                [l('30-day money-back guarantee', 'Garantía de devolución de 30 días'), '✓', '✕', '✕'],
              ].map(([label, a, b, c]) => (
                <tr key={label.en} className="border-b last:border-0">
                  <td className="p-4">{t(label, locale)}</td>
                  <td className="bg-primary/5 p-4 font-bold text-primary">{a}</td>
                  <td className="p-4 text-muted-foreground">{b}</td>
                  <td className="p-4 text-muted-foreground">{c}</td>
                </tr>
              ))}
              <tr>
                <td className="p-4 font-semibold">{t(l('Total to start', 'Total para empezar'), locale)}</td>
                <td className="bg-primary/5 p-4 font-bold text-primary">$50 + $19.99/mo</td>
                <td className="p-4 text-muted-foreground">{t(l('Your time, every month', 'Tu tiempo, cada mes'), locale)}</td>
                <td className="p-4 text-muted-foreground">$1,500–$3,000+</td>
              </tr>
            </tbody>
          </table>
        </div>
      </Section>
      <Section tone="muted" labelledBy="guarantee-title">
        <SectionHeader
          id="guarantee-title"
          eyebrow={t(pricingPage.guaranteeEyebrow, locale)}
          title={t(pricingPage.guaranteeTitle, locale)}
        />
        <div className="mt-10">
          <FeatureGrid items={pricingPage.guarantee} locale={locale} columns={3} />
        </div>
      </Section>
      <Section labelledBy="included-title">
        <SectionHeader id="included-title" title={t(pricingPage.includedTitle, locale)} />
        <div className="mt-10">
          <FeatureGrid items={pricingPage.included} locale={locale} columns={3} />
        </div>
      </Section>
      <Section labelledBy="addons-title">
        <SectionHeader
          id="addons-title"
          eyebrow={t(pricingPage.addonsEyebrow, locale)}
          title={t(pricingPage.addonsTitle, locale)}
          description={t(pricingPage.addonsDescription, locale)}
        />
        <div className="mt-10">
          <FeatureGrid items={pricingPage.addons} locale={locale} columns={3} />
        </div>
      </Section>
      <Section tone="muted" labelledBy="labs-title">
        <SectionHeader
          id="labs-title"
          eyebrow={t(pricingPage.labsEyebrow, locale)}
          title={t(pricingPage.labsTitle, locale)}
          description={t(pricingPage.labsDescription, locale)}
        />
        <div className="mt-10">
          <FeatureGrid items={pricingPage.labs} locale={locale} columns={3} />
        </div>
      </Section>
      <FaqSection
        eyebrow={dict.sections.faqEyebrow}
        title={dict.sections.faqTitle}
        items={pricingPage.faq.map((f) => ({ question: t(f.question, locale), answer: t(f.answer, locale) }))}
      />
      <CtaBand locale={locale} />
    </>
  )
}
