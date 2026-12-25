import type { Localized } from '@/lib/i18n/localize'
import { l } from '@/content/types'
import { moreDemos } from '@/content/home/demos-more'
import { newDemos } from '@/content/home/demos-new'

export type DemoCategory = 'food' | 'home' | 'health' | 'professional' | 'retail' | 'community' | 'media' | 'events'
export type DemoFont = 'serif' | 'sans' | 'display'
export type DemoLayout = 'split' | 'overlay' | 'stacked'

export type DemoService = { name: Localized; price: string; desc: Localized }

export type Demo = {
  slug: string
  category: DemoCategory
  /** Industry label shown on the gallery card. */
  industry: Localized
  /** Value used by the homepage "What kind of business?" dropdown. */
  businessType: string
  business: string
  city: string
  address: string
  phone: string
  email: string
  font: DemoFont
  layout: DemoLayout
  rounded: boolean
  /** bg, text, accent, text on accent, soft tint. */
  colors: { bg: string; fg: string; accent: string; accentFg: string; soft: string }
  tagline: Localized
  heroTitle: Localized
  heroSub: Localized
  cta: Localized
  services: DemoService[]
  about: Localized
  why: { title: Localized; desc: Localized }[]
  hours: { days: Localized; time: Localized }[]
  /** Image number 1 = hero; 2-5 = gallery. */
  imageBase: string
}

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

export const demoCategories: { id: 'all' | DemoCategory; label: Localized }[] = [
  { id: 'all', label: l('All', 'Todos') },
  { id: 'food', label: l('Food & Drink', 'Comida y bebida') },
  { id: 'home', label: l('Home Services', 'Servicios del hogar') },
  { id: 'health', label: l('Health & Beauty', 'Salud y belleza') },
  { id: 'professional', label: l('Professional', 'Profesionales') },
  { id: 'retail', label: l('Retail', 'Comercio') },
  { id: 'community', label: l('Community & Care', 'Comunidad y cuidado') },
  { id: 'media', label: l('Media & Finance', 'Medios y finanzas') },
  { id: 'events', label: l('Events & Travel', 'Eventos y viajes') },
]

export const demoCategoryLabel: Record<DemoCategory, Localized> = {
  food: l('Food & Drink', 'Comida y bebida'),
  home: l('Home Services', 'Servicios del hogar'),
  health: l('Health & Beauty', 'Salud y belleza'),
  professional: l('Professional', 'Profesionales'),
  retail: l('Retail', 'Comercio'),
  community: l('Community & Care', 'Comunidad y cuidado'),
  media: l('Media & Finance', 'Medios y finanzas'),
  events: l('Events & Travel', 'Eventos y viajes'),
}

