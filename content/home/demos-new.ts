import { l } from '@/content/types'
import type { Localized } from '@/lib/i18n/localize'
import type { Demo, DemoService } from '@/content/home/demos'

const s = (nameEn: string, nameEs: string, price: string, descEn: string, descEs: string): DemoService => ({
  name: l(nameEn, nameEs),
  price,
  desc: l(descEn, descEs),
})
const w = (days: Localized, en: string, es = en) => ({ days, time: l(en, es) })
const MF = l('Monday – Friday', 'Lunes a viernes')
const SAT = l('Saturday', 'Sábado')
const SUN = l('Sunday', 'Domingo')
const MS = l('Monday – Saturday', 'Lunes a sábado')
const EVERY = l('Every day', 'Todos los días')
const CLOSED = ['Closed', 'Cerrado'] as const

export const newDemos: Demo[] = [
  {
    slug: 'massage', category: 'health', industry: l('Massage & Therapy', 'Masajes y terapia'), businessType: 'massage-therapy',
    business: 'Stillwater Massage & Wellness', city: 'Winter Park, FL', address: '640 Park Avenue South, Winter Park, FL 32789', phone: '(407) 555-0123', email: 'book@stillwaterwellness.example',
    font: 'serif', layout: 'split', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#2B2A28', accent: '#4A6B58', accentFg: '#FFFFFF', soft: '#EEF3EF' },
    tagline: l('Massage · Bodywork · Recovery', 'Masajes · Terapia corporal · Recuperación'),
    heroTitle: l('Quiet hands. Real relief.', 'Manos tranquilas. Alivio real.'),
    heroSub: l('Therapeutic massage for tight shoulders, tired backs and busy minds, in a calm room that is yours for the hour.', 'Masaje terapéutico para hombros tensos, espaldas cansadas y mentes ocupadas, en un cuarto tranquilo que es tuyo durante la hora.'),
    cta: l('Book a session', 'Reservar sesión'),
    services: [
      s('Relaxation massage', 'Masaje de relajación', '$95', 'Sixty minutes of slow, calming work.', 'Sesenta minutos de trabajo lento y relajante.'),
      s('Deep tissue', 'Tejido profundo', '$120', 'Focused pressure for knots and chronic tension.', 'Presión enfocada para nudos y tensión crónica.'),
      s('Prenatal massage', 'Masaje prenatal', '$105', 'Gentle, supportive care for expecting moms.', 'Cuidado suave y de apoyo para futuras mamás.'),
      s('Hot stone add-on', 'Piedras calientes', '+$25', 'Warm stones to loosen muscles faster.', 'Piedras calientes para soltar los músculos más rápido.'),
    ],
    about: l('Stillwater is a small studio run by licensed therapists. We listen first, adjust pressure to you and keep every room quiet, clean and private.', 'Stillwater es un pequeño estudio dirigido por terapeutas con licencia. Primero escuchamos, ajustamos la presión a ti y mantenemos cada sala tranquila, limpia y privada.'),
    why: [
      { title: l('Licensed therapists', 'Terapeutas con licencia'), desc: l('Trained, insured and focused on your comfort.', 'Capacitados, asegurados y enfocados en tu comodidad.') },
      { title: l('Pressure your way', 'Presión a tu medida'), desc: l('Tell us what feels right and we adjust.', 'Dinos qué se siente bien y lo ajustamos.') },
      { title: l('Easy online booking', 'Reserva fácil en línea'), desc: l('Pick a time in under a minute.', 'Elige tu hora en menos de un minuto.') },
    ],
    hours: [w(l('Tuesday – Saturday', 'Martes a sábado'), '10am – 7pm'), w(SUN, '11am – 4pm'), w(l('Monday', 'Lunes'), ...CLOSED)],
    imageBase: 'massage',
  },
  {
    slug: 'homecare', category: 'community', industry: l('Senior Home Care', 'Cuidado de mayores en casa'), businessType: 'senior-home-care',
    business: 'Harbor Light Home Care', city: 'Fort Myers, FL', address: '1500 Colonial Blvd, Suite 210, Fort Myers, FL 33907', phone: '(239) 555-0192', email: 'care@harborlighthomecare.example',
    font: 'sans', layout: 'stacked', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#1D2B36', accent: '#2F6F8F', accentFg: '#FFFFFF', soft: '#EAF3F7' },
    tagline: l('Care at home, for the people you love', 'Cuidado en casa para quienes más quieres'),
    heroTitle: l('Care that lets your loved one stay home.', 'Cuidado para que tu ser querido siga en casa.'),
    heroSub: l('Kind, trained caregivers for help with daily life, meals, medication reminders and company, on a schedule that fits your family.', 'Cuidadores amables y capacitados para ayudar con el día a día, las comidas, recordatorios de medicinas y compañía, con un horario que se ajusta a tu familia.'),
    cta: l('Request a free care visit', 'Pedir visita gratis'),
    services: [
      s('Companion care', 'Compañía', 'from $28/hr', 'Conversation, light housekeeping and outings.', 'Conversación, limpieza ligera y paseos.'),
      s('Personal care', 'Cuidado personal', 'from $32/hr', 'Help with bathing, dressing and getting around.', 'Ayuda con baño, vestido y movilidad.'),
      s('Meals & medication reminders', 'Comidas y recordatorios', 'from $28/hr', 'Healthy meals and gentle reminders on time.', 'Comidas saludables y recordatorios puntuales.'),
      s('Free care consultation', 'Consulta gratis', 'Free', 'We meet your family and build a care plan together.', 'Conocemos a tu familia y armamos juntos un plan de cuidado.'),
    ],
    about: l('Harbor Light is a local, family-run agency. We match every client with a caregiver who fits their personality, and we keep families updated so nobody has to wonder how the day went.', 'Harbor Light es una agencia local y familiar. Asignamos a cada cliente un cuidador que va con su personalidad y mantenemos informadas a las familias para que nadie tenga que preguntarse cómo estuvo el día.'),
    why: [
      { title: l('Screened caregivers', 'Cuidadores verificados'), desc: l('Background-checked, trained and supervised.', 'Con antecedentes revisados, capacitados y supervisados.') },
      { title: l('A good personal match', 'Buena compatibilidad'), desc: l('We pair people, not just schedules.', 'Unimos personas, no solo horarios.') },
      { title: l('Flexible hours', 'Horarios flexibles'), desc: l('A few hours a week or around the clock.', 'Unas horas a la semana o todo el día.') },
    ],
    hours: [w(EVERY, 'Care available 24 hours', 'Cuidado disponible 24 horas'), w(MF, 'Office 8am – 5pm')],
    imageBase: 'homecare',
  },
  {
    slug: 'tutoring', category: 'community', industry: l('Tutoring & Training', 'Tutorías y capacitación'), businessType: 'tutoring-training',
    business: 'BrightPath Tutoring', city: 'Tampa, FL', address: '3902 W Kennedy Blvd, Suite 4, Tampa, FL 33609', phone: '(813) 555-0147', email: 'hello@brightpathtutoring.example',
    font: 'display', layout: 'overlay', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#22201C', accent: '#92400E', accentFg: '#FFFFFF', soft: '#FBF3E6' },
    tagline: l('Math · Reading · Test prep · Spanish', 'Matemáticas · Lectura · Preparación de exámenes · Español'),
    heroTitle: l('Help your child learn with confidence.', 'Ayuda a tu hijo a aprender con confianza.'),
    heroSub: l('Patient one-on-one tutoring that turns “I can’t” into “I get it,” in person or online.', 'Tutorías individuales y pacientes que convierten el “no puedo” en “ya entendí”, en persona o en línea.'),
    cta: l('Book a free trial lesson', 'Reservar clase de prueba'),
    services: [
      s('One-on-one tutoring', 'Tutoría individual', '$55/hr', 'Math, reading and writing for grades K to 12.', 'Matemáticas, lectura y escritura de kínder a 12.º grado.'),
      s('Test prep', 'Preparación de exámenes', '$65/hr', 'Practice and strategy for school and college tests.', 'Práctica y estrategia para exámenes escolares y universitarios.'),
      s('Small group class', 'Clase en grupo pequeño', '$30/hr', 'Up to four students learning together.', 'Hasta cuatro estudiantes aprendiendo juntos.'),
      s('Free trial lesson', 'Clase de prueba gratis', 'Free', 'Meet the tutor and see if it is a good fit.', 'Conoce al tutor y mira si es buena opción.'),
    ],
    about: l('BrightPath was started by two teachers who wanted learning to feel less stressful. We build a simple plan for each student and send parents a short note after every lesson.', 'BrightPath lo fundaron dos maestras que querían que aprender fuera menos estresante. Armamos un plan sencillo para cada estudiante y mandamos a los padres una nota breve después de cada clase.'),
    why: [
      { title: l('Patient tutors', 'Tutores pacientes'), desc: l('We go at your child’s pace, not ours.', 'Vamos al ritmo de tu hijo, no al nuestro.') },
      { title: l('Updates for parents', 'Avisos para padres'), desc: l('A short note after every lesson.', 'Una nota breve después de cada clase.') },
      { title: l('English and Spanish', 'Inglés y español'), desc: l('Lessons and support in both languages.', 'Clases y apoyo en ambos idiomas.') },
    ],
    hours: [w(MF, '3pm – 8pm'), w(SAT, '9am – 2pm'), w(SUN, ...CLOSED)],
    imageBase: 'tutoring',
  },
  {
    slug: 'events', category: 'events', industry: l('Events & Catering', 'Eventos y catering'), businessType: 'events-catering',
    business: 'Gather & Co. Events', city: 'Orlando, FL', address: '915 N Orange Avenue, Orlando, FL 32801', phone: '(407) 555-0178', email: 'plan@gatherandco.example',
    font: 'serif', layout: 'overlay', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#2A1A20', accent: '#9F1D4F', accentFg: '#FFFFFF', soft: '#FBEEF3' },
    tagline: l('Catering · Event planning · Rentals', 'Catering · Planificación de eventos · Alquiler'),
    heroTitle: l('Great food. Easy events. Happy guests.', 'Buena comida. Eventos sin estrés. Invitados felices.'),
    heroSub: l('From birthdays to weddings and office lunches, we plan, cook and set up so you can enjoy your own party.', 'Desde cumpleaños hasta bodas y almuerzos de oficina, planeamos, cocinamos y montamos para que disfrutes tu propia fiesta.'),
    cta: l('Get an event quote', 'Pedir cotización del evento'),
    services: [
      s('Full-service catering', 'Catering completo', 'from $32/guest', 'Menu, staff, setup and cleanup included.', 'Menú, personal, montaje y limpieza incluidos.'),
      s('Drop-off catering', 'Catering a domicilio', 'from $16/guest', 'Hot trays delivered and ready to serve.', 'Charolas calientes entregadas y listas para servir.'),
      s('Event planning', 'Planificación de eventos', 'from $450', 'Venue, vendors, timeline and day-of help.', 'Lugar, proveedores, cronograma y ayuda el día del evento.'),
      s('Tables, chairs & decor', 'Mesas, sillas y decoración', 'from $120', 'Rentals delivered, set up and picked up.', 'Alquiler con entrega, montaje y recogida.'),
    ],
    about: l('Gather & Co. is a small team of cooks and planners. We keep menus simple, prices clear and the day calm, so hosts can actually be with their guests.', 'Gather & Co. es un pequeño equipo de cocineros y planificadores. Mantenemos los menús simples, los precios claros y el día tranquilo, para que los anfitriones puedan estar con sus invitados.'),
    why: [
      { title: l('Clear pricing', 'Precios claros'), desc: l('A written quote, no surprise fees.', 'Cotización por escrito, sin cargos sorpresa.') },
      { title: l('One team', 'Un solo equipo'), desc: l('Food, setup and service from the same people.', 'Comida, montaje y servicio con las mismas personas.') },
      { title: l('Menus for every diet', 'Menús para toda dieta'), desc: l('Vegetarian, gluten-free and allergy-aware.', 'Vegetariano, sin gluten y atento a alergias.') },
    ],
    hours: [w(MS, '9am – 6pm'), w(SUN, 'Events by booking', 'Eventos con reserva')],
    imageBase: 'events',
  },
  {
    slug: 'travel', category: 'events', industry: l('Travel & Leisure', 'Viajes y ocio'), businessType: 'travel-leisure',
    business: 'Coastline Tours & Stays', city: 'Key West, FL', address: '305 Duval Street, Key West, FL 33040', phone: '(305) 555-0134', email: 'trips@coastlinetours.example',
    font: 'display', layout: 'overlay', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#0F2A33', accent: '#0E7490', accentFg: '#FFFFFF', soft: '#E6F5F8' },
    tagline: l('Guided tours · Boutique stays · Day trips', 'Tours guiados · Hospedaje boutique · Excursiones'),
    heroTitle: l('Your best island day starts here.', 'Tu mejor día en la isla empieza aquí.'),
    heroSub: l('Small-group tours and a handful of comfortable rooms, planned by locals who love showing visitors the good stuff.', 'Tours en grupos pequeños y unas pocas habitaciones cómodas, organizados por locales que aman mostrar lo mejor a los visitantes.'),
    cta: l('Check availability', 'Ver disponibilidad'),
    services: [
      s('Sunset sail', 'Paseo al atardecer', '$65/person', 'Two hours on the water with drinks and snacks.', 'Dos horas en el agua con bebidas y botanas.'),
      s('Snorkel day trip', 'Excursión de snorkel', '$110/person', 'Gear, guide and lunch included.', 'Equipo, guía y almuerzo incluidos.'),
      s('Walking history tour', 'Tour histórico a pie', '$30/person', 'Ninety minutes through the old town.', 'Noventa minutos por el casco antiguo.'),
      s('Guest room, per night', 'Habitación por noche', 'from $185', 'Breakfast included, steps from the water.', 'Desayuno incluido, a pasos del agua.'),
    ],
    about: l('Coastline is run by a local family that has been showing guests around for years. We keep groups small, pick the best times of day and always leave room for a good meal.', 'Coastline la maneja una familia local que lleva años mostrando la isla a sus visitantes. Mantenemos los grupos pequeños, elegimos las mejores horas del día y siempre dejamos tiempo para una buena comida.'),
    why: [
      { title: l('Small groups', 'Grupos pequeños'), desc: l('Never more than twelve guests per tour.', 'Nunca más de doce personas por tour.') },
      { title: l('Local guides', 'Guías locales'), desc: l('People who actually live here.', 'Gente que de verdad vive aquí.') },
      { title: l('Easy booking', 'Reserva fácil'), desc: l('Book online or call, we confirm fast.', 'Reserva en línea o llama, confirmamos rápido.') },
    ],
    hours: [w(EVERY, '8am – 8pm')],
    imageBase: 'travel',
  },
  {
    slug: 'advisor', category: 'media', industry: l('Financial Advisor', 'Asesor financiero'), businessType: 'financial-advisor',
    business: 'Meridian Financial Planning', city: 'Jacksonville, FL', address: '50 N Laura Street, Suite 2100, Jacksonville, FL 32202', phone: '(904) 555-0165', email: 'hello@meridianplanning.example',
    font: 'serif', layout: 'split', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#0F1B2D', accent: '#8A6D1F', accentFg: '#FFFFFF', soft: '#F5F1E6' },
    tagline: l('Retirement · Savings · Planning', 'Jubilación · Ahorros · Planificación'),
    heroTitle: l('A clear plan for your money and your future.', 'Un plan claro para tu dinero y tu futuro.'),
    heroSub: l('Straight answers about saving, retirement and protecting your family, from an advisor who explains things in plain words.', 'Respuestas directas sobre ahorro, jubilación y protección de tu familia, de un asesor que explica todo con palabras sencillas.'),
    cta: l('Book a free intro meeting', 'Reservar reunión gratis'),
    services: [
      s('Intro meeting', 'Reunión inicial', 'Free', 'Thirty minutes to talk about your goals.', 'Treinta minutos para hablar de tus metas.'),
      s('Financial plan', 'Plan financiero', 'from $1,200', 'A written plan covering savings, debt and retirement.', 'Un plan escrito sobre ahorro, deudas y jubilación.'),
      s('Retirement review', 'Revisión de jubilación', 'from $400', 'Check if you are on track and what to change.', 'Revisa si vas bien y qué cambiar.'),
      s('Ongoing guidance', 'Acompañamiento continuo', 'from $150/mo', 'Regular check-ins and answers when life changes.', 'Revisiones periódicas y respuestas cuando tu vida cambia.'),
    ],
    about: l('Meridian is a small planning practice. We explain fees up front, put your goals first and talk in plain language, never pressure.', 'Meridian es una pequeña firma de planificación. Explicamos las tarifas desde el inicio, ponemos tus metas primero y hablamos con palabras sencillas, sin presión.'),
    why: [
      { title: l('Fees explained up front', 'Tarifas claras desde el inicio'), desc: l('You know the cost before you commit.', 'Sabes el costo antes de comprometerte.') },
      { title: l('Plain language', 'Lenguaje sencillo'), desc: l('No jargon, no pressure.', 'Sin jerga, sin presión.') },
      { title: l('English and Spanish', 'Inglés y español'), desc: l('Meetings in the language you prefer.', 'Reuniones en el idioma que prefieras.') },
    ],
    hours: [w(MF, '9am – 5pm'), w(SAT, 'By appointment', 'Con cita'), w(SUN, ...CLOSED)],
    imageBase: 'advisor',
  },
]
