import type { Metadata } from 'next'
import Link from 'next/link'
import { Phone } from 'lucide-react'
import { Container } from '@/components/site/primitives'
import { PHONE_DISPLAY, PHONE_HREF } from '@/content/home/copy'
import { checkoutCopy as copy } from '@/lib/checkout/copy'
import { localizePath, t } from '@/lib/i18n/localize'
import { getPageContext } from '@/lib/i18n/server'

export const metadata: Metadata = { title: 'Checkout canceled', robots: { index: false, follow: false } }

export default async function CheckoutCancelPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  return (
    <section className="py-16 md:py-24">
      <Container>
        <div className="mx-auto flex max-w-xl flex-col items-start gap-4">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">{t(copy.cancelTitle, locale)}</h1>
          <p className="text-pretty text-lg text-muted-foreground">{t(copy.cancelBody, locale)}</p>
          <div className="mt-2 flex flex-wrap gap-3">
            <Link href={localizePath(locale, '/checkout')} className="inline-flex h-12 items-center rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground">
              {t(copy.backToCheckout, locale)}
            </Link>
            <a href={PHONE_HREF} className="inline-flex h-12 items-center gap-2 rounded-lg border-2 border-primary px-5 text-base font-semibold text-primary">
              <Phone className="size-4" aria-hidden="true" />
              {PHONE_DISPLAY}
            </a>
          </div>
        </div>
      </Container>
    </section>
  )
}
