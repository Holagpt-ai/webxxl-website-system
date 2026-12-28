import type { Localized } from '@/lib/i18n/localize'
import { l } from '@/content/types'
import { BRAND } from '@/config/brand'

export const eyebrows = {
  examples: l('SEE IT BEFORE YOU BUY', 'MÍRALO ANTES DE COMPRAR'),
  steps: l('HOW IT WORKS', 'CÓMO FUNCIONA'),
  benefits: l('WHAT YOU GET', 'LO QUE RECIBES'),
  scheduler: l('FREE SOCIAL SCHEDULER INCLUDED', 'PROGRAMADOR SOCIAL GRATIS INCLUIDO'),
  withWithout: l('THE DIFFERENCE', 'LA DIFERENCIA'),
  pricing: l('PRICING', 'PRECIOS'),
  faq: l('FAQ', 'PREGUNTAS FRECUENTES'),
  form: l('GET STARTED', 'EMPIEZA HOY'),
}

export type TitlePart = string | [string]

export const heroV3 = {
  eyebrow: l('DONE-FOR-YOU WEBSITES FOR LOCAL BUSINESS', 'SITIOS WEB HECHOS POR NOSOTROS PARA NEGOCIOS LOCALES'),
  title: {
    en: ['We’ll build your small business website in ', ['5 days'], ' for ', ['$50'], '. Then just $19.99/mo.'] as TitlePart[],
    es: ['Creamos el sitio web de tu negocio en ', ['5 días'], ' por ', ['$50'], '. Después, solo $19.99 al mes.'] as TitlePart[],
  },
  trust: [
    l('10 live sites below', '10 sitios en línea abajo'),
    l('English & Spanish support', 'Atención en inglés y español'),
    l('No long-term contract', 'Sin contrato a largo plazo'),
    l('30-day money-back', 'Garantía de 30 días'),
  ],
  note: l('Real people. English & Spanish.', 'Gente real. Inglés y español.'),
  schedulerBadge: l('Free social media scheduler included with every plan', 'Programador de redes sociales gratis incluido en todos los planes'),
  photoA: l('A barber giving a haircut in his shop', 'Un barbero cortando el cabello en su barbería'),
  photoB: l('A smiling shop owner leaning on a shipping box', 'Una dueña de tienda sonriendo junto a una caja de envío'),
  review: {
    stars: l('5 out of 5 stars', '5 de 5 estrellas'),
    quote: l('Found them on Google, booked in 2 minutes.', 'Los encontré en Google y reservé en 2 minutos.'),
    booking: l('New booking — Thu 10:30 AM · Haircut', 'Nueva reserva — jue 10:30 AM · Corte de cabello'),
    today: l('Today', 'Hoy'),
    illustration: l('Illustration', 'Ilustración'),
  },
  live: { big: l('Live in 5 days', 'En línea en 5 días'), small: l('from your questionnaire', 'a partir de tu cuestionario') },
}

export const noteExamples = l('real sites first, then pick a style', 'primero sitios reales, luego elige un estilo')
export const notePricing = l('most owners pick this one', 'la mayoría elige este')

