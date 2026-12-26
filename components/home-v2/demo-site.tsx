import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, Clock, Mail, MapPin, Phone } from 'lucide-react'
import type { CSSProperties } from 'react'
import { demoBar, demoLabels as L } from '@/content/home/copy'
import type { Demo } from '@/content/home/demos'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { DemoContactForm } from './demo-contact-form'

export function DemoSite({ demo, locale, fontClass }: { demo: Demo; locale: Locale; fontClass: string }) {
  const lp = (p: string) => localizePath(locale, p)
  const img = (n: number) => `/images/demo/${demo.imageBase}-${n}.jpg`
  const c = demo.colors
  const radius = demo.rounded ? '14px' : '2px'
  const style = {
    '--demo-bg': c.bg,
    '--demo-fg': c.fg,
    '--demo-accent': c.accent,
    '--demo-accent-fg': c.accentFg,
    '--demo-soft': c.soft,
    '--demo-line': `color-mix(in srgb, ${c.fg} 18%, transparent)`,
    '--demo-radius': radius,
    backgroundColor: c.bg,
    color: c.fg,
  } as CSSProperties
  const headingFont = demo.font === 'serif' ? 'font-serif' : demo.font === 'display' ? 'font-display' : 'font-sans'
  const cta = 'inline-flex h-14 items-center justify-center rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-8 text-lg font-semibold text-[color:var(--demo-accent-fg)] hover:opacity-90'
  const home = `${lp('/')}?type=${demo.businessType}#get-started`
  const alt = (n: number) => `${demo.business} — ${t(demo.industry, locale)} ${n}`

  const heroText = (
    <div className="flex flex-col items-start gap-6">
      <p className="rounded-full bg-[color:var(--demo-soft)] px-4 py-1.5 text-sm font-semibold text-[color:var(--demo-fg)]">{t(demo.tagline, locale)}</p>
      <h1 className={`${headingFont} text-balance text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl`}>{t(demo.heroTitle, locale)}</h1>
      <p className="max-w-xl text-pretty text-xl leading-relaxed opacity-80">{t(demo.heroSub, locale)}</p>
      <a href="#contact" className={cta}>{t(demo.cta, locale)}</a>
    </div>
  )

  return (
    <div className={`${fontClass} min-h-dvh`} style={style}>
      <div className="sticky top-0 z-50 flex flex-col gap-2 bg-[#0B2545] px-4 py-2.5 text-white sm:flex-row sm:items-center sm:justify-between sm:px-6">
        <Link href={lp('/#examples')} className="inline-flex items-center gap-2 text-sm font-semibold underline-offset-4 hover:underline">
          <ArrowLeft className="size-4" aria-hidden="true" />
          {t(demoBar.back, locale)}
        </Link>
        <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
          <p className="hidden text-sm sm:block">
            {t(demoBar.notice, locale)} {t(demoBar.want, locale)}
          </p>
          <Link href={home} className="inline-flex h-10 items-center justify-center rounded-md bg-white px-4 text-sm font-bold text-[#0B2545] hover:bg-white/90">
            <span className="sm:hidden">{t(demoBar.ctaShort, locale)}</span>
            <span className="hidden sm:inline">{t(demoBar.cta, locale)}</span>
          </Link>
        </div>
        <p className="text-xs sm:hidden">{t(demoBar.notice, locale)}</p>
      </div>

      <header className="border-b border-[color:var(--demo-line)]">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center justify-between gap-x-6 gap-y-3 px-4 py-4 sm:px-6">
          <p className={`${headingFont} text-2xl font-bold`}>{demo.business}</p>
          <nav aria-label={demo.business} className="order-3 flex w-full flex-wrap gap-x-6 gap-y-2 text-base font-medium sm:order-none sm:w-auto">
            {(['services', 'about', 'why', 'gallery', 'contact'] as const).map((k) => (
              <a key={k} href={`#${k}`} className="py-1 hover:underline">{t(L.nav[k], locale)}</a>
            ))}
          </nav>
          <a href={`tel:${demo.phone.replace(/[^\d+]/g, '')}`} className="inline-flex items-center gap-2 font-semibold">
            <Phone className="size-4" aria-hidden="true" />
            {demo.phone}
          </a>
        </div>
      </header>

      {demo.layout === 'overlay' ? (
        <section className="relative isolate">
          <Image src={img(1)} alt={alt(1)} fill priority sizes="100vw" className="-z-10 object-cover" />
          <div className="absolute inset-0 -z-10 bg-white/80" />
          <div className="mx-auto w-full max-w-6xl px-4 py-20 sm:px-6 lg:py-32">{heroText}</div>
        </section>
      ) : demo.layout === 'stacked' ? (
        <section className="mx-auto flex w-full max-w-6xl flex-col gap-10 px-4 py-12 sm:px-6 lg:py-16">
          {heroText}
          <div className="relative aspect-[21/9] overflow-hidden rounded-[var(--demo-radius)]">
            <Image src={img(1)} alt={alt(1)} fill priority sizes="(min-width: 1152px) 1100px, 100vw" className="object-cover" />
          </div>
        </section>
      ) : (
        <section className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-2 lg:py-20">
          {heroText}
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--demo-radius)]">
            <Image src={img(1)} alt={alt(1)} fill priority sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" />
          </div>
        </section>
      )}

      <section id="services" className="scroll-mt-24 bg-[color:var(--demo-soft)] py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <h2 className={`${headingFont} text-3xl font-bold sm:text-4xl`}>{t(L.servicesTitle, locale)}</h2>
          <ul className="mt-8 grid gap-5 sm:grid-cols-2">
            {demo.services.map((s) => (
              <li key={s.name.en} className="flex items-start justify-between gap-4 rounded-[var(--demo-radius)] bg-white p-5">
                <div>
                  <h3 className="text-xl font-bold">{t(s.name, locale)}</h3>
                  <p className="mt-1 text-base leading-relaxed opacity-80">{t(s.desc, locale)}</p>
                </div>
                <p className="shrink-0 text-xl font-bold text-[color:var(--demo-accent)]">{s.price}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="about" className="scroll-mt-24 py-16">
        <div className="mx-auto grid w-full max-w-6xl items-center gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--demo-radius)]">
            <Image src={img(2)} alt={alt(2)} fill sizes="(min-width: 1024px) 540px, 100vw" className="object-cover" loading="lazy" />
          </div>
          <div>
            <h2 className={`${headingFont} text-3xl font-bold sm:text-4xl`}>{t(L.aboutTitle, locale)}</h2>
            <p className="mt-4 text-lg leading-relaxed opacity-85">{t(demo.about, locale)}</p>
          </div>
        </div>
      </section>

      <section id="why" className="scroll-mt-24 bg-[color:var(--demo-soft)] py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <h2 className={`${headingFont} text-3xl font-bold sm:text-4xl`}>{t(L.whyTitle, locale)}</h2>
          <ul className="mt-8 grid gap-5 md:grid-cols-3">
            {demo.why.map((w) => (
              <li key={w.title.en} className="rounded-[var(--demo-radius)] bg-white p-6">
                <h3 className="text-xl font-bold text-[color:var(--demo-accent)]">{t(w.title, locale)}</h3>
                <p className="mt-2 text-base leading-relaxed opacity-85">{t(w.desc, locale)}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="gallery" className="scroll-mt-24 py-16">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6">
          <h2 className={`${headingFont} text-3xl font-bold sm:text-4xl`}>{t(L.galleryTitle, locale)}</h2>
          <ul className="mt-8 grid grid-cols-2 gap-3 md:grid-cols-4">
            {[2, 3, 4, 5].map((n) => (
              <li key={n} className="relative aspect-square overflow-hidden rounded-[var(--demo-radius)]">
                <Image src={img(n)} alt={alt(n)} fill sizes="(min-width: 768px) 270px, 50vw" className="object-cover" loading="lazy" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="contact" className="scroll-mt-24 bg-[color:var(--demo-soft)] py-16">
        <div className="mx-auto grid w-full max-w-6xl gap-10 px-4 sm:px-6 lg:grid-cols-2">
          <div className="flex flex-col gap-6">
            <div>
              <h2 className={`${headingFont} text-3xl font-bold sm:text-4xl`}>{t(L.locationTitle, locale)}</h2>
              <p className="mt-4 flex items-start gap-3 text-lg"><MapPin className="mt-1 size-5 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.address}</p>
              <p className="mt-2 flex items-center gap-3 text-lg"><Phone className="size-5 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.phone}</p>
              <p className="mt-2 flex items-center gap-3 text-lg"><Mail className="size-5 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.email}</p>
            </div>
            <div>
              <h3 className="flex items-center gap-3 text-xl font-bold"><Clock className="size-5 text-[color:var(--demo-accent)]" aria-hidden="true" />{t(L.hoursTitle, locale)}</h3>
              <dl className="mt-3 flex max-w-sm flex-col gap-2 text-lg">
                {demo.hours.map((h) => (
                  <div key={h.days.en} className="flex justify-between gap-4 border-b border-[color:var(--demo-line)] pb-2">
                    <dt>{t(h.days, locale)}</dt>
                    <dd className="font-semibold">{t(h.time, locale)}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
          <div className="rounded-[var(--demo-radius)] bg-white p-6 sm:p-8">
            <h2 className={`${headingFont} text-2xl font-bold`}>{t(L.contactTitle, locale)}</h2>
            <p className="mb-6 mt-2 text-base opacity-80">{t(L.contactSub, locale)}</p>
            <DemoContactForm
              labels={{ name: t(L.fname, locale), email: t(L.femail, locale), message: t(L.fmsg, locale), send: t(L.send, locale), sent: t(L.sentDemo, locale) }}
            />
          </div>
        </div>
      </section>

      <footer className="border-t border-[color:var(--demo-line)] py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-2 px-4 text-sm sm:flex-row sm:justify-between sm:px-6">
          <p>© {demo.business}. {demo.address}</p>
          <p className="opacity-70">{t(L.rights, locale)}</p>
        </div>
      </footer>
    </div>
  )
}
