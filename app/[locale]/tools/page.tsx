import type { Metadata } from 'next'
import { l } from '@/content/types'
import type { IconName } from '@/lib/icons'
import { getPageContext, resolveLocale } from '@/lib/i18n/server'
import { t, type Localized } from '@/lib/i18n/localize'
import { buildMetadata } from '@/lib/seo'
import { PageHero } from '@/components/blocks/page-hero'
import { CtaBand } from '@/components/blocks/cta-band'
import { IconTile, LocaleLink, Section } from '@/components/site/primitives'

type Props = { params: Promise<{ locale: string }> }

const copy = {
  eyebrow: l('Free tools', 'Herramientas gratis'),
  title: l('Free tools and guides for local business owners', 'Herramientas y guías gratis para dueños de negocios locales'),
  description: l(
    'Everything here is free to use. No sign-up, no sales call.',
    'Todo aquí es gratis. Sin registro y sin llamadas de ventas.',
  ),
}

const tools: { icon: IconName; href: string; title: Localized; body: Localized }[] = [
  {
    icon: 'layers',
    href: '/#examples',
    title: l('Website examples', 'Ejemplos de sitios web'),
    body: l(
      'Browse live sites we built for local businesses and pick the style that fits yours.',
      'Mira sitios en vivo que creamos para negocios locales y elige el estilo que va contigo.',
    ),
  },
  {
    icon: 'card',
    href: '/#pricing',
    title: l('Plan and price comparison', 'Comparación de planes y precios'),
    body: l(
      'See what each plan includes, from $19.99/mo, side by side.',
      'Compara lo que incluye cada plan, desde $19.99/mes.',
    ),
  },
  {
    icon: 'file',
    href: '/blog',
    title: l('Guides and checklists', 'Guías y listas de verificación'),
    body: l(
      'Short, practical articles on getting found on Google and winning more customers.',
      'Artículos cortos y prácticos para aparecer en Google y conseguir más clientes.',
    ),
  },
  {
    icon: 'lifebuoy',
    href: '/support',
    title: l('Help center', 'Centro de ayuda'),
    body: l(
      'Answers on domains, email, edits and everything after launch.',
      'Respuestas sobre dominios, correo, cambios y todo lo que sigue después del lanzamiento.',
    ),
  },
]

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return buildMetadata({ locale, path: '/tools', title: t(copy.eyebrow, locale), description: t(copy.description, locale) })
}

export default async function ToolsPage({ params }: Props) {
  const { locale } = await getPageContext(params)
  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[{ label: t(copy.eyebrow, locale), href: '/tools' }]}
        eyebrow={t(copy.eyebrow, locale)}
        title={t(copy.title, locale)}
        description={t(copy.description, locale)}
      />
      <Section labelledBy="tools-list">
        <h2 id="tools-list" className="sr-only">
          {t(copy.eyebrow, locale)}
        </h2>
        <ul className="grid gap-4 sm:grid-cols-2">
          {tools.map((tool) => (
            <li key={tool.href}>
              <LocaleLink
                locale={locale}
                href={tool.href}
                className="flex h-full items-start gap-4 rounded-2xl border bg-card p-6 transition-colors hover:border-primary"
              >
                <IconTile name={tool.icon} />
                <span className="flex flex-col gap-1">
                  <span className="text-lg font-semibold text-foreground">{t(tool.title, locale)}</span>
                  <span className="text-pretty leading-relaxed text-muted-foreground">{t(tool.body, locale)}</span>
                </span>
              </LocaleLink>
            </li>
          ))}
        </ul>
      </Section>
      <CtaBand locale={locale} />
    </>
  )
}
