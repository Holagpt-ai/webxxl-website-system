import { BadgeCheck, CalendarCheck, Clock, Inbox, MapPin, ShoppingBag } from 'lucide-react'
import Link from 'next/link'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { benefits } from '@/content/home/copy'
import { eyebrows, stepsV3 } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'

const icons = { clock: Clock, 'map-pin': MapPin, inbox: Inbox, calendar: CalendarCheck, 'calendar-check': CalendarCheck, 'shopping-bag': ShoppingBag, 'badge-check': BadgeCheck } as const

export function Steps({ locale }: { locale: Locale }) {
  return (
    <section id="how-it-works" className="scroll-mt-20 py-16 md:py-24" aria-labelledby="steps-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Eyebrow>{t(eyebrows.steps, locale)}</Eyebrow>
        <h2 id="steps-title" className={`${sectionTitle} mt-3`}>{t(stepsV3.title, locale)}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {stepsV3.items.map((item) => (
            <li key={item.n} className="flex flex-col gap-3 rounded-3xl border bg-card p-6 shadow-card sm:p-8">
              <span className="text-7xl font-extrabold leading-none tracking-tight text-primary sm:text-8xl" aria-hidden="true">{item.n}</span>
              <span className="w-fit rounded-full bg-secondary px-3 py-1 text-sm font-bold text-primary">{t(item.pill, locale)}</span>
              <h3 className="text-2xl font-bold">{t(item.title, locale)}</h3>
              <p className="text-lg leading-relaxed text-muted-foreground">{t(item.body, locale)}</p>
            </li>
          ))}
        </ol>
        <div className="mt-10 flex justify-center">
          <Link
            href={localizePath(locale, '/checkout?plan=get-customers')}
            className="inline-flex h-14 w-full items-center justify-center rounded-lg bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-elevated hover:bg-primary/90 sm:w-auto"
          >
            {t(stepsV3.cta, locale)}
          </Link>
        </div>
      </div>
    </section>
  )
}

export function Benefits({ locale }: { locale: Locale }) {
  return (
    <section id="benefits" className="scroll-mt-20 bg-muted py-16 md:py-24" aria-labelledby="benefits-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Eyebrow>{t(eyebrows.benefits, locale)}</Eyebrow>
        <h2 id="benefits-title" className={`${sectionTitle} mt-3 max-w-3xl`}>{t(benefits.title, locale)}</h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.items.map((item, i) => {
            const Icon = icons[item.icon as keyof typeof icons]
            return (
              <li key={item.title.en} className={`flex flex-col gap-3 rounded-2xl bg-card p-6 shadow-card ${i === benefits.items.length - 1 ? 'sm:col-span-2 lg:col-span-1 lg:col-start-2' : ''}`}>
                <span className="flex size-12 items-center justify-center rounded-xl bg-secondary text-primary">
                  <Icon className="size-6" aria-hidden="true" />
                </span>
                <h3 className="text-xl font-bold">{t(item.title, locale)}</h3>
                <p className="text-lg leading-relaxed text-muted-foreground">{t(item.body, locale)}</p>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
