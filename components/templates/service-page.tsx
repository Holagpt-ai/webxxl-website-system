import type { Metadata } from 'next'
import Image from 'next/image'
import { ctas } from '@/config/ctas'
import { builtSites } from '@/content/home/copy'
import { getIndustriesBySlugs } from '@/content/industries'
import { getServicesBySlugs, type Service } from '@/content/services'
import type { Locale } from '@/lib/i18n/config'
import { getDictionary } from '@/lib/i18n/dictionaries'
import { t } from '@/lib/i18n/localize'
import { routes } from '@/lib/routes'
import { buildMetadata } from '@/lib/seo'
import { siteConfig } from '@/config/site'
import { ButtonLink, Container, Eyebrow, Icon, LocaleLink, Section, SectionHeader } from '@/components/site/primitives'
import { JsonLd } from '@/components/blocks/breadcrumbs'
import { ServiceVisualMockup } from '@/components/blocks/mockups'
import { IndustryCard, ServiceCard } from '@/components/blocks/cards'
import { FaqSection } from '@/components/blocks/faq-section'
import { CtaBand } from '@/components/blocks/cta-band'

export function serviceMetadata(service: Service, locale: Locale): Metadata {
  return buildMetadata({ locale, path: routes.service(service.slug), title: t(service.seo?.title ?? service.name, locale), description: t(service.seo?.description ?? service.heroDescription, locale) })
}
const L=(locale:Locale,en:string,es:string)=>locale==='es'?es:en
export function ServicePage({service,locale,parent}:{service:Service;locale:Locale;parent?:{label:string;href:string}}){
 const dict=getDictionary(locale), name=t(service.name,locale)
 const industries=getIndustriesBySlugs(service.industries).slice(0,8)
 const related=getServicesBySlugs(service.relatedServices).slice(0,3)
 const isSocial=service.slug==='social-scheduler'||service.slug==='campaigns'
 const steps=[
  {n:'01',time:L(locale,'10-minute questionnaire','Cuestionario de 10 minutos'),title:L(locale,'Tell us about your business','Cuéntanos de tu negocio'),body:L(locale,'Services, photos, colors and goals — one simple form, no tech homework.','Servicios, fotos, colores y metas: un formulario simple, sin tareas técnicas.')},
  {n:'02',time:L(locale,'We build it for you','Lo construimos por ti'),title:L(locale,'We design, write and connect it','Diseñamos, escribimos y conectamos'),body:L(locale,'Website, Google profile, lead inbox and free scheduler set up in one place.','Sitio, perfil de Google, bandeja de contactos y programador gratis en un solo lugar.')},
  {n:'03',time:L(locale,'Live in 5 days','En línea en 5 días'),title:L(locale,'Launch — then we keep helping','Lanzamiento y ayuda continua'),body:L(locale,'We launch with you, show you the simple dashboard, and handle edits monthly.','Lanzamos contigo, te mostramos el panel simple y hacemos tus ediciones cada mes.')}]
 const compare=[
  [L(locale,'Done-for-you design & content','Diseño y contenido por nosotros'),true,false,true],
  [L(locale,'Live in 5 days','En línea en 5 días'),true,false,false],
  [L(locale,'Free social media scheduler included','Programador social gratis incluido'),true,false,false],
  [L(locale,'Lead inbox — quote requests to your phone','Contactos directo a tu teléfono'),true,false,false],
  [L(locale,'Edits done for you every month','Ediciones mensuales por nosotros'),true,false,true],
  [L(locale,'Support in English & Spanish','Soporte en inglés y español'),true,false,false],
  [L(locale,'Total cost','Costo total'),'$50 + $19.99/mo',L(locale,'$500+/yr + your time','$500+/año + tu tiempo'),'$1,500–$3,000 + upkeep']]
 const included=[
  L(locale,'Complete website — no page-count limits','Sitio completo, sin límite de páginas'),
  L(locale,'Hosting, SSL & domain help handled','Hosting, SSL y dominio resueltos'),
  L(locale,'Google Business Profile setup','Perfil de Google configurado'),
  L(locale,'FREE social scheduler — TikTok, Instagram, Facebook & YouTube','Programador social GRATIS: TikTok, Instagram, Facebook y YouTube'),
  L(locale,'Lead inbox + click-to-call + quote forms','Bandeja de contactos, clic para llamar y cotizaciones'),
  L(locale,'Monthly edits done for you (2 / 4 / 8 by plan)','Ediciones mensuales por nosotros (2 / 4 / 8 según plan)')]
 return <>
  <JsonLd data={{'@context':'https://schema.org','@type':'Service',name,description:t(service.heroDescription,locale),provider:{'@type':'Organization',name:siteConfig.name,url:siteConfig.url},areaServed:'US'}}/>
  <section className="bg-background pt-14 pb-16 md:pt-20 md:pb-24"><Container>
   <p className="mb-8 text-sm text-muted-foreground"><LocaleLink locale={locale} href="/" className="hover:text-primary">Home</LocaleLink>{parent&&<> › <LocaleLink locale={locale} href={parent.href} className="hover:text-primary">{parent.label}</LocaleLink></>} › <span className="font-semibold text-foreground">{name}</span></p>
   <div className="grid items-center gap-12 lg:grid-cols-2">
    <div className="flex flex-col items-start gap-6">
     <Eyebrow>{t(service.eyebrow,locale)}</Eyebrow>
     <h1 className="text-5xl font-extrabold leading-[1.02] tracking-tight md:text-6xl">{isSocial?L(locale,'Your social posts, planned once. Scheduler free.','Tus publicaciones, planificadas una vez. Programador gratis.'):L(locale,'Get a website built for you in 5 days for $50.','Tu sitio web hecho por nosotros en 5 días por $50.')}</h1>
     <p className="max-w-xl text-lg leading-relaxed text-muted-foreground">{t(service.heroDescription,locale)} {L(locale,'Then just $19.99/mo — complete site, hosting, edits and our social scheduler included free.','Después solo $19.99/mes: sitio completo, hosting, ediciones y programador social gratis.')}</p>
     <div className="flex flex-wrap gap-3"><ButtonLink locale={locale} href="/checkout?plan=get-online" arrow className="h-12 px-7 text-base">{L(locale,'Get My Website — $50','Quiero mi sitio — $50')}</ButtonLink><ButtonLink locale={locale} href="/#examples" variant="outline" className="h-12 px-7 text-base">{L(locale,'See examples','Ver ejemplos')}</ButtonLink></div>
     <ul className="flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">{[L(locale,'Live in 5 days','En línea en 5 días'),L(locale,'Free scheduler every plan','Programador gratis en todo plan'),L(locale,'English & Spanish','Inglés y español'),L(locale,'No long-term contract','Sin contrato largo')].map(x=><li key={x} className="flex items-center gap-2"><span className="flex size-5 items-center justify-center rounded-full bg-primary text-primary-foreground">✓</span>{x}</li>)}</ul>
    </div>
    <div className="relative"><ServiceVisualMockup visual={service.visual} locale={locale}/><div className="absolute -bottom-5 left-5 rounded-2xl bg-primary px-5 py-4 text-primary-foreground shadow-elevated"><p className="text-2xl font-extrabold">$50 <span className="text-sm font-semibold">+ $19.99/mo</span></p><p className="text-sm opacity-90">{L(locale,'Scheduler included free — tools like this usually cost extra every month.','Programador gratis: herramientas así suelen costar extra cada mes.')}</p></div></div>
   </div></Container></section>

  <Section tone="muted"><SectionHeader align="center" eyebrow={L(locale,'Real websites we built','Sitios reales que construimos')} title={L(locale,'Your dream website awaits','El sitio de tus sueños te espera')} description={L(locale,'Real client sites below — plus 30 example designs by industry. Pick a style, we build yours in 5 days.','Sitios reales de clientes y 30 diseños de ejemplo por industria. Elige un estilo y construimos el tuyo en 5 días.')} className="mb-10"/>
   <ul className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{builtSites.slice(0,8).map(s=><li key={s.name}><a href={s.url} target="_blank" rel="noreferrer" className="group block overflow-hidden rounded-2xl border bg-card shadow-sm transition hover:-translate-y-1 hover:shadow-elevated"><span className="relative block aspect-[4/3]"><Image src={s.image} alt={t(s.alt,locale)} fill className="object-cover object-top"/></span><span className="flex items-center justify-between p-4"><span><span className="block font-bold">{s.name}</span><span className="text-sm text-muted-foreground">{t(s.category,locale)}</span></span><span className="font-semibold text-primary">{L(locale,'Preview','Ver')} →</span></span></a></li>)}</ul></Section>

  <Section><SectionHeader align="center" eyebrow={L(locale,'How it works','Cómo funciona')} title={L(locale,'3 steps to launch your website','3 pasos para lanzar tu sitio')} className="mb-10"/>
   <ol className="grid gap-5 md:grid-cols-3">{steps.map(s=><li key={s.n} className="rounded-3xl border bg-card p-7 shadow-sm"><p className="text-5xl font-extrabold text-primary">{s.n}</p><p className="mt-4 text-xs font-bold uppercase tracking-widest text-muted-foreground">{s.time}</p><h3 className="mt-2 text-xl font-bold">{s.title}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{s.body}</p></li>)}</ol></Section>

  <Section tone="muted"><SectionHeader align="center" eyebrow={L(locale,'What makes Webstar different','Qué hace diferente a Webstar')} title={L(locale,'Say goodbye to DIY builders and agencies','Dile adiós a los constructores DIY y las agencias')} description={L(locale,'The best of both, without the cost, the time, or the headache.','Lo mejor de ambos, sin el costo, el tiempo ni el dolor de cabeza.')} className="mb-10"/>
   <div className="mx-auto max-w-4xl overflow-hidden rounded-3xl border bg-card shadow-sm"><table className="w-full text-left text-sm md:text-base"><thead><tr className="border-b"><th className="p-4">{L(locale,'What you get','Qué recibes')}</th><th className="bg-primary p-4 text-center text-primary-foreground">Webstar</th><th className="p-4 text-center">DIY</th><th className="p-4 text-center">{L(locale,'Agencies','Agencias')}</th></tr></thead><tbody>{compare.map(r=><tr key={String(r[0])} className="border-b last:border-0"><td className="p-4 font-medium">{r[0]}</td>{r.slice(1).map((c,i)=><td key={i} className={`p-4 text-center ${i===0?'bg-secondary/60 font-bold':''}`}>{c===true?<span className="font-extrabold text-primary">✓</span>:c===false?<span className="text-destructive">✕</span>:c}</td>)}</tr>)}</tbody></table></div>
   <div className="mt-8 text-center"><ButtonLink locale={locale} href="/checkout?plan=get-online" arrow>{L(locale,'Get Started','Comenzar')}</ButtonLink></div></Section>

  <Section><SectionHeader align="center" eyebrow={L(locale,'Included','Incluido')} title={L(locale,`What features are included in your Webstar ${name.toLowerCase()}?`,`¿Qué incluye tu ${name.toLowerCase()} con Webstar?`)} className="mb-12"/>
   <div className="flex flex-col gap-14">{service.features.map((f,i)=><div key={f.title.en} className={`grid items-center gap-8 md:grid-cols-2 ${i%2?'md:[&>*:first-child]:order-2':''}`}><div className="flex aspect-[4/3] items-center justify-center rounded-3xl bg-secondary"><span className="flex size-28 items-center justify-center rounded-[2rem] bg-primary text-primary-foreground shadow-elevated"><Icon name={f.icon} className="size-14"/></span></div><div><h3 className="text-3xl font-extrabold">{t(f.title,locale)}</h3><p className="mt-3 text-lg leading-relaxed text-muted-foreground">{t(f.description,locale)}</p><ul className="mt-5 flex flex-col gap-2">{service.benefits.map(b=><li key={b.title.en} className="flex gap-2"><span className="font-extrabold text-primary">✓</span><span><strong>{t(b.title,locale)}.</strong> {t(b.description,locale)}</span></li>)}</ul></div></div>)}</div></Section>

  <Section tone="inverse"><div className="grid items-center gap-10 lg:grid-cols-2"><div><Eyebrow>{L(locale,'Free with every plan','Gratis en todo plan')}</Eyebrow><h2 className="mt-3 text-4xl font-extrabold">{L(locale,'A social scheduler most businesses pay for — included free.','Un programador social que otros pagan — incluido gratis.')}</h2><p className="mt-4 text-lg opacity-90">{L(locale,'Plan once, post everywhere: connect TikTok, Instagram, Facebook and YouTube, approve every post, and keep your week full from one calendar. No extra app, no extra monthly bill. Want us to create and post for you? Social Labs is the optional done-for-you service.','Planifica una vez y publica en todas partes: conecta TikTok, Instagram, Facebook y YouTube, aprueba cada publicación y llena tu semana desde un calendario. Sin app extra ni factura extra. ¿Quieres que lo hagamos por ti? Social Labs es el servicio opcional.')}</p><div className="mt-6 flex gap-3"><ButtonLink locale={locale} href="/solutions/social-scheduler" variant="inverse" arrow>{L(locale,'See the free scheduler','Ver el programador gratis')}</ButtonLink></div></div>
   <div className="rounded-3xl bg-background p-6 text-foreground shadow-elevated"><p className="font-extrabold">{L(locale,'Your week','Tu semana')}</p><div className="mt-4 grid grid-cols-5 gap-2">{['TikTok','Instagram','Facebook','YouTube','TikTok'].map((p,i)=><div key={i} className="rounded-xl bg-secondary p-3 text-xs"><p className="font-bold text-primary">{p}</p><p className="mt-1">{L(locale,'New post','Nueva publicación')}</p><p className="mt-2 font-semibold text-primary">✓ {L(locale,'Approved','Aprobado')}</p></div>)}</div><p className="mt-4 text-sm text-muted-foreground">{L(locale,'Nothing posts without your yes. You always have the final say.','Nada se publica sin tu sí. Tú siempre tienes la última palabra.')}</p></div></div></Section>

  <Section><SectionHeader align="center" eyebrow={L(locale,'Pricing','Precios')} title={L(locale,'How much does this website cost?','¿Cuánto cuesta este sitio web?')} className="mb-10"/>
   <div className="mx-auto grid max-w-4xl gap-5 md:grid-cols-2">
    <div className="rounded-3xl border bg-card p-8 shadow-sm"><Eyebrow>{L(locale,'One-time','Pago único')}</Eyebrow><h3 className="mt-2 text-3xl font-extrabold">{L(locale,'The $50 setup includes:','La instalación de $50 incluye:')}</h3><ul className="mt-5 flex flex-col gap-3">{included.slice(0,3).map(x=><li key={x}>✓ {x}</li>)}</ul></div>
    <div className="rounded-3xl border-2 border-primary bg-card p-8 shadow-elevated"><Eyebrow>{L(locale,'Monthly','Mensual')}</Eyebrow><h3 className="mt-2 text-3xl font-extrabold">{L(locale,'The $19.99/mo includes:','Los $19.99/mes incluyen:')}</h3><ul className="mt-5 flex flex-col gap-3">{included.slice(3).map(x=><li key={x}>✓ {x}</li>)}</ul></div>
   </div><p className="mt-6 text-center text-muted-foreground">{L(locale,'Get Customers $44.99/mo and Grow $89.99/mo add managed Google profile, reviews, booking, store and more edits. Annual = 2 months free, setup free.','Get Customers $44.99/mes y Grow $89.99/mes agregan perfil de Google gestionado, reseñas, reservas, tienda y más ediciones. Anual = 2 meses gratis, instalación gratis.')}</p>
   <div className="mt-8 text-center"><ButtonLink locale={locale} href="/checkout?plan=get-online" arrow>{L(locale,'Get Started','Comenzar')}</ButtonLink></div></Section>

  <Section tone="muted"><SectionHeader align="center" eyebrow={L(locale,'Peace of mind','Tranquilidad')} title={L(locale,'Peace of mind going online.','Tranquilidad al estar en línea.')} className="mb-10"/>
   <div className="grid gap-5 md:grid-cols-3">{[[L(locale,'Real humans help','Ayuda de personas reales'),L(locale,'Phone, email and chat support in English & Spanish — talk to us, not a ticket queue.','Soporte por teléfono, correo y chat en inglés y español.')],[L(locale,'30-day money-back guarantee','Garantía de 30 días'),L(locale,'Not happy in the first 30 days? Get your money back. No questions, no lock-in.','¿No estás contento en 30 días? Te devolvemos tu dinero.')],[L(locale,'Hosting, SSL, security — handled','Hosting, SSL y seguridad resueltos'),L(locale,'Fast secure hosting, backups and updates managed for you.','Hosting rápido y seguro, respaldos y actualizaciones por nosotros.')]].map(([h,b])=><div key={h} className="rounded-3xl border bg-card p-7"><h3 className="text-xl font-extrabold">{h}</h3><p className="mt-2 leading-relaxed text-muted-foreground">{b}</p></div>)}</div></Section>

  {industries.length>0&&<Section><SectionHeader eyebrow={dict.sections.industryExamplesEyebrow} title={dict.sections.industryExamplesTitle} className="mb-10" action={<ButtonLink locale={locale} href="/#examples" variant="ghost" arrow>{L(locale,'See all examples','Ver todos los ejemplos')}</ButtonLink>}/><ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">{industries.map(ind=><li key={ind.slug} className="flex"><IndustryCard industry={ind} locale={locale}/></li>)}</ul></Section>}
  <FaqSection eyebrow={dict.sections.faqEyebrow} title={dict.sections.faqTitle} items={[...service.faq.map(f=>({question:t(f.question,locale),answer:t(f.answer,locale)})),{question:L(locale,'Is the social scheduler really free?','¿El programador social es realmente gratis?'),answer:L(locale,'Yes — included with every Webstar plan. Connect your accounts in your client portal, plan your week, approve posts. Social Labs (we create and post for you) is optional.','Sí, incluido en todo plan Webstar. Conecta tus cuentas en tu portal, planifica tu semana y aprueba publicaciones. Social Labs es opcional.')},{question:L(locale,'What does it cost, and can I change plans later?','¿Cuánto cuesta y puedo cambiar de plan?'),answer:L(locale,'$50 setup + $19.99/mo to start. Upgrade, downgrade or cancel anytime — no long-term contract.','Instalación $50 + $19.99/mes para empezar. Sube, baja o cancela cuando quieras, sin contrato largo.')} ]}/>
  {related.length>0&&<Section tone="muted"><SectionHeader eyebrow={dict.sections.relatedEyebrow} title={dict.sections.relatedServices} className="mb-10"/><ul className="grid gap-4 md:grid-cols-3">{related.map(s=><li key={s.slug} className="flex"><ServiceCard service={s} locale={locale}/></li>)}</ul></Section>}
  <CtaBand locale={locale}/>
 </>}
