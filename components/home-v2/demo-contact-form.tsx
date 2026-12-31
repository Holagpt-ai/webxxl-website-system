'use client'
import { useState } from 'react'
type Props = { labels: { name: string; email: string; phone?: string; service?: string; message: string; send: string; sent: string }; services?: string[] }
export function DemoContactForm({ labels, services = [] }: Props) {
  const [sent, setSent] = useState(false)
  const input = 'h-12 w-full rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] bg-white px-4 text-base text-[color:var(--demo-fg)] focus-visible:outline-2 focus-visible:outline-[color:var(--demo-accent)]'
  return (
    <form onSubmit={(e) => { e.preventDefault(); setSent(true); e.currentTarget.reset() }} className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-2"><label htmlFor="demo-name" className="font-semibold">{labels.name}</label><input id="demo-name" name="name" required autoComplete="name" className={input} /></div>
        <div className="flex flex-col gap-2"><label htmlFor="demo-phone" className="font-semibold">{labels.phone ?? 'Phone'}</label><input id="demo-phone" name="phone" type="tel" autoComplete="tel" className={input} /></div>
      </div>
      <div className="flex flex-col gap-2"><label htmlFor="demo-email" className="font-semibold">{labels.email}</label><input id="demo-email" name="email" type="email" required autoComplete="email" className={input} /></div>
      {services.length > 0 && <div className="flex flex-col gap-2"><label htmlFor="demo-service" className="font-semibold">{labels.service ?? 'Service'}</label><select id="demo-service" name="service" className={input} defaultValue=""><option value="" disabled>—</option>{services.map((s) => <option key={s} value={s}>{s}</option>)}</select></div>}
      <div className="flex flex-col gap-2"><label htmlFor="demo-message" className="font-semibold">{labels.message}</label><textarea id="demo-message" name="message" rows={4} className="w-full rounded-[var(--demo-radius)] border border-[color:var(--demo-line)] bg-white px-4 py-3 text-base text-[color:var(--demo-fg)] focus-visible:outline-2 focus-visible:outline-[color:var(--demo-accent)]" /></div>
      <button type="submit" className="inline-flex h-12 items-center justify-center rounded-[var(--demo-radius)] bg-[color:var(--demo-accent)] px-6 text-base font-semibold text-[color:var(--demo-accent-fg)] hover:opacity-90 sm:w-fit">{labels.send}</button>
      <p role="status" aria-live="polite" className="text-sm">{sent ? labels.sent : ''}</p>
    </form>
  )
}
