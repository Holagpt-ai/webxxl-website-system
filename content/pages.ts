import { l, type FaqItem, type FeatureItem } from './types'

/** Page-level copy for fixed pages. Collection pages (services, industries, etc.) live in their own registries. */

export const homePage = {
  seoTitle: l('Websites + lead inbox for local businesses', 'Sitios web + bandeja de clientes para negocios locales'),
  pill: l('Websites + lead inbox for local businesses', 'Sitios web + bandeja de clientes para negocios locales'),
  titleLead: l('Websites that grow your business —', 'Sitios web que hacen crecer tu negocio,'),
  titleAccent: l('with quote requests sent to your phone.', 'con cotizaciones directo a tu teléfono.'),
  description: l(
    'Webstar provides everything local businesses need to get found, capture leads, and grow — websites, a lead inbox, a free social media scheduler, hosting and ongoing support.',
    'Webstar ofrece todo lo que un negocio local necesita para ser encontrado, captar clientes potenciales y crecer: sitios web, bandeja de clientes, programador de redes sociales gratis, hosting y soporte continuo.',
  ),
  trust: l(
    ['No long-term contracts', 'Built for 20+ industries', 'Real people. Real support.'],
    ['Sin contratos a largo plazo', 'Para más de 20 industrias', 'Personas reales. Soporte real.'],
  ),
  annotation: l('Your website + quote requests to your phone (one simple system)', 'Tu sitio web + cotizaciones a tu teléfono (un solo sistema simple)'),
  industriesEyebrow: l('Industries', 'Industrias'),
  industriesTitle: l('Built for the businesses that keep things moving.', 'Hecho para los negocios que mantienen todo en marcha.'),
  industriesCount: l('20+ Industries', 'Más de 20 industrias'),
  crmEyebrow: l('Never lose a lead', 'No pierdas ningún cliente'),
  crmTitle: l('Every quote request, straight to your phone.', 'Cada cotización, directo a tu teléfono.'),
  crmDescription: l(
    'Manage your leads, customers, campaigns and communications in one easy-to-use platform — built right into every Webstar website.',
    'Gestiona tus clientes potenciales, clientes, campañas y comunicaciones en una plataforma fácil de usar, integrada en cada sitio web de Webstar.',
  ),
  crmBullets: l(
    ['Track leads and customers', 'See new, quoted and booked jobs at a glance', 'Send SMS & email campaigns', 'View customer activity and history', 'Free social media scheduler included with every plan'],
    ['Seguimiento de prospectos y clientes', 'Ve trabajos nuevos, cotizados y agendados de un vistazo', 'Campañas por SMS y correo', 'Actividad e historial de cada cliente', 'Programador de redes sociales gratis en todos los planes'],
  ),
  hostingEyebrow: l('Hosting & Domains', 'Hosting y dominios'),
  hostingTitle: l('Reliable, secure, and fully managed.', 'Confiable, seguro y totalmente gestionado.'),
  hostingDescription: l(
    'Webstar takes care of the technical stuff so you can focus on your business. Hosting, security and ongoing maintenance — all included. Domains and business email available as affordable add-ons.',
    'Webstar se encarga de la parte técnica para que tú te enfoques en tu negocio. Hosting, seguridad y mantenimiento continuo, todo incluido. Dominios y correo empresarial disponibles como complementos accesibles.',
  ),
  hostingItems: [
    { icon: 'server', title: l('Fast & Secure Hosting', 'Hosting rápido y seguro'), description: l('Fast, secure hosting with the browser padlock included', 'Hosting rápido y seguro con el candado del navegador incluido') },
    { icon: 'globe', title: l('Domain Management', 'Gestión de dominios'), description: l('Registration, DNS & renewals — $20/yr add-on', 'Registro, DNS y renovaciones — complemento de $20/año') },
    { icon: 'mail', title: l('Business Email', 'Correo empresarial'), description: l('Professional email @yourdomain — $5/mo add-on', 'Correo profesional @tudominio — complemento de $5/mes') },
    { icon: 'wrench', title: l('Ongoing Maintenance', 'Mantenimiento continuo'), description: l('Updates, backups & security', 'Actualizaciones, respaldos y seguridad') },
    { icon: 'headphones', title: l('Expert Support', 'Soporte experto'), description: l('Real people, here to help', 'Personas reales, listas para ayudar') },
  ] satisfies FeatureItem[],
  caseStudiesDescription: l(
    'See how Webstar helps local businesses grow with better websites, a lead inbox, a free social scheduler and ongoing support.',
    'Descubre cómo Webstar ayuda a negocios locales a crecer con mejores sitios web, bandeja de clientes, programador social gratis y soporte continuo.',
  ),
  caseStudiesTitle: l('See what yours could look like.', 'Mira cómo podría verse el tuyo.'),
  pricingEyebrow: l('Pricing', 'Precios'),
  pricingTitle: l('Simple, affordable pricing.', 'Precios simples y accesibles.'),
  pricingDescription: l(
    'Start with a complete website for $19.99/mo after the $50 setup. Add power when you need it — hosting, scheduler and real support in every plan, no long-term contracts.',
    'Empieza con un sitio completo por $19.99/mes después de los $50 de inicio. Agrega potencia cuando la necesites: hosting, programador y soporte real en todos los planes, sin contratos a largo plazo.',
  ),
  howEyebrow: l('How it works', 'Cómo funciona'),
  howTitle: l('From first call to a growing pipeline.', 'De la primera llamada a un flujo constante de clientes.'),
}