export const demos: Demo[] = [
  {
    slug: 'restaurant', category: 'food', industry: l('Restaurant', 'Restaurante'), businessType: 'restaurant',
    business: 'Casa Marisol', city: 'Naples, FL', address: '218 Harbor Lane, Naples, FL 34102', phone: '(239) 555-0141', email: 'hola@casamarisol.example',
    font: 'serif', layout: 'split', rounded: false,
    colors: { bg: '#FBFCF8', fg: '#16251C', accent: '#14532D', accentFg: '#FFFFFF', soft: '#EAF2E6' },
    tagline: l('Coastal kitchen · Family owned', 'Cocina costera · Negocio familiar'),
    heroTitle: l('Dinner the way your abuela would make it.', 'Cena como la haría tu abuela.'),
    heroSub: l('Fresh seafood, slow-cooked favorites and a table that is always set for you.', 'Mariscos frescos, guisos de cocción lenta y una mesa siempre lista para ti.'),
    cta: l('Reserve a table', 'Reservar mesa'),
    services: [
      s('Grilled whole snapper', 'Pargo entero a la parrilla', '$28', 'Citrus, garlic and fresh herbs, served with rice.', 'Cítricos, ajo y hierbas frescas, con arroz.'),
      s('Seafood paella for two', 'Paella de mariscos para dos', '$54', 'Shrimp, mussels and calamari, made to order.', 'Camarones, mejillones y calamar, preparada al momento.'),
      s('Slow-braised short rib', 'Costilla estofada', '$31', 'Eight hours in the pot, over creamy polenta.', 'Ocho horas de cocción, sobre polenta cremosa.'),
      s('Sunday brunch', 'Brunch de domingo', '$22', 'Eggs, plantains and fresh juice, 10am to 2pm.', 'Huevos, plátanos y jugo natural, de 10am a 2pm.'),
    ],
    about: l('Casa Marisol started as a Sunday table for friends and neighbors. Today it is a 40-seat dining room where we still cook from our family recipes, buy from local fishermen and greet you by name.', 'Casa Marisol nació como una mesa de domingo para amigos y vecinos. Hoy es un comedor de 40 asientos donde seguimos cocinando con recetas de familia, comprando a pescadores locales y saludándote por tu nombre.'),
    why: [
      { title: l('Fresh every morning', 'Fresco cada mañana'), desc: l('Seafood arrives from the dock the same day we serve it.', 'El pescado llega del muelle el mismo día que lo servimos.') },
      { title: l('Made from scratch', 'Hecho desde cero'), desc: l('Sauces, breads and desserts are all made in our kitchen.', 'Salsas, panes y postres se hacen en nuestra cocina.') },
      { title: l('Easy to book', 'Fácil de reservar'), desc: l('Reserve online in under a minute, or just call us.', 'Reserva en línea en menos de un minuto, o llámanos.') },
    ],
    hours: [w(l('Tuesday – Thursday', 'Martes a jueves'), '4pm – 9pm'), w(l('Friday – Saturday', 'Viernes y sábado'), '4pm – 10pm'), w(SUN, '10am – 8pm'), w(l('Monday', 'Lunes'), 'Closed', 'Cerrado')],
    imageBase: 'restaurant',
  },
  {
    slug: 'pizza', category: 'food', industry: l('Pizza Place', 'Pizzería'), businessType: 'pizza',
    business: 'Fuoco Pizza Co.', city: 'Fort Myers, FL', address: '905 Palm Avenue, Fort Myers, FL 33901', phone: '(239) 555-0172', email: 'orders@fuocopizza.example',
    font: 'display', layout: 'overlay', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#2A1410', accent: '#B91C1C', accentFg: '#FFFFFF', soft: '#FDEEEC' },
    tagline: l('Wood-fired · Order online', 'Al horno de leña · Pide en línea'),
    heroTitle: l('Hot, fresh pizza at your door in 30 minutes.', 'Pizza caliente y fresca en tu puerta en 30 minutos.'),
    heroSub: l('Hand-stretched dough, real mozzarella and a wood-fired oven that never gets a day off.', 'Masa estirada a mano, mozzarella de verdad y un horno de leña que no descansa.'),
    cta: l('Order now', 'Pedir ahora'),
    services: [
      s('Classic Margherita', 'Margherita clásica', '$14', 'Tomato, fresh mozzarella and basil.', 'Tomate, mozzarella fresca y albahaca.'),
      s('The Fuoco Special', 'La especial Fuoco', '$19', 'Pepperoni, sausage, peppers and onion.', 'Pepperoni, salchicha, pimientos y cebolla.'),
      s('Family party box', 'Caja familiar', '$42', 'Two large pizzas, garlic knots and a salad.', 'Dos pizzas grandes, nudos de ajo y ensalada.'),
      s('Garlic knots (6)', 'Nudos de ajo (6)', '$6', 'Warm, buttery and baked to order.', 'Calientes, con mantequilla y horneados al momento.'),
    ],
    about: l('We are two cousins who grew up in our grandfather’s pizzeria. We opened Fuoco to bring that same crisp-edged, slightly smoky pizza to our neighbors, with friendly service and fair prices.', 'Somos dos primos que crecimos en la pizzería de nuestro abuelo. Abrimos Fuoco para llevar esa misma pizza de borde crujiente y toque ahumado a nuestros vecinos, con buen trato y precios justos.'),
    why: [
      { title: l('Real ingredients', 'Ingredientes de verdad'), desc: l('No shortcuts: dough made daily, cheese grated in-house.', 'Sin atajos: masa diaria y queso rallado en casa.') },
      { title: l('Fast delivery', 'Entrega rápida'), desc: l('Most orders arrive in 30 minutes or less.', 'La mayoría de los pedidos llega en 30 minutos o menos.') },
      { title: l('Catering for groups', 'Catering para grupos'), desc: l('Parties, teams and offices: we bring the pizza.', 'Fiestas, equipos y oficinas: llevamos la pizza.') },
    ],
    hours: [w(l('Sunday – Thursday', 'Domingo a jueves'), '11am – 10pm'), w(l('Friday – Saturday', 'Viernes y sábado'), '11am – 11pm')],
    imageBase: 'pizza',
  },
  {
    slug: 'handyman', category: 'home', industry: l('Handyman', 'Manitas del hogar'), businessType: 'handyman',
    business: 'Reliable Hands Handyman', city: 'Cape Coral, FL', address: 'Serving Cape Coral & Lee County', phone: '(239) 555-0118', email: 'jobs@reliablehands.example',
    font: 'display', layout: 'split', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#1F2933', accent: '#F5B700', accentFg: '#1F2933', soft: '#FFF6D6' },
    tagline: l('Licensed & insured · Free estimates', 'Con licencia y seguro · Presupuesto gratis'),
    heroTitle: l('The to-do list you have been putting off? Done this week.', '¿La lista de pendientes que has postergado? Lista esta semana.'),
    heroSub: l('One call for repairs, installs and small projects. We show up on time and clean up when we are done.', 'Una llamada para reparaciones, instalaciones y proyectos pequeños. Llegamos a tiempo y dejamos todo limpio.'),
    cta: l('Get a free estimate', 'Pedir presupuesto gratis'),
    services: [
      s('Drywall & paint repair', 'Reparación de paredes y pintura', 'from $120', 'Holes, cracks and touch-ups made invisible.', 'Huecos, grietas y retoques que no se notan.'),
      s('TV & shelf mounting', 'Instalación de TV y repisas', 'from $85', 'Level, secure and cables hidden.', 'Nivelado, seguro y con cables ocultos.'),
      s('Door & lock repair', 'Reparación de puertas y cerraduras', 'from $95', 'Sticking doors, new locks and weather seals.', 'Puertas trabadas, cerraduras nuevas y sellos.'),
      s('Half-day handyman', 'Medio día de manitas', '$280', 'Four hours to knock out your whole list.', 'Cuatro horas para terminar toda tu lista.'),
    ],
    about: l('Reliable Hands is run by Dan, a 20-year builder who got tired of seeing small jobs get ignored. You get one person you can text, a clear price up front and work that is done right the first time.', 'Reliable Hands es de Dan, un constructor con 20 años de experiencia que se cansó de ver que los trabajos pequeños se ignoran. Tienes una persona a quien escribirle, un precio claro desde el inicio y trabajo bien hecho a la primera.'),
    why: [
      { title: l('Clear prices up front', 'Precios claros desde el inicio'), desc: l('You approve the price before we pick up a tool.', 'Tú apruebas el precio antes de que tomemos una herramienta.') },
      { title: l('On time, every time', 'Puntuales siempre'), desc: l('We text you when we are on the way.', 'Te escribimos cuando vamos en camino.') },
      { title: l('Licensed & insured', 'Con licencia y seguro'), desc: l('Your home is protected on every job.', 'Tu casa está protegida en cada trabajo.') },
    ],
    hours: [w(MF, '7am – 6pm'), w(SAT, '8am – 2pm'), w(SUN, 'Closed', 'Cerrado')],
    imageBase: 'handyman',
  },
  {
    slug: 'plumbing', category: 'home', industry: l('Plumbing & HVAC', 'Plomería y aire acondicionado'), businessType: 'plumbing-hvac',
    business: 'BlueLine Plumbing & HVAC', city: 'Naples, FL', address: '4410 Industrial Way, Naples, FL 34104', phone: '(239) 555-0163', email: 'service@bluelinehvac.example',
    font: 'sans', layout: 'stacked', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#0F1E3D', accent: '#1D4ED8', accentFg: '#FFFFFF', soft: '#EAF0FE' },
    tagline: l('24/7 emergency service', 'Servicio de emergencia 24/7'),
    heroTitle: l('Leak or no cool air? We are on the way.', '¿Fuga o sin aire frío? Ya vamos en camino.'),
    heroSub: l('Same-day plumbing and AC repair from licensed technicians, with honest pricing and no surprise fees.', 'Plomería y reparación de aire el mismo día con técnicos con licencia, precios honestos y sin cargos sorpresa.'),
    cta: l('Call for service', 'Llamar ahora'),
    services: [
      s('Leak & drain repair', 'Reparación de fugas y drenajes', 'from $129', 'Find it, fix it and test it before we leave.', 'La encontramos, la arreglamos y la probamos antes de irnos.'),
      s('Water heater install', 'Instalación de calentador', 'from $1,150', 'Tank or tankless, installed in one day.', 'De tanque o sin tanque, instalado en un día.'),
      s('AC tune-up', 'Mantenimiento de aire', '$89', 'Keep your system efficient and your bills lower.', 'Mantén tu equipo eficiente y tus recibos más bajos.'),
      s('Emergency visit', 'Visita de emergencia', '$149', 'Nights and weekends, with a technician in 60 minutes.', 'Noches y fines de semana, con técnico en 60 minutos.'),
    ],
    about: l('BlueLine has kept Southwest Florida homes comfortable for 15 years. Our technicians are licensed, background-checked and paid to do the right fix, not the biggest one.', 'BlueLine mantiene cómodas las casas del suroeste de Florida desde hace 15 años. Nuestros técnicos tienen licencia, antecedentes verificados y se les paga por hacer la reparación correcta, no la más grande.'),
    why: [
      { title: l('Upfront pricing', 'Precio antes de empezar'), desc: l('You see the full price before any work begins.', 'Ves el precio completo antes de empezar.') },
      { title: l('Open 24/7', 'Abiertos 24/7'), desc: l('Emergencies do not wait, and neither do we.', 'Las emergencias no esperan, nosotros tampoco.') },
      { title: l('Work guaranteed', 'Trabajo garantizado'), desc: l('Every repair is backed by a 1-year warranty.', 'Cada reparación tiene 1 año de garantía.') },
    ],
    hours: [w(l('Every day', 'Todos los días'), 'Open 24 hours', 'Abierto las 24 horas')],
    imageBase: 'plumbing',
  },
  {
    slug: 'salon', category: 'health', industry: l('Salon & Barber', 'Salón y barbería'), businessType: 'salon-barber',
    business: 'Velvet & Blade', city: 'Fort Myers, FL', address: '77 Riverside Drive, Fort Myers, FL 33901', phone: '(239) 555-0129', email: 'book@velvetandblade.example',
    font: 'serif', layout: 'overlay', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#2B1630', accent: '#7E22CE', accentFg: '#FFFFFF', soft: '#F5ECFB' },
    tagline: l('Salon & barbershop', 'Salón y barbería'),
    heroTitle: l('Look sharp. Feel like yourself.', 'Luce impecable. Siéntete tú.'),
    heroSub: l('Cuts, color and beard work from stylists who listen first. Book your chair in under a minute.', 'Cortes, color y barba de estilistas que primero escuchan. Reserva tu silla en menos de un minuto.'),
    cta: l('Book an appointment', 'Reservar cita'),
    services: [
      s('Haircut & style', 'Corte y peinado', '$45', 'Wash, cut and finish.', 'Lavado, corte y peinado.'),
      s('Beard trim & shave', 'Barba y afeitado', '$30', 'Hot towel and a clean line.', 'Toalla caliente y líneas limpias.'),
      s('Color & highlights', 'Color y mechas', 'from $110', 'Custom color, tailored to you.', 'Color a medida, pensado para ti.'),
      s('Kids’ cuts', 'Cortes para niños', '$25', 'Patient hands for little ones.', 'Manos pacientes para los más pequeños.'),
    ],
    about: l('Velvet & Blade brings a salon and a barbershop under one roof. Our team has trained for years, but what clients love most is that we take the time to ask what you want.', 'Velvet & Blade reúne salón y barbería bajo un mismo techo. Nuestro equipo se ha formado por años, pero lo que más aprecian los clientes es que nos tomamos el tiempo de preguntar qué quieres.'),
    why: [
      { title: l('Book online 24/7', 'Reserva en línea 24/7'), desc: l('Pick your stylist and time any hour of the day.', 'Elige estilista y hora a cualquier hora del día.') },
      { title: l('Reminders by text', 'Recordatorios por mensaje'), desc: l('Never miss an appointment.', 'Nunca olvides una cita.') },
      { title: l('Walk-ins welcome', 'Sin cita también'), desc: l('Open chairs are held for same-day visits.', 'Guardamos sillas libres para el mismo día.') },
    ],
    hours: [w(l('Tuesday – Friday', 'Martes a viernes'), '9am – 7pm'), w(SAT, '8am – 5pm'), w(l('Sunday – Monday', 'Domingo y lunes'), 'Closed', 'Cerrado')],
    imageBase: 'salon',
  },
  {
    slug: 'cleaning', category: 'home', industry: l('Cleaning', 'Limpieza'), businessType: 'cleaning',
    business: 'FreshNest Cleaning Co.', city: 'Bonita Springs, FL', address: 'Serving Collier & Lee County', phone: '(239) 555-0187', email: 'clean@freshnest.example',
    font: 'sans', layout: 'split', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#10302C', accent: '#0D9488', accentFg: '#FFFFFF', soft: '#E4F6F3' },
    tagline: l('Insured · Eco-friendly products', 'Con seguro · Productos ecológicos'),
    heroTitle: l('Come home to a clean house, every time.', 'Llega a una casa limpia, siempre.'),
    heroSub: l('Reliable weekly and one-time cleaning from a background-checked team. Get a price in 60 seconds.', 'Limpieza semanal y única con un equipo de confianza. Recibe tu precio en 60 segundos.'),
    cta: l('Get my price', 'Ver mi precio'),
    services: [
      s('Standard clean', 'Limpieza estándar', 'from $120', 'Kitchens, baths, floors and dusting.', 'Cocinas, baños, pisos y polvo.'),
      s('Deep clean', 'Limpieza profunda', 'from $220', 'Baseboards, appliances and the spots no one reaches.', 'Zócalos, electrodomésticos y esos rincones difíciles.'),
      s('Move-in / move-out', 'Mudanza (entrada o salida)', 'from $260', 'Get your deposit back or start fresh.', 'Recupera tu depósito o empieza de cero.'),
      s('Weekly or biweekly', 'Semanal o quincenal', 'save 15%', 'The same friendly team, on your schedule.', 'El mismo equipo amable, según tu horario.'),
    ],
    about: l('FreshNest was started by two sisters who wanted cleaning to feel like a favor from a friend. Our team is trained, background-checked and paid fairly, which is why they stay and you see familiar faces.', 'FreshNest la fundaron dos hermanas que querían que la limpieza se sintiera como un favor de una amiga. Nuestro equipo está capacitado, verificado y bien pagado, por eso se queda y tú ves caras conocidas.'),
    why: [
      { title: l('Same team each visit', 'El mismo equipo cada vez'), desc: l('No strangers in your home.', 'Sin extraños en tu casa.') },
      { title: l('100% happy guarantee', 'Garantía de satisfacción'), desc: l('Not happy? We come back and fix it free.', '¿No quedaste contento? Volvemos sin costo.') },
      { title: l('Pet-safe products', 'Productos seguros para mascotas'), desc: l('Gentle on kids, pets and the planet.', 'Suaves con niños, mascotas y el planeta.') },
    ],
    hours: [w(MF, '8am – 6pm'), w(SAT, '9am – 3pm'), w(SUN, 'Closed', 'Cerrado')],
    imageBase: 'cleaning',
  },
  {
    slug: 'landscaping', category: 'home', industry: l('Landscaping', 'Jardinería'), businessType: 'landscaping',
    business: 'GreenLeaf Lawn & Garden', city: 'Estero, FL', address: '12 Magnolia Court, Estero, FL 33928', phone: '(239) 555-0155', email: 'lawns@greenleaf.example',
    font: 'serif', layout: 'stacked', rounded: true,
    colors: { bg: '#FCFDF9', fg: '#1D2B13', accent: '#4D7C0F', accentFg: '#FFFFFF', soft: '#EEF5DF' },
    tagline: l('Lawn care · Garden design', 'Cuidado de césped · Diseño de jardines'),
    heroTitle: l('A yard your neighbors will ask about.', 'Un jardín del que tus vecinos te preguntarán.'),
    heroSub: l('Weekly lawn care, planting and full yard makeovers, handled by a crew that treats your yard like their own.', 'Cuidado semanal del césped, plantación y renovaciones completas, a cargo de un equipo que trata tu jardín como el suyo.'),
    cta: l('Get a free quote', 'Pedir cotización gratis'),
    services: [
      s('Weekly lawn care', 'Cuidado semanal del césped', 'from $45', 'Mow, edge, blow and clean up.', 'Corte, bordes, soplado y limpieza.'),
      s('Mulch & planting', 'Mantillo y plantación', 'from $180', 'Fresh beds and plants that thrive in Florida.', 'Canteros nuevos y plantas que prosperan en Florida.'),
      s('Irrigation repair', 'Reparación de riego', 'from $95', 'Fix leaks, heads and timers.', 'Arreglamos fugas, aspersores y temporizadores.'),
      s('Yard makeover', 'Renovación del jardín', 'custom', 'Design and installation from start to finish.', 'Diseño e instalación de principio a fin.'),
    ],
    about: l('GreenLeaf began with one mower and a pickup truck. Today we care for more than 300 yards, and we still send the same crew each week so they get to know your property.', 'GreenLeaf comenzó con una podadora y una camioneta. Hoy cuidamos más de 300 jardines y seguimos enviando al mismo equipo cada semana para que conozca tu propiedad.'),
    why: [
      { title: l('Flat monthly price', 'Precio mensual fijo'), desc: l('No surprise charges or extras.', 'Sin cargos sorpresa ni extras.') },
      { title: l('Same crew every week', 'El mismo equipo cada semana'), desc: l('They know your yard and your preferences.', 'Conocen tu jardín y tus preferencias.') },
      { title: l('Photo updates', 'Fotos de cada visita'), desc: l('We text a photo when the job is done.', 'Te enviamos una foto al terminar.') },
    ],
    hours: [w(MS, '7am – 5pm'), w(SUN, 'Closed', 'Cerrado')],
    imageBase: 'landscaping',
  },
  {
    slug: 'auto', category: 'home', industry: l('Auto Repair', 'Taller mecánico'), businessType: 'auto-repair',
    business: 'Gulf Coast Auto Care', city: 'Lehigh Acres, FL', address: '3320 Commerce Blvd, Lehigh Acres, FL 33971', phone: '(239) 555-0194', email: 'shop@gulfcoastauto.example',
    font: 'display', layout: 'overlay', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#111827', accent: '#1F2937', accentFg: '#FFFFFF', soft: '#F1F3F6' },
    tagline: l('ASE-certified mechanics', 'Mecánicos certificados ASE'),
    heroTitle: l('Honest car repair. No upsell, no surprises.', 'Reparación honesta. Sin ventas forzadas ni sorpresas.'),
    heroSub: l('We tell you what your car needs, what can wait and what it costs, before we start.', 'Te decimos qué necesita tu carro, qué puede esperar y cuánto cuesta, antes de empezar.'),
    cta: l('Book a repair', 'Agendar reparación'),
    services: [
      s('Oil change', 'Cambio de aceite', '$49', 'Full synthetic with a free multi-point check.', 'Sintético completo con revisión gratis.'),
      s('Brake service', 'Servicio de frenos', 'from $159', 'Pads, rotors and a safety inspection.', 'Pastillas, discos e inspección de seguridad.'),
      s('A/C repair', 'Reparación de A/C', 'from $119', 'Ice-cold air for Florida summers.', 'Aire helado para los veranos de Florida.'),
      s('Check-engine diagnosis', 'Diagnóstico de luz de motor', '$79', 'Credited toward the repair if you go ahead.', 'Se acredita a la reparación si continúas.'),
    ],
    about: l('Gulf Coast Auto Care is a family shop that has served the area since 2009. We explain every repair in plain language and show you the old parts, so you always know what you paid for.', 'Gulf Coast Auto Care es un taller familiar que atiende la zona desde 2009. Explicamos cada reparación con palabras sencillas y te mostramos las piezas viejas para que sepas por qué pagaste.'),
    why: [
      { title: l('12-month warranty', 'Garantía de 12 meses'), desc: l('On parts and labor, at any of our bays.', 'En piezas y mano de obra.') },
      { title: l('Same-day service', 'Servicio el mismo día'), desc: l('Most repairs are done while you wait.', 'La mayoría de las reparaciones se hacen mientras esperas.') },
      { title: l('We speak your language', 'Hablamos tu idioma'), desc: l('Friendly service in English and Spanish.', 'Atención amable en inglés y español.') },
    ],
    hours: [w(MF, '7:30am – 5:30pm'), w(SAT, '8am – 1pm'), w(SUN, 'Closed', 'Cerrado')],
    imageBase: 'auto',
  },
  {
    slug: 'dentist', category: 'health', industry: l('Dentist / Med Spa', 'Dentista / Med Spa'), businessType: 'dentist-med-spa',
    business: 'Brightside Dental & Spa', city: 'Naples, FL', address: '600 Gulf Shore Blvd, Suite 4, Naples, FL 34102', phone: '(239) 555-0136', email: 'smile@brightsidedental.example',
    font: 'sans', layout: 'split', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#0B2A3B', accent: '#0284C7', accentFg: '#FFFFFF', soft: '#E6F4FB' },
    tagline: l('Family dentistry · Cosmetic care', 'Odontología familiar · Cuidado estético'),
    heroTitle: l('A gentle dentist you will actually look forward to seeing.', 'Un dentista amable al que sí querrás ir.'),
    heroSub: l('Checkups, whitening and smile makeovers in a calm, modern office. New patients welcome.', 'Chequeos, blanqueamiento y diseño de sonrisa en un consultorio tranquilo y moderno. Pacientes nuevos bienvenidos.'),
    cta: l('Request an appointment', 'Solicitar cita'),
    services: [
      s('New patient exam', 'Primera consulta', '$99', 'Exam, X-rays and cleaning.', 'Revisión, radiografías y limpieza.'),
      s('Teeth whitening', 'Blanqueamiento dental', '$299', 'Visibly brighter in one visit.', 'Más brillante en una sola visita.'),
      s('Clear aligners', 'Alineadores transparentes', 'from $3,200', 'Straighter teeth without metal braces.', 'Dientes más rectos sin brackets de metal.'),
      s('Skin & facial treatments', 'Tratamientos faciales', 'from $150', 'Gentle spa care in the same visit.', 'Cuidado de spa en la misma visita.'),
    ],
    about: l('Dr. Rivera opened Brightside to make dental care feel calm instead of stressful. We take time to explain each step, accept most insurance plans and offer simple payment options.', 'La Dra. Rivera abrió Brightside para que cuidar tus dientes sea una experiencia tranquila. Explicamos cada paso, aceptamos la mayoría de los seguros y ofrecemos opciones de pago sencillas.'),
    why: [
      { title: l('Gentle, careful care', 'Atención suave y cuidadosa'), desc: l('Comfort options for nervous patients.', 'Opciones de comodidad para pacientes nerviosos.') },
      { title: l('Most insurance accepted', 'Aceptamos la mayoría de seguros'), desc: l('We help with the paperwork.', 'Te ayudamos con el papeleo.') },
      { title: l('Evening appointments', 'Citas por la tarde'), desc: l('Fits around work and school.', 'Se adapta a tu trabajo y escuela.') },
    ],
    hours: [w(l('Monday – Thursday', 'Lunes a jueves'), '8am – 6pm'), w(l('Friday', 'Viernes'), '8am – 2pm'), w(l('Saturday – Sunday', 'Sábado y domingo'), 'Closed', 'Cerrado')],
    imageBase: 'dentist',
  },
  {
    slug: 'accountant', category: 'professional', industry: l('Accountant', 'Contador'), businessType: 'accountant',
    business: 'Harbor Tax & Bookkeeping', city: 'Cape Coral, FL', address: '1450 Cape Coral Pkwy, Suite 210, Cape Coral, FL 33904', phone: '(239) 555-0108', email: 'office@harbortax.example',
    font: 'serif', layout: 'stacked', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#102A33', accent: '#0F4C5C', accentFg: '#FFFFFF', soft: '#E8F0F2' },
    tagline: l('Tax · Bookkeeping · Small business', 'Impuestos · Contabilidad · Pequeños negocios'),
    heroTitle: l('Taxes and books, handled, so you can run your business.', 'Impuestos y contabilidad resueltos, para que dirijas tu negocio.'),
    heroSub: l('Straightforward help for self-employed owners and small businesses. Fixed prices, no jargon.', 'Ayuda clara para autónomos y pequeños negocios. Precios fijos, sin tecnicismos.'),
    cta: l('Book a free call', 'Agendar llamada gratis'),
    services: [
      s('Personal tax return', 'Declaración personal', 'from $180', 'Filed accurately, with every deduction you earned.', 'Presentada con precisión y todas tus deducciones.'),
      s('Small business tax return', 'Declaración de negocio', 'from $450', 'LLC, S-corp and sole proprietor.', 'LLC, S-corp y trabajador independiente.'),
      s('Monthly bookkeeping', 'Contabilidad mensual', 'from $175/mo', 'Your books reconciled and ready each month.', 'Tus libros conciliados y listos cada mes.'),
      s('Payroll setup', 'Configuración de nómina', '$250', 'Pay your team correctly and on time.', 'Paga a tu equipo bien y a tiempo.'),
    ],
    about: l('Harbor was founded by a CPA who spent years at a big firm and wanted to work directly with owners. You get one person who knows your numbers and answers your calls.', 'Harbor la fundó un contador público que pasó años en una gran firma y quería trabajar directamente con los dueños. Tienes una persona que conoce tus números y contesta tus llamadas.'),
    why: [
      { title: l('Fixed, published prices', 'Precios fijos y publicados'), desc: l('No hourly billing surprises.', 'Sin sorpresas por horas.') },
      { title: l('Bilingual team', 'Equipo bilingüe'), desc: l('We explain everything in English or Spanish.', 'Explicamos todo en inglés o español.') },
      { title: l('Secure document upload', 'Subida segura de documentos'), desc: l('Share files without email attachments.', 'Comparte archivos sin adjuntos por correo.') },
    ],
    hours: [w(MF, '9am – 5pm'), w(l('Tax season Saturdays', 'Sábados en temporada de impuestos'), '10am – 2pm'), w(SUN, 'Closed', 'Cerrado')],
    imageBase: 'accountant',
  },
  {
    slug: 'realestate', category: 'professional', industry: l('Real Estate', 'Bienes raíces'), businessType: 'real-estate',
    business: 'Palmetto Home Group', city: 'Naples, FL', address: '2200 Tamiami Trail N, Naples, FL 34103', phone: '(239) 555-0177', email: 'homes@palmettohomes.example',
    font: 'serif', layout: 'overlay', rounded: false,
    colors: { bg: '#FFFFFF', fg: '#262219', accent: '#A16207', accentFg: '#FFFFFF', soft: '#F8F1E2' },
    tagline: l('Buy · Sell · Rent', 'Comprar · Vender · Alquilar'),
    heroTitle: l('Find the right home, and an agent who answers.', 'Encuentra el hogar ideal, con un agente que responde.'),
    heroSub: l('Local expertise for first-time buyers, growing families and sellers who want top dollar.', 'Conocimiento local para quienes compran por primera vez, familias en crecimiento y vendedores que quieren el mejor precio.'),
    cta: l('Talk to an agent', 'Hablar con un agente'),
    services: [
      s('Buyer guidance', 'Asesoría para compradores', 'No cost to you', 'From pre-approval to the keys in your hand.', 'De la preaprobación a tener las llaves.'),
      s('Home selling', 'Venta de tu casa', '2.5% listing', 'Photos, pricing and marketing that gets offers.', 'Fotos, precio y promoción que atraen ofertas.'),
      s('Free home value', 'Valor de tu casa gratis', 'Free', 'Know what your home is worth today.', 'Descubre cuánto vale tu casa hoy.'),
      s('Rentals & investing', 'Rentas e inversión', 'Custom', 'Find or manage a rental property.', 'Encuentra o administra una propiedad de renta.'),
    ],
    about: l('Palmetto Home Group is a small team that has helped more than 400 families buy and sell here. We keep it personal: you will always work with the same agent, in English or Spanish.', 'Palmetto Home Group es un equipo pequeño que ha ayudado a más de 400 familias a comprar y vender aquí. Lo mantenemos personal: siempre trabajas con el mismo agente, en inglés o español.'),
    why: [
      { title: l('Local know-how', 'Conocimiento local'), desc: l('We live here and know every neighborhood.', 'Vivimos aquí y conocemos cada barrio.') },
      { title: l('Fast replies', 'Respuestas rápidas'), desc: l('Questions answered the same day.', 'Respondemos el mismo día.') },
      { title: l('Bilingual service', 'Servicio bilingüe'), desc: l('English and Spanish, start to finish.', 'Inglés y español de principio a fin.') },
    ],
    hours: [w(MS, '9am – 6pm'), w(SUN, 'By appointment', 'Con cita')],
    imageBase: 'realestate',
  },
  {
    slug: 'boutique', category: 'retail', industry: l('Boutique / Retail', 'Boutique / Tienda'), businessType: 'boutique-retail',
    business: 'Marigold & Co.', city: 'Naples, FL', address: '35 Fifth Avenue South, Naples, FL 34102', phone: '(239) 555-0123', email: 'shop@marigoldandco.example',
    font: 'serif', layout: 'split', rounded: true,
    colors: { bg: '#FFFFFF', fg: '#2A1520', accent: '#BE185D', accentFg: '#FFFFFF', soft: '#FCEAF2' },
    tagline: l('Women’s boutique · Shop online', 'Boutique para mujer · Compra en línea'),
    heroTitle: l('Pieces you will reach for again and again.', 'Prendas que querrás usar una y otra vez.'),
    heroSub: l('Small-batch clothing, jewelry and gifts, picked by us and shipped to your door or ready for pickup.', 'Ropa, joyería y regalos en pequeñas series, elegidos por nosotras y enviados a tu puerta o listos para recoger.'),
    cta: l('Shop the collection', 'Ver la colección'),
    services: [
      s('New arrivals', 'Novedades', 'from $38', 'Fresh pieces every week.', 'Prendas nuevas cada semana.'),
      s('Jewelry', 'Joyería', 'from $22', 'Handmade pieces from local artists.', 'Piezas hechas a mano por artistas locales.'),
      s('Gift cards', 'Tarjetas de regalo', '$25 – $200', 'The easy gift, delivered by email.', 'El regalo fácil, entregado por correo.'),
      s('Personal styling', 'Asesoría de estilo', 'Free', 'Book a 30-minute session in store.', 'Reserva 30 minutos en la tienda.'),
    ],
    about: l('Marigold & Co. is a neighborhood boutique run by two friends. We choose every piece ourselves, work with small makers and love helping you find something that feels like you.', 'Marigold & Co. es una boutique de barrio a cargo de dos amigas. Elegimos cada pieza nosotras mismas, trabajamos con pequeños talleres y nos encanta ayudarte a encontrar algo que se sienta como tú.'),
    why: [
      { title: l('Small-batch pieces', 'Piezas en series pequeñas'), desc: l('Less chance of seeing the same thing twice.', 'Menos probabilidad de ver lo mismo dos veces.') },
      { title: l('Easy returns', 'Cambios fáciles'), desc: l('30 days, in store or by mail.', '30 días, en tienda o por correo.') },
      { title: l('Free local pickup', 'Recogida local gratis'), desc: l('Order online and pick up in an hour.', 'Pide en línea y recoge en una hora.') },
    ],
    hours: [w(MS, '10am – 6pm'), w(SUN, '11am – 4pm')],
    imageBase: 'boutique',
  },
  ...moreDemos,
  ...newDemos,
]

export function getDemo(slug: string): Demo | undefined {
  return demos.find((d) => d.slug === slug)
}
