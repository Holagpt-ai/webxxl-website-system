'use client'

import { createContext, useContext, useRef, useState, useTransition } from 'react'
import { CheckCircle2, TriangleAlert } from 'lucide-react'
import { demos } from '@/content/home/demos'
import { form as copy, planOptions, PHONE_DISPLAY, PHONE_HREF } from '@/content/home/copy'
import { submitHomeLead } from '@/lib/integrations/home-lead'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localize'

type LeadContext = { plan: string; setPlan: (plan: string) => void }
const Ctx = createContext<LeadContext | null>(null)

export function LeadProvider({ initialPlan, children }: { initialPlan: string; children: React.ReactNode }) {
  const [plan, setPlan] = useState(initialPlan)
  return <Ctx.Provider value={{ plan, setPlan }}>{children}</Ctx.Provider>
}

export function usePlanSelection() {
  const ctx = useContext(Ctx)
  if (!ctx) throw new Error('usePlanSelection must be used inside LeadProvider')
  return ctx
}

const field =
  'h-12 w-full rounded-lg border border-input bg-background px-4 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring'

export function LeadForm({ locale, initialType }: { locale: Locale; initialType: string }) {
  const { plan, setPlan } = usePlanSelection()
  const [pending, start] = useTransition()
  const [status, setStatus] = useState<'idle' | 'success' | 'error' | 'invalid'>('idle')
  const formRef = useRef<HTMLFormElement>(null)

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const get = (k: string) => String(data.get(k) ?? '')
    setStatus('idle')
    start(async () => {
      try {
        const res = await submitHomeLead({
          name: get('name'),
          business: get('business'),
          phone: get('phone'),
          email: get('email'),
          businessType: get('businessType'),
          plan: get('plan'),
          message: get('message'),
          website_url: get('website_url'),
          locale,
        })
        if (res.ok) {
          setStatus('success')
          formRef.current?.reset()
        } else {
          setStatus(res.error === 'invalid' ? 'invalid' : 'error')
        }
      } catch {
        setStatus('error')
      }
    })
  }

  const req = <span className="text-primary" aria-hidden="true"> *</span>

  return (
    <form ref={formRef} onSubmit={onSubmit} className="flex flex-col gap-5" noValidate={false}>
      <div className="grid gap-5 sm:grid-cols-2">
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-name" className="text-base font-semibold">{t(copy.name, locale)}{req}</label>
          <input id="lead-name" name="name" required autoComplete="name" className={field} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-business" className="text-base font-semibold">{t(copy.business, locale)}{req}</label>
          <input id="lead-business" name="business" required autoComplete="organization" className={field} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-phone" className="text-base font-semibold">{t(copy.phone, locale)}{req}</label>
          <input id="lead-phone" name="phone" type="tel" required autoComplete="tel" className={field} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-email" className="text-base font-semibold">{t(copy.email, locale)}{req}</label>
          <input id="lead-email" name="email" type="email" required autoComplete="email" className={field} />
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-type" className="text-base font-semibold">{t(copy.type, locale)}</label>
          <select id="lead-type" name="businessType" defaultValue={initialType} className={field}>
            <option value="">{t(copy.choose, locale)}</option>
            {demos.map((d) => (
              <option key={d.slug} value={d.businessType}>{t(d.industry, locale)}</option>
            ))}
            <option value="other">{t(copy.other, locale)}</option>
          </select>
        </div>
        <div className="flex flex-col gap-2">
          <label htmlFor="lead-plan" className="text-base font-semibold">{t(copy.plan, locale)}</label>
          <select id="lead-plan" name="plan" value={plan} onChange={(e) => setPlan(e.target.value)} className={field}>
            {planOptions.map((p) => (
              <option key={p.value} value={p.value}>{t(p.label, locale)}</option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex flex-col gap-2">
        <label htmlFor="lead-message" className="text-base font-semibold">{t(copy.message, locale)}</label>
        <textarea id="lead-message" name="message" rows={4} maxLength={2000} className="w-full rounded-lg border border-input bg-background px-4 py-3 text-base focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring" />
      </div>
      <div className="absolute -left-[9999px] h-0 w-0 overflow-hidden" aria-hidden="true">
        <label htmlFor="lead-website">Website</label>
        <input id="lead-website" name="website_url" tabIndex={-1} autoComplete="off" />
      </div>
      <button
        type="submit"
        disabled={pending}
        className="inline-flex h-14 items-center justify-center rounded-lg bg-primary px-8 text-lg font-semibold text-primary-foreground hover:bg-primary/90 disabled:opacity-70 sm:w-fit"
      >
        {pending ? t(copy.sending, locale) : t(copy.submit, locale)}
      </button>
      <div aria-live="polite" role="status">
        {status === 'success' && (
          <p className="flex items-start gap-3 rounded-lg bg-success/10 p-4 text-base font-medium text-foreground">
            <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
            {t(copy.success, locale)}
          </p>
        )}
        {(status === 'error' || status === 'invalid') && (
          <p className="flex items-start gap-3 rounded-lg bg-destructive/10 p-4 text-base font-medium text-foreground">
            <TriangleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden="true" />
            <span>
              {status === 'invalid' ? t(copy.invalid, locale) : t(copy.error, locale)}{' '}
              {status === 'error' && (
                <a href={PHONE_HREF} className="whitespace-nowrap font-semibold text-primary underline">{PHONE_DISPLAY}</a>
              )}
            </span>
          </p>
        )}
      </div>
    </form>
  )
}
