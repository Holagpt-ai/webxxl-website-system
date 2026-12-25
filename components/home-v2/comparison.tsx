import type { Locale } from '@/lib/i18n/config'
import { t } from '@/lib/i18n/localize'
import { comparison } from '@/content/home/copy'

export function Comparison({ locale }: { locale: Locale }) {
  return (
    <section className="bg-muted py-16 md:py-24" aria-labelledby="compare-title">
      <div className="mx-auto w-full max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 id="compare-title" className="text-balance text-3xl font-extrabold tracking-tight sm:text-4xl">{t(comparison.title, locale)}</h2>
        <p className="mt-3 text-lg text-muted-foreground">{t(comparison.sub, locale)}</p>
        <div className="mt-10 overflow-x-auto rounded-2xl border bg-card shadow-card">
          <table className="w-full min-w-[640px] border-collapse text-left text-base">
            <caption className="sr-only">{t(comparison.title, locale)}</caption>
            <thead>
              <tr>
                <th scope="col" className="p-4 text-sm font-semibold text-muted-foreground">{t(comparison.rowLabel, locale)}</th>
                {comparison.cols.map((c, i) => (
                  <th
                    key={i}
                    scope="col"
                    className={i === 0 ? 'bg-primary p-4 text-lg font-bold text-primary-foreground' : 'p-4 text-base font-semibold'}
                  >
                    {t(c, locale)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.rows.map((row) => (
                <tr key={row.label.en} className="border-t">
                  <th scope="row" className="p-4 font-semibold">{t(row.label, locale)}</th>
                  {row.v.map((cell, i) => (
                    <td key={i} className={i === 0 ? 'bg-secondary p-4 font-semibold text-foreground' : 'p-4 text-muted-foreground'}>
                      {t(cell, locale)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  )
}
