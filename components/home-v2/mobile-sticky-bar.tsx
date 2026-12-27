import Link from 'next/link'
import { Phone } from 'lucide-react'
import type { Locale } from '@/lib/i18n/config'
import { localizePath, t } from '@/lib/i18n/localize'
import { PHONE_HREF, ui } from '@/content/home/copy'

export function MobileStickyBar({ locale }: { locale: Locale }) {
  return (
    <div className="fixed inset-x-0 bottom-0 z-30 flex gap-3 border-t bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))] backdrop-blur sm:hidden">
      <a href={PHONE_HREF} className="inline-flex h-12 flex-1 items-center justify-center gap-2 rounded-lg border-2 border-primary text-base font-semibold text-primary">
        <Phone className="size-4" aria-hidden="true" />
        {t(ui.call, locale)}
      </a>
      <Link href={localizePath(locale, '/checkout?plan=get-customers')} className="inline-flex h-12 flex-[2] items-center justify-center rounded-lg bg-primary text-base font-semibold text-primary-foreground">
        {t(ui.getMyWebsite, locale)}
      </Link>
    </div>
  )
}
