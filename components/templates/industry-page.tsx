import type { Metadata } from 'next'
import Image from 'next/image'
import { ctas } from '@/config/ctas'
import { getCaseStudiesBySlugs, getCaseStudiesForIndustry } from '@/content/case-studies'
import { getRelatedIndustries, type Industry } from '@/content/industries'
import { getServicesBySlugs } from '@/content/services'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { format, t } from '@/lib/i18n/localize'
import { routes } from '@/lib/routes'
import { buildMetadata } from '@/lib/seo'
import { ButtonLink, CheckList, Eyebrow, IconTile, LocaleLink, Section, SectionHeader } from '@/components/site/primitives'
import { PageHero } from '@/components/blocks/page-hero'
import { CrmContactsMockup, CrmSummaryMockup, InfrastructureMockup } from '@/components/blocks/mockups'
import { CaseStudyCard, ItemList, ProcessSteps, ServiceCard } from '@/components/blocks/cards'
import { FaqSection } from '@/components/blocks/faq-section'
import { CtaBand } from '@/components/blocks/cta-band'

const L=(locale:Locale,en:string,es:string)=>locale==='es'?es:en
// Every industry hero/showcase/related card uses a photo of THAT trade — never a generic mockup.
export const industryImages:Record<string,string>={hvac:'/images/case-studies/summit-hvac.png',plumbing:'/images/demo-shots/plumbing.jpg',roofing:'/images/case-studies/carter-roofing.png',dental:'/images/demo-shots/dentist.jpg',legal:'/images/demo-shots/lawfirm.jpg',restaurants:'/images/demo-shots/restaurant.jpg','med-spas':'/images/case-studies/luxe-aesthetics.png','real-estate':'/images/demo-shots/realestate.jpg',automotive:'/images/demo-shots/auto.jpg',electricians:'/images/demo-shots/handyman.jpg',landscaping:'/images/demo-shots/landscaping.jpg','pest-control':'/images/demo-shots/homecare.jpg',remodeling:'/images/demo-shots/contractor.jpg','general-contractors':'/images/demo-shots/contractor.jpg','home-builders':'/images/demo-shots/contractor.jpg','interior-design':'/images/demo-shots/boutique.jpg',painting:'/images/demo-shots/handyman.jpg','financial-services':'/images/demo-shots/advisor.jpg','clinical-research':'/images/built/abmed-clinical-research.jpg','outpatient-medical':'/images/built/abmed-physicians.jpg'}
const imgFor=(slug:string)=>industryImages[slug]??'/images/hero/shop-owner.jpg'

export function industryMetadata(industry: Industry, locale: Locale): Metadata {
  const dict = getDictionary(locale)
  return buildMetadata({
    locale,
    path: routes.industry(industry.slug),
    title: industry.seo?.title ? t(industry.seo.title, locale) : format(dict.industry.heroTitle, { industry: t(industry.inlineName, locale) }).replace(/\.$/, ''),
    description: t(industry.seo?.description ?? industry.heroDescription, locale),
  })
}

