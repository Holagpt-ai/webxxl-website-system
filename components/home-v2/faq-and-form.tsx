import { ChevronDown, Mail, Phone } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localize'
import { siteConfig } from '@/config/site'
import { faq, form, PHONE_DISPLAY, PHONE_HREF } from '@/content/home/copy'
import { eyebrows, faqBox } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'
import { LeadForm } from './lead-form'

export function FaqAndForm({ locale, initialType }: { locale: Locale; initialType: string }) {
  return (
    <>
      <section id="faq" className="scroll-mt-20 bg-muted py-16 md:py-24" aria-labelledby="faq-title">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8">
          <Eyebrow>{t(eyebrows.faq, locale)}</Eyebrow>
          <h2 id="faq-title" className={`${sectionTitle} mt-3`}>{t(faq.title, locale)}</h2>
          <div className="mt-8 grid items-start gap-8 lg:grid-cols-[1fr_20rem]">
          <div className="flex flex-col gap-3">
            {faq.items.map((item) => (
              <details key={item.q.en} className="group rounded-2xl border bg-card p-5 shadow-card open:shadow-elevated">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 rounded-md text-lg font-semibold focus-visible:outline-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                  {t(item.q, locale)}
                  <ChevronDown className="size-5 shrink-0 text-primary transition-transform group-open:rotate-180" aria-hidden="true" />
                </summary>
                <p className="mt-3 text-lg leading-relaxed text-muted-foreground">{t(item.a, locale)}</p>
              </details>
            ))}
          </div>
          <aside className="rounded-3xl bg-inverse p-6 text-inverse-foreground shadow-elevated lg:sticky lg:top-24">
            <h3 className="text-2xl font-extrabold">{t(faqBox.title, locale)}</h3>
            <p className="mt-2 text-base text-inverse-muted">{t(faqBox.body, locale)}</p>
            <a href={PHONE_HREF} className="mt-5 flex items-center gap-3 text-lg font-bold hover:underline">
              <Phone className="size-5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{t(faqBox.call, locale)} </span>
              {PHONE_DISPLAY}
            </a>
            <a href={`mailto:${siteConfig.email}`} className="mt-3 flex items-center gap-3 break-all text-lg font-bold hover:underline">
              <Mail className="size-5 shrink-0" aria-hidden="true" />
              <span className="sr-only">{t(faqBox.email, locale)} </span>
              {siteConfig.email}
            </a>
          </aside>
          </div>
        </div>
      </section>

      <section id="get-started" className="scroll-mt-20 py-16 md:py-24" aria-labelledby="form-title">
        <div className="mx-auto w-full max-w-3xl px-4 sm:px-6 lg:px-8">
          <Eyebrow>{t(eyebrows.form, locale)}</Eyebrow>
          <h2 id="form-title" className={`${sectionTitle} mt-3`}>{t(form.title, locale)}</h2>
          <p className="mt-3 text-lg text-muted-foreground">{t(form.sub, locale)}</p>
          <div className="mt-8 rounded-3xl border bg-card p-5 shadow-card sm:p-8">
            <LeadForm locale={locale} initialType={initialType} />
          </div>
          <p className="mt-6 flex items-center gap-2 text-lg">
            <Phone className="size-5 text-primary" aria-hidden="true" />
            <a href={PHONE_HREF} className="font-semibold text-primary hover:underline">{PHONE_DISPLAY}</a>
          </p>
        </div>
      </section>
    </>
  )
}
