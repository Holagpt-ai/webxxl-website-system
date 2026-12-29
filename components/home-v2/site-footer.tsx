import Link from 'next/link'
import { Mail, Phone } from 'lucide-react'
import { siteConfig } from '@/config/site'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { Logo } from '@/components/site/logo'
import { footer, navByBusinessTop, navResources, navServices, PHONE_DISPLAY, PHONE_HREF, type NavLink } from '@/content/home/copy'
import { demos } from '@/content/home/demos'
import { l } from '@/content/types'
import { FooterExampleLink } from './footer-example-link'

const company: NavLink[] = [
  { label: l('About us', 'Sobre nosotros'), href: '/about' },
  { label: l('Pricing', 'Precios'), href: '/#pricing' },
  { label: l('Client Login', 'Acceso de clientes'), href: '/login' },
  { label: l('See Examples', 'Ver ejemplos'), href: '/#examples' },
]

export function SiteFooter({ locale }: { locale: Locale }) {
  const lp = (p: string) => localizePath(locale, p)
  const columns: { title: string; links: NavLink[] }[] = [
    { title: t(footer.services, locale), links: navServices },
    { title: t(footer.customers, locale), links: navByBusinessTop },
    { title: t(footer.company, locale), links: company },
    { title: t(footer.resources, locale), links: navResources },
  ]

  return (
    <footer className="overflow-x-clip border-t bg-muted">
      <div className="mx-auto w-full max-w-7xl px-4 pb-40 pt-14 sm:px-6 sm:pb-32 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div className="flex flex-col gap-4">
            <Link href={lp('/')} aria-label="Webstar"><Logo className="h-10" /></Link>
            <p className="max-w-xs text-base text-muted-foreground">{t(footer.tagline, locale)}</p>
            <a href={PHONE_HREF} className="inline-flex items-center gap-2 text-lg font-semibold hover:text-primary">
              <Phone className="size-5 text-primary" aria-hidden="true" />{PHONE_DISPLAY}
            </a>
            <a href={`mailto:${siteConfig.email}`} className="inline-flex min-w-0 items-center gap-2 break-all text-base hover:text-primary">
              <Mail className="size-5 text-primary" aria-hidden="true" />{siteConfig.email}
            </a>
          </div>
          <nav aria-label="Footer" className="grid min-w-0 grid-cols-2 gap-8 md:grid-cols-4">
            {columns.map((col) => (
              <div key={col.title}>
                <p className="text-base font-bold">{col.title}</p>
                <ul className="mt-3 flex flex-col gap-2">
                  {col.links.map((link) => (
                    <li key={link.href + link.label.en}>
                      {link.filter ? (
                        <FooterExampleLink
                          href={`${lp('/')}?cat=${link.filter}#examples`}
                          filter={link.filter}
                          className="text-base text-muted-foreground hover:text-primary"
                        >
                          {t(link.label, locale)}
                        </FooterExampleLink>
                      ) : (
                        <Link href={lp(link.href)} className="text-base text-muted-foreground hover:text-primary">{t(link.label, locale)}</Link>
                      )}
                    </li>
                  ))}
                  {col.title === t(footer.customers, locale) && (
                    <li>
                      <Link href={lp('/#examples')} className="text-base font-semibold text-primary hover:underline">
                        {t(footer.seeAllExamples(demos.length), locale)} <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t pt-6 text-base text-foreground sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
          <p className="min-w-0">© {new Date().getFullYear()} Webstar. {t(footer.rights, locale)}</p>
          <ul className="flex flex-wrap items-center gap-x-6 gap-y-2 font-semibold">
            <li><Link href={lp('/privacy')} className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:text-primary">{t(footer.privacy, locale)}</Link></li>
            <li><Link href={lp('/terms')} className="inline-flex min-h-11 items-center underline decoration-2 underline-offset-4 hover:text-primary">{t(footer.terms, locale)}</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
