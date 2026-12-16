// Eventos de muestra para la demo de cada modelo. Hay uno por tipo de evento;
// el modelo pone las fotos (carpeta demo/<tipo>/) y el idioma sale del país
// de quien visita. Los textos propios (historia, regalos…) no van acá: salen
// del diccionario del tipo de evento, así la demo siempre habla como el país.
import { LUGARES_PAIS } from './lugares-pais.js';
import { formatoPais, horaTexto } from '../textos/regional.js';
import { regalosDemo } from './regalos-demo.js';
import { REGLAS_ACTUALES } from '../panel/esquemas.js';
import { nombresDemo, PERSONAS, ITINERARIO_IDIOMAS, IDIOMAS_DEMO } from './demos-idiomas.js';

const EN = (variante) => variante === 'en';
const CANCIONES_DEMO = [['Dancing Queen', 'ABBA', 'Sofi', 14], ["Don't Stop Me Now", 'Queen', 'Martín', 11], ['Uptown Funk', 'Mark Ronson, Bruno Mars', 'Lu', 9],
  ['September', 'Earth, Wind & Fire', 'Marta', 7], ['Bailando', 'Enrique Iglesias', 'Juan', 6], ['I Gotta Feeling', 'Black Eyed Peas', 'Caro', 5],
  ['Shut Up and Dance', 'WALK THE MOON', 'Pedro', 4], ['Vivir Mi Vida', 'Marc Anthony', 'Rosa', 3], ['Happy', 'Pharrell Williams', 'Nico', 2]];

const LUGARES = {
  iglesia: { nombre: 'Parroquia Natividad del Señor', direccion: 'Av. Eugenia Tapia de Cruz 524, Escobar, Bs. As.', foto: 'img/demo-iglesia.jpg' },
  estancia: { nombre: 'Estancia La Soñada del Pilar', direccion: 'Sor Teresa y Cabo de Hornos, Pilar, Bs. As.', foto: 'img/demo-lugar.jpg' },
};

// Lo que cambia por tipo de evento
const POR_TIPO = {
  boda: { nombres: { a: 'Sofi', b: 'Ale' }, portada: 4, galeria: 12, testigos: true, ceremonia: 'religiosa' },
  15: { nombres: { a: 'Mariana' }, portada: 4, galeria: 12, ceremonia: 'religiosa' },
  bautismo: { nombres: { a: 'Fátima' }, portada: 1, galeria: 12, ceremonia: 'religiosa' },
  comunion: { nombres: { a: 'Mariana' }, portada: 1, galeria: 6, ceremonia: 'religiosa' },
  cumple: { nombres: { a: 'Mariel' }, portada: 0, galeria: 6, ceremonia: null },
  infantil: { nombres: { a: 'Martín' }, portada: 1, galeria: 6, ceremonia: null, hora: '17:00' },
  graduacion: { nombres: { a: 'Cinthia' }, portada: 1, galeria: 6, ceremonia: 'simbolica', horas: ['14:00', '18:00'], fecha: '2027-11-12' },
  babyshower: { nombres: { a: 'Mateo' }, portada: 1, galeria: 6, ceremonia: null, hora: '17:00' },
  revelacion: { nombres: { a: 'Dani & Marce' }, portada: 1, galeria: 6, ceremonia: null, hora: '17:00' },
  navidad: { nombres: { a: 'Familia Pérez' }, portada: 1, galeria: 8, ceremonia: null, fecha: '2027-12-24' },
};

