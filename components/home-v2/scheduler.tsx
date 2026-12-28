import Link from 'next/link'
import { CalendarCheck, Check, ListChecks, ShieldCheck, Sparkles } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { eyebrows, scheduler } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'

const pointIcons = [CalendarCheck, ListChecks, ShieldCheck]

export function Scheduler({ locale }: { locale: Locale }) {
  return (
    <section id="scheduler" className="scroll-mt-20 py-16 md:py-24" aria-labelledby="scheduler-title">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:gap-16 lg:px-8">
        <div>
          <Eyebrow>{t(eyebrows.scheduler, locale)}</Eyebrow>
          <h2 id="scheduler-title" className={`${sectionTitle} mt-3`}>{t(scheduler.title, locale)}</h2>
          <p className="mt-5 text-pretty text-xl leading-relaxed text-muted-foreground">{t(scheduler.sub, locale)}</p>
          <ul className="mt-6 flex flex-wrap gap-2" aria-label="TikTok, Instagram, Facebook, YouTube">
            {scheduler.platforms.map((p) => (
              <li key={p} className="rounded-full bg-secondary px-4 py-1.5 text-base font-bold text-primary">{p}</li>
            ))}
          </ul>
          <ul className="mt-8 flex flex-col gap-5">
            {scheduler.points.map((point, i) => {
              const Icon = pointIcons[i]
              return (
                <li key={point.title.en} className="flex gap-4">
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
                    <Icon className="size-6" aria-hidden="true" />
                  </span>
                  <span>
                    <span className="block text-xl font-bold">{t(point.title, locale)}</span>
                    <span className="mt-1 block text-lg leading-relaxed text-muted-foreground">{t(point.body, locale)}</span>
                    <span className="mt-2 flex flex-col gap-1">
                      {point.subs.map((sub) => (
                        <span key={sub.en} className="flex items-start gap-2 text-base font-medium">
                          <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                          {t(sub, locale)}
                        </span>
                      ))}
                    </span>
                  </span>
                </li>
              )
            })}
          </ul>
          <div className="mt-8 rounded-2xl border-2 border-dashed border-primary/40 bg-secondary/50 p-5">
            <span className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1 text-sm font-bold text-primary-foreground">
              <Sparkles className="size-4" aria-hidden="true" />
              {t(scheduler.ai.badge, locale)}
            </span>
            <h3 className="mt-3 text-xl font-bold">{t(scheduler.ai.title, locale)}</h3>
            <p className="mt-1 text-lg leading-relaxed text-muted-foreground">{t(scheduler.ai.body, locale)}</p>
            <ul className="mt-3 flex flex-col gap-1">
              {scheduler.ai.subs.map((sub) => (
                <li key={sub.en} className="flex items-start gap-2 text-base font-medium">
                  <Check className="mt-1 size-4 shrink-0 text-primary" aria-hidden="true" />
                  {t(sub, locale)}
                </li>
              ))}
            </ul>
          </div>
          <div className="mt-9 flex flex-col gap-3">
            <Link
              href={localizePath(locale, '/checkout?plan=get-online')}
              className="inline-flex h-14 w-full items-center justify-center rounded-lg bg-primary px-10 text-lg font-semibold text-primary-foreground shadow-elevated hover:bg-primary/90 sm:w-fit"
            >
              {t(scheduler.cta, locale)}
            </Link>
            <p className="text-sm text-muted-foreground">{t(scheduler.note, locale)}</p>
          </div>
        </div>

        <div className="rounded-3xl border bg-card p-5 shadow-elevated sm:p-7" aria-hidden="true">
          <div className="flex items-center justify-between gap-3">
            <p className="text-lg font-extrabold">{t(scheduler.mock.title, locale)}</p>
            <span className="rounded-full bg-secondary px-3 py-1 text-sm font-bold text-primary">
              {t(scheduler.mock.queue, locale)} · {scheduler.mock.posts.length}
            </span>
          </div>
          <div className="mt-5 grid grid-cols-5 gap-2 sm:gap-3">
            {scheduler.mock.days.map((day, i) => (
              <div key={day.en} className="min-h-36 rounded-2xl bg-muted p-2 sm:min-h-44 sm:p-3">
                <p className="text-sm font-bold text-muted-foreground">{t(day, locale)}</p>
                {scheduler.mock.posts
                  .filter((post) => post.day === i)
                  .map((post) => (
                    <div key={post.platform} className="mt-2 rounded-xl bg-card p-2 shadow-card">
                      <p className="text-xs font-extrabold text-primary">{post.platform}</p>
                      <p className="mt-1 text-xs font-semibold leading-snug">{t(post.text, locale)}</p>
                    </div>
                  ))}
              </div>
            ))}
          </div>
          <ul className="mt-5 flex flex-col gap-2">
            {scheduler.mock.posts.map((post, i) => (
              <li key={post.platform} className="flex items-center justify-between gap-3 rounded-xl border px-3 py-2.5">
                <span className="flex min-w-0 items-center gap-2 text-sm font-semibold">
                  <Check className="size-4 shrink-0 text-primary" />
                  <span className="truncate">{post.platform} — {t(post.text, locale)}</span>
                </span>
                <span className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${i < 3 ? 'bg-secondary text-primary' : 'bg-muted text-muted-foreground'}`}>
                  {t(i < 3 ? scheduler.mock.approved : scheduler.mock.waiting, locale)}
                </span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
