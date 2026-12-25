import { BadgeCheck, CalendarCheck, Clock, Inbox, MapPin, ShoppingBag } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localize'
import { benefits, steps } from '@/content/home/copy'

const icons = { clock: Clock, 'map-pin': MapPin, inbox: Inbox, calendar: CalendarCheck, 'shopping-bag': ShoppingBag, 'badge-check': BadgeCheck } as const

export function Steps({ locale }: { locale: Locale }) {
  return (
    <section id="how-it-works" className="py-16 md:py-24" aria-labelledby="steps-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="steps-title" className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{t(steps.title, locale)}</h2>
        <ol className="mt-10 grid gap-6 md:grid-cols-3">
          {steps.items.map((item, i) => (
            <li key={item.title.en} className="flex flex-col gap-4 rounded-2xl border bg-card p-6 shadow-card">
              <span className="flex size-12 items-center justify-center rounded-full bg-primary text-xl font-bold text-primary-foreground" aria-hidden="true">{i + 1}</span>
              <h3 className="text-xl font-bold">{t(item.title, locale)}</h3>
              <p className="text-lg leading-relaxed text-muted-foreground">{t(item.body, locale)}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  )
}

export function Benefits({ locale }: { locale: Locale }) {
  return (
    <section id="benefits" className="scroll-mt-20 bg-muted py-16 md:py-24" aria-labelledby="benefits-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <h2 id="benefits-title" className="max-w-3xl text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{t(benefits.title, locale)}</h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {benefits.items.map((item) => {
            const Icon = icons[item.icon as keyof typeof icons]
            return (
              <li key={item.title.en} className="flex flex-col gap-3 rounded-2xl bg-card p-6 shadow-card">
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
