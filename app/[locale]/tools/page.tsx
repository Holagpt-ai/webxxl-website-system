import type { Metadata } from 'next'
import Image from 'next/image'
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

const tools: { icon: IconName; href: string; image: string; title: Localized; body: Localized }[] = [
  {
    icon: 'layers',
    image: '/images/showcase/plumbing-hero.png',
    href: '/#examples',
    title: l('Website examples', 'Ejemplos de sitios web'),
    body: l(
      'Browse live sites we built for local businesses and pick the style that fits yours.',
      'Mira sitios en vivo que creamos para negocios locales y elige el estilo que va contigo.',
    ),
  },
  {
    icon: 'card',
    image: '/images/about/workspace.png',
    href: '/#pricing',
    title: l('Plan and price comparison', 'Comparación de planes y precios'),
    body: l(
      'See what each plan includes, from $19.99/mo, side by side.',
      'Compara lo que incluye cada plan, desde $19.99/mes.',
    ),
  },
  {
    icon: 'file',
    image: '/images/demo-shots/restaurant.jpg',
    href: '/blog',
    title: l('Guides and checklists', 'Guías y listas de verificación'),
    body: l(
      'Short, practical articles on getting found on Google and winning more customers.',
      'Artículos cortos y prácticos para aparecer en Google y conseguir más clientes.',
    ),
  },
  {
    icon: 'lifebuoy',
    image: '/images/demo-shots/lawfirm.jpg',
    href: '/support',
    title: l('Help center', 'Centro de ayuda'),
    body: l(
      'Answers on domains, email, edits and everything after launch.',
      'Respuestas sobre dominios, correo, cambios y todo lo que sigue después del lanzamiento.',
    ),
  },
  {
    icon: 'calendar',
    image: '/images/demo-shots/dentist.jpg',
    href: '/solutions/social-scheduler',
    title: l('Free social media scheduler', 'Programador de redes sociales gratis'),
    body: l(
      'Included with every plan. Plan TikTok, Instagram, Facebook and YouTube on one calendar — you approve every post.',
      'Incluido en todos los planes. Planifica TikTok, Instagram, Facebook y YouTube en un calendario: tú apruebas cada publicación.',
    ),
  },
  {
    icon: 'search',
    image: '/images/demo-shots/plumbing.jpg',
    href: '/solutions/local-seo',
    title: l('Get found on Google checklist', 'Lista para aparecer en Google'),
    body: l(
      'What your Google profile, reviews and service pages need so nearby customers find and call you.',
      'Lo que necesitan tu perfil de Google, tus reseñas y tus páginas para que clientes cercanos te encuentren y te llamen.',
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
                className="flex h-full flex-col overflow-hidden rounded-2xl border bg-card transition-colors hover:border-primary"
              >
                <span className="relative block aspect-video w-full">
                  <Image src={tool.image} alt="" fill sizes="(min-width: 640px) 50vw, 100vw" className="object-cover" />
                </span>
                <span className="flex items-start gap-4 p-6">
                <IconTile name={tool.icon} />
                <span className="flex flex-col gap-1">
                  <span className="text-lg font-semibold text-foreground">{t(tool.title, locale)}</span>
                  <span className="text-pretty leading-relaxed text-muted-foreground">{t(tool.body, locale)}</span>
                </span>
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
