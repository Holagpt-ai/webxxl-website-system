import type { Localized } from '@/lib/i18n/localize'
import { l } from '@/content/types'
import { BRAND } from '@/config/brand'

export const PHONE_DISPLAY = BRAND.phone.display
export const PHONE_HREF = BRAND.phone.href

export type NavLink = { label: Localized; href: string; note?: Localized; filter?: string }

export const navServices: NavLink[] = [
  { label: l('Done-for-you websites', 'Sitios web hechos por nosotros'), note: l('Live in 5 days', 'En línea en 5 días'), href: '/solutions/website-design' },
  { label: l('Get found on Google', 'Aparece en Google'), note: l('Show up on Google Maps', 'Sal en Google Maps'), href: '/solutions/local-seo' },
  { label: l('Never lose a lead', 'No pierdas ningún cliente'), note: l('Quote requests sent to your phone', 'Solicitudes de cotización directo a tu teléfono'), href: '/solutions/lead-capture' },
  { label: l('Social media done for you', 'Redes sociales hechas por nosotros'), note: l('Posts handled for you', 'Nos encargamos de tus publicaciones'), href: '/solutions/social-scheduler' },
  { label: l('Sell and take bookings', 'Vende y recibe reservas'), note: l('Online store and appointments', 'Tienda en línea y citas'), href: '/solutions/ecommerce' },
  { label: l('Shopify stores', 'Tiendas Shopify'), note: l('Design, build and migrate', 'Diseño, creación y migración'), href: '/solutions/shopify' },
]

const biz = (en: string, es: string, filter: string): NavLink => ({ label: l(en, es), href: '/#examples', filter })

/** Every item scrolls to the examples and preselects the closest design filter. */
export const navByBusiness: NavLink[] = [
  biz('Restaurants & Food', 'Restaurantes y comida', 'food'),
  biz('Trades & Home Services', 'Oficios y servicios del hogar', 'home'),
  biz('Cleaning & Domestic', 'Limpieza y servicio doméstico', 'home'),
  biz('Landscaping & Gardens', 'Jardinería y paisajismo', 'home'),
  biz('Health & Medical', 'Salud y medicina', 'health'),
  biz('Wellness & Therapy', 'Bienestar y terapia', 'health'),
  biz('Salons & Beauty', 'Salones y belleza', 'health'),
  biz('Home Care & Human Services', 'Cuidado en casa y servicios humanos', 'community'),
  biz('Shops & Retail', 'Tiendas y comercio', 'retail'),
  biz('Clothing & Boutiques', 'Ropa y boutiques', 'retail'),
  biz('Coaches & Consultants', 'Coaches y consultores', 'professional'),
  biz('Legal Services', 'Servicios legales', 'professional'),
  biz('Accountants & Financial', 'Contadores y finanzas', 'media'),
  biz('Nonprofits & Churches', 'Organizaciones sin fines de lucro e iglesias', 'community'),
  biz('Faith-Based', 'Organizaciones de fe', 'community'),
  biz('Gyms & Fitness', 'Gimnasios y fitness', 'health'),
  biz('Tutors & Training', 'Tutores y capacitación', 'community'),
  biz('Auto & Transport', 'Autos y transporte', 'home'),
  biz('Events & Catering', 'Eventos y catering', 'events'),
  biz('Creative & Design', 'Creativos y diseño', 'professional'),
  biz('Pet Care', 'Cuidado de mascotas', 'health'),
  biz('Travel & Leisure', 'Viajes y ocio', 'events'),
  biz('Service Companies', 'Empresas de servicios', 'home'),
]

/** The six groups shown in the footer Customers column; the full list stays in the header menu. */
export const footerCustomerLabels = [
  'Restaurants & Food',
  'Trades & Home Services',
  'Health & Medical',
  'Salons & Beauty',
  'Shops & Retail',
  'Nonprofits & Churches',
]
export const navByBusinessTop: NavLink[] = footerCustomerLabels.map(
  (label) => navByBusiness.find((x) => x.label.en === label)!,
)