export const compare = {
  eyebrow: l(`WHAT MAKES ${BRAND.nameUpper} DIFFERENT`, `LO QUE HACE DIFERENTE A ${BRAND.nameUpper}`),
  title: l('Say goodbye to DIY builders and agencies', 'Dile adiós a los creadores de sitios y a las agencias'),
  sub: l('Get the best of both, without the cost, the time, or the tinkering.', 'Lo mejor de los dos mundos, sin el costo, sin el tiempo y sin las complicaciones.'),
  best: l('BEST', 'MEJOR'),
  feature: l('What you get', 'Lo que recibes'),
  cols: [l(BRAND.name, BRAND.name), l('DIY builders', 'Creadores de sitios'), l('Agencies', 'Agencias')],
  yes: l('Yes', 'Sí'),
  no: l('No', 'No'),
  rows: [
    { label: l('Done-for-you design & content', 'Diseño y contenido hechos por nosotros'), v: [{ ok: true }, { ok: false, note: l('You do it', 'Lo haces tú') }, { ok: true }] },
    { label: l('Launch in 5 days', 'En línea en 5 días'), v: [{ ok: true }, { ok: false }, { ok: false }] },
    { label: l('Edits done for you every month', 'Cambios hechos por nosotros cada mes'), v: [{ ok: true }, { ok: false, note: l('You do them', 'Los haces tú') }, { ok: false, note: l('Extra fee', 'Cobro extra') }] },
    { label: l('Google profile set up', 'Perfil de Google configurado'), v: [{ ok: true }, { ok: false }, { ok: false, note: l('Often extra', 'Suele ser extra') }] },
    { label: l('Lead inbox (never lose a quote)', 'Bandeja de clientes (no pierdas ninguna cotización)'), v: [{ ok: true }, { ok: false }, { ok: false }] },
    { label: l('Free social scheduler for all your socials', 'Programador social gratis para todas tus redes'), v: [{ ok: true, note: l('Every plan', 'Todos los planes') }, { ok: false, note: l('Extra app, extra fee', 'Otra app, otro costo') }, { ok: false, note: l('Extra fee', 'Cobro extra') }] },
    { label: l('Booking & online store', 'Reservas y tienda en línea'), v: [{ ok: true }, { ok: true, note: l('You set it up', 'Lo configuras tú') }, { ok: true, note: l('Usually extra', 'Suele ser extra') }] },
    { label: l('Support in English & Spanish', 'Atención en inglés y español'), v: [{ ok: true }, { ok: false }, { ok: false, note: l('Depends', 'Depende') }] },
  ] as { label: Localized; v: { ok: boolean; note?: Localized }[] }[],
  cost: {
    label: l('Total cost', 'Costo total'),
    v: [
      l('$50 once + $19.99/mo', '$50 una vez + $19.99/mes'),
      l('$500/yr + endless tinkering', '$500/año + horas de complicaciones'),
      l('$1,500 to $3,000 setup + maintenance', '$1,500 a $3,000 de inicio + mantenimiento'),
    ],
  },
  frustration: {
    label: l('Biggest frustration', 'La mayor frustración'),
    v: [
      l('Nothing to figure out — we do it', 'Nada que resolver: lo hacemos nosotros'),
      l('Hours lost learning the tool', 'Horas perdidas aprendiendo la herramienta'),
      l('Slow and expensive', 'Lento y caro'),
    ],
  },
  cta: l('Get My Website', 'Quiero mi sitio web'),
}

export const stepsV3 = {
  title: l('Live in three simple steps', 'En línea en tres pasos simples'),
  items: [
    { n: '01', pill: l('10-minute questionnaire', 'Cuestionario de 10 minutos'), title: l('Tell us about your business', 'Cuéntanos de tu negocio'), body: l('Answer a simple questionnaire and send a few photos.', 'Responde un cuestionario sencillo y envíanos algunas fotos.') },
    { n: '02', pill: l('5 days', '5 días'), title: l('We build your website', 'Construimos tu sitio web'), body: l('You get a preview link to review. Ask for changes until you love it.', 'Recibes un enlace de vista previa. Pide cambios hasta que te encante.') },
    { n: '03', pill: l('30-minute training call', 'Llamada de 30 minutos'), title: l('Go live and get customers', 'Publica y consigue clientes'), body: l('We show you how it works on a short call, then handle hosting, updates and support.', 'Te mostramos cómo funciona en una llamada corta y nos encargamos del hosting, las actualizaciones y el soporte.') },
  ],
  cta: l('Get My Website', 'Quiero mi sitio web'),
}

