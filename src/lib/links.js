// README (ronda 161) · Links cortos de las invitaciones: amoinvitar.com/juana-y-pedro, amoinvitar.com/martina-15,
// amoinvitar.com/juan-40 (también en el dominio propio de un profesional). Las ya publicadas antes siguen con /<tipo>/<link>.
//   · Toda invitación que todavía no se publicó usa el link corto; al publicarse queda marcada (datos.linkCorto = true) para siempre.
//   · El link es único entre todas las invitaciones (de cualquier tipo) y no puede ser un nombre reservado (web, app, sistema viejo).
//   · Propuesta: dos nombres con el «y» del idioma (y, and, e, et, und, en); una persona, el nombre y el evento en una palabra corta
//     del idioma (15, bautizo, comunion…); en los cumpleaños, la edad si está en la portada. Ocupado: con el año, después -2, -3…
import { todosLosSlugsWeb } from '../sitio/slugs.js';
import { paisDeZona } from '../textos/regional.js';

export const aSlug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, ' ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// ¿Esta invitación usa el link corto?
export const linkCorto = (ev) => !!ev && (ev.datos?.linkCorto === true || (ev.estado !== 'publicado' && ev.datos?.linkCorto !== false));
// Dirección de la invitación (sin el dominio)
export const rutaInv = (ev, slug = ev?.slug) => (slug ? (linkCorto(ev) ? `/${slug}` : `/${ev.tipo}/${slug}`) : null);
// Lo mismo desde una fila de la base (tipo, slug, estado, datos en texto o ya leídos)
export const rutaDeFila = (f) => {
  if (!f?.slug) return null;
  let d = f.datos;
  if (typeof d === 'string') { try { d = JSON.parse(d); } catch { d = {}; } }
  return rutaInv({ tipo: f.tipo, slug: f.slug, estado: f.estado, datos: d || {} });
};

const CONECTOR = { es: 'y', ca: 'i', en: 'and', pt: 'e', fr: 'et', it: 'e', de: 'und', nl: 'en' };
// [es, en, pt, fr, it, de, nl]
const PALABRA = {
  15: ['15', '15', '15', '15', '15', '15', '15'],
  bautismo: ['bautismo', 'baptism', 'batizado', 'bapteme', 'battesimo', 'taufe', 'doop'],
  comunion: ['comunion', 'communion', 'comunhao', 'communion', 'comunione', 'kommunion', 'communie'],
  cumple: ['cumple', 'birthday', 'aniversario', 'anniversaire', 'compleanno', 'geburtstag', 'verjaardag'],
  graduacion: ['graduacion', 'grad', 'formatura', 'diplome', 'laurea', 'abschluss', 'diploma'],
  babyshower: ['babyshower', 'babyshower', 'cha-de-bebe', 'babyshower', 'babyshower', 'babyparty', 'babyshower'],
  navidad: ['navidad', 'christmas', 'natal', 'noel', 'natale', 'weihnachten', 'kerst'],
};
const COL = { es: 0, ca: 0, en: 1, pt: 2, fr: 3, it: 4, de: 5, nl: 6 };
// La palabra depende del idioma y, dentro del mismo idioma, del país del evento (zona horaria): México, España, Reino Unido, Portugal
function palabra(tipo, variante, datos) {
  const v = String(variante || 'es').toLowerCase(), lang = v.split('-')[0];
  const pais = String(paisDeZona(datos?.zonaHoraria) || '').toUpperCase();
  const grupo = tipo === 'infantil' ? 'cumple' : tipo === 'revelacion' ? 'babyshower' : tipo;
  if (grupo === '15') return lang === 'es' && pais === 'MX' ? 'xv' : datos?.sweet16 ? 'sweet16' : '15';
  if (grupo === 'cumple') {
    // La edad, si está en la portada («2 Años», «Mis 40», «40 años»)
    const t = datos?.textos?.portada || {};
    const edad = /(?:^|\D)(\d{1,3})(?!\d)/.exec(`${t.detalle || ''} ${t.subtitulo || ''}`);
    if (edad && +edad[1] > 0 && +edad[1] < 130) return edad[1];
  }
  if (grupo === 'bautismo' && lang === 'es') return v === 'es-es' || pais === 'ES' || datos?.bautizo ? 'bautizo' : 'bautismo';
  if (grupo === 'bautismo' && lang === 'en' && ['GB', 'IE'].includes(pais)) return 'christening';
  if (grupo === 'graduacion' && lang === 'pt' && pais === 'PT') return 'graduacao';
  if (grupo === 'babyshower' && lang === 'pt' && pais === 'PT') return 'babyshower';
  const fila = PALABRA[grupo];
  return fila ? fila[COL[lang] ?? 0] : '';
}

