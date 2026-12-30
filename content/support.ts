import type { IconName } from '@/lib/icons'
import type { Localized } from '@/lib/i18n/localize'
import { l, type FaqItem } from './types'

/** Help center categories. Add articles to a category's `faq` or add a new category. */
export type SupportCategory = {
  slug: string
  icon: IconName
  title: Localized
  description: Localized
  faq: FaqItem[]
}

export const supportCategories: SupportCategory[] = [
  {
    slug: 'getting-started', icon: 'rocket',
    title: l('Getting started', 'Primeros pasos'),
    description: l('Onboarding, timelines and what to prepare.', 'Incorporación, plazos y qué preparar.'),
    faq: [
      { question: l('What happens after I submit a project?', '¿Qué pasa después de enviar un proyecto?'), answer: l('We review your details and contact you within one business day to schedule a strategy call.', 'Revisamos tus datos y te contactamos en un día hábil para agendar una llamada estratégica.') },
      { question: l('What should I prepare?', '¿Qué debo preparar?'), answer: l('Your logo, services list, service areas and any photos you want to use. We will guide you through the rest.', 'Tu logo, lista de servicios, zonas y fotos que quieras usar. Te guiaremos con el resto.') },
    ],
  },
  {
    slug: 'websites', icon: 'monitor',
    title: l('Websites', 'Sitios web'),
    description: l('Content changes, pages and design.', 'Cambios de contenido, páginas y diseño.'),
    faq: [
      { question: l('How do I request a change?', '¿Cómo pido un cambio?'), answer: l('Message us what to change — new hours, photo, price or section. Edits are included every month (2, 4 or 8 by plan) and we reply within one business day.', 'Escríbenos qué cambiar: horario, foto, precio o sección. Los cambios están incluidos cada mes (2, 4 u 8 según el plan) y respondemos en un día hábil.') },
    ],
  },
  {
    slug: 'crm', icon: 'users',
    title: l('Quote requests & scheduler', 'Cotizaciones y programador'),
    description: l('Your lead inbox, follow-ups and free social scheduler.', 'Tu bandeja de clientes, seguimientos y programador social gratis.'),
    faq: [
      { question: l('Where do quote requests go?', '¿A dónde llegan las cotizaciones?'), answer: l('Straight to your lead inbox and email, so you can reply fast from your phone.', 'Directo a tu bandeja de clientes y a tu correo, para responder rápido desde tu teléfono.') },
      { question: l('How does the free scheduler work?', '¿Cómo funciona el programador gratis?'), answer: l('Connect TikTok, Instagram, Facebook and YouTube in your portal, plan posts on one calendar and approve them. Nothing posts without your yes.', 'Conecta TikTok, Instagram, Facebook y YouTube en tu portal, planifica en un calendario y aprueba. Nada se publica sin tu sí.') },
    ],
  },
  {
    slug: 'hosting', icon: 'server',
    title: l('Hosting', 'Hosting'),
    description: l('Speed, the secure padlock and staying online.', 'Velocidad, el candado de seguridad y estar siempre en línea.'),
    faq: [
      { question: l('Is the secure padlock included?', '¿El candado de seguridad está incluido?'), answer: l('Yes — hosting and the browser padlock are included in every plan.', 'Sí: el hosting y el candado del navegador están incluidos en todos los planes.') },
    ],
  },
  {
    slug: 'domains', icon: 'globe',
    title: l('Domains', 'Dominios'),
    description: l('Registration, transfers and DNS.', 'Registro, transferencias y DNS.'),
    faq: [
      { question: l('Can you transfer my domain?', '¿Pueden transferir mi dominio?'), answer: l('Yes. We guide you through unlocking the domain and approving the transfer.', 'Sí. Te guiamos para desbloquear el dominio y aprobar la transferencia.') },
    ],
  },
  {
    slug: 'billing', icon: 'card',
    title: l('Billing', 'Facturación'),
    description: l('Plans, invoices and payments.', 'Planes, facturas y pagos.'),
    faq: [
      { question: l('How will I be billed?', '¿Cómo se me facturará?'), answer: l('Monthly plans are billed each month; annual plans save 2 months and waive the $50 setup. No long-term contract — cancel anytime and you will not be billed again.', 'Los planes mensuales se cobran cada mes; el anual ahorra 2 meses y exime la tarifa inicial de $50. Sin contrato a largo plazo: cancela cuando quieras y no se te cobrará de nuevo.') },
    ],
  },
  {
    slug: 'account', icon: 'usercog',
    title: l('Account', 'Cuenta'),
    description: l('Access, users and security.', 'Acceso, usuarios y seguridad.'),
    faq: [
      { question: l('Can I add team members?', '¿Puedo agregar miembros del equipo?'), answer: l('Yes. Tell your project lead who needs access.', 'Sí. Indica a tu líder de proyecto quién necesita acceso.') },
    ],
  },
  {
    slug: 'troubleshooting', icon: 'lifebuoy',
    title: l('Troubleshooting', 'Solución de problemas'),
    description: l('When something is not working.', 'Cuando algo no funciona.'),
    faq: [
      { question: l('My site seems down. What should I do?', 'Mi sitio parece caído. ¿Qué hago?'), answer: l('Contact us right away with the page address and what you see. We monitor availability and will investigate.', 'Contáctanos de inmediato con la dirección y lo que ves. Monitoreamos la disponibilidad e investigaremos.') },
    ],
  },
]
