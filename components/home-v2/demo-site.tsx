import Image from 'next/image'
import Link from 'next/link'
import { ArrowLeft, ArrowRight, BadgeCheck, Check, Clock, Mail, MapPin, Menu, Phone, ShieldCheck, Sparkles, Star } from 'lucide-react'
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
  const radius = demo.rounded ? '18px' : '4px'
  const style = {
    '--demo-bg': c.bg, '--demo-fg': c.fg, '--demo-accent': c.accent,
    '--demo-accent-fg': c.accentFg, '--demo-soft': c.soft,
    '--demo-line': `color-mix(in srgb, ${c.fg} 16%, transparent)`,
    '--demo-radius': radius, backgroundColor: c.bg, color: c.fg,
  } as CSSProperties
  const headingFont = demo.font === 'serif' ? 'font-serif' : demo.font === 'display' ? 'font-display' : 'font-sans'
  const home = `${lp('/')}?type=${demo.businessType}#get-started`
  const alt = (n: number) => `${demo.business} — ${t(demo.industry, locale)} ${n}`
  const tel = `tel:${demo.phone.replace(/[^\d+]/g, '')}`
  const initials = demo.business.split(/\s+/).filter((w) => /^[A-Za-z]/.test(w)).slice(0, 2).map((w) => w[0]).join('').toUpperCase()
  const es = locale === 'es'
  const nav = [
    ['home', L.nav.home], ['services', L.nav.services], ['about', L.nav.about],
    ['gallery', L.nav.gallery], ['reviews', L.nav.reviews], ['contact', L.nav.contact],
  ] as const
  const reviews = [
    { name: es ? 'María G.' : 'Maria G.', text: es ? `Servicio excelente de principio a fin. ${demo.business} respondió rápido, explicó todo con claridad y el resultado superó lo que esperábamos.` : `Excellent service from start to finish. ${demo.business} responded quickly, explained everything clearly, and the result was better than we expected.` },
    { name: es ? 'James R.' : 'James R.', text: es ? 'Profesionales, puntuales y con precios claros. Ya los recomendé a dos vecinos.' : 'Professional, on time, and clear on price. I have already recommended them to two neighbors.' },
    { name: es ? 'Ana P.' : 'Ana P.', text: es ? 'Se nota que les importa su trabajo. La comunicación fue fácil y todo quedó impecable.' : 'You can tell they care about their work. Communication was easy and everything was left spotless.' },
  ]
  const logo = (light = false) => (
    <a href="#home" className="flex min-w-0 items-center gap-3">
      <span className="grid size-12 shrink-0 place-items-center rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] text-lg font-black tracking-tight text-[color:var(--demo-accent-fg)] shadow-lg">{initials}</span>
      <span className="min-w-0 leading-tight">
        <span className={`${headingFont} block truncate text-xl font-bold sm:text-2xl ${light ? 'text-white' : ''}`}>{demo.business}</span>
        <span className={`block text-xs font-semibold uppercase tracking-[0.18em] ${light ? 'text-white/75' : 'opacity-60'}`}>{t(demo.industry, locale)} · {demo.city}</span>
      </span>
    </a>
  )

  return (
    <div className={`${fontClass} min-h-dvh scroll-smooth pb-20 lg:pb-0`} style={style}>
      {/* Thin Webstar example bar — the only Webstar chrome on the page */}
      <div className="flex items-center justify-between gap-3 bg-[#0B2545] px-4 py-2 text-white sm:px-6">
        <Link href={lp('/#examples')} className="inline-flex shrink-0 items-center gap-1.5 text-xs font-semibold hover:underline sm:text-sm">
          <ArrowLeft className="size-4" aria-hidden="true" />{t(demoBar.back, locale)}
        </Link>
        <p className="hidden text-center text-xs sm:block sm:text-sm">{t(demoBar.notice, locale)} {t(demoBar.want, locale)}</p>
        <Link href={home} className="inline-flex h-8 shrink-0 items-center rounded-md bg-white px-3 text-xs font-bold text-[#0B2545] hover:bg-white/90 sm:text-sm">
          <span className="sm:hidden">{t(demoBar.ctaShort, locale)}</span><span className="hidden sm:inline">{t(demoBar.cta, locale)}</span>
        </Link>
      </div>

      {/* Business header */}
      <header className="sticky top-0 z-40 border-b border-[color:var(--demo-line)] bg-[color:var(--demo-bg)]/95 shadow-[0_8px_30px_rgba(0,0,0,0.06)] backdrop-blur">
        <div className="mx-auto flex w-full max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          {logo()}
          <nav aria-label={demo.business} className="hidden items-center gap-7 text-[15px] font-semibold lg:flex">
            {nav.map(([k, label]) => <a key={k} href={`#${k}`} className="py-2 underline-offset-8 hover:text-[color:var(--demo-accent)] hover:underline">{t(label, locale)}</a>)}
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <a href={tel} className="hidden items-center gap-2 font-bold md:inline-flex"><Phone className="size-4 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.phone}</a>
            <a href="#contact" className="hidden h-11 items-center rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-5 font-bold text-[color:var(--demo-accent-fg)] hover:opacity-90 sm:inline-flex">{t(demo.cta, locale)}</a>
            <details className="group relative lg:hidden">
              <summary aria-label={es ? 'Abrir menú' : 'Open menu'} className="grid size-11 cursor-pointer list-none place-items-center rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] [&::-webkit-details-marker]:hidden"><Menu className="size-6" aria-hidden="true" /></summary>
              <nav aria-label={demo.business} className="absolute right-0 top-[calc(100%+10px)] z-50 flex w-64 flex-col overflow-hidden rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] bg-white p-2 text-[color:var(--demo-fg)] shadow-2xl">
                {nav.map(([k, label]) => <a key={k} href={`#${k}`} className="rounded-lg px-4 py-3 text-base font-semibold hover:bg-[color:var(--demo-soft)]">{t(label, locale)}</a>)}
                <a href={tel} className="mt-1 flex items-center gap-2 rounded-lg bg-[color:var(--demo-accent)] px-4 py-3 font-bold text-[color:var(--demo-accent-fg)]"><Phone className="size-4" aria-hidden="true" />{demo.phone}</a>
              </nav>
            </details>
          </div>
        </div>
      </header>

      {/* Full-screen trade hero */}
      <section id="home" className="relative isolate flex min-h-[86svh] scroll-mt-20 items-end overflow-hidden bg-black text-white">
        <Image src={img(1)} alt={alt(1)} fill priority sizes="100vw" className="-z-20 object-cover" />
        <div className="absolute inset-0 -z-10 bg-gradient-to-t from-black/85 via-black/45 to-black/20" />
        <div className="mx-auto w-full max-w-7xl px-4 pb-14 pt-36 sm:px-6 lg:pb-20">
          <p className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-2 text-sm font-bold backdrop-blur"><Sparkles className="size-4" aria-hidden="true" />{t(demo.tagline, locale)}</p>
          <h1 className={`${headingFont} mt-6 max-w-4xl text-balance text-5xl font-bold leading-[1.02] sm:text-6xl lg:text-7xl`}>{t(demo.heroTitle, locale)}</h1>
          <p className="mt-6 max-w-2xl text-pretty text-xl leading-relaxed text-white/90 sm:text-2xl">{t(demo.heroSub, locale)}</p>
          <div className="mt-9 flex flex-col gap-3 sm:flex-row">
            <a href="#contact" className="inline-flex h-14 items-center justify-center gap-2 rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-8 text-lg font-bold text-[color:var(--demo-accent-fg)] shadow-xl hover:opacity-90">{t(demo.cta, locale)}<ArrowRight className="size-5" aria-hidden="true" /></a>
            <a href={tel} className="inline-flex h-14 items-center justify-center gap-2 rounded-[var(--demo-radius)] bg-white px-8 text-lg font-bold text-black shadow-xl hover:bg-white/90"><Phone className="size-5" aria-hidden="true" />{demo.phone}</a>
          </div>
          <ul className="mt-10 flex flex-wrap gap-x-7 gap-y-3 text-sm font-semibold sm:text-base">
            {demo.why.map((w) => <li key={w.title.en} className="flex items-center gap-2"><BadgeCheck className="size-5 shrink-0" aria-hidden="true" />{t(w.title, locale)}</li>)}
          </ul>
        </div>
      </section>

      {/* Trust strip */}
      <section className="border-b border-[color:var(--demo-line)] bg-[color:var(--demo-soft)]">
        <div className="mx-auto grid w-full max-w-7xl gap-4 px-4 py-6 text-center sm:grid-cols-3 sm:px-6">
          <p className="flex items-center justify-center gap-2 font-bold"><ShieldCheck className="size-5 text-[color:var(--demo-accent)]" aria-hidden="true" />{t(demo.tagline, locale)}</p>
          <p className="flex items-center justify-center gap-2 font-bold"><MapPin className="size-5 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.city}</p>
          <p className="flex items-center justify-center gap-2 font-bold"><Clock className="size-5 text-[color:var(--demo-accent)]" aria-hidden="true" />{t(demo.hours[0].days, locale)} · {t(demo.hours[0].time, locale)}</p>
        </div>
      </section>

      {/* Services with prices */}
      <section id="services" className="scroll-mt-24 py-20 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-[color:var(--demo-accent)]">{t(L.nav.services, locale)}</p>
          <div className="mt-3 flex flex-wrap items-end justify-between gap-4">
            <h2 className={`${headingFont} max-w-2xl text-4xl font-bold sm:text-5xl`}>{t(L.servicesTitle, locale)}</h2>
            <a href="#contact" className="inline-flex items-center gap-2 font-bold text-[color:var(--demo-accent)] hover:underline">{t(demo.cta, locale)}<ArrowRight className="size-4" aria-hidden="true" /></a>
          </div>
          <ul className="mt-10 grid gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {demo.services.map((s, i) => (
              <li key={s.name.en} className="group overflow-hidden rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] bg-white shadow-sm transition hover:-translate-y-1 hover:shadow-xl">
                <div className="relative aspect-[4/3] overflow-hidden"><Image src={img((i % 4) + 2)} alt={`${demo.business} — ${t(s.name, locale)}`} fill sizes="(min-width:1280px) 300px,(min-width:640px) 50vw,100vw" className="object-cover transition duration-500 group-hover:scale-105" loading="lazy" /></div>
                <div className="p-6">
                  <div className="flex items-start justify-between gap-3"><h3 className="text-xl font-bold">{t(s.name, locale)}</h3><p className="shrink-0 font-black text-[color:var(--demo-accent)]">{s.price}</p></div>
                  <p className="mt-2 leading-relaxed opacity-75">{t(s.desc, locale)}</p>
                  <a href="#contact" className="mt-5 inline-flex items-center gap-1.5 font-bold hover:underline">{es ? 'Pedir este servicio' : 'Request this service'}<ArrowRight className="size-4" aria-hidden="true" /></a>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Owner / about */}
      <section id="about" className="scroll-mt-24 bg-[color:var(--demo-soft)] py-20 lg:py-24">
        <div className="mx-auto grid w-full max-w-7xl items-center gap-12 px-4 sm:px-6 lg:grid-cols-2">
          <div className="relative">
            <div className="relative aspect-[4/3] overflow-hidden rounded-[var(--demo-radius)] shadow-2xl"><Image src={img(2)} alt={alt(2)} fill sizes="(min-width:1024px) 600px,100vw" className="object-cover" loading="lazy" /></div>
            <div className="absolute -bottom-5 left-5 rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-5 py-4 font-bold text-[color:var(--demo-accent-fg)] shadow-xl">{demo.city}</div>
          </div>
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-[color:var(--demo-accent)]">{t(L.nav.about, locale)}</p>
            <h2 className={`${headingFont} mt-3 text-4xl font-bold sm:text-5xl`}>{t(L.aboutTitle, locale)}</h2>
            <p className="mt-6 text-lg leading-relaxed opacity-85">{t(demo.about, locale)}</p>
            <ul className="mt-8 grid gap-4 sm:grid-cols-3">
              {demo.why.map((w) => <li key={w.title.en} className="rounded-[var(--demo-radius)] bg-white p-5 shadow-sm"><Check className="size-6 text-[color:var(--demo-accent)]" aria-hidden="true" /><h3 className="mt-3 font-bold">{t(w.title, locale)}</h3><p className="mt-1 text-sm leading-relaxed opacity-75">{t(w.desc, locale)}</p></li>)}
            </ul>
          </div>
        </div>
      </section>

      {/* Gallery */}
      <section id="gallery" className="scroll-mt-24 py-20 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-[color:var(--demo-accent)]">{t(L.nav.gallery, locale)}</p>
          <h2 className={`${headingFont} mt-3 text-4xl font-bold sm:text-5xl`}>{es ? 'Nuestro trabajo habla por sí solo' : 'Our work speaks for itself'}</h2>
          <ul className="mt-10 grid grid-cols-2 gap-3 lg:grid-cols-4 lg:gap-5">
            {[2, 3, 4, 5].map((n, i) => (
              <li key={n} className={`relative overflow-hidden rounded-[var(--demo-radius)] shadow-md ${i === 0 ? 'col-span-2 aspect-[16/10] lg:row-span-2 lg:aspect-auto lg:min-h-[520px]' : 'aspect-square'}`}>
                <Image src={img(n)} alt={alt(n)} fill sizes="(min-width:1024px) 600px,50vw" className="object-cover transition duration-500 hover:scale-105" loading="lazy" />
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Example reviews */}
      <section id="reviews" className="scroll-mt-24 bg-[color:var(--demo-soft)] py-20 lg:py-24">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6">
          <p className="text-sm font-black uppercase tracking-[0.22em] text-[color:var(--demo-accent)]">{t(L.nav.reviews, locale)}</p>
          <h2 className={`${headingFont} mt-3 text-4xl font-bold sm:text-5xl`}>{es ? 'Clientes felices, trabajo bien hecho' : 'Happy customers, work done right'}</h2>
          <p className="mt-3 text-sm font-semibold opacity-60">{es ? 'Reseñas de ejemplo para mostrar cómo se vería esta sección.' : 'Example reviews showing how this section would look.'}</p>
          <ul className="mt-10 grid gap-6 md:grid-cols-3">
            {reviews.map((r) => (
              <li key={r.name} className="rounded-[var(--demo-radius)] bg-white p-7 shadow-sm">
                <p className="flex gap-1 text-[color:var(--demo-accent)]" aria-label="5 stars">{[1,2,3,4,5].map((n) => <Star key={n} className="size-5 fill-current" aria-hidden="true" />)}</p>
                <blockquote className="mt-5 text-lg leading-relaxed">“{r.text}”</blockquote>
                <p className="mt-6 font-bold">{r.name}</p><p className="text-sm opacity-60">{demo.city}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Area, hours, quote form */}
      <section id="contact" className="scroll-mt-24 py-20 lg:py-24">
        <div className="mx-auto grid w-full max-w-7xl gap-12 px-4 sm:px-6 lg:grid-cols-[1fr_1.1fr]">
          <div>
            <p className="text-sm font-black uppercase tracking-[0.22em] text-[color:var(--demo-accent)]">{t(L.nav.contact, locale)}</p>
            <h2 className={`${headingFont} mt-3 text-4xl font-bold sm:text-5xl`}>{t(L.locationTitle, locale)}</h2>
            <div className="mt-8 space-y-4 text-lg">
              <p className="flex gap-3"><MapPin className="mt-1 size-6 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.address}</p>
              <p><a href={tel} className="flex gap-3 font-bold hover:underline"><Phone className="mt-1 size-6 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.phone}</a></p>
              <p className="flex gap-3"><Mail className="mt-1 size-6 shrink-0 text-[color:var(--demo-accent)]" aria-hidden="true" />{demo.email}</p>
            </div>
            <h3 className="mt-10 flex items-center gap-3 text-2xl font-bold"><Clock className="size-6 text-[color:var(--demo-accent)]" aria-hidden="true" />{t(L.hoursTitle, locale)}</h3>
            <dl className="mt-4 max-w-md space-y-3 text-lg">
              {demo.hours.map((h) => <div key={h.days.en} className="flex justify-between gap-6 border-b border-[color:var(--demo-line)] pb-3"><dt>{t(h.days, locale)}</dt><dd className="font-bold">{t(h.time, locale)}</dd></div>)}
            </dl>
            <div className="relative mt-10 aspect-[16/8] overflow-hidden rounded-[var(--demo-radius)] shadow-lg"><Image src={img(5)} alt={alt(5)} fill sizes="(min-width:1024px) 560px,100vw" className="object-cover" loading="lazy" /></div>
          </div>
          <div className="h-fit rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] bg-white p-6 shadow-xl sm:p-9 lg:sticky lg:top-28">
            <h2 className={`${headingFont} text-3xl font-bold`}>{t(demo.cta, locale)}</h2>
            <p className="mb-7 mt-2 opacity-75">{t(L.contactSub, locale)}</p>
            <DemoContactForm labels={{ name: t(L.fname, locale), email: t(L.femail, locale), phone: t(L.fphone, locale), service: t(L.fservice, locale), message: t(L.fmsg, locale), send: t(L.send, locale), sent: t(L.sentDemo, locale) }} services={demo.services.map((s) => t(s.name, locale))} />
          </div>
        </div>
      </section>

      {/* Business footer */}
      <footer className="bg-[#111827] py-14 text-white">
        <div className="mx-auto grid w-full max-w-7xl gap-10 px-4 sm:px-6 md:grid-cols-2 lg:grid-cols-4">
          <div>{logo(true)}<p className="mt-5 max-w-xs leading-relaxed text-white/70">{t(demo.heroSub, locale)}</p></div>
          <nav aria-label={demo.business}><h3 className="font-black uppercase tracking-widest">{es ? 'Explorar' : 'Explore'}</h3><ul className="mt-4 space-y-2.5 text-white/75">{nav.map(([k, label]) => <li key={k}><a href={`#${k}`} className="hover:text-white hover:underline">{t(label, locale)}</a></li>)}</ul></nav>
          <div><h3 className="font-black uppercase tracking-widest">{t(L.nav.services, locale)}</h3><ul className="mt-4 space-y-2.5 text-white/75">{demo.services.map((s) => <li key={s.name.en}><a href="#services" className="hover:text-white hover:underline">{t(s.name, locale)}</a></li>)}</ul></div>
          <div><h3 className="font-black uppercase tracking-widest">{t(L.nav.contact, locale)}</h3><p className="mt-4 leading-relaxed text-white/75">{demo.address}<br /><a href={tel} className="font-bold text-white hover:underline">{demo.phone}</a><br />{demo.email}</p></div>
        </div>
        <div className="mx-auto mt-12 flex w-full max-w-7xl flex-col gap-2 border-t border-white/15 px-4 pt-6 text-sm text-white/55 sm:flex-row sm:justify-between sm:px-6">
          <p>© {new Date().getFullYear()} {demo.business}. {es ? 'Todos los derechos reservados.' : 'All rights reserved.'}</p>
          <p>{t(L.rights, locale)}</p>
        </div>
      </footer>

      {/* Mobile sticky call / quote */}
      <div className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-2 gap-2 border-t border-[color:var(--demo-line)] bg-white/95 p-2 shadow-[0_-8px_30px_rgba(0,0,0,0.12)] backdrop-blur lg:hidden">
        <a href={tel} className="inline-flex h-12 items-center justify-center gap-2 rounded-[var(--demo-radius)] border-2 border-[color:var(--demo-accent)] font-bold"><Phone className="size-5" aria-hidden="true" />{t(L.callNow, locale)}</a>
        <a href="#contact" className="inline-flex h-12 items-center justify-center rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-2 text-center font-bold text-[color:var(--demo-accent-fg)]">{t(demo.cta, locale)}</a>
      </div>
    </div>
  )
}