// Las propuestas para esta invitación, de la mejor a la menos buena (sin mirar si están libres)
export function propuestas(ev) {
  const d = ev.datos || {}, n = d.nombres || {};
  const v = String(d.variante || 'es').toLowerCase(), con = CONECTOR[v.split('-')[0]] || 'y';
  const A = aSlug(n.a), B = aSlug(n.b);
  const anio = String(d.celebracion?.fecha || d.ceremonia?.fecha || d.std?.fecha || '').slice(0, 4);
  let base;
  if (ev.tipo === 'empresarial') base = A; // corporativo: el nombre del evento o de la empresa
  else if (A && B) base = `${A}-${con}-${B}`;
  else { const w = palabra(ev.tipo, v, d); base = [A, w].filter(Boolean).join('-'); }
  if (!base) return [];
  const lista = [base, /^\d{4}$/.test(anio) && `${base}-${anio}`, A && B && `${B}-${con}-${A}`];
  for (let i = 2; i <= 9; i++) lista.push(`${base}-${i}`);
  return [...new Set(lista.filter((x) => x && x.length >= 3).map((x) => x.slice(0, 40).replace(/-+$/, '')))];
}

// Nombres que no puede tener un link corto: la web (en todos los idiomas), las rutas de la app y lo que había en la raíz del
// sitio viejo. Con menos de 3 letras tampoco (carpetas de país).
const RUTAS = ['a', 'acceso', 'admin', 'album', 'album-recursos', 'api', 'auth', 'ayuda', 'baja', 'comun', 'demo', 'empresa', 'empresa-demos', 'entrar',
  'factura', 'lore', 'media', 'medida', 'mesa', 'mesas', 'mi-cuenta', 'momentos', 'muestrario', 'pagar', 'panel', 'propio', 'puerta', 'recuerdo', 'sitio', 'std',
  'tienda', 'vista', 'web', 'info', 'ideas', 'sitemap', 'robots', 'favicon', 'index', 'en',
  'modelos', 'sitio', 'lore', 'moments', 'slideshow', 'pantalla', // README (ronda 163): rutas de los álbumes de Albunear
  'empresa-demos', 'muestrario', 'checkin', 'agendar', 'wp-admin', 'wp-login', 'login', 'admin-ajax', 'well-known',
  // sistema viejo (carpetas y páginas de la raíz)
  '15', 'apps-script', 'bautismo', 'boda', 'bodas', 'comunion', 'contacto', 'crear-invitacion', 'css', 'cumple', 'email', 'empresarial', 'error', 'evento',
  'eventos', 'fonts', 'graduacion', 'iconos', 'images', 'img', 'infantiles', 'js', 'mi-bauti', 'mi-comuion', 'mi-cumple', 'mi-graduacion', 'mis15',
  'nuevos-bautismo', 'nuevos-comunion', 'nuevos-cumple', 'precios', 'save-the-date', 'birthday', 'store', 'tienda-vieja'];
let RESERVADOS = null;
export function reservado(slug) {
  if (!RESERVADOS) RESERVADOS = new Set([...RUTAS, ...todosLosSlugsWeb()]);
  return String(slug || '').length < 3 || RESERVADOS.has(slug) || /^(crear-invitacion|invitacion|invitation|convite|invito|einladung|uitnodiging|create-invitation|criar-convite|creer-invitation|crea-invito|einladung-erstellen|uitnodiging-maken)-|^ev[-_]/.test(slug);
}
