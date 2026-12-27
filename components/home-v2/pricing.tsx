'use client'

import { useState } from 'react'
import Link from 'next/link'
import { Check } from 'lucide-react'
import { getPlans } from '@/config/pricing'
import { pricingCopy as copy } from '@/content/home/copy'
import { checkoutCopy } from '@/lib/checkout/copy'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { cn } from '@/lib/utils'
import { eyebrows, notePricing } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'
import { HandNote } from './hand-note'

const usd = (n: number) => `$${n.toFixed(2)}`
const talkFirst = checkoutCopy.talkFirst

export function Pricing({ locale }: { locale: Locale }) {
  const [yearly, setYearly] = useState(false)
  const plans = getPlans().filter((p) => p.priceModel === 'fixed' && p.priceMonthly != null && p.priceAnnual != null)

  const toggle = (label: string, active: boolean, onClick: () => void) => (
    <button
      type="button"
      role="radio"
      aria-checked={active}
      onClick={onClick}
      className={cn('h-11 rounded-full px-6 text-base font-semibold transition-colors', active ? 'bg-primary text-primary-foreground' : 'text-foreground hover:bg-secondary')}
    >
      {label}
    </button>
  )

  return (
    <section id="pricing" className="scroll-mt-20 py-16 md:py-24" aria-labelledby="pricing-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-2xl text-center">
          <Eyebrow>{t(eyebrows.pricing, locale)}</Eyebrow>
          <h2 id="pricing-title" className={`${sectionTitle} mt-3`}>{t(copy.title, locale)}</h2>
          <p className="mt-3 text-lg text-muted-foreground">{t(copy.sub, locale)}</p>
          <div role="radiogroup" aria-label={t(copy.toggleLabel, locale)} className="mx-auto mt-8 inline-flex gap-1 rounded-full border bg-card p-1">
            {toggle(t(copy.monthly, locale), !yearly, () => setYearly(false))}
            {toggle(t(copy.yearly, locale), yearly, () => setYearly(true))}
          </div>
          <p className="mt-3 text-sm font-medium text-primary">{t(copy.yearlyNote, locale)}</p>
        </div>

        <ul className="mt-10 grid gap-6 lg:grid-cols-3">
          {plans.map((plan) => {
            const price = yearly ? plan.priceAnnual! : plan.priceMonthly!
            return (
              <li
                key={plan.id}
                className={cn('relative flex flex-col gap-5 rounded-3xl border bg-card p-6 shadow-card sm:p-8', plan.highlighted && 'border-2 border-primary shadow-elevated')}
              >
                {plan.badge && (
                  <span className="absolute -top-3.5 left-6 rounded-full bg-primary px-4 py-1 text-sm font-semibold text-primary-foreground">{t(plan.badge, locale)}</span>
                )}
                {plan.highlighted && (
                  <HandNote arrow="down-right" className="absolute -top-12 right-4 z-10 text-xl sm:text-2xl lg:-top-14">
                    {t(notePricing, locale)}
                  </HandNote>
                )}
                <div>
                  <h3 className="text-2xl font-bold">{t(plan.name, locale)}</h3>
                  <p className="mt-1 text-base text-muted-foreground">{t(plan.description, locale)}</p>
                </div>
                <div>
                  <p className="flex items-baseline gap-1">
                    <span className="text-5xl font-extrabold tracking-tight">{usd(price)}</span>
                    <span className="text-lg text-muted-foreground">{yearly ? t(copy.perYear, locale) : t(copy.perMonth, locale)}</span>
                  </p>
                  <p className="mt-1 text-sm font-medium text-muted-foreground">
                    {yearly ? `${t(copy.twoMonthsFree, locale)} · ${t(copy.setupWaived, locale)}` : t(copy.setup, locale)}
                  </p>
                </div>
                <ul className="flex flex-1 flex-col gap-3">
                  {t(plan.features, locale).map((f) => (
                    <li key={f} className="flex items-start gap-3 text-base leading-snug">
                      <Check className="mt-0.5 size-5 shrink-0 text-primary" aria-hidden="true" />
                      {f}
                    </li>
                  ))}
                </ul>
                <Link
                  href={localizePath(locale, `/checkout?plan=${plan.slug}&billing=${yearly ? 'annual' : 'monthly'}`)}
                  className={cn(
                    'inline-flex h-14 items-center justify-center rounded-lg px-6 text-lg font-semibold',
                    plan.highlighted ? 'bg-primary text-primary-foreground hover:bg-primary/90' : 'border-2 border-primary text-primary hover:bg-secondary',
                  )}
                >
                  {t(copy.choose, locale)}
                  <span className="sr-only"> — {t(plan.name, locale)}</span>
                </Link>
              </li>
            )
          })}
        </ul>
        <p className="mt-8 text-center text-base font-medium text-muted-foreground">{t(copy.footnote, locale)}</p>
        <p className="mt-3 text-center">
          <Link href={localizePath(locale, '/get-started')} className="text-base font-semibold text-primary underline-offset-4 hover:underline">
            {t(talkFirst, locale)}
          </Link>
        </p>
      </div>
    </section>
  )
}