export const solutionsPage = {
  eyebrow: l('Solutions', 'Soluciones'),
  title: l('One partner for your website, customers and growth.', 'Un solo aliado para tu sitio web, tus clientes y tu crecimiento.'),
  description: l(
    'Every Webstar solution works together. Start with what you need today and add more as your business grows — no rebuilds, no juggling vendors.',
    'Todas las soluciones de Webstar funcionan juntas. Empieza con lo que necesitas hoy y agrega más a medida que creces, sin rehacer nada ni coordinar proveedores.',
  ),
}

export const industriesPage = {
  eyebrow: l('Industries', 'Industrias'),
  title: l('Websites built for your industry.', 'Sitios web creados para tu industria.'),
  description: l(
    'We build for the way your business actually works — the services you sell, the questions customers ask, and how leads turn into booked jobs.',
    'Construimos según cómo funciona realmente tu negocio: los servicios que vendes, las preguntas de tus clientes y cómo los prospectos se convierten en trabajos agendados.',
  ),
  notListedTitle: l('Don’t see your industry?', '¿No ves tu industria?'),
  notListedBody: l(
    'Our platform adapts to almost any local or service business. Tell us about yours and we will show you what it looks like.',
    'Nuestra plataforma se adapta a casi cualquier negocio local o de servicios. Cuéntanos sobre el tuyo y te mostraremos cómo se vería.',
  ),
}

export const caseStudiesPage = {
  eyebrow: l('Case Studies', 'Casos de éxito'),
  title: l('See what yours could look like.', 'Mira cómo podría verse el tuyo.'),
  description: l(
    'A look at how we plan, design and launch websites with quote requests sent to your phone. Example projects are clearly labeled until verified client results are published.',
    'Un vistazo a cómo planificamos, diseñamos y lanzamos sitios web con cotizaciones a tu teléfono y programador social gratis incluido. Los proyectos de ejemplo están claramente identificados: no son clientes anteriores.',
  ),
}

export const blogPage = {
  eyebrow: l('Blog', 'Blog'),
  title: l('Growth tips for local businesses.', 'Consejos de crecimiento para negocios locales.'),
  description: l(
    'Practical guides on websites, quote requests, follow-up and local marketing — written for owners, not developers.',
    'Guías prácticas sobre sitios web, cotizaciones, seguimiento y marketing local, escritas para dueños de negocio, no para programadores.',
  ),
  sampleNotice: l('Practical guides, written for owners.', 'Guías prácticas, escritas para dueños.'),
}

