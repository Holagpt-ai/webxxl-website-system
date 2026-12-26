'use server'

import { siteConfig } from '@/config/site'

/**
 * Homepage lead form. Sends the request by email through Resend.
 * Required env: RESEND_API_KEY. Optional: LEADS_FROM_EMAIL (default onboarding@resend.dev).
 * Fails honestly with { ok: false } so the UI never shows a fake confirmation.
 */

export type HomeLeadPayload = {
  name: string
  business: string
  phone: string
  email: string
  businessType: string
  plan: string
  message?: string
  locale: string
  /** Honeypot: must stay empty. */
  website_url?: string
}

export type HomeLeadResult = { ok: true } | { ok: false; error: 'invalid' | 'server' }

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const MAX = 2000

const cap = (value: string | undefined, max = 200) => (value ?? '').trim().slice(0, max)

const PLAN_LABELS: Record<string, string> = {
  'get-online': 'Get Online — $19.99/mo',
  'get-customers': 'Get Customers — $44.99/mo',
  grow: 'Grow — $89.99/mo',
  'not-sure': 'Not sure yet',
}

const planLabel = (slug: string) => (slug ? (PLAN_LABELS[slug] ?? slug) : '—')

export type ChatLeadPayload = {
  name: string
  /** Phone number or email address. */
  contact: string
  message: string
  locale: string
  /** Honeypot: must stay empty. */
  website_url?: string
}

async function sendLeadEmail(subject: string, text: string, replyTo?: string): Promise<HomeLeadResult> {
  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, error: 'server' }
  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Webstar <${process.env.LEADS_FROM_EMAIL ?? 'onboarding@resend.dev'}>`,
        to: [siteConfig.email],
        ...(replyTo ? { reply_to: replyTo } : {}),
        subject,
        text,
      }),
    })
    return res.ok ? { ok: true } : { ok: false, error: 'server' }
  } catch {
    return { ok: false, error: 'server' }
  }
}

/** Website chat widget "Talk to a person" form. Same Resend route and recipient as the main form. */
export async function submitChatLead(payload: ChatLeadPayload): Promise<HomeLeadResult> {
  if (payload.website_url) return { ok: true }

  const name = cap(payload.name, 120)
  const contact = cap(payload.contact, 200)
  const message = cap(payload.message, MAX)
  const isEmail = EMAIL.test(contact)
  const isPhone = !isEmail && contact.replace(/\D/g, '').length >= 7
  if (!name || !message || (!isEmail && !isPhone)) return { ok: false, error: 'invalid' }

  return sendLeadEmail(
    `[Webstar] Website chat message — ${name}`,
    `New message from the Webstar website chat:\n\nName: ${name}\n${isEmail ? 'Email' : 'Phone'}: ${contact}\nLanguage: ${cap(payload.locale, 5)}\n\nMessage: ${message}`,
    isEmail ? contact : undefined,
  )
}

export async function submitHomeLead(payload: HomeLeadPayload): Promise<HomeLeadResult> {
  if (payload.website_url) return { ok: true }

  const name = cap(payload.name, 120)
  const business = cap(payload.business, 160)
  const phone = cap(payload.phone, 40)
  const email = cap(payload.email, 200)
  if (!name || !business || phone.replace(/\D/g, '').length < 7 || !EMAIL.test(email)) {
    return { ok: false, error: 'invalid' }
  }

  const apiKey = process.env.RESEND_API_KEY
  if (!apiKey) return { ok: false, error: 'server' }

  const lines = [
    `Name: ${name}`,
    `Business: ${business}`,
    `Phone: ${phone}`,
    `Email: ${email}`,
    `Business type: ${cap(payload.businessType, 60) || 'Not specified'}`,
    `Plan: ${planLabel(cap(payload.plan, 60))}`,
    `Language: ${cap(payload.locale, 5)}`,
    '',
    `Message: ${cap(payload.message, MAX) || '—'}`,
  ]

  try {
    const res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({
        from: `Webstar <${process.env.LEADS_FROM_EMAIL ?? 'onboarding@resend.dev'}>`,
        to: [siteConfig.email],
        reply_to: email,
        subject: `[Webstar] New website request — ${business}`,
        text: `New website request from the Webstar homepage:\n\n${lines.join('\n')}`,
      }),
    })
    return res.ok ? { ok: true } : { ok: false, error: 'server' }
  } catch {
    return { ok: false, error: 'server' }
  }
}