export const navByGoal: NavLink[] = [
  { label: l('Get found on Google', 'Aparecer en Google'), href: '/#benefits' },
  { label: l('Get more quote requests', 'Recibir más cotizaciones'), href: '/solutions/lead-capture' },
  { label: l('Take bookings', 'Recibir reservas'), href: '/#benefits' },
  { label: l('Sell online', 'Vender en línea'), href: '/solutions/ecommerce' },
  { label: l('Replace my old website', 'Reemplazar mi sitio viejo'), href: '/solutions/website-redesign' },
]

export const navResources: NavLink[] = [
  { label: l('FAQ', 'Preguntas frecuentes'), href: '/faq' },
  { label: l('Blog', 'Blog'), href: '/blog' },
  { label: l('Free tools', 'Herramientas gratis'), href: '/tools' },
  { label: l('Contact', 'Contacto'), href: '/contact' },
]

export const ui = {
  menuServices: l('Services', 'Servicios'),
  menuCustomers: l('Customers', 'Clientes'),
  menuPricing: l('Pricing', 'Precios'),
  menuResources: l('Resources', 'Recursos'),
  byBusiness: l('By business', 'Por tipo de negocio'),
  byGoal: l('By goal', 'Por objetivo'),
  seeExamples: l('See Examples', 'Ver ejemplos'),
  clientLogin: l('Client Login', 'Acceso de clientes'),
  getMyWebsite: l('Get My Website', 'Quiero mi sitio web'),
  call: l('Call', 'Llamar'),
  openMenu: l('Open menu', 'Abrir menú'),
  mainNav: l('Main navigation', 'Navegación principal'),
}

export const hero = {
  title: l(
    'We’ll build your small business website in 5 days for $50. Then just $19.99/mo.',
    'Creamos el sitio web de tu negocio en 5 días por $50. Después, solo $19.99 al mes.',
  ),
  sub: l(
    'Done for you — website, hosting, lead tools and a free social media scheduler included. No DIY. No long-term contract.',
    'Todo hecho por nosotros: sitio web, hosting, herramientas para captar clientes y un programador de redes sociales gratis incluidos. Sin hacerlo tú. Sin contrato a largo plazo.',
  ),
  primary: l('Get My Website', 'Quiero mi sitio web'),
  secondary: l('See Examples', 'Ver ejemplos'),
  fine: l(
    '5 days starts once we receive your completed questionnaire, photos and payment.',
    'Los 5 días empiezan cuando recibimos tu cuestionario completo, tus fotos y el pago.',
  ),
  trust: l('$50 setup · No long-term contract · English and Spanish support', '$50 de inicio · Sin contrato a largo plazo · Atención en inglés y español'),
  photoAlt: l('A smiling small business owner standing in her shop', 'Una dueña de negocio sonriendo en su tienda'),
}

export const comparison = {
  title: l(`Why owners choose ${BRAND.name}`, `Por qué los dueños eligen ${BRAND.name}`),
  sub: l('Same goal, very different experience.', 'El mismo objetivo, una experiencia muy distinta.'),
  cols: [l(BRAND.name, BRAND.name), l('DIY website builders', 'Creadores de sitios (tú lo haces)'), l('Agencies', 'Agencias')],
  rowLabel: l('What you get', 'Lo que recibes'),
  rows: [
    { label: l('Who builds it', 'Quién lo construye'), v: [l('We build it for you', 'Lo construimos por ti'), l('You do it yourself', 'Lo haces tú mismo'), l('Their team', 'Su equipo')] },
    { label: l('Time to launch', 'Tiempo para publicarlo'), v: [l('5 days', '5 días'), l('Weeks of your free time', 'Semanas de tu tiempo libre'), l('Often several weeks or months', 'Muchas veces semanas o meses')] },
    { label: l('Monthly cost', 'Costo mensual'), v: [l('From $19.99/mo, $50 setup', 'Desde $19.99/mes, $50 de inicio'), l('Low fee, but your time', 'Cuota baja, pero tu tiempo'), l('Large upfront cost, often a monthly fee', 'Pago inicial alto y, a menudo, mensualidad')] },
    { label: l('Changes after launch', 'Cambios después de publicar'), v: [l('Included every month', 'Incluidos cada mes'), l('You make them yourself', 'Los haces tú'), l('Extra fee per change', 'Cobro extra por cambio')] },
    { label: l('Google profile', 'Perfil de Google'), v: [l('Set up for you', 'Lo configuramos por ti'), l('Up to you', 'Depende de ti'), l('Often an extra service', 'Suele ser un servicio extra')] },
    { label: l('Support in Spanish', 'Atención en español'), v: [l('Yes', 'Sí'), l('Rarely', 'Casi nunca'), l('Depends on the agency', 'Depende de la agencia')] },
  ],
}

