import { getPageContext } from '@/lib/i18n/server'
import { requireCustomerMembership } from '@/lib/portal/authz'
import { listManagedSitesForAccount } from '@/lib/managed-sites/queries'
import { EmptyState, PageTitle, SectionCard, StatusBadge } from '@/components/dashboard/primitives'
import { LocaleLink } from '@/components/site/primitives'

export const dynamic = 'force-dynamic'

export default async function WebsiteStatusPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await getPageContext(params)
  const portal = await requireCustomerMembership()
  const sites = await listManagedSitesForAccount(portal.customerAccount.id)
  const es = locale === 'es'

  return (
    <>
      <PageTitle
        title={es ? 'Estado del sitio' : 'Website status'}
        description={es ? 'Revisa si tu sitio web está en línea.' : 'Check whether your website is live.'}
      />
      {sites.length === 0 ? (
        <EmptyState
          title={es ? 'Tu sitio aún no está publicado' : 'Your website is not live yet'}
          body={
            es
              ? 'Cuando tu sitio esté en línea, su estado aparecerá aquí. Puedes seguir el progreso en la sección Proyecto.'
              : 'Once your site is live, its status will show here. You can follow progress in the Project section.'
          }
        />
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {sites.map((site) => (
            <SectionCard key={site.id} title={site.name}>
              <div className="flex flex-col gap-3 text-sm">
                <p className="break-words text-muted-foreground">{site.domain}</p>
                <div className="flex flex-wrap gap-2">
                  <StatusBadge label={String(site.status).replaceAll('_', ' ').toLowerCase()} tone="success" />
                </div>
                <LocaleLink locale={locale} href="/dashboard/sites" className="font-medium text-primary hover:underline">
                  {es ? 'Ver detalles del sitio' : 'View site details'}
                </LocaleLink>
              </div>
            </SectionCard>
          ))}
        </div>
      )}
    </>
  )
}
