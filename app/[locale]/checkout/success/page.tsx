import type { Metadata } from 'next'
import Link from 'next/link'
import { Phone } from 'lucide-react'
import { Container } from '@/components/site/primitives'
import { PHONE_DISPLAY, PHONE_HREF } from '@/content/home/copy'
import { checkoutCopy as copy } from '@/lib/checkout/copy'
import { retrieveStripeSession } from '@/lib/checkout/server'
import { localizePath, t } from '@/lib/i18n/localize'
import { getPageContext } from '@/lib/i18n/server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Order status', robots: { index: false, follow: false } }

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export default async function CheckoutSuccessPage({ params, searchParams }: Props) {
  const { locale } = await getPageContext(params)
  const query = await searchParams
  const sessionId = Array.isArray(query.session_id) ? query.session_id[0] : query.session_id
  // Only claim success when Stripe itself reports the session as paid.
  const verified = sessionId ? await retrieveStripeSession(sessionId) : null
  const paid = verified?.paid === true

  return (
    <section className="py-16 md:py-24">
      <Container>
        <div className="mx-auto flex max-w-xl flex-col items-start gap-4">
          <h1 className="text-balance text-3xl font-extrabold tracking-tight md:text-4xl">
            {t(paid ? copy.successTitlePaid : copy.successTitleUnknown, locale)}
          </h1>
          <p className="text-pretty text-lg text-muted-foreground">
            {t(paid ? copy.successBodyPaid : copy.successBodyUnknown, locale)}
          </p>
          <div className="mt-2 flex flex-wrap gap-3">
            <a href={PHONE_HREF} className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 text-base font-semibold text-primary-foreground">
              <Phone className="size-4" aria-hidden="true" />
              {PHONE_DISPLAY}
            </a>
            <Link href={localizePath(locale, '/')} className="inline-flex h-12 items-center rounded-lg border-2 border-primary px-5 text-base font-semibold text-primary">
              {t(copy.backHome, locale)}
            </Link>
          </div>
        </div>
      </Container>
    </section>
  )
}