const ITINERARIO = {
  boda: [['20:00', 'ceremonia', 'Ceremonia', 'Ceremony'], ['21:00', 'recepcion', 'Recepción', 'Reception'], ['22:00', 'cena', 'Cena', 'Dinner'], ['23:30', 'vals', 'Vals', 'First dance'], ['00:30', 'torta', 'Torta', 'Cake'], ['02:00', 'fiesta', 'Fiesta', 'Party']],
  15: [['20:00', 'iglesia', 'Ceremonia', 'Ceremony'], ['21:00', 'recepcion', 'Recepción', 'Reception'], ['22:00', '15', 'Entrada', 'Grand entrance'], ['23:00', 'vals', 'Vals', 'Waltz'], ['00:30', 'torta', 'Torta', 'Cake'], ['02:00', 'fiesta', 'Fiesta', 'Party']],
  bautismo: [['11:00', 'iglesia', 'Bautismo', 'Baptism'], ['13:00', 'recepcion', 'Recepción', 'Reception'], ['14:00', 'cena', 'Almuerzo', 'Lunch'], ['16:00', 'torta', 'Torta', 'Cake']],
  comunion: [['11:00', 'iglesia', 'Misa', 'Mass'], ['13:00', 'recepcion', 'Recepción', 'Reception'], ['14:00', 'cena', 'Almuerzo', 'Lunch'], ['16:00', 'torta', 'Torta', 'Cake']],
  infantil: [['15:00', 'gorrito', '¡Bienvenidos a la aventura!', 'Welcome to the adventure!'], ['16:00', 'magia', 'Animación especial', 'Special entertainment'], ['17:00', 'pizza', 'Recarga de energía', 'Snack time'], ['18:30', 'pinata', 'Hora de la piñata', 'Piñata time'], ['19:00', 'torta', 'Pastel y fin de la fiesta', 'Cake and goodbye']],
  graduacion: [['20:00', 'recepcion', 'Recepción del Graduado', 'Graduate\'s welcome'], ['20:30', 'mic', 'Palabras de agradecimiento', 'Thank-you words'], ['21:00', 'cena', 'Cena', 'Dinner'], ['22:00', 'baile', '¡Que empiece la fiesta!', 'Let the party begin!']],
  babyshower: [['16:00', 'recepcion', '¡Bienvenidos! (Abrazos y fotos)', 'Welcome! (Hugs and photos)'], ['16:30', 'cena', 'A comer delicioso', 'Time to eat'], ['17:00', 'osito', '¡Que comiencen los juegos!', 'Let the games begin!'], ['18:00', 'torta', 'Pastel y deseos para el bebé', 'Cake and wishes for the baby'], ['18:30', 'regalo', 'Regalos y despedida', 'Gifts and goodbye']],
  revelacion: [['17:00', 'recepcion', 'Bienvenida', 'Welcome'], ['17:30', 'osito', 'Juegos', 'Games'], ['18:30', 'burbujas', '¿Niño o niña?', 'Boy or girl?'], ['19:00', 'torta', 'Torta', 'Cake']],
  navidad: [['19:00', 'tragos', 'Cóctel de bienvenida', 'Welcome cocktail'], ['20:00', 'bengalas', 'Luces de bengala', 'Sparklers'], ['21:00', 'cena', '¡A cenar!', 'Dinner time!'], ['23:00', 'mic', 'Karaoke navideño', 'Christmas karaoke'], ['00:00', 'regalo', 'Intercambio de regalos', 'Gift exchange'], ['00:30', 'arbol', 'Brindis y risas junto al árbol', 'Toasts by the tree']],
  cumple: [['20:00', 'tragos', 'Rompiendo el hielo', 'Breaking the ice'], ['21:00', 'cena', 'A cenar se ha dicho', 'Dinner time'], ['22:00', 'disco', '¡Que empiece el baile!', 'Let the dancing begin!'], ['23:00', 'torta3', 'Mordisco al pastel y deseos', 'Cake and wishes'], ['23:30', 'baile', 'Hasta que el cuerpo aguante', 'Dance till we drop'], ['02:00', 'last-call2', 'Despedida', 'Farewell']],
};

