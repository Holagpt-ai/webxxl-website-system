import { Check, X } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localize'
import { eyebrows, withWithout as copy } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'

export function WithWithout({ locale }: { locale: Locale }) {
  return (
    <section className="bg-muted py-16 md:py-24" aria-labelledby="with-title">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>{t(eyebrows.withWithout, locale)}</Eyebrow>
          <h2 id="with-title" className={`${sectionTitle} mt-3`}>{t(copy.title, locale)}</h2>
        </div>
        <div className="mt-12 grid gap-6 md:grid-cols-2">
          <div className="rounded-3xl border-2 border-success bg-card p-6 shadow-card sm:p-8">
            <h3 className="text-2xl font-extrabold">{t(copy.withTitle, locale)}</h3>
            <ul className="mt-6 flex flex-col gap-4">
              {copy.withItems.map((item) => (
                <li key={item.en} className="flex items-start gap-3 text-lg leading-snug">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-success text-success-foreground">
                    <Check className="size-4" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {t(item, locale)}
                </li>
              ))}
            </ul>
          </div>
          <div className="rounded-3xl border bg-card p-6 shadow-card sm:p-8">
            <h3 className="text-2xl font-extrabold">{t(copy.withoutTitle, locale)}</h3>
            <ul className="mt-6 flex flex-col gap-4">
              {copy.withoutItems.map((item) => (
                <li key={item.en} className="flex items-start gap-3 text-lg leading-snug text-muted-foreground">
                  <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-destructive/10 text-destructive">
                    <X className="size-4" strokeWidth={3} aria-hidden="true" />
                  </span>
                  {t(item, locale)}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </section>
  )
}