export const examples = {
  title: l('See examples', 'Ve ejemplos'),
  built: l('Websites we’ve built', 'Sitios que hemos creado'),
  builtSub: l('Real businesses, live today.', 'Negocios reales, en línea hoy.'),
  designs: l('Example designs — Pick a style. We build yours in 5 days.', 'Diseños de ejemplo — Elige un estilo. Creamos el tuyo en 5 días.'),
  designsSub: l('These are fictional businesses so you can see what is possible. Yours will use your name, photos and colors.', 'Son negocios ficticios para que veas lo que es posible. El tuyo llevará tu nombre, tus fotos y tus colores.'),
  filters: l('Filter examples', 'Filtrar ejemplos'),
  preview: l('Preview', 'Ver'),
  exampleBadge: l('Example design', 'Diseño de ejemplo'),
  emptyBuilt: l('No live sites in this group yet.', 'Aún no hay sitios publicados en este grupo.'),
  emptyFilter: l('No examples in this group yet.', 'Aún no hay ejemplos en este grupo.'),
}

export const builtSites: {
  name: string
  filter: 'health' | 'media' | 'home'
  category: Localized
  url: string
  image: string
  alt: Localized
}[] = [
  { name: 'Stocksist', filter: 'media', category: l('Finance', 'Finanzas'), url: 'https://stocksist.com', image: '/images/built/stocksist.jpg', alt: l('Screenshot of the Stocksist website', 'Captura del sitio web de Stocksist') },
  { name: 'ABMED Aesthetics', filter: 'health', category: l('Health & Beauty', 'Salud y belleza'), url: 'https://abmedaesthetics.com/', image: '/images/built/abmed-aesthetics.jpg', alt: l('Screenshot of the ABMED Aesthetics website', 'Captura del sitio web de ABMED Aesthetics') },
  { name: 'ABMED Physicians Group', filter: 'health', category: l('Healthcare', 'Salud'), url: 'https://abmedphysiciansgroup.com/', image: '/images/built/abmed-physicians.jpg', alt: l('Screenshot of the ABMED Physicians Group website', 'Captura del sitio web de ABMED Physicians Group') },
  { name: 'ABMED Clinical Research', filter: 'health', category: l('Healthcare', 'Salud'), url: 'https://abmed-clinical-research.vercel.app/', image: '/images/built/abmed-clinical-research.jpg', alt: l('Screenshot of the ABMED Clinical Research website', 'Captura del sitio web de ABMED Clinical Research') },
  { name: 'DramaKing', filter: 'media', category: l('Streaming', 'Streaming'), url: 'https://dramaking.video', image: '/images/built/dramaking.jpg', alt: l('Screenshot of the DramaKing website', 'Captura del sitio web de DramaKing') },
  { name: 'CleanMyMess', filter: 'home', category: l('Cleaning Service, Miami-Dade', 'Servicio de limpieza, Miami-Dade'), url: 'https://cleanmess-fl.vercel.app/', image: '/images/built/cleanmymess.jpg', alt: l('Screenshot of the CleanMyMess website', 'Captura del sitio web de CleanMyMess') },
  { name: 'BadCreditFirst', filter: 'media', category: l('Finance / Credit Education', 'Finanzas / Educación crediticia'), url: 'https://badcreditfirst-v3.vercel.app/', image: '/images/built/badcreditfirst.jpg', alt: l('Screenshot of the BadCreditFirst website', 'Captura del sitio web de BadCreditFirst') },
  { name: 'iDrive Network', filter: 'media', category: l('Auto Dealer, SW Florida', 'Concesionario de autos, SW Florida'), url: 'https://idrivenetwork.vercel.app/', image: '/images/built/idrive-network.jpg', alt: l('Screenshot of the iDrive Network website', 'Captura del sitio web de iDrive Network') },
  { name: 'HolaGPT', filter: 'media', category: l('AI Search Engine', 'Buscador con IA'), url: 'https://hola-gpt.vercel.app/', image: '/images/built/holagpt.jpg', alt: l('Screenshot of the HolaGPT website', 'Captura del sitio web de HolaGPT') },
  { name: 'Rich Bravo Art', filter: 'media', category: l('Shopify Store · Art & Canvas Prints', 'Tienda Shopify · Arte e impresiones en lienzo'), url: 'https://richbravoart.com/', image: '/images/built/rich-bravo-art.svg', alt: l('Rich Bravo Art Shopify store by Webstar', 'Tienda Shopify de Rich Bravo Art por Webstar') },
  { name: 'GoldieXO', filter: 'media', category: l('Music & Entertainment', 'Música y entretenimiento'), url: 'https://goldiexo.com', image: '/images/built/goldiexo.jpg', alt: l('Screenshot of the GoldieXO website', 'Captura del sitio web de GoldieXO') },
]

