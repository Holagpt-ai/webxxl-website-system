import type { IconName } from '@/lib/icons'
import type { Localized } from '@/lib/i18n/localize'
import { l, type ContentItem, type FaqItem, type FeatureItem } from './types'

export type ServiceVisual = 'website' | 'crm' | 'campaigns' | 'analytics' | 'infrastructure' | 'store'

export type Service = {
  slug: string
  icon: IconName
  enabled: boolean
  name: Localized
  shortDescription: Localized
  eyebrow: Localized
  heroTitle: Localized
  heroDescription: Localized
  visual: ServiceVisual
  benefits: ContentItem[]
  problems: ContentItem[]
  features: FeatureItem[]
  process?: ContentItem[]
  industries: string[]
  relatedServices: string[]
  faq: FaqItem[]
  seo?: { title?: Localized; description?: Localized }
}

/**
 * Add a service by appending an object here. A page is generated at
 * /solutions/{slug} (and /es/solutions/{slug}) automatically and it appears in navigation.
 */
export const services: Service[] = [
  {
    slug: 'website-design',
    icon: 'monitor',
    enabled: true,
    name: l('Website Design', 'Diseño web'),
    shortDescription: l('Modern, high-converting websites tailored to your industry.', 'Sitios modernos y de alta conversión adaptados a tu industria.'),
    eyebrow: l('Website design', 'Diseño web'),
    heroTitle: l('A website designed to win customers, not just look good.', 'Un sitio web diseñado para ganar clientes, no solo para verse bien.'),
    heroDescription: l(
      'We design and build fast, mobile-first websites structured around your services, service areas and the way your customers decide — with every quote request sent straight to your phone.',
      'Diseñamos y construimos sitios rápidos y pensados para móviles, organizados según tus servicios, zonas y la forma en que deciden tus clientes, con cada cotización directo a tu teléfono.',
    ),
    visual: 'website',
    benefits: [
      { title: l('Built to convert', 'Hecho para convertir'), description: l('Clear calls to action, quote forms and click-to-call on every page.', 'Llamadas a la acción claras, cotizaciones y clic para llamar en cada página.') },
      { title: l('Industry-ready structure', 'Estructura por industria'), description: l('Page layouts designed for how your industry sells.', 'Diseños de página pensados para cómo vende tu industria.') },
      { title: l('Connected by default', 'Conectado por defecto'), description: l('Every quote request lands in your lead inbox and on your phone.', 'Cada cotización llega a tu bandeja de contactos y a tu teléfono.') },
    ],
    problems: [
      { title: l('Outdated design', 'Diseño anticuado'), description: l('An old site makes a great business look unreliable.', 'Un sitio viejo hace que un gran negocio parezca poco confiable.') },
      { title: l('Hard to use on phones', 'Difícil de usar en móviles'), description: l('Most visitors arrive on mobile and leave when it is clumsy.', 'La mayoría llega desde el móvil y se va si es incómodo.') },
      { title: l('No clear next step', 'Sin siguiente paso claro'), description: l('Visitors cannot tell how to book, call or request a quote.', 'Los visitantes no saben cómo reservar, llamar o cotizar.') },
    ],
    features: [
      { icon: 'template', title: l('Custom design', 'Diseño a medida'), description: l('Branded layouts, not generic templates.', 'Diseños con tu marca, no plantillas genéricas.') },
      { icon: 'gauge', title: l('Fast & mobile-first', 'Rápido y móvil primero'), description: l('Optimized for speed and every screen size.', 'Optimizado para velocidad y cualquier pantalla.') },
      { icon: 'search', title: l('Search-ready pages', 'Páginas listas para búsqueda'), description: l('Clear pages for each service and town, in words customers actually search.', 'Páginas claras por servicio y ciudad, con las palabras que buscan tus clientes.') },
      { icon: 'languages', title: l('Multilingual options', 'Opciones multilingües'), description: l('English and Spanish versions from one system.', 'Versiones en inglés y español desde un solo sistema.') },
    ],
    industries: ['hvac', 'plumbing', 'roofing', 'dental', 'legal', 'restaurants'],
    relatedServices: ['landing-pages', 'lead-capture', 'hosting'],
    faq: [
      { question: l('How long does a website take?', '¿Cuánto tarda un sitio web?'), answer: l('Timelines depend on scope. We confirm a schedule during your strategy call before any work starts.', 'Depende del alcance. Confirmamos un cronograma en tu llamada estratégica antes de empezar.') },
      { question: l('Do I own my content?', '¿Soy dueño de mi contenido?'), answer: l('Yes. Your content, images and domain belong to your business.', 'Sí. Tu contenido, imágenes y dominio pertenecen a tu negocio.') },
    ],
  },
  {
    slug: 'website-redesign',
    icon: 'refresh',
    enabled: true,
    name: l('Website Redesign', 'Rediseño web'),
    shortDescription: l('Turn an outdated site into a modern lead engine.', 'Convierte un sitio anticuado en un generador de clientes.'),
    eyebrow: l('Website redesign', 'Rediseño web'),
    heroTitle: l('Keep what works. Rebuild what does not.', 'Conserva lo que funciona. Reconstruye lo que no.'),
    heroDescription: l(
      'We audit your current website, preserve valuable content and search presence, and rebuild it on a modern, connected platform.',
      'Auditamos tu sitio actual, conservamos el contenido y posicionamiento valiosos, y lo reconstruimos en una plataforma moderna y conectada.',
    ),
    visual: 'website',
    benefits: [
      { title: l('Careful migration', 'Migración cuidadosa'), description: l('We map existing pages and URLs so nothing important is lost.', 'Mapeamos páginas y URLs existentes para no perder nada importante.') },
      { title: l('Modern experience', 'Experiencia moderna'), description: l('A faster, clearer site that works on every device.', 'Un sitio más rápido y claro que funciona en todo dispositivo.') },
      { title: l('New capabilities', 'Nuevas capacidades'), description: l('Add a lead inbox, follow-ups and simple reports during the rebuild.', 'Agrega bandeja de contactos, seguimientos e informes simples.') },
    ],
    problems: [
      { title: l('Slow and fragile', 'Lento y frágil'), description: l('Old plugins and themes break and slow everything down.', 'Plugins y temas viejos fallan y lo hacen todo lento.') },
      { title: l('Hard to update', 'Difícil de actualizar'), description: l('Simple changes require a developer every time.', 'Cambios simples requieren un desarrollador cada vez.') },
      { title: l('Disconnected leads', 'Contactos desconectados'), description: l('Form submissions go to an inbox and get lost.', 'Los formularios van a un correo y se pierden.') },
    ],
    features: [
      { icon: 'search', title: l('Site audit', 'Auditoría del sitio'), description: l('Review of content, structure and performance.', 'Revisión de contenido, estructura y rendimiento.') },
      { icon: 'workflow', title: l('Redirect mapping', 'Mapeo de redirecciones'), description: l('Old URLs redirect to their new home.', 'Las URLs antiguas redirigen a su nueva ubicación.') },
      { icon: 'template', title: l('Refreshed design', 'Diseño renovado'), description: l('Modern design aligned with your brand.', 'Diseño moderno alineado con tu marca.') },
      { icon: 'users', title: l('Quote requests to your phone', 'Cotizaciones a tu teléfono'), description: l('Forms now send every request straight to your phone.', 'Los formularios envían cada solicitud directo a tu teléfono.') },
    ],
    industries: ['remodeling', 'real-estate', 'financial-services', 'med-spas'],
    relatedServices: ['website-design', 'analytics', 'maintenance'],
    faq: [
      { question: l('Will I lose my search rankings?', '¿Perderé mi posicionamiento?'), answer: l('We plan redirects and preserve key content to minimize disruption, though no one can guarantee rankings.', 'Planificamos redirecciones y conservamos contenido clave para minimizar el impacto, aunque nadie puede garantizar posiciones.') },
      { question: l('Can you move my site from another platform?', '¿Pueden mover mi sitio desde otra plataforma?'), answer: l('Yes. We migrate content from most common website platforms.', 'Sí. Migramos contenido desde la mayoría de plataformas comunes.') },
    ],
  },
  {
    slug: 'crm',
    icon: 'users',
    enabled: true,
    name: l('Never Lose a Lead', 'No Pierdas Clientes'),
    shortDescription: l('One simple list for quote requests, customers and follow-ups — on your phone.', 'Una lista simple de cotizaciones, clientes y seguimientos, en tu teléfono.'),
    eyebrow: l('Lead inbox', 'Bandeja de contactos'),
    heroTitle: l('Every customer, in one simple list.', 'Cada cliente, en una lista simple.'),
    heroDescription: l(
      'Quote requests, customers, jobs and messages in one simple list — connected to your Webstar website, on your phone.',
      'Cotizaciones, clientes, trabajos y mensajes en una lista simple, conectado a tu sitio Webstar, en tu teléfono.',
    ),
    visual: 'crm',
    benefits: [
      { title: l('No setup headaches', 'Sin complicaciones'), description: l('Your website and lead inbox work together from launch.', 'Tu sitio y tu bandeja de contactos trabajan juntos desde el lanzamiento.') },
      { title: l('See every lead', 'Ve cada contacto'), description: l('Know where leads come from and what happened next.', 'Sabe de dónde vienen y qué pasó después.') },
      { title: l('Follow up faster', 'Responde más rápido'), description: l('Reminders and messaging keep your team on track.', 'Recordatorios y mensajes mantienen a tu equipo al día.') },
    ],
    problems: [
      { title: l('Spreadsheets and sticky notes', 'Hojas de cálculo y notas'), description: l('Customer info scattered across tools and people.', 'Información de clientes dispersa entre herramientas y personas.') },
      { title: l('Missed follow-ups', 'Seguimientos olvidados'), description: l('Leads go cold because no one knew to call back.', 'Los contactos se enfrían porque nadie devolvió la llamada.') },
      { title: l('Complicated software', 'Software complicado'), description: l('Enterprise tools are expensive and hard to adopt.', 'Las herramientas empresariales son caras y difíciles de adoptar.') },
    ],
    features: [
      { icon: 'contact', title: l('Contacts & history', 'Contactos e historial'), description: l('A timeline of every interaction.', 'Una línea de tiempo de cada interacción.') },
      { icon: 'kanban', title: l('Jobs in progress', 'Trabajos en curso'), description: l('New, quoted, booked, done — see every job at a glance.', 'Nuevo, cotizado, agendado, listo: cada trabajo de un vistazo.') },
      { icon: 'message', title: l('SMS & email', 'SMS y correo'), description: l('Message customers from one inbox.', 'Escribe a clientes desde una sola bandeja.') },
      { icon: 'calendar', title: l('Appointments', 'Citas'), description: l('Track booked jobs and consultations.', 'Sigue trabajos y consultas agendadas.') },
    ],
    industries: ['hvac', 'med-spas', 'real-estate', 'legal', 'dental', 'automotive'],
    relatedServices: ['lead-capture', 'campaigns', 'analytics'],
    faq: [
      { question: l('Is the lead inbox included in every plan?', '¿La bandeja de contactos está en todos los planes?'), answer: l('The lead inbox is included in every plan. Extra follow-up tools vary by plan.', 'La bandeja está incluida en todos los planes. Las herramientas extra varían según el plan.') },
      { question: l('Can I import existing contacts?', '¿Puedo importar mis contactos?'), answer: l('Yes. We help import contacts from spreadsheets and common tools during onboarding.', 'Sí. Te ayudamos a importar contactos desde hojas de cálculo y herramientas comunes.') },
    ],
  },
  {
    slug: 'lead-capture',
    icon: 'filter',
    enabled: true,
    name: l('Lead Capture', 'Captación de clientes'),
    shortDescription: l('Turn more visitors into leads with forms, chat and automation.', 'Convierte más visitantes en contactos con formularios, chat y automatización.'),
    eyebrow: l('Lead capture', 'Captación de clientes'),
    heroTitle: l('Turn visitors into conversations.', 'Convierte visitantes en conversaciones.'),
    heroDescription: l(
      'Quote forms, booking requests and click-to-call placed where visitors are ready to act — with every request sent straight to your phone.',
      'Formularios de cotización, solicitudes de reserva y clic para llamar donde el visitante está listo para actuar, con cada solicitud directo a tu teléfono.',
    ),
    visual: 'crm',
    benefits: [
      { title: l('More inquiries', 'Más consultas'), description: l('Remove friction between interest and contact.', 'Elimina la fricción entre el interés y el contacto.') },
      { title: l('Better lead quality', 'Mejor calidad'), description: l('Ask the right questions up front.', 'Haz las preguntas correctas desde el inicio.') },
      { title: l('Instant routing', 'Ruteo instantáneo'), description: l('Leads reach the right person immediately.', 'Los contactos llegan a la persona indicada al instante.') },
    ],
    problems: [
      { title: l('Contact page only', 'Solo una página de contacto'), description: l('One buried form is not enough.', 'Un formulario escondido no es suficiente.') },
      { title: l('Unqualified leads', 'Contactos no calificados'), description: l('Time wasted on inquiries you cannot serve.', 'Tiempo perdido en consultas que no puedes atender.') },
      { title: l('Slow response', 'Respuesta lenta'), description: l('Leads contact competitors while waiting.', 'Los contactos buscan a la competencia mientras esperan.') },
    ],
    features: [
      { icon: 'file', title: l('Smart forms', 'Formularios inteligentes'), description: l('Multi-step quote and booking forms.', 'Formularios de cotización y reserva por pasos.') },
      { icon: 'zap', title: l('Instant alerts', 'Alertas instantáneas'), description: l('Email and SMS notifications for new leads.', 'Notificaciones por correo y SMS de nuevos contactos.') },
      { icon: 'target', title: l('Source tracking', 'Rastreo de origen'), description: l('Know which page or campaign drove each lead.', 'Sabe qué página o campaña generó cada contacto.') },
      { icon: 'workflow', title: l('Automations', 'Automatizaciones'), description: l('Auto-replies and follow-up sequences.', 'Respuestas automáticas y secuencias de seguimiento.') },
    ],
    industries: ['roofing', 'pest-control', 'landscaping', 'electricians'],
    relatedServices: ['crm', 'landing-pages', 'campaigns'],
    faq: [
      { question: l('Do forms work on mobile?', '¿Los formularios funcionan en móvil?'), answer: l('Yes. Every form is designed mobile-first.', 'Sí. Cada formulario está diseñado primero para móvil.') },
      { question: l('Is spam filtered?', '¿Se filtra el spam?'), answer: l('Forms include spam-resistant measures to reduce junk submissions.', 'Los formularios incluyen medidas contra el spam.') },
    ],
  },
  {
    slug: 'campaigns',
    icon: 'send',
    enabled: true,
    name: l('Campaigns', 'Campañas'),
    shortDescription: l('Send SMS and email campaigns to win more business.', 'Envía campañas por SMS y correo para ganar más negocio.'),
    eyebrow: l('Campaigns', 'Campañas'),
    heroTitle: l('Stay top of mind with the customers you already have.', 'Mantente presente con los clientes que ya tienes.'),
    heroDescription: l(
      'Send seasonal promotions, reminders and follow-ups by SMS and email — using the customer list you already have with us.',
      'Envía promociones de temporada, recordatorios y seguimientos por SMS y correo, usando tu lista de clientes con nosotros.',
    ),
    visual: 'campaigns',
    benefits: [
      { title: l('Repeat business', 'Negocio recurrente'), description: l('Remind past customers when it is time to book again.', 'Recuerda a clientes anteriores cuando toca volver a reservar.') },
      { title: l('Simple to send', 'Fácil de enviar'), description: l('Templates and segments without a marketing team.', 'Plantillas y segmentos sin un equipo de marketing.') },
      { title: l('Measurable', 'Medible'), description: l('See sends, clicks and replies in one view.', 'Ve envíos, clics y respuestas en una vista.') },
    ],
    problems: [
      { title: l('Forgotten customers', 'Clientes olvidados'), description: l('Past customers never hear from you again.', 'Los clientes anteriores nunca vuelven a saber de ti.') },
      { title: l('Scattered tools', 'Herramientas dispersas'), description: l('Separate apps for email, texts and contacts.', 'Apps separadas para correo, mensajes y contactos.') },
      { title: l('No visibility', 'Sin visibilidad'), description: l('No idea which messages actually work.', 'Sin idea de qué mensajes funcionan.') },
    ],
    features: [
      { icon: 'mail', title: l('Email campaigns', 'Campañas por correo'), description: l('Branded templates for promotions and news.', 'Plantillas con tu marca para promociones y novedades.') },
      { icon: 'message', title: l('SMS campaigns', 'Campañas por SMS'), description: l('Short, timely texts customers actually read.', 'Mensajes breves y oportunos que sí se leen.') },
      { icon: 'users', title: l('Segments', 'Segmentos'), description: l('Target by service, location or last visit.', 'Segmenta por servicio, ubicación o última visita.') },
      { icon: 'chart', title: l('Campaign reports', 'Informes de campaña'), description: l('Track sends, clicks and responses.', 'Sigue envíos, clics y respuestas.') },
    ],
    industries: ['med-spas', 'restaurants', 'dental', 'automotive', 'hvac'],
    relatedServices: ['crm', 'analytics', 'lead-capture'],
    faq: [
      { question: l('Do customers need to opt in?', '¿Los clientes deben aceptar?'), answer: l('Yes. Campaigns are designed around consent and unsubscribe requirements.', 'Sí. Las campañas se basan en consentimiento y opción de baja.') },
      { question: l('Are message costs included?', '¿Los costos de envío están incluidos?'), answer: l('Messaging volumes and any usage costs are confirmed per plan during onboarding.', 'Los volúmenes y costos de uso se confirman por plan durante la incorporación.') },
    ],
  },
  {
    slug: 'hosting',
    icon: 'server',
    enabled: true,
    name: l('Hosting', 'Hosting'),
    shortDescription: l('Fast, secure and reliable hosting included.', 'Hosting rápido, seguro y confiable incluido.'),
    eyebrow: l('Managed hosting', 'Hosting gestionado'),
    heroTitle: l('Hosting you never have to think about.', 'Hosting en el que nunca tendrás que pensar.'),
    heroDescription: l(
      'Your Webstar website runs on secure, fast hosting with backups and monitoring handled for you — the padlock in the browser, always on.',
      'Tu sitio Webstar funciona en hosting seguro y rápido con respaldos y monitoreo por nosotros.',
    ),
    visual: 'infrastructure',
    benefits: [
      { title: l('Fast everywhere', 'Rápido en todas partes'), description: l('Content served from a global edge network.', 'Contenido servido desde una red global.') },
      { title: l('Secure by default', 'Seguro por defecto'), description: l('The browser padlock and security updates, included.', 'El candado del navegador y actualizaciones de seguridad incluidos.') },
      { title: l('Fully managed', 'Totalmente gestionado'), description: l('No servers, plugins or updates to manage.', 'Sin servidores, plugins ni actualizaciones que gestionar.') },
    ],
    problems: [
      { title: l('Cheap shared hosting', 'Hosting compartido barato'), description: l('Slow pages and unpredictable downtime.', 'Páginas lentas y caídas impredecibles.') },
      { title: l('Security worries', 'Preocupaciones de seguridad'), description: l('Outdated software leaves sites exposed.', 'El software desactualizado deja sitios expuestos.') },
      { title: l('Who do I call?', '¿A quién llamo?'), description: l('Hosting support that does not know your site.', 'Soporte de hosting que no conoce tu sitio.') },
    ],
    features: [
      { icon: 'lock', title: l('Secure padlock included', 'Candado de seguridad incluido'), description: l('The padlock in the browser, on every page.', 'El candado del navegador en cada página.') },
      { icon: 'globe', title: l('Fast everywhere', 'Rápido en todas partes'), description: l('Fast loading for visitors everywhere.', 'Carga rápida para visitantes en todo lugar.') },
      { icon: 'backup', title: l('Backups', 'Respaldos'), description: l('Regular backups of your site.', 'Respaldos regulares de tu sitio.') },
      { icon: 'activity', title: l('Monitoring', 'Monitoreo'), description: l('We watch availability so you do not have to.', 'Vigilamos la disponibilidad por ti.') },
    ],
    industries: ['clinical-research', 'outpatient-medical', 'legal', 'financial-services'],
    relatedServices: ['domains', 'maintenance', 'analytics'],
    faq: [
      { question: l('Can I host an existing site with you?', '¿Puedo alojar un sitio existente?'), answer: l('Hosting is designed for sites built on the Webstar platform. We can rebuild or migrate your existing site.', 'El hosting está pensado para sitios en la plataforma Webstar. Podemos reconstruir o migrar tu sitio actual.') },
      { question: l('Is there an uptime guarantee?', '¿Hay garantía de disponibilidad?'), answer: l('Service levels are defined in your agreement. We monitor availability continuously.', 'Los niveles de servicio se definen en tu acuerdo. Monitoreamos la disponibilidad continuamente.') },
    ],
  },
  {
    slug: 'domains',
    icon: 'globe',
    enabled: true,
    name: l('Domains', 'Dominios'),
    shortDescription: l('Domain registration and management made easy.', 'Registro y gestión de dominios sin complicaciones.'),
    eyebrow: l('Domains', 'Dominios'),
    heroTitle: l('Your domain, handled properly.', 'Tu dominio, bien gestionado.'),
    heroDescription: l(
      'Register, transfer and manage domains alongside your website, with DNS and renewals taken care of.',
      'Registra, transfiere y gestiona dominios junto a tu sitio, con DNS y renovaciones resueltos.',
    ),
    visual: 'infrastructure',
    benefits: [
      { title: l('One place', 'Un solo lugar'), description: l('Domain, website and email managed together.', 'Dominio, sitio y correo gestionados juntos.') },
      { title: l('No surprise expirations', 'Sin vencimientos sorpresa'), description: l('Renewals tracked so your site stays online.', 'Renovaciones controladas para que tu sitio siga en línea.') },
      { title: l('DNS done right', 'DNS bien configurado'), description: l('Records configured by people who know them.', 'Registros configurados por quienes los conocen.') },
    ],
    problems: [
      { title: l('Lost logins', 'Accesos perdidos'), description: l('Domains registered years ago by someone else.', 'Dominios registrados hace años por otra persona.') },
      { title: l('Confusing DNS', 'DNS confuso'), description: l('One wrong record can take email offline.', 'Un registro incorrecto puede dejar el correo sin servicio.') },
      { title: l('Expired domains', 'Dominios vencidos'), description: l('A missed renewal takes the whole business offline.', 'Una renovación olvidada deja todo el negocio fuera de línea.') },
    ],
    features: [
      { icon: 'search', title: l('Registration', 'Registro'), description: l('Find and register the right domain.', 'Encuentra y registra el dominio correcto.') },
      { icon: 'refresh', title: l('Transfers', 'Transferencias'), description: l('Move existing domains under one roof.', 'Reúne tus dominios en un solo lugar.') },
      { icon: 'network', title: l('Domain settings handled', 'Ajustes de dominio resueltos'), description: l('We point your domain at your website and email for you.', 'Conectamos tu dominio con tu sitio y correo por ti.') },
      { icon: 'mail', title: l('Business email', 'Correo empresarial'), description: l('Professional email at your domain.', 'Correo profesional con tu dominio.') },
    ],
    industries: ['general-contractors', 'home-builders', 'interior-design', 'painting'],
    relatedServices: ['hosting', 'website-design', 'maintenance'],
    faq: [
      { question: l('Who owns the domain?', '¿Quién es dueño del dominio?'), answer: l('Your business does. We manage it on your behalf.', 'Tu negocio. Nosotros lo gestionamos en tu nombre.') },
      { question: l('Can I transfer my domain later?', '¿Puedo transferir mi dominio después?'), answer: l('Yes, subject to standard registry transfer rules.', 'Sí, según las reglas estándar de transferencia.') },
    ],
  },
  {
    slug: 'analytics',
    icon: 'chart',
    enabled: true,
    name: l('Analytics', 'Analítica'),
    shortDescription: l('Track traffic, leads and growth in real time.', 'Mide tráfico, contactos y crecimiento en tiempo real.'),
    eyebrow: l('Analytics', 'Analítica'),
    heroTitle: l('Know what is working — and what is not.', 'Sabe qué funciona y qué no.'),
    heroDescription: l(
      'Clear dashboards that connect website traffic to leads and customers, without needing a data team.',
      'Paneles claros que conectan el tráfico del sitio con contactos y clientes, sin necesitar un equipo de datos.',
    ),
    visual: 'analytics',
    benefits: [
      { title: l('Plain-language reports', 'Informes claros'), description: l('Metrics that matter, explained simply.', 'Las métricas importantes, explicadas con claridad.') },
      { title: l('Traffic to revenue', 'Del tráfico al ingreso'), description: l('Connect visits to leads and booked work.', 'Conecta visitas con contactos y trabajos.') },
      { title: l('Better decisions', 'Mejores decisiones'), description: l('Invest where results actually come from.', 'Invierte donde realmente están los resultados.') },
    ],
    problems: [
      { title: l('Guesswork', 'Suposiciones'), description: l('No idea where customers find you.', 'Sin idea de dónde te encuentran los clientes.') },
      { title: l('Too many dashboards', 'Demasiados paneles'), description: l('Data split across tools that do not agree.', 'Datos repartidos en herramientas que no coinciden.') },
      { title: l('Vanity metrics', 'Métricas de vanidad'), description: l('Page views without lead context.', 'Visitas sin contexto de contactos.') },
    ],
    features: [
      { icon: 'dashboard', title: l('Simple monthly report', 'Informe mensual simple'), description: l('Calls, quote requests and customers in one view.', 'Llamadas, cotizaciones y clientes en una vista.') },
      { icon: 'target', title: l('Where customers came from', 'De dónde vienen tus clientes'), description: l('See which pages and campaigns perform.', 'Ve qué páginas y campañas rinden.') },
      { icon: 'trending', title: l('Trends', 'Tendencias'), description: l('Compare periods and spot changes.', 'Compara periodos y detecta cambios.') },
      { icon: 'file', title: l('Reports', 'Informes'), description: l('Scheduled summaries for your team.', 'Resúmenes programados para tu equipo.') },
    ],
    industries: ['financial-services', 'real-estate', 'restaurants', 'med-spas'],
    relatedServices: ['crm', 'campaigns', 'website-redesign'],
    faq: [
      { question: l('Is analytics privacy-friendly?', '¿La analítica respeta la privacidad?'), answer: l('We configure analytics with privacy in mind and help you meet consent requirements.', 'Configuramos la analítica pensando en la privacidad y te ayudamos con el consentimiento.') },
      { question: l('Can I connect other tools?', '¿Puedo conectar otras herramientas?'), answer: l('Additional integrations are planned and can be scoped on custom plans.', 'Hay más integraciones planificadas y pueden definirse en planes personalizados.') },
    ],
  },
  {
    slug: 'maintenance',
    icon: 'wrench',
    enabled: true,
    name: l('Maintenance', 'Mantenimiento'),
    shortDescription: l('Updates, backups and security handled for you.', 'Actualizaciones, respaldos y seguridad a nuestro cargo.'),
    eyebrow: l('Ongoing maintenance', 'Mantenimiento continuo'),
    heroTitle: l('Your website, kept current.', 'Tu sitio web, siempre al día.'),
    heroDescription: l(
      'Content updates, security patches, backups and improvements — handled by a team that knows your site.',
      'Actualizaciones de contenido, parches de seguridad, respaldos y mejoras, a cargo de un equipo que conoce tu sitio.',
    ),
    visual: 'infrastructure',
    benefits: [
      { title: l('Always up to date', 'Siempre actualizado'), description: l('Security and platform updates applied for you.', 'Actualizaciones de seguridad y plataforma aplicadas por nosotros.') },
      { title: l('Change requests', 'Solicitudes de cambio'), description: l('Ask for updates without hiring a developer.', 'Pide cambios sin contratar a un desarrollador.') },
      { title: l('Peace of mind', 'Tranquilidad'), description: l('Backups and monitoring in place.', 'Respaldos y monitoreo en marcha.') },
    ],
    problems: [
      { title: l('Neglected sites', 'Sitios descuidados'), description: l('Launched once, never touched again.', 'Lanzados una vez y nunca más tocados.') },
      { title: l('Freelancer disappeared', 'El freelancer desapareció'), description: l('No one to call when something breaks.', 'Nadie a quien llamar cuando algo falla.') },
      { title: l('Stale content', 'Contenido viejo'), description: l('Old prices, hours and services confuse customers.', 'Precios, horarios y servicios viejos confunden.') },
    ],
    features: [
      { icon: 'shield', title: l('Security updates', 'Actualizaciones de seguridad'), description: l('Regular patches and hardening.', 'Parches regulares y refuerzo.') },
      { icon: 'backup', title: l('Backups', 'Respaldos'), description: l('Restore points when you need them.', 'Puntos de restauración cuando los necesites.') },
      { icon: 'file', title: l('Content edits', 'Edición de contenido'), description: l('Text, image and page updates on request.', 'Cambios de texto, imágenes y páginas a pedido.') },
      { icon: 'headphones', title: l('Human support', 'Soporte humano'), description: l('Real people who know your project.', 'Personas reales que conocen tu proyecto.') },
    ],
    industries: ['dental', 'legal', 'outpatient-medical', 'clinical-research'],
    relatedServices: ['hosting', 'domains', 'analytics'],
    faq: [
      { question: l('How do I request changes?', '¿Cómo pido cambios?'), answer: l('Through your project lead today, and through the Webstar client portal once available.', 'Hoy a través de tu líder de proyecto y, pronto, desde el portal de clientes Webstar.') },
      { question: l('How many changes are included?', '¿Cuántos cambios se incluyen?'), answer: l('Included maintenance varies by plan and is confirmed in your agreement.', 'El mantenimiento incluido varía por plan y se confirma en tu acuerdo.') },
    ],
  },
  {
    slug: 'ecommerce',
    icon: 'cart',
    enabled: true,
    name: l('E-commerce', 'Comercio electrónico'),
    shortDescription: l('Sell products, gift cards and services online.', 'Vende productos, tarjetas de regalo y servicios en línea.'),
    eyebrow: l('E-commerce', 'Comercio electrónico'),
    heroTitle: l('Sell online without the complexity.', 'Vende en línea sin complicaciones.'),
    heroDescription: l(
      'Product catalogs, gift cards, packages and service deposits — built into your Webstar website and connected to your customer records.',
      'Catálogos, tarjetas de regalo, paquetes y depósitos por servicios, integrados en tu sitio Webstar y conectados a tus clientes.',
    ),
    visual: 'store',
    benefits: [
      { title: l('New revenue', 'Nuevos ingresos'), description: l('Sell products and packages around the clock.', 'Vende productos y paquetes a toda hora.') },
      { title: l('Connected customers', 'Clientes conectados'), description: l('Orders tied to each customer record.', 'Pedidos vinculados a cada cliente.') },
      { title: l('Right-sized', 'A la medida'), description: l('Built for local businesses, not mega-retailers.', 'Hecho para negocios locales, no para grandes minoristas.') },
    ],
    problems: [
      { title: l('Separate store', 'Tienda separada'), description: l('A disconnected shop with a different look.', 'Una tienda desconectada con otro aspecto.') },
      { title: l('Manual orders', 'Pedidos manuales'), description: l('Taking orders by phone and email.', 'Tomar pedidos por teléfono y correo.') },
      { title: l('Overkill platforms', 'Plataformas excesivas'), description: l('Paying for features you will never use.', 'Pagar por funciones que nunca usarás.') },
    ],
    features: [
      { icon: 'box', title: l('Product catalog', 'Catálogo de productos'), description: l('Products, variants and inventory.', 'Productos, variantes e inventario.') },
      { icon: 'card', title: l('Checkout', 'Pago'), description: l('A secure checkout customers trust, paid by card.', 'Un pago seguro con tarjeta en el que tus clientes confían.') },
      { icon: 'sparkles', title: l('Gift cards & packages', 'Tarjetas y paquetes'), description: l('Sell bundles and prepaid services.', 'Vende paquetes y servicios prepagados.') },
      { icon: 'users', title: l('Customer records', 'Registros de clientes'), description: l('Orders saved with each customer.', 'Pedidos guardados con cada cliente.') },
    ],
    industries: ['restaurants', 'med-spas', 'automotive', 'interior-design'],
    relatedServices: ['website-design', 'campaigns', 'analytics'],
    faq: [
      { question: l('Which payment processor do you use?', '¿Qué procesador de pagos usan?'), answer: l('Payment processing is being finalized. We will confirm supported options during your strategy call.', 'El procesamiento de pagos se está definiendo. Confirmaremos las opciones en tu llamada estratégica.') },
      { question: l('Can I sell services and products?', '¿Puedo vender servicios y productos?'), answer: l('Yes — products, packages, gift cards and deposits.', 'Sí: productos, paquetes, tarjetas de regalo y depósitos.') },
    ],
  },
  {
    slug: 'landing-pages',
    icon: 'template',
    enabled: true,
    name: l('Landing Pages', 'Páginas de aterrizaje'),
    shortDescription: l('Focused pages for campaigns, offers and ads.', 'Páginas enfocadas para campañas, ofertas y anuncios.'),
    eyebrow: l('Landing pages', 'Páginas de aterrizaje'),
    heroTitle: l('One offer. One page. One clear action.', 'Una oferta. Una página. Una acción clara.'),
    heroDescription: l(
      'High-focus landing pages for promotions, seasonal campaigns and paid ads — saved in your lead inbox so you see what worked.',
      'Páginas de alto enfoque para promociones, campañas de temporada y anuncios, guardado en tu bandeja para ver qué funcionó.',
    ),
    visual: 'website',
    benefits: [
      { title: l('Launch quickly', 'Lanza rápido'), description: l('Reusable layouts for new offers.', 'Diseños reutilizables para nuevas ofertas.') },
      { title: l('Higher focus', 'Mayor enfoque'), description: l('No distractions between visitor and action.', 'Sin distracciones entre el visitante y la acción.') },
      { title: l('Clear attribution', 'Atribución clara'), description: l('Know exactly which campaign produced each lead.', 'Sabe qué campaña generó cada contacto.') },
    ],
    problems: [
      { title: l('Ads to the homepage', 'Anuncios a la portada'), description: l('Paid traffic lands on a generic page and leaves.', 'El tráfico pagado llega a una página genérica y se va.') },
      { title: l('Slow to launch', 'Lento de lanzar'), description: l('Every campaign needs a developer.', 'Cada campaña necesita un desarrollador.') },
      { title: l('Unknown ROI', 'Retorno desconocido'), description: l('Spend without knowing what worked.', 'Gastar sin saber qué funcionó.') },
    ],
    features: [
      { icon: 'template', title: l('Campaign layouts', 'Diseños de campaña'), description: l('Proven structures for offers.', 'Estructuras probadas para ofertas.') },
      { icon: 'file', title: l('Embedded forms', 'Formularios integrados'), description: l('Capture leads right on the page.', 'Capta contactos en la misma página.') },
      { icon: 'target', title: l('Campaign tracking', 'Seguimiento de campañas'), description: l('See which ad or post brought each customer.', 'Ve qué anuncio o publicación trajo cada cliente.') },
      { icon: 'languages', title: l('Localized versions', 'Versiones localizadas'), description: l('English and Spanish variants.', 'Variantes en inglés y español.') },
    ],
    industries: ['roofing', 'hvac', 'home-builders', 'real-estate'],
    relatedServices: ['lead-capture', 'campaigns', 'analytics'],
    faq: [
      { question: l('Can landing pages live on my domain?', '¿Pueden estar en mi dominio?'), answer: l('Yes. Landing pages are part of your Webstar website.', 'Sí. Las páginas son parte de tu sitio Webstar.') },
      { question: l('Do you run the ads too?', '¿También manejan los anuncios?'), answer: l('Ad management is not currently offered; we build pages that work with your ad campaigns.', 'La gestión de anuncios no se ofrece por ahora; creamos páginas que funcionan con tus campañas.') },
    ],
  },
  {
    slug: 'local-seo', icon: 'search', enabled: true,
    name: l('Get Found on Google', 'Aparece en Google'),
    shortDescription: l('Google profile, Maps and reviews done for you.', 'Perfil de Google, Maps y reseñas hechos por ti.'),
    eyebrow: l('Local SEO', 'SEO local'),
    heroTitle: l('Get discovered by customers near you.', 'Que te descubran los clientes cerca de ti.'),
    heroDescription: l('We set up and manage your Google Business Profile so nearby customers find you on Google and Google Maps — then help you collect the reviews that make you the obvious choice.', 'Configuramos y gestionamos tu perfil de Google para que clientes cercanos te encuentren en Google y Maps, y te ayudamos a reunir las reseñas que te hacen la opción obvia.'),
    visual: 'analytics',
    benefits: [
      { title: l('Profile done for you', 'Perfil hecho por ti'), description: l('Created, optimized and verified with your website launch.', 'Creado, optimizado y verificado con el lanzamiento de tu sitio.') },
      { title: l('Show up on Maps', 'Sal en Maps'), description: l('Appear in near-me searches with services, photos and hours.', 'Aparece en búsquedas cercanas con servicios, fotos y horarios.') },
      { title: l('Reviews made easy', 'Reseñas fáciles'), description: l('Invite every customer to review you with one simple link.', 'Invita a cada cliente a reseñarte con un enlace simple.') },
    ],
    problems: [
      { title: l('Invisible on Google', 'Invisible en Google'), description: l('Competitors show up first because their profiles are complete.', 'La competencia sale primero porque su perfil está completo.') },
      { title: l('No reviews', 'Sin reseñas'), description: l('Customers choose the business with proof.', 'Los clientes eligen el negocio con prueba.') },
      { title: l('Wrong info online', 'Datos incorrectos'), description: l('Old hours and phone numbers cost you calls.', 'Horarios y teléfonos viejos te cuestan llamadas.') },
    ],
    features: [
      { icon: 'search', title: l('Google Business Profile', 'Perfil de Google'), description: l('Setup, categories, services, photos and verification help.', 'Configuración, categorías, servicios, fotos y verificación.') },
      { icon: 'globe', title: l('Google Maps presence', 'Presencia en Maps'), description: l('Service areas and listings kept accurate.', 'Zonas de servicio y listados siempre correctos.') },
      { icon: 'sparkles', title: l('Review requests', 'Solicitud de reseñas'), description: l('Simple invites after every job, reviews shown on your site.', 'Invitaciones simples tras cada trabajo, reseñas en tu sitio.') },
      { icon: 'chart', title: l('Plain-English report', 'Informe claro'), description: l('Monthly: calls, searches and what to do next. No jargon.', 'Mensual: llamadas, búsquedas y próximos pasos. Sin tecnicismos.') },
    ],
    industries: ['hvac','plumbing','roofing','restaurants','dental','automotive'],
    relatedServices: ['website-design','social-scheduler','lead-capture'],
    faq: [
      { question: l('Is Google setup included?', '¿La configuración de Google está incluida?'), answer: l('Profile setup is included with every plan. Managed profile, review requests and monthly reporting are in Get Customers and Grow.', 'La configuración está incluida en todo plan. Gestión, reseñas e informe mensual están en Get Customers y Grow.') },
      { question: l('Can you guarantee #1 on Google?', '¿Garantizan el #1 en Google?'), answer: l('No honest company can. We do the proven basics properly and report real numbers monthly.', 'Ninguna empresa honesta puede. Hacemos bien lo probado y reportamos números reales cada mes.') },
    ],
  },
  {
    slug: 'social-scheduler', icon: 'calendar', enabled: true,
    name: l('Free Social Scheduler', 'Programador Social Gratis'),
    shortDescription: l('Plan once, post everywhere — included free with every plan.', 'Planifica una vez, publica en todas partes: gratis en todo plan.'),
    eyebrow: l('Free social media scheduler', 'Programador social gratis'),
    heroTitle: l('Plan once. Post everywhere. Free.', 'Planifica una vez. Publica en todas partes. Gratis.'),
    heroDescription: l('Most businesses pay monthly for a scheduling tool. Webstar includes ours free with every website plan: connect TikTok, Instagram, Facebook and YouTube, plan your week in one calendar, approve every post.', 'La mayoría paga cada mes por un programador. Webstar incluye el nuestro gratis en todo plan: conecta TikTok, Instagram, Facebook y YouTube, planifica tu semana en un calendario y aprueba cada publicación.'),
    visual: 'campaigns',
    benefits: [
      { title: l('No extra monthly bill', 'Sin factura extra'), description: l('A tool other businesses pay for monthly, included free with your website.', 'Una herramienta que otros pagan cada mes, gratis con tu sitio.') },
      { title: l('One calendar', 'Un calendario'), description: l('See your whole week and spot empty days at a glance.', 'Ve tu semana y detecta días vacíos de un vistazo.') },
      { title: l('You approve everything', 'Tú apruebas todo'), description: l('Nothing posts without your yes. Final say is always yours.', 'Nada se publica sin tu sí. La última palabra es tuya.') },
    ],
    problems: [
      { title: l('Posting when you remember', 'Publicar cuando te acuerdas'), description: l('Inconsistent posts mean invisible business.', 'Publicaciones irregulares, negocio invisible.') },
      { title: l('Four apps, four logins', 'Cuatro apps, cuatro accesos'), description: l('Jumping between platforms eats your day.', 'Saltar entre plataformas consume tu día.') },
      { title: l('Another subscription', 'Otra suscripción'), description: l('Scheduler tools charge every month, per account.', 'Los programadores cobran cada mes, por cuenta.') },
    ],
    features: [
      { icon: 'calendar', title: l('Week calendar & queue', 'Calendario y cola'), description: l('Plan a week in one sitting, queue posts in order.', 'Planifica una semana de una vez, ordena tu cola.') },
      { icon: 'shield', title: l('Approvals', 'Aprobaciones'), description: l('Approve, edit or skip with one tap before anything goes out.', 'Aprueba, edita o salta con un toque antes de publicar.') },
      { icon: 'send', title: l('All your socials', 'Todas tus redes'), description: l('TikTok, Instagram, Facebook and YouTube from one place.', 'TikTok, Instagram, Facebook y YouTube desde un lugar.') },
      { icon: 'sparkles', title: l('AI assistant coming soon', 'Asistente IA pronto'), description: l('On our roadmap: drafts in your voice, you approve. Not live yet — scheduler is.', 'En camino: borradores con tu voz, tú apruebas. Aún no en vivo; el programador sí.') },
    ],
    industries: ['restaurants','med-spas','hvac','real-estate','automotive','dental'],
    relatedServices: ['website-design','campaigns','local-seo'],
    faq: [
      { question: l('Is it really free?', '¿Es realmente gratis?'), answer: l('Yes, included with Get Online, Get Customers and Grow. Connect accounts in your client portal after signup.', 'Sí, incluido en Get Online, Get Customers y Grow. Conecta tus cuentas en tu portal tras registrarte.') },
      { question: l('Can you post for me instead?', '¿Pueden publicar por mí?'), answer: l('Yes — Social Labs is our optional done-for-you posting service. The scheduler tool itself stays free either way.', 'Sí: Social Labs es nuestro servicio opcional. La herramienta sigue gratis de cualquier forma.') },
    ],
  },
  {
    slug: 'shopify', icon: 'cart', enabled: true,
    name: l('Shopify Stores', 'Tiendas Shopify'),
    shortDescription: l('Shopify design, build, migration and growth — done for you.', 'Diseño, creación, migración y crecimiento en Shopify, hecho por nosotros.'),
    eyebrow: l('Shopify design & development', 'Diseño y desarrollo Shopify'),
    heroTitle: l('A Shopify store built to sell, not just sit there.', 'Una tienda Shopify hecha para vender, no solo para estar ahí.'),
    heroDescription: l('We design and build Shopify stores for local brands and creators — like Rich Bravo Art, our live canvas-print store — with products, sizes, checkout and reviews set up right, plus our free social scheduler included.', 'Diseñamos y construimos tiendas Shopify para marcas locales y creadores, como Rich Bravo Art, nuestra tienda en vivo de impresiones en lienzo, con productos, tamaños, pago y reseñas bien configurados, más nuestro programador social gratis incluido.'),
    visual: 'store',
    benefits: [
      { title: l('Real store, live today', 'Tienda real, en vivo hoy'), description: l('See Rich Bravo Art: canvas prints in many sizes, priced variants and a working checkout.', 'Mira Rich Bravo Art: impresiones en lienzo en muchos tamaños, variantes con precio y pago funcionando.') },
      { title: l('Easy to run yourself', 'Fácil de manejar tú mismo'), description: l('Add products, change prices and see orders in Shopify\'s simple dashboard. We train you in plain English.', 'Agrega productos, cambia precios y ve pedidos en el panel simple de Shopify. Te enseñamos en palabras simples.') },
      { title: l('Free scheduler included', 'Programador gratis incluido'), description: l('Promote new drops on TikTok, Instagram, Facebook and YouTube from one calendar — free with every Webstar plan.', 'Promociona tus novedades en TikTok, Instagram, Facebook y YouTube desde un calendario, gratis en todo plan Webstar.') },
    ],
    problems: [
      { title: l('Theme looks like everyone else', 'Tu tema se ve como todos'), description: l('A default theme with your logo swapped in does not build trust or sales.', 'Un tema por defecto con tu logo cambiado no genera confianza ni ventas.') },
      { title: l('Products hard to buy', 'Productos difíciles de comprar'), description: l('Confusing sizes, missing prices and a clunky checkout lose ready buyers.', 'Tamaños confusos, precios faltantes y un pago torpe pierden compradores listos.') },
      { title: l('Stuck on another platform', 'Atrapado en otra plataforma'), description: l('Outdated store, weak mobile shopping and content you cannot update yourself.', 'Tienda vieja, compras móviles débiles y contenido que no puedes actualizar tú mismo.') },
    ],
    features: [
      { icon: 'cart', title: l('Store design & build', 'Diseño y creación de tienda'), description: l('Custom look for your brand, mobile-first product and collection pages.', 'Aspecto propio para tu marca, páginas de producto y colecciones pensadas para móvil.') },
      { icon: 'box', title: l('Products, sizes & variants', 'Productos, tamaños y variantes'), description: l('Catalog, collections, size/price variants and inventory set up cleanly.', 'Catálogo, colecciones, variantes de tamaño y precio e inventario bien configurados.') },
      { icon: 'card', title: l('Checkout & payments', 'Pago y cobros'), description: l('Shopify checkout, cards, gift cards, discounts and shipping rules.', 'Pago de Shopify, tarjetas, tarjetas de regalo, descuentos y reglas de envío.') },
      { icon: 'refresh', title: l('Migration to Shopify', 'Migración a Shopify'), description: l('Move products, pages and customers from your old store without losing your Google rankings.', 'Mueve productos, páginas y clientes de tu tienda vieja sin perder tu posición en Google.') },
      { icon: 'search', title: l('Found on Google', 'Aparece en Google'), description: l('Product titles, descriptions and Google profile set up so shoppers find you.', 'Títulos, descripciones y perfil de Google configurados para que te encuentren.') },
      { icon: 'calendar', title: l('Free social scheduler', 'Programador social gratis'), description: l('Plan product posts for every social from one calendar. You approve everything.', 'Planifica publicaciones de productos para cada red desde un calendario. Tú apruebas todo.') },
    ],
    industries: ['restaurants','med-spas','interior-design','automotive'],
    relatedServices: ['ecommerce','website-design','social-scheduler','local-seo'],
    faq: [
      { question: l('Can I see a Shopify store you built?', '¿Puedo ver una tienda Shopify que crearon?'), answer: l('Yes — Rich Bravo Art (richbravoart.com) is live today selling canvas prints in many sizes. Tap Preview in our built sites to see it.', 'Sí: Rich Bravo Art (richbravoart.com) está en vivo vendiendo impresiones en lienzo en muchos tamaños. Toca Ver en nuestros sitios creados.') },
      { question: l('Do I pay Shopify separately?', '¿Pago Shopify por separado?'), answer: l('Yes, Shopify charges its own monthly plan paid directly to Shopify. Our Webstar plan covers design, build, edits and support in plain English and Spanish.', 'Sí, Shopify cobra su propio plan mensual directo a Shopify. Nuestro plan Webstar cubre diseño, creación, cambios y soporte en inglés y español.') },
      { question: l('Can you move my existing store?', '¿Pueden mover mi tienda actual?'), answer: l('Yes. We move products, collections, pages and customers, and point old links to the new pages so Google traffic is protected.', 'Sí. Movemos productos, colecciones, páginas y clientes, y redirigimos enlaces viejos para proteger tu tráfico de Google.') },
      { question: l('How fast can my store launch?', '¿Qué tan rápido puede lanzar mi tienda?'), answer: l('Most stores launch in about 5 days after we have your products, photos and prices. Bigger catalogs get a clear timeline up front.', 'La mayoría lanza en unos 5 días tras recibir productos, fotos y precios. Catálogos grandes reciben un plazo claro desde el inicio.') },
    ],
  },
]

export function getServices(): Service[] {
  return services.filter((s) => s.enabled)
}

export function getService(slug: string): Service | undefined {
  return getServices().find((s) => s.slug === slug)
}

export function getServicesBySlugs(slugs: string[]): Service[] {
  return slugs.map((slug) => getService(slug)).filter((s): s is Service => Boolean(s))
}