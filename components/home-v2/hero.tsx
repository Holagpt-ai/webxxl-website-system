import Image from 'next/image'
import Link from 'next/link'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { hero } from '@/content/home/copy'

export function Hero({ locale }: { locale: Locale }) {
  const lp = (p: string) => localizePath(locale, p)
  return (
    <section className="bg-background">
      <div className="mx-auto grid w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:py-16 lg:grid-cols-2 lg:gap-16 lg:px-8 lg:py-24">
        <div className="flex flex-col gap-6">
          <h1 className="text-balance text-4xl font-extrabold leading-tight tracking-tight text-foreground sm:text-5xl lg:text-[3.25rem]">
            {t(hero.title, locale)}
          </h1>
          <p className="text-pretty text-xl leading-relaxed text-muted-foreground">{t(hero.sub, locale)}</p>
          <div className="flex flex-col gap-3 sm:flex-row">
            <Link
              href={lp('/#get-started')}
              className="inline-flex h-14 items-center justify-center rounded-lg bg-primary px-8 text-lg font-semibold text-primary-foreground hover:bg-primary/90"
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
          <p className="text-sm text-muted-foreground">{t(hero.fine, locale)}</p>
          <p className="text-base font-semibold text-foreground">{t(hero.trust, locale)}</p>
        </div>
        <div className="relative aspect-[4/3] w-full overflow-hidden rounded-3xl bg-secondary">
          <Image
            src="/images/owners/a-1.jpg"
            alt={t(hero.photoAlt, locale)}
            fill
            priority
            sizes="(min-width: 1024px) 560px, 100vw"
            className="object-cover"
          />
        </div>
      </div>
    </section>
  )
}