export const pricingPage = {
  eyebrow: l('Pricing', 'Precios'),
  title: l('A website built for you in 5 days for $50. Then from $19.99/mo.', 'Tu sitio web hecho por nosotros en 5 días por $50. Después, desde $19.99/mes.'),
  description: l(
    'Every plan includes a complete website (no page-count limits), hosting, the secure padlock, quote requests to your phone and a free social media scheduler most businesses pay extra for. No long-term contract. 30-day money-back guarantee.',
    'Todos los planes incluyen un sitio completo (sin límite de páginas), hosting, el candado de seguridad, cotizaciones a tu teléfono y un programador de redes sociales gratis por el que la mayoría paga extra. Sin contrato a largo plazo. Garantía de devolución de 30 días.',
  ),
  includedTitle: l('Included in every plan', 'Incluido en todos los planes'),
  included: [
    { icon: 'template', title: l('Custom website', 'Sitio web a medida'), description: l('Complete website on every plan — no page-count limits.', 'Sitio completo en todos los planes, sin límite de páginas.') },
    { icon: 'calendar', title: l('Social scheduler', 'Programador social'), description: l('Schedule posts to every network, included free.', 'Programa publicaciones en todas tus redes, incluido gratis.') },
    { icon: 'server', title: l('Managed hosting', 'Hosting gestionado'), description: l('Fast, secure hosting with the browser padlock included.', 'Hosting rápido y seguro con el candado del navegador incluido.') },
    { icon: 'globe', title: l('Google Business Profile', 'Perfil de Google'), description: l('Setup on every plan; managed for you on Get Customers and Grow.', 'Configuración en todos los planes; lo gestionamos por ti en Consigue Clientes y Crece.') },
    { icon: 'shield', title: l('Security & backups', 'Seguridad y respaldos'), description: l('Updates, monitoring and routine backups.', 'Actualizaciones, monitoreo y respaldos periódicos.') },
    { icon: 'headphones', title: l('Real support', 'Soporte real'), description: l('A team that knows your business.', 'Un equipo que conoce tu negocio.') },
  ] satisfies FeatureItem[],
  addonsEyebrow: l('Optional add-ons', 'Complementos opcionales'),
  addonsTitle: l('Add power when you need it', 'Agrega potencia cuando la necesites'),
  addonsDescription: l('Monthly add-ons that plug into any plan.', 'Complementos mensuales que se integran a cualquier plan.'),
  addons: [
    { icon: 'globe', title: l('Domain registration', 'Registro de dominio'), description: l('$20/yr — We register and manage your domain. Own one? We connect it free.', '$20/año — Registramos y gestionamos tu dominio. ¿Ya tienes uno? Lo conectamos gratis.') },
    { icon: 'mail', title: l('Business email', 'Correo empresarial'), description: l('$5/mo — Professional email @yourdomain.', '$5/mes — Correo profesional @tudominio.') },
    { icon: 'building', title: l('Extra location', 'Ubicación adicional'), description: l('$40/mo — Its own pages and listings.', '$40/mes — Sus propias páginas y listados.') },
    { icon: 'cart', title: l('Ecommerce Starter', 'Tienda Inicial'), description: l('$40/mo — Up to 50 products, secure checkout, order emails.', '$40/mes — Hasta 50 productos, pago seguro, correos de pedido.') },
    { icon: 'cart', title: l('Ecommerce Pro', 'Tienda Pro'), description: l('$80/mo — Up to 500 products, coupons, reviews, promo banners.', '$80/mes — Hasta 500 productos, cupones, reseñas, banners.') },
  ] satisfies FeatureItem[],
  labsEyebrow: l('Done for you', 'Hecho por nosotros'),
  labsTitle: l('Done for you, by our team', 'Hecho por nosotros, para ti'),
  labsDescription: l('We run your marketing while you run your business.', 'Gestionamos tu marketing mientras tú gestionas tu negocio.'),
  labs: [
    { icon: 'search', title: l('SEO service', 'Servicio SEO'), description: l('From $290/mo — Optimization that compounds monthly.', 'Desde $290/mes — Optimización que crece cada mes.') },
    { icon: 'megaphone', title: l('Social media management', 'Gestión de redes sociales'), description: l('From $190/mo — We create, schedule and manage it all.', 'Desde $190/mes — Creamos, programamos y gestionamos todo.') },
    { icon: 'sparkles', title: l('Content & video', 'Contenido y video'), description: l('Custom quote — Video, photography, AI content.', 'Cotización personalizada — Video, fotografía, contenido con IA.') },
    { icon: 'cart', title: l('Shopify store build & migration', 'Tienda Shopify y migración'), description: l('Custom quote — Custom theme, app integrations, full migration handled.', 'Cotización personalizada — Tema a medida, apps y migración completa.') },
  ] satisfies FeatureItem[],
  guaranteeEyebrow: l('Our promise', 'Nuestra promesa'),
  guaranteeTitle: l('The Webstar guarantee', 'La garantía Webstar'),
  guarantee: [
    { icon: 'smile', title: l('100% satisfaction', '100% satisfacción'), description: l('Love your new site or we keep working until you do.', 'Ama tu nuevo sitio o seguimos trabajando hasta que lo ames.') },
    { icon: 'shield', title: l('30-day money-back', 'Devolución de 30 días'), description: l('Full refund in the first 30 days. No questions, no hassle.', 'Reembolso completo en los primeros 30 días. Sin preguntas ni complicaciones.') },
    { icon: 'key', title: l('No long-term contract', 'Sin contrato a largo plazo'), description: l('Month to month, or annual with 2 months free and the $50 setup waived. Cancel anytime.', 'Mes a mes, o anual con 2 meses gratis y sin la tarifa inicial de $50. Cancela cuando quieras.') },
  ] satisfies FeatureItem[],
  faq: [
    { question: l('Are there long-term contracts?', '¿Hay contratos a largo plazo?'), answer: l('No. Plans are month-to-month. We earn your business every month.', 'No. Los planes son mes a mes. Nos ganamos tu confianza cada mes.') },
    { question: l('Is there a setup fee?', '¿Hay una tarifa inicial?'), answer: l('A one-time $50 setup applies to all plans — waived when you pay annually. Annual is 2 months free: Get Online $199.90/yr, Get Customers $449.90/yr, Grow $899.90/yr.', 'Aplica una tarifa única de $50 en todos los planes, exenta con pago anual. El anual incluye 2 meses gratis: Ponte en línea $199.90/año, Consigue Clientes $449.90/año, Crece $899.90/año.') },
    { question: l('Can I change plans later?', '¿Puedo cambiar de plan después?'), answer: l('Yes. Upgrade, downgrade or add apps as your business grows.', 'Sí. Mejora, reduce o agrega apps a medida que crece tu negocio.') },
    { question: l('Is my domain included?', '¿Mi dominio está incluido?'), answer: l('Bring your own domain and we connect it free, or we register and manage one for you at $20/year.', 'Trae tu propio dominio y lo conectamos gratis, o lo registramos y gestionamos por ti por $20/año.') },
    { question: l('What are Apps and Labs?', '¿Qué son Apps y Labs?'), answer: l('Apps are monthly add-ons — email, extra locations and more — that plug into any plan. Labs are done-for-you services like getting found on Google and social media management.', 'Apps son complementos mensuales — correo, ubicaciones extra y más — que se integran a cualquier plan. Labs son servicios hechos por nosotros, como aparecer en Google y la gestión de redes sociales.') },
    { question: l('Is the social media scheduler really free?', '¿El programador de redes sociales es realmente gratis?'), answer: l('Yes — included with every plan, including Get Online at $19.99/mo. Tools like this usually cost extra every month. You approve every post; nothing goes out without your yes.', 'Sí: incluido en todos los planes, también en Ponte en línea por $19.99/mes. Herramientas así suelen costar extra cada mes. Tú apruebas cada publicación; nada sale sin tu sí.') },
    { question: l('What if I do not like my website?', '¿Y si no me gusta mi sitio web?'), answer: l('You see a preview before anything goes live, and every plan carries our 30-day money-back guarantee.', 'Ves una vista previa antes de publicar, y todos los planes tienen nuestra garantía de devolución de 30 días.') },
    { question: l('Do I own my website?', '¿Soy dueño de mi sitio web?'), answer: l('Your content, photos and domain are yours. While you are on a plan we host, secure and update the site for you; if you cancel, talk to us about taking your content with you.', 'Tu contenido, tus fotos y tu dominio son tuyos. Mientras tengas un plan, alojamos, protegemos y actualizamos el sitio por ti; si cancelas, habla con nosotros para llevarte tu contenido.') },
  ] satisfies FaqItem[],
}

