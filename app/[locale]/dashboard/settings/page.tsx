import { getPageContext } from '@/lib/i18n/server'
import { requireCustomerMembership } from '@/lib/portal/authz'
import { PageTitle, SectionCard } from '@/components/dashboard/primitives'
import { LocaleLink } from '@/components/site/primitives'

export const dynamic = 'force-dynamic'

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  const portal = await requireCustomerMembership()
  const es = locale === 'es'

  return (
    <>
      <PageTitle
        title={es ? 'Configuración' : 'Settings'}
        description={es ? 'Los datos de tu cuenta.' : 'Your account details.'}
      />
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title={es ? 'Cuenta' : 'Account'}>
          <dl className="flex flex-col gap-3 text-sm">
            <div>
              <dt className="text-muted-foreground">{es ? 'Negocio' : 'Business'}</dt>
              <dd className="break-words font-medium">{portal.customerAccount.businessName}</dd>
            </div>
            <div>
              <dt className="text-muted-foreground">{es ? 'Correo de acceso' : 'Sign-in email'}</dt>
              <dd className="break-words font-medium">{portal.email}</dd>
            </div>
          </dl>
        </SectionCard>
        <SectionCard title={es ? 'Cambiar datos' : 'Need to change something?'}>
          <p className="text-pretty text-sm leading-relaxed text-muted-foreground">
            {es
              ? 'Para cambiar el nombre del negocio, el correo o el idioma de tu cuenta, escríbenos y lo hacemos por ti.'
              : 'To change your business name, sign-in email or language, message us and we will do it for you.'}
          </p>
          <LocaleLink locale={locale} href="/dashboard/contact" className="mt-3 inline-block text-sm font-medium text-primary hover:underline">
            {es ? 'Contactar al equipo' : 'Contact the team'}
          </LocaleLink>
        </SectionCard>
      </div>
    </>
  )
}
