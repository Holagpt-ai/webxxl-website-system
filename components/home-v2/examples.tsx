'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ExternalLink } from 'lucide-react'
import { builtSites, examples as copy } from '@/content/home/copy'
import { demoCategories, demoCategoryLabel, demos, type DemoCategory } from '@/content/home/demos'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { cn } from '@/lib/utils'
import { eyebrows, exampleList, noteExamples } from '@/content/home/upgrade'
import { Eyebrow, sectionTitle } from './eyebrow'
import { HandNote } from './hand-note'
import { FILTER_EVENT, LEGACY_FILTER_EVENT } from './header-menus'

const INITIAL_COUNT = 8

export function Examples({ locale }: { locale: Locale }) {
  const [filter, setFilter] = useState<'all' | DemoCategory>('all')
  const [expanded, setExpanded] = useState(false)

  useEffect(() => {
    const apply = (id: string | null) => {
      if (id && demoCategories.some((c) => c.id === id)) {
        setFilter(id as DemoCategory)
        setExpanded(false)
      }
    }
    apply(new URLSearchParams(window.location.search).get('cat'))
    const onFilter = (e: Event) => apply((e as CustomEvent<string>).detail)
    window.addEventListener(FILTER_EVENT, onFilter)
    window.addEventListener(LEGACY_FILTER_EVENT, onFilter)
    return () => {
      window.removeEventListener(FILTER_EVENT, onFilter)
      window.removeEventListener(LEGACY_FILTER_EVENT, onFilter)
    }
  }, [])

  const matching = demos.filter((d) => filter === 'all' || d.category === filter)
  const visible = expanded ? matching : matching.slice(0, INITIAL_COUNT)

  return (
    <section id="examples" className="scroll-mt-20 py-16 md:py-24" aria-labelledby="examples-title">
      <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
        <Eyebrow>{t(eyebrows.examples, locale)}</Eyebrow>
        <div className="mt-3 flex flex-wrap items-center gap-x-6 gap-y-1">
          <h2 id="examples-title" className={sectionTitle}>{t(copy.title, locale)}</h2>
          <HandNote arrow="left" arrowFirst className="text-2xl sm:text-3xl">{t(noteExamples, locale)}</HandNote>
        </div>

        <div className="mt-10">
          <h3 className="text-2xl font-bold">{t(copy.built, locale)}</h3>
          <p className="mt-1 text-lg text-muted-foreground">{t(copy.builtSub, locale)}</p>
          <ul className="mt-6 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {builtSites.map((site) => (
              <li key={site.name} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card">
                <div className="relative aspect-[16/10] bg-muted">
                  <Image src={site.image} alt={t(site.alt, locale)} fill sizes="(min-width: 1024px) 280px, (min-width: 640px) 50vw, 100vw" className="object-cover object-top" />
                </div>
                <div className="flex items-center justify-between gap-3 p-4">
                  <div className="min-w-0">
                    <p className="truncate text-lg font-bold">{site.name}</p>
                    <p className="text-sm text-muted-foreground">{t(site.category, locale)}</p>
                  </div>
                  <a
                    href={site.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex shrink-0 items-center gap-1 rounded-md py-2 text-base font-semibold text-primary hover:underline"
                  >
                    {t(copy.preview, locale)}
                    <ExternalLink className="size-4" aria-hidden="true" />
                    <span className="sr-only"> {site.name}</span>
                  </a>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <div className="mt-16">
          <h3 className="max-w-3xl text-balance text-2xl font-bold">{t(copy.designs, locale)}</h3>

          <div role="group" aria-label={t(copy.filters, locale)} className="mt-5 flex flex-wrap gap-2">
            {demoCategories.map((c) => (
              <button
                key={c.id}
                type="button"
                aria-pressed={filter === c.id}
                onClick={() => setFilter(c.id)}
                className={cn(
                  'h-11 rounded-full border px-5 text-base font-semibold transition-colors',
                  filter === c.id ? 'border-primary bg-primary text-primary-foreground' : 'bg-card text-foreground hover:bg-secondary',
                )}
              >
                {t(c.label, locale)}
              </button>
            ))}
          </div>
          <p className="sr-only" aria-live="polite">{visible.length} / {matching.length}</p>
          <p className="mt-4 max-w-3xl text-lg text-muted-foreground">{t(copy.designsSub, locale)}</p>

          {visible.length === 0 ? (
            <p className="mt-8 text-lg text-muted-foreground">{t(copy.emptyFilter, locale)}</p>
          ) : (
            <ul className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {visible.map((d) => (
                <li key={d.slug} className="flex flex-col overflow-hidden rounded-2xl border bg-card shadow-card">
                  <Link href={localizePath(locale, `/demo/${d.slug}`)} tabIndex={-1} aria-hidden="true" className="relative block aspect-[16/10] bg-muted">
                    <Image
                      src={`/images/demo-shots/${d.slug}.jpg`}
                      alt=""
                      fill
                      sizes="(min-width: 1280px) 280px, (min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                      className="object-cover object-top"
                      loading="lazy"
                    />
                  </Link>
                  <div className="flex items-center justify-between gap-3 p-4">
                    <div className="min-w-0">
                      <p className="text-lg font-bold leading-tight">{t(d.industry, locale)}</p>
                      <p className="text-sm text-muted-foreground">{t(demoCategoryLabel[d.category], locale)}</p>
                    </div>
                    <Link href={localizePath(locale, `/demo/${d.slug}`)} className="shrink-0 py-2 text-base font-semibold text-primary hover:underline">
                      {t(copy.preview, locale)}
                      <span className="sr-only"> — {t(d.industry, locale)} ({t(copy.exampleBadge, locale)})</span>
                    </Link>
                  </div>
                </li>
              ))}
            </ul>
          )}
          {matching.length > INITIAL_COUNT && (
            <div className="mt-8 flex justify-center">
              <button
                type="button"
                aria-expanded={expanded}
                onClick={() => setExpanded((v) => !v)}
                className="inline-flex h-14 w-full items-center justify-center rounded-lg border-2 border-primary px-8 text-lg font-semibold text-primary hover:bg-secondary sm:w-auto"
              >
                {expanded ? t(exampleList.showLess, locale) : t(exampleList.showAll(matching.length), locale)}
              </button>
            </div>
          )}
        </div>
      </div>
    </section>
  )
}