export const steps = {
  title: l('How it works', 'Cómo funciona'),
  items: [
    { title: l('Tell us about your business', 'Cuéntanos de tu negocio'), body: l('Answer a simple 10-minute questionnaire and send a few photos.', 'Responde un cuestionario sencillo de 10 minutos y envíanos algunas fotos.') },
    { title: l('We build your website', 'Construimos tu sitio web'), body: l('Within 5 days you get a preview link to review. Ask for changes until you love it.', 'En 5 días recibes un enlace para revisarlo. Pide cambios hasta que te encante.') },
    { title: l('Go live and get customers', 'Publica y consigue clientes'), body: l('We handle the hosting (the computer that keeps your site online), updates and support.', 'Nos encargamos del hosting (el servidor que mantiene tu sitio en línea), las actualizaciones y el soporte.') },
  ],
}

export const benefits = {
  title: l('Everything a local business needs, in plain words', 'Todo lo que un negocio local necesita, en palabras simples'),
  items: [
    { title: l('Save time', 'Ahorra tiempo'), body: l('We build and update your website, so you can get back to your customers.', 'Construimos y actualizamos tu sitio para que vuelvas con tus clientes.'), icon: 'clock' },
    { title: l('Get found on Google', 'Aparece en Google'), body: l('We set up your Google profile so people nearby can find you on Google and Google Maps.', 'Configuramos tu perfil de Google para que la gente cerca de ti te encuentre en Google y Google Maps.'), icon: 'map-pin' },
    { title: l('Never lose a lead', 'No pierdas ningún cliente'), body: l('Every quote request and call lands on your phone, so no customer slips away.', 'Cada solicitud de cotización y llamada llega a tu teléfono para que ningún cliente se escape.'), icon: 'inbox' },
    { title: l('Take bookings', 'Recibe reservas'), body: l('Customers pick a time and book online, even while you are working or asleep.', 'Tus clientes eligen un horario y reservan en línea, incluso cuando estás trabajando o durmiendo.'), icon: 'calendar' },
    { title: l('Sell online', 'Vende en línea'), body: l('Add a simple online store and get paid by card, with no tech skills needed.', 'Agrega una tienda en línea sencilla y cobra con tarjeta, sin saber de tecnología.'), icon: 'shopping-bag' },
    { title: l('Free social scheduler', 'Programador social gratis'), body: l('Plan TikTok, Instagram, Facebook and YouTube posts on one calendar. Included free with every plan — connect your accounts in your client portal.', 'Planifica publicaciones de TikTok, Instagram, Facebook y YouTube en un solo calendario. Incluido gratis en todos los planes: conecta tus cuentas en tu portal de cliente.'), icon: 'calendar-check' },
    { title: l('Look professional', 'Luce profesional'), body: l('A clean, fast website that works on every phone builds trust the moment people visit.', 'Un sitio limpio y rápido que funciona en cualquier teléfono genera confianza desde la primera visita.'), icon: 'badge-check' },
  ],
}