// README (ronda 72): la canción de cada demo, como en los demos originales: en boda y 15 varía según el modelo;
// cumpleaños, bautismo y comunión comparten la suya; los infantiles y baby shower, una canción infantil
const MUSICA_BODA = { cinema: 'demo-cinema-boda', minimal: 'demo-cinema-boda', disco: 'demo-disco', rockabilly: 'demo-rock', graffiti: 'demo-15' };
const MUSICA_15 = {
  cinema: 'demo-cinema-boda', sky: 'demo-cinema-boda', minimal: 'demo-cinema-boda',
  euforia: 'demo-cinema-15', rouge: 'demo-cinema-15', sweet: 'demo-cinema-15', white: 'demo-cinema-15',
  floral: 'demo-boda', travel: 'demo-boda', byn: 'demo-boda', lila: 'demo-boda', luxury: 'demo-boda', natural: 'demo-boda', romantic: 'demo-boda',
  disco: 'demo-disco', rockabilly: 'demo-rock' };
export function musicaDemo(tipo, modelo) {
  if (tipo === 'boda') return MUSICA_BODA[modelo] || 'demo-boda';
  if (tipo === '15' || tipo === 'sweet16') return MUSICA_15[modelo] || 'demo-15';
  if (tipo === 'infantil' || tipo === 'babyshower' || tipo === 'revelacion') return 'demo-infantil';
  if (tipo === 'graduacion') return 'demo-bautismo';
  if (tipo === 'navidad') return 'demo-navidad';
  if (tipo === 'empresarial' || tipo === 'corporativo') return 'demo-empresarial';
  if (['bautismo', 'comunion', 'cumple'].includes(tipo)) return `demo-${tipo}`;
  return 'demo-boda';
}

