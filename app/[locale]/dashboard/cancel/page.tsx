import { getPageContext } from '@/lib/i18n/server'
import { requireCustomerMembership } from '@/lib/portal/authz'
import { PageTitle, SectionCard } from '@/components/dashboard/primitives'
import { LocaleLink } from '@/components/site/primitives'

export const dynamic = 'force-dynamic'

export default async function CancelPlanPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  await requireCustomerMembership()
  const es = locale === 'es'

  return (
    <>
      <PageTitle
        title={es ? 'Cancelar plan' : 'Cancel plan'}
        description={es ? 'Sin contratos a largo plazo. Cancelar es sencillo.' : 'No long-term contract. Cancelling is simple.'}
      />
      <SectionCard title={es ? 'Cómo cancelar' : 'How to cancel'}>
        <div className="flex max-w-2xl flex-col gap-3 text-sm leading-relaxed text-muted-foreground">
          <p className="text-pretty">
            {es
              ? 'Mientras activamos la facturación en línea, la cancelación se hace contactándonos. Escríbenos o llámanos y confirmamos la cancelación por correo, sin preguntas incómodas.'
              : 'While online billing is being switched on, cancelling is done by contacting us. Message or call us and we will confirm the cancellation by email, no awkward questions.'}
          </p>
          <LocaleLink
            locale={locale}
            href="/dashboard/contact"
            className="inline-flex w-fit rounded-lg bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90"
          >
            {es ? 'Contactar para cancelar' : 'Contact us to cancel'}
          </LocaleLink>
        </div>
      </SectionCard>
    </>
  )
}