export function IndustryPage({ industry, locale }: { industry: Industry; locale: Locale }) {
  const dict = getDictionary(locale)
  const d = dict.industry
  const name = t(industry.name, locale)
  const vars = { industry: t(industry.inlineName, locale) }
  const painPoints = (industry.painPoints ?? d.painPoints.map((p) => ({ title: { en: p.title }, description: { en: p.description } }))).map((p)=>({title:{...p.title,en:p.title.en.replaceAll('CRM','lead inbox')},description:{...p.description,en:p.description.en.replaceAll('CRM','lead inbox')}}))
  const workflow = d.workflow.map((w)=>({title:w.title.replace('CRM organizes it','Your lead inbox organizes it').replace('El CRM lo organiza','Tu bandeja lo organiza'),description:w.description.replace('pipeline','lead inbox').replace('embudo','bandeja')})).map((w) => ({ title: { en: w.title }, description: { en: w.description } }))
  const baseFaq = industry.faq
    ? industry.faq.map((f) => ({ question: t(f.question, locale), answer: t(f.answer, locale) }))
    : d.faq.map((f) => ({ question: format(f.question, vars), answer: format(f.answer, vars) }))
  const faq=[...baseFaq,
    {question:L(locale,'What do you need from me to start?','¿Qué necesitan de mí para empezar?'),answer:L(locale,'A 10-minute questionnaire and a few photos of your work. We write, design and build the rest — no tech homework.','Un cuestionario de 10 minutos y algunas fotos de tu trabajo. Nosotros escribimos, diseñamos y construimos el resto.')},
    {question:L(locale,'How fast is it live?','¿Qué tan rápido está en línea?'),answer:L(locale,'5 days from your questionnaire, photos and payment. We launch with you on a call.','5 días desde tu cuestionario, fotos y pago. Lanzamos contigo en una llamada.')},
    {question:L(locale,'Is the social media scheduler really free?','¿El programador social es realmente gratis?'),answer:L(locale,'Yes — included in every plan. Plan TikTok, Instagram, Facebook and YouTube posts in one calendar; nothing posts without your approval. Tools like this usually cost extra every month.','Sí, incluido en todo plan. Planifica TikTok, Instagram, Facebook y YouTube en un calendario; nada se publica sin tu aprobación.')},
    {question:L(locale,'What does it cost, and can I change plans later?','¿Cuánto cuesta y puedo cambiar de plan?'),answer:L(locale,'$50 setup, then $19.99/mo to start. Get Customers $44.99/mo and Grow $89.99/mo add more. Annual = 2 months free, setup free. Change plans anytime.','$50 de instalación y $19.99/mes para empezar. Anual = 2 meses gratis, instalación gratis. Cambia de plan cuando quieras.')},
    {question:L(locale,'What if I do not love it?','¿Y si no me encanta?'),answer:L(locale,'30-day money-back guarantee. Not happy in the first 30 days? Get your money back. No questions, no lock-in.','Garantía de 30 días. Si no estás contento en los primeros 30 días, te devolvemos tu dinero.')},
    {question:L(locale,'Do I own my content?','¿Soy dueño de mi contenido?'),answer:L(locale,'Yes — your text, photos and domain are yours. We handle hosting, security and monthly edits for you.','Sí: tu texto, fotos y dominio son tuyos. Nosotros manejamos hosting, seguridad y ediciones mensuales.')},
    {question:L(locale,'English and Spanish?','¿Inglés y español?'),answer:L(locale,'Both. Your site can speak to customers in English and Spanish, and our support does too.','Ambos. Tu sitio puede hablar a tus clientes en inglés y español, y nuestro soporte también.')},
  ].slice(0,10)
  const services = getServicesBySlugs(industry.services).slice(0, 6)
  const studies = (industry.caseStudies ? getCaseStudiesBySlugs(industry.caseStudies) : getCaseStudiesForIndustry(industry.slug)).slice(0, 3)
  const related = getRelatedIndustries(industry, 6)

  return (
    <>
      <PageHero
        locale={locale}
        crumbs={[
          { label: dict.nav.industries, href: '/industries' },
          { label: name, href: routes.industry(industry.slug) },
        ]}
        eyebrow={name}
        title={L(locale,`A ${name} website built for you in 5 days for $50.`,`Un sitio web para ${name} hecho por nosotros en 5 días por $50.`)}
        description={t(industry.heroDescription, locale)}
        actions={
          <>
            <ButtonLink locale={locale} href={`${ctas.bookCall.href}&industry=${industry.slug}`} icon="calendar" arrow>
              {t(ctas.bookCall.label, locale)}
            </ButtonLink>
            <ButtonLink locale={locale} href={ctas.viewCaseStudies.href} variant="outline">
              {t(ctas.viewCaseStudies.label, locale)}
            </ButtonLink>
          </>
        }
        trust={[L(locale,'Live in 5 days','En línea en 5 días'),L(locale,'Free scheduler every plan','Programador gratis en todo plan'),L(locale,'Lead inbox included','Bandeja de contactos incluida'),L(locale,'English & Spanish','Inglés y español')]}
        visual={
          <div className="relative">
            <IconTile name={industry.icon} size="lg" className="absolute -left-3 -top-5 z-10 hidden shadow-elevated md:inline-flex" />
            <div className="overflow-hidden rounded-3xl border bg-card shadow-elevated">
              <div className="flex items-center gap-2 border-b px-4 py-3"><span className="size-3 rounded-full bg-red-400"/><span className="size-3 rounded-full bg-amber-400"/><span className="size-3 rounded-full bg-emerald-400"/><span className="ml-2 truncate rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">{name} · {t(industry.tagline, locale)}</span></div>
              <div className="relative aspect-[16/10]"><Image src={imgFor(industry.slug)} alt={name} fill priority sizes="(max-width:1024px) 100vw,50vw" className="object-cover"/></div>
            </div>
            <div className="absolute -bottom-5 left-5 rounded-2xl bg-primary px-5 py-4 text-primary-foreground shadow-elevated"><p className="text-2xl font-extrabold">$50 <span className="text-sm font-semibold">+ $19.99/mo</span></p><p className="text-sm opacity-90">{L(locale,'Scheduler included free','Programador incluido gratis')}</p></div>
          </div>
        }
      />

      <Section labelledBy="pain-title">
        <SectionHeader id="pain-title" eyebrow={dict.sections.problemsEyebrow} title={format(d.problemsTitle, vars)} className="mb-10" />
        <ItemList items={painPoints} locale={locale} marker="dot" />
      </Section>

      <Section tone="muted" labelledBy="capabilities-title">
        <div className="grid gap-10 lg:grid-cols-2 lg:items-center">
          <SectionHeader id="capabilities-title" eyebrow={d.capabilitiesEyebrow} title={format(d.capabilitiesTitle, vars)} />
          <div className="rounded-2xl border bg-card p-6 shadow-card md:p-8">
            <CheckList items={t(industry.capabilities, locale)} />
          </div>
        </div>
      </Section>

      <Section labelledBy="services-title">
        <SectionHeader id="services-title" eyebrow={d.servicesEyebrow} title={format(d.servicesTitle, vars)} className="mb-10" />
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {services.map((s) => (
            <li key={s.slug} className="flex">
              <ServiceCard service={s} locale={locale} />
            </li>
          ))}
        </ul>
      </Section>

      <Section tone="muted" labelledBy="crm-title">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-6">
            <SectionHeader id="crm-title" eyebrow={L(locale,'Never lose a lead','Nunca pierdas un contacto')} title={L(locale,'Every quote request, straight to your phone','Cada cotización, directo a tu teléfono')} description={L(locale,'Calls, forms and messages land in one simple lead inbox, so follow-ups never slip.','Llamadas, formularios y mensajes llegan a una bandeja simple, para que ningún seguimiento se escape.')} />
            <CheckList items={[L(locale,'Capture every form and call request','Captura cada formulario y llamada'),L(locale,'See who is new, contacted or booked','Ve quién es nuevo, contactado o agendado'),L(locale,'Send text & email follow-ups','Envía seguimientos por texto y correo'),L(locale,'Customer history at a glance','Historial del cliente de un vistazo')]} />
            <ButtonLink locale={locale} href={ctas.seeCrm.href} icon="play" className="self-start">
              {t(ctas.seeCrm.label, locale)}
            </ButtonLink>
          </div>
          <CrmContactsMockup locale={locale} />
        </div>
      </Section>

      <Section labelledBy="workflow-title">
        <SectionHeader id="workflow-title" eyebrow={d.workflowEyebrow} title={d.workflowTitle} className="mb-10" />
        <ProcessSteps items={workflow} locale={locale} />
      </Section>

      <Section tone="muted" labelledBy="showcase-title">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="relative">
            <div className="relative aspect-[16/10] overflow-hidden rounded-3xl shadow-elevated"><Image src={imgFor(industry.slug)} alt={name} fill sizes="(max-width:1024px) 100vw,50vw" className="object-cover"/><span className="absolute bottom-4 left-4 rounded-full bg-background/95 px-4 py-2 text-sm font-bold shadow">{name} — {t(industry.tagline, locale)}</span></div>
            <CrmSummaryMockup locale={locale} className="absolute -bottom-10 -right-2 hidden w-64 xl:block" />
          </div>
          <SectionHeader id="showcase-title" eyebrow={d.showcaseEyebrow} title={format(d.showcaseTitle, vars)} description={d.showcaseDescription} />
        </div>
      </Section>

      <Section labelledBy="hosting-title">
        <div className="grid gap-12 lg:grid-cols-2 lg:items-center">
          <div className="flex flex-col gap-6">
            <SectionHeader id="hosting-title" eyebrow={d.hostingEyebrow} title={d.hostingTitle} description={d.hostingDescription} />
            <ButtonLink locale={locale} href="/hosting" variant="outline" arrow className="self-start">
              {dict.nav.hosting}
            </ButtonLink>
          </div>
          <InfrastructureMockup locale={locale} />
        </div>
      </Section>

      <Section tone="muted" labelledBy="scheduler-title">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div><Eyebrow>{L(locale,'Free with every plan','Gratis en todo plan')}</Eyebrow>
          <h2 id="scheduler-title" className="mt-3 text-4xl font-extrabold">{L(locale,'A social scheduler most businesses pay for — included free.','Un programador social que otros pagan — incluido gratis.')}</h2>
          <p className="mt-4 text-lg leading-relaxed text-muted-foreground">{L(locale,'Plan once, post everywhere: connect TikTok, Instagram, Facebook and YouTube, approve every post, and keep your week full from one calendar. Nothing posts without your yes.','Planifica una vez y publica en todas partes: TikTok, Instagram, Facebook y YouTube desde un calendario. Nada se publica sin tu aprobación.')}</p>
          <ButtonLink locale={locale} href="/solutions/social-scheduler" arrow className="mt-6">{L(locale,'See the free scheduler','Ver el programador gratis')}</ButtonLink></div>
          <div className="rounded-3xl border bg-card p-6 shadow-elevated"><p className="font-extrabold">{L(locale,'Your week','Tu semana')}</p><div className="mt-4 grid grid-cols-5 gap-2">{['TikTok','Instagram','Facebook','YouTube','TikTok'].map((p,i)=><div key={i} className="rounded-xl bg-secondary p-3 text-xs"><p className="font-bold text-primary">{p}</p><p className="mt-1">{L(locale,'New post','Nueva publicación')}</p><p className="font-semibold text-emerald-600">✓ {L(locale,'Approved','Aprobado')}</p></div>)}</div><p className="mt-4 text-sm text-muted-foreground">{L(locale,'Nothing posts without your yes. You always have the final say.','Nada se publica sin tu sí. Tú siempre tienes la última palabra.')}</p></div>
        </div>
      </Section>

      <Section labelledBy="pricing-title">
        <SectionHeader id="pricing-title" align="center" eyebrow={L(locale,'Pricing','Precios')} title={L(locale,'How much does this website cost?','¿Cuánto cuesta este sitio web?')} className="mb-10" />
        <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
          <div className="rounded-3xl border bg-card p-8 shadow-sm"><Eyebrow>{L(locale,'One-time','Pago único')}</Eyebrow><h3 className="mt-2 text-3xl font-extrabold">{L(locale,'The $50 setup includes:','La instalación de $50 incluye:')}</h3><ul className="mt-5 flex flex-col gap-3">{[L(locale,'Complete website — no page-count limits','Sitio completo, sin límite de páginas'),L(locale,'Secure hosting & domain help handled','Hosting seguro y dominio resueltos'),L(locale,'Google Business Profile setup','Perfil de Google configurado')].map(x=><li key={x}>✓ {x}</li>)}</ul></div>
          <div className="rounded-3xl border-2 border-primary bg-card p-8 shadow-elevated"><Eyebrow>{L(locale,'Monthly','Mensual')}</Eyebrow><h3 className="mt-2 text-3xl font-extrabold">{L(locale,'The $19.99/mo includes:','Los $19.99/mes incluyen:')}</h3><ul className="mt-5 flex flex-col gap-3">{[L(locale,'FREE social scheduler — TikTok, Instagram, Facebook & YouTube','Programador social GRATIS'),L(locale,'Lead inbox + click-to-call + quote forms','Bandeja de contactos y cotizaciones'),L(locale,'Monthly edits done for you (2 / 4 / 8 by plan)','Ediciones mensuales por nosotros')].map(x=><li key={x}>✓ {x}</li>)}</ul></div>
        </div>
        <div className="mx-auto mt-8 grid max-w-4xl gap-5 md:grid-cols-3">{[[L(locale,'Real humans help','Ayuda de personas reales'),L(locale,'Phone, email and chat in English & Spanish.','Teléfono, correo y chat en inglés y español.')],[L(locale,'30-day money-back guarantee','Garantía de 30 días'),L(locale,'Not happy in the first 30 days? Get your money back. No questions, no lock-in.','Si no estás contento en 30 días, te devolvemos tu dinero.')],[L(locale,'Hosting & security — handled','Hosting y seguridad resueltos'),L(locale,'Fast, secure hosting, backups and updates managed for you.','Hosting rápido y seguro, respaldos y actualizaciones por nosotros.')]].map(([h,b])=><div key={h} className="rounded-3xl border bg-card p-6 shadow-sm"><h3 className="text-lg font-extrabold">{h}</h3><p className="mt-2 text-muted-foreground">{b}</p></div>)}</div>
        <div className="mt-8 text-center"><ButtonLink locale={locale} href="/checkout?plan=get-online" arrow>{L(locale,'Get Started','Comenzar')}</ButtonLink></div>
      </Section>

      {studies.length > 0 && (
        <Section tone="muted" labelledBy="studies-title">
          <SectionHeader id="studies-title" eyebrow={dict.sections.caseStudiesEyebrow} title={dict.sections.caseStudiesTitle} className="mb-10" />
          <ul className="grid gap-6 md:grid-cols-3">
            {studies.map((study) => (
              <li key={study.slug} className="flex">
                <CaseStudyCard study={study} locale={locale} />
              </li>
            ))}
          </ul>
        </Section>
      )}

      <FaqSection eyebrow={dict.sections.faqEyebrow} title={dict.sections.faqTitle} items={faq} />

      {related.length > 0 && (
        <Section tone="muted" labelledBy="related-title">
          <SectionHeader id="related-title" eyebrow={dict.sections.relatedEyebrow} title={dict.sections.relatedIndustries} className="mb-10" />
          <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {related.map((i) => (
              <li key={i.slug}>
                <LocaleLink locale={locale} href={routes.industry(i.slug)} className="group block overflow-hidden rounded-3xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-elevated">
                  <span className="relative block aspect-[16/10]"><Image src={imgFor(i.slug)} alt={t(i.name, locale)} fill sizes="(max-width:640px) 100vw,(max-width:1024px) 50vw,33vw" className="object-cover" /></span>
                  <span className="flex items-center justify-between gap-3 p-5"><span><span className="block text-lg font-extrabold">{t(i.name, locale)}</span><span className="text-sm text-muted-foreground">{t(i.tagline, locale)}</span></span><span className="shrink-0 font-semibold text-primary">{L(locale,'See example','Ver ejemplo')} →</span></span>
                </LocaleLink>
              </li>
            ))}
          </ul>
        </Section>
      )}

      <CtaBand locale={locale} title={format(d.ctaTitle, vars)} />
    </>
  )
}
