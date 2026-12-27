import Link from 'next/link'
import { Phone } from 'lucide-react'
import { ctas } from '@/config/ctas'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { LanguageSwitcher } from '@/components/site/language-switcher'
import { Logo } from '@/components/site/logo'
import {
  PHONE_DISPLAY,
  PHONE_HREF,
  navByBusiness,
  navByGoal,
  navResources,
  navServices,
  ui,
  type NavLink,
} from '@/content/home/copy'
import { DesktopMenus, MobileMenu, type NavItem } from './header-menus'

export function SiteHeader({ locale }: { locale: Locale }) {
  const lp = (p: string) => localizePath(locale, p)
  const map = (links: NavLink[]) =>
    links.map((x) => ({
      label: t(x.label, locale),
      note: x.note ? t(x.note, locale) : undefined,
      href: x.filter ? `${lp('/')}?cat=${x.filter}#examples` : lp(x.href),
      filter: x.filter,
    }))

  const items: NavItem[] = [
    { id: 'services', type: 'menu', label: t(ui.menuServices, locale), columns: [{ links: map(navServices) }] },
    {
      id: 'customers',
      type: 'menu',
      wide: true,
      label: t(ui.menuCustomers, locale),
      columns: [
        { heading: t(ui.byBusiness, locale), links: map(navByBusiness), cols: 3 },
        { heading: t(ui.byGoal, locale), links: [...map(navByGoal), { label: t(ui.seeExamples, locale), href: lp('/#examples') }] },
      ],
    },
    { id: 'pricing', type: 'link', label: t(ui.menuPricing, locale), href: lp('/#pricing') },
    { id: 'resources', type: 'menu', label: t(ui.menuResources, locale), columns: [{ links: map(navResources) }] },
  ]

  const cta = { label: t(ui.getMyWebsite, locale), href: lp('/checkout?plan=get-customers') }
  const login = { label: t(ui.clientLogin, locale), href: lp(ctas.clientLogin.href) }
  const langLabel = locale === 'es' ? 'Idioma' : 'Language'
  const switcher = <LanguageSwitcher locale={locale} label={langLabel} />

  return (
    <header className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
      <div className="mx-auto flex h-16 w-full max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link href={lp('/')} aria-label="Webstar" className="shrink-0">
            <Logo />
          </Link>
          <DesktopMenus items={items} label={t(ui.mainNav, locale)} />
        </div>
        <div className="flex items-center gap-2">
          <a href={PHONE_HREF} className="hidden items-center gap-2 whitespace-nowrap px-2 text-[15px] font-semibold text-foreground hover:text-primary xl:inline-flex">
            <Phone className="size-4" aria-hidden="true" />
            {PHONE_DISPLAY}
          </a>
          <div className="hidden lg:block">{switcher}</div>
          <Link href={login.href} className="hidden h-10 items-center whitespace-nowrap rounded-md px-3 text-[15px] font-medium text-foreground hover:bg-secondary lg:inline-flex">
            {login.label}
          </Link>
          <Link href={cta.href} className="hidden h-11 items-center whitespace-nowrap rounded-lg bg-primary px-5 text-[15px] font-semibold text-primary-foreground hover:bg-primary/90 sm:inline-flex">
            {cta.label}
          </Link>
          <MobileMenu
            items={items}
            openLabel={t(ui.openMenu, locale)}
            title={t(ui.mainNav, locale)}
            callLabel={`${t(ui.call, locale)} ${PHONE_DISPLAY}`}
            phoneHref={PHONE_HREF}
            cta={cta}
            login={login}
            languageSwitcher={switcher}
          />
        </div>
      </div>
    </header>
  )
}