export const pricingCopy = {
  title: l('Simple pricing. No page limits.', 'Precios simples. Sin límite de páginas.'),
  sub: l('Every plan is a complete website built for you — with our free social media scheduler included.', 'Todos los planes incluyen un sitio web completo hecho por nosotros, con nuestro programador de redes sociales gratis incluido.'),
  monthly: l('Monthly', 'Mensual'),
  yearly: l('Yearly', 'Anual'),
  yearlyNote: l('2 months free + setup waived', '2 meses gratis + sin costo de inicio'),
  perMonth: l('/mo', '/mes'),
  perYear: l('/yr', '/año'),
  setup: l('$50 one-time setup', '$50 de inicio (pago único)'),
  setupWaived: l('Setup fee waived', 'Sin costo de inicio'),
  twoMonthsFree: l('2 months free', '2 meses gratis'),
  choose: l('Choose this plan', 'Elegir este plan'),
  toggleLabel: l('Billing period', 'Periodo de facturación'),
  footnote: l('Domain $20/year · Business email $5/month · No long-term contract · Cancel anytime', 'Dominio $20/año · Correo empresarial $5/mes · Sin contrato a largo plazo · Cancela cuando quieras'),
}

export const faq = {
  title: l('Questions owners ask us', 'Preguntas que nos hacen los dueños'),
  items: [
    { q: l('How fast is my website live?', '¿Qué tan rápido estará en línea mi sitio?'), a: l('Within 5 business days after we receive your completed questionnaire, photos and payment. You get a preview link first, and nothing goes live until you say yes.', 'En 5 días hábiles después de recibir tu cuestionario completo, tus fotos y el pago. Primero recibes un enlace de vista previa y nada se publica hasta que tú lo apruebes.') },
    { q: l('What do you need from me?', '¿Qué necesitan de mí?'), a: l('A 10-minute questionnaire about your business, your logo if you have one, and a few photos of your work, team or location. No photos? We can help you choose some.', 'Un cuestionario de 10 minutos sobre tu negocio, tu logo si tienes uno y algunas fotos de tu trabajo, tu equipo o tu local. ¿No tienes fotos? Te ayudamos a elegirlas.') },
    { q: l('What if I already have a website?', '¿Y si ya tengo un sitio web?'), a: l('No problem. We can replace it with a new one and connect your existing domain (your web address), so customers keep finding you at the same place.', 'No hay problema. Lo reemplazamos por uno nuevo y conectamos tu dominio actual (tu dirección web) para que tus clientes te sigan encontrando en el mismo lugar.') },
    { q: l('Can I cancel?', '¿Puedo cancelar?'), a: l('Yes. There is no long-term contract. Cancel anytime and you will not be billed again.', 'Sí. No hay contrato a largo plazo. Cancela cuando quieras y no se te cobrará de nuevo.') },
    { q: l('Do you speak Spanish?', '¿Hablan español?'), a: l('Yes. We can build your website in English, Spanish or both, and our support team answers in either language.', 'Sí. Podemos crear tu sitio en inglés, en español o en ambos, y nuestro equipo de soporte responde en cualquiera de los dos idiomas.') },
    { q: l('Is the social media scheduler really free?', '¿El programador de redes sociales es realmente gratis?'), a: l('Yes. The scheduler tool is included free with every plan, including Get Online. Connect your TikTok, Instagram, Facebook and YouTube accounts in your client portal, plan posts on one calendar, and approve them from one queue. If you would rather we create and post the content for you, that is the optional Social Labs done-for-you service.', 'Sí. La herramienta está incluida gratis en todos los planes, incluido Ponte en línea. Conecta tus cuentas de TikTok, Instagram, Facebook y YouTube en tu portal de cliente, planifica en un solo calendario y aprueba desde una sola cola. Si prefieres que creemos y publiquemos el contenido por ti, ese es el servicio opcional Social Labs.') },
    { q: l('What does it cost?', '¿Cuánto cuesta?'), a: l('$50 one-time setup, then Get Online $19.99/mo, Get Customers $44.99/mo or Grow $89.99/mo. Pay annually and you get 2 months free with the setup waived. Every plan includes a complete website and the free social media scheduler.', 'Tarifa inicial única de $50, después Ponte en línea $19.99/mes, Consigue Clientes $44.99/mes o Crece $89.99/mes. Con pago anual tienes 2 meses gratis y sin tarifa inicial. Todos los planes incluyen sitio completo y programador de redes sociales gratis.') },
    { q: l('What if I do not like it?', '¿Y si no me gusta?'), a: l('You approve a preview before launch, and every plan has a 30-day money-back guarantee. No long-term contract.', 'Apruebas una vista previa antes del lanzamiento, y todos los planes tienen garantía de devolución de 30 días. Sin contrato a largo plazo.') },
    { q: l('How fast will you reply?', '¿Qué tan rápido responden?'), a: l('A real person replies within one business day, in English or Spanish. Call (239) 205-0449 or message us anytime.', 'Una persona real responde en un día hábil, en inglés o español. Llama al (239) 205-0449 o escríbenos cuando quieras.') },
    { q: l('What counts as an edit?', '¿Qué cuenta como un cambio?'), a: l('Any change you ask for, like new hours, a new photo, a new price or a new section. Each plan includes a set number of edits a month, and we make them for you.', 'Cualquier cambio que pidas, como un nuevo horario, una foto, un precio o una sección nueva. Cada plan incluye una cantidad de cambios al mes y nosotros los hacemos por ti.') },
  ],
}

