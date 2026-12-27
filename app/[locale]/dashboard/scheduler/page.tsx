import { getPageContext } from '@/lib/i18n/server'
import { requireCustomerMembership } from '@/lib/portal/authz'
import { PageTitle, SectionCard, StatusBadge } from '@/components/dashboard/primitives'
import { LocaleLink } from '@/components/site/primitives'

export const dynamic = 'force-dynamic'

export default async function SchedulerPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  await requireCustomerMembership()
  const es = locale === 'es'

  return (
    <>
      <PageTitle
        title={es ? 'Programador' : 'Scheduler'}
        description={
          es
            ? 'Programa y organiza publicaciones de redes sociales desde un solo lugar.'
            : 'Plan and organize your social media posts from one place.'
        }
      />
      <div className="grid gap-4 md:grid-cols-2">
        <SectionCard title={es ? 'Cuentas conectadas' : 'Connected accounts'}>
          <div className="flex flex-col gap-3 text-sm">
            <StatusBadge label={es ? 'Próximamente' : 'Coming soon'} tone="warn" />
            <p className="text-pretty leading-relaxed text-muted-foreground">
              {es
                ? 'Pronto podrás conectar tus cuentas de Facebook, Instagram y Google Business. Mientras tanto, nuestro equipo puede publicar por ti.'
                : 'Soon you will be able to connect your Facebook, Instagram and Google Business accounts. Until then, our team can post for you.'}
            </p>
          </div>
        </SectionCard>
        <SectionCard title={es ? 'Tu espacio de trabajo' : 'Your workspace'}>
          <div className="flex flex-col gap-3 text-sm">
            <p className="text-pretty leading-relaxed text-muted-foreground">
              {es
                ? 'Tu calendario de publicaciones aparecerá aquí cuando esté listo. Aún no hay publicaciones programadas.'
                : 'Your posting calendar will appear here when it is ready. No posts are scheduled yet.'}
            </p>
            <LocaleLink locale={locale} href="/dashboard/messages" className="font-medium text-primary hover:underline">
              {es ? 'Pedir una publicación a nuestro equipo' : 'Ask our team for a post'}
            </LocaleLink>
          </div>
        </SectionCard>
      </div>
    </>
  )
}