export const withWithout = {
  title: l(`Your business, with and without ${BRAND.name}`, `Tu negocio, con y sin ${BRAND.name}`),
  withTitle: l(`Websites with ${BRAND.name}`, `Sitios web con ${BRAND.name}`),
  withoutTitle: l(`Websites without ${BRAND.name}`, `Sitios web sin ${BRAND.name}`),
  withItems: [
    l('A website built for you in 5 days', 'Un sitio web hecho por nosotros en 5 días'),
    l('Edits done for you every month', 'Cambios hechos por nosotros cada mes'),
    l('Quote requests sent to your phone', 'Solicitudes de cotización directo a tu teléfono'),
    l('Your Google profile set up', 'Tu perfil de Google configurado'),
    l('Free social scheduler for TikTok, Instagram, Facebook & YouTube', 'Programador social gratis para TikTok, Instagram, Facebook y YouTube'),
    l('Help in English and Spanish', 'Ayuda en inglés y español'),
    l('No long-term contract', 'Sin contrato a largo plazo'),
  ],
  withoutItems: [
    l('Weeks of doing it yourself', 'Semanas haciéndolo tú mismo'),
    l('Thousands of dollars up front for an agency', 'Miles de dólares por adelantado a una agencia'),
    l('Quote requests lost in a forgotten inbox', 'Cotizaciones perdidas en un correo olvidado'),
    l('A site people cannot find on Google', 'Un sitio que la gente no encuentra en Google'),
    l('Changes that cost extra or never happen', 'Cambios que cuestan extra o nunca se hacen'),
    l('Nobody to call when you get stuck', 'Nadie a quien llamar cuando te atoras'),
    l('Another monthly bill for a posting app', 'Otra mensualidad por una app para publicar'),
  ],
}

export const faqBox = {
  title: l('Still have questions?', '¿Todavía tienes preguntas?'),
  body: l('Talk to a real person. We answer in English and Spanish.', 'Habla con una persona real. Respondemos en inglés y español.'),
  call: l('Call', 'Llama'),
  email: l('Email', 'Escribe'),
}

export const exampleList = {
  showAll: (n: number) => l(`Show all ${n} examples`, `Ver los ${n} ejemplos`),
  showLess: l('Show fewer examples', 'Ver menos ejemplos'),
}

export const chat = {
  open: l('Open chat', 'Abrir chat'),
  close: l('Close chat', 'Cerrar chat'),
  label: l('Questions?', '¿Preguntas?'),
  header: l(`${BRAND.name} — We reply fast`, `${BRAND.name} — Respondemos rápido`),
  greeting: l('Hi! Questions about getting your website built?', '¡Hola! ¿Preguntas sobre cómo hacer tu sitio web?'),
  honest: l('This is a quick-help menu, not a live chat. A real person replies to every message.', 'Este es un menú de ayuda rápida, no un chat en vivo. Una persona real responde cada mensaje.'),
  pricing: l('Pricing', 'Precios'),
  examples: l('See examples', 'Ver ejemplos'),
  person: l('Talk to a person', 'Hablar con una persona'),
  back: l('Back', 'Atrás'),
  call: l(`Call ${BRAND.phone.display}`, `Llamar al ${BRAND.phone.display}`),
  or: l('Or send us a message:', 'O envíanos un mensaje:'),
  name: l('Your name', 'Tu nombre'),
  contact: l('Phone or email', 'Teléfono o correo'),
  message: l('Your message', 'Tu mensaje'),
  send: l('Send message', 'Enviar mensaje'),
  sending: l('Sending…', 'Enviando…'),
  success: l('Thanks! We got your message and will reply soon.', '¡Gracias! Recibimos tu mensaje y te responderemos pronto.'),
  error: l(`Your message was not sent. Please call ${BRAND.phone.display} and we will help you right away.`, `Tu mensaje no se envió. Por favor llama al ${BRAND.phone.display} y te ayudamos de inmediato.`),
  invalid: l('Please add your name, a phone or email, and a message.', 'Agrega tu nombre, un teléfono o correo y un mensaje.'),
}