export function eventoDemo({ tipo, variante, paquete, modelo, rutas, pais, precio = (usd) => `$${usd}` }) {
  // README (ronda 40): lugares, hoteles y cuenta de regalos del país del visitante (sin país en la lista: Argentina)
  const P = LUGARES_PAIS[String(pais || '').toUpperCase()] || null;
  const lugar = (clave, k) => (P ? { nombre: P[k][0], direccion: P[k][1], foto: LUGARES[clave].foto } : LUGARES[clave]);
  const cfg = POR_TIPO[tipo] || POR_TIPO.boda;
  const en = EN(variante);
  // README (ronda 44): en otros idiomas (pt, fr, it, de, nl, ca) la demo usa sus nombres, roles e itinerario
  const idi = IDIOMAS_DEMO.includes(variante) ? variante : variante === 'pt-pt' ? 'pt' : null; // README (ronda 180): Portugal con los datos en portugués
  const P_ = (k, es) => (idi ? PERSONAS[k][idi] : es);
  const fotosDe = `${rutas.modelo}/demo/${tipo}`;
  const comun = (p) => `${rutas.comun}/${p}`;
  const archivos = modelo.demo?.[tipo] || {};

  // El modelo puede fijar sus fotos de portada y el encuadre (modelo.json → demo.<tipo>.portadas:
  // ["hero-banner1.jpg", …] o [{ "f": "globo.jpg", "pos": "50% 30%", "posPc": "50% 40%" }])
  const propias = (archivos.portadas || []).map((x) => (typeof x === 'string' ? [x, '50% 50%'] : [x.f, x.pos || '50% 50%', x.posPc]));
  const portada = propias.length ? propias : cfg.portada === 4
    ? [['hero-banner1.jpg', '75% 25%'], ['hero-banner2.jpg', '45% 40%'], ['hero-banner3.jpg', '50% 25%'], ['hero-banner4.jpg', '50% 25%']]
    : [[archivos.portada || (cfg.portada ? 'hero-banner.jpg' : 'foto1.jpg'), '50% 40%']];
  const galeria = Array.from({ length: cfg.galeria }, (_, i) => `${fotosDe}/foto${i + 1}.jpg`);
  const hora = cfg.horas || (tipo === 'bautismo' || tipo === 'comunion' ? ['11:00', '13:00'] : ['20:00', '21:00']);

  return {
    id: `demo-${modelo.id}-${tipo}`,
    tipo, modelo: modelo.id, paquete, variante, reglas: REGLAS_ACTUALES, // README (ronda 167): las reglas de hoy (qué es de cada plan)
    zonaHoraria: P?.tz || 'America/Argentina/Buenos_Aires', pais: String(pais || '').toUpperCase() || undefined,
    nombres: nombresDemo(archivos.nombres || cfg.nombres, idi),
    ceremonia: cfg.ceremonia
      ? { modo: 'separada', tipo: cfg.ceremonia, inicio: `${cfg.fecha || '2027-09-12'}T${hora[0]}`, fin: `${cfg.fecha || '2027-09-12'}T${hora[0].replace(/^(\d\d)/, (h) => String(+h + 1).padStart(2, '0'))}`, ...lugar('iglesia', 'iglesia'), foto: comun(LUGARES.iglesia.foto) }
      : { modo: 'sin' },
    celebracion: { inicio: `${cfg.fecha || '2027-09-12'}T${cfg.ceremonia ? hora[1] : cfg.hora || '21:00'}`, ...lugar('estancia', 'salon'), foto: comun(LUGARES.estancia.foto) },
    fotos: {
      portada: portada.map(([f, pos, posPc]) => ({ url: `${fotosDe}/${f}`, pos, ...(posPc ? { posPc } : {}) })),
      galeria,
      rsvp: `${fotosDe}/${archivos.rsvp || 'rsvp.jpg'}`,
      historia: modelo.fotoHistoria ? `${fotosDe}/inicial.jpg` : '',
      album: `${fotosDe}/${archivos.album || 'instagram.jpg'}`,
    },
    musica: { archivo: comun(`audio/${musicaDemo(tipo, modelo.id)}.mp3`) },
    rsvp: { cierre: '2027-08-10', acompanantes: 2, preguntas: { comida: true, ninos: tipo === 'boda', traslado: true, cancion: true } }, // README (ronda 169): sin la del alcohol; con la canción (si el plan la tiene)
    // README (ronda 169): «Las más pedidas» de muestra (canciones conocidas en todos lados)
    cancionesDemo: CANCIONES_DEMO.map(([titulo, artista, pidio, votos]) => ({ clave: `${artista}|${titulo}`.toLowerCase(), titulo, artista, pidio, votos, mio: false })),
    // README (ronda 44): en las demos se ven también los colores de referencia (blanco, azul y crema); en el panel empiezan vacíos
    dresscode: { evitar: ['#ffffff', '#2f5d9b', '#efe4cc'], fotos: [1, 2, 3, 4, 5, 6].map((n) => comun(`img/demo-dress${n}.jpg`)) },
    hospedaje: {
      items: P ? P.hoteles : [
        { nombre: 'Hilton', direccion: 'Ruta 21, Km. 60.5', link: 'https://www.hilton.com/' },
        { nombre: 'Sheraton', direccion: 'Av. Principal 321', link: 'https://www.marriott.com/' },
      ],
    },
    bus: { paradas: [{ detalle: P ? `${P.bus} - ${horaTexto(17, '00', formatoPais(pais, variante), variante)}` : idi ? '432 Independencia Ave. - 5:00 PM' : 'Av. Independencia 432 - 17:00hs' }, {}] },
    itinerario: (ITINERARIO[tipo] || ITINERARIO.boda).map(([h, icono, es, eng]) => ({ hora: idi ? h : `${h}${variante === 'es-ar' || variante === 'es-cr' ? 'hs' : ' h'}`, icono, texto: idi ? ITINERARIO_IDIOMAS[eng]?.[idi] || eng : es })),
    // README (ronda 138): el subtítulo de cada testigo solo en las demos de boda y 15/Sweet 16 (los demás eventos lo tienen en el panel, vacío)
    testigos: (cfg.testigos
      ? [
        { nombre: P_('hombre', 'Juan Fernández'), rol: P_('rolHermano', 'HERMANO DEL NOVIO'), foto: comun('img/demo-testigo1.jpg') },
        { nombre: P_('mujer', 'Marcela García'), rol: P_('rolAmigaNovia', 'MEJOR AMIGA DE LA NOVIA'), foto: comun('img/demo-testigo2.jpg') },
      ]
      : tipo === 'cumple' ? [
        { nombre: P_('hombre', 'Juan Fernández'), rol: P_('rolAmigo', 'MEJOR AMIGO'), foto: comun('img/demo-testigo1.jpg') },
        { nombre: P_('mujer', 'Marcela García'), rol: P_('rolAmiga', 'MEJOR AMIGA'), foto: comun('img/demo-testigo2.jpg') },
      ] : [
        { nombre: P_('hombre', 'Juan Fernández'), rol: P_('rolPadrino', 'PADRINO'), foto: comun('img/demo-testigo1.jpg') },
        { nombre: P_('mujer', 'Marcela García'), rol: P_('rolMadrina', 'MADRINA'), foto: comun('img/demo-testigo2.jpg') },
      ]).map((x) => (['boda', '15'].includes(tipo) ? x : { ...x, rol: '' })),
    album: { url: 'https://albunear.com/demo' },
    // Playlist de muestra (en la demo la lista viene escrita; en una invitación se lee de Spotify)
    playlist: { link: 'https://open.spotify.com/playlist/37i9dQZF1DX50QitC6Oqtn', cantidad: 10, minutos: 42, pistas: [
      { t: 'Gloria', a: 'Laura Branigan', d: '4:50' }, { t: 'La Isla del Sol', a: 'El Símbolo', d: '4:17' }, { t: 'Flaca', a: 'Andrés Calamaro', d: '4:38' },
      { t: 'Perfect', a: 'Ed Sheeran', d: '4:23' }, { t: 'Tu Misterioso Alguien', a: 'Miranda!', d: '4:05' }, { t: 'Vivir mi vida', a: 'Marc Anthony', d: '4:12' },
      { t: 'Thinking Out Loud', a: 'Ed Sheeran', d: '4:41' }, { t: 'Bailando', a: 'Enrique Iglesias', d: '4:03' }, { t: 'Despacito', a: 'Luis Fonsi', d: '3:48' }, { t: 'Shallow', a: 'Lady Gaga', d: '3:35' },
    ] },
    regalos: {
      cuentas: [
        { etiqueta: P ? P.banco[0] : idi ? 'IBAN' : 'Alias', dato: P ? P.banco[1] : idi ? 'XX00 0000 0000 0000' : 'XXX-XXX-XXX' },
        { etiqueta: P_('titularEtiqueta', 'Titular'), dato: P_('titular', 'Juan Fulano'), copiable: false },
      ],
      lista: { etiqueta: P_('lista', 'Lista'), dato: '000000-00', link: 'https://amoinvitar.com/' },
      // README (ronda 166): en la demo Deluxe se ve la lista simbólica (con billetera digital y aporte libre); en Basic y Premium, la tienda
      ...(paquete === 'deluxe' ? {
        cuentasOn: true, listaOn: true, listaTipo: 'simbolica', uso: 'multiple', conteo: false, aporteLibre: true,
        billeteras: [String(pais || '').toUpperCase() === 'AR' ? { nombre: 'Mercado Pago', link: 'https://www.mercadopago.com.ar/' } : { nombre: 'PayPal', link: 'https://www.paypal.com/' }],
        productos: regalosDemo(tipo, idi, { precio, foto: (n) => comun(`img/demo-regalo${n}.jpg`) }),
      } : {}),
    },
    redes: { instagram: 'https://www.instagram.com/amoinvitar/', facebook: 'https://www.facebook.com/amoinvitar' },
    acceso: {},
    secciones: {},
  };
}
