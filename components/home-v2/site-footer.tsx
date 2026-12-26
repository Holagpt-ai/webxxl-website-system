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
    <footer className="border-t bg-muted">
      <div className="mx-auto w-full max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-[1fr_2fr]">
          <div className="flex flex-col gap-4">
            <Link href={lp('/')} aria-label="Webstar"><Logo className="h-10" /></Link>
            <p className="max-w-xs text-base text-muted-foreground">{t(footer.tagline, locale)}</p>
            <a href={PHONE_HREF} className="inline-flex items-center gap-2 text-lg font-semibold hover:text-primary">
              <Phone className="size-5 text-primary" aria-hidden="true" />{PHONE_DISPLAY}
            </a>
            <a href={`mailto:${siteConfig.email}`} className="inline-flex items-center gap-2 text-base hover:text-primary">
              <Mail className="size-5 text-primary" aria-hidden="true" />{siteConfig.email}
            </a>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-8 md:grid-cols-4">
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
                      <Link href={lp('/#examples')} className="whitespace-nowrap text-base font-semibold text-primary hover:underline">
                        {t(footer.seeAllExamples(demos.length), locale)} <span aria-hidden="true">&rarr;</span>
                      </Link>
                    </li>
                  )}
                </ul>
              </div>
            ))}
          </nav>
        </div>
        <div className="mt-12 flex flex-col gap-3 border-t pt-6 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>© {new Date().getFullYear()} Webstar. {t(footer.rights, locale)}</p>
          <ul className="flex gap-5">
            <li><Link href={lp('/privacy')} className="hover:text-primary">{t(footer.privacy, locale)}</Link></li>
            <li><Link href={lp('/terms')} className="hover:text-primary">{t(footer.terms, locale)}</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
