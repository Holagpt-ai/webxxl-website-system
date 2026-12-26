'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { CheckCircle2, MessageCircle, Phone, TriangleAlert, X } from 'lucide-react'
import { PHONE_HREF } from '@/content/home/copy'
import { chat } from '@/content/home/upgrade'
import { submitChatLead } from '@/lib/integrations/home-lead'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'

type View = 'menu' | 'person'
type Status = 'idle' | 'success' | 'error' | 'invalid'

const field =
  'w-full rounded-lg border border-input bg-background px-3 text-base text-foreground placeholder:text-muted-foreground focus-visible:border-primary focus-visible:outline-2 focus-visible:outline-ring'

export function ChatWidget({ locale }: { locale: Locale }) {
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<View>('menu')
  const [status, setStatus] = useState<Status>('idle')
  const [pending, start] = useTransition()
  const panelRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open])

  const goTo = (id: 'pricing' | 'examples') => {
    setOpen(false)
    const el = document.getElementById(id)
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' })
      window.history.replaceState(null, '', `#${id}`)
    } else {
      window.location.href = localizePath(locale, `/#${id}`)
    }
  }

  const onSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()
    const data = new FormData(e.currentTarget)
    const get = (k: string) => String(data.get(k) ?? '')
    setStatus('idle')
    start(async () => {
      try {
        const res = await submitChatLead({
          name: get('name'),
          contact: get('contact'),
          message: get('message'),
          locale,
          website_url: get('website_url'),
        })
        setStatus(res.ok ? 'success' : res.error === 'invalid' ? 'invalid' : 'error')
      } catch {
        setStatus('error')
      }
    })
  }

  const quick =
    'inline-flex h-11 items-center justify-center rounded-full border-2 border-primary px-5 text-base font-semibold text-primary hover:bg-secondary'

  return (
    <div className="fixed bottom-[calc(5.5rem+env(safe-area-inset-bottom))] right-3 z-40 flex flex-col items-end gap-3 sm:bottom-6 sm:right-6">
      {open && (
        <div
          ref={panelRef}
          role="dialog"
          aria-label={t(chat.header, locale)}
          className="flex max-h-[min(34rem,calc(100dvh-13rem))] w-[calc(100vw-1.5rem)] max-w-sm flex-col overflow-hidden rounded-2xl border bg-card shadow-elevated sm:max-h-[min(34rem,calc(100dvh-8rem))]"
        >
          <div className="flex items-center justify-between gap-3 bg-primary px-4 py-3 text-primary-foreground">
            <p className="text-base font-bold">{t(chat.header, locale)}</p>
            <button type="button" onClick={() => setOpen(false)} aria-label={t(chat.close, locale)} className="flex size-9 items-center justify-center rounded-full hover:bg-primary-foreground/15">
              <X className="size-5" aria-hidden="true" />
            </button>
          </div>

          <div className="flex flex-col gap-4 overflow-y-auto p-4">
            <div className="max-w-[90%] rounded-2xl rounded-tl-sm bg-secondary px-4 py-3 text-base font-medium text-foreground">
              {t(chat.greeting, locale)}
            </div>
            <p className="text-xs text-muted-foreground">{t(chat.honest, locale)}</p>

            {view === 'menu' ? (
              <div className="flex flex-wrap gap-2">
                <button type="button" className={quick} onClick={() => goTo('pricing')}>{t(chat.pricing, locale)}</button>
                <button type="button" className={quick} onClick={() => goTo('examples')}>{t(chat.examples, locale)}</button>
                <button type="button" className={quick} onClick={() => setView('person')}>{t(chat.person, locale)}</button>
              </div>
            ) : status === 'success' ? (
              <p role="status" className="flex items-start gap-2 rounded-lg bg-secondary p-3 text-base font-medium">
                <CheckCircle2 className="mt-0.5 size-5 shrink-0 text-success" aria-hidden="true" />
                {t(chat.success, locale)}
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                <a href={PHONE_HREF} className="inline-flex h-12 items-center justify-center gap-2 rounded-lg bg-primary text-base font-semibold text-primary-foreground hover:bg-primary/90">
                  <Phone className="size-4" aria-hidden="true" />
                  {t(chat.call, locale)}
                </a>
                <p className="text-sm text-muted-foreground">{t(chat.or, locale)}</p>
                <form onSubmit={onSubmit} className="flex flex-col gap-3">
                  <div className="sr-only" aria-hidden="true">
                    <label htmlFor="chat-website">Website</label>
                    <input id="chat-website" name="website_url" tabIndex={-1} autoComplete="off" />
                  </div>
                  <label className="sr-only" htmlFor="chat-name">{t(chat.name, locale)}</label>
                  <input id="chat-name" name="name" required autoComplete="name" placeholder={t(chat.name, locale)} className={`${field} h-11`} />
                  <label className="sr-only" htmlFor="chat-contact">{t(chat.contact, locale)}</label>
                  <input id="chat-contact" name="contact" required autoComplete="email" placeholder={t(chat.contact, locale)} className={`${field} h-11`} />
                  <label className="sr-only" htmlFor="chat-message">{t(chat.message, locale)}</label>
                  <textarea id="chat-message" name="message" required rows={3} placeholder={t(chat.message, locale)} className={`${field} py-2`} />
                  <button type="submit" disabled={pending} className="inline-flex h-11 items-center justify-center rounded-lg border-2 border-primary text-base font-semibold text-primary hover:bg-secondary disabled:opacity-60">
                    {pending ? t(chat.sending, locale) : t(chat.send, locale)}
                  </button>
                  {(status === 'error' || status === 'invalid') && (
                    <p role="alert" className="flex items-start gap-2 text-sm font-medium text-destructive">
                      <TriangleAlert className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                      {status === 'error' ? t(chat.error, locale) : t(chat.invalid, locale)}
                    </p>
                  )}
                </form>
              </div>
            )}

            {view === 'person' && (
              <button type="button" onClick={() => { setView('menu'); setStatus('idle') }} className="self-start text-sm font-semibold text-primary hover:underline">
                {t(chat.back, locale)}
              </button>
            )}
          </div>
        </div>
      )}

      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-label={open ? t(chat.close, locale) : t(chat.open, locale)}
        className="flex h-14 items-center gap-2 rounded-full bg-primary pl-4 pr-5 text-base font-bold text-primary-foreground shadow-elevated hover:bg-primary/90"
      >
        {open ? <X className="size-6" aria-hidden="true" /> : <MessageCircle className="size-6" aria-hidden="true" />}
        {!open && <span>{t(chat.label, locale)}</span>}
      </button>
    </div>
  )
}
