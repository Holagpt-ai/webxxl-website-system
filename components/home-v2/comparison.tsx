import Link from 'next/link'
import { Check, X } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t, type Localized } from '@/lib/i18n/localize'
import { compare } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'

function Mark({ ok, note, locale, dark }: { ok: boolean; note?: Localized; locale: Locale; dark?: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1 text-center">
      <span
        className={ok ? 'flex size-7 items-center justify-center rounded-full bg-success text-success-foreground' : 'flex size-7 items-center justify-center rounded-full bg-destructive/10 text-destructive'}
      >
        {ok ? <Check className="size-4" strokeWidth={3} aria-hidden="true" /> : <X className="size-4" strokeWidth={3} aria-hidden="true" />}
        <span className="sr-only">{ok ? t(compare.yes, locale) : t(compare.no, locale)}</span>
      </span>
      {note && <span className={dark ? 'text-[11px] leading-tight text-inverse-muted' : 'text-[11px] leading-tight text-muted-foreground'}>{t(note, locale)}</span>}
    </div>
  )
}

export function Comparison({ locale }: { locale: Locale }) {
  return (
    <section className="bg-muted py-16 md:py-24" aria-labelledby="compare-title">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <div className="mx-auto max-w-3xl text-center">
          <Eyebrow>{t(compare.eyebrow, locale)}</Eyebrow>
          <h2 id="compare-title" className={`${sectionTitle} mt-3`}>{t(compare.title, locale)}</h2>
          <p className="mt-4 text-pretty text-lg text-muted-foreground sm:text-xl">{t(compare.sub, locale)}</p>
        </div>

        <div className="mt-12 rounded-3xl border bg-card px-1 pb-2 pt-4 shadow-card sm:px-4">
          <table className="w-full table-fixed border-separate border-spacing-0 text-left">
            <caption className="sr-only">{t(compare.title, locale)}</caption>
            <colgroup>
              <col className="w-[34%] sm:w-[31%]" />
              <col className="w-[22%] sm:w-[23%]" />
              <col className="w-[22%] sm:w-[23%]" />
              <col className="w-[22%] sm:w-[23%]" />
            </colgroup>
            <thead>
              <tr>
                <th scope="col" className="px-2 pb-4 pt-8 align-bottom text-xs font-semibold text-muted-foreground sm:px-4 sm:text-sm">{t(compare.feature, locale)}</th>
                {compare.cols.map((c, i) => (
                  <th
                    key={i}
                    scope="col"
                    className={
                      i === 0
                        ? 'rounded-t-2xl bg-inverse px-1 pb-4 pt-3 text-center align-bottom text-sm font-extrabold text-inverse-foreground sm:text-lg'
                        : 'px-1 pb-4 pt-8 text-center align-bottom text-xs font-semibold text-muted-foreground sm:text-base'
                    }
                  >
                    {i === 0 && (
                      <span className="mb-2 block">
                        <span className="inline-block rounded-full bg-primary px-2.5 py-0.5 text-[10px] font-bold tracking-wider text-primary-foreground sm:text-xs">{t(compare.best, locale)}</span>
                      </span>
                    )}
                    {t(c, locale)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {compare.rows.map((row) => (
                <tr key={row.label.en}>
                  <th scope="row" className="border-t px-2 py-3 text-xs font-semibold leading-snug text-foreground sm:px-4 sm:text-base">{t(row.label, locale)}</th>
                  {row.v.map((cell, i) => (
                    <td key={i} className={i === 0 ? 'border-t border-inverse-foreground/10 bg-inverse px-1 py-3' : 'border-t px-1 py-3'}>
                      <Mark ok={cell.ok} note={cell.note} locale={locale} dark={i === 0} />
                    </td>
                  ))}
                </tr>
              ))}
              <tr>
                <th scope="row" className="border-t px-2 py-4 text-xs font-bold leading-snug text-foreground sm:px-4 sm:text-base">{t(compare.cost.label, locale)}</th>
                {compare.cost.v.map((c, i) => (
                  <td
                    key={i}
                    className={i === 0 ? 'border-t border-inverse-foreground/10 bg-inverse px-1 py-4 text-center text-xs font-extrabold leading-snug text-inverse-foreground sm:px-2 sm:text-base' : 'border-t px-1 py-4 text-center text-xs font-semibold leading-snug text-muted-foreground sm:px-2 sm:text-sm'}
                  >
                    {t(c, locale)}
                  </td>
                ))}
              </tr>
              <tr>
                <th scope="row" className="border-t px-2 py-4 text-xs font-bold leading-snug text-foreground sm:px-4 sm:text-base">{t(compare.frustration.label, locale)}</th>
                {compare.frustration.v.map((c, i) => (
                  <td
                    key={i}
                    className={i === 0 ? 'rounded-b-2xl border-t border-inverse-foreground/10 bg-inverse px-1 py-4 text-center text-xs font-semibold leading-snug text-inverse-foreground sm:px-2 sm:text-sm' : 'border-t px-1 py-4 text-center text-xs leading-snug text-muted-foreground sm:px-2 sm:text-sm'}
                  >
                    {t(c, locale)}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>

        <div className="mt-8 flex justify-center">
          <Link
            href={localizePath(locale, '/checkout?plan=get-customers')}
            className="inline-flex h-14 w-full items-center justify-center rounded-lg bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-elevated hover:bg-primary/90 sm:w-auto"
          >
            {t(compare.cta, locale)}
          </Link>
        </div>
      </div>
    </section>
  )
}