export const form = {
  title: l('Get My Website', 'Quiero mi sitio web'),
  sub: l('Tell us a little about your business. We’ll reply within one business day.', 'Cuéntanos un poco de tu negocio. Te respondemos en un día hábil.'),
  name: l('Your name', 'Tu nombre'),
  business: l('Business name', 'Nombre del negocio'),
  phone: l('Phone', 'Teléfono'),
  email: l('Email', 'Correo electrónico'),
  type: l('What kind of business?', '¿Qué tipo de negocio tienes?'),
  plan: l('Plan', 'Plan'),
  message: l('Anything else we should know? (optional)', '¿Algo más que debamos saber? (opcional)'),
  choose: l('Choose one', 'Elige una opción'),
  other: l('Other', 'Otro'),
  submit: l('Send my request', 'Enviar mi solicitud'),
  sending: l('Sending…', 'Enviando…'),
  success: l('Thank you! We got your request and will reply within one business day.', '¡Gracias! Recibimos tu solicitud y te respondemos en un día hábil.'),
  error: l(`Something went wrong and your request was not sent. Please call ${BRAND.phone.display} and we will help you right away.`, `Algo salió mal y tu solicitud no se envió. Por favor llama al ${BRAND.phone.display} y te ayudamos de inmediato.`),
  invalid: l('Please check your name, phone and email, then try again.', 'Revisa tu nombre, teléfono y correo e inténtalo de nuevo.'),
  required: l('Required', 'Obligatorio'),
}