export const aboutPage = {
  eyebrow: l('About Webstar', 'Sobre Webstar'),
  title: l('Websites built for you — so you can run your business.', 'Sitios web hechos por nosotros, para que tú manejes tu negocio.'),
  description: l(
    'Webstar builds your website, gets you found on Google, sends quote requests to your phone and includes a free social media scheduler — so you spend less time on technology and more time serving customers.',
    'Webstar crea tu sitio, te ayuda a aparecer en Google, envía cotizaciones a tu teléfono e incluye un programador de redes sociales gratis, para que dediques menos tiempo a la tecnología y más a tus clientes.',
  ),
  imageAlt: l('The Webstar team collaborating on a client website in a bright studio', 'El equipo de Webstar colaborando en el sitio web de un cliente en un estudio luminoso'),
  missionTitle: l('Our mission', 'Nuestra misión'),
  mission: l(
    'Local businesses are the backbone of every community, yet most are stuck with outdated websites, scattered leads and vendors who disappear after launch. We exist to give them the same quality of tools the biggest brands use — without the complexity or the enterprise price tag.',
    'Los negocios locales son la base de cada comunidad, pero muchos tienen sitios web desactualizados, prospectos dispersos y proveedores que desaparecen tras el lanzamiento. Existimos para darles herramientas de la misma calidad que usan las grandes marcas, sin la complejidad ni el precio empresarial.',
  ),
  valuesTitle: l('What we believe', 'En qué creemos'),
  values: [
    { icon: 'target', title: l('Results over decoration', 'Resultados antes que decoración'), description: l('A beautiful site matters only if it brings in customers. Every decision starts there.', 'Un sitio bonito solo importa si trae clientes. Cada decisión parte de ahí.') },
    { icon: 'users', title: l('Real partnership', 'Colaboración real'), description: l('You get a team that knows your business, not a ticket queue.', 'Tienes un equipo que conoce tu negocio, no una fila de tickets.') },
    { icon: 'shield', title: l('Honest by default', 'Honestidad ante todo'), description: l('Clear pricing, no long-term lock-in, and no inflated promises.', 'Precios claros, sin permanencia forzada y sin promesas exageradas.') },
    { icon: 'rocket', title: l('Built to grow', 'Hecho para crecer'), description: l('Our platform is modular, so adding features never means starting over.', 'Nuestra plataforma es modular: agregar funciones nunca significa empezar de cero.') },
  ] satisfies FeatureItem[],
  platformTitle: l('One platform, not a patchwork', 'Una plataforma, no un rompecabezas'),
  platformBody: l(
    'Website, Google profile, quote requests, free scheduler, hosting and domain — one team, one monthly price, no patchwork of vendors. From the first visit to the booked job.',
    'Sitio web, perfil de Google, cotizaciones, programador gratis, hosting y dominio: un equipo, un precio mensual, sin rompecabezas de proveedores. De la primera visita al trabajo agendado.',
  ),
}

