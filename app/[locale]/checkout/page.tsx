import type { Metadata } from 'next'
import { CheckoutFlow } from '@/components/checkout/checkout-flow'
import { Container } from '@/components/site/primitives'
import { checkoutCopy as copy } from '@/lib/checkout/copy'
import { DEFAULT_PLAN, findPlan, parseBilling } from '@/lib/checkout/pricing'
import { t } from '@/lib/i18n/localize'
import { getPageContext, resolveLocale } from '@/lib/i18n/server'
import { buildMetadata } from '@/lib/seo'

type Props = {
  params: Promise<{ locale: string }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export async function generateMetadata({ params }: Pick<Props, 'params'>): Promise<Metadata> {
  const locale = await resolveLocale(params)
  return {
    ...buildMetadata({ locale, path: '/checkout', title: t(copy.eyebrow, locale), description: t(copy.sub, locale) }),
    robots: { index: false, follow: false },
  }
}

const first = (value: string | string[] | undefined) => (Array.isArray(value) ? value[0] : value)

export default async function CheckoutPage({ params, searchParams }: Props) {
  const { locale } = await getPageContext(params)
  const query = await searchParams
  const plan = findPlan(first(query.plan))?.slug ?? DEFAULT_PLAN
  const billing = parseBilling(first(query.billing))

  return (
    <section className="pb-32 pt-10 sm:pb-16 md:pt-14">
      <Container>
        <header className="mb-8 max-w-2xl">
          <p className="text-sm font-semibold uppercase tracking-wide text-primary">{t(copy.eyebrow, locale)}</p>
          <h1 className="mt-2 text-balance text-3xl font-extrabold tracking-tight md:text-4xl">{t(copy.title, locale)}</h1>
          <p className="mt-2 text-pretty text-lg text-muted-foreground">{t(copy.sub, locale)}</p>
        </header>
        <CheckoutFlow locale={locale} initialPlan={plan} initialBilling={billing} />
      </Container>
    </section>
  )
}
