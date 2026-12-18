// ════════════════════════════════════════════════════════════════════
// ESQUEMAS DEL PANEL
//
// El panel no se programa a mano para cada modelo: se arma con esto.
// Cada producto (invitación, Save The Date, diseño a medida…) tiene sus
// pasos, y cada paso sus campos. El "id" de un campo es la ruta donde se
// guarda dentro de los datos del evento (la misma que lee el motor).
//
// Tipos de campo:
//   texto · area · numero · fecha · fechaHora · hora · switch · opciones
//   color · url · foto · fotos · mp3 · lista (con subcampos) · slug · invitados
//
// Opcionales en cada campo: max (caracteres o ítems), requerido, ayuda,
// placeholder, si: { campo, es | no } (se muestra según otro campo).
// Las etiquetas usan infinitivos y sustantivos para que sirvan igual en
// todos los países (sin tú/vos).
// ════════════════════════════════════════════════════════════════════

import { SECCION_MINIMA } from '../catalogo.js';
import { ZONAS } from '../datos/zonas.js';
import { FUENTES } from '../datos/fuentes.js';

const ORDEN_PAQUETES = ['gratis', 'basic', 'premium', 'deluxe'];
// Revelación de género: un solo campo de nombre libre (uno o dos nombres, como lo escriba el cliente)
const PLURAL = new Set(['boda']);

// ── Campos reutilizables ──────────────────────────────────────────────

// Idiomas de la invitación. El español tiene variantes (tú, vos, vosotros)
export const IDIOMAS_BASE = [
  { v: 'es', etiqueta: 'Español' }, { v: 'en', etiqueta: 'Inglés' }, { v: 'pt-pt', etiqueta: 'Portugués' }, { v: 'pt', etiqueta: 'Portugués (Brasil)' }, // README (ronda 180): Portugal y Brasil por separado
  { v: 'fr', etiqueta: 'Francés' },
  { v: 'it', etiqueta: 'Italiano' }, { v: 'ca', etiqueta: 'Catalán' }, { v: 'de', etiqueta: 'Alemán' }, { v: 'nl', etiqueta: 'Neerlandés' },
  { v: 'zh', etiqueta: 'Chino simplificado' }, // README (ronda 185)
];
export const VARIANTES_ES = [
  { v: 'es', etiqueta: 'Español neutro (tú)' }, { v: 'es-es', etiqueta: 'Español de España (tú / vosotros)' },
  { v: 'es-ar', etiqueta: 'Español rioplatense (vos)' }, { v: 'es-cr', etiqueta: 'Español centroamericano (vos)' },
];
// Bandera que muestra cada idioma en la invitación (el cliente elige el país)
const PAIS = { ar: 'Argentina', es: 'España', mx: 'México', co: 'Colombia', cl: 'Chile', uy: 'Uruguay', py: 'Paraguay', pe: 'Perú', ve: 'Venezuela', ec: 'Ecuador',
  bo: 'Bolivia', cr: 'Costa Rica', ni: 'Nicaragua', gt: 'Guatemala', hn: 'Honduras', sv: 'El Salvador', pa: 'Panamá', do: 'Rep. Dominicana', cu: 'Cuba', pr: 'Puerto Rico',
  us: 'Estados Unidos', gb: 'Reino Unido', ca: 'Canadá', au: 'Australia', ie: 'Irlanda', nz: 'Nueva Zelanda', br: 'Brasil', pt: 'Portugal', fr: 'Francia', be: 'Bélgica',
  ch: 'Suiza', it: 'Italia', de: 'Alemania', at: 'Austria', nl: 'Países Bajos', 'es-ct': 'Cataluña', ad: 'Andorra', cn: 'China', sg: 'Singapur' };
const PAISES_IDIOMA = {
  es: ['es', 'ar', 'mx', 'co', 'cl', 'uy', 'py', 'pe', 've', 'ec', 'bo', 'cr', 'ni', 'gt', 'hn', 'sv', 'pa', 'do', 'cu', 'pr', 'us'],
  en: ['gb', 'us', 'ca', 'au', 'ie', 'nz'], pt: ['br'], 'pt-pt': ['pt'], fr: ['fr', 'be', 'ch', 'ca'], it: ['it', 'ch'], ca: ['es-ct', 'ad'], de: ['de', 'at', 'ch'], nl: ['nl', 'be'], zh: ['cn', 'sg'],
};
export const BANDERAS = Object.fromEntries(Object.entries(PAISES_IDIOMA).map(([l, ps]) => [l, ps.map((v) => ({ v, etiqueta: PAIS[v] }))]));
// Bandera por defecto: la del país de la variante o del evento
export function banderaDe(l, datos = {}) {
  const elegida = datos.idiomas?.banderas?.[l];
  if (elegida && PAISES_IDIOMA[l]?.includes(elegida)) return elegida;
  if (l === 'es') {
    const v = String(datos.variante || 'es');
    if (v === 'es-es') return 'es';
    if (v === 'es-ar') return 'ar';
    if (v === 'es-cr') return 'cr';
  }
  return PAISES_IDIOMA[l]?.[0] || null;
}

const IDIOMAS = [...VARIANTES_ES, ...IDIOMAS_BASE.filter((x) => x.v !== 'es')];

// Nombres de los íconos del itinerario (el archivo es timeline-icon-<id>.png)
const ICONOS = {
  ceremonia: 'Ceremonia', iglesia: 'Iglesia', recepcion: 'Recepción', brindis: 'Brindis', tragos: 'Tragos', cena: 'Cena',
  vals: 'Vals', baile: 'Baile', fiesta: 'Fiesta', disco: 'Disco', torta: 'Torta', ramo: 'Ramo', zapatos: 'Zapatos',
  camara: 'Fotos', mic: 'Micrófono', novios: 'Novios', 15: '15 años', baby: 'Bebé', infantil: 'Infantil', 'last-call': 'Última ronda',
  // Comunes a todos los modelos (public/comun/img/itinerario)
  corazon: 'Corazón', civil: 'Civil / firma', vela: 'Vela', caliz: 'Cáliz', globos: 'Globos', regalo: 'Regalos', mamadera: 'Mamadera',
  corona: 'Corona', cupcake: 'Mesa dulce', luna: 'Despedida', estrella: 'Show', fuegos: 'Fuegos artificiales', bus: 'Traslado', musica: 'Música',
  // Ronda 19 (scripts/iconos-itinerario.mjs)
  birrete: 'Birrete', diploma: 'Diploma', medalla: 'Medalla', trofeo: 'Trofeo', libros: 'Libros', birretes: 'Birretes al aire', atril: 'Discurso',
  egresado: 'Egresado', grupo: 'Foto grupal', avion: 'Viaje',
  gorrito: 'Gorrito de fiesta', chupetin: 'Chupetín', helado: 'Helado', pochoclo: 'Pochoclo', pelota: 'Juegos', magia: 'Show de magia', castillo: 'Castillo inflable',
  osito: 'Osito', cohete: 'Cohete', auto: 'Auto', pizza: 'Pizza', pinata: 'Piñata', paleta: 'Pintacaritas', rompecabezas: 'Rompecabezas', calesita: 'Calesita',
  burbujas: 'Burbujas', tren: 'Trencito',
  arbol: 'Árbol de Navidad', campanas: 'Campanas', baston: 'Bastón de caramelo', muneco: 'Muñeco de nieve', gorro: 'Gorro de Papá Noel', copo: 'Copo de nieve',
  bota: 'Bota navideña', esfera: 'Esfera', guirnalda: 'Corona navideña', belen: 'Estrella de Belén', reloj: 'Cuenta regresiva', champagne: 'Champagne',
  paloma: 'Paloma', cruz: 'Cruz', biblia: 'Biblia', rosario: 'Rosario', concha: 'Concha bautismal', gota: 'Agua bendita', angel: 'Ángel', uvas: 'Uvas', espiga: 'Espiga',
  cubiertos: 'Cubiertos', copas: 'Copas', torta4: 'Torta', auriculares: 'DJ', vinilo: 'Vinilo', polaroid: 'Fotos instantáneas', cafe: 'Café',
  hamburguesa: 'Trasnoche', sol: 'Día / brunch', ubicacion: 'Llegada', trago: 'Barra de tragos', botella: 'Vino', bengalas: 'Bengalas', confeti: 'Confeti',
  anillos: 'Anillos', corazones: 'Corazones', mesa: 'Banquete', baile2: 'Baile',
  // README (ronda 91): corporativos
  presentacion: 'Presentación', networking: 'Networking', laptop: 'Laptop / demo', edificio: 'Empresa', grafico: 'Resultados',
};
// Íconos del itinerario que van en todas las invitaciones (además de los del modelo), en public/comun/img/itinerario.
// Los de siempre van en todos los eventos; los grupos, según el tipo de evento (así la lista no se hace eterna).
// Los clásicos de las invitaciones (antes en cada modelo, ahora comunes)
const ICONOS_CLASICOS = ['ceremonia', 'iglesia', 'iglesia2', 'recepcion', 'brindis', 'brindis2', 'tragos', 'cena', 'vals', 'baile', 'fiesta', 'disco', 'torta', 'torta2', 'torta3',
  'ramo', 'zapatos', 'camara', 'mic', 'novios-a', 'novios-b', 'novios-c', '15', 'baby', 'infantil', 'last-call', 'last-call2'];
const ICONOS_SIEMPRE = [...ICONOS_CLASICOS, 'corazon', 'civil', 'vela', 'caliz', 'globos', 'regalo', 'mamadera', 'corona', 'cupcake', 'luna', 'estrella', 'fuegos', 'bus', 'musica'];
const GRUPOS_ICONOS = {
  general: ['cubiertos', 'copas', 'torta4', 'auriculares', 'vinilo', 'polaroid', 'cafe', 'hamburguesa', 'sol', 'ubicacion', 'trago', 'botella', 'bengalas', 'confeti', 'anillos', 'corazones', 'mesa', 'baile2'],
  graduacion: ['birrete', 'diploma', 'medalla', 'trofeo', 'libros', 'birretes', 'atril', 'egresado', 'grupo', 'avion'],
  infantil: ['gorrito', 'chupetin', 'helado', 'pochoclo', 'pelota', 'magia', 'castillo', 'osito', 'cohete', 'auto', 'pizza', 'pinata', 'paleta', 'rompecabezas', 'calesita', 'burbujas', 'tren'],
  navidad: ['arbol', 'campanas', 'baston', 'muneco', 'gorro', 'copo', 'bota', 'esfera', 'guirnalda', 'belen', 'reloj', 'champagne'],
  religioso: ['paloma', 'cruz', 'biblia', 'rosario', 'concha', 'gota', 'angel', 'uvas', 'espiga'],
  corporativo: ['presentacion', 'networking', 'laptop', 'edificio', 'grafico', 'atril', 'trofeo', 'medalla', 'grupo', 'avion', 'reloj', 'champagne'],
};
const GRUPOS_POR_TIPO = {
  boda: ['general', 'religioso', 'navidad'], 15: ['general', 'religioso', 'graduacion'], bautismo: ['religioso', 'infantil', 'general'], comunion: ['religioso', 'infantil', 'general'],
  cumple: ['general', 'infantil', 'graduacion'], graduacion: ['graduacion', 'general'], infantil: ['infantil', 'general'], navidad: ['navidad', 'general'],
  babyshower: ['infantil', 'general'], revelacion: ['infantil', 'general'], empresarial: ['corporativo', 'general', 'navidad'],
};
export const ICONOS_COMUNES = [...ICONOS_SIEMPRE, ...Object.values(GRUPOS_ICONOS).flat()];
export const iconosComunesDe = (tipo) => [...ICONOS_SIEMPRE, ...(GRUPOS_POR_TIPO[tipo] || ['general']).flatMap((g) => GRUPOS_ICONOS[g])];
const nombreIcono = (v) => {
  const [, base, n] = /^(.*?)(?:-?([a-z]|\d))?$/.exec(v) || [];
  const nombre = ICONOS[v] || ICONOS[base] || v;
  return ICONOS[v] || !n ? nombre : `${nombre} ${/\d/.test(n) ? n : n.charCodeAt(0) - 96}`;
};

// ── Pasos de la invitación web ────────────────────────────────────────
// Solo estos eventos tienen ceremonia o misa; cumpleaños, infantiles, egresos y empresariales no
export const CON_CEREMONIA = new Set(['boda', '15', 'bautismo', 'comunion', 'graduacion']);
// La segunda línea de la portada: [etiqueta, largo, ayuda]
const DETALLE = {
  infantil: ['Edad que cumple', 15, 'Por ejemplo "2 Años".'],
  graduacion: ['Clase o promoción', 30, 'Por ejemplo "CLASE 2027" o "PROMO 2027".'],
  revelacion: ['Frase de la portada', 60, 'Por ejemplo "Acompáñanos en la revelación de género".'],
};
// Lo mismo para testigos / padrinos
// En cumpleaños la sección es "Cómplices" (los amigos de quien cumple)
// README (ronda 138): ejemplo del subtítulo de cada testigo/padrino según el evento
const EJEMPLO_ROL = { boda: 'Hermano del novio', 15: 'Padrino', bautismo: 'Madrina', comunion: 'Padrino', cumple: 'Mejor amiga', graduacion: 'Profesora', infantil: 'Mamá', babyshower: 'Abuela', revelacion: 'Abuela', navidad: 'Anfitriona' };
export const CON_PADRINOS = new Set(['boda', '15', 'bautismo', 'comunion', 'cumple', 'graduacion', 'navidad', 'infantil', 'babyshower', 'revelacion']);

// Proporciones fijas de las fotos (las mismas de las fotos de muestra del modelo)
// README (ronda 166): campos de Regalos que se repiten (datos bancarios y billeteras: en el botón y en la lista simbólica)
const SI_CUENTAS = { campo: 'regalos.cuentasOn', es: true };
const SI_SIMBOLICA = [{ campo: 'regalos.listaOn', es: true }, { campo: 'regalos.listaTipo', es: 'simbolica' }];
const SI_TIENDA = [{ campo: 'regalos.listaOn', es: true }, { campo: 'regalos.listaTipo', es: 'tienda' }];
const CAMPO_CUENTAS = { id: 'regalos.cuentas', tipo: 'lista', etiqueta: 'Datos bancarios', max: 6, agregar: 'Agregar dato bancario', inicial: 1, requerido: true,
  // README (ronda 172): alcanza con una billetera digital (el botón «Ver datos» se muestra igual)
  requeridoO: 'regalos.billeteras', etiquetaFalta: 'Botón «Ver datos»: al menos un dato bancario o una billetera digital', ayuda: 'Cada dato se puede copiar con un toque en la invitación.', campos: [
    { id: 'etiqueta', tipo: 'texto', etiqueta: 'Dato', max: 30, placeholder: 'Cuenta bancaria / IBAN / Alias / Titular…' }, { id: 'dato', tipo: 'texto', etiqueta: 'Valor', max: 60 },
  ] };
const CAMPO_BILLETERAS = { id: 'regalos.billeteras', tipo: 'lista', etiqueta: 'Billeteras digitales', max: 4, agregar: 'Agregar billetera digital', campos: [
  { id: 'nombre', tipo: 'texto', etiqueta: 'Billetera', max: 30, placeholder: 'Mercado Pago, PayPal…' }, { id: 'link', tipo: 'texto', etiqueta: 'Link, número o alias', max: 200, placeholder: 'https://… o el número / alias' }, // README (ronda 172): también un número o texto (se copia)
] };
export const PROPORCION = { galeria: '1:1', lugar: '9:4', dress: '4:9', testigo: '1:1', miniatura: '1.91:1' };
// La galería: el cliente elige la proporción de todas las fotos
export const PROPORCION_GALERIA = { cuadrada: '1:1', horizontal: '3:2', vertical: '2:3' };

// "Incluir fotos": muchos prefieren la invitación sin fotos en alguna sección
const conFotos = (grupo, etiqueta = 'Incluir foto en esta sección') => ({ id: `fotosOn.${grupo}`, tipo: 'switch', etiqueta, defecto: true, rearmar: true });
const siFotos = (grupo) => ({ campo: `fotosOn.${grupo}`, no: false });

// Título de una sección: sin etiqueta, el texto va dentro del campo ("Cambiar título")
const titulo = (clave, extra = {}) => ({ id: `textos.${clave}`, tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: clave, ...extra });

// Lugar: fecha y hora, nombre y el link de Google Maps (con él se arma el mapa y el botón)
const AYUDA_MAPA = 'En Google Maps: buscar el lugar, tocar "Compartir" y "Copiar link" (o copiar la dirección de la barra del navegador).';
const lugarCampos = (p, { fecha, ejemplo, cual = fecha.replace(/^Fecha de(l| la)? /, '') }) => [
  { id: `${p}.fecha`, tipo: 'fecha', etiqueta: fecha, requerido: true, ancho: 'mitad' },
  { id: `${p}.hora`, tipo: 'hora', etiqueta: 'Hora de inicio', etiquetaFalta: `Hora de inicio (${cual})`, requerido: true, ancho: 'mitad' },
  { id: `${p}.nombre`, tipo: 'texto', etiqueta: 'Nombre del lugar', etiquetaFalta: `Nombre del lugar (${cual})`, requerido: true, max: 80, placeholder: ejemplo, ayuda: 'También se puede incluir la dirección.' },
  { id: `${p}.mapaLink`, tipo: 'url', etiqueta: 'Link de Google Maps', etiquetaFalta: `Link de Google Maps (${cual})`, requerido: true, placeholder: 'https://maps.app.goo.gl/…', ayuda: AYUDA_MAPA },
];

