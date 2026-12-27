import { getPageContext } from '@/lib/i18n/server'
import { requireCustomerMembership } from '@/lib/portal/authz'
import { PageTitle, SectionCard } from '@/components/dashboard/primitives'
import { LocaleLink } from '@/components/site/primitives'

export const dynamic = 'force-dynamic'

export default async function ContactPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  await requireCustomerMembership()
  const es = locale === 'es'

  return (
    <>
      <PageTitle
        title={es ? 'Contacto' : 'Contact'}
        description={es ? 'Habla con una persona real, en inglés o español.' : 'Talk to a real person, in English or Spanish.'}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title={es ? 'Llámanos o escríbenos' : 'Call or email us'}>
          <ul className="flex flex-col gap-3 text-sm">
            <li>
              <a href="tel:+12392050449" className="font-medium text-primary hover:underline">
                (239) 205-0449
              </a>
            </li>
            <li>
              <a href="mailto:hello@webstar.website" className="break-words font-medium text-primary hover:underline">
                hello@webstar.website
              </a>
            </li>
          </ul>
        </SectionCard>
        <SectionCard title={es ? 'Dentro del portal' : 'Inside the portal'}>
          <ul className="flex flex-col gap-3 text-sm">
            <li>
              <LocaleLink locale={locale} href="/dashboard/messages" className="font-medium text-primary hover:underline">
                {es ? 'Enviar un mensaje' : 'Send a message'}
              </LocaleLink>
            </li>
            <li>
              <LocaleLink locale={locale} href="/dashboard/support" className="font-medium text-primary hover:underline">
                {es ? 'Abrir una solicitud de soporte' : 'Open a support request'}
              </LocaleLink>
            </li>
          </ul>
        </SectionCard>
      </div>
    </>
  )
}
