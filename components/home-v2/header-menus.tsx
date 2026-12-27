'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useRef, useState } from 'react'
import { ChevronDown, Menu, Phone } from 'lucide-react'
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger } from '@/components/ui/sheet'
import { cn } from '@/lib/utils'

export type MenuLink = { label: string; note?: string; href: string; filter?: string }
export type MenuColumn = { heading?: string; links: MenuLink[]; cols?: number }

export const FILTER_EVENT = 'webstar:example-filter'
/** @deprecated Listen through transition; remove after Dec 2027 when v0 menus no longer emit legacy event. */
export const LEGACY_FILTER_EVENT = 'webxxl:example-filter'

function announceFilter(link: MenuLink) {
  if (link.filter) window.dispatchEvent(new CustomEvent(FILTER_EVENT, { detail: link.filter }))
}
export type NavItem =
  | { id: string; type: 'link'; label: string; href: string }
  | { id: string; type: 'menu'; label: string; columns: MenuColumn[]; wide?: boolean }

const linkBase = 'inline-flex h-10 items-center gap-1 rounded-md px-3 text-[15px] font-medium text-foreground transition-colors hover:bg-secondary hover:text-primary focus-visible:outline-2 focus-visible:outline-ring'

export function DesktopMenus({ items, label }: { items: NavItem[]; label: string }) {
  const pathname = usePathname()
  const [open, setOpen] = useState<string | null>(null)
  const navRef = useRef<HTMLElement>(null)

  useEffect(() => setOpen(null), [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return
      setOpen(null)
      navRef.current?.querySelector<HTMLButtonElement>(`[data-menu="${open}"]`)?.focus()
    }
    const onDown = (e: MouseEvent) => {
      if (navRef.current && !navRef.current.contains(e.target as Node)) setOpen(null)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('mousedown', onDown)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('mousedown', onDown)
    }
  }, [open])

  return (
    <nav ref={navRef} aria-label={label} className="hidden lg:block">
      <ul className="flex items-center gap-1">
        {items.map((item) =>
          item.type === 'link' ? (
            <li key={item.id}>
              <Link href={item.href} className={linkBase}>
                {item.label}
              </Link>
            </li>
          ) : (
            <li
              key={item.id}
              className="relative"
              onMouseEnter={() => setOpen(item.id)}
              onMouseLeave={() => setOpen(null)}
              onBlur={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOpen((cur) => (cur === item.id ? null : cur))
              }}
            >
              <button
                type="button"
                data-menu={item.id}
                className={linkBase}
                aria-expanded={open === item.id}
                aria-controls={`menu-${item.id}`}
                onClick={(e) => setOpen(open === item.id && e.detail === 0 ? null : item.id)}
              >
                {item.label}
                <ChevronDown className={cn('size-4 transition-transform', open === item.id && 'rotate-180')} aria-hidden="true" />
              </button>
              <div id={`menu-${item.id}`} hidden={open !== item.id} className="absolute left-0 top-full z-50 pt-2">
                <div
                  className={cn(
                    'flex gap-6 rounded-2xl border bg-popover p-3 text-popover-foreground shadow-elevated',
                    item.wide ? 'w-[min(60rem,calc(100vw-2rem))] gap-4 p-4' : 'w-72',
                  )}
                >
                  {item.columns.map((col, i) => (
                    <div key={i} className={cn('min-w-0', col.cols ? 'flex-[3]' : 'flex-1 border-l pl-4')}>
                      {col.heading && <p className="px-3 pb-2 pt-1 text-xs font-bold uppercase tracking-wider text-muted-foreground">{col.heading}</p>}
                      <ul className={cn(col.cols === 3 && 'grid grid-cols-3 gap-x-2 gap-y-0')}>
                        {col.links.map((link) => (
                          <li key={link.href + link.label}>
                            <Link
                              href={link.href}
                              onClick={() => announceFilter(link)}
                              className="flex flex-col rounded-lg px-3 py-2 hover:bg-secondary focus-visible:bg-secondary focus-visible:outline-none"
                            >
                              <span className="text-[15px] font-semibold">{link.label}</span>
                              {link.note && <span className="text-sm text-muted-foreground">{link.note}</span>}
                            </Link>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            </li>
          ),
        )}
      </ul>
    </nav>
  )
}

export function MobileMenu({
  items,
  openLabel,
  title,
  callLabel,
  phoneHref,
  cta,
  login,
  languageSwitcher,
}: {
  items: NavItem[]
  openLabel: string
  title: string
  callLabel: string
  phoneHref: string
  cta: { label: string; href: string }
  login: { label: string; href: string }
  languageSwitcher: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const [expanded, setExpanded] = useState<string | null>(null)
  const [subExpanded, setSubExpanded] = useState<string | null>(null)
  const pathname = usePathname()

  useEffect(() => setOpen(false), [pathname])

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex size-11 items-center justify-center rounded-lg border bg-background text-foreground lg:hidden" aria-label={openLabel}>
        <Menu className="size-5" aria-hidden="true" />
      </SheetTrigger>
      <SheetContent side="right" className="flex w-full flex-col gap-0 overflow-y-auto p-0 sm:max-w-sm">
        <SheetHeader className="border-b p-4">
          <SheetTitle>{title}</SheetTitle>
          <SheetDescription className="sr-only">{openLabel}</SheetDescription>
        </SheetHeader>
        <nav aria-label={title} className="flex-1 p-2">
          <ul>
            {items.map((item) =>
              item.type === 'link' ? (
                <li key={item.id}>
                  <Link href={item.href} onClick={() => setOpen(false)} className="flex min-h-12 items-center rounded-lg px-3 text-base font-semibold hover:bg-secondary">
                    {item.label}
                  </Link>
                </li>
              ) : (
                <li key={item.id}>
                  <button
                    type="button"
                    aria-expanded={expanded === item.id}
                    aria-controls={`m-${item.id}`}
                    onClick={() => setExpanded(expanded === item.id ? null : item.id)}
                    className="flex min-h-12 w-full items-center justify-between rounded-lg px-3 text-left text-base font-semibold hover:bg-secondary"
                  >
                    {item.label}
                    <ChevronDown className={cn('size-5 transition-transform', expanded === item.id && 'rotate-180')} aria-hidden="true" />
                  </button>
                  {expanded === item.id && (
                    <div id={`m-${item.id}`} className="mb-2 ml-3 border-l pl-2">
                      {item.columns.map((col, i) => {
                        const subId = `${item.id}-${i}`
                        const collapsible = Boolean(col.heading) && col.links.length > 6
                        const showLinks = !collapsible || subExpanded === subId
                        return (
                          <div key={i}>
                            {col.heading && !collapsible && <p className="px-3 pb-1 pt-3 text-xs font-semibold text-muted-foreground">{col.heading}</p>}
                            {collapsible && (
                              <button
                                type="button"
                                aria-expanded={showLinks}
                                aria-controls={`m-${subId}`}
                                onClick={() => setSubExpanded(showLinks ? null : subId)}
                                className="flex min-h-11 w-full items-center justify-between rounded-md px-3 text-left text-[15px] font-semibold hover:bg-secondary"
                              >
                                {col.heading}
                                <ChevronDown className={cn('size-4 transition-transform', showLinks && 'rotate-180')} aria-hidden="true" />
                              </button>
                            )}
                            {showLinks && (
                              <ul id={`m-${subId}`}>
                                {col.links.map((link) => (
                                  <li key={link.href + link.label}>
                                    <Link
                                      href={link.href}
                                      onClick={() => {
                                        announceFilter(link)
                                        setOpen(false)
                                      }}
                                      className="flex min-h-11 flex-col justify-center rounded-md px-3 py-1.5 hover:bg-secondary"
                                    >
                                      <span className="text-[15px] font-medium">{link.label}</span>
                                      {link.note && <span className="text-sm text-muted-foreground">{link.note}</span>}
                                    </Link>
                                  </li>
                                ))}
                              </ul>
                            )}
                          </div>
                        )
                      })}
                    </div>
                  )}
                </li>
              ),
            )}
          </ul>
        </nav>
        <div className="flex flex-col gap-3 border-t p-4">
          <div className="flex items-center justify-between">
            {languageSwitcher}
            <Link href={login.href} className="text-sm font-semibold text-primary hover:underline">
              {login.label}
            </Link>
          </div>
          <a href={phoneHref} className="inline-flex h-12 items-center justify-center gap-2 rounded-lg border-2 border-primary font-semibold text-primary hover:bg-secondary">
            <Phone className="size-4" aria-hidden="true" />
            {callLabel}
          </a>
          <Link href={cta.href} onClick={() => setOpen(false)} className="inline-flex h-12 items-center justify-center rounded-lg bg-primary font-semibold text-primary-foreground hover:bg-primary/90">
            {cta.label}
          </Link>
        </div>
      </SheetContent>
    </Sheet>
  )
}
