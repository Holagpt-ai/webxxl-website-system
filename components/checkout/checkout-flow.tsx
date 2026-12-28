'use client'

import { useMemo, useRef, useState } from 'react'
import Link from 'next/link'
import { Check, Phone } from 'lucide-react'
import { PHONE_DISPLAY, PHONE_HREF } from '@/content/home/copy'
import { checkoutCopy as copy } from '@/lib/checkout/copy'
import {
  checkoutAddons,
  checkoutPlans,
  computeOrder,
  formatCents,
  type Billing,
  type CheckoutDetails,
  type OrderTotals,
} from '@/lib/checkout/pricing'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { cn } from '@/lib/utils'

type Step = 1 | 2 | 3 | 4
type Result = null | 'unavailable-emailed' | 'unavailable-not-emailed' | 'error' | 'invalid'

const field =
  'h-12 w-full rounded-lg border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring aria-[invalid=true]:border-destructive'

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

const emptyDetails: CheckoutDetails = { businessName: '', ownerName: '', email: '', phone: '', city: '', industry: '' }

function lineSuffix(interval: string, locale: Locale) {
  if (interval === 'month') return t(copy.perMonthUnit, locale)
  if (interval === 'year') return t(copy.perYearUnit, locale)
  return ` ${t(copy.oneTime, locale)}`
}

function OrderSummary({ order, locale, heading }: { order: OrderTotals; locale: Locale; heading: string }) {
  return (
    <section aria-label={heading} className="rounded-2xl border bg-card p-5 shadow-card">
      <h2 className="text-lg font-bold">{heading}</h2>
      <dl className="mt-4 flex flex-col gap-3 text-base">
        {order.lines.map((line) => (
          <div key={line.key} className="flex items-baseline justify-between gap-4">
            <dt className="text-muted-foreground">{t(line.name, locale)}</dt>
            <dd className="shrink-0 font-semibold tabular-nums">
              {line.waived ? t(copy.free, locale) : `${formatCents(line.cents)}${lineSuffix(line.interval, locale)}`}
            </dd>
          </div>
        ))}
      </dl>
      <dl className="mt-4 flex flex-col gap-2 border-t pt-4">
        <div className="flex items-baseline justify-between gap-4">
          <dt className="text-base font-bold">{t(copy.dueToday, locale)}</dt>
          <dd data-testid="due-today" className="text-2xl font-extrabold tabular-nums">{formatCents(order.dueTodayCents)}</dd>
        </div>
        {order.monthlyCents > 0 && (
          <div className="flex items-baseline justify-between gap-4 text-sm text-muted-foreground">
            <dt>{t(copy.thenMonthly, locale)}</dt>
            <dd data-testid="then-monthly" className="font-semibold tabular-nums">{formatCents(order.monthlyCents)}</dd>
          </div>
        )}
        {order.yearlyCents > 0 && (
          <div className="flex items-baseline justify-between gap-4 text-sm text-muted-foreground">
            <dt>{t(copy.thenYearly, locale)}</dt>
            <dd data-testid="then-yearly" className="font-semibold tabular-nums">{formatCents(order.yearlyCents)}</dd>
          </div>
        )}
      </dl>
    </section>
  )
}