export const contactPage = {
  eyebrow: l('Contact', 'Contacto'),
  title: l('Let’s talk about your business.', 'Hablemos de tu negocio.'),
  description: l(
    'Questions about a project, pricing or support? Send us a message and a real person will respond within one business day.',
    '¿Preguntas sobre un proyecto, precios o soporte? Envíanos un mensaje y una persona real te responderá en un día hábil.',
  ),
  formTitle: l('Send us a message', 'Envíanos un mensaje'),
  directTitle: l('Other ways to reach us', 'Otras formas de contactarnos'),
  hoursLabel: l('Hours', 'Horario'),
  emailLabel: l('Email', 'Correo'),
  phoneLabel: l('Phone', 'Teléfono'),
  startTitle: l('Ready to start a project?', '¿Listo para iniciar un proyecto?'),
  startBody: l('Use our project planner to share details before your strategy call.', 'Usa nuestro planificador para compartir detalles antes de tu llamada estratégica.'),
}

export const getStartedPage = {
  eyebrow: l('Get Started', 'Comenzar'),
  quizTitle: l('Which sounds like you?', '¿Cuál es tu caso?'),
  quiz: [
    {
      title: l('I just launched and need to get online fast', 'Acabo de lanzar y necesito presencia en línea ya'),
      description: l('A complete website, launched for you in days — not months.', 'Un sitio web completo, lanzado por nosotros en días, no meses.'),
      project: 'new-website',
    },
    {
      title: l('My website looks dated and isn\u2019t bringing customers', 'Mi sitio se ve anticuado y no trae clientes'),
      description: l('We rebuild it into a modern site that turns visitors into calls.', 'Lo reconstruimos en un sitio moderno que convierte visitas en llamadas.'),
      project: 'redesign',
    },
    {
      title: l('I want to sell products online', 'Quiero vender productos en línea'),
      description: l('A full online store — products, checkout, payments, all done for you.', 'Una tienda en línea completa: productos, pago y cobros, todo hecho por nosotros.'),
      project: 'store',
    },
  ],
  sideTitle: l('What happens next', 'Qué sigue'),
  sideSteps: l(
    ['We review your details within one business day.', 'You get a strategy call invite at a time that works for you.', 'We share a clear plan, timeline and price — no obligation.'],
    ['Revisamos tus datos en un día hábil.', 'Recibes una invitación a una llamada estratégica en el horario que prefieras.', 'Te compartimos un plan, plazos y precio claros, sin compromiso.'],
  ),
}

export const supportPage = {
  eyebrow: l('Help Center', 'Centro de ayuda'),
  title: l('How can we help?', '¿Cómo podemos ayudarte?'),
  description: l(
    'Answers about your website, quote requests, free scheduler, domain and billing. Still stuck? Message us — a real person replies within one business day, in English or Spanish.',
    'Respuestas sobre tu sitio, cotizaciones, programador gratis, dominio y facturación. ¿Sigues con dudas? Escríbenos: una persona real responde en un día hábil, en inglés o español.',
  ),
  contactTitle: l('Still need help?', '¿Aún necesitas ayuda?'),
  contactBody: l('Call (239) 205-0449 or message us — we reply within one business day. Clients can also reach us from the client portal.', 'Llama al (239) 205-0449 o escríbenos: respondemos en un día hábil. Los clientes también pueden contactarnos desde el portal.'),
}