export const footer = {
  tagline: l('Websites for local businesses, built for you in 5 days.', 'Sitios web para negocios locales, listos en 5 días.'),
  services: l('Services', 'Servicios'),
  customers: l('Customers', 'Clientes'),
  seeAllExamples: (count: number) => l(`See all ${count} examples`, `Ver los ${count} ejemplos`),
  company: l('Company', 'Empresa'),
  resources: l('Resources', 'Recursos'),
  about: l('About us', 'Sobre nosotros'),
  privacy: l('Privacy', 'Privacidad'),
  terms: l('Terms', 'Términos'),
  rights: l('All rights reserved.', 'Todos los derechos reservados.'),
}

export const demoBar = {
  back: l('Back to examples', 'Volver a los ejemplos'),
  notice: l('This is an example design.', 'Este es un diseño de ejemplo.'),
  want: l('Want one like this?', '¿Quieres uno así?'),
  cta: l('Get My Website — $50 + $19.99/mo', 'Quiero mi sitio — $50 + $19.99/mes'),
  ctaShort: l('Get My Website', 'Quiero mi sitio'),
}

export const demoLabels = {
  nav: { home: l('Home', 'Inicio'), reviews: l('Reviews', 'Reseñas'), services: l('Services', 'Servicios'), about: l('About', 'Nosotros'), why: l('Why us', 'Por qué elegirnos'), gallery: l('Gallery', 'Galería'), contact: l('Contact', 'Contacto') },
  callNow: l('Call', 'Llamar'),
  servicesTitle: l('What we offer', 'Lo que ofrecemos'),
  aboutTitle: l('About us', 'Sobre nosotros'),
  whyTitle: l('Why choose us', 'Por qué elegirnos'),
  galleryTitle: l('Gallery', 'Galería'),
  hoursTitle: l('Hours', 'Horario'),
  locationTitle: l('Find us', 'Dónde estamos'),
  contactTitle: l('Get in touch', 'Escríbenos'),
  contactSub: l('Send us a message and we will get back to you soon.', 'Envíanos un mensaje y te respondemos pronto.'),
  fphone: l('Phone', 'Teléfono'),
  fservice: l('What do you need?', '¿Qué necesitas?'),
  fname: l('Name', 'Nombre'),
  femail: l('Email', 'Correo'),
  fmsg: l('How can we help?', '¿En qué podemos ayudarte?'),
  send: l('Send message', 'Enviar mensaje'),
  sentDemo: l('This is an example form, so nothing was sent. On your website this message would reach you.', 'Este es un formulario de ejemplo, así que no se envió nada. En tu sitio este mensaje te llegaría a ti.'),
  rights: l(`Example design by ${BRAND.name}.`, `Diseño de ejemplo por ${BRAND.name}.`),
}

export const planOptions = [
  { value: 'get-online', label: l('Get Online — $19.99/mo', 'Ponte en línea — $19.99/mes') },
  { value: 'get-customers', label: l('Get Customers — $44.99/mo', 'Consigue clientes — $44.99/mes') },
  { value: 'grow', label: l('Grow — $89.99/mo', 'Crece — $89.99/mes') },
  { value: 'not-sure', label: l('Not sure yet', 'Aún no lo sé') },
]

export const homeSeo = {
  title: l(`Small business websites in 5 days for $50 | ${BRAND.name}`, `Sitios web para negocios en 5 días por $50 | ${BRAND.name}`),
  description: l(
    'Webstar builds your small business website in 5 days for a $50 setup, then $19.99/mo. Done for you, hosting included, no long-term contract. English and Spanish support.',
    'Webstar crea el sitio web de tu negocio en 5 días con $50 de inicio y luego $19.99/mes. Hecho por nosotros, hosting incluido, sin contrato a largo plazo. Atención en inglés y español.',
  ),
}