// README (ronda 141): lugar libre extra (Deluxe): título libre, fecha, hora, lugar y mapa; puede verlo solo un grupo de invitados
// README (ronda 186): las invitaciones nuevas y los borradores llevan «lugaresV2» (lo pone el servidor): el lugar adicional va al
// final (con «Es el primer lugar») y cada lugar tiene su casilla «Solo para un grupo de invitados». Las ya publicadas, como antes.
const V1 = { campo: 'lugaresV2', no: true }, V2 = { campo: 'lugaresV2', es: true };
const conSi = (si, ...mas) => [...(Array.isArray(si) ? si : si ? [si] : []), ...mas];
const siPrevio = (si) => [...(si ? [si] : []), { campo: 'previo.activo', es: true }];
const INFO_GRUPO = 'Lo ven solo los invitados del grupo. Los demás ven la invitación sin este lugar. En la lista de invitados, marca a los del grupo en la columna con el título de este lugar: su link personal ya lo muestra.';
const casillaGrupo = (p, si) => ({ id: `${p}.soloGrupo`, tipo: 'switch', estilo: 'check', etiqueta: 'Solo para un grupo de invitados', rearmar: true, info: INFO_GRUPO, si });
const camposPrevio = ({ si = null, etiqueta }) => [
  { id: 'previo.activo', tipo: 'switch', etiqueta, paquete: 'deluxe', rearmar: true, si: conSi(si, V1),
    ayuda: 'Un lugar más con su título, fecha y mapa (una cena previa, el civil, un brunch…).' },
  { id: 'separador.previo', tipo: 'nota', texto: 'Lugar/fecha adicional', si: conSi(siPrevio(si), V1), estilo: 'subtitulo' },
  // README (ronda 142): sin insignia (ya la tiene el lugar libre), arriba y con la lista de invitados
  { id: 'previo.soloGrupo', tipo: 'switch', etiqueta: 'Solo para un grupo de invitados', rearmar: true, si: conSi(siPrevio(si), V1),
    ayuda: 'Lo ven solo los invitados del grupo. Los demás ven la invitación sin este lugar. En la lista de invitados, marca a los del grupo en la columna «Lugar/fecha adicional»: su link personal ya lo muestra.' },
  { id: 'previo.titulo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'previo.titulo', placeholder: 'Cena de bienvenida', si: conSi(siPrevio(si), V1) },
  ...lugarCampos('previo', { fecha: 'Fecha', ejemplo: 'Restaurante La Terraza', cual: 'lugar/fecha adicional' }).map((c) => ({ ...c, si: conSi(siPrevio(si), V1) })),
];
// README (ronda 186): el lugar adicional al final (después de la celebración); con «Es el primer lugar» se muestra primero
const camposPrevioV2 = ({ si = null }) => [
  { id: 'separador.previoV2', tipo: 'nota', estilo: 'linea', si: conSi(si, V2) },
  { id: 'previo.activo', tipo: 'switch', etiqueta: 'Agregar un lugar/fecha adicional', paquete: 'deluxe', rearmar: true, si: conSi(si, V2),
    ayuda: 'Un lugar más con su título, fecha y mapa (una cena previa, el civil, un brunch…).' },
  { id: 'previo.primero', tipo: 'switch', estilo: 'check', etiqueta: 'Es el primer lugar', detalle: 'se muestra antes que los demás', rearmar: true, linea: true, si: conSi(siPrevio(si), V2) },
  { id: 'separador.previo', tipo: 'nota', texto: 'Lugar/fecha adicional', si: conSi(siPrevio(si), V2), estilo: 'subtitulo' },
  { id: 'previo.titulo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'previo.titulo', placeholder: 'Cena de bienvenida', si: conSi(siPrevio(si), V2) },
  ...lugarCampos('previo', { fecha: 'Fecha', ejemplo: 'Restaurante La Terraza', cual: 'lugar/fecha adicional' }).map((c) => ({ ...c, si: conSi(siPrevio(si), V2) })),
  casillaGrupo('previo', conSi(siPrevio(si), V2)),
];

// Cómo se muestran las fotos de la galería
const TIPOS_GALERIA = [
  { v: 'carrusel', etiqueta: 'Carrusel', ayuda: 'Una foto por vez, se desliza.' },
  { v: 'mosaico', etiqueta: 'Mosaico', ayuda: 'Una foto grande y las demás más chicas alrededor.' },
  { v: 'grilla', etiqueta: 'Grilla', ayuda: 'Todas del mismo tamaño, en filas.' },
  { v: 'polaroids', etiqueta: 'Polaroids', ayuda: 'Como fotos impresas con marco blanco, apenas giradas.' },
];
// Hasta 20 fotos de galería en todos los paquetes y modelos
export const MAX_GALERIA = 20;

const REDES = [['instagram', 'Instagram'], ['facebook', 'Facebook'], ['tiktok', 'TikTok']];

function pasosInvitacion({ tipo, modelo, pruebaCanciones = false }) {
  const plural = PLURAL.has(tipo);
  // Lo máximo que trae el modelo (Deluxe): el plan se arma con lo que elige el cliente
  const incluye = modelo.paquetes.deluxe?.incluye || modelo.paquetes.premium?.incluye || {};
  const misa = tipo === '15' || tipo === 'comunion';
  const conCeremonia = CON_CEREMONIA.has(tipo);
  const padrinos = tipo === 'boda' ? 'Testigos' : tipo === 'cumple' ? 'Cómplices' : tipo === 'graduacion' ? 'Mentores' : tipo === 'navidad' ? 'Anfitriones' : tipo === 'infantil' ? 'Papás' : ['babyshower', 'revelacion'].includes(tipo) ? 'Círculo de amor' : 'Padrinos'; // README (ronda 136/137): Navidad → Anfitriones; infantiles → Papás; baby shower y revelación → Círculo de amor
  const tituloPadrinos = tipo === 'boda' ? 'Testigos/padrinos' : tipo === 'cumple' ? 'Cómplices' : tipo === 'graduacion' ? 'Mentores' : tipo === 'navidad' ? 'Anfitriones' : tipo === 'infantil' ? 'Papás' : ['babyshower', 'revelacion'].includes(tipo) ? 'Círculo de amor' : 'Padrinos';
  const hayCeremonia = { campo: 'ceremonia.modo', es: 'separada' };
  const unificada = { campo: 'ceremonia.modo', es: 'mismo-lugar' };
  const nCer = misa ? 'misa' : 'ceremonia';
  const g = modelo.galeria || {};
  // 0: el diseño no lleva foto de portada (Armonía, Beach, Black…) y no se muestra la opción
  const maxPortada = incluye.fotosPortada ?? 1;
  // Los modelos con slideshow lo traen también en Basic (fotosPortada > 1 en basic)
  const maxPortadaBasic = modelo.paquetes.basic?.incluye?.fotosPortada || 1;

  return [
    {
      id: 'portada', titulo: 'Portada', obligatoria: true,
      campos: [
        { id: 'nombres.a', tipo: 'texto', etiqueta: plural ? 'Nombre 1' : ({ graduacion: 'Nombre (o institución, si es un egreso)', navidad: 'Familia o nombre', revelacion: 'Nombre o nombres (como se tienen que ver)' })[tipo] || 'Nombre',
          max: ['graduacion', 'navidad', 'revelacion'].includes(tipo) ? 30 : 15, requerido: true, ancho: plural ? 'mitad' : null, placeholder: plural ? 'Lau' : ({ graduacion: 'Cinthia', navidad: 'Familia Pérez' })[tipo] || 'Sofi' },
        ...(plural ? [{ id: 'nombres.b', tipo: 'texto', etiqueta: 'Nombre 2', max: 15, requerido: true, ancho: 'mitad', placeholder: 'Pablo' }] : []),
        { id: 'nota.nombres', tipo: 'nota', estilo: 'ayuda', texto: plural ? '¿Cómo se tienen que ver los nombres? (nombres, diminutivos, apodos…). Por ejemplo: Lau y Pablo.'
          : '¿Cómo se tiene que ver el nombre? (nombre, diminutivo, apodo…). Por ejemplo: Sofi.' },
        ...(maxPortada ? [
        { id: 'nota.portada', tipo: 'nota', texto: maxPortada > 1 ? 'Fotos de portada' : 'Foto de portada', estilo: 'etiqueta' },
        conFotos('portada', maxPortada > 1 ? 'Incluir fotos en la portada' : 'Incluir foto en la portada'),
        // Modelos con video de portada: se elige foto o video
        ...(modelo.videoPortada ? [{ id: 'portada.tipo', tipo: 'opciones', etiqueta: 'En la portada va', defecto: 'fotos', rearmar: true, si: siFotos('portada'),
          valores: [{ v: 'fotos', etiqueta: 'Fotos' }, { v: 'video', etiqueta: 'Un video (hasta 30 segundos)', extra: 'video-portada' }] },
        { id: 'portada.video', tipo: 'video', etiqueta: 'Video de portada', maxSeg: 30, maxMB: 40, si: [siFotos('portada'), { campo: 'portada.tipo', es: 'video' }],
          ayuda: 'MP4 de hasta 30 segundos. En pantallas horizontales un video vertical se ve al centro, con una copia desenfocada de fondo.' }] : []),
        // Más de una foto de portada es de Premium
        { id: 'fotos.portada', tipo: 'fotos', etiqueta: maxPortada > 1 ? 'Fotos de portada' : 'Foto de portada', sinEtiqueta: true, max: maxPortada, portada: true, sinEncuadre: !!modelo.portadaSinEncuadre /* README (ronda 118): Romantic respeta la proporción de la foto */, nivelCantidad: maxPortada > maxPortadaBasic ? [maxPortadaBasic + 1, 'premium'] : null,
          si: modelo.videoPortada ? [siFotos('portada'), { campo: 'portada.tipo', no: 'video' }] : siFotos('portada') },
        { id: 'nota.portadaSinFoto', tipo: 'nota', texto: 'Sin fotos, la portada usa el fondo del diseño con los nombres.', si: { campo: 'fotosOn.portada', es: false } },
        ] : []),
        ...(tipo === 'navidad' ? [
          { id: 'textos.portada.antetitulo', tipo: 'texto', etiqueta: 'Título (primera línea)', max: 20, base: 'portada.antetitulo', ancho: 'mitad' },
          { id: 'textos.portada.titulo', tipo: 'texto', etiqueta: 'Título (en grande)', max: 16, base: 'portada.titulo', ancho: 'mitad' },
        // README (ronda 30): "Subtítulo"; en baby shower y revelación no se cambia (revelación tiene su "Frase de la portada")
        // README (ronda 44): subtítulo hasta 26 letras (para «WE'RE GETTING MARRIED!» y otros idiomas; con más de 15 se quitan las rayitas)
        ] : ['babyshower', 'revelacion'].includes(tipo) || modelo.sinSubtitulo /* README (ronda 146): Travel no lo muestra */ ? [] : [{ id: 'textos.portada.subtitulo', tipo: 'texto', etiqueta: 'Subtítulo', max: 26, base: 'portada.subtitulo', ancho: 'mitad', ayuda: tipo === 'boda' ? 'Por ejemplo "¡Nos casamos!", "Nuestra boda"…' : 'La frase debajo de los nombres.' }]),
        // README (ronda 82): con la historia apagada (siempre en Gratis y Basic) la invitación muestra un saludo corto en su
        // lugar: se edita acá, sin título y hasta 50 letras. Al prender la historia, el campo se va (va la historia).
        // Floral no lleva saludo (en ese diseño solo va la historia): modelo.json → sinBienvenida
        ...(modelo.sinBienvenida ? [] : [{ id: 'textos.bienvenida.texto', tipo: 'texto', etiqueta: 'Mensaje de bienvenida', max: 50, base: 'bienvenida.texto', si: { campo: 'secciones.historia', es: false },
          ayuda: 'Una frase corta que va en lugar de la historia (sin título). Con la sección Historia prendida, va la historia.' }]),
        // Segunda línea de la portada en los diseños que la traen (la edad, la promoción…)
        ...(modelo.sepiaPortada ? [{ id: 'portada.color', tipo: 'switch', estilo: 'check', etiqueta: 'Portada en color', detalle: 'este diseño la muestra en sepia', si: siFotos('portada') }] : []),
        ...(modelo.ciudadPortada ? [{ id: 'portada.ciudad', tipo: 'texto', etiqueta: 'Ciudad (junto a la fecha)', max: 18, ancho: 'mitad', ayuda: 'Por ejemplo "Miami". Vacío, no se muestra.' }] : []),
        ...(DETALLE[tipo] ? [{ id: 'textos.portada.detalle', tipo: 'texto', etiqueta: DETALLE[tipo][0], max: DETALLE[tipo][1], base: 'portada.detalle', ancho: 'mitad', ayuda: DETALLE[tipo][2] }] : []),
        { id: 'zonaHoraria', tipo: 'zona', etiqueta: 'País / zona horaria del evento', valores: ZONAS, requerido: true, ancho: 'mitad', ayuda: 'Para la cuenta regresiva y los calendarios.' },
        // Apagada: Premium y Deluxe muestran la portada de Basic (sin cuenta regresiva)
        { id: 'portada.cuenta', tipo: 'switch', etiqueta: 'Mostrar la cuenta regresiva', defecto: true, rearmar: true, planGratis: 'basic',
          ayuda: 'Desde el plan Basic. En el plan gratis no va: si la prendes, pasa a Basic.' },
        // Sobre de apertura (Premium y Deluxe). Apagado: la ventana de bienvenida original del diseño
        ...(incluye.sobre && tipo !== 'empresarial' ? [{ id: 'portada.sobre', tipo: 'switch', etiqueta: 'Sobre de apertura', defecto: false, rearmar: true, paquete: 'premium' /* README (ronda 146): se cobra */,
          ayuda: 'En los planes Premium y Deluxe. Al entrar se abre un sobre lacrado con las iniciales; apagado, aparece la ventana de bienvenida del diseño (si la invitación no tiene música de fondo, esta ventana no se muestra).' }] : []),
      ],
    },
    { id: 'musica', seccion: 'musica', titulo: 'Música de fondo', campos: [
      { id: 'musica.archivo', tipo: 'mp3', etiqueta: 'Canción (MP3)', sinEtiqueta: true, boton: 'Cargar canción (MP3)', maxMB: 12 },
      { id: 'musica.inicio', tipo: 'contador', etiqueta: 'Empezar la canción en el segundo…', min: 0, max: 600, paso: 5, si: { campo: 'musica.archivo' } },
      // README (ronda 172): cómo conseguir el MP3
      { id: 'nota.mp3', tipo: 'nota', estilo: 'ayuda', texto: '¿No tienes la canción en MP3? Busca en Google el nombre de la canción + «mp3», o usa un conversor online de YouTube a MP3 (busca «youtube a mp3»). Descarga el archivo a tu dispositivo y cárgalo aquí.' },
    ] },
    { id: 'historia', seccion: 'historia', titulo: ({ graduacion: 'Mi recorrido', infantil: 'El tiempo vuela', navidad: 'Texto inicial', babyshower: 'Texto inicial', revelacion: 'Texto inicial' })[tipo] || (plural ? 'Nuestra historia' : 'Mi historia'),
      ayudaSeccion: 'Apagada: en su lugar va un saludo corto de bienvenida.',
      campos: [
        // README (ronda 107): el título por defecto, uno propio o ninguno (vacío = la historia va sin título), en todos los modelos
        titulo('historia.titulo', { vacioOculta: 'historia.sinTitulo', ayuda: 'Si lo dejas vacío, la historia va sin título.' }),
        { id: 'historia.sinTitulo', tipo: 'switch', oculto: true, etiqueta: 'Sin título' },
        { id: 'historia.texto', tipo: 'area', etiqueta: 'Texto', max: 600, base: 'historia.texto' },
        // Diseños con una foto junto a la historia (la "inicial" de Armonía, Lila, Style, Oliva…)
        ...(modelo.fotoHistoria ? [conFotos('historia'),
          { id: 'fotos.historia', tipo: 'foto', etiqueta: 'Foto', proporcion: modelo.fotoHistoria, encuadre: true, zoom: true, redonda: modelo.fotoHistoria === '1:1', si: siFotos('historia') }] : []),
      ] },
    { id: 'galeria', seccion: 'galeria', titulo: 'Galería de fotos', ayudaSeccion: 'Si no quieres fotos, apagar esta sección.', campos: [
      // En los modelos con la galería dentro de la confirmación va siempre el carrusel
      ...(g.enRsvp || g.fija ? [] : [{ id: 'galeria.tipo', tipo: 'opciones', etiqueta: 'Cómo se muestran', tarjetas: 'galeria', defecto: 'carrusel', valores: TIPOS_GALERIA }]),
      // Solo en los diseños que muestran las fotos en blanco y negro (Romantic, B&N)
      ...(g.byn ? [{ id: 'galeria.color', tipo: 'switch', estilo: 'check', etiqueta: 'Mostrar las fotos en color', detalle: 'este diseño las muestra en blanco y negro' }] : []),
      { id: 'galeria.proporcion', tipo: 'opciones', etiqueta: 'Proporción de la miniatura', tarjetas: 'proporcion', defecto: 'cuadrada', rearmar: true, valores: [
        { v: 'cuadrada', etiqueta: '1:1' }, { v: 'horizontal', etiqueta: 'Horizontal' }, { v: 'vertical', etiqueta: 'Vertical' },
      ] },
      { id: 'fotos.galeria', tipo: 'fotos', etiqueta: 'Fotos', zoom: true, max: MAX_GALERIA, proporcion: PROPORCION.galeria, proporcionDe: { campo: 'galeria.proporcion', valores: PROPORCION_GALERIA },
        ayuda: 'Arrastrar cada foto para encuadrar la miniatura; al tocarla en la invitación se ve entera. Con una sola foto también queda bien.' },
    ] },
    {
      id: 'lugares', titulo: 'Lugares y fecha', obligatoria: true,
      campos: [
        ...(conCeremonia ? [
          { id: 'ceremonia.modo', tipo: 'opciones', etiqueta: misa ? '¿Hay misa?' : '¿Hay ceremonia?', defecto: tipo === 'graduacion' ? 'separada' : 'mismo-lugar', valores: [
            { v: 'mismo-lugar', etiqueta: 'Sí, en el mismo lugar de la celebración' },
            { v: 'separada', etiqueta: 'Sí, y se realiza en otro lugar' },
            { v: 'sin', etiqueta: misa ? 'No habrá misa' : 'No habrá ceremonia' },
          ] },
          // README (ronda 141): un tercer lugar libre (Deluxe), antes de la ceremonia; solo con la ceremonia en otro lugar
          ...camposPrevio({ si: hayCeremonia, etiqueta: 'Agregar un lugar/fecha adicional' }),
          { id: 'separador.ceremonia', tipo: 'nota', texto: misa ? 'Misa' : 'Ceremonia', si: hayCeremonia, estilo: 'subtitulo' },
          { id: 'ceremonia.titulo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'ceremonia.religiosa', si: hayCeremonia },
          ...lugarCampos('ceremonia', { fecha: `Fecha de la ${nCer}`, ejemplo: 'Iglesia San Pedro' }).map((c) => ({ ...c, si: hayCeremonia })),
          casillaGrupo('ceremonia', [hayCeremonia, V2]), // README (ronda 186)
          { id: 'separador.fiesta', tipo: 'nota', texto: misa ? 'Fiesta' : 'Celebración', si: hayCeremonia, estilo: 'subtitulo' },
          { id: 'celebracion.titulo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'celebracion.titulo', si: hayCeremonia },
          { id: 'celebracion.tituloUnico', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'unificado.titulo', si: unificada },
          { id: 'celebracion.tituloSolo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'celebracion.sola', si: { campo: 'ceremonia.modo', es: 'sin' } },
        ] : [
          // README (ronda 141): sin ceremonia, el lugar libre va antes de la celebración
          ...camposPrevio({ etiqueta: 'Agregar un lugar/fecha adicional' }),
          { id: 'separador.fiesta', tipo: 'nota', texto: 'Celebración', si: [{ campo: 'previo.activo', es: true }, V1], estilo: 'subtitulo' },
          { id: 'celebracion.tituloSolo', tipo: 'texto', etiqueta: 'Título', titulo: true, max: 30, base: 'celebracion.sola' },
        ]),
        ...lugarCampos('celebracion', { fecha: conCeremonia ? `Fecha de la ${misa ? 'fiesta' : 'celebración'}` : 'Fecha del evento', ejemplo: 'Estancia La Soñada' }),
        casillaGrupo('celebracion', [V2]), // README (ronda 186)
        ...camposPrevioV2({ si: conCeremonia ? hayCeremonia : null }),
        // README (ronda 136): modelos sin foto de los lugares en el diseño (Disco, Travel, Minimal…)
        ...(modelo.sinFotoLugar ? [] : [
        { id: 'separador.fotosLugar', tipo: 'nota', estilo: 'linea' },
        // README (ronda 146): las fotos de los lugares son Premium: el interruptor ya lo cobra (la vista previa muestra una foto de muestra)
        { id: 'fotosOn.lugares', tipo: 'switch', etiqueta: 'Incluir fotos', defecto: false, rearmar: true, paquete: 'premium' },
        { id: 'previo.foto', tipo: 'foto', etiqueta: 'Foto del lugar adicional', proporcion: (modelo.proporciones?.lugar || '').replace('/', ':') || PROPORCION.lugar, encuadre: true, zoom: true, paquete: 'premium', ancho: 'mitad', si: [siFotos('lugares'), ...siPrevio(conCeremonia ? hayCeremonia : null)] },
        ...(conCeremonia ? [{ id: 'ceremonia.foto', tipo: 'foto', etiqueta: misa ? 'Foto de la iglesia' : 'Foto de la ceremonia', proporcion: (modelo.proporciones?.lugar || '').replace('/', ':') || PROPORCION.lugar, encuadre: true, zoom: true, paquete: 'premium', ancho: 'mitad', si: [siFotos('lugares'), hayCeremonia] }] : []),
        { id: 'celebracion.foto', tipo: 'foto', etiqueta: 'Foto del lugar', proporcion: (modelo.proporciones?.lugar || '').replace('/', ':') || PROPORCION.lugar, encuadre: true, zoom: true, paquete: 'premium', ancho: 'mitad', si: siFotos('lugares') },
        ]),
      ],
    },
    // El interruptor no se muestra: la lista se prende eligiendo "Lista de invitados" o "Lista + PIN"
    { id: 'invitados', titulo: 'Invitados y acceso', interruptor: 'acceso.lista', sinInterruptor: true, nivelPaso: 'premium', niveles: ['basic', 'premium'],
      ayudaSeccion: 'Elegir quién puede entrar. Con una lista, cada invitado recibe su link personal (con su nombre, pases y mesa) y abajo se carga la lista.',
      campos: [
        ...CAMPOS_ACCESO,
        { id: 'separador.lista', tipo: 'nota', estilo: 'linea', si: esLista },
        { id: 'invitados', tipo: 'invitados', etiqueta: 'Invitados', sinEtiqueta: true, si: esLista },
      ] },
    {
      id: 'rsvp', seccion: 'rsvp', titulo: 'Confirmación', obligatoria: true,
      campos: [
        titulo('rsvp.titulo'),
        { id: 'rsvp.texto', tipo: 'area', etiqueta: 'Texto de la sección', max: 250, base: 'rsvp.texto' },
        // README (ronda 169): fecha límite y aforo, uno debajo del otro también en la computadora (en dos columnas quedaban desalineados)
        { id: 'rsvp.cierre', tipo: 'fecha', etiqueta: 'Recibir confirmaciones hasta el', ayuda: 'Vacío: se puede confirmar hasta el día del evento.' },
        { id: 'rsvp.aforo', tipo: 'numero', etiqueta: 'Aforo máximo', min: 1, max: 5000, placeholder: 'Sin límite', ayuda: 'Al llegar al límite se cierra (cuenta invitados, acompañantes y niños).' },
        { id: 'rsvp.acompanantes', tipo: 'contador', etiqueta: 'Cantidad de acompañantes que puede sumar cada invitado', min: 0, max: 10, defecto: 0,
          ayuda: 'Con la lista de invitados, se le puede asignar distinta cantidad de pases a cada invitado.',
          si: { campo: 'acceso.lista', no: true } },
        // Los modelos con la galería dentro de la confirmación no llevan foto aquí
        ...(g.enRsvp || modelo.sinFotoRsvp ? [] : [
          { ...conFotos('rsvp'), defecto: false, paquete: 'premium' /* README (ronda 146) */ },
          { id: 'fotos.rsvp', tipo: 'foto', etiqueta: 'Foto', sinRecorte: true, paquete: 'premium', si: { campo: 'fotosOn.rsvp' } },
        ]),
        // README (ronda 169): Formulario · Ajustes · Saludo al completar el formulario
        { id: 'subtitulo.rsvpForm', tipo: 'nota', estilo: 'subtitulo', texto: 'Formulario' },
        // README (ronda 185): con dos o más lugares (ceremonia en otro lugar o el lugar libre), preguntar si va a cada uno
        { id: 'rsvp.preguntas.momentos', tipo: 'switch', defecto: false, etiqueta: 'Preguntar a qué momentos del evento asistirá',
          ayuda: 'Una pregunta por cada lugar, con el título que tiene cada uno (por ejemplo: ¿Asistirás a la Ceremonia? ¿Y a la Celebración?). El lugar/fecha adicional solo se pregunta a quienes lo ven.',
          si: { o: [{ campo: 'ceremonia.modo', es: 'separada' }, { campo: 'previo.activo', es: true }] } },
        { id: 'rsvp.preguntas.comida', tipo: 'switch', etiqueta: 'Preguntar restricciones alimentarias', ayuda: 'Si va con acompañantes, puede aclarar si alguno tiene otra restricción.' },
        // Con «Evento solo para adultos» no se pregunta por los niños (uno u otro)
        { id: 'rsvp.preguntas.ninos', tipo: 'switch', etiqueta: 'Preguntar si va con niños y cuántos serán', desactivarSi: { campo: 'rsvp.adultos' }, motivo: 'No se pregunta: el evento es solo para adultos.' },
        // Traslado: solo con la sección «Traslado/Bus» prendida (las que ya la tenían prendida la siguen viendo para poder apagarla)
        { id: 'rsvp.preguntas.traslado', tipo: 'switch', etiqueta: 'Preguntar si necesita traslado', si: { o: [{ campo: 'secciones.bus' }, { campo: 'rsvp.preguntas.traslado' }] } },
        // «Preguntar si toma alcohol» ya no se ofrece: solo la ven (para apagarla) las que la tenían prendida
        { id: 'rsvp.preguntas.alcohol', tipo: 'switch', etiqueta: 'Preguntar si toma alcohol', si: { campo: 'rsvp.preguntas.alcohol' } },
        ...(pruebaCanciones ? [{ id: 'rsvp.preguntas.cancion', tipo: 'switch', etiqueta: 'Preguntar qué canción no puede faltar', paquete: 'premium',
          ayuda: 'Si la activas, se prende también la sección «Sugerir canciones».' }] : []),
        // Un mensaje para los anfitriones: se ve en la administración (Mensajes)
        { id: 'rsvp.preguntas.mensaje', tipo: 'switch', defecto: true, etiqueta: `Pedir un mensaje para ${({ boda: 'los novios', 15: 'la quinceañera', bautismo: 'la familia', comunion: 'la familia', cumple: 'quien cumple años', infantil: 'quien cumple años', graduacion: 'quien se gradúa', babyshower: 'la familia', revelacion: 'los papás', navidad: 'los anfitriones' })[tipo] || 'los anfitriones'}`,
          ayuda: 'Al final de la confirmación, cada invitado puede dejar un mensaje (es opcional).' },
        { id: 'rsvp.extras', tipo: 'lista', etiqueta: 'Preguntas propias', unaColumna: true, max: 5, agregar: 'Agregar pregunta', paquete: 'premium', campos: [
          { id: 'pregunta', tipo: 'texto', etiqueta: 'Pregunta', max: 80, placeholder: '¿Cuál es tu trago favorito?' },
          { id: 'opciones', tipo: 'texto', etiqueta: 'Opciones (separadas con coma)', max: 160, placeholder: 'Vacío = respuesta libre · Ej.: Fernet, Gin tonic' },
        ] },
        { id: 'subtitulo.rsvpAjustes', tipo: 'nota', estilo: 'subtitulo', texto: 'Ajustes' },
        { id: 'rsvp.adultos', tipo: 'switch', etiqueta: 'Evento solo para adultos', ayuda: 'Se le avisa al invitado que no debe ir con niños.', rearmar: true },
        { id: 'rsvp.adultosTexto', tipo: 'area', etiqueta: 'Aviso para el invitado', max: 180, base: 'rsvp.adultosTexto', si: { campo: 'rsvp.adultos' } },
        { id: 'rsvp.entrada', tipo: 'switch', etiqueta: 'El invitado debe pagar entrada a la celebración', paquete: 'premium', rearmar: true },
        { id: 'nota.rsvpEntrada', tipo: 'nota', estilo: 'ayuda', texto: 'Si tu evento requiere que los invitados paguen la tarjeta para la entrada a la fiesta, puedes ajustarlo aquí.', si: { campo: 'rsvp.entrada' } },
        { id: 'rsvp.entradaTitulo', tipo: 'texto', etiqueta: 'Texto del título', max: 40, base: 'rsvp.entradaTitulo', si: { campo: 'rsvp.entrada' } },
        { id: 'rsvp.entradaValor', tipo: 'texto', etiqueta: 'Valor por persona', max: 30, placeholder: '$ 25.000', requerido: true, etiquetaFalta: 'Confirmación: valor de la entrada', si: { campo: 'rsvp.entrada' } },
        { id: 'rsvp.entradaTexto', tipo: 'area', etiqueta: 'Detalle', max: 220, base: 'rsvp.entradaTexto', si: { campo: 'rsvp.entrada' } },
        { id: 'rsvp.entradaCuentas', tipo: 'lista', etiqueta: 'Datos bancarios', max: 6, agregar: 'Agregar dato bancario', inicial: 1, requerido: true, etiquetaFalta: 'Confirmación: datos bancarios de la entrada',
          si: { campo: 'rsvp.entrada' }, campos: [
            { id: 'etiqueta', tipo: 'texto', etiqueta: 'Dato', max: 30, placeholder: 'Cuenta bancaria' },
            { id: 'dato', tipo: 'texto', etiqueta: 'Valor', max: 60 },
          ] },
        { id: 'subtitulo.rsvpSaludo', tipo: 'nota', estilo: 'subtitulo', texto: 'Saludo al completar el formulario' },
        { id: 'rsvp.msgSi', tipo: 'area', etiqueta: 'Mensaje si asiste', max: 160, base: 'rsvp.form.msgOk' },
        { id: 'rsvp.msgNo', tipo: 'area', etiqueta: 'Mensaje si no puede asistir', max: 160, base: 'rsvp.form.msgNoAsiste' },
      ],
    },
    { id: 'dresscode', seccion: 'dresscode', titulo: 'Dress code', campos: [
      titulo('dress.titulo'),
      { id: 'dresscode.texto', tipo: 'area', etiqueta: 'Texto', max: 200, base: 'dresscode.texto' },
    ] },
    { id: 'estilos', seccion: 'estilos', titulo: 'Referencias de estilos', campos: [
      { id: 'dresscode.evitar', tipo: 'colores', etiqueta: 'Colores a evitar (opcional)', max: 4 },
      { id: 'dresscode.fotos', tipo: 'fotos', etiqueta: 'Fotos de sugerencias de estilo', zoom: true, max: 6, paquete: 'deluxe', proporcion: PROPORCION.dress, porFila: 3 },
    ] },
    // Hospedaje y traslado: la ventana (modal) lleva el mismo título que la sección, salvo que se cambie.
    // "Agregar indicaciones": texto libre que va en la ventana antes de la lista de hoteles / del recorrido.
    { id: 'hospedaje', seccion: 'hospedaje', titulo: 'Hospedaje', campos: [
      titulo('hospedaje.titulo'),
      { id: 'textos.hospedaje.texto', tipo: 'area', etiqueta: 'Texto', max: 200, base: 'hospedaje.texto' },
      { id: 'textos.hospedaje.modal', tipo: 'texto', etiqueta: 'Título de la ventana de referencias', max: 40, traducible: true, placeholder: 'Vacío: el mismo título de la sección',
        si: { o: [{ campo: 'hospedaje.items' }, { campo: 'hospedaje.conIndicaciones' }, { campo: 'hospedaje.texto' }] } },
      { id: 'hospedaje.texto', tipo: 'area', etiqueta: 'Indicaciones', max: 500, traducible: true, placeholder: 'Por ejemplo: hay tarifa especial mencionando la boda; reservar antes del 30 de julio.',
        si: { o: [{ campo: 'hospedaje.conIndicaciones' }, { campo: 'hospedaje.texto' }] } },
      { id: 'hospedaje.conIndicaciones', tipo: 'revelar', etiqueta: 'Agregar indicaciones', texto: 'hospedaje.texto' },
      { id: 'hospedaje.items', tipo: 'lista', etiqueta: 'Hoteles', max: 6, agregar: 'Agregar hotel', campos: [
        { id: 'nombre', tipo: 'texto', etiqueta: 'Hotel', max: 60 }, { id: 'direccion', tipo: 'texto', etiqueta: 'Dirección', max: 100 }, { id: 'link', tipo: 'url', etiqueta: 'Link de reservas' },
      ] },
    ] },
    { id: 'bus', seccion: 'bus', titulo: 'Traslado/Bus', campos: [
      titulo('bus.titulo'),
      { id: 'textos.bus.texto', tipo: 'area', etiqueta: 'Texto', max: 200, base: 'bus.texto' },
      { id: 'textos.bus.modal', tipo: 'texto', etiqueta: 'Título de la ventana del recorrido', max: 40, traducible: true, placeholder: 'Vacío: el mismo título de la sección',
        si: { o: [{ campo: 'bus.paradas' }, { campo: 'bus.conIndicaciones' }, { campo: 'bus.texto' }] } },
      { id: 'bus.texto', tipo: 'area', etiqueta: 'Indicaciones', max: 500, traducible: true, placeholder: 'Por ejemplo: el bus sale puntual; llegar 15 minutos antes.',
        si: { o: [{ campo: 'bus.conIndicaciones' }, { campo: 'bus.texto' }] } },
      { id: 'bus.conIndicaciones', tipo: 'revelar', etiqueta: 'Agregar indicaciones', texto: 'bus.texto' },
      { id: 'bus.paradas', tipo: 'lista', etiqueta: 'Recorrido', max: 5, agregarPrimero: 'Agregar recorrido', agregar: 'Agregar parada', campos: [
        { id: 'etiqueta', tipo: 'texto', etiqueta: 'Parada (vacío: "Partida", "Destino"…)', max: 30 }, { id: 'detalle', tipo: 'texto', etiqueta: 'Lugar y hora', max: 100 },
      ] },
    ] },
    { id: 'itinerario', seccion: 'itinerario', titulo: 'Itinerario', campos: [
      titulo('itinerario.titulo'),
      { id: 'itinerario', tipo: 'lista', etiqueta: 'Momentos', max: 12, agregar: 'Agregar momento', campos: [
        { id: 'hora', tipo: 'texto', etiqueta: 'Hora', max: 10, placeholder: '21:00' },
        { id: 'texto', tipo: 'texto', etiqueta: 'Qué pasa', max: 30 },
        { id: 'icono', tipo: 'opciones', etiqueta: 'Ícono', iconos: `/modelos/${modelo.id}/img/timeline-icon-{v}.png`, ayuda: 'Sin ícono elegido, se usa el que corresponde al texto (o uno de fiesta).',
          valores: [...(modelo.iconosItinerario || []).map((v) => ({ v, etiqueta: nombreIcono(v) })),
            ...iconosComunesDe(tipo).filter((v) => !(modelo.iconosItinerario || []).includes(v)).map((v) => ({ v, etiqueta: nombreIcono(v), src: `/comun/img/itinerario/timeline-icon-${v}.png` }))] },
      ] },
    ] },
    // Testigos (boda) o padrinos (15, bautismo, comunión); cumpleaños, infantiles y egresos no tienen
    ...(!CON_PADRINOS.has(tipo) ? [] : [{ id: 'testigos', seccion: 'testigos', titulo: tituloPadrinos, campos: [
      titulo('testigos.titulo'),
      conFotos('testigos', 'Incluir fotos'),
      { id: 'testigos', tipo: 'lista', etiqueta: padrinos, max: 8, agregar: 'Agregar', campos: [
        { id: 'nombre', tipo: 'texto', etiqueta: 'Nombre', max: 40 }, { id: 'rol', tipo: 'texto', etiqueta: 'Quién es (opcional)', max: 40, placeholder: EJEMPLO_ROL[tipo] || 'Padrino' }, // README (ronda 138): ejemplo según el evento
        { id: 'foto', tipo: 'foto', etiqueta: 'Foto', proporcion: PROPORCION.testigo, encuadre: true, redonda: true, zoom: true, si: siFotos('testigos') },
      ] },
    ] }]),
    // Instagram Wall (hashtag) y álbum compartido: uno u otro
    { id: 'instagram', seccion: 'instagram', titulo: 'Instagram Wall', excluye: 'album', campos: [
      titulo('hashtag.titulo'),
      { id: 'album.hashtag', tipo: 'texto', etiqueta: 'Hashtag de Instagram', max: 40, placeholder: plural ? 'LauyPablo2027' : 'Sofi2027', // README (ronda 87): un solo nombre si el evento es de una persona
        ayuda: 'Si no lo completas, se crea solo con los nombres y el año. Los invitados etiquetan sus fotos y el botón "Ver fotos" las muestra.' },
      { id: 'textos.hashtag.texto', tipo: 'area', etiqueta: 'Texto', max: 300, base: 'hashtag.texto' },
      conFotos('instagram'),
      { id: 'fotos.instagram', tipo: 'foto', etiqueta: 'Foto de la sección', sinRecorte: true, si: siFotos('instagram') },
    ] },
    { id: 'album', seccion: 'album', titulo: 'Álbum de fotos QR', excluye: 'instagram', campos: [
      titulo('album.titulo'),
      { id: 'textos.album.texto', tipo: 'area', etiqueta: 'Texto', max: 300, base: 'album.texto' },
      // README (ronda 108): sin elegir entre Albunear y un link propio: el álbum QR es siempre el de Albunear, que se crea solo
      // al pagar Deluxe y se maneja desde Administración → Álbum QR. Solo el álbum regalado desde la consola (sin Deluxe, no
      // vinculado) y los eventos de profesionales (paraEmpresa) pegan el link a mano.
      { id: 'nota.albumAlbunear', tipo: 'nota', estilo: 'ayuda', texto: 'Luego podrás configurar el álbum en la pestaña Administración.', si: { campo: 'album.regalo', no: true } },
      // README (ronda 78): Deluxe pagada y sin álbum creado: botón llamativo que lleva a Administración → Álbum
      { id: 'nota.albumActivar', tipo: 'nota', estilo: 'albunear', texto: 'Activar álbum QR gratis', si: { campo: 'album.regalo', no: true } },
      { id: 'album.url', tipo: 'url', etiqueta: 'Link del álbum', placeholder: 'https://albunear.com/a/…', ayuda: 'Pega el link de tu álbum de Albunear.', si: { campo: 'album.regalo', es: true } },
      conFotos('album'),
      // La misma foto que Instagram Wall (van una u otra): si ya la cargó allá, aquí aparece cargada
      { id: 'fotos.instagram', tipo: 'foto', etiqueta: 'Foto de la sección', sinRecorte: true, si: siFotos('album') }, // README (ronda 129): sin «Es la misma foto de Instagram Wall.»
    ] },
    { id: 'canciones', seccion: 'canciones', titulo: 'Sugerir canciones', campos: [
      { id: 'nota.canciones', tipo: 'nota', texto: pruebaCanciones ? 'Los invitados buscan la canción, la eligen y la envían. Las sugerencias se ven en la administración de la invitación, ordenadas por votos.' : 'Un formulario para que los invitados sugieran canciones. Las sugerencias se ven en la administración de la invitación.' },
      titulo('canciones.titulo'),
      { id: 'textos.canciones.texto', tipo: 'area', etiqueta: 'Texto', max: 200, base: 'canciones.texto' },
      // README (ronda 169): buscador de canciones, «Las más pedidas» con votos y hasta cuándo se reciben (en prueba)
      ...(pruebaCanciones ? [
        { id: 'canciones.mostrar', tipo: 'switch', etiqueta: 'Mostrar las más pedidas', defecto: true, rearmar: true, ayuda: 'Activado, se ven las canciones pedidas por todos.' },
        { id: 'canciones.votos', tipo: 'switch', etiqueta: 'Votos', defecto: true, ayuda: 'Un corazón en cada canción para dar «me gusta».', si: { campo: 'canciones.mostrar', no: false } },
        { id: 'canciones.hasta', tipo: 'opciones', etiqueta: 'Hasta cuándo se reciben canciones', defecto: 'evento', desplegable: true, valores: [
          { v: 'evento', etiqueta: 'Hasta el día del evento' }, { v: '1', etiqueta: 'Hasta 1 día antes' }, { v: '3', etiqueta: 'Hasta 3 días antes' }, { v: '7', etiqueta: 'Hasta 1 semana antes' },
        ] },
      ] : []),
    ] },
    { id: 'playlist', seccion: 'playlist', titulo: 'Playlist Spotify', campos: [
      titulo('playlist.titulo'),
      { id: 'textos.playlist.texto', tipo: 'texto', etiqueta: 'Texto del párrafo', max: 80, base: 'playlist.texto' },
      { id: 'playlist.link', tipo: 'url', etiqueta: 'Link de la playlist de Spotify', placeholder: 'https://open.spotify.com/playlist/…',
        ayuda: 'En Spotify: abrir la playlist, tocar "…" → "Compartir" → "Copiar enlace". Se ve en la invitación con un disco que gira al reproducirla.' },
    ] },
    // README (ronda 166): Regalos rearmado. 1) «Botón datos bancarios» (independiente): datos para copiar y billeteras
    // digitales (nombre + link: «Enviar dinero»). 2) «Lista de regalos» (Deluxe en las activaciones nuevas): una de dos,
    // simbólica (regalos con foto, nombre y precio + datos para la transferencia) o la de una tienda. El contenido de cada
    // una aparece recién al elegirla, con su primera fila lista para completar (y obligatoria).
    { id: 'regalos', seccion: 'regalos', titulo: 'Regalos', campos: [
      titulo('regalos.titulo'),
      { id: 'regalos.texto', tipo: 'area', etiqueta: 'Texto', max: 250, base: 'regalos.texto' },
      { id: 'separador.cuentas', tipo: 'nota', estilo: 'linea' },
      { id: 'regalos.cuentasOn', tipo: 'switch', etiqueta: 'Botón datos bancarios', rearmar: true,
        ayuda: 'El botón «Ver datos» de la invitación, con los datos para copiar y las billeteras digitales.' }, // README (ronda 172): antes «Cuenta bancaria»
      { ...CAMPO_CUENTAS, si: SI_CUENTAS },
      { ...CAMPO_BILLETERAS, si: SI_CUENTAS },
      { id: 'separador.listas', tipo: 'nota', estilo: 'linea' },
      { id: 'regalos.listaOn', tipo: 'switch', etiqueta: 'Lista de regalos', rearmar: true },
      { id: 'regalos.listaTipo', tipo: 'opciones', casillas: true, rearmar: true, si: { campo: 'regalos.listaOn', es: true }, sinEtiqueta: true, etiqueta: 'Tipo de lista', valores: [
        { v: 'simbolica', etiqueta: 'Lista de regalos simbólica', ayuda: 'Regalos con foto, nombre y precio. El invitado ve el valor y los datos bancarios.' },
        { v: 'tienda', etiqueta: 'Lista de regalos de una tienda', ayuda: 'Incluye el link y los datos de la tienda de regalos.' },
      ] },
      // Simbólica
      { id: 'regalos.simbolicaTexto', tipo: 'area', etiqueta: 'Texto de la lista (opcional)', max: 200, base: 'regalos.simbolicaTexto', si: SI_SIMBOLICA },
      { id: 'regalos.productos', tipo: 'lista', etiqueta: 'Regalos', max: 40, agregar: 'Agregar regalo', inicial: 1, requerido: true, etiquetaFalta: 'Lista de regalos: al menos un regalo', si: SI_SIMBOLICA, campos: [
        { id: 'foto', tipo: 'foto', etiqueta: 'Foto', proporcion: '1:1', circulo: true, lado: 640 },
        { id: 'nombre', tipo: 'texto', etiqueta: 'Regalo', max: 50, placeholder: 'Fin de semana de spa' },
        { id: 'precio', tipo: 'texto', etiqueta: 'Precio (con la moneda)', max: 20, placeholder: '$300 · 50 € · US$ 80' },
        { id: 'id', tipo: 'texto', oculto: true, max: 20 }, // README (ronda 166): id fijo del regalo
      ] },
      // Sin el botón de datos bancarios, la lista simbólica igual los necesita (se muestran al tocar «Regalar»)
      { ...CAMPO_CUENTAS, etiqueta: 'Datos para la transferencia', etiquetaFalta: 'Lista de regalos: al menos un dato bancario o una billetera digital', ayuda: 'Se muestran al tocar «Regalar». Son los mismos del botón «Ver datos».', si: [...SI_SIMBOLICA, { campo: 'regalos.cuentasOn', no: true }] },
      { ...CAMPO_BILLETERAS, si: [...SI_SIMBOLICA, { campo: 'regalos.cuentasOn', no: true }] },
      { id: 'regalos.uso', tipo: 'opciones', etiqueta: '¿Cuántas veces se puede regalar cada uno?', defecto: 'multiple', si: SI_SIMBOLICA, valores: [
        { v: 'multiple', etiqueta: 'Varias veces' }, { v: 'unico', etiqueta: 'Una sola vez (después dice «Regalado»)' },
      ] },
      { id: 'regalos.conteo', tipo: 'switch', etiqueta: 'Mostrar cuántas veces se regaló cada uno', si: [...SI_SIMBOLICA, { campo: 'regalos.uso', no: 'unico' }] },
      { id: 'regalos.aporteLibre', tipo: 'switch', etiqueta: 'Aporte libre', defecto: true, si: SI_SIMBOLICA, ayuda: 'Una tarjeta más, sin precio, para regalar el monto que quieran.' },
      // De una tienda
      { id: 'regalos.listas', tipo: 'lista', etiqueta: 'Tiendas', max: 4, agregar: 'Agregar tienda', inicial: 1, requerido: true, etiquetaFalta: 'Lista de regalos: al menos una tienda', si: SI_TIENDA, campos: [
        { id: 'etiqueta', tipo: 'texto', etiqueta: 'Tienda', max: 40, placeholder: 'Falabella, Amazon…' },
        { id: 'dato', tipo: 'texto', etiqueta: 'Número o código (opcional)', max: 40 },
        { id: 'link', tipo: 'url', etiqueta: 'Link de la lista (opcional)' },
      ] },
    ] },
    { id: 'redes', seccion: 'redes', titulo: 'Redes del evento', campos: [
      titulo('redes.titulo', { max: 40 }),
      // Cada red se activa por separado (así la sección no se alarga)
      ...REDES.flatMap(([id, nombre]) => [
        { id: `redesOn.${id}`, tipo: 'switch', etiqueta: nombre },
        { id: `redes.${id}`, tipo: 'url', etiqueta: `Link de ${nombre}`, sinEtiqueta: true, placeholder: `https://www.${id}.com/…`, si: { campo: `redesOn.${id}` } },
      ]),
    ] },
    { id: 'pie', titulo: 'Cierre', obligatoria: true, campos: [
      { id: 'pie.mostrarTexto', tipo: 'switch', etiqueta: 'Mostrar el texto final', defecto: true, rearmar: true },
      { id: 'pie.texto', tipo: 'area', etiqueta: 'Texto final', max: 400, base: 'pie.texto', si: { campo: 'pie.mostrarTexto', no: false } },
    ] },
  ];
}

// ── Complemento: colores y tipografía (los cambios los hace el equipo) ──
const PALETA_DEFECTO = ['#a78977', '#86a388', '#9ab09c', '#ffffff'];
const pasoDiseno = (modelo) => ({
  id: 'diseno', seccion: 'diseno', complemento: true, titulo: 'Cambios de diseño',
  campos: [
    { id: 'nota.diseno', tipo: 'nota', texto: 'Los cambios los hace el equipo de diseño: el pedido se envía al publicar y desde ese momento ya no se puede modificar.' },
    { id: 'diseno.paleta.modo', tipo: 'opciones', etiqueta: 'Colores', defecto: 'original', valores: [
      { v: 'original', etiqueta: 'Los colores originales del diseño' }, { v: 'cambiar', etiqueta: 'Quiero otros colores' },
    ] },
    { id: 'diseno.paleta.colores', tipo: 'paleta', etiqueta: 'Modificar colores', original: modelo?.paleta || PALETA_DEFECTO, si: { campo: 'diseno.paleta.modo', es: 'cambiar' } },
    { id: 'diseno.paleta.notas', tipo: 'area', etiqueta: 'Algún detalle más (opcional)', max: 400, si: { campo: 'diseno.paleta.modo', es: 'cambiar' }, placeholder: 'Verde oliva más oscuro y detalles en dorado…' },
    { id: 'separador.tipografia', tipo: 'nota', estilo: 'linea' },
    { id: 'diseno.tipografia.modo', tipo: 'opciones', etiqueta: 'Tipografía', defecto: 'original', valores: [
      { v: 'original', etiqueta: 'La tipografía original del diseño' }, { v: 'cambiar', etiqueta: 'Quiero otra tipografía' },
    ] },
    { id: 'diseno.tipografia.nombre', tipo: 'fuente', etiqueta: 'Elegir la tipografía', valores: FUENTES, si: { campo: 'diseno.tipografia.modo', es: 'cambiar' } },
    { id: 'diseno.tipografia.otra', tipo: 'texto', etiqueta: '¿Otra fuente? Escribir el nombre', max: 80, si: { campo: 'diseno.tipografia.modo', es: 'cambiar' }, placeholder: 'Por ejemplo: Parisienne' },
  ],
});

// ── Complementos: tarjetas Save The Date y de agradecimiento ──────────
// La tarjeta es la del modelo (mismo estilo que la invitación). Se edita directo sobre la
// tarjeta (textos, tamaños y posición) y al generarla queda fija: se descarga o se comparte.
export const DISENOS_FOTO = [
  { v: 'f1', etiqueta: 'Corazón geométrico' }, { v: 'f2', etiqueta: 'Pinceladas' }, { v: 'f3', etiqueta: 'Ramitas' },
  { v: 'f4', etiqueta: 'Editorial' }, { v: 'f5', etiqueta: 'Minimal' }, { v: 'f6', etiqueta: 'Encaje' },
  { v: 'f7', etiqueta: 'Blanco y negro' }, { v: 'f8', etiqueta: 'Agenda la fecha' },
];
// README (ronda 22/25): Save The Date con el diseño del modelo en boda, 15, cumpleaños, comunión, bautismo, infantiles,
// baby shower y revelación (incluida en Premium y Deluxe); la tarjeta con foto y la de agradecimiento, solo en boda y 15.
// Graduación y Navidad no tienen tarjetas.
const STD_EVENTOS = new Set(['boda', '15', 'cumple', 'bautismo', 'comunion', 'infantil', 'babyshower', 'revelacion']);
const CON_FOTO = new Set(['boda', '15']);
// README (ronda 40): la Save The Date con foto también en bautismo, comunión y cumpleaños (la web y el agradecimiento, solo boda y 15)
const CON_FOTO_STD = new Set(['boda', '15', 'bautismo', 'comunion', 'cumple']);
export function tarjetasDe(clase, modelo, tipo) {
  if (clase === 'agradecimiento') return CON_FOTO.has(tipo);
  if (!STD_EVENTOS.has(tipo)) return false;
  return CON_FOTO_STD.has(tipo) || !!modelo?.tarjetas?.std;
}
// README (ronda 28/29): Save The Date con diseño a medida (tarjeta o web), en todos los modelos y en el diseño a medida.
// En la invitación no va en la lista de opciones: la tarjeta lo ofrece debajo del botón para generarla, y la foto y la
// web como un diseño más ("Diseño a medida", con su precio). Al elegirlo, el paso pasa al brief y al envío al equipo.
const OPCIONES_STD_MEDIDA = [
  { v: 'tarjeta-medida', etiqueta: 'Tarjeta · Diseño a medida', ayuda: 'La diseñamos para ti (incluye la versión con foto).', extra: 'std-tarjeta-medida' },
  { v: 'web-medida', etiqueta: 'Web · Diseño a medida', ayuda: 'Una Save The Date interactiva con su link, diseñada para ti.', extra: 'std-web-medida' },
];
// README (ronda 175): la Save The Date con varias opciones activas a la vez (cada una en su «oblea» desplegable): la tarjeta
// del diseño (incluida en Premium y Deluxe), con foto, web y a medida. std.activas = { tarjeta, foto, web, medida }; la web a
// medida es la web con std.webMedida. La tarjeta con foto se guarda aparte (stdFoto: diseno, disenoOk, tarjeta), así no pisa la
// del diseño. Las invitaciones de antes tenían una sola (std.tipo): stdActivas() la lee igual y normalizarStd() la pasa.
export function stdActivas(datos, defecto = '') {
  const s = datos?.std || {};
  if (s.activas && typeof s.activas === 'object') return { tarjeta: !!s.activas.tarjeta, foto: !!s.activas.foto, web: !!s.activas.web, medida: !!s.activas.medida };
  const t = s.tipo || defecto;
  return { tarjeta: t === 'tarjeta', foto: t === 'foto', web: t === 'web' || t === 'web-medida', medida: t === 'tarjeta-medida' };
}
// La Save The Date a medida que se pidió (para el equipo de diseño): la web a medida o la tarjeta a medida
export const tipoMedidaStd = (datos) => (datos?.std?.activas ? (stdWebMedida(datos) ? 'web-medida' : stdActivas(datos).medida ? 'tarjeta-medida' : '') : datos?.std?.tipo || '');
export const stdWebMedida = (datos) => !!(datos?.std?.webMedida || (!datos?.std?.activas && datos?.std?.tipo === 'web-medida'));
// README (ronda 175): las Save The Date con su propio panel (la web —también a medida— y la tarjeta a medida) quedan vinculadas cada
// una en std.vinculos.web / std.vinculos.medida (antes había un solo std.vinculado): así conviven con las demás opciones
export const tipoVinculo = (producto) => (producto === 'std-tarjeta-medida' ? 'medida' : 'web');
export function stdVinculo(datos, tipo) {
  const s = datos?.std || {};
  if (s.vinculos?.[tipo]?.id) return s.vinculos[tipo];
  return s.vinculado?.id && tipoVinculo(s.vinculado.producto) === tipo ? s.vinculado : null;
}
// Pasa una invitación de antes (una sola opción en std.tipo) a std.activas. conTarjeta: el modelo tiene tarjeta propia.
// Devuelve true si cambió algo (para guardarla)
export function normalizarStd(d, { conTarjeta = true } = {}) {
  if (!d || typeof d !== 'object') return false;
  const s = d.std || (d.std = {});
  let cambio = false;
  // El vínculo de antes (uno solo) pasa a su lugar y deja prendida su opción
  if (s.vinculado?.id) {
    const t = tipoVinculo(s.vinculado.producto);
    s.vinculos = { ...(s.vinculos || {}), [t]: s.vinculado };
    if (s.activas) { s.activas[t] = true; if (s.vinculado.producto === 'std-web-medida') s.webMedida = true; }
    delete s.vinculado; cambio = true;
  }
  if (s.activas && typeof s.activas === 'object') return cambio;
  const t = s.tipo || (conTarjeta ? 'tarjeta' : 'foto');
  s.activas = { tarjeta: t === 'tarjeta', foto: t === 'foto', web: t === 'web' || t === 'web-medida', medida: t === 'tarjeta-medida' };
  if (t === 'web-medida') s.webMedida = true;
  // La tarjeta con foto estaba en std.tarjeta (y su diseño en std.diseno): pasa a stdFoto
  if (t === 'foto' && !d.stdFoto) {
    d.stdFoto = { ...(s.diseno ? { diseno: s.diseno } : {}), ...(s.disenoOk ? { disenoOk: s.disenoOk } : {}), ...(s.tarjeta ? { tarjeta: s.tarjeta } : {}) };
    delete s.tarjeta; delete s.diseno; delete s.disenoOk;
  }
  return true;
}
const siMedida = { o: [{ campo: 'std.activas.medida', es: true }, [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', es: true }]] };
const camposStdMedida = (si) => [
  { id: 'std.medidaAviso', tipo: 'medidaStd', etiqueta: 'Save The Date a medida', sinEtiqueta: true, si },
  ...camposBrief({ clase: 'std', pre: 'std.medida', si }),
];
// En la invitación (opciones activas a la vez) y en el paso «Save The Date a medida» (una sola, con std.tipo)
const CAMPOS_STD_MEDIDA = camposStdMedida(siMedida);
const CAMPOS_STD_MEDIDA_TIPO = camposStdMedida({ o: [{ campo: 'std.tipo', es: 'tarjeta-medida' }, { campo: 'std.tipo', es: 'web-medida' }] });
// En el diseño a medida, la Save The Date solo a medida
// README (ronda 30): la web a medida no va como complemento en cumpleaños, bautismo, comunión y baby shower
const SIN_WEB_MEDIDA = new Set(['cumple', 'infantil', 'bautismo', 'comunion', 'babyshower', 'revelacion']);
// README (ronda 92): con el aviso (enviar al equipo, aprobar, entregar) también en el diseño a medida y el corporativo
// README (ronda 144): la Save The Date web y las a medida se crean aparte (su propio panel, en Mis invitaciones): en la
// invitación solo se elige y se aprieta «Crear Save The Date»; creada, queda el botón para ir a su panel. Las de antes (ya
// pagadas o enviadas al equipo desde la invitación) siguen como estaban (aparte = false)
const CAMPO_STD_VINCULADA = { id: 'std.vinculado', tipo: 'stdVinculado', etiqueta: 'Save The Date', sinEtiqueta: true };
const pasoTarjetaMedida = (tipo, { aparte = false, vinculada = false } = {}) => ({
  id: 'std', seccion: 'std', complemento: true, titulo: 'Save The Date a medida', stdAparte: aparte,
  campos: vinculada ? [CAMPO_STD_VINCULADA] : [
    { id: 'nota.std', tipo: 'nota', estilo: 'ayuda', texto: 'Una Save The Date con el mismo estilo que tu invitación, diseñada por el equipo.' },
    { id: 'std.tipo', tipo: 'opciones', etiqueta: 'Tipo de Save The Date', defecto: 'tarjeta-medida', rearmar: true,
      valores: OPCIONES_STD_MEDIDA.filter((o) => o.v !== 'web-medida' || !SIN_WEB_MEDIDA.has(tipo)) },
    ...(aparte ? [{ id: 'std.crearMedida', tipo: 'crearStd', etiqueta: 'Crear Save The Date', sinEtiqueta: true, medida: true, sinVolver: true }] : CAMPOS_STD_MEDIDA_TIPO),
  ],
});
const pasoTarjeta = (clase, modelo, tipo, { aparte = false, vinculos = {}, tarjetaFija = false } = {}) => (clase === 'std' ? {
  id: 'std', seccion: 'std', complemento: true, titulo: 'Tarjeta Save The Date', stdAparte: aparte,
  // README (ronda 175): en Premium y Deluxe la tarjeta del diseño va de regalo: la sección y su oblea quedan siempre activas (fijo);
  // el cliente decide si la genera
  ...(tarjetaFija && modelo?.tarjetas?.std ? { fijo: true } : {}),
  // Con tarjeta propia del diseño: viene incluida en Premium y Deluxe (se prende sola con la primera sección de esos planes)
  incluidaPremium: !!modelo?.tarjetas?.std,
  campos: [
    { id: 'nota.std', tipo: 'nota', estilo: 'ayuda', texto: modelo?.tarjetas?.std
      ? 'Una tarjeta para mandar antes de la invitación. La del mismo diseño viene incluida en Premium y Deluxe. Puedes activar más de una opción.'
      : 'Una tarjeta para mandar antes de la invitación, con una foto y el diseño que se elija. Se suma en cualquier plan. Puedes activar más de una opción.' },
    // README (ronda 175): cada opción es una «oblea» con su interruptor: activada, se despliega su contenido debajo (grupo)
    ...(modelo?.tarjetas?.std ? [
      { id: 'std.activas.tarjeta', tipo: 'stdOpcion', etiqueta: 'Tarjeta', ayuda: tarjetaFija ? 'Con el mismo diseño que la invitación. Viene de regalo con tu plan: genérala cuando quieras.' : 'Con el mismo diseño que la invitación.', extra: 'std-tarjeta', grupo: 'tarjeta', ...(tarjetaFija ? { fijo: true } : {}) },
      { id: 'std.tarjeta', tipo: 'tarjeta', clase: 'std', etiqueta: 'Tarjeta', sinEtiqueta: true, grupo: 'tarjeta', si: { campo: 'std.activas.tarjeta', es: true } },
    ] : []),
    ...(CON_FOTO_STD.has(tipo) ? [
      { id: 'std.activas.foto', tipo: 'stdOpcion', etiqueta: 'Foto', ayuda: 'Tu foto con el diseño que elijas.', extra: 'std-foto', grupo: 'foto' },
      // Diseños con foto: no dependen del modelo (public/comun/tarjetas/foto/catalogo.json); el último, a medida
      { id: 'stdFoto.disenoOk', tipo: 'switch', oculto: true, etiqueta: 'Diseño elegido' },
      { id: 'stdFoto.diseno', tipo: 'disenoFoto', etiqueta: 'Diseños', defecto: DISENOS_FOTO[0].v, valores: DISENOS_FOTO, rearmar: true, colapsar: 'stdFoto.disenoOk', grupo: 'foto', si: { campo: 'std.activas.foto', es: true },
        medida: { campo: 'std.activas.medida', v: true, extra: 'std-tarjeta-medida', img: '/comun/img/std-medida-tarjeta.jpg' } },
      { id: 'stdFoto.tarjeta', tipo: 'tarjeta', clase: 'stdFoto', etiqueta: 'Tarjeta', sinEtiqueta: true, grupo: 'foto', si: { campo: 'std.activas.foto', es: true } },
    ] : []),
    // README (ronda 22): la Save The Date web (Classic o Soft) solo en boda y 15, con su propio link
    ...(CON_FOTO.has(tipo) ? [
      { id: 'std.activas.web', tipo: 'stdOpcion', etiqueta: 'Web', ayuda: 'Una página con su link: foto, nombres, fecha y botón para agendar.', extra: 'std-web', grupo: 'web' },
      { id: 'std.webMedida', tipo: 'switch', oculto: true, etiqueta: 'Web a medida' },
      ...(vinculos.web ? [] : [{ id: 'std.web', tipo: 'disenoStd', etiqueta: 'Diseño de la Save The Date web', defecto: 'std-classic', valores: DISENOS_STD_WEB, rearmar: true, grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', no: true }],
        medida: { campo: 'std.webMedida', v: true, extra: 'std-web-medida', img: '/comun/img/std-medida-web.webp' } }]),
      ...(vinculos.web ? [{ id: 'std.vinculos.web', tipo: 'stdVinculado', vinculo: 'web', etiqueta: 'Save The Date web', sinEtiqueta: true, grupo: 'web', si: { campo: 'std.activas.web', es: true } }] : aparte ? [
        { id: 'std.crearWeb', tipo: 'crearStd', etiqueta: 'Crear Save The Date', sinEtiqueta: true, grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', no: true }] },
        { id: 'std.crearWebMedida', tipo: 'crearStd', etiqueta: 'Crear Save The Date', sinEtiqueta: true, medida: true, web: true, grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', es: true }] },
      ] : [
        { id: 'textos.std.titulo', tipo: 'texto', etiqueta: 'Texto de arriba', max: 20, base: 'std.titulo', grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', no: true }] },
        { id: 'textos.std.mensaje', tipo: 'area', etiqueta: 'Mensaje breve', max: 60, base: 'std.mensaje', grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', no: true }] },
        { ...CAMPO_LINK_STD, grupo: 'web', si: [{ campo: 'std.activas.web', es: true }, { campo: 'std.webMedida', no: true }] }]),
    ] : []),
    // README (ronda 108): «A medida» es una ficha más, al final
    { id: 'std.activas.medida', tipo: 'stdOpcion', etiqueta: 'A medida', ayuda: 'Actívalo para enviarnos tu idea y estilo, así diseñamos la tarjeta de tus sueños.', extra: 'std-tarjeta-medida', grupo: 'medida' },
    ...(vinculos.medida ? [{ id: 'std.vinculos.medida', tipo: 'stdVinculado', vinculo: 'medida', etiqueta: 'Save The Date a medida', sinEtiqueta: true, grupo: 'medida', si: { campo: 'std.activas.medida', es: true } }]
      : aparte ? [{ id: 'std.crearMedida', tipo: 'crearStd', etiqueta: 'Crear Save The Date', sinEtiqueta: true, medida: true, grupo: 'medida', si: { campo: 'std.activas.medida', es: true } }]
      : CAMPOS_STD_MEDIDA.map((c) => ({ ...c, grupo: c.grupo || 'medida' }))),
  ],
} : {
  id: 'agradecimiento', seccion: 'agradecimiento', complemento: true, titulo: 'Tarjeta de agradecimiento',
  campos: [
    { id: 'nota.agradecimiento', tipo: 'nota', estilo: 'ayuda', texto: 'Para agradecer a los invitados después del evento: un mensaje, los nombres y una foto.' },
    // README (ronda 24): solo las 8 tarjetas con foto (nunca con el diseño de la Save The Date ni del modelo)
    { id: 'agradecimiento.diseno', tipo: 'disenoFoto', carpeta: 'gracias', etiqueta: 'Diseño', defecto: DISENOS_GRACIAS[0].v, valores: DISENOS_GRACIAS, rearmar: true },
    { id: 'agradecimiento.tarjeta', tipo: 'tarjeta', clase: 'agradecimiento', etiqueta: 'Tarjeta', sinEtiqueta: true },
  ],
});
// Tarjetas de agradecimiento con foto (public/comun/tarjetas/gracias/catalogo.json)
export const DISENOS_GRACIAS = [
  { v: 'g1', etiqueta: 'Ramitas' }, { v: 'g2', etiqueta: 'Rosas' }, { v: 'g3', etiqueta: 'Columna' }, { v: 'g4', etiqueta: 'Corazón geométrico' },
  { v: 'g5', etiqueta: 'Pinceladas' }, { v: 'g6', etiqueta: 'Encaje' }, { v: 'g7', etiqueta: 'Marco' }, { v: 'g8', etiqueta: 'Acuarela' },
];

// ── Complemento: idiomas adicionales, con todos los textos para personalizar en cada uno ──
const NOMBRE_IDIOMA = Object.fromEntries(IDIOMAS_BASE.map((x) => [x.v, x.etiqueta]));
function pasoIdiomaAdicional(base, datos) {
  const principal = String(datos.variante || 'es') === 'pt-pt' ? 'pt-pt' : String(datos.variante || 'es').slice(0, 2); // README (ronda 180)
  // Los textos que el cliente puede personalizar en el idioma principal, para cada idioma elegido
  const traducibles = base.filter((p) => !p.complemento).flatMap((p) => p.campos
    .filter((c) => ['texto', 'area'].includes(c.tipo) && (c.base || c.titulo || c.traducible) && !c.id.startsWith('nombres.'))
    .map((c) => ({ c, seccion: p.titulo })));
  const bandera = (l, etiqueta) => ({ id: `idiomas.banderas.${l}`, tipo: 'bandera', etiqueta, valores: BANDERAS[l] || [], defecto: banderaDe(l, datos) });
  // Primero solo el selector; al elegir un idioma aparecen su bandera, "Editar textos en …" y "Agregar otro idioma"
  return {
    id: 'idiomaAdicional', seccion: 'idiomas', complemento: true, titulo: 'Idioma adicional',
    campos: [
      { id: 'nota.idiomas', tipo: 'nota', estilo: 'ayuda', texto: 'Cada idioma adicional: {precio:idioma}. Cada invitado ve la invitación en su idioma y puede cambiarlo desde el botón flotante. Los textos se traducen solos y se pueden ajustar. El precio es por cada idioma adicional que se agregue.' },
      // README (ronda 185): la bandera del idioma principal va primero (con algún idioma adicional elegido); después, cada idioma con la suya
      ...(datos.idiomas?.l2 && datos.idiomas.l2.slice(0, 2) !== principal.slice(0, 2) ? [bandera(principal, `Bandera del ${(NOMBRE_IDIOMA[principal] || principal).toLowerCase()} (idioma principal)`)] : []),
      ...[2, 3, 4].flatMap((n) => {
        const l = datos.idiomas?.[`l${n}`];
        const ok = l && l.slice(0, 2) !== principal.slice(0, 2);
        return [
          ...(n > 2 ? [{ id: `separador.idioma.${n}`, tipo: 'nota', estilo: 'linea', uiIdioma: n }] : []),
          { id: `idiomas.l${n}`, tipo: 'opciones', etiqueta: n === 2 ? 'Idioma adicional' : `Idioma adicional ${n - 1}`, valores: IDIOMAS_BASE, rearmar: true, distintoDe: 'variante', uiIdioma: n, quitable: n > 2 },
          ...(ok ? [
            bandera(l, `Bandera del ${(NOMBRE_IDIOMA[l] || l).toLowerCase()}`),
            { id: `ui.textos.${l}`, tipo: 'botonTextos', idioma: l, etiqueta: `Editar textos en ${NOMBRE_IDIOMA[l] || l}` },
            ...traducibles.map(({ c, seccion }) => ({
              id: `traducciones.${l}.${c.id}`, tipo: c.tipo, etiqueta: `${seccion} · ${c.titulo ? 'Título' : c.etiqueta}`, max: c.max, traduccion: { idioma: l, de: c.id, base: c.base }, si: c.si, uiTextos: l,
            })),
          ] : []),
        ];
      }),
      { id: 'ui.agregarIdioma', tipo: 'agregarIdioma', etiqueta: 'Agregar otro idioma' },
    ],
  };
}

// ── Idioma principal (obligatorio) ────────────────────────────────────
// La seguridad ("Quién puede ver la invitación") vive al principio de Lista de invitados
const pasoIdioma = {
  id: 'idioma', titulo: 'Idioma', obligatoria: true,
  campos: [
    { id: 'variante', tipo: 'idioma', etiqueta: 'Idioma principal de la invitación', idiomas: IDIOMAS_BASE, variantes: VARIANTES_ES, defecto: 'es', rearmar: true },
    { id: 'nota.idiomaAdicional', tipo: 'nota', estilo: 'boton', texto: '¿Invitados que hablan otro idioma? Con un idioma adicional, cada uno ve la invitación en el suyo.', boton: 'Sumar un idioma adicional →', irA: 'idiomaAdicional' },
  ],
};

const pasoPublicar = (tipo) => ({
  id: 'publicar', titulo: 'Link y miniatura', obligatoria: true,
  campos: [
    { id: 'slug', tipo: 'slug', etiqueta: 'Link de la invitación', prefijo: `amoinvitar.com/${tipo}/`, requerido: true, max: 40 },
    // La foto para compartir se sube y se encuadra directo en la vista previa (como se ve en WhatsApp o Facebook)
    { id: 'miniatura.foto', tipo: 'fotoCompartir', etiqueta: 'Foto al compartir el link (opcional)', proporcion: PROPORCION.miniatura, encuadre: true, ayuda: 'Sin foto se usa la de portada; sin fotos, una imagen del diseño con los nombres.' },
    { id: 'miniatura.conTexto', tipo: 'switch', etiqueta: 'Poner los nombres sobre la foto', opciones: ['Imagen sola', 'Imagen y nombres'] },
    // README (ronda 150): los nombres de la miniatura, ya escritos con los de la invitación y editables (vacío = los de la invitación)
    // Solo cuando los nombres van en la imagen: con «Imagen y nombres» o sin ninguna foto (la misma cuenta que arma la miniatura)
    { id: 'miniatura.nombres', tipo: 'texto', etiqueta: PLURAL.has(tipo) ? 'Nombres' : 'Nombre', max: 40, nombresInvitacion: true,
      si: { o: [{ campo: 'miniatura.conTexto', es: true }, [{ campo: 'miniatura.foto', vacio: true }, { o: [{ campo: 'fotosOn.portada', es: false }, { campo: 'fotos.portada', vacio: true }] },
        { campo: 'fotos.rsvp', vacio: true }, { campo: 'fotos.galeria', vacio: true }]] },
      ayuda: PLURAL.has(tipo) ? 'Los nombres que se ven en la imagen al compartir el link.' : 'El nombre que se ve en la imagen al compartir el link.' },
    // README (ronda 151): la fecha que va sobreimpresa en la miniatura, ya escrita con la del evento y editable (vacío = la del
    // evento; un guion «-» = sin fecha). Se ve en las mismas condiciones que los nombres (ahí va la fecha)
    { id: 'miniatura.fecha', tipo: 'texto', etiqueta: 'Fecha en la imagen', max: 30, fechaMiniatura: true,
      si: { o: [{ campo: 'miniatura.conTexto', es: true }, [{ campo: 'miniatura.foto', vacio: true }, { o: [{ campo: 'fotosOn.portada', es: false }, { campo: 'fotos.portada', vacio: true }] },
        { campo: 'fotos.rsvp', vacio: true }, { campo: 'fotos.galeria', vacio: true }]] },
      ayuda: 'La fecha que se ve en la imagen al compartir el link. Si la borras, solo se muestran los nombres.' },
    { id: 'meta.descripcion', tipo: 'texto', etiqueta: 'Frase para acompañar el link', max: 120, base: 'meta.descripcion', ayuda: 'Aparece debajo del título en WhatsApp, Facebook, etc.' },
    { id: 'vista.compartir', tipo: 'vistaCompartir', etiqueta: 'Vista previa' },
    // La arma el panel (1200×630) cada vez que cambian la foto, los nombres o el switch
    { id: 'miniatura.generada', tipo: 'foto', oculto: true },
    // README (ronda 58): con qué datos se armó (foto, encuadre, nombres, fecha): si cambian, se vuelve a armar
    { id: 'miniatura.firma', tipo: 'texto', oculto: true, max: 2000 },
  ],
});

// ── Save The Date y tarjetas ──────────────────────────────────────────
const datosBasicos = (plural = true) => ({
  id: 'datos', titulo: 'Datos',
  campos: [
    { id: 'nombres.a', tipo: 'texto', etiqueta: plural ? 'Nombre 1' : 'Nombre', max: 30, requerido: true },
    { id: 'nombres.b', tipo: 'texto', etiqueta: 'Nombre 2 (si son dos)', max: 30 },
    { id: 'std.fecha', tipo: 'fecha', etiqueta: 'Fecha del evento', requerido: true },
    { id: 'std.ciudad', tipo: 'texto', etiqueta: 'Ciudad', max: 50, placeholder: 'Buenos Aires' },
    { id: 'std.frase', tipo: 'area', etiqueta: 'Frase', max: 140, placeholder: 'Save the date' },
  ],
});

const pasoFormato = {
  id: 'formato', titulo: 'Formato y entrega',
  campos: [
    { id: 'std.formatos', tipo: 'opciones', multiple: true, etiqueta: 'Formatos', valores: [
      { v: 'historia', etiqueta: 'Historia / estado (9:16)' }, { v: 'post', etiqueta: 'Publicación (4:5)' }, { v: 'cuadrado', etiqueta: 'Cuadrado (1:1)' },
    ], defecto: ['historia'] },
    { id: 'std.idioma', tipo: 'opciones', etiqueta: 'Idioma', valores: IDIOMAS },
    { id: 'std.notas', tipo: 'area', etiqueta: 'Algo más para el diseño', max: 500 },
  ],
};

const PRODUCTOS_STD = {
  'std-web': () => [
    datosBasicos(),
    { id: 'fotos', titulo: 'Fotos y música', campos: [
      { id: 'fotos.portada', tipo: 'fotos', etiqueta: 'Fotos', max: 3, foco: true, proporcion: '9:16' },
      { id: 'musica.archivo', tipo: 'mp3', etiqueta: 'Música (MP3, opcional)', maxMB: 12 },
    ] },
    { id: 'agendar', titulo: 'Agendar', campos: [
      { id: 'zonaHoraria', tipo: 'zona', etiqueta: 'País / zona horaria', valores: ZONAS },
      { id: 'std.agendar', tipo: 'switch', etiqueta: 'Mostrar botón "Agendar"', defecto: true },
    ] },
    pasoPublicar('save-the-date'),
  ],
  'std-tarjeta': () => [datosBasicos(), pasoFormato],
  'std-foto': () => [datosBasicos(), { id: 'fotos', titulo: 'Foto', campos: [
    { id: 'fotos.principal', tipo: 'foto', etiqueta: 'Foto principal', requerido: true, ayuda: 'En buena calidad: es la base del diseño.' },
    { id: 'fotos.extra', tipo: 'fotos', etiqueta: 'Otras fotos para elegir (opcional)', max: 4 },
  ] }, pasoFormato],
  'std-tarjeta-medida': () => [pasoBrief({ clase: 'std' }), datosBasicos(), pasoFormato],
  'std-web-medida': () => [pasoBrief({ clase: 'std' }), datosBasicos(), { id: 'fotos', titulo: 'Fotos y música', campos: [
    { id: 'fotos.portada', tipo: 'fotos', etiqueta: 'Fotos', max: 6 }, { id: 'musica.archivo', tipo: 'mp3', etiqueta: 'Música (MP3, opcional)', maxMB: 12 },
  ] }, pasoPublicar('save-the-date')],
  agradecimiento: () => [
    { ...datosBasicos(), campos: datosBasicos().campos.map((c) => (c.id === 'std.frase' ? { ...c, etiqueta: 'Mensaje de agradecimiento', max: 300, placeholder: '¡Gracias por acompañarnos!' } : c)) },
    { id: 'fotos', titulo: 'Foto', campos: [{ id: 'fotos.principal', tipo: 'foto', etiqueta: 'Foto del evento (opcional)' }] },
    pasoFormato,
  ],
};
PRODUCTOS_STD['compromiso-web'] = PRODUCTOS_STD['std-web'];

// ── Diseño a medida (personalizado, empresarial) ──
// README (ronda 29): lo que el cliente cuenta para el diseño a medida. Invitación (personalizada o para empresas) y
// Save The Date (tarjeta, foto o web). Lo marcado con * es obligatorio para "Enviar al equipo de diseño".
const DOMINANCIA = [
  { v: 'claro', etiqueta: 'Claro / Luminoso' }, { v: 'oscuro', etiqueta: 'Oscuro / Elegante' },
  { v: 'combinado', etiqueta: 'Combinado (algunas secciones claras y otras oscuras)' },
];
export function camposBrief({ aMedida = null, clase = 'invitacion', pre = 'brief', si = null } = {}) {
  const std = clase === 'std';
  const conSi = (c) => (si ? { ...c, si: c.si ? [si, c.si].flat() : si } : c);
  // README (ronda 133): la portada (obligatoria) en el brief de la invitación: color liso, hasta 4 fotos o video (sin el
  // cargo del video, que es solo para el catálogo) y el logo
  const siPortada = (v) => ({ campo: `${pre}.portadaTipo`, es: v });
  const portada = std ? [] : [
    { id: `${pre}.portadaTipo`, tipo: 'opciones', etiqueta: 'Portada', requerido: true, subtitulo: '¿Cómo imaginas el fondo de la portada de tu invitación?',
      valores: [{ v: 'color', etiqueta: 'Fondo de un color' }, { v: 'fotos', etiqueta: 'Fondo con fotos (hasta 4)' }, { v: 'video', etiqueta: 'Portada con video (hasta 30 segundos)' }] },
    { id: `${pre}.portadaColor`, tipo: 'color', etiqueta: 'Color del fondo', requerido: true, etiquetaFalta: 'Portada: color del fondo', si: siPortada('color') },
    { id: `${pre}.portadaFotos`, tipo: 'fotos', etiqueta: 'Fotos de la portada', requerido: true, etiquetaFalta: 'Portada: fotos', max: 4, si: siPortada('fotos') },
    { id: `${pre}.portadaVideo`, tipo: 'video', etiqueta: 'Video de la portada', requerido: true, etiquetaFalta: 'Portada: video', si: siPortada('video'), ayuda: 'MP4 de hasta 30 segundos.' },
    { id: `${pre}.logo`, tipo: 'foto', etiqueta: 'Logo (opcional)', sinRecorte: true, ayuda: aMedida === 'empresarial' ? 'El logo de la empresa o del evento. Sube un PNG o WebP con fondo transparente (no JPG: se ve con un recuadro blanco alrededor).' : 'Un logo, monograma o iniciales, si tienes. Sube un PNG o WebP con fondo transparente (no JPG: se ve con un recuadro blanco alrededor).' },
  ];
  return [
    ...portada.map(conSi),
    aMedida === 'empresarial' || std
      ? { id: `${pre}.tematica`, tipo: 'texto', etiqueta: 'Temática', requerido: true, max: 120, placeholder: std ? 'Viaje, playa, campo, vintage…' : 'Lanzamiento, aniversario de la empresa, congreso…' }
      : { id: `${pre}.personaje`, tipo: 'texto', etiqueta: 'Temática', requerido: true, max: 120, placeholder: 'Bluey, Frozen, Minecraft, rústico, playa…' },
    { id: `${pre}.estilo`, tipo: 'area', etiqueta: 'Estilo, sensaciones, ideas', requerido: true, max: 1500,
      // README (ronda 147): textos completos (no armados con ${…}) para que el extractor de traducciones los tome enteros
      subtitulo: std ? 'Cualquier detalle o aclaración relacionada al diseño de la tarjeta. Lo más detallado posible.' : 'Cualquier detalle o aclaración relacionada al diseño de la invitación. Lo más detallado posible.' },
    ...(std ? [] : [
      { id: `${pre}.referencia`, tipo: 'area', etiqueta: 'Modelo o diseño de referencia', max: 1000,
        subtitulo: 'Si quieres que el diseño se base en algún modelo de nuestro catálogo, o en uno que te gusta como referencia, indícalo aquí y cuéntanos qué te gusta y qué no, para armarlo a tu estilo.' },
      { id: `${pre}.dominancia`, tipo: 'opciones', etiqueta: 'Dominancia de color', requerido: true, subtitulo: '¿Cómo imaginas el fondo general de la invitación?', valores: DOMINANCIA },
    ]),
    { id: `${pre}.colores`, tipo: 'colores', etiqueta: 'Paleta de colores', requerido: true, max: std ? 4 : 5, ayuda: std ? 'Hasta 4 colores.' : 'Hasta 5 colores.' },
    { id: `${pre}.tipografia`, tipo: 'fuente', etiqueta: 'Tipografía preferida', requerido: true, requeridoO: `${pre}.tipografiaOtra`, valores: FUENTES },
    { id: `${pre}.tipografiaOtra`, tipo: 'texto', etiqueta: '¿Otra fuente? Escribe el nombre', max: 80, placeholder: 'Por ejemplo: Parisienne' },
    { id: `${pre}.referencias`, tipo: 'fotos', etiqueta: 'Imágenes de referencia', requerido: true, max: std ? 8 : 16,
      subtitulo: std ? 'Carga imágenes, fondos, diseños, logos, decoraciones, etc. (hasta 8).' : 'Carga imágenes, fondos, diseños, logos, decoraciones, etc. (hasta 16).' },
    { id: `${pre}.propios`, tipo: 'area', etiqueta: 'Uso de elementos propios', max: 800,
      subtitulo: 'Si cargaste un logo, monograma o ilustración personalizada, ya sea para el título principal o íconos, indícanos los lugares específicos donde debe ir cada uno.' },
    ...(std ? [] : [{ id: `${pre}.links`, tipo: 'lista', etiqueta: 'Links de referencia (Pinterest, Instagram…)', max: 6, campos: [{ id: 'url', tipo: 'url', etiqueta: 'Link' }] }]),
  ].map(conSi);
}
function pasoBrief({ aMedida, clase = 'invitacion' }) {
  return { id: 'brief', titulo: 'Ideas para el diseño', obligatoria: true, campos: camposBrief({ aMedida, clase }) };
}

// El diseño a medida usa las secciones de un modelo base mientras se diseña
export const MODELO_A_MEDIDA = {
  id: 'a-medida',
  paquetes: {
    premium: { secciones: ['historia', 'galeria', 'rsvp', 'dresscode', 'album', 'canciones', 'regalos'], incluye: { sobre: true, musica: true, cuenta: true, fotosPortada: 4, fotosGaleria: 9 } },
    deluxe: { secciones: ['historia', 'galeria', 'rsvp', 'dresscode', 'hospedaje', 'bus', 'itinerario', 'testigos', 'album', 'canciones', 'regalos', 'redes'], incluye: { sobre: true, musica: true, cuenta: true, fotosPortada: 4, fotosGaleria: 12, sugerenciasDress: true } },
  },
  iconosItinerario: [],
  videoPortada: true, // README (ronda 92): en la portada, fotos o video
};
// README (ronda 91): el corporativo con las secciones de su plantilla (public/modelos/corporativo): sin regalos, redes ni
// anfitriones; con Instagram Wall y playlist. Siempre Deluxe y sin sobre
const SECCIONES_CORP = ['historia', 'galeria', 'rsvp', 'dresscode', 'estilos', 'hospedaje', 'bus', 'itinerario', 'album', 'instagram', 'canciones', 'playlist'];
export const MODELO_A_MEDIDA_CORP = {
  ...MODELO_A_MEDIDA,
  paquetes: Object.fromEntries(['premium', 'deluxe'].map((p) => [p, { secciones: SECCIONES_CORP, incluye: { ...MODELO_A_MEDIDA.paquetes.deluxe.incluye, sobre: false } }])),
};

// ── El plan sale de lo que elige el cliente ───────────────────────────
// Cada sección es de un paquete (la más baja que la trae en modelo.json) y algunas
// funciones sueltas también (campo.paquete). El plan es el más alto de lo que esté
// activo o cargado. Diseño e Idioma adicional son complementos que se suman aparte.
export const NIVELES = ['gratis', 'basic', 'premium', 'deluxe'];
function paqueteMinimo(modelo, seccion) {
  return ['basic', 'premium', 'deluxe'].find((p) => modelo.paquetes[p]?.secciones.includes(seccion)) || SECCION_MINIMA[seccion] || 'deluxe';
}
const usado = (c, v) => (c.tipo === 'switch' ? v === true : Array.isArray(v) ? v.length > 0 : v != null && v !== '' && v !== false);
// Las secciones sin decidir se toman como prendidas (eventos de antes); los complementos, apagados
export function seccionActiva(paso, datos) {
  if (paso.fijo) return true; // README (ronda 175): la Save The Date incluida en Premium y Deluxe
  if (paso.interruptor) return !!leer(datos, paso.interruptor) || (paso.fijoSi ? cumple(paso.fijoSi, datos) : false);
  if (!paso.seccion) return true;
  if (paso.seccion === 'estilos' && datos.secciones?.dresscode === false) return false;
  const v = datos.secciones?.[paso.seccion];
  return paso.complemento ? v === true : v !== false;
}

export function planNecesario(esquema, datos, { gratisPosible = false } = {}) {
  let n = 1;
  const subir = (p) => { n = Math.max(n, NIVELES.indexOf(p)); };
  for (const paso of esquema.pasos) {
    if (!seccionActiva(paso, datos)) continue;
    if (paso.seccion === 'album' && datos.album?.regalo) continue; // README (ronda 108): álbum QR regalado desde la consola
    if ((paso.seccion || paso.nivelPaso) && !paso.complemento && paso.nivel) subir(paso.nivel);
    for (const c of paso.campos) {
      if (c.si && !cumple(c.si, datos)) continue;
      const v = leer(datos, c.id);
      if (c.paquete && usado(c, v)) subir(c.paquete);
      if (c.nivelCantidad && Array.isArray(v) && v.length >= c.nivelCantidad[0]) subir(c.nivelCantidad[1]);
    }
  }
  // El plan gratis no trae galería (README ronda 24): con la galería prendida, Basic
  const conGaleria = esquema.pasos.some((p) => p.seccion === 'galeria' && seccionActiva(p, datos));
  // Tampoco la cuenta regresiva (con ella, Basic). README (ronda 85): los complementos ya no suben a Basic: en Gratis
  // se cobran solos (idioma, tarjetas, cambios de diseño, video), sin el plan
  // README (ronda 146): también las preguntas de la confirmación (invitaciones nuevas): cualquier campo «planGratis» prendido
  const conCuenta = esquema.pasos.some((p) => seccionActiva(p, datos) && p.campos.some((c) => c.planGratis && (!c.si || cumple(c.si, datos)) && leer(datos, c.id) === true));
  return n === 1 && gratisPosible && datos.planElegido === 'gratis' && !conGaleria && !conCuenta ? 'gratis' : NIVELES[n];
}

// README (ronda 146): reglas nuevas de los planes Gratis y Basic. Solo para las invitaciones creadas desde esta ronda
// (datos.reglas >= 146) y los borradores sin activar (ronda 147: sellarReglas); las ya activadas siguen con lo que tenían: hasta 35 invitados en Gratis, todas las preguntas de la
// confirmación desde Gratis y el mensaje para los anfitriones en Basic.
export const REGLAS_ACTUALES = 169; // README (ronda 166): la lista de regalos es Deluxe · (ronda 169): datos bancarios con la tarjeta nueva, preguntas del RSVP
export const reglas166 = (datos) => Number(datos?.reglas || 0) >= 166;
export const reglas169 = (datos) => Number(datos?.reglas || 0) >= 169;
export const reglasNuevas = (datos) => Number(datos?.reglas || 0) >= 146;
export const limiteGratis = (datos) => (reglasNuevas(datos) ? 20 : 35);
// README (ronda 147): las condiciones anteriores solo se respetan en las invitaciones ya activadas (pagadas o activadas
// gratis). Un borrador sin activar (también los de antes de la ronda 146) pasa a las reglas nuevas. Devuelve si cambió.
export function sellarReglas(ev) {
  if (!ev?.datos || ev.producto !== 'invitacion' || ev.empresaId || Number(ev.datos.reglas || 0) >= REGLAS_ACTUALES || ev.paquete !== 'borrador') return false;
  ev.datos.reglas = REGLAS_ACTUALES;
  return true;
}
const PREGUNTAS_BASIC = ['rsvp.preguntas.comida', 'rsvp.preguntas.alcohol', 'rsvp.preguntas.ninos', 'rsvp.preguntas.traslado'];
// README (ronda 166): la lista de regalos es Deluxe. En las invitaciones ya activadas antes (reglas < 166) la de una tienda sigue
// sin costo (la tenían en Premium); la simbólica es Deluxe siempre.
// README (ronda 166): invitaciones de antes del rearmado de Regalos: los datos bancarios cargados quedan con su botón
// prendido y la lista de la tienda (o la simbólica de la ronda 165) con «Lista de regalos» prendida y su tipo elegido.
// No cambia nada de lo que se ve; solo completa las marcas nuevas. Devuelve los mismos datos.
export function normalizarRegalos(d) {
  const r = d?.regalos;
  if (!r || typeof r !== 'object') return d;
  const algo = (x) => x && typeof x === 'object' && Object.values(x).some((v) => v != null && v !== '');
  if (r.cuentasOn === undefined && (r.cuentas || []).some((c) => c?.dato)) r.cuentasOn = true;
  // Una sola tienda guardada como regalos.lista (datos viejos): pasa a la lista de tiendas
  if (!(r.listas || []).length && algo(r.lista)) r.listas = [{ etiqueta: r.lista.etiqueta || '', dato: r.lista.dato || '', link: r.lista.link || '' }];
  if (r.listaOn === undefined) {
    if (r.simbolica === true && (r.productos || []).some(algo)) { r.listaOn = true; r.listaTipo = 'simbolica'; }
    else if ((r.listas || []).some(algo) || algo(r.lista)) { r.listaOn = true; r.listaTipo = 'tienda'; }
  }
  return d;
}
function conReglasRegalos(pasos, datos) {
  // README (ronda 172): lista de regalos incluida desde la consola (sin cobrar): ni la lista ni la sección piden plan
  const regalada = datos?.regaloLista === true;
  const tiendaLibre = regalada || (!reglas166(datos) && leer(datos, 'regalos.listaTipo') !== 'simbolica');
  return pasos.map((p) => (p.id !== 'regalos' ? p : { ...p, ...(regalada ? { nivelPaso: 'basic' } : {}), campos: p.campos.map((c) => (c.id === 'regalos.listaOn' && !tiendaLibre ? { ...c, paquete: 'deluxe' } : c)) }));
}
function conReglas146(pasos, datos, { gratis, empresa }) {
  if (!reglasNuevas(datos) || empresa) return pasos;
  return pasos.map((p) => (p.id !== 'rsvp' ? p : { ...p, campos: p.campos.map((c) => {
    // En Gratis solo se pregunta si asiste: las demás preguntas son de Basic
    if (PREGUNTAS_BASIC.includes(c.id)) return { ...c, planGratis: 'basic' };
    // El mensaje para los anfitriones es de Premium (apagado de entrada)
    if (c.id === 'rsvp.preguntas.mensaje') return { ...c, defecto: false, paquete: 'premium' };
    // En Gratis, como mucho 20 personas
    if (c.id === 'rsvp.aforo' && gratis) return { ...c, max: 20, placeholder: '20', ayuda: 'En el plan Gratis, hasta 20 personas (invitados, acompañantes y niños). Al llegar al límite se cierra.' };
    return c;
  }) }));
}
// README (ronda 146): interruptores Premium que antes venían prendidos de entrada (fotos de los lugares y sobre de apertura).
// Si nunca se tocaron, quedan como el plan pagado: prendidos en Premium y Deluxe (o si ya hay fotos de los lugares)
export function interruptoresPlan(datos, paquete) {
  const premium = ['premium', 'deluxe'].includes(paquete);
  const d = datos || {};
  if (d.fotosOn?.lugares === undefined) d.fotosOn = { ...(d.fotosOn || {}), lugares: premium || !!(d.celebracion?.foto || d.ceremonia?.foto || d.previo?.foto) };
  if (d.portada?.sobre === undefined) d.portada = { ...(d.portada || {}), sobre: premium };
  return d;
}

// Complementos elegidos: colores, tipografía y un idioma por cada adicional
export function complementos(esquema, datos) {
  const x = [];
  const paso = (id) => esquema.pasos.find((p) => p.id === id);
  if (paso('diseno') && seccionActiva(paso('diseno'), datos)) {
    // Colores y tipografía: un solo cambio de diseño (uno o los dos)
    if (datos.diseno?.paleta?.modo === 'cambiar' || datos.diseno?.tipografia?.modo === 'cambiar') x.push('diseno');
  }
  if (paso('std') && seccionActiva(paso('std'), datos)) {
    const campoTipo = paso('std').campos.find((c) => c.id === 'std.tipo');
    // README (ronda 175): varias opciones a la vez (std.activas); las invitaciones de antes, con su std.tipo
    if (campoTipo) {
      // Pasos con una sola opción (Save The Date suelta o a medida): como antes
      const t = datos.std?.tipo || campoTipo.defecto || (paso('std').incluidaPremium ? 'tarjeta' : 'foto');
      // README (ronda 29): la Save The Date a medida se cobra recién cuando el equipo aprueba el proyecto
      const medida = t === 'tarjeta-medida' || t === 'web-medida';
      // README (ronda 144): la web y las a medida se pagan en su propio panel (y con la Save The Date ya creada, nada acá)
      const aparte = paso('std').stdAparte && (stdVinculo(datos, 'web') || stdVinculo(datos, 'medida') || t === 'web' || medida);
      if (!aparte && (!medida || datos.std?.medida?.aprobado || datos.medida?.aprobado)) x.push({ web: 'std-web', foto: 'std-foto', 'tarjeta-medida': 'std-tarjeta-medida', 'web-medida': 'std-web-medida' }[t] || 'std-tarjeta');
    } else {
      const a = stdActivas(datos, paso('std').incluidaPremium ? 'tarjeta' : 'foto');
      if (paso('std').fijo) a.tarjeta = true;
      const aprobado = !!(datos.std?.medida?.aprobado || datos.medida?.aprobado);
      // La web y las a medida se crean y se pagan aparte (su propio panel) cuando el paso es «aparte»
      const aparte = !!paso('std').stdAparte;
      if (a.tarjeta) x.push('std-tarjeta');
      if (a.foto) x.push('std-foto');
      if (a.web && !aparte && !stdVinculo(datos, 'web')) { if (!stdWebMedida(datos)) x.push('std-web'); else if (aprobado) x.push('std-web-medida'); }
      if (a.medida && !aparte && aprobado) x.push('std-tarjeta-medida');
    }
  }
  if (paso('agradecimiento') && seccionActiva(paso('agradecimiento'), datos)) x.push('agradecimiento');
  // Video de portada: complemento en cualquier plan
  if (paso('portada')?.campos.some((c) => c.id === 'portada.video') && datos.portada?.tipo === 'video' && datos.fotosOn?.portada !== false) x.push('video-portada');
  if (paso('idiomaAdicional') && seccionActiva(paso('idiomaAdicional'), datos)) {
    const principal = String(datos.variante || 'es').slice(0, 2);
    const ls = new Set([2, 3, 4].map((n) => datos.idiomas?.[`l${n}`]).filter((l) => l && l !== principal));
    ls.forEach(() => x.push('idioma'));
  }
  return x;
}

// README (ronda 85): lo que ven los invitados es solo lo pagado. Una invitación publicada puede tener cosas prendidas
// después sin pagar (una sección de un plan más alto o un complemento): se apagan en la copia que se muestra, y el
// panel le indica al cliente lo que falta pagar. El dueño, con «Ver la invitación», ve todo (con un aviso).
export function recortarSinPagar(esquema, datos, { pagado, extras = [] }) {
  const d = structuredClone(datos || {});
  // Gratis permite lo de nivel Basic (confirmación, dress code…) menos la galería y la cuenta regresiva (abajo)
  const tope = Math.max(1, NIVELES.indexOf(pagado));
  const sobra = (nivel) => NIVELES.includes(nivel) && NIVELES.indexOf(nivel) > tope;
  d.secciones = { ...(d.secciones || {}) };
  const recortado = [];
  for (const paso of esquema.pasos) {
    if (!seccionActiva(paso, d)) continue;
    if (paso.seccion === 'album' && d.album?.regalo) continue; // README (ronda 108): regalado desde la consola
    if ((paso.seccion || paso.nivelPaso) && !paso.complemento && paso.seccion && sobra(paso.nivel)) { d.secciones[paso.seccion] = false; recortado.push(paso.seccion); continue; }
    for (const c of paso.campos) {
      const v = leer(d, c.id);
      if (c.paquete && sobra(c.paquete) && usado(c, v)) { escribir(d, c.id, c.tipo === 'switch' ? false : Array.isArray(v) ? [] : undefined); recortado.push(c.id); }
      if (c.nivelCantidad && Array.isArray(v) && v.length >= c.nivelCantidad[0] && sobra(c.nivelCantidad[1])) { escribir(d, c.id, v.slice(0, c.nivelCantidad[0] - 1)); recortado.push(c.id); }
    }
  }
  if (pagado === 'gratis' || !pagado) {
    if (d.secciones.galeria !== false && esquema.pasos.some((p) => p.seccion === 'galeria')) { d.secciones.galeria = false; recortado.push('galeria'); }
    for (const paso of esquema.pasos) for (const c of paso.campos) if (c.planGratis && leer(d, c.id) === true) { escribir(d, c.id, false); recortado.push(c.id); } // README (ronda 146)
  }
  // Complementos: solo los pagados (los incluidos por el plan, como la Save The Date en Premium, cuentan como pagados)
  const pagos = (extras || []).map((x) => (x === 'paleta' || x === 'tipografia' ? 'diseno' : x));
  const tiene = (x) => { const i = pagos.indexOf(x); if (i >= 0) { pagos.splice(i, 1); return true; } return false; };
  const incluida = (x) => x === 'std-tarjeta' && tope >= NIVELES.indexOf('premium');
  for (const x of complementos(esquema, d)) {
    if (incluida(x) || tiene(x)) continue;
    recortado.push(x);
    if (x === 'idioma') continue; // los idiomas se recortan abajo, según cuántos se pagaron
    if (x === 'agradecimiento') d.secciones.agradecimiento = false;
    else if (x === 'diseno') d.diseno = { ...(d.diseno || {}), paleta: { ...(d.diseno?.paleta || {}), modo: 'original' }, tipografia: { ...(d.diseno?.tipografia || {}), modo: 'original' } };
    else if (x === 'video-portada') d.portada = { ...(d.portada || {}), tipo: 'fotos' };
    else if (String(x).startsWith('std')) d.secciones.std = false;
  }
  const idiomasPagos = (extras || []).filter((x) => x === 'idioma').length;
  const principal = String(d.variante || 'es').slice(0, 2);
  const ls = [2, 3, 4].filter((n) => d.idiomas?.[`l${n}`] && d.idiomas[`l${n}`] !== principal);
  if (ls.length > idiomasPagos) {
    d.idiomas = { ...d.idiomas };
    ls.slice(idiomasPagos).forEach((n) => delete d.idiomas[`l${n}`]);
    if (!idiomasPagos) d.secciones.idiomas = false;
  }
  return { datos: d, recortado: [...new Set(recortado)] };
}

// Cada paso con su nivel (para los avisos Basic / Premium / Deluxe / Complemento del menú)
// README (ronda 128): fijos = nombres y fecha bloqueados aunque no esté publicada (invitación demo que volvió a borrador)
function anotar(pasos, { vinculo = false, modelo, gratis = false, disenoEnviado = false, publicada = false, cerrada = false, admin = false, motivoCerrada = null, fijos = false }) {
  return pasos.map((paso) => ({
    ...paso,
    nivel: paso.complemento ? 'complemento' : paso.nivelPaso || (paso.seccion ? paqueteMinimo(modelo, paso.seccion) : 'basic'),
    // README (ronda 146): la galería no va en el plan Gratis: su insignia dice «Basic» (no «Gratis»)
    ...(gratis && paso.seccion === 'galeria' ? { basicFijo: true } : {}),
    // README (ronda 93): el pedido de cambios de diseño ya enviado: el paso muestra solo el aviso (con WhatsApp)
    ...(paso.id === 'diseno' && disenoEnviado && !admin ? { bloqueado: true } : {}),
    campos: paso.id === 'diseno' && disenoEnviado && !admin ? [AVISO_DISENO] : paso.campos.map((c) => {
      // README (ronda 28): los complementos se pueden sumar siempre (en el plan gratis, pasa a Basic)
      if (c.planGratis && gratis) return { ...c, defecto: false, insigniaGratis: 'basic' };
      if (admin) return c;
      if (cerrada && !['nota', 'linkStd', 'linkGrupo', 'crearStd', 'stdVinculado', 'medidaStd', 'avisoDiseno', 'avisoPersonalizacion'].includes(c.tipo)) return { ...c, cerrado: motivoCerrada || 'El evento ya pasó: la invitación no se puede modificar. Si necesitas un cambio, escríbenos por WhatsApp.', pedirCambio: true };
      if (vinculo && !publicada && FIJOS_VINCULO.includes(c.id)) return { ...c, cerrado: MOTIVO_VINCULO, pedirCambio: true };
      // README (ronda 162): el link también queda fijo al publicar; el cambio se pide desde el panel (lo aplica el equipo)
      if (publicada && c.id === 'slug') return { ...c, cerrado: 'Invitación publicada: solicitar cambio', pedirCambio: true };
      if ((publicada || fijos) && FIJOS_PUBLICADA.includes(c.id)) return { ...c, cerrado: 'Invitación publicada: solicitar cambio', pedirCambio: true /* README (ronda 104): texto corto + botón de WhatsApp */ };
      return c;
    }),
  }));
}

// ── Después de publicar ───────────────────────────────────────────────
// Para que una invitación no se "recicle" para otro evento, los nombres y la fecha quedan
// fijos al publicarla (README ronda 162: también el link; se piden con «Solicitar cambio» y los aplica el equipo). Todo lo demás se puede corregir
// hasta unos días después del evento. El superusuario edita siempre, sin restricciones.
export const FIJOS_PUBLICADA = ['nombres.a', 'nombres.b', 'ceremonia.fecha', 'celebracion.fecha'];
// README (ronda 52): la invitación incluida con un álbum Platinum de Albunear trae los nombres y la fecha del álbum: quedan fijos
export const FIJOS_VINCULO = ['nombres.a', 'nombres.b', 'celebracion.fecha'];
const MOTIVO_VINCULO = 'Vienen de tu álbum de Albunear (tu invitación incluida es para este evento). Si hay un error, solicita el cambio.'; // README (ronda 162)
export const DIAS_EDICION_TRAS_EVENTO = 7;
export function edicionCerrada(datos, ahora = new Date()) {
  const f = datos.celebracion?.fecha || String(datos.celebracion?.inicio || '').slice(0, 10) || datos.ceremonia?.fecha;
  if (!f) return false;
  const limite = new Date(`${f}T23:59:59Z`); limite.setUTCDate(limite.getUTCDate() + DIAS_EDICION_TRAS_EVENTO);
  return ahora > limite;
}

// ── ¿Quién puede entrar a la invitación? (una sola pregunta, 4 opciones) ──
// Es lo único que decide el cliente; los campos de antes (acceso.modo, acceso.lista,
// acceso.pinPorInvitado) se derivan solos (aplicarTipoAcceso) y son los que usa src/acceso.js.
//   abierta   cualquiera con el link                       Basic
//   pin       un PIN para todos                            Basic
//   lista     link personal; solo entran los de la lista   Premium
//   listaPin  link personal + PIN propio de cada uno       Premium
export const TIPOS_ACCESO = ['abierta', 'pin', 'lista', 'listaPin'];
export function tipoAcceso(a = {}) {
  if (TIPOS_ACCESO.includes(a.tipo)) return a.tipo;
  // Invitaciones de antes: se pasan a la opción equivalente
  const conLista = a.lista || a.modo === 'codigo' || (a.modo === 'pin' && a.pinPorInvitado);
  if (conLista) return a.modo === 'pin' ? 'listaPin' : 'lista';
  return a.modo === 'pin' ? 'pin' : 'abierta';
}
export function aplicarTipoAcceso(datos) {
  const a = (datos.acceso ??= {});
  const t = tipoAcceso(a);
  Object.assign(a, {
    tipo: t,
    modo: { abierta: 'abierta', pin: 'pin', lista: 'codigo', listaPin: 'pin' }[t],
    lista: t === 'lista' || t === 'listaPin',
    pinPorInvitado: t === 'listaPin',
  });
  return datos;
}
const esLista = { o: [{ campo: 'acceso.tipo', es: 'lista' }, { campo: 'acceso.tipo', es: 'listaPin' }] };
const CAMPOS_ACCESO = [
  { id: 'acceso.tipo', tipo: 'opciones', etiqueta: '¿Quién puede entrar a la invitación?', defecto: 'abierta', rearmar: true, tarjetasAcceso: true, valores: [
    { v: 'abierta', icono: '🔓', etiqueta: 'Abierta', ayuda: 'Entra cualquiera que tenga el link.', nivel: 'basic' },
    { v: 'pin', icono: '🔑', etiqueta: 'Con PIN', ayuda: 'Con el link, pone un PIN de 4 números (el mismo para todos).', nivel: 'basic' },
    { v: 'lista', icono: '👥', etiqueta: 'Lista de invitados', ayuda: 'Cada uno recibe su link personal, con su nombre, pases y mesa. Solo entran los de la lista.', nivel: 'premium' },
    { v: 'listaPin', icono: '👥🔑', etiqueta: 'Lista + PIN', ayuda: 'Igual que la anterior, y además cada uno pone su propio PIN.', nivel: 'premium' },
  ] },
  { id: 'acceso.pin', tipo: 'texto', etiqueta: 'PIN para todos', max: 4, patron: '^[0-9]{4}$', placeholder: '1234', ancho: 'mitad', si: { campo: 'acceso.tipo', es: 'pin' } },
  { id: 'acceso.ejemplo', tipo: 'ejemploAcceso' },
];

// ── Modelos simples y Save The Date web ───────────────────────────────
// Party, Civil, Compromiso, Pedida de mano: una sola pantalla. Se edita la foto (si el diseño la tiene), el texto de
// arriba ("Save the date"), los nombres, la frase, la fecha y hora, el mensaje, los lugares y la confirmación (como en
// Basic). Sin secciones para sumar, ni música, ni sobre, ni Save The Date. Idioma, colores y tipografía, con su costo.
// Las Save The Date web (Classic y Soft): foto, textos, nombres, frase y fecha (la hora es opcional: sin hora se agenda
// como evento de todo el día). Sin administración: al final, el link para copiar o mandar.
const CON_MENSAJE = new Set(['pedida', 'std-classic', 'std-soft']);
function portadaSimple(base, modelo, { std = false } = {}) {
  const p = base.find((x) => x.id === 'portada');
  const conFoto = (modelo?.paquetes?.basic?.incluye?.fotosPortada || 0) > 0;
  const fuera = new Set(['portada.cuenta', 'portada.sobre', 'portada.tipo', 'portada.video', 'portada.color', 'portada.ciudad', 'nota.portada', 'nota.portadaSinFoto',
    ...(conFoto ? [] : ['fotosOn.portada', 'fotos.portada'])]);
  const campos = p.campos.filter((c) => !fuera.has(c.id)).map((c) => (c.id === 'fotos.portada' ? { ...c, max: 1, nivelCantidad: null, etiqueta: 'Foto', sinEtiqueta: false } : c));
  const i = campos.findIndex((c) => c.id === 'textos.portada.subtitulo');
  const extra = [
    { id: 'textos.std.titulo', tipo: 'texto', etiqueta: 'Título', max: 20, base: 'std.titulo', ancho: 'mitad', ayuda: 'Por ejemplo "Save the date".' },
    ...(CON_MENSAJE.has(modelo?.id) ? [{ id: 'textos.std.mensaje', tipo: 'area', etiqueta: 'Mensaje breve', max: 60, base: 'std.mensaje', ayuda: 'Hasta 60 caracteres, para que no se rompa el diseño.' }] : []),
  ];
  campos.splice(i < 0 ? campos.length : i + 1, 0, ...extra);
  // La Save The Date: la fecha va en la portada (sin lugares)
  if (std) campos.push(
    { id: 'celebracion.fecha', tipo: 'fecha', etiqueta: 'Fecha del evento', requerido: true, ancho: 'mitad' },
    { id: 'celebracion.hora', tipo: 'hora', etiqueta: 'Horario (opcional)', ancho: 'mitad', ayuda: 'Sin hora, en el calendario se agenda como evento de todo el día.' },
    // README (ronda 28): "Próximamente la invitación formal", se prende, se apaga y se cambia el texto
    { id: 'std.proximamente', tipo: 'switch', etiqueta: 'Mostrar "Próximamente la invitación formal"', defecto: true },
    { id: 'textos.std.proximamente', tipo: 'texto', etiqueta: 'Texto', max: 40, base: 'std.proximamente', si: { campo: 'std.proximamente', no: false } },
  );
  // README (ronda 29): uno por línea (salvo los nombres), así no se descuadra
  return { ...p, campos: campos.map((c) => (c.ancho && !c.id.startsWith('nombres.') ? { ...c, ancho: undefined } : c)), obligatoria: true };
}
function pasosSimple({ tipo, modelo, datos }) {
  const base = pasosInvitacion({ tipo, modelo });
  const de = (id) => base.find((x) => x.id === id);
  const lugares = de('lugares');
  // Civil: ceremonia y banquete; los demás, un solo lugar
  const soloFiesta = modelo?.id !== 'civil';
  const lug = lugares && { ...lugares, obligatoria: true, campos: lugares.campos.filter((c) => !/^(separador\.fotosLugar|fotosOn\.lugares|ceremonia\.foto|celebracion\.foto)$/.test(c.id)
    && !/^(previo\.|separador\.previo)/.test(c.id) // README (ronda 141): sin lugar libre
    && (!soloFiesta || !/^(ceremonia\.|separador\.ceremonia|separador\.fiesta|celebracion\.tituloUnico|celebracion\.titulo$)/.test(c.id))) };
  // README (ronda 106): sin «Título» (estos modelos no lo tienen) y «Texto» en lugar de «Texto de la sección»
  const rsvp = de('rsvp') && { ...de('rsvp'), obligatoria: true, campos: de('rsvp').campos.filter((c) => !/^(rsvp\.aforo|rsvp\.extras|rsvp\.preguntas\.traslado|rsvp\.preguntas\.mensaje|textos\.rsvp\.titulo)$/.test(c.id))
    .map((c) => (c.id === 'rsvp.texto' ? { ...c, etiqueta: 'Texto' } : c)) };
  const acceso = { id: 'seguridad', titulo: 'Acceso', obligatoria: true,
    campos: CAMPOS_ACCESO.map((c) => (c.id === 'acceso.tipo' ? { ...c, valores: c.valores.filter((o) => !o.v.startsWith('lista')) } : c)) };
  const pasos = [portadaSimple(base, modelo), pasoIdioma, lug, rsvp, acceso, pasoPublicar(tipo), { ...pasoDiseno(modelo), separado: true }].filter(Boolean);
  // README (ronda 29): el idioma adicional con los textos propios de este panel (antes salía vacío)
  return [...pasos, pasoIdiomaAdicional(pasos, datos)];
}
// El link de la Save The Date web, para copiarlo o mandarlo (lo arma el panel)
const CAMPO_LINK_STD = { id: 'std.link', tipo: 'linkStd', etiqueta: 'Link de la Save The Date', ayuda: 'Cópialo o envíalo por WhatsApp. Se ve apenas se paga.' };
// Las dos Save The Date web (el diseño se elige; la de 15 años es la "Web Classic" de 15)
export const DISENOS_STD_WEB = [{ v: 'std-classic', etiqueta: 'Web Classic' }, { v: 'std-soft', etiqueta: 'Web Soft' }];
function pasosStdWeb({ tipo, modelo, datos }) {
  const base = pasosInvitacion({ tipo, modelo });
  const pasos = [portadaSimple(base, modelo, { std: true }), pasoIdioma,
    { id: 'publicar', titulo: 'Link', obligatoria: true, campos: [CAMPO_LINK_STD] },
    { ...pasoDiseno(modelo), separado: true }].filter(Boolean);
  return [...pasos, pasoIdiomaAdicional(pasos, datos)];
}

// ── Entrada principal ─────────────────────────────────────────────────
// producto: 'invitacion' | 'a-medida' | 'std-web' | 'std-tarjeta' | …
export function esquemaPanel({ producto = 'invitacion', tipo = 'boda', paquete = 'basic', modelo, aMedida = null, gratis = false, disenoEnviado = false, datos = {}, publicada = false, admin = false, empresa = false, fijos = false, albumIncluido = false, pruebaCanciones = false }) {
  // README (ronda 28): Save The Date (tarjeta o foto) y agradecimiento comprados sueltos: el mismo editor que en la
  // invitación, con el diseño elegido; se paga al generar la tarjeta
  if (['std-tarjeta', 'std-foto', 'agradecimiento'].includes(producto)) {
    const gracias = producto === 'agradecimiento';
    const pasos = [gracias ? {
      id: 'agradecimiento', titulo: 'Tarjeta de agradecimiento', obligatoria: true, campos: [
        { id: 'agradecimiento.diseno', tipo: 'disenoFoto', carpeta: 'gracias', etiqueta: 'Diseño', defecto: DISENOS_GRACIAS[0].v, valores: DISENOS_GRACIAS, rearmar: true },
        { id: 'agradecimiento.tarjeta', tipo: 'tarjeta', clase: 'agradecimiento', etiqueta: 'Tarjeta', sinEtiqueta: true },
      ] } : {
      id: 'std', titulo: producto === 'std-foto' ? 'Save The Date con foto' : 'Tarjeta Save The Date', obligatoria: true, campos: [
        { id: 'std.tipo', tipo: 'opciones', etiqueta: 'Tipo', oculto: true, defecto: producto === 'std-foto' ? 'foto' : 'tarjeta', valores: [{ v: producto === 'std-foto' ? 'foto' : 'tarjeta', etiqueta: 'Tarjeta' }] },
        // README (ronda 29): el diseño a medida, como un diseño más (foto) o debajo de la tarjeta; pasa al producto a medida
        // README (ronda 30): lo primero, la grilla de diseños; al elegir uno se colapsa ("Cambiar de diseño")
        ...(producto === 'std-tarjeta' ? [{ id: 'std.modeloOk', tipo: 'disenoModelo', etiqueta: 'Diseños', rearmar: true,
          medida: { convertir: true, extra: 'std-tarjeta-medida', img: '/comun/img/std-medida-tarjeta.jpg' } }, { id: 'std.modeloElegido', tipo: 'switch', oculto: true, etiqueta: 'Diseño elegido' }] : []),
        ...(producto === 'std-foto' ? [{ id: 'std.diseno', tipo: 'disenoFoto', etiqueta: 'Diseños', defecto: DISENOS_FOTO[0].v, valores: DISENOS_FOTO, rearmar: true, colapsar: 'std.disenoOk',
          medida: { convertir: true, extra: 'std-tarjeta-medida', img: '/comun/img/std-medida-tarjeta.jpg' } }, { id: 'std.disenoOk', tipo: 'switch', oculto: true, etiqueta: 'Diseño elegido' }] : []),
        // La tarjeta aparece después de elegir el diseño
        { id: 'std.tarjeta', tipo: 'tarjeta', clase: 'std', etiqueta: 'Tarjeta', sinEtiqueta: true, si: { campo: producto === 'std-tarjeta' ? 'std.modeloElegido' : 'std.disenoOk', es: true } },
        ...(producto === 'std-tarjeta' ? [{ id: 'std.activarMedida', tipo: 'activarMedida', etiqueta: 'Diseño a medida', sinEtiqueta: true, convertir: true, extra: 'std-tarjeta-medida',
          texto: '¿Quieres un diseño a medida? Actívalo para enviarnos tu idea y estilo, así diseñamos la tarjeta de tus sueños.', boton: 'Activar diseño a medida' }] : []),
      ] }];
    return { producto, tipo, paquete, suelta: true, sinAdmin: true, sinNiveles: true, pasos: anotar(pasos, { vinculo: !!datos?.vinculo?.albunear, modelo, gratis: false, publicada, admin }) };
  }
  if (PRODUCTOS_STD[producto] && !(modelo?.simple || modelo?.std)) {
    const bloqueada = medidaBloqueada(datos) && !admin;
    const pasosStd = PRODUCTOS_STD[producto]();
    if (!bloqueada && !admin && personalizacionBloqueada(datos)) cerrarPersonalizacion(pasosStd); // README (ronda 96)
    return { producto, sinAdmin: true, sinNiveles: true, cerrada: bloqueada, edicionOculta: bloqueada ? estadoMedida(datos.medida) : null, pasos: anotar(pasosStd, { modelo, cerrada: bloqueada, admin, motivoCerrada: MOTIVO_ENVIADA }) };
  }
  const m = producto === 'a-medida' ? (tipo === 'empresarial' ? MODELO_A_MEDIDA_CORP : MODELO_A_MEDIDA) : modelo;
  // Modelos simples y Save The Date web: su panel reducido; al publicarse ya no se editan
  if (m?.simple || m?.std) {
    const pasos = m.std ? pasosStdWeb({ tipo, modelo: m, datos }) : pasosSimple({ tipo, modelo: m, datos });
    // README (ronda 101/104): los simples (Civil, Party, Compromiso, Pedida) y la Save The Date web se editan como las demás:
    // al publicar solo quedan fijos los nombres y la fecha, y se cierran unos días después del evento.
    const cerrada = !admin && publicada && edicionCerrada(datos);
    return { producto, tipo, paquete, publicada, simple: !!m.simple, std: !!m.std, sinAdmin: !!m.std, sinNiveles: true, cerrada,
      pasos: anotar(pasos, { vinculo: !!datos?.vinculo?.albunear, modelo: m, gratis, disenoEnviado, publicada, cerrada, admin, fijos }) };
  }
  const base = conReglasRegalos(conReglas146(pasosInvitacion({ tipo, modelo: m, pruebaCanciones }), datos, { gratis, empresa }), datos);
  // README (ronda 144): Save The Date web y a medida con su propio panel (no en las de empresas ni en las que ya la tenían)
  const stdLegado = (datos?.extras || []).some((x) => ['std-web', 'std-web-medida', 'std-tarjeta-medida'].includes(x)) || !!datos?.std?.medida?.enviado;
  const stdOpc = { tarjetaFija: ['premium', 'deluxe'].includes(paquete), aparte: !empresa && !stdLegado, vinculada: !!(stdVinculo(datos, 'web') || stdVinculo(datos, 'medida')), vinculos: { web: !!stdVinculo(datos, 'web'), medida: !!stdVinculo(datos, 'medida') } }; // README (ronda 175)
  // Sin lista de invitados en el modelo (a medida, etc.), la seguridad va sola antes del idioma
  const conAcceso = base.some((p) => p.id === 'invitados') ? [] : [{ id: 'seguridad', titulo: 'Acceso', obligatoria: true,
    campos: CAMPOS_ACCESO.map((c) => (c.id === 'acceso.tipo' ? { ...c, valores: c.valores.filter((o) => !o.v.startsWith('lista')) } : c)) }];
  const pasos = [
    ...(producto === 'a-medida' ? [pasoBrief({ aMedida })] : []),
    // Idioma justo después de Portada: si cambia el idioma principal, cambian los textos de la invitación
    ...base.flatMap((p) => (p.id === 'portada' ? [p, pasoIdioma] : [p])),
    ...conAcceso,
    pasoPublicar(tipo),
    // Complementos: aparte, después de una línea y el título "Complementos" en el menú
    // Save The Date en todos los modelos (la del diseño, si el modelo la tiene; si no, las con foto)
    // README (ronda 30): sin tarjeta Save The Date del evento (egreso, Navidad…), solo las a medida como complemento
    ...(producto === 'invitacion' ? [tarjetasDe('std', m, tipo) ? { ...pasoTarjeta('std', m, tipo, stdOpc), separado: true } : { ...pasoTarjetaMedida(tipo, stdOpc), separado: true }] : []),
    // Diseño a medida o empresas: sin cambio de diseño ni agradecimiento; la Save The Date solo a medida
    ...(producto === 'a-medida' ? [{ ...pasoTarjetaMedida(tipo, stdOpc), separado: true }] : [pasoDiseno(m)]),
    pasoIdiomaAdicional(base, datos),
    ...(producto === 'invitacion' && tarjetasDe('agradecimiento', m, tipo) ? [pasoTarjeta('agradecimiento', m, tipo)] : []),
  ];
  // README (ronda 29): el diseño a medida, una vez enviado al equipo, no se modifica hasta que el diseño esté listo
  const bloqueada = producto === 'a-medida' && medidaBloqueada(datos);
  const cerrada = (publicada && edicionCerrada(datos)) || bloqueada;
  // README (ronda 93): la Save The Date a medida (complemento) ya enviada: el paso muestra solo el aviso (espera, aprobada,
  // lista con la entrega y WhatsApp) hasta que la administración lo vuelva a abrir (std.medida.abierta)
  if (datos.std?.medida?.enviado && !datos.std?.medida?.abierta && !admin) {
    const p = pasos.find((x) => x?.id === 'std');
    if (p) { p.bloqueado = true; p.campos = p.campos.filter((c) => c.tipo === 'medidaStd').map((c) => ({ ...c, si: undefined })); }
  }
  if (empresa) paraEmpresa(pasos, { albumIncluido });
  // README (ronda 91): corporativo con sus campos y sin lo de bodas; a medida (y corporativo) siempre es Deluxe: sin planes
  if (tipo === 'empresarial') paraCorporativo(pasos);
  if (producto === 'a-medida') { sinPlanes(pasos); paraMedida(pasos); if (!bloqueada && !admin && personalizacionBloqueada(datos)) cerrarPersonalizacion(pasos); }
  // README (ronda 29): el diseño a medida ya trae todo (Deluxe): sin insignias de plan
  return { producto, tipo, paquete, publicada, cerrada: cerrada && !admin, admin, ...(producto === 'a-medida' ? { sinNiveles: true } : {}),
    edicionOculta: bloqueada && !admin ? estadoMedida(datos.medida) : null, /* README (ronda 93): solo el mensaje, sin los campos */ pasos: anotar(pasos, { vinculo: !!datos?.vinculo?.albunear, modelo: m, gratis, disenoEnviado, publicada, cerrada, admin, fijos, ...(bloqueada ? { motivoCerrada: MOTIVO_ENVIADA } : {}) }) };
}
// README (ronda 87): eventos de empresas (Pro y Studio): el álbum QR solo con link propio (el de Albunear lo ofrece el
// profesional por su cuenta) y los textos de los complementos sin precios
// README (ronda 129): con el álbum QR incluido (evento Duo o cuenta Event Studio Duo, también en la demo) la sección dice que se
// configura en Administración, como en Deluxe
function paraEmpresa(pasos, { albumIncluido = false } = {}) {
  for (const p of pasos) {
    if (!p) continue;
    if (albumIncluido && p.id === 'album') {
      // README (ronda 130): el álbum y el Instagram Wall se siguen excluyendo (si uno se prende, el otro se apaga)
      if (p.id === 'album') p.campos = p.campos.filter((c) => !['album.url', 'nota.albumActivar'].includes(c.id)).map((c) => (c.id === 'nota.albumAlbunear' ? { ...c, si: undefined } : c));
      continue;
    }
    // README (ronda 89): sin el selector (con una sola opción no hay nada que elegir): solo el link del álbum
    if (p.id === 'album') p.campos = p.campos.filter((c) => !['nota.albumAlbunear', 'nota.albumActivar'].includes(c.id)).map((c) => (c.id === 'album.url' ? { ...c, si: undefined, placeholder: undefined, ayuda: undefined } : c));
    if (p.id === 'idiomaAdicional') p.campos = p.campos.map((c) => (c.id === 'nota.idiomas' ? { ...c, texto: 'Cada invitado ve la invitación en su idioma y puede cambiarlo desde el botón flotante. Los textos se traducen solos y se pueden ajustar.' } : c));
  }
}
// README (ronda 91): eventos corporativos. Nombre del evento o la empresa (uno solo), logo en portada y cierre (si hay
// logo va en lugar del texto), «Relato inicial o historia», sin regalos ni redes (no van en un evento de empresa)
function paraCorporativo(pasos) {
  // Solo las secciones que tiene la plantilla corporativa (sin regalos, redes ni anfitriones)
  for (let i = pasos.length - 1; i >= 0; i--) {
    const p = pasos[i];
    if (p && (['regalos', 'redes', 'testigos'].includes(p.id) || (p.seccion && !p.complemento && !['musica', ...SECCIONES_CORP].includes(p.seccion)))) pasos.splice(i, 1);
  }
  for (const p of pasos) {
    if (!p) continue;
    if (p.id === 'portada') {
      p.campos = p.campos.flatMap((c) => {
        if (c.id === 'nombres.a') return [{ ...c, etiqueta: 'Nombre del evento o de la empresa', max: 40, ancho: null, placeholder: 'Acme · Fiesta de fin de año' },
          { id: 'fotos.logo', tipo: 'foto', etiqueta: 'Logo (opcional)', sinRecorte: true, ayuda: 'Sube un PNG o WebP con fondo transparente (no JPG: se ve con un recuadro blanco alrededor). Con logo, la portada muestra el logo en lugar del nombre.' }];
        if (c.id === 'nombres.b') return [];
        if (c.id === 'nota.nombres') return [{ ...c, texto: 'Sin logo, en la portada se ve este nombre. Con logo, el nombre se usa en el título del link y al compartir.' }];
        if (c.id === 'textos.portada.subtitulo') return [{ ...c, ayuda: 'Por ejemplo "Te invitamos", "Fiesta de fin de año", "Lanzamiento"…' }];
        if (c.id === 'nota.portadaSinFoto') return [{ ...c, texto: 'Sin fotos ni video, la portada va con el color de fondo del diseño.' }];
        return [c];
      });
    }
    if (p.id === 'historia') p.titulo = 'Relato inicial o historia';
    if (p.id === 'pie') p.campos = [
      { id: 'fotos.logoPie', tipo: 'foto', etiqueta: 'Logo del cierre (opcional)', sinRecorte: true, ayuda: 'Sube un PNG o WebP con fondo transparente (no JPG: se ve con un recuadro blanco alrededor). Con logo, el cierre muestra el logo en lugar del título.' },
      { id: 'textos.pie.titulo', tipo: 'texto', etiqueta: 'Título del cierre', max: 40, base: 'pie.titulo', ayuda: 'Se ve cuando no hay logo.',
        desactivarSi: { campo: 'fotos.logoPie' }, motivo: 'Con logo en el cierre, el título no se muestra. Para usar el título, quita el logo.' }, // README (ronda 92)
      ...p.campos];
  }
}
// README (ronda 91): el diseño a medida y el corporativo traen todo (Deluxe): las ayudas no hablan de planes
function sinPlanes(pasos) {
  for (const p of pasos) {
    if (!p?.campos) continue;
    p.campos = p.campos.map((c) => (c.id === 'portada.cuenta' ? { ...c, ayuda: undefined, planGratis: undefined } : /\bplan(es)?\b/i.test(c.ayuda || '') ? { ...c, ayuda: undefined } : c));
  }
}
// README (ronda 92): a medida y corporativo. El título del relato se puede dejar vacío (no se muestra) y, con el relato
// apagado, el mensaje de bienvenida no tiene el límite de una frase corta
function paraMedida(pasos) {
  for (const p of pasos) {
    if (!p?.campos) continue;
    if (p.id === 'historia') p.campos = p.campos.map((c) => (c.id === 'textos.historia.titulo' ? { ...c, titulo: false, max: 60, ayuda: 'Si lo dejas vacío, el relato va sin título.' } : c)); // README (ronda 107): el «sin título» ya viene en todos
    p.campos = p.campos.map((c) => (c.id === 'textos.bienvenida.texto'
      ? { ...c, tipo: 'area', max: 1500, ayuda: 'El texto que va en lugar del relato (sin título). Con el relato prendido, va el relato.' } : c));
  }
}
const MOTIVO_ENVIADA = 'Ya enviaste tu proyecto al equipo de diseño: no se puede modificar. Si necesitas un cambio, escríbenos por WhatsApp.';
// Enviado al equipo y todavía sin el diseño listo
// README (ronda 93): desde que se envía queda cerrado (también aprobado y terminado) hasta que la administración
// lo vuelva a abrir desde la consola (medida.abierta)
// README (ronda 96): todo cerrado solo mientras se espera, se aprueba o se produce; con el diseño listo (y activo) se abre el
// panel menos la «personalización» (la idea del diseño), que abre la administración (medida.abierta)
export const medidaBloqueada = (datos) => !!datos.medida?.enviado && !datos.medida?.listo && !datos.medida?.abierta;
export const personalizacionBloqueada = (datos) => !!datos.medida?.enviado && !datos.medida?.abierta;
const AVISO_PERSONALIZACION = { id: 'medida.avisoPersonalizacion', tipo: 'avisoPersonalizacion', etiqueta: 'Personalización', sinEtiqueta: true };
// El paso «Ideas para el diseño» (brief) con solo el aviso para pedir cambios
function cerrarPersonalizacion(pasos) {
  const p = pasos.find((x) => x?.id === 'brief');
  if (p) { p.bloqueado = true; p.obligatoria = false; p.campos = [AVISO_PERSONALIZACION]; }
}
export const estadoMedida = (m = {}) => (m.listo ? 'listo' : m.aprobado ? 'aprobado' : 'enviado');
// El pedido de «Cambios de diseño» ya enviado (al publicar) y no reabierto
export const disenoBloqueado = (datos) => !!datos.diseno?.enviado && !datos.diseno?.abierta;
const AVISO_DISENO = { id: 'diseno.aviso', tipo: 'avisoDiseno', etiqueta: 'Cambios de diseño', sinEtiqueta: true };

// Condición "si" de un campo: { campo, es | no } · [todas] · { o: [alguna] }
export function cumple(s, datos) {
  if (Array.isArray(s)) return s.every((x) => cumple(x, datos));
  if (s.o) return s.o.some((x) => cumple(x, datos));
  const v = leer(datos, s.campo);
  if (s.vacio) return Array.isArray(v) ? !v.length : v == null || v === ''; // README (ronda 150)
  return s.es !== undefined ? v === s.es : s.no !== undefined ? (v ?? '') !== s.no : Array.isArray(v) ? v.length > 0 : !!v;
}

// ── Limpieza al guardar: solo lo que el esquema permite ───────────────
const leer = (o, ruta) => ruta.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function escribir(o, ruta, v) {
  const ks = ruta.split('.'); let x = o;
  ks.slice(0, -1).forEach((k) => { x = x[k] ??= {}; });
  x[ks.at(-1)] = v;
}
const URL_OK = /^(https?:\/\/|\/media\/)/i;
const POS_OK = /^\d{1,3}% \d{1,3}%$/;
const HEX = /^#[0-9a-f]{6}$/i;
const ZONAS_OK = new Set(ZONAS.map((z) => z.v));
const IDIOMAS_OK = new Set(IDIOMAS.map((x) => x.v));

function limpiarValor(c, v) {
  if (v == null || v === '') return undefined;
  switch (c.tipo) {
    case 'texto': case 'area': case 'slug': {
      let s = String(v).slice(0, c.max || 2000);
      if (c.tipo === 'slug') s = s.toLowerCase().replace(/[^a-z0-9-]/g, '').replace(/-+/g, '-');
      if (c.patron && !new RegExp(c.patron).test(s)) return undefined;
      return s;
    }
    case 'numero': case 'contador': { const n = Number(v); return Number.isFinite(n) ? Math.min(c.max ?? n, Math.max(c.min ?? n, n)) : undefined; }
    case 'switch': case 'revelar': case 'stdOpcion': return !!v; // README (ronda 175): stdOpcion = las obleas de la Save The Date
    case 'fecha': return /^\d{4}-\d{2}-\d{2}$/.test(v) ? v : undefined;
    case 'fechaHora': return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(v) ? v : undefined;
    case 'hora': return /^\d{2}:\d{2}$/.test(v) ? v : undefined;
    case 'color': return HEX.test(v) ? v : undefined;
    case 'url': case 'foto': case 'fotoCompartir': case 'mp3': case 'video': return URL_OK.test(v) ? String(v).slice(0, 500) : undefined;
    case 'zona': return ZONAS_OK.has(v) ? v : undefined;
    case 'idioma': return IDIOMAS_OK.has(v) ? v : undefined;
    case 'fuente': return c.valores.includes(v) ? v : undefined;
    case 'bandera': case 'disenoFoto': case 'disenoStd': return c.valores.some((o) => o.v === v) ? v : undefined;
    // Tarjeta editada sobre el diseño: textos con su corrimiento y tamaño, la foto y su encuadre.
    // La imagen generada (y el bloqueo) los pone solo el servidor al generarla.
    case 'tarjeta': {
      if (typeof v !== 'object') return undefined;
      const num = (x, a, b) => (Number.isFinite(Number(x)) ? Math.min(b, Math.max(a, Number(x))) : undefined);
      const textos = {};
      for (const [k, t] of Object.entries(v.textos || {}).slice(0, 24)) {
        if (!/^\w{1,20}$/.test(k) || typeof t !== 'object' || !t) continue;
        textos[k] = { ...(typeof t.texto === 'string' ? { texto: t.texto.slice(0, 600) } : {}), dx: num(t.dx, -1200, 1200) || 0, dy: num(t.dy, -1500, 1500) || 0, escala: num(t.escala, 0.3, 3) || 1 };
      }
      const opcionales = Object.fromEntries(Object.entries(v.opcionales || {}).filter(([k]) => /^\w{1,20}$/.test(k)).slice(0, 6).map(([k, x]) => [k, !!x]));
      // Lo que se cambió en los campos de la tarjeta (nombres, fecha y hora)
      const d = v.datos && typeof v.datos === 'object' ? v.datos : {};
      const datosT = { ...(typeof d.a === 'string' ? { a: d.a.slice(0, 20) } : {}), ...(typeof d.b === 'string' ? { b: d.b.slice(0, 20) } : {}),
        ...(/^\d{4}-\d{2}-\d{2}$/.test(d.fecha || '') ? { fecha: d.fecha } : {}), ...(/^(\d{2}:\d{2})?$/.test(d.hora ?? 'x') ? { hora: d.hora } : {}) };
      return { textos, extra: !!v.extra, opcionales, datos: datosT, ...(URL_OK.test(v.foto || '') ? { foto: String(v.foto).slice(0, 500) } : {}),
        ...(POS_OK.test(v.fotoPos || '') ? { fotoPos: v.fotoPos } : {}), ...(num(v.fotoZoom, 1, 4) ? { fotoZoom: num(v.fotoZoom, 1, 4) } : {}) };
    }
    // Paleta: los 4 colores del diseño (vacío = ese color se quitó)
    case 'paleta': return [].concat(v).slice(0, 4).map((x) => (HEX.test(x || '') ? x.toLowerCase() : ''));
    case 'colores': return [].concat(v).filter((x) => HEX.test(x || '')).slice(0, c.max || 4).map((x) => x.toLowerCase());
    case 'opciones': {
      const ok = new Set(c.valores.map((x) => x.v));
      return c.multiple ? [].concat(v).filter((x) => ok.has(x)) : (ok.has(v) ? v : undefined);
    }
    case 'fotos': return [].concat(v).slice(0, c.max || 12).map((f) => (typeof f === 'string' ? { url: f } : f))
      .filter((f) => URL_OK.test(f?.url || '')).map((f) => ({ url: f.url, ...(POS_OK.test(f.pos || '') ? { pos: f.pos } : {}), ...((c.dosEncuadres || c.portada) && POS_OK.test(f.posPc || '') ? { posPc: f.posPc } : {}), ...((c.zoom || c.portada) && Number(f.zoom) > 1 && Number(f.zoom) <= 3 ? { zoom: Math.round(f.zoom * 100) / 100 } : {}), ...(c.portada && Number(f.zoomPc) > 1 && Number(f.zoomPc) <= 3 ? { zoomPc: Math.round(f.zoomPc * 100) / 100 } : {}) }));
    case 'lista': return [].concat(v).slice(0, c.max || 10).map((item) => {
      const limpio = {};
      for (const sc of c.campos) {
        const x = limpiarValor(sc, item?.[sc.id]); if (x !== undefined) limpio[sc.id] = x;
        if (sc.encuadre && POS_OK.test(item?.[`${sc.id}Pos`] || '')) limpio[`${sc.id}Pos`] = item[`${sc.id}Pos`];
        const zoom = Number(item?.[`${sc.id}Zoom`]);
        if (sc.zoom && zoom > 1 && zoom <= 3) limpio[`${sc.id}Zoom`] = Math.round(zoom * 100) / 100;
      }
      return limpio;
    }).filter((x) => Object.keys(x).some((k) => k !== 'id')); // README (ronda 166): una fila con solo su id está vacía
    default: return undefined;
  }
}

export function limpiarDatos(esquema, datos, previos = {}) {
  const salida = structuredClone(previos);
  for (const paso of esquema.pasos) {
    if (paso.seccion) {
      const on = leer(datos, `secciones.${paso.seccion}`);
      if (on !== undefined) escribir(salida, `secciones.${paso.seccion}`, !!on);
    }
    if (paso.interruptor) {
      const on = leer(datos, paso.interruptor);
      if (on !== undefined) escribir(salida, paso.interruptor, !!on);
    }
    for (const c of paso.campos) {
      if (c.cerrado || ['invitados', 'nota', 'vistaCompartir', 'ejemploAcceso', 'linkGrupo', 'crearStd', 'stdVinculado'].includes(c.tipo)) continue;
      const v = leer(datos, c.id);
      if (['foto', 'fotoCompartir'].includes(c.tipo) && c.encuadre) {
        const pos = leer(datos, `${c.id}Pos`);
        if (pos !== undefined) escribir(salida, `${c.id}Pos`, POS_OK.test(pos || '') ? pos : undefined);
      }
      // README (ronda 66): zoom de la foto (1 a 3)
      if (c.tipo === 'foto' && c.zoom) {
        const z = leer(datos, `${c.id}Zoom`);
        if (z !== undefined) escribir(salida, `${c.id}Zoom`, Number(z) > 1 && Number(z) <= 3 ? Math.round(z * 100) / 100 : undefined);
      }
      if (v === undefined) continue;
      escribir(salida, c.id, limpiarValor(c, v));
    }
  }
  // README (ronda 146): marca de la Save The Date que se prendió sola con lo Premium (para apagarla si deja de haberlo)
  if (typeof leer(datos, 'std.auto') === 'boolean') escribir(salida, 'std.auto', leer(datos, 'std.auto'));
  // README (ronda 179): «Mostrar número de mesa» (casilla de la lista de invitados)
  if (typeof leer(datos, 'acceso.verMesa') === 'boolean') escribir(salida, 'acceso.verMesa', leer(datos, 'acceso.verMesa'));
  // Fecha y hora van en campos separados; el resto del sistema (calendarios, cuenta
  // regresiva, vencimiento del plan gratis) lee "inicio" = AAAA-MM-DDTHH:MM
  for (const p of ['ceremonia', 'celebracion']) {
    const l = salida[p];
    if (l?.fecha) l.inicio = l.hora ? `${l.fecha}T${l.hora}` : l.fecha;
    else if (l && 'fecha' in l) delete l.inicio;
    if (l) delete l.fin; // la duración sale del tipo de evento
  }
  // Un panel viejo (abierto antes del cambio) manda modo/lista/pinPorInvitado: se traduce a la opción
  if (datos.acceso && !TIPOS_ACCESO.includes(datos.acceso.tipo) && ('modo' in datos.acceso || 'lista' in datos.acceso)) {
    salida.acceso = { ...(salida.acceso || {}), tipo: tipoAcceso({ ...datos.acceso, tipo: undefined }) };
  }
  aplicarTipoAcceso(salida);
  return salida;
}

export function faltantes(esquema, datos) {
  const visibles = (c) => !c.si || cumple(c.si, datos);
  // README (ronda 166): en las listas, una fila sin nada escrito no cuenta
  const vacio = (id) => { const v = leer(datos, id); return v == null || v === '' || (Array.isArray(v) && !v.filter((x) => x && (typeof x !== 'object' || Object.entries(x).some(([k, y]) => k !== 'id' && y != null && y !== ''))).length); };
  return esquema.pasos.flatMap((p) => (!seccionActiva(p, datos) ? [] : p.campos.filter((c) => c.requerido && visibles(c) && !c.cerrado && vacio(c.id) && !(c.requeridoO && !vacio(c.requeridoO)))
    .map((c) => ({ paso: p.id, campo: c.id, etiqueta: c.etiquetaFalta || c.etiqueta }))));
}
