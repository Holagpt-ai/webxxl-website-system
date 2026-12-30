import { l } from '@/content/types'

export const checkoutCopy = {
  eyebrow: l('Checkout', 'Pago'),
  title: l('Get your website started', 'Empieza tu sitio web'),
  sub: l(
    'Pick a plan, tell us about your business and review your order. Every plan includes the free social media scheduler. No long-term contract, 30-day money-back guarantee.',
    'Elige un plan, cuéntanos de tu negocio y revisa tu pedido. Todos los planes incluyen el programador de redes sociales gratis. Sin contrato a largo plazo, garantía de devolución de 30 días.',
  ),
  talkFirst: l('Not ready? Talk to us first', '¿No estás listo? Habla con nosotros primero'),
  stepLabel: l('Step {n} of 4', 'Paso {n} de 4'),
  steps: [l('Plan', 'Plan'), l('Details', 'Datos'), l('Add-ons', 'Extras'), l('Review', 'Revisar')],

  planTitle: l('Choose your plan', 'Elige tu plan'),
  billingLabel: l('Billing', 'Facturación'),
  monthly: l('Monthly', 'Mensual'),
  annual: l('Annual', 'Anual'),
  annualNote: l('2 months free + $50 setup free', '2 meses gratis + configuración de $50 gratis'),
  monthlyNote: l('$50 one-time setup', 'Configuración única de $50'),
  mostPopular: l('Most popular', 'Más popular'),
  perMonth: l('/mo', '/mes'),
  perYear: l('/yr', '/año'),

  detailsTitle: l('Tell us about your business', 'Cuéntanos de tu negocio'),
  businessName: l('Business name', 'Nombre del negocio'),
  ownerName: l('Owner name', 'Nombre del dueño'),
  email: l('Email', 'Correo electrónico'),
  phone: l('Phone', 'Teléfono'),
  city: l('City', 'Ciudad'),
  industry: l('Industry', 'Tipo de negocio'),
  industryHint: l('e.g. Restaurant, plumbing, salon', 'Ej. Restaurante, plomería, salón'),
  optional: l('optional', 'opcional'),
  fixErrors: l('Please complete the highlighted fields.', 'Completa los campos marcados.'),
  invalidEmail: l('Enter a valid email address.', 'Escribe un correo válido.'),
  invalidPhone: l('Enter a valid phone number.', 'Escribe un teléfono válido.'),
  required: l('This field is required.', 'Este campo es obligatorio.'),

  addonsTitle: l('Add extras (optional)', 'Agrega extras (opcional)'),
  addonsSub: l('Add or remove any time. Nothing here is required.', 'Agrega o quita cuando quieras. Nada aquí es obligatorio.'),
  perYearUnit: l('/yr', '/año'),
  perMonthUnit: l('/mo', '/mes'),

  reviewTitle: l('Review your order', 'Revisa tu pedido'),
  dueToday: l('Due today', 'A pagar hoy'),
  thenMonthly: l('Then every month', 'Luego cada mes'),
  thenYearly: l('Then every year', 'Luego cada año'),
  free: l('Free', 'Gratis'),
  oneTime: l('one-time', 'único'),
  runningTotal: l('Your total', 'Tu total'),
  yourDetails: l('Your details', 'Tus datos'),
  edit: l('Edit', 'Editar'),
  billingTerms: l(
    'Subscriptions renew until you cancel. Cancel anytime from your client portal or by calling us. 30-day money-back.',
    'Las suscripciones se renuevan hasta que canceles. Cancela cuando quieras desde tu portal o llamándonos. Garantía de 30 días.',
  ),

  back: l('Back', 'Atrás'),
  next: l('Continue', 'Continuar'),
  checkout: l('Checkout', 'Pagar'),
  processing: l('Please wait...', 'Espera un momento...'),
  call: l('Call', 'Llamar'),
  callUs: l('Call (239) 205-0449', 'Llamar al (239) 205-0449'),

  unavailableTitle: l('Online checkout opening soon', 'El pago en línea abre pronto'),
  unavailableBody: l(
    'Online checkout opening soon. Call us or request a callback and we will finish your order together.',
    'El pago en línea abre pronto. Llámanos o pide que te llamemos y terminamos tu pedido juntos.',
  ),
  emailedYes: l(
    'We received your order summary and will call you shortly. No payment was taken.',
    'Recibimos el resumen de tu pedido y te llamaremos pronto. No se cobró nada.',
  ),
  emailedNo: l(
    'We could not send your order summary automatically. Please call us so nothing gets lost. No payment was taken.',
    'No pudimos enviar el resumen automáticamente. Llámanos para que no se pierda nada. No se cobró nada.',
  ),
  errorTitle: l('We could not start secure checkout', 'No pudimos iniciar el pago seguro'),
  errorBody: l(
    'Something went wrong on our side. No payment was taken. Please call us or try again in a minute.',
    'Algo salió mal de nuestro lado. No se cobró nada. Llámanos o inténtalo de nuevo en un minuto.',
  ),
  invalidBody: l('Some details look incorrect. Go back and check them.', 'Algunos datos parecen incorrectos. Regresa y revísalos.'),
  tryAgain: l('Try again', 'Intentar de nuevo'),

  successTitlePaid: l('Payment received. Welcome to Webstar!', '¡Pago recibido! Bienvenido a Webstar.'),
  successBodyPaid: l(
    'Your receipt is on its way by email. We will contact you within one business day to start your 5-day build.',
    'Tu recibo va en camino por correo. Te contactaremos en un día hábil para empezar tu sitio en 5 días.',
  ),
  successTitleUnknown: l('Thanks. We are confirming your order', 'Gracias. Estamos confirmando tu pedido'),
  successBodyUnknown: l(
    'We could not confirm the payment status on this page. If you completed payment you will get an email receipt. If not, call us and we will sort it out.',
    'No pudimos confirmar el estado del pago en esta página. Si completaste el pago recibirás un recibo por correo. Si no, llámanos y lo resolvemos.',
  ),
  cancelTitle: l('Checkout canceled. You were not charged.', 'Pago cancelado. No se te cobró.'),
  cancelBody: l(
    'Your order was not placed. You can go back and pick up where you left off, or call us.',
    'Tu pedido no se realizó. Puedes regresar y continuar donde te quedaste, o llamarnos.',
  ),
  backToCheckout: l('Back to checkout', 'Volver al pago'),
  backHome: l('Back to home', 'Volver al inicio'),
}
