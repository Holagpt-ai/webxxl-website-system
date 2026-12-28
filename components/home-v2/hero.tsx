import Image from 'next/image'
import Link from 'next/link'
import { CalendarCheck, Check, Rocket, Star } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { hero } from '@/content/home/copy'
import { heroV3 } from '@/content/home/upgrade'
import { Eyebrow } from './eyebrow'
import { HandNote } from './hand-note'

export function Hero({ locale }: { locale: Locale }) {
  const lp = (p: string) => localizePath(locale, p)
  const parts = heroV3.title[locale === 'es' ? 'es' : 'en']
  return (
    <section className="overflow-x-clip bg-background">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6">
          <Eyebrow>{t(heroV3.eyebrow, locale)}</Eyebrow>
          <h1 className="text-balance text-[2.5rem] font-extrabold leading-[1.04] tracking-tight text-foreground sm:text-6xl lg:text-[4rem]">
            {parts.map((p, i) =>
              typeof p === 'string' ? (
                <span key={i}>{p}</span>
              ) : (
                <span key={i} className="text-primary">{p[0]}</span>
              ),
            )}
          </h1>
          <p className="text-pretty text-xl leading-relaxed text-muted-foreground">{t(hero.sub, locale)}</p>
          <Link
            href={lp('/#scheduler')}
            className="inline-flex w-fit items-center gap-2 rounded-full border border-primary/30 bg-secondary px-4 py-2 text-base font-bold text-primary hover:bg-secondary/70"
          >
            <CalendarCheck className="size-5 shrink-0" aria-hidden="true" />
            {t(heroV3.schedulerBadge, locale)}
          </Link>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={lp('/checkout?plan=get-customers')}
              className="inline-flex h-14 items-center justify-center rounded-lg bg-primary px-8 text-lg font-semibold text-primary-foreground shadow-elevated hover:bg-primary/90"
            >
              {t(hero.primary, locale)}
            </Link>
            <Link
              href={lp('/#examples')}
              className="inline-flex h-14 items-center justify-center rounded-lg border-2 border-primary px-8 text-lg font-semibold text-primary hover:bg-secondary"
            >
              {t(hero.secondary, locale)}
            </Link>
          </div>
          <ul className="flex flex-wrap gap-x-5 gap-y-2 text-base font-semibold text-foreground">
            {heroV3.trust.map((item) => (
              <li key={item.en} className="flex items-center gap-2">
                <Check className="size-4 shrink-0 text-primary" aria-hidden="true" />
                {t(item, locale)}
              </li>
            ))}
          </ul>
          <p className="text-sm text-muted-foreground">{t(hero.fine, locale)}</p>
        </div>

        <div className="relative mx-auto h-[470px] w-full max-w-[520px] sm:h-[560px]">
          <div className="absolute right-0 top-12 h-[68%] w-[60%] rotate-2 overflow-hidden rounded-3xl bg-secondary shadow-elevated ring-4 ring-background">
            <Image
              src="/images/hero/barber-at-work.jpg"
              alt={t(heroV3.photoA, locale)}
              fill
              priority
              sizes="(min-width: 1024px) 320px, 220px"
              className="object-cover"
            />
          </div>
          <div className="absolute bottom-0 left-[4%] h-[54%] w-[52%] -rotate-2 overflow-hidden rounded-3xl bg-secondary shadow-elevated ring-4 ring-background">
            <Image
              src="/images/hero/shop-owner.jpg"
              alt={t(heroV3.photoB, locale)}
              fill
              sizes="(min-width: 1024px) 280px, 190px"
              className="object-cover object-top"
            />
          </div>

          <div className="absolute left-0 top-[4.5rem] z-20 w-[62%] rounded-2xl border bg-card p-3 shadow-elevated sm:p-4">
            <div className="flex gap-0.5" role="img" aria-label={t(heroV3.review.stars, locale)}>
              {[0, 1, 2, 3, 4].map((i) => (
                <Star key={i} className="size-4 fill-star text-star" aria-hidden="true" />
              ))}
            </div>
            <p className="mt-2 text-balance text-sm font-bold leading-snug text-foreground sm:text-base">
              {'“'}
              {t(heroV3.review.quote, locale)}
              {'”'}
            </p>
            <div className="mt-2 flex items-start justify-between gap-2 rounded-lg bg-muted px-2.5 py-2">
              <p className="min-w-0 text-pretty text-xs leading-snug text-muted-foreground">{t(heroV3.review.booking, locale)}</p>
              <span className="shrink-0 rounded-full bg-secondary px-2 py-0.5 text-[10px] font-semibold text-primary">
                {t(heroV3.review.today, locale)}
              </span>
            </div>
            <p className="mt-2 text-[10px] leading-none text-muted-foreground">{t(heroV3.review.illustration, locale)}</p>
          </div>

          <div className="absolute bottom-6 right-0 z-20 flex w-[50%] items-center gap-3 rounded-2xl bg-inverse p-3 text-inverse-foreground shadow-elevated sm:p-4">
            <span className="flex size-9 shrink-0 items-center justify-center rounded-full bg-primary text-primary-foreground">
              <Rocket className="size-4" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-extrabold leading-tight">{t(heroV3.live.big, locale)}</p>
              <p className="text-xs text-inverse-muted">{t(heroV3.live.small, locale)}</p>
            </div>
          </div>

          <HandNote arrow="down-left" arrowFirst className="absolute right-1 top-0 z-30 text-xl sm:text-3xl">
            {t(heroV3.note, locale)}
          </HandNote>
        </div>
      </div>
    </section>
  )
}