export const scheduler = {
  title: l('Plan once. Post everywhere.', 'Planifica una vez. Publica en todas partes.'),
  sub: l(
    'Every Webstar plan includes our social media scheduler free — no extra app, no extra monthly bill. Connect your accounts in your client portal, plan your week on one calendar, and keep every post in one queue.',
    'Todos los planes de Webstar incluyen nuestro programador de redes sociales gratis: sin otra app y sin otra mensualidad. Conecta tus cuentas en tu portal de cliente, planifica tu semana en un solo calendario y mantén cada publicación en una sola cola.',
  ),
  platforms: ['TikTok', 'Instagram', 'Facebook', 'YouTube'],
  points: [
    { title: l('One calendar for every social', 'Un calendario para todas tus redes'), body: l('See your whole week at a glance instead of jumping between apps.', 'Ve toda tu semana de un vistazo sin saltar entre aplicaciones.'), subs: [l('Plan a week of posts in one sitting', 'Planifica una semana de publicaciones en una sola sesión'), l('Spot empty days before they happen', 'Detecta los días vacíos antes de que pasen')] },
    { title: l('Queue and approvals', 'Cola y aprobaciones'), body: l('Line posts up in the queue and approve them before anything goes out.', 'Pon tus publicaciones en cola y apruébalas antes de que salga cualquier cosa.'), subs: [l('Nothing posts without your yes', 'Nada se publica sin tu aprobación'), l('Approve, edit or skip with one tap', 'Aprueba, edita o salta con un toque'), l('You always have the final say', 'Tú siempre tienes la última palabra')] },
    { title: l('Included with every plan', 'Incluido en todos los planes'), body: l('Get Online, Get Customers and Grow all include the scheduler tool free. Want us to create and post for you? That is the optional Social Labs service.', 'Ponte en línea, Consigue clientes y Crece incluyen la herramienta gratis. ¿Quieres que creemos y publiquemos por ti? Ese es el servicio opcional Social Labs.'), subs: [l('No extra app, no extra monthly bill', 'Sin otra app y sin otra mensualidad'), l('Social Labs is optional if you want it done for you', 'Social Labs es opcional si quieres que lo hagamos por ti')] },
  ],
  ai: {
    badge: l('Coming soon', 'Muy pronto'),
    title: l('An AI assistant is on our roadmap', 'Un asistente de IA está en nuestro plan'),
    body: l(
      'We are building an assistant that learns your brand, your services and your offers, then drafts a week of posts for you. You approve each one — or set your own autopilot rules. It is not live yet; the scheduler above is included with your plan today.',
      'Estamos creando un asistente que aprende tu marca, tus servicios y tus ofertas, y luego redacta una semana de publicaciones para ti. Tú apruebas cada una, o defines tus propias reglas de piloto automático. Aún no está disponible; el programador de arriba ya viene incluido en tu plan hoy.',
    ),
    subs: [
      l('Learns your brand voice', 'Aprende la voz de tu marca'),
      l('Drafts a week of posts', 'Redacta una semana de publicaciones'),
      l('Your approvals, or autopilot rules you set', 'Tus aprobaciones, o reglas de piloto automático que tú defines'),
    ],
  },
  cta: l('Get My Website', 'Quiero mi sitio web'),
  note: l('Connect your social accounts from your client portal after you sign up.', 'Conecta tus redes sociales desde tu portal de cliente después de registrarte.'),
  mock: {
    title: l('Your week', 'Tu semana'),
    queue: l('Queue', 'Cola'),
    approved: l('Approved', 'Aprobado'),
    waiting: l('Waiting approval', 'Esperando aprobación'),
    days: [
      l('Mon', 'Lun'), l('Tue', 'Mar'), l('Wed', 'Mié'), l('Thu', 'Jue'), l('Fri', 'Vie'),
    ],
    posts: [
      { platform: 'TikTok', text: l('New work video', 'Video de trabajo nuevo'), day: 0 },
      { platform: 'Instagram', text: l('Before & after', 'Antes y después'), day: 1 },
      { platform: 'Facebook', text: l('Weekend special', 'Especial de fin de semana'), day: 3 },
      { platform: 'YouTube', text: l('How we do it', 'Cómo lo hacemos'), day: 4 },
    ],
  },
}