export function CheckoutFlow({
  locale,
  initialPlan,
  initialBilling,
}: {
  locale: Locale
  initialPlan: string
  initialBilling: Billing
}) {
  const [step, setStep] = useState<Step>(1)
  const [planSlug, setPlanSlug] = useState(initialPlan)
  const [billing, setBilling] = useState<Billing>(initialBilling)
  const [details, setDetails] = useState<CheckoutDetails>(emptyDetails)
  const [addons, setAddons] = useState<string[]>([])
  const [errors, setErrors] = useState<Partial<Record<keyof CheckoutDetails, string>>>({})
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<Result>(null)
  const topRef = useRef<HTMLDivElement>(null)

  const order = useMemo(() => computeOrder({ plan: planSlug, billing, addons }), [planSlug, billing, addons])
  if (!order) return null

  const goTo = (next: Step) => {
    setStep(next)
    setResult(null)
    window.requestAnimationFrame(() => topRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' }))
  }

  const validateDetails = () => {
    const next: Partial<Record<keyof CheckoutDetails, string>> = {}
    if (!details.businessName.trim()) next.businessName = t(copy.required, locale)
    if (!details.ownerName.trim()) next.ownerName = t(copy.required, locale)
    if (!EMAIL.test(details.email.trim())) next.email = t(copy.invalidEmail, locale)
    if (details.phone.replace(/\D/g, '').length < 7) next.phone = t(copy.invalidPhone, locale)
    setErrors(next)
    return Object.keys(next).length === 0
  }

  const onNext = () => {
    if (step === 2 && !validateDetails()) return
    if (step < 4) goTo((step + 1) as Step)
  }

  const onCheckout = async () => {
    setBusy(true)
    setResult(null)
    try {
      const res = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ plan: planSlug, billing, addons, details, locale, website_url: '' }),
      })
      const data = (await res.json()) as { status: string; url?: string; emailed?: boolean }
      if (data.status === 'redirect' && data.url) {
        window.location.assign(data.url)
        return
      }
      if (data.status === 'unavailable') setResult(data.emailed ? 'unavailable-emailed' : 'unavailable-not-emailed')
      else if (data.status === 'invalid') setResult('invalid')
      else setResult('error')
    } catch {
      setResult('error')
    } finally {
      setBusy(false)
    }
  }

  const setDetail = (key: keyof CheckoutDetails) => (e: React.ChangeEvent<HTMLInputElement>) => {
    setDetails((d) => ({ ...d, [key]: e.target.value }))
    if (errors[key]) setErrors((prev) => ({ ...prev, [key]: undefined }))
  }

  const toggleAddon = (id: string) => setAddons((cur) => (cur.includes(id) ? cur.filter((x) => x !== id) : [...cur, id]))

  const textField = (key: keyof CheckoutDetails, label: string, opts: { type?: string; autoComplete?: string; required?: boolean; hint?: string; inputMode?: 'tel' | 'email' | 'text' } = {}) => (
    <div className="flex flex-col gap-2">
      <label htmlFor={`co-${key}`} className="text-base font-semibold">
        {label}
        {opts.required ? <span className="text-primary" aria-hidden="true"> *</span> : <span className="font-normal text-muted-foreground"> ({t(copy.optional, locale)})</span>}
      </label>
      <input
        id={`co-${key}`}
        name={key}
        type={opts.type ?? 'text'}
        inputMode={opts.inputMode}
        autoComplete={opts.autoComplete}
        placeholder={opts.hint}
        value={details[key]}
        onChange={setDetail(key)}
        required={opts.required}
        aria-invalid={errors[key] ? true : undefined}
        aria-describedby={errors[key] ? `co-${key}-err` : undefined}
        className={field}
      />
      {errors[key] && <p id={`co-${key}-err`} role="alert" className="text-sm font-medium text-destructive">{errors[key]}</p>}
    </div>
  )

  const primaryLabel = step === 4 ? (busy ? t(copy.processing, locale) : t(copy.checkout, locale)) : t(copy.next, locale)
  const primaryAction = step === 4 ? onCheckout : onNext

  return (
    <div ref={topRef} className="scroll-mt-24">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <ol className="flex flex-wrap items-center gap-2" aria-label={t(copy.stepLabel, locale).replace('{n}', String(step))}>
          {copy.steps.map((label, i) => {
            const n = (i + 1) as Step
            const done = n < step
            const current = n === step
            return (
              <li key={n} aria-current={current ? 'step' : undefined} className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!done}
                  onClick={() => goTo(n)}
                  className={cn(
                    'inline-flex h-10 items-center gap-2 rounded-full border px-4 text-sm font-semibold transition-colors',
                    current && 'border-primary bg-primary text-primary-foreground',
                    done && 'border-primary text-primary hover:bg-secondary',
                    !done && !current && 'text-muted-foreground',
                  )}
                >
                  {done ? <Check className="size-4" aria-hidden="true" /> : <span aria-hidden="true">{n}</span>}
                  {t(label, locale)}
                </button>
              </li>
            )
          })}
        </ol>
        <a
          href={PHONE_HREF}
          className="hidden h-11 items-center gap-2 rounded-lg border-2 border-primary px-4 text-base font-semibold text-primary hover:bg-secondary sm:inline-flex"
        >
          <Phone className="size-4" aria-hidden="true" />
          {PHONE_DISPLAY}
        </a>
      </div>

      <p className="mt-4 text-sm font-medium text-muted-foreground" aria-live="polite">
        {t(copy.stepLabel, locale).replace('{n}', String(step))}
      </p>

      <div className="mt-4 grid gap-8 lg:grid-cols-[1fr_22rem] lg:items-start">
        <div className="min-w-0">
          {step === 1 && (
            <section aria-labelledby="co-plan-title" className="flex flex-col gap-6">
              <h2 id="co-plan-title" className="text-2xl font-bold">{t(copy.planTitle, locale)}</h2>
              <div role="radiogroup" aria-label={t(copy.billingLabel, locale)} className="inline-flex w-fit gap-1 rounded-full border bg-card p-1">
                {(['monthly', 'annual'] as const).map((b) => (
                  <button
                    key={b}
                    type="button"
                    role="radio"
                    aria-checked={billing === b}
                    onClick={() => setBilling(b)}
                    className={cn('h-11 rounded-full px-6 text-base font-semibold transition-colors', billing === b ? 'bg-primary text-primary-foreground' : 'hover:bg-secondary')}
                  >
                    {t(b === 'monthly' ? copy.monthly : copy.annual, locale)}
                  </button>
                ))}
              </div>
              <p className="-mt-3 text-sm font-medium text-primary">
                {billing === 'annual' ? t(copy.annualNote, locale) : t(copy.monthlyNote, locale)}
              </p>
              <div role="radiogroup" aria-label={t(copy.planTitle, locale)} className="grid gap-4 md:grid-cols-3 lg:grid-cols-1 xl:grid-cols-1">
                {checkoutPlans.map((plan) => {
                  const selected = plan.slug === planSlug
                  const cents = billing === 'annual' ? plan.annualCents : plan.monthlyCents
                  return (
                    <button
                      key={plan.slug}
                      type="button"
                      role="radio"
                      aria-checked={selected}
                      onClick={() => setPlanSlug(plan.slug)}
                      className={cn(
                        'relative flex flex-col items-start gap-2 rounded-2xl border-2 bg-card p-5 text-left transition-colors hover:border-primary/60',
                        selected ? 'border-primary shadow-elevated' : 'border-border',
                      )}
                    >
                      {plan.popular && (
                        <span className="absolute -top-3 left-5 rounded-full bg-primary px-3 py-0.5 text-xs font-semibold text-primary-foreground">
                          {t(copy.mostPopular, locale)}
                        </span>
                      )}
                      <span className="flex w-full items-center justify-between gap-3">
                        <span className="text-xl font-bold">{t(plan.name, locale)}</span>
                        <span
                          aria-hidden="true"
                          className={cn('flex size-6 items-center justify-center rounded-full border-2', selected ? 'border-primary bg-primary text-primary-foreground' : 'border-input')}
                        >
                          {selected && <Check className="size-4" />}
                        </span>
                      </span>
                      <span className="flex items-baseline gap-1">
                        <span className="text-3xl font-extrabold tabular-nums">{formatCents(cents)}</span>
                        <span className="text-base text-muted-foreground">{billing === 'annual' ? t(copy.perYear, locale) : t(copy.perMonth, locale)}</span>
                      </span>
                      <span className="text-sm text-muted-foreground">{t(plan.description, locale)}</span>
                      <span className="mt-1 flex flex-col gap-1.5">
                        {t(plan.features, locale).map((f) => (
                          <span key={f} className="flex items-start gap-2 text-sm font-medium">
                            <Check className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                            {f}
                          </span>
                        ))}
                      </span>
                    </button>
                  )
                })}
              </div>
            </section>
          )}

          {step === 2 && (
            <section aria-labelledby="co-details-title" className="flex flex-col gap-5">
              <h2 id="co-details-title" className="text-2xl font-bold">{t(copy.detailsTitle, locale)}</h2>
              {Object.keys(errors).length > 0 && (
                <p role="alert" className="rounded-lg border border-destructive/40 bg-destructive/5 p-3 text-sm font-medium text-destructive">
                  {t(copy.fixErrors, locale)}
                </p>
              )}
              <div className="grid gap-5 sm:grid-cols-2">
                {textField('businessName', t(copy.businessName, locale), { required: true, autoComplete: 'organization' })}
                {textField('ownerName', t(copy.ownerName, locale), { required: true, autoComplete: 'name' })}
                {textField('email', t(copy.email, locale), { required: true, type: 'email', inputMode: 'email', autoComplete: 'email' })}
                {textField('phone', t(copy.phone, locale), { required: true, type: 'tel', inputMode: 'tel', autoComplete: 'tel' })}
                {textField('city', t(copy.city, locale), { autoComplete: 'address-level2' })}
                {textField('industry', t(copy.industry, locale), { hint: t(copy.industryHint, locale) })}
              </div>
            </section>
          )}

          {step === 3 && (
            <section aria-labelledby="co-addons-title" className="flex flex-col gap-5">
              <div>
                <h2 id="co-addons-title" className="text-2xl font-bold">{t(copy.addonsTitle, locale)}</h2>
                <p className="mt-1 text-base text-muted-foreground">{t(copy.addonsSub, locale)}</p>
              </div>
              <ul className="flex flex-col gap-3">
                {checkoutAddons.map((addon) => {
                  const checked = addons.includes(addon.id)
                  return (
                    <li key={addon.id}>
                      <label
                        className={cn(
                          'flex cursor-pointer items-start gap-4 rounded-2xl border-2 bg-card p-4 transition-colors hover:border-primary/60',
                          checked ? 'border-primary' : 'border-border',
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAddon(addon.id)}
                          className="mt-1 size-5 shrink-0 accent-primary"
                        />
                        <span className="flex min-w-0 flex-1 flex-col">
                          <span className="text-base font-bold">{t(addon.name, locale)}</span>
                          <span className="text-sm text-muted-foreground">{t(addon.description, locale)}</span>
                        </span>
                        <span className="shrink-0 text-base font-bold tabular-nums">
                          {formatCents(addon.cents)}
                          <span className="font-normal text-muted-foreground">{addon.interval === 'year' ? t(copy.perYearUnit, locale) : t(copy.perMonthUnit, locale)}</span>
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </section>
          )}

          {step === 4 && (
            <section aria-labelledby="co-review-title" className="flex flex-col gap-5">
              <h2 id="co-review-title" className="text-2xl font-bold">{t(copy.reviewTitle, locale)}</h2>
              <OrderSummary order={order} locale={locale} heading={t(copy.runningTotal, locale)} />
              <div className="rounded-2xl border bg-card p-5">
                <div className="flex items-center justify-between gap-4">
                  <h3 className="text-lg font-bold">{t(copy.yourDetails, locale)}</h3>
                  <button type="button" onClick={() => goTo(2)} className="text-base font-semibold text-primary underline-offset-4 hover:underline">
                    {t(copy.edit, locale)}
                  </button>
                </div>
                <dl className="mt-3 grid gap-x-6 gap-y-2 text-base sm:grid-cols-2">
                  {([
                    ['businessName', copy.businessName],
                    ['ownerName', copy.ownerName],
                    ['email', copy.email],
                    ['phone', copy.phone],
                    ['city', copy.city],
                    ['industry', copy.industry],
                  ] as const).map(([key, label]) => (
                    <div key={key} className="min-w-0">
                      <dt className="text-sm text-muted-foreground">{t(label, locale)}</dt>
                      <dd className="break-words font-medium">{details[key] || '—'}</dd>
                    </div>
                  ))}
                </dl>
              </div>
              <p className="text-sm text-muted-foreground">{t(copy.billingTerms, locale)}</p>

              {result && (
                <div role="alert" className="rounded-2xl border-2 border-primary bg-secondary p-5">
                  {result === 'invalid' ? (
                    <p className="text-base font-medium">{t(copy.invalidBody, locale)}</p>
                  ) : result === 'error' ? (
                    <>
                      <h3 className="text-lg font-bold">{t(copy.errorTitle, locale)}</h3>
                      <p className="mt-1 text-base">{t(copy.errorBody, locale)}</p>
                    </>
                  ) : (
                    <>
                      <h3 className="text-lg font-bold">{t(copy.unavailableTitle, locale)}</h3>
                      <p className="mt-1 text-base">{t(copy.unavailableBody, locale)}</p>
                      <p className="mt-2 text-base font-medium">
                        {result === 'unavailable-emailed' ? t(copy.emailedYes, locale) : t(copy.emailedNo, locale)}
                      </p>
                    </>
                  )}
                  <a href={PHONE_HREF} className="mt-4 inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground">
                    <Phone className="size-4" aria-hidden="true" />
                    {t(copy.callUs, locale)}
                  </a>
                </div>
              )}
            </section>
          )}

          <div className="mt-8 hidden items-center justify-between gap-4 sm:flex">
            <div>
              {step > 1 && (
                <button type="button" onClick={() => goTo((step - 1) as Step)} className="h-12 rounded-lg border-2 border-input px-6 text-base font-semibold hover:bg-secondary">
                  {t(copy.back, locale)}
                </button>
              )}
            </div>
            <button
              type="button"
              onClick={primaryAction}
              disabled={busy}
              className="h-12 rounded-lg bg-primary px-8 text-base font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-60"
            >
              {primaryLabel}
            </button>
          </div>

          <p className="mt-6">
            <Link href={localizePath(locale, '/get-started')} className="text-base font-semibold text-primary underline-offset-4 hover:underline">
              {t(copy.talkFirst, locale)}
            </Link>
          </p>
        </div>

        {step !== 4 && (
          <aside className="lg:sticky lg:top-24" data-testid="running-total">
            <OrderSummary order={order} locale={locale} heading={t(copy.runningTotal, locale)} />
          </aside>
        )}
      </div>

      <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
        {step > 1 && (
          <button type="button" onClick={() => goTo((step - 1) as Step)} className="h-12 rounded-lg border-2 border-input px-4 text-base font-semibold">
            {t(copy.back, locale)}
          </button>
        )}
        <a href={PHONE_HREF} aria-label={t(copy.callUs, locale)} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border-2 border-primary text-base font-semibold text-primary">
          <Phone className="size-4" aria-hidden="true" />
          {t(copy.call, locale)}
        </a>
        <button
          type="button"
          onClick={primaryAction}
          disabled={busy}
          className="inline-flex h-12 flex-[2] items-center justify-center rounded-lg bg-primary text-base font-semibold text-primary-foreground disabled:opacity-60"
        >
          {primaryLabel}
        </button>
      </div>
    </div>
  )
}
