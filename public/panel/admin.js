// Administración de la invitación: resumen, envío, respuestas, mensajes, canciones, mesas y álbum.
// Antes de publicar se ve como una vista previa (explica qué va a aparecer); una vez publicada,
// el panel abre aquí primero. Los textos de los mensajes de WhatsApp y los asientos por mesa se
// guardan en el evento (datos.admin) con POST /admin.

import { crearPlano } from '/comun/mesas/plano.js?v=185d';
import { editorEstilo } from '/comun/mesas/estilo-editor.js?v=185d'; // README (ronda 185): Mesas → Estilo
import { dibujarTarjetaQR } from '/comun/mesas/tarjeta-qr.js?v=185d'; // README (ronda 185): Mesas → Busca tu mesa // README (ronda 185): el plano del organizador de mesas
import { icono as iconoMesas } from '/comun/mesas/iconos.js?v=185';

let ctx = null;           // { S, datos, api, el, aviso, guardarInvitados }
let respuestas = null;    // las del servidor (más nuevas primero)
let regalosRecibidos = null; // README (ronda 166): avisos de «Ya hice mi regalo»
let seccion = 'resumen';
let reloj = null;

// README (ronda 98): frases con datos («Recordar a {nombre}»): se traduce la plantilla al idioma del panel y después se
// ponen los datos (el traductor del panel solo reconoce textos fijos). {link}, {pin}… que no estén en v quedan tal cual.
const tr = (t, v = {}) => String(window.AI_REGIONAL?.traduce ? window.AI_REGIONAL.traduce(t) : t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));
// Idioma del panel para fechas y archivos (es-ar → es, en-gb → en-GB)
const idiomaPanel = () => { const c = window.AI_REGIONAL?.clave?.() || 'es'; return /^es/.test(c) ? 'es' : c.replace(/-(\w+)$/, (m, x) => `-${x.toUpperCase()}`); };

const SECCIONES = [
  ['resumen', 'Resumen'], ['invitados', 'Invitados'], ['enviar', 'Enviar'], ['respuestas', 'Respuestas'], ['recordatorios', 'Recordatorios'], ['mensajes', 'Mensajes'], ['regalos', 'Regalos recibidos'],
  ['canciones', 'Canciones'], ['mesas', 'Mesas'], ['llegadas', 'Control de acceso'], ['album', 'Álbum QR'], ['accesos', 'Permisos'], ['recuerdo', 'Recuerdo'], // README (ronda 172): Recordatorios aparte; Accesos → Permisos
];
// README (ronda 174): en el menú lateral, el nombre largo; y el título de adentro de «Invitados»
const LARGO = { enviar: 'Enviar invitación' };
const TITULO = { invitados: 'Lista de invitados' };

// ── Datos de la invitación ──
const link = () => `${ctx.S.empresa?.host ? `https://${ctx.S.empresa.host}` : location.origin}/${ctx.S.evento.linkCorto ? '' : `${ctx.S.evento.tipo}/`}${ctx.datos.slug || ctx.S.evento.slug || ''}`; // README (ronda 161): link corto // README (ronda 89): con el dominio propio (Studio)
const linkDe = (i) => `${link()}?inv=${encodeURIComponent(i.codigo)}`;
const publicada = () => ctx.S.evento.estado === 'publicado';
// "Ver la invitación" del dueño: entra aunque sea de lista cerrada o con PIN
const claveUrl = () => ctx.clave || new URLSearchParams(location.search).get('k') || '';
const linkDueno = (i = null) => {
  const q = new URLSearchParams(); if (claveUrl()) q.set('k', claveUrl()); if (i?.codigo) q.set('inv', i.codigo);
  return `${location.origin}/acceso/${ctx.S.evento.id}/dueno${q.toString() ? `?${q}` : ''}`;
};
const editarLista = () => ctx.editarLista?.();
const conLista = () => !!(ctx.datos.acceso?.lista || ctx.datos.acceso?.modo === 'codigo' || (ctx.datos.acceso?.modo === 'pin' && ctx.datos.acceso?.pinPorInvitado));
const pinTodos = () => (ctx.datos.acceso?.modo === 'pin' && !ctx.datos.acceso?.pinPorInvitado ? ctx.datos.acceso?.pin : '');
const pinDe = (i) => (ctx.datos.acceso?.modo === 'pin' ? (ctx.datos.acceso?.pinPorInvitado ? i.pin : ctx.datos.acceso?.pin) : '');
const nombres = () => [ctx.datos.nombres?.a, ctx.datos.nombres?.b].filter(Boolean).join(' & ');
const plural = () => !!ctx.datos.nombres?.b;
// README (ronda 97): fecha y hora en la zona horaria que eligió el cliente → instante exacto (el mismo para todos)
const zona = () => ctx.datos.zonaHoraria || 'Europe/Madrid';
const enZona = (fecha, hora = '00:00') => {
  const [a, m, d] = fecha.split('-').map(Number), [hh, mm] = hora.split(':').map(Number);
  const local = Date.UTC(a, m - 1, d, hh || 0, mm || 0);
  const pared = (ms) => { try { const f = new Intl.DateTimeFormat('en-US', { timeZone: zona(), hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' }).formatToParts(new Date(ms)).reduce((o, x) => ((o[x.type] = x.value), o), {}); return Date.UTC(+f.year, +f.month - 1, +f.day, +f.hour, +f.minute); } catch { return ms; } };
  let t = local - (pared(local) - local); t = local - (pared(t) - t);
  return new Date(t);
};
// README (ronda 97): con ceremonia aparte, la cuenta va hasta la ceremonia (como en la invitación); si no, hasta la fiesta
const lugarEvento = () => {
  const cer = ctx.datos.ceremonia || {}, cel = ctx.datos.celebracion || {};
  const sep = (cer.modo || 'mismo-lugar') === 'separada' && (cer.fecha || cer.inicio);
  const l = sep ? cer : cel;
  const f = l.fecha || String(l.inicio || '').slice(0, 10) || (sep ? '' : cer.fecha) || ctx.datos.fecha || '';
  return f ? { fecha: f, hora: l.hora || String(l.inicio || '').slice(11, 16) || '00:00' } : null;
};
const inicioEvento = () => { const l = lugarEvento(); return l ? enZona(l.fecha, l.hora) : null; };
const fechaTexto = (iso) => (iso ? iso.split('-').reverse().join('/') : '');
const cierre = () => ctx.datos.rsvp?.cierre || '';
// README (ronda 78): hasta cuándo se espera respuesta: la fecha límite si es antes del evento; si no hay (o es el mismo día), el día del evento
const diaEvento = () => lugarEvento()?.fecha || '';
// Hoy en la zona del evento (no en la de la compu de quien mira)
const hoyISO = () => { try { return new Intl.DateTimeFormat('en-CA', { timeZone: zona(), year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); } catch { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; } };
// Fin del día límite (las confirmaciones se reciben hasta las 23:59 de ese día, en la zona del evento)
const finCierre = () => { const c = cierre(); if (!c) return null; const d = new Date(`${c}T12:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return enZona(d.toISOString().slice(0, 10)); };
const vencioPlazo = () => { const c = cierre(), e = diaEvento(); if (c && (!e || c < e)) return hoyISO() > c; return !!e && hoyISO() >= e; };
const plazoTexto = () => { const c = cierre(), e = diaEvento(); return c && (!e || c < e) ? tr('la fecha límite ({fecha})', { fecha: fechaTexto(c) }) : tr('el día del evento'); };
const fechaHora = (iso) => new Date(iso).toLocaleString(idiomaPanel(), { day: '2-digit', month: '2-digit', year: '2-digit', hour: '2-digit', minute: '2-digit' });
const admin = () => ctx.datos.admin || {};

// Textos base de WhatsApp (se pueden cambiar y quedan guardados)
// README (ronda 91): eventos de empresa: invitación formal, sin «¡Quiero celebrar contigo!»
const corp = () => ctx.S.evento.tipo === 'empresarial';
// README (ronda 98): en el idioma del panel (cada línea fija por separado, para que se pueda traducir)
const lineas = (...xs) => xs.filter((x) => x != null && x !== '').join('\n');
const limite = () => (cierre() ? tr('(Fecha límite para confirmar: {cierre})') : '');
// README (ronda 172): el texto base va en párrafos separados por una línea en blanco (cada párrafo, sus líneas)
const parrafos = (...ps) => ps.map((p) => (Array.isArray(p) ? lineas(...p) : lineas(p))).filter(Boolean).join('\n\n');
// README (ronda 172): saludo, link y PIN en renglones propios, sin la fecha límite (igual con o sin lista de invitados)
// README (ronda 176): el saludo según el tipo de evento (antes, con dos nombres siempre decía «Nos casamos»)
const SALUDO_WA = {
  boda: ['¡Nos casamos y queremos celebrar contigo! 💍', 'Te invitamos cordialmente a nuestra boda.'],
  15: ['¡Cumplo 15 años y quiero celebrar contigo! ✨', 'Te invito cordialmente a mi fiesta de quince.'],
  cumple: ['¡Cumplo años y quiero celebrar contigo! 🎉', 'Te invito cordialmente a mi cumpleaños.'],
  infantil: ['¡Cumplo años y quiero celebrar contigo! 🎈', 'Te invito a mi fiesta de cumpleaños.'],
  bautismo: ['¡Me bautizo y quiero celebrar contigo! 🕊️', 'Te invito cordialmente a mi bautismo.'],
  comunion: ['¡Tomo mi primera comunión y quiero celebrar contigo! 🕊️', 'Te invito cordialmente a mi primera comunión.'],
  graduacion: ['¡Me gradúo y quiero celebrar contigo! 🎓', 'Te invito cordialmente a mi fiesta de graduación.'],
  babyshower: ['¡Se viene el bebé y queremos celebrar contigo! 🍼', 'Te invitamos cordialmente a nuestro baby shower.'],
  revelacion: ['¡Queremos descubrir contigo si es niño o niña! 🎈', 'Te invitamos cordialmente a nuestra revelación.'],
};
// En plural («Te invitamos», «Te recordamos»): boda, baby shower, revelación, empresa o con dos nombres
const nos = () => corp() || plural() || ['boda', 'babyshower', 'revelacion'].includes(ctx.S.evento.tipo);
const saludoWa = () => {
  if (corp()) return tr('¡Te invitamos a nuestro evento! ✨');
  const f = SALUDO_WA[ctx.S.evento.tipo];
  if (!f) return plural() ? `${tr('¡Queremos celebrar contigo! 🎉')}` : tr('¡Quiero celebrar contigo! 🎉');
  const seg = ctx.S.evento.tipo === 'bautismo' && ctx.datos.bautizo ? f[1].replace('bautismo', 'bautizo') : f[1];
  return `${tr(f[0])} ${tr(seg)}`;
};
const despedidaWa = () => (corp() ? tr('¡Te esperamos!') : nos() ? tr('¡Esperamos que nos puedas acompañar!') : tr('¡Espero que me puedas acompañar!'));
// README (ronda 176): el link va en la misma línea que la frase; saludo y frase juntos, sin renglón en blanco en el medio
const TEXTO_WA = () => parrafos(saludoWa(), `${nos() ? tr('Ingresa a la invitación digital para ver todos los detalles y confirmar tu asistencia:') : tr('Ingresa a mi invitación digital para ver todos los detalles y confirmar tu asistencia:')} {link}`,
  '{pin}', [despedidaWa(), '{nombres}']);
const TEXTO_WA_LISTA = () => parrafos([tr('¡Hola {invitado}!'), saludoWa()], `${tr('En tu invitación personal están todos los detalles y puedes confirmar tu asistencia:')} {link}`, '{pin}', [despedidaWa(), '{nombres}']);
// README (ronda 172): con un solo festejado, «Te recuerdo»
const TEXTO_RECORDATORIO = () => parrafos([`${tr('¡Hola {invitado}!')} 😊`, `${nos() ? tr('Te recordamos que todavía no confirmaste tu asistencia. Puedes hacerlo aquí:') : tr('Te recuerdo que todavía no confirmaste tu asistencia. Puedes hacerlo aquí:')} {link}`], '{pin}', [tr('¡Gracias!'), '{nombres}']);
// README (ronda 172): las variables se ven en el idioma del panel ({guest}, {convidado}…) y se guardan en español
const VARS_IDIOMA = { en: { invitado: 'guest', cierre: 'deadline', nombres: 'names' }, pt: { invitado: 'convidado', cierre: 'prazo', nombres: 'nomes' },
  fr: { invitado: 'invite', cierre: 'date', nombres: 'noms' }, it: { invitado: 'invitato', cierre: 'scadenza', nombres: 'nomi' },
  de: { invitado: 'gast', cierre: 'frist', nombres: 'namen' }, nl: { invitado: 'gast', cierre: 'deadline', nombres: 'namen' } };
const varsPanel = () => VARS_IDIOMA[idiomaPanel().slice(0, 2)] || {};
const aVarsLocales = (t) => String(t || '').replace(/\{(invitado|cierre|nombres)\}/g, (x, k) => (varsPanel()[k] ? `{${varsPanel()[k]}}` : x));
const aVarsBase = (t) => { let r = String(t || ''); for (const m of Object.values(VARS_IDIOMA)) for (const [k, v] of Object.entries(m)) r = r.replace(new RegExp(`\\{${v}\\}`, 'gi'), `{${k}}`); return r; };
const varsAyuda = () => Object.fromEntries(['invitado', 'link', 'pin', 'cierre', 'nombres'].map((k) => [k, `{${varsPanel()[k] || k}}`]));
// Si hay PIN y el texto (cambiado a mano) no tiene {pin}, el PIN va igual, debajo del link. README (ronda 172): el PIN en su
// propio renglón («PIN: 1234»); sin PIN, ese renglón no queda vacío
const armarTexto = (plantilla, i = null) => {
  let t = aVarsBase(plantilla);
  if (!/\{pin\}/.test(t)) t = t.replace('{link}', '{link}\n\n{pin}');
  t = t.replace(/\{link\}\{pin\}/g, '{link}\n\n{pin}');
  const pin = i ? pinDe(i) : pinTodos();
  t = t.replace(/\{link\}/g, i ? linkDe(i) : link()).replace(/\{nombres\}/g, nombres()).replace(/\{cierre\}/g, fechaTexto(cierre()))
    .replace(/\{invitado\}/g, i ? (i.integrantes ? String(i.nombre || '') : String(i.nombre || '').split(' ')[0]) : '').replace(/\{pin\}/g, pin ? `PIN: ${pin}` : '');
  return t.replace(/[ \t]+\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim();
};
// Con teléfono (con código de país) el WhatsApp sale directo a su número; sin teléfono, se elige el contacto
const wa = (texto, tel = '') => {
  const n = String(tel || '').replace(/^00/, '').replace(/\D/g, '');
  return `https://wa.me/${n.length >= 8 ? n : ''}?text=${encodeURIComponent(texto)}`;
};

async function guardarAdmin(cambios) {
  ctx.datos.admin = { ...admin(), ...cambios };
  try { await ctx.api('/admin', { method: 'POST', body: JSON.stringify(ctx.datos.admin) }); } catch (e) { ctx.aviso(e.message, true); }
}

// ── Respuestas: la última de cada invitado ──
function ultimas() {
  const vistas = new Map();
  for (const x of (respuestas || []).filter((r) => r.tipo === 'rsvp')) {
    const k = x.datos.inv && !String(x.datos.inv).startsWith('inv-') ? x.datos.inv : `${x.datos.nombre}|${x.creado}`;
    if (!vistas.has(k)) vistas.set(k, x);
  }
  return [...vistas.values()];
}
const acompDe = (d) => (d.acompanantes && !/^no$/i.test(d.acompanantes) ? String(d.acompanantes).split(',').map((x) => x.trim()).filter(Boolean) : []);
const separar = (x) => String(x || '').split(',').map((n) => n.trim()).filter(Boolean);
// Quiénes van según su respuesta (familias: los integrantes que marcaron "Va", más los pases extra)
const genteDe = (d) => (d.asiste !== 'Si' ? [] : d.asisten ? [...separar(d.asisten), ...acompDe(d)] : [d.nombre || '—', ...acompDe(d)]);
const cuantos = (d) => (d.asiste !== 'Si' ? 0 : /^\d+$/.test(String(d.personas || '')) ? Number(d.personas) : genteDe(d).length);
const ninosDe = (d) => (/^\d+$/.test(String(d.ninos || '').trim()) ? Number(d.ninos) : 0);
function estadisticas() {
  const filas = ultimas();
  const van = filas.filter((x) => x.datos.asiste === 'Si'), noVan = filas.filter((x) => x.datos.asiste === 'No');
  const personas = van.reduce((s, x) => s + cuantos(x.datos), 0);
  const ninos = van.reduce((s, x) => s + ninosDe(x.datos), 0);
  const respondieron = new Set(filas.map((x) => x.datos.inv));
  const lista = ctx.S.invitados || [];
  const sinResponder = conLista() ? lista.filter((i) => !respondieron.has(i.codigo)) : [];
  return { filas, van, noVan, personas, ninos, sinResponder, lista };
}

// ── Piezas ──
const tarjeta = (titulo, ...hijos) => ctx.el('section', { class: 'ad-tarjeta' }, titulo ? ctx.el('h2', {}, titulo) : null, ...hijos);
// Íconos finos para los botones, elegidos por el texto (pocos, para no cargar)
const SVG = (d) => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${d}</svg>`;
const ICONOS = [
  [/^Ver\b|^Ver la/, SVG('<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>')],
  [/WhatsApp|^Recordar|^Enviar a|^Enviar…|^Solo a los|^Volver a enviar/, () => ctx.iconoWa || SVG('<path d="M21 11.5a8.4 8.4 0 0 1-12.4 7.4L3 21l2.1-5.4A8.4 8.4 0 1 1 21 11.5Z"/>')],
  // README (ronda 173): íconos para los botones que no tenían
  [/^Enviar/, SVG('<path d="M22 2 11 13M22 2l-7 20-4-9-9-4 20-7Z"/>')],
  [/^Compartir/, SVG('<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="m8.6 13.5 6.8 4M15.4 6.5l-6.8 4"/>')],
  [/^Administrar/, SVG('<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>')],
  [/^Activar/, SVG('<path d="M12 2v10M18.4 6.6a9 9 0 1 1-12.8 0"/>')],
  [/^Ir a pagar|^Pagar/, SVG('<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>')],
  [/^Quitar|^Borrar/, SVG('<path d="M3 6h18M8 6V4h8v2M6 6l1 15h10l1-15"/>')],
  [/Libro de mensajes|^Imprimir/, SVG('<path d="M6 9V3h12v6M6 18H4v-7h16v7h-2M8 14h8v7H8z"/>')],
  [/^Conoc|^Otra opción|^Spotify/, SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>')],
  [/^Copiar/, SVG('<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15V5a2 2 0 0 1 2-2h10"/>')],
  [/QR/, SVG('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3M21 14v7h-4M14 21h.01"/>')],
  [/^Actualizar/, SVG('<path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/>')], // README (ronda 185)
  [/^Excel|^PDF|^Descargar|^Exportar/, SVG('<path d="M12 3v12M7 10l5 5 5-5M5 21h14"/>')],
  [/^Cambiar ajuste/, SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z"/>')],
  [/^Editar/, SVG('<path d="M4 20h4L19 9l-4-4L4 16v4ZM14 6l4 4"/>')],
  [/^Dar acceso/, SVG('<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M19 8v6M16 11h6"/>')],
  [/^Abrir|^Crear el álbum/, SVG('<path d="M14 4h6v6M20 4l-9 9M18 14v6H4V6h6"/>')],
];
// README (ronda 173): con `seccion`, el ícono de esa pestaña (como en el Resumen); WhatsApp con su logo
const conIcono = (texto, seccion = '') => {
  const propio = seccion && ctx.icono?.(seccion, 16);
  if (propio) return [ctx.el('span', { class: 'ad-ico', html: propio }), texto];
  const i = typeof texto === 'string' && ICONOS.find(([re]) => re.test(texto));
  return i ? [ctx.el('span', { class: 'ad-ico', html: typeof i[1] === 'function' ? i[1]() : i[1] }), texto] : [texto];
};
const boton = (texto, onclick, clase = 'btn') => ctx.el('button', { type: 'button', class: clase, onclick }, ...conIcono(texto));
const enlace = (texto, href, clase = 'btn') => ctx.el('a', { class: clase, href, target: '_blank', rel: 'noopener' }, ...conIcono(texto));
const copiar = async (texto, msg = 'Copiado') => { try { await navigator.clipboard.writeText(texto); ctx.aviso(msg); } catch { prompt('Copiar:', texto); } };
function qrSvg(texto, tam = 220) {
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  const n = q.getModuleCount(), c = tam / (n + 8);
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${(x + 4) * c},${(y + 4) * c}h${c}v${c}h-${c}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}"><rect width="100%" height="100%" fill="#fff"/><path d="${d}" fill="#1f2421"/></svg>`;
}
function mostrarQR(texto, titulo) {
  const svg = qrSvg(texto, 260);
  const descargar = () => {
    const img = new Image(); img.onload = () => {
      const cv = Object.assign(document.createElement('canvas'), { width: 1000, height: 1000 });
      cv.getContext('2d').drawImage(img, 0, 0, 1000, 1000);
      cv.toBlob((b) => { const a = ctx.el('a', { href: URL.createObjectURL(b), download: `qr-${(titulo || 'invitacion').replace(/\W+/g, '-').toLowerCase()}.png` }); document.body.append(a); a.click(); a.remove(); });
    };
    img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  };
  ctx.abrirModal(titulo || 'Código QR', ctx.el('div', { class: 'ad-qr', html: svg }), ctx.el('p', { class: 'ayuda ad-centro' }, texto),
    ctx.el('div', { class: 'ad-botones ad-centro' }, boton('Descargar QR', descargar), boton('Copiar link', () => copiar(texto, 'Link copiado'), 'btn btn-sec')));
}
function descargarCSV(nombre, cabecera, filas) {
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  cabecera = cabecera.map((x) => tr(x)); // README (ronda 98): los títulos de las columnas en el idioma del panel
  const blob = new Blob([`﻿${[cabecera, ...filas].map((f) => f.map(celda).join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = ctx.el('a', { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); a.remove();
}
// PDF: una ventana lista para imprimir o "Guardar como PDF"
function imprimir(titulo, html) {
  const w = window.open('', '_blank');
  if (!w) { ctx.aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
  titulo = tr(titulo); // README (ronda 98): el PDF en el idioma del panel (los textos fijos van con tr al armar el HTML)
  w.document.write(`<!doctype html><html lang="${idiomaPanel()}"><head><meta charset="utf-8"><title>${titulo}</title><style>
    body{font:13px/1.45 Jost,system-ui,sans-serif;color:#1f2421;margin:28px} h1{font-size:20px;margin:0 0 4px} p.sub{color:#6b706c;margin:0 0 16px}
    table{width:100%;border-collapse:collapse} th,td{text-align:left;padding:6px 8px;border-bottom:1px solid #e2e0dc;vertical-align:top} th{font-size:11px;text-transform:uppercase;letter-spacing:.05em;color:#6b706c}
    .si{color:#2e7d32;font-weight:600}.no{color:#b3261e;font-weight:600}.pend{color:#b7791f;font-weight:600} .msg{border-left:3px solid #4e9c87;padding:6px 12px;margin:0 0 12px} .msg b{display:block}
    svg{max-width:100%;height:auto} @media print{body{margin:12mm}}</style></head><body><h1>${titulo}</h1><p class="sub">${nombres()} · ${new Date().toLocaleDateString(idiomaPanel())}</p>${html}
    <script>setTimeout(()=>print(),300)<\/script></body></html>`);
  w.document.close();
}
// Libro de mensajes: una página diseñada (portada con los nombres y cada mensaje en una tarjeta),
// lista para imprimir o guardar en PDF y regalar o guardar de recuerdo
function libroMensajes(msgs) {
  const w = window.open('', '_blank');
  if (!w) { ctx.aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
  const o = location.origin;
  const f = inicioEvento();
  const fecha = f ? f.toLocaleDateString(idiomaPanel(), { day: 'numeric', month: 'long', year: 'numeric' }) : '';
  // README (ronda 95): los nombres con la letra y el color de la invitación (a medida y corporativo: Kaushan Script en negro);
  // las firmas de los invitados en Kaushan Script; al pie, el logo como una firma (Studio: el del profesional, nunca Amo Invitar)
  const ne = ctx.S.nombresEstilo || { fuente: 'Kaushan Script', color: '#000000' };
  const fuente = String(ne.fuente || 'Kaushan Script').replace(/[^\w ]/g, ''), color = /^#[0-9a-f]{6}$/i.test(ne.color || '') ? ne.color : '#000000';
  const emp = ctx.S.empresa;
  const firma = emp?.limpio
    ? `${emp.logo ? `<img class="logo-pro" src="${esc(emp.logo)}" alt="${esc(emp.nombre || '')}">` : emp.nombre ? `<span>${esc(emp.nombre)}</span>` : ''}${emp.studio ? '' : `<span class="powered">Powered by <img src="${o}/comun/img/amoinvitar-fondo-claro.svg" alt="Amo Invitar!"></span>`}`
    : `<img src="${o}/comun/img/amoinvitar-fondo-claro.svg" alt="Amo Invitar!">`;
  const tarjetas = msgs.map((m) => `<article><p class="txt">${esc(m.texto)}</p><p class="de">${esc(m.nombre)}</p>${m.canciones.length ? `<p class="can">♫ ${esc(m.canciones.join(' · '))}</p>` : ''}</article>`).join('');
  w.document.write(`<!doctype html><html lang="${idiomaPanel()}"><head><meta charset="utf-8"><title>${tr('Libro de mensajes')} · ${esc(nombres())}</title>
    <link rel="stylesheet" href="${o}/comun/fonts/google/great-vibes+jost.css"><link rel="stylesheet" href="${o}/comun/fonts/catalogo/catalogo.css"><style>
    @page { size: A4; margin: 14mm; }
    * { box-sizing: border-box; } body { margin: 0; font: 15px/1.55 Jost, system-ui, sans-serif; color: #3a3f3c; background: #fbf9f5; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
    .portada { min-height: 92vh; display: grid; place-content: center; text-align: center; gap: 10px; page-break-after: always; break-after: page; }
    .portada small { letter-spacing: .35em; text-transform: uppercase; color: #8a8f8b; font-size: 12px; }
    .portada h1 { font: 400 ${Math.round(76 * (Number(ne.tam) || 1))}px/${Number(ne.linea) || 1.15} '${fuente}', 'Great Vibes', cursive; color: ${color}; margin: ${Number(ne.aire) || 0}em 0; text-wrap: balance; }
    .portada p { margin: 0; color: #6b706c; } .portada .linea { width: 120px; height: 1px; background: #c9b98f; margin: 14px auto; }
    .grilla { columns: 2; column-gap: 18px; padding: 10px 6px; }
    article { break-inside: avoid; background: #fff; border-radius: 14px; padding: 22px 22px 18px; margin: 0 0 18px; box-shadow: 0 2px 10px rgba(0,0,0,.06); border-top: 3px solid #c9b98f; position: relative; }
    article::before { content: '“'; position: absolute; top: -6px; left: 14px; font: 64px/1 Georgia, serif; color: #e3d9bf; }
    .txt { font-style: italic; margin: 8px 0 12px; font-size: 16px; } .de { font: 400 24px/1.1 'Kaushan Script', cursive; color: ${color}; margin: 0; text-align: right; }
    .can { margin: 8px 0 0; font-size: 12px; color: #8a8f8b; text-align: right; }
    .pie { text-align: center; color: #9aa09c; font-size: 11px; margin: 10px 0 0; }
    .firma { display: flex; align-items: center; justify-content: center; gap: 10px; margin: 24px 0 4px; font-size: 10px; color: rgba(0,0,0,.4); }
    .firma img { height: 18px; width: auto; filter: brightness(0); opacity: .4; } .firma .logo-pro { filter: none; opacity: .7; } /* README (ronda 96): logo negro al 40 % */ .firma .logo-pro { height: 26px; } .firma .powered { display: inline-flex; align-items: center; gap: 4px; } .firma .powered img { height: 11px; }
    @media print { .firma { position: fixed; bottom: 0; left: 0; right: 0; margin: 0; } }
    @media screen { body { padding: 20px; } .aviso { position: sticky; top: 0; background: #4e9c87; color: #fff; padding: 10px 14px; border-radius: 10px; text-align: center; margin-bottom: 14px; } }
    @media print { .aviso { display: none; } }
    @media (max-width: 640px) { .grilla { columns: 1; } .portada h1 { font-size: ${Math.round(54 * (Number(ne.tam) || 1))}px; } }
    </style></head><body>
    <div class="aviso">${tr('Para guardarlo: Imprimir → "Guardar como PDF"')}</div>
    <section class="portada"><small>${tr('Libro de mensajes')}</small><h1>${esc(/dantina/i.test(fuente) ? nombres().replace(/ & /g, ' ❤ ') : nombres())}</h1><div class="linea"></div><p>${esc(fecha)}</p><p>${msgs.length === 1 ? tr('1 mensaje con cariño') : tr('{n} mensajes con cariño', { n: msgs.length })}</p></section>
    <section class="grilla">${tarjetas}</section>
    ${firma ? `<footer class="firma">${firma}</footer>` : ''}
    <script>document.fonts.ready.then(() => setTimeout(() => print(), 400))<\/script></body></html>`);
  w.document.close();
}
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ── Enviar en tanda ──
// WhatsApp no deja mandar solo desde una página web: se abre un chat por invitado, con el
// mensaje listo; al tocar Enviar en WhatsApp y volver, ya está el siguiente. Cada uno queda
// marcado como enviado (o recordado), así se puede cortar y seguir después.
function enviarEnTanda(lista, { tipo = 'invitacion', texto, titulo }) {
  if (!lista.length) { ctx.aviso(tipo === 'recordatorio' ? 'No hay invitados para recordar' : 'Ya se les envió a todos'); return; }
  let n = 0, hechos = 0;
  const caja = ctx.el('div', { class: 'ad-tanda' });
  const marcar = (i) => {
    const campo = tipo === 'recordatorio' ? 'recordado' : 'enviado';
    i[campo] = new Date().toISOString();
    const real = (ctx.S.invitados || []).find((x) => x.codigo === i.codigo); if (real) real[campo] = i[campo];
    ctx.api('/enviado', { method: 'POST', body: JSON.stringify({ codigo: i.codigo, tipo }) }).catch(() => {});
  };
  const pintar = () => {
    if (n >= lista.length) {
      caja.replaceChildren(ctx.el('p', { class: 'ad-tanda-fin' }, '🎉'), ctx.el('p', { class: 'ad-centro' }, hechos === 1 ? tr('¡Listo! Se abrió 1 mensaje.') : tr('¡Listo! Se abrieron {n} mensajes.', { n: hechos })),
        ctx.el('div', { class: 'ad-botones ad-centro' }, boton('Cerrar', () => { document.getElementById('modal')?.close(); ctx.redibujar(); })));
      return;
    }
    const i = lista[n];
    const ir = ctx.el('a', { class: 'btn btn-wa btn-grande', href: wa(texto(i), i.telefono), target: '_blank', rel: 'noopener',
      onclick: () => { marcar(i); hechos++; setTimeout(() => { n++; pintar(); }, 350); } }, tr('Enviar a {nombre}', { nombre: i.nombre }));
    caja.replaceChildren(
      ctx.el('div', { class: 'ad-tanda-barra', style: `--avance:${(n / lista.length) * 100}%` }),
      ctx.el('p', { class: 'ad-tanda-n' }, tr('{n} de {total}', { n: n + 1, total: lista.length })),
      ctx.el('p', { class: 'ad-tanda-nombre' }, i.nombre),
      ctx.el('p', { class: 'ayuda ad-centro' }, i.telefono ? `📱 ${i.telefono}` : 'Sin teléfono: en WhatsApp se elige el contacto.'),
      ir,
      ctx.el('p', { class: 'ayuda ad-centro' }, 'Tocar "Enviar" en WhatsApp y volver aquí para continuar con el siguiente. Se puede terminar y seguir después (se guardan los enviados).'),
      ctx.el('div', { class: 'ad-botones ad-centro' },
        boton('Saltar', () => { n++; pintar(); }, 'btn btn-sec btn-chico'),
        boton('Terminar', () => { document.getElementById('modal')?.close(); ctx.redibujar(); }, 'btn btn-sec btn-chico')));
  };
  pintar();
  ctx.abrirModal(titulo, caja);
}

// ── Secciones ──
// README (ronda 172): Resumen nuevo. Arriba: cuenta regresiva (anillo), cierre de la lista (o el aforo), el conteo de respuestas y
// la columna Canciones · Mensajes · Recordatorios. Abajo: la Save The Date (si está pagada y generada), Mesas, Álbum QR y
// Recepción. Lo que no incluye el plan va con candado; lo que está incluido pero apagado, como desactivado.
// README (ronda 174): ficha de cada tarjeta en el Resumen (Save The Date de cualquier tipo y agradecimiento). Generada: descargar,
// compartir e imprimir. Sin generar: su vista previa (dibujada en el momento) y «Generar tarjeta», que lleva a su sección. Web: su
// propio panel. A medida: la sección con el estado del pedido
function fichaTarjeta(f) {
  const titulo = ctx.el('h3', { class: 'rs-titulo' }, f.titulo);
  const imagen = (src) => ctx.el('img', { src, alt: tr(f.titulo), loading: 'lazy' });
  const irSeccion = (texto, ico = 'editar') => ctx.el('button', { type: 'button', class: 'btn', onclick: () => ctx.irAPaso?.(f.paso) }, ...conIcono(texto, ico));
  const cuerpo = (img, ...botones) => ctx.el('div', { class: 'rs-std-cuerpo' }, img, ctx.el('div', { class: 'rs-std-botones' }, ...botones));
  const caja = (...h) => ctx.el('section', { class: `ad-tarjeta rs-caja rs-std rs-tj-${f.estado}` }, titulo, ...h);
  if (f.estado === 'lista') return caja(cuerpo(imagen(f.url),
    ctx.el('button', { type: 'button', class: 'btn btn-wa', onclick: () => ctx.compartirTarjeta?.(f.url, f.archivo, true) }, ...conIcono('Enviar por WhatsApp')),
    navigator.share ? ctx.el('button', { type: 'button', class: 'btn btn-sec', onclick: () => ctx.compartirTarjeta?.(f.url, f.archivo) }, ...conIcono('Compartir')) : null,
    ctx.el('a', { class: 'btn btn-oscuro', href: f.url, download: f.archivo }, ...conIcono('Descargar JPG')),
    boton('Imprimir tarjeta', () => imprimirTarjeta(f.url), 'btn btn-sec')));
  if (f.estado === 'pagar') return caja(cuerpo(imagen(f.url),
    ctx.el('p', { class: 'ayuda' }, 'La tarjeta ya está generada: se descarga y se comparte una vez pagada.'), irSeccion('Ver tarjeta', 'Ver')));
  if (f.estado === 'pendiente') {
    const img = ctx.el('img', { alt: tr(f.titulo) });
    const marco = ctx.el('div', { class: 'rs-std-img cargando' }, img);
    ctx.previaTarjeta?.(f.clase).then((u) => { if (u) { img.src = u; marco.classList.remove('cargando'); } else marco.classList.add('vacia'); });
    return caja(cuerpo(marco,
      ctx.el('p', { class: 'ayuda' }, 'Todavía no la generaste. Revisa los textos (y la foto, si lleva) y genérala para descargarla y enviarla.'),
      irSeccion('Generar tarjeta')));
  }
  const icono = ctx.el('div', { class: 'rs-std-img rs-std-icono', html: ctx.icono?.('std', 54) || '' });
  if (f.estado === 'web') return caja(cuerpo(icono,
    ctx.el('p', { class: 'ayuda' }, f.panel ? (/medida/.test(f.titulo) ? 'Tiene su propio panel: ahí sigues el diseño con el equipo, la pagas y la descargas.' : 'Tu Save The Date web tiene su propio panel: fotos, textos, música y su link para compartir.') : 'Tu Save The Date web se arma aparte, con su propio panel. Créala desde su sección.'),
    f.panel ? ctx.el('a', { class: 'btn', href: f.panel, target: '_blank', rel: 'noopener' }, ...conIcono('Ver y editar Save The Date', 'editar')) : irSeccion('Crear Save The Date')));
  return caja(cuerpo(icono, ctx.el('p', { class: 'ayuda' }, 'La diseña nuestro equipo: en su sección ves en qué estado está.'), irSeccion('Ver el estado', 'Ver')));
}
function vistaResumen() {
  const st = estadisticas(), c = conteo(st);
  const aG = avisoGratis();
  const ahora = Date.now(), DIA = 86400000;
  const diasHasta = (t) => Math.max(0, Math.ceil((t - ahora) / DIA));
  const textoDias = (n) => (n === 1 ? tr('día') : tr('días'));
  const caja = (clase, ...hijos) => ctx.el('section', { class: `ad-tarjeta rs-caja ${clase}` }, ...hijos);
  const titulo = (t) => ctx.el('h3', { class: 'rs-titulo' }, t);
  const ir = (texto, id, clase = 'btn btn-sec btn-chico') => ctx.el('button', { type: 'button', class: clase, onclick: () => irA(id) }, ...conIcono(texto, id === 'enviar' && texto === 'Enviar' ? '' : id));
  const candado = ctx.icono?.('candado', 22) || '🔒';
  // 1. Cuenta regresiva
  const inicio = inicioEvento();
  // README (ronda 173): días de calendario (en la zona del evento); el día del evento, «Hoy es el gran día»; 24 h después, «Evento finalizado»
  const finalizado = !!inicio && ahora >= inicio.getTime() + DIA;
  const granDia = !!inicio && !finalizado && (hoyISO() >= diaEvento() || ahora >= inicio.getTime());
  const dEv = inicio ? Math.max(0, Math.round((Date.parse(diaEvento()) - Date.parse(hoyISO())) / DIA)) : null;
  const pct = dEv == null ? 0 : granDia || finalizado ? 1 : Math.max(0.03, Math.min(1, 1 - dEv / 365));
  const anillo = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rs-anillo-fondo"/><circle cx="60" cy="60" r="52" class="rs-anillo-valor" stroke-dasharray="${(pct * 326.7).toFixed(1)} 326.7" transform="rotate(-90 60 60)"/></svg>`;
  const faltan = caja('rs-faltan', titulo(inicio ? (plural() ? 'Faltan para la boda' : 'Faltan para el evento') : 'Cuenta regresiva'),
    ctx.el('div', { class: 'rs-anillo', html: anillo }, ctx.el('div', { class: 'rs-anillo-num' }, granDia || finalizado
      ? ctx.el('strong', { class: 'texto' }, granDia ? 'Hoy es el gran día' : 'Evento finalizado')
      : [ctx.el('strong', { class: String(dEv ?? '').length > 3 ? 'largo' : '' }, dEv == null ? '—' : String(dEv)), ctx.el('span', {}, dEv == null ? tr('Falta la fecha') : textoDias(dEv))])));
  // 2. Cierre de la lista (sin fecha límite: el día del evento) o, con aforo, los lugares que quedan
  const aforo = Number(ctx.datos.rsvp?.aforo);
  let cierreCaja;
  if (aforo > 0) {
    const libres = Math.max(0, aforo - st.personas);
    cierreCaja = caja('rs-cierre', titulo('Aforo'), ctx.el('div', { class: 'rs-grande' }, ctx.el('strong', {}, String(libres)), ctx.el('span', {}, libres === 1 ? tr('lugar libre') : tr('lugares libres')), ctx.el('small', {}, tr('de {n}', { n: aforo }))),
      ir('Enviar invitación', 'enviar'));
  } else {
    const fin = cierre() ? finCierre() : inicio;
    const cerrada = fin && fin <= ahora;
    cierreCaja = caja('rs-cierre', titulo('Cierre de la lista'),
      ctx.el('div', { class: `rs-grande${cerrada ? ' cerrada' : ''}` }, ctx.el('strong', {}, !fin ? '—' : cerrada ? tr('Cerrada') : String(diasHasta(fin))),
        fin && !cerrada ? ctx.el('span', {}, textoDias(diasHasta(fin))) : null, ctx.el('small', {}, cierre() ? fechaTexto(cierre()) : tr('el día del evento'))),
      // README (ronda 173): cerrada, «Cambiar fecha» lleva a Editar → Confirmación (desactivado si el evento ya empezó)
      cerrada ? ctx.el('button', { type: 'button', class: 'btn btn-sec btn-chico', disabled: !!inicio && ahora >= inicio.getTime(), onclick: () => ctx.irAPaso?.('rsvp') }, ...conIcono('Cambiar fecha', 'respuestas'))
        : ir('Enviar invitación', 'enviar'));
  }
  // 3. Conteo (sin lista: el total ocupa todo el ancho y debajo asisten / no asisten)
  const n = (num, t, cl) => ctx.el('div', { class: `rs-n ${cl}` }, ctx.el('strong', {}, String(num)), ctx.el('span', {}, t));
  const conteoCaja = caja('rs-conteo-caja', ctx.el('div', { class: `rs-conteo${c.sinRespuesta === null ? ' sin-lista' : ''}` },
    n(c.invitados, conLista() ? 'Invitados' : 'Respondieron', 'total'), n(c.asisten, 'Asisten', 'si'), n(c.noAsisten, 'No asisten', 'no'),
    c.sinRespuesta !== null ? n(c.sinRespuesta, 'Sin respuesta', 'pend') : null), ir('Ver respuestas', 'respuestas'));
  // 4. Canciones · Mensajes · Recordatorios
  const barra = (clase, num, texto, boton2, estado, plan = '') => ctx.el('div', { class: `rs-barra ${clase}${estado !== 'ok' ? ` ${estado}` : ''}` },
    estado === 'bloqueo' ? ctx.el('span', { class: 'rs-barra-num rs-candado', html: candado }) : ctx.el('strong', { class: 'rs-barra-num' }, estado === 'off' ? '—' : String(num)),
    ctx.el('span', { class: 'rs-barra-txt' }, texto, estado === 'bloqueo' ? ctx.el('small', {}, tr('Incluido en {plan}', { plan })) : estado === 'off' ? ctx.el('small', {}, tr('Desactivado')) : null), boton2);
  const barras = esSimple() ? null : ctx.el('div', { class: 'rs-barras' },
    barra('canciones', (respuestas || []).filter((r) => r.tipo === 'cancion').length, 'Canciones',
      !alcanza('premium') ? ir('Ver', 'canciones') : ctx.datos.secciones?.canciones === false ? boton('Activar', () => ctx.activarSeccion?.('canciones'), 'btn btn-sec btn-chico') : ir('Ver canciones', 'canciones'),
      !alcanza('premium') ? 'bloqueo' : ctx.datos.secciones?.canciones === false ? 'off' : 'ok', 'Premium'),
    barra('mensajes', ultimas().filter((x) => x.datos.mensaje).length, 'Mensajes', ir('Ver mensajes', 'mensajes'), ctx.datos.rsvp?.preguntas?.mensaje === false ? 'off' : 'ok'),
    conLista() ? barra('recordatorios', st.sinResponder.length, 'Recordatorios', ir('Enviar', 'recordatorios'), 'ok') : null);
  // 5. Tarjetas: Save The Date y agradecimiento (README ronda 174: también sin generar, web o a medida)
  const fichas = (ctx.tarjetasResumen?.() || []).map(fichaTarjeta);
  const stdCaja = fichas.length === 1 ? fichas[0] : null;
  const filaTarjetas = fichas.length > 1 ? ctx.el('div', { class: 'rs-tarjetas' }, ...fichas) : null;
  // 6. Mesas · Álbum QR · Recepción (siempre; lo que no incluye el plan, con candado)
  const chica = (clase, t, cuerpo, id, bloq) => caja(`rs-chica ${clase}${bloq ? ' bloqueo' : ''}`, titulo(t),
    bloq ? ctx.el('div', { class: 'rs-dato rs-dato-bloqueo' }, ctx.el('span', { class: 'rs-candado', html: candado }), ctx.el('small', {}, tr('Incluido en {plan}', { plan: NOMBRE_NIVEL[bloq] }))) : cuerpo,
    ir(bloq ? 'Ver' : 'Administrar', id, 'btn btn-sec btn-chico'));
  const dato = (t, num) => ctx.el('div', { class: 'rs-dato' }, ctx.el('span', {}, t), ctx.el('strong', {}, String(num)));
  const bloqMesas = bloqueo('mesas') && !bloqueo('mesas').apagada ? bloqueo('mesas').nivel : null;
  // README (ronda 173): cuenta personas (invitado, acompañantes y niños), con o sin lista
  const mesas = chica('rs-mesas', 'Organizador de mesas', dato('Invitados sin mesa', personasSinMesa()), 'mesas', bloqMesas);
  const bloqAlbum = !alcanza('deluxe') && !ctx.S.empresa?.duo ? 'deluxe' : null;
  const album = chica('rs-album', 'Álbum QR', albumActivo() && albumPropio() ? ctx.el('p', { class: 'ayuda' }, 'Con un álbum propio.') : dato('Fotos', '…'), 'album', bloqAlbum);
  if (!bloqAlbum && !(albumActivo() && albumPropio())) {
    const lugar = album.querySelector('.rs-dato strong');
    ctx.api('/albumqr', { method: 'POST', body: JSON.stringify({ accion: 'info' }) }).then((r) => { if (lugar) lugar.textContent = String(r?.counts?.total ?? 0); })
      .catch(() => { if (lugar) lugar.textContent = '—'; });
  }
  const bloqLleg = bloqueo('llegadas') && !bloqueo('llegadas').apagada ? bloqueo('llegadas').nivel : null;
  const llegaron = conLista() ? st.lista.reduce((s, i) => s + (Number(i.llegaron) || 0), 0) : st.van.reduce((s, x) => s + (Number(x.datos.llegaron) || 0), 0);
  const esperados = c.asisten || c.invitados || 0;
  const recepcion = chica('rs-recepcion', 'Control de acceso', ctx.el('div', { class: 'rs-dos' }, dato('Llegaron', llegaron), dato('Faltan', Math.max(0, esperados - llegaron))), 'llegadas', bloqLleg);
  // README (ronda 174): accesos rápidos (Ver la invitación ya no está fijo arriba)
  const rapidos = ctx.el('div', { class: 'rs-rapidos' },
    publicada() ? enlace('Ver la invitación', linkDueno(), 'btn btn-sec rs-ver')
      : ctx.el('button', { type: 'button', class: 'btn btn-sec rs-ver', disabled: true, title: tr('Todavía no está publicada') }, ...conIcono('Ver la invitación')),
    ir('Enviar invitación', 'enviar', 'btn rs-oscuro'), ir('Respuestas', 'respuestas', 'btn rs-oscuro'));
  return [
    rapidos,
    ...(aG ? [aG] : []),
    ctx.el('div', { class: `rs-grilla${barras ? '' : ' sin-barras'}${conLista() ? '' : ' sin-lista'}` }, faltan, cierreCaja, conteoCaja, barras),
    esSimple() ? null : filaTarjetas,
    esSimple() ? null : ctx.el('div', { class: `rs-grilla2${stdCaja ? '' : ' sin-std'}` }, stdCaja, mesas, album, recepcion),
    !publicada() ? tarjeta(null, ctx.el('p', { class: 'ayuda' }, `La invitación todavía no está publicada. Cuando se publique, aquí se ven las confirmaciones${disponible('mensajes') ? ', los mensajes' : ''}${disponible('canciones') ? ' y las canciones' : ''} que manden los invitados.`)) : null,
  ];
}
// README (ronda 172): imprimir la Save The Date en el tamaño elegido (como el QR del álbum: se elige y se abre la hoja lista)
function imprimirTarjeta(url) {
  const TAM = [['10 × 15 cm', '100mm 150mm', 1], ['A5', '148mm 210mm', 1], ['A4', '210mm 297mm', 1], [tr('4 por hoja (A4)'), '210mm 297mm', 4]];
  const abrir = ([nombre, tam, n]) => {
    const w = window.open('', '_blank');
    if (!w) { ctx.aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
    const img = new URL(url, location.origin).href;
    w.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(tr('Tarjeta Save The Date'))} · ${esc(nombre)}</title><style>
      @page { size: ${tam}; margin: 0 } html, body { margin: 0; height: 100% } body { display: grid; grid-template-columns: repeat(${n === 4 ? 2 : 1}, 1fr); grid-auto-rows: ${n === 4 ? '50%' : '100%'}; }
      div { display: flex; align-items: center; justify-content: center; padding: ${n === 4 ? '6mm' : '8mm'}; box-sizing: border-box; overflow: hidden }
      img { max-width: 100%; max-height: 100%; object-fit: contain }</style></head><body>${Array.from({ length: n }, () => `<div><img src="${img}"></div>`).join('')}
      <script>Promise.all([...document.images].map((i) => i.decode().catch(() => {}))).then(() => setTimeout(() => print(), 300))<\/script></body></html>`);
    w.document.close();
  };
  ctx.abrirModal('Imprimir tarjeta', ctx.el('p', { class: 'ayuda' }, 'Elegir el tamaño del papel. Se abre la hoja lista para imprimir (o guardar en PDF).'),
    ctx.el('div', { class: 'ad-botones ad-centro' }, TAM.map((t) => boton(t[0], () => abrir(t), 'btn btn-sec'))));
}
// Conteo en personas (pases): invitados = todos los pases de la lista; asisten = los que confirmaron;
// sin respuesta = los pases de quienes no respondieron; no asisten = el resto. Sin lista: lo que respondieron.
// README (ronda 173): cuánto usó cada invitación de la lista. Los integrantes van primero; lo que pasa de ellos son pases.
const pasesDe = (i) => Number(i?.pases) || 0;
const baseDe = (i) => Math.max(1, separar(i?.integrantes).length);
function usoDe(x, inv) {
  const base = inv ? baseDe(inv) : Math.max(1, cuantos(x.datos) - acompDe(x.datos).length), pases = inv ? pasesDe(inv) : 0;
  if (x.datos.asiste !== 'Si') return { base, pases, van: 0, pasesUsados: 0, noVan: base, sinUsar: pases };
  const total = cuantos(x.datos), van = Math.min(base, total), pasesUsados = Math.max(0, total - van);
  return { base, pases, van, pasesUsados, noVan: base - van, sinUsar: Math.max(0, pases - pasesUsados) };
}
function conteo(st) {
  if (conLista()) {
    const porCodigo = new Map(st.lista.map((i) => [i.codigo, i]));
    const total = (i) => baseDe(i) + pasesDe(i);
    const invitados = st.lista.reduce((n, i) => n + total(i), 0);
    const invitadosSinPases = st.lista.reduce((n, i) => n + baseDe(i), 0);
    const sinRespuesta = st.sinResponder.reduce((n, i) => n + total(i), 0);
    // «No asisten»: solo las personas invitadas que dijeron que no (sin sus pases). Los pases que nadie usa (de los que no van
    // o de los que van con menos acompañantes) se cuentan aparte, en «Pases sin usar».
    let asistenSinPases = 0, noAsisten = 0, sinUsar = 0;
    for (const x of [...st.van, ...st.noVan]) {
      const u = usoDe(x, porCodigo.get(x.datos.inv));
      asistenSinPases += u.van; noAsisten += u.noVan; sinUsar += u.sinUsar;
    }
    return { invitados, invitadosSinPases, asisten: st.personas, asistenSinPases, noAsisten, sinRespuesta, ninos: st.ninos,
      sinUsar, invitacionesSinRespuesta: st.sinResponder.length };
  }
  return { invitados: st.personas + st.noVan.length, asisten: st.personas, noAsisten: st.noVan.length, sinRespuesta: null, ninos: st.ninos };
}
const preguntaNinos = () => ctx.datos.rsvp?.preguntas?.ninos === true && !ctx.datos.rsvp?.adultos;
const numerosConteo = (st) => {
  const c = conteo(st);
  const sub = (texto, clase) => ctx.el('small', { class: clase }, texto);
  const sinPases = (n, total) => (conLista() && n !== total ? tr('{n} sin contar pases', { n }) : '');
  return ctx.el('div', { class: `ad-numeros ad-conteo${c.sinRespuesta === null ? ' ad-conteo-3' : ''}${preguntaNinos() ? ' con-ninos' : ''}` },
    numero(c.invitados, 'Invitados', 'total', conLista() ? sinPases(c.invitadosSinPases, c.invitados) : 'Respondieron'),
    numero(c.asisten, '✓ Asisten', 'si', sinPases(c.asistenSinPases, c.asisten) ? sub(sinPases(c.asistenSinPases, c.asisten), 'verde') : ''),
    numero(c.noAsisten, '✗ No asisten', 'no', c.sinUsar ? sub(c.sinUsar === 1 ? tr('Hay 1 pase sin usar') : tr('Hay {n} pases sin usar', { n: c.sinUsar }), 'rojo') : ''),
    c.sinRespuesta !== null ? numero(c.sinRespuesta, '⏳ Sin respuesta', 'pend', c.invitacionesSinRespuesta !== c.sinRespuesta
      ? (c.invitacionesSinRespuesta === 1 ? tr('1 invitación') : tr('{n} invitaciones', { n: c.invitacionesSinRespuesta })) : '') : null,
    // README (ronda 173): los niños van aparte (no suman a los invitados); solo si la confirmación pregunta por niños
    preguntaNinos() ? numero(c.ninos, 'Niños', 'ninos', 'Aparte del total de invitados') : null);
};
const numero = (n, texto, clase = '', sub = '', icono = '') => ctx.el('div', { class: `ad-numero ${clase}` }, ctx.el('strong', {}, String(n)),
  ctx.el('span', {}, icono ? ctx.el('span', { class: 'ad-ico', html: icono }) : null, texto),
  ...[].concat(sub || []).map((x) => (typeof x === 'string' ? ctx.el('small', {}, x) : x)));
const ICONO_NOTA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#7c5cc4" d="M20 3v12.5a3 3 0 1 1-2-2.8V7.3l-9 2v8.2a3 3 0 1 1-2-2.8V5.6L20 3Z"/></svg>';
const ICONO_MSG = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="#c4a8e8" d="M12 3C6.5 3 2 6.6 2 11c0 2.4 1.3 4.5 3.4 6L4.6 21l4.2-2.3c1 .2 2.1.3 3.2.3 5.5 0 10-3.6 10-8s-4.5-8-10-8Z"/></svg>';

function editorTexto(clave, base, titulo, ayuda) {
  const area = ctx.el('textarea', { rows: 4, class: 'ad-texto' });
  area.value = aVarsLocales(admin()[clave] || base());
  // README (ronda 176): el alto del campo se ajusta al texto
  const ajustar = () => { if (!area.isConnected || !area.offsetParent) return; area.style.height = 'auto'; area.style.height = `${area.scrollHeight + 2}px`; };
  requestAnimationFrame(ajustar); setTimeout(ajustar, 300);
  if (window.IntersectionObserver) new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) ajustar(); }).observe(area);
  let t; area.addEventListener('input', () => { ajustar(); clearTimeout(t); t = setTimeout(() => guardarAdmin({ [clave]: aVarsBase(area.value) }), 700); });
  // README (ronda 176): la indicación va bajo el título y la explicación de las variables, debajo del campo
  return ctx.el('div', { class: 'ad-plantilla abierta' }, ctx.el('p', { class: 'ad-plantilla-titulo' }, titulo),
    ctx.el('p', { class: 'ayuda ad-ayuda-junta' }, tr('Puedes editar el texto a tu gusto, pero mantén las variables entre llaves para que los datos se completen.')),
    area,
    ctx.el('p', { class: 'ayuda ad-ayuda-junta' }, tr(ayuda, varsAyuda())),
    ctx.el('button', { type: 'button', class: 'btn-link', onclick: () => { area.value = aVarsLocales(base()); ajustar(); guardarAdmin({ [clave]: '' }); } }, 'Volver al texto original'));
}
// README (ronda 85): sin activar (pagar) no se envía: botones apagados y el aviso con el botón para pagar
function enviarSinPagar() {
  const off = (t) => ctx.el('button', { type: 'button', class: 'btn btn-sec', disabled: true }, t);
  return [tarjeta('Enviar la invitación',
    ctx.el('div', { class: 'aviso-nivel nivel-basic' }, ctx.el('p', {}, 'Para enviar la invitación hay que activarla (pagar). Hasta entonces el link solo lo ves tú.'),
      ctx.S.plan ? boton('Ir a pagar', () => ctx.pagar?.(), 'btn') : null),
    ctx.el('div', { class: 'ad-enviar ad-enviar-off', 'aria-disabled': 'true' }, off('Enviar por WhatsApp'), off('Copiar link'), off('Código QR')))];
}
// README (ronda 85): en Gratis, el límite de confirmaciones y el paso a Basic
// README (ronda 148): el aviso sale de lo pagado (Gratis activada, o borrador en Gratis), no de lo prendido: prender algo de
// Basic sin pagarlo no quita el límite de confirmaciones
const enGratis = () => { const pq = ctx.S.evento?.paquete; return !ctx.S.plan?.producto && (pq === 'gratis' || (!['basic', 'premium', 'deluxe'].includes(pq) && (ctx.S.datos?.planElegido === 'gratis' || ctx.S.plan?.plan === 'gratis'))); };
const avisoGratis = () => (enGratis() ? ctx.el('div', { class: 'aviso-nivel nivel-basic' },
  ctx.el('p', {}, tr('El plan gratis solo permite recibir confirmaciones de hasta {n} invitados. Activa Basic para invitados ilimitados.', { n: ctx.S.plan?.topeGratis || 35 })), // README (ronda 146)
  boton('Activar Basic', () => ctx.subirBasic?.(), 'btn')) : null);
function vistaEnviar() {
  // README (ronda 153): arriba de todo, las tarjetas Save The Date y de agradecimiento ya generadas (aunque la invitación
  // todavía no esté publicada: se pagan y se generan aparte)
  const tjs = ctx.tarjetasEnviar?.({ sinStd: true }) || []; // README (ronda 172): la Save The Date va solo en el Resumen
  if (!publicada()) return [...tjs, ...[].concat(enviarSinPagar())].filter(Boolean);
  return [...tjs, avisoGratis(), ...vistaEnviarPagada()].filter(Boolean);
}
function vistaEnviarPagada() {
  if (conLista()) return vistaEnviarLista();
  // Celular: un botón por línea, de ancho a ancho (Copiar link y QR, lado a lado)
  const texto = () => armarTexto(admin().textoWa || TEXTO_WA());
  const general = tarjeta('Enviar la invitación',
    ctx.el('p', { class: 'ad-link' }, link()),
    pinTodos() ? ctx.el('p', { class: 'ad-pin' }, 'PIN para todos: ', ctx.el('strong', {}, pinTodos()),
      ctx.el('button', { type: 'button', class: 'btn-icono ad-copiar', title: 'Copiar el PIN', 'aria-label': 'Copiar el PIN', html: ICONOS.find(([re]) => re.test('Copiar'))[1], onclick: () => copiar(pinTodos(), 'PIN copiado') })) : null,
    ctx.el('div', { class: 'ad-enviar' },
      enlace('Enviar por WhatsApp', wa(texto()), 'btn btn-wa'),
      navigator.share ? boton('Enviar…', () => navigator.share({ title: nombres(), text: texto().replace(link(), '').trim(), url: link() }).catch(() => {})) : null,
      boton('Copiar link', () => copiar(link(), 'Link copiado'), 'btn btn-sec'),
      boton('Código QR', () => mostrarQR(link(), 'Código QR de la invitación'), 'btn btn-sec')),
    editorTexto('textoWa', TEXTO_WA, 'Mensaje de WhatsApp', '{link} es el link de la invitación, {pin} el PIN (si hay), {cierre} la fecha límite y {nombres} los de ustedes.'));
  return [general];
}
// Con lista de invitados la invitación es de LISTA CERRADA: no hay link general para mandar,
// cada invitado entra solo con el suyo (y su PIN, si hay)
function vistaEnviarLista() {
  const st = estadisticas();
  const textoDe = (i) => armarTexto(admin().textoWaLista || TEXTO_WA_LISTA(), i);
  const respondio = new Set(st.filas.map((x) => x.datos.inv));
  const buscar = ctx.el('input', { type: 'search', placeholder: 'Buscar invitado…', class: 'ad-buscar', autocomplete: 'off', name: 'buscar-invitado' }); // README (ronda 172): sin autocompletar del navegador
  const cuerpo = ctx.el('div', { class: 'ad-links-lista' }); // README (ronda 172): lista (no tabla): en el celular los botones bajan de renglón
  // Quién abrió su link y quién no (para recordarle solo a quien ni lo abrió)
  const ESTADOS = {
    todos: ['Todos', () => true],
    sinEnviar: ['Sin enviar', (i) => !i.enviado && !i.abierto && !respondio.has(i.codigo)],
    noAbrio: ['No lo abrieron', (i) => !i.abierto && !respondio.has(i.codigo)],
    abrio: ['Abrieron sin responder', (i) => i.abierto && !respondio.has(i.codigo)],
    respondio: ['Respondieron', (i) => respondio.has(i.codigo)],
  };
  let filtro = 'todos';
  const chips = ctx.el('div', { class: 'ad-filtros' }, Object.entries(ESTADOS).map(([k, [t, f]]) => {
    const b = ctx.el('button', { type: 'button', class: `ad-chip${k === filtro ? ' activo' : ''}`, onclick: () => { filtro = k; chips.querySelectorAll('.ad-chip').forEach((x) => x.classList.toggle('activo', x === b)); pintar(); } }, `${tr(t)} (${st.lista.filter(f).length})`);
    return b;
  }));
  const apertura = (i) => (respondio.has(i.codigo) ? ctx.el('span', { class: 'ad-estado si' }, 'Respondió')
    : !i.abierto && i.enviado ? ctx.el('span', { class: 'ad-estado enviado', title: fechaHora(i.enviado) }, 'Enviado')
    : i.abierto ? ctx.el('span', { class: 'ad-estado abrio', title: tr('Última vez: {fecha}', { fecha: fechaHora(i.ultima || i.abierto) }) }, i.visitas > 1 ? `${tr('Lo abrió')} (${i.visitas})` : 'Lo abrió')
      : ctx.el('span', { class: 'ad-estado pend' }, 'No lo abrió'));
  // README (ronda 172): cada fila por separado: si una falla, igual se ven las demás (y esa, con lo básico)
  const fila = (i) => { try { return filaCompleta(i); } catch (e) { console.error('[enviar] fila', i?.codigo, e); return ctx.el('div', { class: 'ad-link-fila' }, ctx.el('div', { class: 'ad-link-quien' }, ctx.el('strong', {}, i?.nombre || '—')), ctx.el('div', {}), ctx.el('div', { class: 'ad-acciones' }, i?.codigo ? enlace('Ver', linkDueno(i), 'btn btn-chico btn-sec') : null)); } };
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    cuerpo.replaceChildren(...st.lista.filter((i) => ESTADOS[filtro][1](i) && (!q || `${i.nombre} ${i.integrantes || ''}`.toLowerCase().includes(q))).map(fila));
  };
  const filaCompleta = (i) => (ctx.el('div', { class: 'ad-link-fila' },
      ctx.el('div', { class: 'ad-link-quien' }, ctx.el('strong', {}, i.nombre || '—'), ctx.el('small', {}, [i.integrantes ? tr('Familia: {x}', { x: i.integrantes }) : '', i.pases ? (Number(i.pases) === 1 ? tr('+1 pase') : tr('+{n} pases', { n: i.pases })) : (i.integrantes ? '' : tr('Sin pases extra')),
        i.mesa ? tr('Mesa {n}', { n: i.mesa }) : '', pinDe(i) ? `PIN ${pinDe(i)}` : '', i.telefono ? `📱 ${i.telefono}` : ''].filter(Boolean).join(' · '))),
      ctx.el('div', { class: 'ad-link-estado' }, apertura(i), i.abierto && !respondio.has(i.codigo) ? ctx.el('small', {}, fechaHora(i.ultima || i.abierto)) : null),
      ctx.el('div', { class: 'ad-acciones' },
        i.codigo ? ctx.el('a', { class: 'btn btn-chico btn-wa', href: wa(textoDe(i), i.telefono), target: '_blank', rel: 'noopener', onclick: () => ctx.api('/enviado', { method: 'POST', body: JSON.stringify({ codigo: i.codigo }) }).catch(() => {}) }, ...conIcono('WhatsApp')) : null,
        i.codigo ? boton('Copiar', () => copiar(`${linkDe(i)}${pinDe(i) ? `  (PIN ${pinDe(i)})` : ''}`, 'Link copiado'), 'btn btn-chico btn-sec') : null,
        i.codigo ? boton('QR', () => mostrarQR(linkDe(i), tr('QR de {nombre}', { nombre: i.nombre })), 'btn btn-chico btn-sec') : null,
        i.codigo ? enlace('Ver', linkDueno(i), 'btn btn-chico btn-sec') : null)));
  buscar.addEventListener('input', pintar); pintar();
  const sinEnviar = st.lista.filter((i) => i.codigo && !i.enviado && !i.abierto && !respondio.has(i.codigo));
  const tanda = (lista) => enviarEnTanda(lista, { texto: textoDe, titulo: 'Enviar la invitación' });
  // README (ronda 174): la lista (y el aviso de lista cerrada) va en «Invitados»; aquí, solo el envío
  return [tarjeta(`${tr('Enviar - Links personales')} (${st.lista.length})`,
    ctx.el('p', { class: 'ayuda ad-ayuda-junta' }, 'Cada invitado tiene su propio link (con su nombre, pases y mesa). El mensaje sale personalizado con su nombre. Con el teléfono cargado, el WhatsApp sale directo a su número.'),
    st.lista.length ? ctx.el('div', { class: 'ad-botones' }, sinEnviar.length
      ? boton(tr('Enviar a todos ({n} sin enviar)', { n: sinEnviar.length }), () => tanda(sinEnviar), 'btn btn-wa')
      : boton('Volver a enviar a todos', () => { if (confirm('¿Abrir el mensaje para todos los de la lista, también a los que ya se les envió?')) tanda(st.lista.filter((i) => i.codigo)); }, 'btn btn-wa'))
      : ctx.el('div', { class: 'ad-botones' }, ctx.el('p', { class: 'ad-aviso' }, 'Todavía no hay invitados en la lista.'), ctx.el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => irA('invitados') }, ...conIcono('Cargar la lista de invitados', 'invitados'))),
    editorTexto('textoWaLista', TEXTO_WA_LISTA, 'Mensaje de WhatsApp', '{invitado} es el nombre del invitado, {link} su link personal, {pin} su PIN (si hay), {cierre} la fecha límite y {nombres} los de ustedes.'),
    chips, buscar, cuerpo)];
}

function vistaRespuestas() { return [avisoGratis(), ...[].concat(vistaRespuestasBase())].filter(Boolean); }
function vistaRespuestasBase() {
  const st = estadisticas();
  const preguntas = new Map();   // campo → etiqueta, según lo que respondieron
  for (const x of st.filas) {
    let lab = {}; try { lab = JSON.parse(x.datos.labels || '{}'); } catch { /* viejas */ }
    for (const k of Object.keys(x.datos)) if (!['inv', 'nombre', 'asiste', 'acompanantes', 'labels', 'mensaje', 'prueba', 'asisten', 'no_asisten', 'personas', 'importado', 'mesa', 'llegaron', 'llego'].includes(k)) preguntas.set(k, lab[k] || k);
  }
  const filas = [
    ...st.filas.map((x) => ({ id: x.id, nombre: x.datos.nombre || '—', estado: x.datos.asiste === 'Si' ? 'si' : 'no', acomp: x.datos.asisten ? genteDe(x.datos) : acompDe(x.datos), personas: cuantos(x.datos), familia: !!x.datos.asisten, ninos: ninosDe(x.datos), fecha: x.creado, datos: x.datos, sinUsar: conLista() ? usoDe(x, (st.lista || []).find((i) => i.codigo === x.datos.inv)).sinUsar : 0 })),
    ...st.sinResponder.map((i) => ({ nombre: i.nombre, estado: 'pend', acomp: [], ninos: 0, fecha: '', datos: {}, invitado: i })),
  ];
  let filtro = 'todos', orden = 'fecha';
  const buscar = ctx.el('input', { type: 'search', placeholder: 'Buscar por nombre…', class: 'ad-buscar' });
  const tabla = ctx.el('div', { class: 'envolver-tabla ad-solo-escritorio' });
  // README (ronda 172): en tarjetas también en la computadora (en la tabla, las preguntas largas la sacaban del marco)
  const tarjetas = ctx.el('div', { class: 'ad-resp-tarjetas' });
  const ESTADO = { si: 'Asiste', no: 'No asiste', pend: 'Sin respuesta' };
  const mesaDe = new Map((st.lista || []).map((i) => [i.codigo, i.mesa]));
  // En el celular, cada respuesta es una tarjeta (como en el panel anterior): nombre y estado arriba,
  // y debajo los datos en dos columnas
  // README (ronda 80): cuántas veces abrió su link quien todavía no respondió (no cuentan los dueños ni el administrador)
  const ingresos = (f) => (!f.fecha && f.invitado?.codigo ? ctx.el('small', { class: 'ad-ingresos', title: f.invitado.ultima ? tr('Última vez: {fecha}', { fecha: fechaHora(f.invitado.ultima) }) : '' }, 'Ingresos:', ` ${Number(f.invitado.visitas) || 0}`) : null);
  const tarjetaResp = (f, cols) => {
    const dato = (l, v) => (v === '' || v == null ? null : ctx.el('div', { class: 'ad-dato' }, ctx.el('small', {}, l), ctx.el('span', {}, String(v))));
    const mesa = f.invitado?.mesa || mesaDe.get(f.datos.inv);
    return ctx.el('article', { class: `ad-resp ad-resp-${f.estado}` },
      ctx.el('header', {}, ctx.el('strong', {}, f.nombre), ctx.el('span', { class: `ad-estado ${f.estado}` }, ESTADO[f.estado])),
      f.sinUsar ? ctx.el('small', { class: 'ad-sin-usar' }, f.sinUsar === 1 ? tr('1 pase sin usar') : tr('{n} pases sin usar', { n: f.sinUsar })) : null,
      ctx.el('div', { class: 'ad-datos' }, ...[
        // README (ronda 172): «Personas» (invitado incluido), no «Pases» (en la lista, los pases son los extra)
        f.estado === 'si' ? dato('Personas', f.personas) : null,
        f.acomp.length ? dato(f.familia ? 'Asisten' : 'Acompañantes', f.acomp.join(', ')) : (f.estado !== 'pend' && f.datos.acompanantes ? dato('Acompañantes', f.datos.acompanantes) : null),
        f.ninos && !cols.some(([k]) => k === 'ninos') ? dato('Niños', f.ninos) : null,
        ...cols.map(([k, l]) => dato(l, f.datos[k])),
        mesa ? dato('Mesa', mesa) : null,
        f.fecha ? dato('Respondió', fechaHora(f.fecha)) : null,
      ].filter(Boolean)),
      f.datos.prueba ? ctx.el('span', { class: 'ad-prueba' }, 'Prueba ', ctx.el('button', { type: 'button', class: 'btn-link', onclick: () => borrar(f.id) }, 'Borrar')) : null,
      !f.fecha && f.invitado?.codigo ? ctx.el('div', { class: 'ad-resp-pie' }, enlace('Recordar', wa(armarTexto(admin().textoRecordatorio || TEXTO_RECORDATORIO(), f.invitado), f.invitado.telefono), 'btn btn-chico btn-wa'), ingresos(f)) : null);
  };
  const visibles = () => {
    const q = buscar.value.trim().toLowerCase();
    return filas.filter((f) => (filtro === 'todos' || f.estado === filtro || (filtro === 'pases' && f.sinUsar > 0)) && (!q || f.nombre.toLowerCase().includes(q) || f.acomp.join(' ').toLowerCase().includes(q)))
      .sort((a, b) => (orden === 'nombre' ? a.nombre.localeCompare(b.nombre, 'es') : String(b.fecha).localeCompare(String(a.fecha))));
  };
  const pintar = () => {
    const cols = [...preguntas.entries()];
    tabla.replaceChildren(ctx.el('table', { class: 'ad-tabla ad-respuestas' },
      ctx.el('thead', {}, ctx.el('tr', {}, ctx.el('th', {}, 'Invitado'), ctx.el('th', {}, 'Estado'), ctx.el('th', {}, 'Personas'), ctx.el('th', {}, 'Mesa'), cols.map(([, l]) => ctx.el('th', {}, l)), ctx.el('th', {}, 'Respondió'))),
      ctx.el('tbody', {}, visibles().map((f) => ctx.el('tr', { class: `fila-${f.estado}` },
        ctx.el('td', {}, ctx.el('strong', {}, f.nombre), f.acomp.length ? ctx.el('small', {}, tr(f.familia ? 'Van: {x}' : 'Con: {x}', { x: f.acomp.join(', ') })) : null,
          f.datos.prueba ? ctx.el('span', { class: 'ad-prueba' }, 'Prueba ', ctx.el('button', { type: 'button', class: 'btn-link', onclick: () => borrar(f.id) }, 'Borrar')) : null),
        ctx.el('td', {}, ctx.el('span', { class: `ad-estado ${f.estado}` }, ESTADO[f.estado]), ingresos(f)),
        ctx.el('td', {}, f.estado === 'si' ? String(f.personas) + (f.ninos ? ` + ${tr('{n} niños', { n: f.ninos })}` : '') : '—'),
        ctx.el('td', {}, f.invitado?.mesa || mesaDe.get(f.datos.inv) || ''),
        cols.map(([k]) => ctx.el('td', {}, f.datos[k] || '')),
        ctx.el('td', {}, f.fecha ? fechaHora(f.fecha) : (f.invitado?.codigo ? enlace('Recordar', wa(armarTexto(admin().textoRecordatorio || TEXTO_RECORDATORIO(), f.invitado), f.invitado.telefono), 'btn btn-chico btn-wa') : '')))))));
    const vis = visibles();
    tarjetas.replaceChildren(...(vis.length ? vis.map((f) => tarjetaResp(f, cols)) : [ctx.el('p', { class: 'ayuda' }, 'No hay respuestas con ese filtro.')]));
  };
  const chips = ctx.el('div', { class: 'ad-filtros' }, [['todos', `${tr('Todos')} (${filas.length})`], ['si', `✓ ${tr('Asisten')} (${st.van.length})`], ['no', `✗ ${tr('No asisten')} (${st.noVan.length})`],
    ...(conLista() ? [['pend', `⏳ ${tr('Sin respuesta')} (${st.sinResponder.length})`]] : []),
    ...(filas.some((f) => f.sinUsar > 0) ? [['pases', `${tr('Pases sin usar')} (${filas.filter((f) => f.sinUsar > 0).length})`]] : [])].map(([v, t]) => {
    const b = ctx.el('button', { type: 'button', class: `ad-chip${v === filtro ? ' activo' : ''}`, onclick: () => { filtro = v; chips.querySelectorAll('.ad-chip').forEach((x) => x.classList.toggle('activo', x === b)); pintar(); } }, t);
    return b;
  }));
  const ordenar = ctx.el('select', { class: 'ad-orden', 'aria-label': 'Ordenar' }, ctx.el('option', { value: 'fecha' }, 'Más recientes'), ctx.el('option', { value: 'nombre' }, 'Por nombre'));
  ordenar.addEventListener('change', () => { orden = ordenar.value; pintar(); });
  buscar.addEventListener('input', pintar); pintar();
  const exportar = (soloVan, formato) => {
    const cols = [...preguntas.entries()];
    const lista = filas.filter((f) => !soloVan || f.estado === 'si');
    if (formato === 'csv') {
      descargarCSV(soloVan ? 'confirmados.csv' : 'respuestas.csv', ['Invitado', 'Estado', 'Acompañantes', 'Personas', 'Mesa', 'Niños', ...cols.map(([, l]) => l), 'Fecha'],
        lista.map((f) => [f.nombre, tr(ESTADO[f.estado]), f.acomp.join(', '), f.estado === 'si' ? f.personas : 0, f.invitado?.mesa || mesaDe.get(f.datos.inv) || '', f.ninos || '', ...cols.map(([k]) => f.datos[k] || ''), f.fecha ? fechaHora(f.fecha) : '']));
      return;
    }
    // README (ronda 98): el PDF en el idioma del panel
    imprimir(soloVan ? 'Invitados confirmados' : 'Respuestas', `<p>${[tr('{n} personas confirmadas', { n: st.personas }), st.ninos ? tr('{n} niños', { n: st.ninos }) : '', tr('{n} no van', { n: st.noVan.length }), conLista() ? tr('{n} sin confirmar', { n: st.sinResponder.length }) : ''].filter(Boolean).join(' · ')}</p>
      <table><tr><th>${tr('Invitado')}</th><th>${tr('Estado')}</th><th>${tr('Personas')}</th>${cols.map(([, l]) => `<th>${esc(l)}</th>`).join('')}<th>${tr('Fecha')}</th></tr>${lista.map((f) => `<tr><td><b>${esc(f.nombre)}</b>${f.acomp.length ? `<br><small>${esc(tr(f.familia ? 'Van: {x}' : 'Con: {x}', { x: f.acomp.join(', ') }))}</small>` : ''}</td><td class="${f.estado}">${tr(ESTADO[f.estado])}</td><td>${f.estado === 'si' ? f.personas : '—'}${f.ninos ? ` + ${tr('{n} niños', { n: f.ninos })}` : ''}</td>${cols.map(([k]) => `<td>${esc(f.datos[k] || '')}</td>`).join('')}<td>${f.fecha ? fechaHora(f.fecha) : ''}</td></tr>`).join('')}</table>`);
  };
  const soloVan = ctx.el('input', { type: 'checkbox' });
  const borrar = async (id) => {
    if (!confirm('¿Borrar esta respuesta de prueba?')) return;
    try { await ctx.api(`/respuestas?r=${id}`, { method: 'DELETE' }); respuestas = respuestas.filter((x) => x.id !== id); ctx.redibujar(); } catch (e) { ctx.aviso(e.message, true); }
  };
  return [
    numerosConteo(st),
    ctx.el('div', { class: 'ad-exportar' },
      boton('Exportar Excel', () => exportar(soloVan.checked, 'csv'), 'btn btn-sec'), boton('Descargar PDF', () => exportar(soloVan.checked, 'pdf'), 'btn btn-sec'),
      ctx.el('label', { class: 'ad-check' }, soloVan, ' Solo confirmados')),
    tarjeta('Confirmaciones', ctx.el('div', { class: 'ad-barra' }, chips, ctx.el('div', { class: 'ad-barra-der' }, buscar, ordenar)), tarjetas, avisosRespuestas()),
  ];
}
// README (ronda 172): Recordatorios en su pestaña (solo con lista de invitados): el texto arriba, los dos botones y una tabla
// con cada invitado sin confirmar y su botón (como la lista de Enviar)
// README (ronda 174): «Invitados»: quién puede entrar (las tarjetas, sin ventana) y la lista. Siempre visible, aunque el plan no
// incluya la lista (sus tarjetas lo dicen) o todavía no se haya cargado
function vistaInvitados() {
  const acceso = ctx.cajaAcceso ? tarjeta(null, ctx.cajaAcceso(() => ctx.redibujarAdmin?.())) : null;
  if (esSimple()) return [acceso];
  return [acceso, conLista() && ctx.listaInvitados ? tarjeta(null, ctx.listaInvitados({ titulo: 'Invitados' }))
    : tarjeta('Invitados', ctx.el('p', { class: 'ayuda' }, 'Con «Lista de invitados» o «Lista + PIN», cada invitado recibe su link personal (con su nombre, pases y mesa) y aquí se carga la lista.'))];
}
function vistaRecordatorios() {
  const st = estadisticas();
  const pendientes = st.sinResponder.filter((i) => i.codigo).sort((a, b) => !!a.abierto - !!b.abierto);
  const texto = (i) => armarTexto(admin().textoRecordatorio || TEXTO_RECORDATORIO(), i);
  const tanda = (lista) => enviarEnTanda(lista, { tipo: 'recordatorio', texto, titulo: 'Recordatorios' });
  const fila = (i) => ctx.el('div', { class: 'ad-link-fila' },
    ctx.el('div', { class: 'ad-link-quien' }, ctx.el('strong', {}, i.nombre), ctx.el('small', {}, [i.abierto && Number(i.visitas) > 1 ? tr('Lo abrió') + ` (${i.visitas})` : '', i.recordado ? `${tr('Recordado')} ✓` : '', i.telefono ? `📱 ${i.telefono}` : ''].filter(Boolean).join(' · '))),
    ctx.el('div', { class: 'ad-link-estado' }, ctx.el('span', { class: `ad-estado ${i.abierto ? 'abrio' : 'pend'}` }, i.abierto ? 'Lo abrió' : 'No lo abrió')),
    ctx.el('div', { class: 'ad-acciones' }, ctx.el('a', { class: 'btn btn-chico btn-wa', href: wa(texto(i), i.telefono), target: '_blank', rel: 'noopener',
      onclick: () => ctx.api('/enviado', { method: 'POST', body: JSON.stringify({ codigo: i.codigo, tipo: 'recordatorio' }) }).catch(() => {}) }, ...conIcono('Recordar'))));
  return [tarjeta(tr('Recordatorios ({n} sin confirmar)', { n: pendientes.length }),
    ctx.el('p', { class: 'ayuda' }, 'Un mensaje de WhatsApp para cada invitado que todavía no confirmó (se abre WhatsApp con el texto listo para enviar).'),
    editorTexto('textoRecordatorio', TEXTO_RECORDATORIO, 'Texto del recordatorio', '{invitado} es el nombre del invitado, {link} su link personal, {pin} su PIN (si hay), {cierre} la fecha límite y {nombres} los de ustedes.'),
    pendientes.length ? ctx.el('div', { class: 'ad-botones' },
      boton(`${tr('Recordar a todos')} (${pendientes.length})`, () => tanda(pendientes), 'btn btn-wa'),
      pendientes.some((i) => i.abierto) && pendientes.some((i) => !i.abierto) ? boton(`${tr('Solo a los que no lo abrieron')} (${pendientes.filter((i) => !i.abierto).length})`, () => tanda(pendientes.filter((i) => !i.abierto)), 'btn btn-sec btn-chico') : null) : null,
    pendientes.length ? ctx.el('div', { class: 'ad-links-lista' }, pendientes.map(fila)) : ctx.el('p', { class: 'ayuda' }, '¡Ya respondieron todos!'),
    cierre() ? ctx.el('label', { class: 'ad-check' }, (() => { const c = ctx.el('input', { type: 'checkbox', checked: admin().avisosMail !== false }); c.addEventListener('change', () => guardarAdmin({ avisosMail: c.checked })); return c; })(),
      ' Avisarme por mail 7, 3 y 1 día antes del cierre si hay invitados sin responder') : null)];
}
const si = (x) => !!x;
// Avisos por mail de respuestas nuevas: lo elige el cliente (si no, todo se ve aquí, como siempre)
function avisosRespuestas() {
  const actual = admin().avisoRespuestas || 'no';
  const s = ctx.el('select', { class: 'ad-select', 'aria-label': 'Avisos por mail de las respuestas' },
    [['no', 'No, las veo aquí en el panel'], ['cada', 'Sí, un mail por cada respuesta'], ['diario', 'Sí, un resumen por día']].map(([v, t]) => ctx.el('option', { value: v, selected: v === actual }, t)));
  s.addEventListener('change', () => { guardarAdmin({ avisoRespuestas: s.value }); ctx.aviso(s.value === 'no' ? 'Listo: sin avisos por mail' : 'Listo: los avisos llegan al mail de la cuenta'); });
  return ctx.el('div', { class: 'ad-avisos' }, ctx.el('label', { class: 'ad-avisos-et' }, 'Avisarme por mail las respuestas nuevas'), s,
    ctx.el('p', { class: 'ayuda' }, 'Llegan al mail con el que se compró o se entra a la invitación. Con "un mail por cada respuesta", hasta 20 por día; las demás llegan juntas al día siguiente.'));
}

function vistaMensajes() {
  const canciones = (respuestas || []).filter((r) => r.tipo === 'cancion');
  const norm = (x) => String(x || '').trim().toLowerCase();
  const cancionDe = (d) => canciones.filter((c) => (d.inv && c.datos.inv === d.inv) || (c.datos.nombre && norm(c.datos.nombre) === norm(d.nombre))).map((c) => c.datos.cancion).filter(Boolean);
  const msgs = ultimas().filter((x) => x.datos.mensaje).map((x) => ({ nombre: x.datos.nombre || '—', texto: x.datos.mensaje, fecha: x.creado, asiste: x.datos.asiste === 'Si', personas: cuantos(x.datos), canciones: cancionDe(x.datos) }));
  if (!msgs.length) return [tarjeta('Mensajes', ctx.el('p', { class: 'ayuda' }, publicada() ? 'Todavía no hay mensajes. Al confirmar, cada invitado puede dejarles unas palabras.' : 'Cuando la invitación esté publicada, aquí aparecen los mensajes que dejen los invitados al confirmar.'))];
  // El destacado va rotando, como una conversación
  const destacado = ctx.el('div', { class: 'ad-destacado', 'aria-live': 'polite' });
  let i = 0;
  const mostrar = () => { const m = msgs[i % msgs.length]; destacado.replaceChildren(ctx.el('p', {}, `“${m.texto}”`), ctx.el('strong', {}, m.nombre)); destacado.classList.remove('entra'); void destacado.offsetWidth; destacado.classList.add('entra'); i++; };
  mostrar();
  const t = setInterval(() => { if (!document.body.contains(destacado)) { clearInterval(t); return; } mostrar(); }, 5000);
  // Últimos mensajes: lista compacta; con muchos, gira sola como una rueda (y se puede mover a mano)
  const iniciales = (n) => String(n).split(/\s+/).filter((x) => /\p{L}/u.test(x)).slice(0, 2).map((x) => x.match(/\p{L}/u)[0].toUpperCase()).join('') || '·';
  const item = (m) => ctx.el('li', { class: 'ad-msg' },
    ctx.el('span', { class: 'ad-avatar', 'aria-hidden': 'true' }, iniciales(m.nombre)),
    ctx.el('div', { class: 'ad-msg-cuerpo' },
      ctx.el('p', { class: 'ad-msg-quien' }, ctx.el('strong', {}, m.nombre), m.asiste && m.personas > 1 ? ` · ${tr('{n} personas', { n: m.personas })}` : ''),
      ctx.el('p', { class: 'ad-msg-texto' }, `«${m.texto}»`),
      ...m.canciones.slice(0, 2).map((c) => ctx.el('p', { class: 'ad-msg-cancion' }, ctx.el('span', { class: 'ad-ico', html: ICONO_NOTA }), c))),
    ctx.el('span', { class: `ad-msg-estado ${m.asiste ? 'si' : 'no'}` }, m.asiste ? 'Asiste' : 'No puede'));
  const lista = ctx.el('ul', { class: 'ad-msgs' }, msgs.map(item));
  const rueda = ctx.el('div', { class: 'ad-rueda', tabindex: '0', 'aria-label': 'Últimos mensajes' }, lista);
  if (msgs.length > 4) {
    lista.append(...msgs.map(item).map((li) => { li.setAttribute('aria-hidden', 'true'); return li; })); // copia para que el giro no tenga corte
    let quieto = 0, pos = 0;
    const parar = () => { quieto = Date.now() + 4000; };
    ['pointerdown', 'wheel', 'touchstart', 'focusin', 'mouseenter'].forEach((ev) => rueda.addEventListener(ev, parar, { passive: true }));
    rueda.addEventListener('scroll', () => { if (Date.now() < quieto) pos = rueda.scrollTop; }, { passive: true });
    const girar = () => {
      if (!document.body.contains(rueda)) return;
      const mitad = lista.scrollHeight / 2;
      if (Date.now() > quieto && !document.hidden) { pos += 0.35; if (pos >= mitad) pos -= mitad; rueda.scrollTop = pos; }
      else if (rueda.scrollTop >= mitad) { rueda.scrollTop -= mitad; pos = rueda.scrollTop; }
      requestAnimationFrame(girar);
    };
    requestAnimationFrame(girar);
  }
  return [tarjeta(`${tr('Mensajes')} (${msgs.length})`, destacado,
    ctx.el('div', { class: 'ad-botones' },
      boton('Libro de mensajes', () => libroMensajes(msgs), 'btn btn-chico'),
      boton('Descargar (Excel)', () => descargarCSV('mensajes.csv', ['Invitado', 'Asiste', 'Personas', 'Mensaje', 'Canción', 'Fecha'], msgs.map((m) => [m.nombre, m.asiste ? tr('Sí') : tr('No'), m.asiste ? m.personas : 0, m.texto, m.canciones.join(' / '), fechaHora(m.fecha)])), 'btn btn-sec btn-chico')),
    ctx.el('h3', { class: 'ad-subtitulo' }, 'Últimos mensajes'), rueda)];
}

// README (ronda 169): con el buscador nuevo (en prueba), la lista agrupada por canción: tapa, quién la pidió primero y votos
let cancionesVotadas = null;
const conVotos = () => !!ctx.S.esquema?.pasos?.some((p) => p.campos?.some((c) => c.id === 'canciones.votos'));
function vistaCanciones() {
  if (conVotos() && cancionesVotadas === null) {
    cancionesVotadas = 'cargando';
    ctx.api('/canciones').then((r) => { cancionesVotadas = r.lista || []; ctx.redibujar(); }).catch(() => { cancionesVotadas = []; ctx.redibujar(); });
  }
  const agrupadas = conVotos() && Array.isArray(cancionesVotadas) ? cancionesVotadas : null;
  const lista = (respuestas || []).filter((r) => r.tipo === 'cancion').map((x) => ({ cancion: x.datos.cancion || '', nombre: x.datos.nombre || '', fecha: x.creado }));
  if (!lista.length) return [tarjeta('Canciones', ctx.el('p', { class: 'ayuda' }, 'Todavía no hay canciones sugeridas.'))];
  // README (ronda 81): pasar las canciones a Spotify va con Deluxe (el plan que trae la playlist de Spotify en la invitación).
  // En los otros planes los botones se ven apagados y al tocarlos explican por qué.
  const deluxe = ctx.S.plan?.plan === 'deluxe';
  const AVISO = 'La playlist de Spotify viene con el plan Deluxe: con Deluxe se pasan las canciones sugeridas a Spotify y la playlist se muestra en la invitación.';
  const bloqueado = (texto) => ctx.el('button', { type: 'button', class: 'btn btn-chico btn-sec ad-bloq', 'aria-disabled': 'true', title: AVISO, onclick: () => ctx.aviso(AVISO) }, ctx.el('span', { 'aria-hidden': 'true' }, '🔒 '), ctx.el('span', {}, texto));
  const spotify = (c) => (deluxe ? enlace('Spotify', `https://open.spotify.com/search/${encodeURIComponent(c.cancion)}`, 'btn btn-chico btn-sec') : bloqueado('Spotify'));
  const texto = () => lista.map((c) => c.cancion).join('\n');
  const linkPlaylist = ctx.datos.playlist?.link;
  const actualizar = async (b) => {
    b.disabled = true;
    try { const r = await ctx.api('/playlist', { method: 'POST', body: '{}' }); ctx.aviso(r.cambio ? tr('Listo: la invitación ya muestra la playlist actualizada ({n} canciones).', { n: r.cantidad }) : 'La invitación ya mostraba la playlist al día.'); }
    catch (e) { ctx.aviso(e.message, true); } finally { b.disabled = false; }
  };
  return [tarjeta(`${tr('Canciones sugeridas')} (${lista.length})`,
    deluxe ? null : ctx.el('p', { class: 'ad-aviso-plan' }, ctx.el('span', { 'aria-hidden': 'true' }, '🔒 '), ctx.el('span', {}, AVISO)),
    ctx.el('p', { class: 'ayuda' }, deluxe ? 'Con "Spotify" se abre la búsqueda de cada canción para sumarla a la playlist con un toque. La invitación toma sola las canciones nuevas de la playlist (puede tardar hasta 30 minutos) o al momento con "Actualizar la playlist de la invitación".' : 'Se pueden descargar o copiar todas las canciones.'),
    ctx.el('div', { class: 'ad-botones' },
      boton('Descargar (Excel)', () => descargarCSV('canciones.csv', ['Canción', 'Invitado', 'Fecha'], lista.map((c) => [c.cancion, c.nombre, fechaHora(c.fecha)])), 'btn btn-sec btn-chico'),
      boton('Copiar la lista', () => copiar(texto(), 'Lista copiada'), 'btn btn-sec btn-chico'),
      deluxe && linkPlaylist ? (() => { const b = boton('Actualizar la playlist de la invitación', () => actualizar(b), 'btn btn-chico'); return b; })() : null),
    deluxe ? ctx.el('details', { class: 'ad-plantilla' }, ctx.el('summary', {}, 'Pasar todas a una playlist de Spotify'),
      ctx.el('ol', { class: 'ad-pasos' },
        ctx.el('li', {}, 'Tocar "Copiar y abrir Spotlistr" (se copian todas las canciones).'),
        ctx.el('li', {}, 'Pegar la lista en el cuadro, buscar y entrar con la cuenta de Spotify.'),
        ctx.el('li', {}, 'Revisar las canciones encontradas y guardarlas como playlist.'),
        ctx.el('li', {}, 'Para que sea la de la invitación: pegar el link de esa playlist en Editar invitación → Playlist de Spotify.')),
      ctx.el('div', { class: 'ad-botones' },
        boton('Copiar y abrir Spotlistr', async () => { await copiar(texto(), 'Lista copiada'); window.open('https://www.spotlistr.com/search/textbox', '_blank', 'noopener'); }, 'btn btn-chico'),
        boton('Otra opción: TuneMyMusic', async () => { await copiar(texto(), 'Lista copiada'); window.open('https://www.tunemymusic.com/es/transfer', '_blank', 'noopener'); }, 'btn btn-chico btn-sec')))
      : ctx.el('div', { class: 'ad-botones' }, bloqueado('Pasar todas a una playlist de Spotify')),
    agrupadas ? ctx.el('ul', { class: 'ad-canciones ad-canciones-votos' }, agrupadas.map((c) => ctx.el('li', {},
      c.tapa ? ctx.el('img', { src: c.tapa, alt: '', width: 48, height: 48, loading: 'lazy' }) : ctx.el('span', { class: 'ad-cn-sintapa', 'aria-hidden': 'true' }, '♫'),
      ctx.el('span', { class: 'ad-cn-txt' }, ctx.el('strong', {}, c.titulo), c.artista ? ctx.el('span', {}, ` · ${c.artista}`) : null,
        ctx.el('small', {}, [c.pidio ? tr('Lo pidió {n}', { n: c.pidio }) : '', c.votos === 1 ? tr('1 voto') : tr('{n} votos', { n: c.votos })].filter(Boolean).join(' · '))),
      ctx.el('span', { class: 'ad-acciones' }, ctx.el('span', { class: 'ad-cn-votos', title: tr('Votos') }, `♥ ${c.votos}`), spotify({ cancion: c.artista ? `${c.titulo} ${c.artista}` : c.titulo })))))
    : ctx.el('ul', { class: 'ad-canciones' }, lista.map((c) => ctx.el('li', {}, ctx.el('span', {}, `🎵 ${c.cancion}`, c.nombre ? ctx.el('small', {}, ` · ${c.nombre}`) : null),
      ctx.el('span', { class: 'ad-acciones' }, ctx.el('small', {}, fechaHora(c.fecha)), spotify(c))))))];
}

// README (ronda 166): «Ya hice mi regalo»: quién regaló qué, su mensaje y la respuesta de los anfitriones
function vistaRegalos() {
  if (regalosRecibidos === null) {
    regalosRecibidos = 'cargando';
    ctx.api('/regalos').then((r) => { regalosRecibidos = r.regalos || []; ctx.redibujar(); }).catch((e) => { regalosRecibidos = []; ctx.aviso(e.message, true); ctx.redibujar(); });
  }
  if (regalosRecibidos === 'cargando') return [tarjeta('', ctx.el('p', { class: 'ayuda' }, 'Cargando…'))];
  const lista = regalosRecibidos;
  const ayuda = ctx.el('p', { class: 'ayuda' }, 'Cuando un invitado toca «Ya hice mi regalo» en la lista simbólica, aparece acá con su mensaje. Si dejó su email, la respuesta le llega por mail; si no, la ve en la invitación, en ese regalo.');
  if (!lista.length) return [tarjeta('', ayuda, ctx.el('p', { class: 'ayuda' }, 'Todavía no hay avisos de regalos.'))];
  const nombreDe = (r) => r.regaloNombre || tr('Aporte libre');
  const fila = (r) => {
    const caja = ctx.el('li', { class: 'ad-regalo' });
    const dibujar = () => {
      const area = ctx.el('textarea', { rows: 2, maxlength: 600, placeholder: tr('Escribe tu respuesta…') });
      area.value = r.respuesta || '';
      const enviar = boton(r.respuesta ? 'Actualizar respuesta' : 'Responder', async () => {
        if (!area.value.trim()) { ctx.aviso('Escribe la respuesta.', true); return; }
        enviar.disabled = true;
        try { const x = await ctx.api('/regaloResponder', { method: 'POST', body: JSON.stringify({ id: r.id, texto: area.value }) }); r.respuesta = area.value.trim(); r.respondido = new Date().toISOString(); ctx.aviso(x.mail ? 'Respuesta enviada por mail' : 'Respuesta guardada: la verá en la invitación'); dibujar(); }
        catch (e) { ctx.aviso(e.message, true); enviar.disabled = false; }
      }, 'btn btn-chico');
      const borrar = boton('Quitar', async () => {
        if (!confirm(tr('¿Quitar este aviso? Si el regalo era de un solo uso, vuelve a estar disponible.'))) return;
        try { await ctx.api('/regaloBorrar', { method: 'POST', body: JSON.stringify({ id: r.id }) }); regalosRecibidos = regalosRecibidos.filter((x) => x.id !== r.id); ctx.redibujar(); } catch (e) { ctx.aviso(e.message, true); }
      }, 'btn btn-chico btn-sec');
      caja.replaceChildren(
        ctx.el('div', { class: 'ad-regalo-cab' }, ctx.el('strong', {}, `🎁 ${nombreDe(r)}`), ctx.el('small', {}, fechaHora(r.creado))),
        ctx.el('p', {}, ctx.el('b', {}, r.nombre), r.conEmail ? ctx.el('small', {}, ` · ${r.email}`) : null),
        r.mensaje ? ctx.el('p', { class: 'ad-regalo-msj' }, `«${r.mensaje}»`) : null,
        r.respuesta ? ctx.el('p', { class: 'ad-regalo-resp' }, ctx.el('small', {}, tr('Tu respuesta:') + ' '), r.respuesta) : null,
        area, ctx.el('div', { class: 'ad-botones' }, enviar, borrar));
    };
    dibujar();
    return caja;
  };
  const porRegalo = {};
  for (const r of lista) porRegalo[nombreDe(r)] = (porRegalo[nombreDe(r)] || 0) + 1;
  return [tarjeta(`${tr('Regalos recibidos')} (${lista.length})`, ayuda,
    ctx.el('div', { class: 'ad-botones' }, boton('Descargar (Excel)', () => descargarCSV('regalos.csv', ['Regalo', 'Invitado', 'Mensaje', 'Respuesta', 'Fecha'], lista.map((r) => [nombreDe(r), r.nombre, r.mensaje || '', r.respuesta || '', fechaHora(r.creado)])), 'btn btn-sec btn-chico')),
    ctx.el('p', { class: 'ayuda' }, Object.entries(porRegalo).map(([k, n]) => `${k}: ${n}`).join(' · ')),
    ctx.el('ul', { class: 'ad-regalos' }, lista.map(fila)))];
}

// Mesas: los invitados de la lista con su número de mesa; croquis con un asiento por persona
// README (ronda 173): quiénes ocupan lugar en las mesas. Con lista: los invitados (los que no respondieron, como posibles);
// sin lista: cada confirmación es un «invitado» con sus acompañantes, y su mesa se guarda en la respuesta. Los niños no ocupan lugar.
function datosMesas() {
  const st = estadisticas();
  // Lugares de una confirmación: los nombres que vinieron y, si dijo más personas que nombres, «Nombre +1»…
  const lugaresDe = (d) => {
    const g = genteDe(d), total = cuantos(d), base = String(g[0] || d.nombre || '—').split(' ')[0]; // README (ronda 173): los niños no (menú y mesa aparte)
    return [...g, ...Array.from({ length: Math.max(0, total - g.length) }, (_, k) => `${base} +${k + 1}`)];
  };
  if (!conLista()) {
    const lista = st.van.map((x) => ({ codigo: `r${x.id}`, nombre: x.datos.nombre || '—', mesa: x.datos.mesa || '', resp: x }));
    return { st, lista, sinLista: true, estadoDe: () => 'si', personasDe: (i) => lugaresDe(i.resp.datos),
      cambiar: async (i, mesa) => { await ctx.api('/respuesta-mesa', { method: 'POST', body: JSON.stringify({ r: i.resp.id, mesa }) }); i.mesa = mesa; i.resp.datos.mesa = mesa; } };
  }
  const respuestaDe = new Map(st.filas.map((x) => [x.datos.inv, x.datos]));
  // README (ronda 78): como en las apps de organización: los que no van salen de las mesas; los que no respondieron
  // cuentan como posibles hasta la fecha límite (o el día del evento, si no hay o es ese día) y después quedan en rojo
  const estadoDe = (i) => { const d = respuestaDe.get(i.codigo); return d?.asiste === 'Si' ? 'si' : d?.asiste === 'No' ? 'no' : vencioPlazo() ? 'vencido' : 'pend'; };
  const personasDe = (i) => {
    const d = respuestaDe.get(i.codigo), e = estadoDe(i);
    if (e === 'no' || e === 'vencido') return [];
    if (e === 'si') return lugaresDe(d);
    const base = separar(i.integrantes).length ? separar(i.integrantes) : [i.nombre];
    return [...base, ...Array.from({ length: Number(i.pases) || 0 }, (_, k) => `${base[0]} +${k + 1}`)].map((n) => `${n}\u200b`); // marca: posible
  };
  return { st, lista: st.lista, sinLista: false, estadoDe, personasDe, cambiar: async (i, mesa) => { i.mesa = mesa; await ctx.guardarInvitados(); } };
}
// Personas que todavía no tienen mesa (Resumen)
const personasSinMesa = () => { const m = datosMesas(); return m.lista.filter((i) => !String(i.mesa || '').trim()).reduce((n, i) => n + m.personasDe(i).length, 0); };
// README (ronda 185): el mismo plano del organizador de mesas (plano o lista, mesas de todas las formas, elementos del salón,
// arrastrar a los invitados, novios o agasajado sentados). Con lista: los invitados (los que no respondieron, como posibles;
// los que no van, afuera). Sin lista: cada confirmación con sus acompañantes (su mesa se guarda en la respuesta).
let planoInv = null;
function imprimirHoja(titulo, cuerpo, css = '') {
  const w = window.open('', '_blank');
  if (!w) { ctx.aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
  w.document.write(`<!doctype html><html lang="${idiomaPanel()}"><head><meta charset="utf-8"><title>${esc(tr(titulo))}</title>
<link rel="stylesheet" href="${location.origin}/comun/fonts/google/abril-fatface+great-vibes+jost.css">
<style>body{font:13px/1.45 Jost,system-ui,sans-serif;color:#1f2421;margin:18px}@media print{.no-imprimir{display:none}}${css}</style></head>
<body><p class="no-imprimir"><button onclick="print()">${esc(tr('Imprimir o guardar en PDF'))}</button></p>${cuerpo}
<script>Promise.all([...document.images].map(function(i){return i.decode().catch(function(){})})).then(function(){return document.fonts&&document.fonts.ready}).then(function(){setTimeout(function(){print()},400)})<\/script></body></html>`);
  w.document.close();
}
// README (ronda 185): Mesas con sub-pestañas, como el organizador de mesas: Organizar (el plano), Busca tu mesa (la tarjeta con
// el QR para la entrada) y Estilo (foto, colores y tipografía de la página «Busca tu mesa»)
let subMesas = 'organizar', estilosMesa = null;
const linkMesa = () => `${ctx.S.empresa?.host ? `https://${ctx.S.empresa.host}` : location.origin}/mesa/${ctx.S.evento.id}`; // README (ronda 174): con el dominio propio
function vistaMesas() {
  // «Busca tu mesa» ya no se activa con un switch: queda abierta con el plan
  if (admin().buscaMesa !== true && !bloqueo('mesas')) guardarAdmin({ buscaMesa: true });
  const SUB = [['organizar', 'Organizar', 'mesas'], ['busca', 'Busca tu mesa', 'qr'], ['estilo', 'Estilo', 'diseno']];
  const pestanas = ctx.el('div', { class: 'ad-subtabs', role: 'tablist' }, SUB.map(([id, t, ic]) => ctx.el('button', { type: 'button', role: 'tab', class: `ad-subtab${subMesas === id ? ' activo' : ''}`, 'aria-selected': String(subMesas === id),
    onclick: () => { if (subMesas === id) return; subMesas = id; ctx.redibujar(); } }, ctx.el('span', { class: 'ad-subtab-ico', html: iconoMesas(ic, 16) }), tr(t))));
  document.body.classList.toggle('mp-sub-plano', subMesas === 'organizar');
  const cuerpo = subMesas === 'busca' ? vistaMesasBusca() : subMesas === 'estilo' ? vistaMesasEstilo() : vistaMesasOrganizar();
  return [pestanas, ...cuerpo];
}
// Paletas y tipografías (las mismas del organizador de mesas)
async function cargarEstilosMesa() {
  if (!estilosMesa) estilosMesa = await fetch('/api/mesas/estilos').then((r) => r.json());
  return estilosMesa;
}
const TIPO_MESA = { boda: 'Boda', 15: 'Fiesta de 15', cumple: 'Cumpleaños', bautismo: 'Bautismo', comunion: 'Comunión', graduacion: 'Graduación', infantil: 'Cumpleaños infantil', babyshower: 'Baby shower', navidad: 'Navidad', empresarial: 'Evento empresarial' };
const tipoEventoTexto = () => (TIPO_MESA[ctx.S.evento.tipo] ? tr(TIPO_MESA[ctx.S.evento.tipo]) : '');
const fechaEventoTexto = () => { const f = diaEvento(); if (!f) return ''; try { return new Intl.DateTimeFormat(idiomaPanel(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f}T12:00:00Z`)); } catch { return fechaTexto(f); } };
const estiloMesa = () => ({ paleta: 'blanco', forma: 'circulo', ...(admin().estiloMesa || {}) });
function vistaMesasBusca() {
  const link = linkMesa();
  const imgCaja = ctx.el('div', { class: 'mp-tarjeta-qr cargando' }, ctx.el('p', { class: 'ayuda' }, tr('Armando la tarjeta…')));
  let png = null, blob = null;
  cargarEstilosMesa().then(async (es) => {
    const cv = await dibujarTarjetaQR({ estilo: estiloMesa(), paletas: es.paletas, fuentes: es.fuentes, titulo: nombres(), subtitulo: tipoEventoTexto(), fecha: fechaEventoTexto(), link, tr });
    png = cv.toDataURL('image/png'); cv.toBlob((b) => { blob = b; }, 'image/png');
    imgCaja.classList.remove('cargando');
    imgCaja.replaceChildren(ctx.el('img', { src: png, alt: tr('Tarjeta con el QR de «Busca tu mesa»') }));
  }).catch(() => imgCaja.replaceChildren(ctx.el('p', { class: 'ayuda' }, tr('No se pudo armar la tarjeta.'))));
  const archivo = 'busca-tu-mesa.png';
  const msg = ctx.el('textarea', { class: 'mp-msg', rows: 4 });
  msg.value = `${tr('Encuentra tu mesa para {nombres}:', { nombres: nombres() })}\n${link}`;
  const bajar = () => { if (!png) return; const a = ctx.el('a', { href: png, download: archivo }); document.body.append(a); a.click(); a.remove(); };
  const compartir = async () => {
    if (!blob) return;
    const f = new File([blob], archivo, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: msg.value }); } catch { /* cancelado */ } return; }
    if (navigator.share) { try { await navigator.share({ text: msg.value }); } catch { /* cancelado */ } return; }
    copiar(msg.value, 'Mensaje copiado');
  };
  const imprimir = () => png && imprimirHoja('Busca tu mesa', `<div class="hoja"><img src="${png}"></div>`, '@page{size:A5;margin:0}body{margin:0}.no-imprimir{position:fixed;top:8px;left:8px}.hoja{height:100vh;display:flex;align-items:center;justify-content:center;padding:8mm;box-sizing:border-box}img{max-width:100%;max-height:100%}');
  const columna = ctx.el('div', { class: 'mp-qr-col' },
    ctx.el('h3', {}, tr('Link para tus invitados')),
    ctx.el('div', { class: 'aq-linkbox mp-linkbox' }, ctx.el('code', {}, link), boton('Copiar', () => copiar(link, 'Link copiado'), 'btn btn-sec btn-chico')),
    ctx.el('label', { class: 'aq-etiqueta' }, tr('Mensaje para WhatsApp')), msg,
    ctx.el('div', { class: 'mp-qr-botones' },
      ctx.el('a', { class: 'btn btn-wa', href: '#', onclick: (e) => { e.preventDefault(); window.open(wa(msg.value), '_blank', 'noopener'); } }, tr('Enviar por WhatsApp')),
      boton('Compartir…', compartir, 'btn btn-sec'), boton('Copiar mensaje', () => copiar(msg.value, 'Mensaje copiado'), 'btn btn-sec'),
      boton('Descargar imagen', bajar, 'btn btn-sec'), boton('Imprimir / PDF', imprimir, 'btn btn-sec'), enlace('Ver la página', link, 'btn btn-sec'),
      boton('Cambiar el diseño', () => { subMesas = 'estilo'; ctx.redibujar(); }, 'btn-link')),
    ctx.el('p', { class: 'ayuda' }, tr('Imprímela para la entrada del salón, las mesas o la barra: al escanearla, cada invitado escribe su nombre y ve su mesa.')));
  return [publicada() ? null : ctx.el('p', { class: 'ayuda ad-aviso-sub' }, tr('La página «Busca tu mesa» se abre para los invitados cuando la invitación está publicada. Ya puedes preparar la tarjeta.')),
    tarjeta(null, ctx.el('div', { class: 'mp-qr' }, imgCaja, columna))];
}
function vistaMesasEstilo() {
  const caja = ctx.el('div', { class: 'mp-diseno' }, ctx.el('p', { class: 'ayuda' }, tr('Cargando…')));
  const vista = `${linkMesa()}?vista=1`;
  cargarEstilosMesa().then((es) => {
    const e = estiloMesa();
    if (!admin().estiloMesa) guardarAdmin({ estiloMesa: { ...e } }); // así la página publicada es igual a la vista previa
    const previa = ctx.el('iframe', { class: 'mp-previa', title: tr('Vista previa de «Busca tu mesa»'), src: vista, loading: 'lazy' });
    const guardar = async () => { await guardarAdmin({ estiloMesa: { ...e } }); previa.src = `${vista}&r=${Date.now()}`; };
    const { fotoCaja, paletas, fuente } = editorEstilo({ el: ctx.el, tr, icono: iconoMesas, e, paletas: es.paletas, fuentes: es.fuentes, titulo: nombres(), guardar, aviso: ctx.aviso,
      subir: async (b) => { const f = new FormData(); f.append('archivo', new File([b], 'mesa.jpg', { type: b.type })); return (await ctx.api('/archivo', { method: 'POST', body: f })).url; } });
    caja.replaceChildren(ctx.el('div', { class: 'mp-diseno-campos' }, tarjeta(tr('Estilo de «Busca tu mesa»'),
      ctx.el('h3', { class: 'ad-subtitulo' }, tr('Foto')), fotoCaja,
      ctx.el('h3', { class: 'ad-subtitulo' }, tr('Colores')), paletas,
      ctx.el('h3', { class: 'ad-subtitulo' }, tr('Tipografía del nombre')), fuente)),
    ctx.el('div', { class: 'mp-previa-col' }, ctx.el('div', { class: 'mp-celular' }, previa), enlace('Abrir en otra pestaña', vista, 'btn btn-sec btn-chico')));
  }).catch((er) => caja.replaceChildren(ctx.el('p', { class: 'ayuda' }, er.message)));
  return [caja];
}
function vistaMesasOrganizar() {
  const md = datosMesas();
  const vivos = md.lista.filter((i) => md.estadoDe(i) !== 'no');
  const noVan = md.sinLista ? [] : md.lista.filter((i) => md.estadoDe(i) === 'no');
  const ad = admin();
  const D = {
    mesas: { tipo: ctx.S.evento.tipo === 'boda' ? 'boda' : ctx.S.evento.tipo, plano: { mesas: [...(ad.plano?.mesas || [])], elementos: [...(ad.plano?.elementos || [])], migrado: true },
      anfitriones: { ...(ad.anfitriones || {}) }, asientos: ad.asientos || 10, vistaPlano: ad.vistaPlano || 'plano' },
    invitados: vivos, nombres: ctx.datos.nombres || {},
  };
  // Mesas que ya tenían número (de la lista vieja) y no están en el plano: el plano las agrega solo
  const previo = new Map(vivos.map((i) => [i, String(i.mesa || '')]));
  const guardarLista = async () => {
    const cambiados = vivos.filter((i) => previo.get(i) !== String(i.mesa || ''));
    cambiados.forEach((i) => previo.set(i, String(i.mesa || '')));
    if (!cambiados.length) return;
    try {
      if (md.sinLista) for (const i of cambiados) await md.cambiar(i, i.mesa || '');
      else await ctx.guardarInvitados();
    } catch (e) { ctx.aviso(e.message, true); }
  };
  const guardarAjustes = async (c) => {
    const x = {};
    if (c.plano) x.plano = c.plano;
    if (c.anfitriones) x.anfitriones = c.anfitriones;
    if (c.vistaPlano) x.vistaPlano = c.vistaPlano;
    if (Object.keys(x).length) await guardarAdmin(x);
  };
  planoInv = crearPlano({ D, el: ctx.el, icono: iconoMesas, aviso: ctx.aviso, tr, estado: () => {}, guardarAjustes, guardarLista,
    abrirModal: (t, ...c) => ctx.abrirModal(tr(t), ...c), cerrarModal: () => document.querySelector('#modal')?.close?.(),
    personasDe: (i) => md.personasDe(i).length,
    editarInvitado: () => (md.sinLista ? ctx.aviso('Sin lista de invitados, las mesas se arman con los que confirmaron.') : editarLista()),
    titulo: () => nombres(), imprimirHTML: imprimirHoja });
  const ayudaMesas = ctx.el('p', { class: 'ayuda' }, md.sinLista
    ? 'Sin lista de invitados, las mesas se arman con los que confirmaron: cada uno con sus acompañantes.'
    : vencioPlazo()
      ? 'Ya pasó la fecha límite para confirmar: los que no respondieron no cuentan. Conviene quitarlos o reorganizar esas mesas.'
      : tr('Los que todavía no respondieron cuentan como posibles (con sus pases) hasta {plazo}; después dejan de contar. Los que avisaron que no van salen de las mesas.', { plazo: plazoTexto() }));
  return [
    md.lista.length ? null : tarjeta(null, ctx.el('p', { class: 'ayuda' }, md.sinLista
      ? 'Cuando lleguen las confirmaciones, aparecen aquí para sentarlas. Mientras tanto ya puedes armar el plano del salón.'
      : 'Carga la lista de invitados para sentarlos. Mientras tanto ya puedes armar el plano del salón.'),
      md.sinLista ? null : ctx.el('div', { class: 'ad-botones' }, boton('Editar lista de invitados', editarLista, 'btn btn-sec btn-chico'))),
    md.lista.length ? ayudaMesas : null,
    planoInv.raiz,
    noVan.length ? tarjeta(tr('No van ({n})', { n: noVan.length }), ctx.el('p', { class: 'ayuda' }, 'Avisaron que no van: ya no ocupan lugar en las mesas.'),
      ctx.el('ul', {}, noVan.map((i) => ctx.el('li', {}, i.nombre, i.mesa ? ctx.el('small', {}, ` · ${tr('tenía mesa {n}', { n: i.mesa })}`) : null)))) : null,
  ];
}

// Álbum de fotos con Albunear. Con Deluxe viene el Classic sin cargo (el código de regalo lo pide el
// servidor a Albunear); pasar a Platinum cuesta solo la diferencia. Con un link propio, la pestaña no aparece.
const albumActivo = () => ctx.datos.secciones?.album === true;
const albumPropio = () => ctx.datos.album?.origen === 'propio';
// README (ronda 108): activar el álbum Classic incluido en Deluxe: se crea ya armado (tipo de evento, nombres, fecha, el
// estilo de la invitación y la foto de la sección) y queda vinculado. Se administra desde esta misma pestaña.
async function activarAlbum(b) {
  if (b) b.disabled = true;
  try {
    const x = await ctx.api('/albunear', { method: 'POST', body: '{}' });
    ctx.datos.secciones = { ...(ctx.datos.secciones || {}), album: true, instagram: false };
    ctx.datos.album = { ...(ctx.datos.album || {}), origen: 'albunear', ...(x.album?.link ? { albunear: x.album.link } : {}) };
    ctx.aviso(tr('¡Listo! El álbum QR ya está activo en tu invitación.'));
    ctx.redibujarAdmin?.();
  } catch (e) {
    if (b) b.disabled = false;
    if (e.datos?.entrar) { ctx.aviso(e.message, true); setTimeout(() => { location.href = e.datos.entrar; }, 1800); return; }
    ctx.aviso(e.message, true);
  }
}
function vistaAlbum() {
  const caja = ctx.el('section', { class: 'ad-tarjeta ad-albunear' }, ctx.el('p', { class: 'ayuda' }, 'Cargando…'));
  const logo = ctx.el('img', { src: '/comun/img/albunear.svg', alt: 'Albunear', class: 'ad-alb-logo', width: 160, height: 50 });
  const boda = ctx.S.evento.tipo === 'boda';
  // En bodas, en plural (ustedes); en los demás eventos, en singular (tú)
  const descripcion = () => ctx.el('p', { class: 'ad-alb-texto' }, boda
    ? 'Los invitados suben sus fotos y videos del evento escaneando un QR, sin descargar nada, y ustedes las tienen todas en un solo lugar.'
    : 'Los invitados suben sus fotos y videos del evento escaneando un QR, sin descargar nada, y tú las tienes todas en un solo lugar.');
  (async () => {
    let r = { incluido: false, crear: 'https://albunear.com/empezar', album: null };
    try { r = await ctx.api('/albunear'); } catch { /* sin conexión: quedan los links generales */ }
    const deluxe = !!r.incluido, deluxeSinPagar = !deluxe && ctx.S.plan?.plan === 'deluxe';
    // README (ronda 122): evento Duo de un profesional: el álbum QR conectado, administrado desde acá (sin nada que lleve a Albunear)
    if (ctx.S.empresa && (r.duo || ctx.S.empresa.duo)) {
      const linkDuo = r.album?.link || ctx.datos.album?.albunear;
      if (linkDuo && albumActivo()) {
        const { vistaAlbumQr } = await import('/panel/album-qr.js?v=186b');
        caja.replaceWith(vistaAlbumQr(ctx, { tr, album: { ...(r.album || {}), link: linkDuo }, empresa: true, mejora: false }));
        return;
      }
      caja.classList.add('ad-alb-oferta');
      caja.replaceChildren(ctx.el('h2', {}, 'Álbum de fotos compartido'), descripcion(),
        ctx.el('p', { class: 'ad-alb-texto' }, 'Este evento incluye el álbum QR. Se crea ya armado con los datos y el estilo de la invitación.'),
        ctx.el('div', { class: 'ad-botones' }, boton('Activar y crear el Álbum', (e) => activarAlbum(e.currentTarget), 'btn btn-albunear')));
      return;
    }
    // Pedido como Duo y todavía sin publicar: el álbum se crea al publicar (con un crédito Duo)
    if (ctx.S.empresa?.duoPedido) {
      caja.classList.add('ad-alb-oferta');
      caja.replaceChildren(ctx.el('h2', {}, 'Álbum de fotos compartido'), descripcion(),
        ctx.el('p', { class: 'ad-alb-texto' }, 'Este evento es Duo: al publicarlo se usa un crédito Duo y el álbum QR se crea y se conecta solo a la invitación y a este panel.'));
      return;
    }
    // README (ronda 87): evento de un profesional: la propuesta de Albunear para sus clientes (sin el álbum incluido). Igual que antes
    if (ctx.S.empresa) {
      const pie = ctx.el('p', { class: 'ad-alb-pie' }, 'No es obligatorio usar el álbum de Albunear: se puede sumar el link de otro proveedor en la sección "Álbum de fotos QR" de la invitación.');
      caja.replaceChildren(logo, ctx.el('h2', {}, 'Álbum de fotos compartido'),
        ctx.el('p', { class: 'ad-alb-texto' }, 'Tus clientes pueden tener un álbum QR listo para usar de Albunear, para que los invitados suban sus fotos y videos del evento escaneando un QR, sin descargar nada, envíen mensajes y mucho más. Lo mejor es que tu cliente tiene todo en un solo lugar: puede descargar las imágenes, cambiar diseños, imprimir el QR, proyectar las fotos durante el evento y mucho más.'),
        ctx.el('div', { class: 'ad-botones' }, enlace('Conoce Albunear', 'https://albunear.com', 'btn btn-albunear')), pie);
      return;
    }
    // Deluxe pagada, con la sección prendida y el álbum creado: se administra todo desde acá
    const link = r.album?.link || ctx.datos.album?.albunear;
    if (deluxe && albumActivo() && link) {
      const { vistaAlbumQr } = await import('/panel/album-qr.js?v=186b');
      caja.replaceWith(vistaAlbumQr(ctx, { tr, album: { ...(r.album || {}), link } }));
      return;
    }
    // Deluxe sin activar (o pedida y todavía sin pagar)
    if (deluxe || deluxeSinPagar) {
      caja.classList.add('ad-alb-oferta');
      caja.replaceChildren(ctx.el('h2', {}, 'Álbum de fotos compartido'),
        ctx.el('div', { class: 'ad-alb-banner deluxe' }, 'Activa la sección "Álbum QR" para usar esta función'),
        descripcion(),
        ctx.el('p', { class: 'ad-alb-texto' }, 'Tu invitación Deluxe incluye el álbum QR Classic, totalmente gratis. ¡Activarlo para comenzar!'),
        ctx.el('p', { class: 'ad-alb-pie' }, 'Activo reemplaza Instagram Wall.'),
        deluxe ? ctx.el('div', { class: 'ad-botones' }, boton('Activar y crear el Álbum', (e) => activarAlbum(e.currentTarget), 'btn btn-albunear'))
          : ctx.el('p', { class: 'ad-alb-nota' }, 'El álbum se crea y se vincula solo a la invitación al publicarla y pagar el plan Deluxe.'),
        enlace('Conocer Albunear', 'https://albunear.com', 'btn-link ad-alb-conocer'));
      return;
    }
    // Gratis, Basic o Premium
    caja.classList.add('ad-alb-oferta');
    caja.replaceChildren(ctx.el('h2', {}, 'Álbum de fotos compartido'),
      ctx.el('div', { class: 'ad-alb-banner deluxe' }, 'Activa Deluxe para tener esta función'),
      descripcion(),
      ctx.el('p', { class: 'ad-alb-nota' }, ctx.el('span', { class: 'ad-alb-verde' }, 'Si la invitación es Deluxe, está incluido el paquete Classic de Albunear sin cargo.'), ctx.el('br'),
        'También puedes tener tu álbum QR, contratándolo en Albunear.', ctx.el('br'), ctx.el('strong', {}, '¡Hay planes gratis!')),
      ctx.el('div', { class: 'ad-botones' }, enlace('Conocer Albunear', 'https://albunear.com', 'btn btn-albunear')));
  })();
  return [caja];
}

// Llegadas: el pase de entrada de cada invitado (QR de su link) y la recepción en la puerta.
// La persona que recibe usa el link de la puerta (sin acceso al panel); aquí se ve en vivo.
let relojLlegadas = null;
function vistaLlegadas() {
  // README (ronda 173): sin lista de invitados, el control se arma con los confirmados (se buscan por nombre)
  // README (ronda 185): el mismo diseño del «Control de acceso» del organizador de mesas (cifras, filtros, buscador, Excel)
  const sinLista = !conLista();
  const activo = ctx.el('input', { type: 'checkbox', checked: !!admin().checkin });
  activo.addEventListener('change', async () => { await guardarAdmin({ checkin: activo.checked }); ctx.redibujar(); });
  const cifras = ctx.el('div', { class: 'ad-numeros' });
  const vivo = ctx.el('div', { class: 'ad-links-lista' });
  const acciones = ctx.el('div', { class: 'ad-botones' });
  const qrCaja = ctx.el('div', { class: 'ad-qr-acceso-qr' });
  let filtro = 'todos', datos = [], linkPuerta = '';
  const buscar = ctx.el('input', { type: 'search', placeholder: tr('Buscar por nombre o mesa…'), class: 'ad-buscar', autocomplete: 'off' });
  const chips = ctx.el('div', { class: 'ad-filtros' }, [['todos', 'Todos'], ['faltan', 'Faltan'], ['llegaron', 'Llegaron'], ['sinResp', 'Sin responder']].map(([k, t]) => {
    const b = ctx.el('button', { type: 'button', class: `ad-chip${k === filtro ? ' activo' : ''}`, onclick: () => { filtro = k; chips.querySelectorAll('.ad-chip').forEach((x) => x.classList.toggle('activo', x === b)); pintar(); } }, tr(t));
    return b;
  }));
  const pasa = (i) => (filtro === 'todos' ? true : filtro === 'llegaron' ? !!i.llegaron : filtro === 'faltan' ? !i.llegaron && i.respondio !== 'No' : !i.respondio);
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    const vis = datos.filter((i) => pasa(i) && (!q || `${i.nombre} ${(i.acompanantes || []).join(' ')} mesa ${i.mesa || ''}`.toLowerCase().includes(q)))
      .sort((a, b) => String(b.llego || '').localeCompare(String(a.llego || '')) || a.nombre.localeCompare(b.nombre, 'es'));
    vivo.replaceChildren(...(vis.length ? vis.map((i) => ctx.el('div', { class: `ad-link-fila${i.llegaron ? ' fila-si' : ''}` },
      ctx.el('div', { class: 'ad-link-quien' }, ctx.el('strong', {}, i.nombre), ctx.el('small', {}, [i.mesa ? tr('Mesa {n}', { n: i.mesa }) : tr('Sin mesa'),
        i.respondio === 'No' ? tr('avisó que no va') : !i.respondio ? `${tr('sin responder')} · ${(i.posibles || 1) === 1 ? tr('1 persona') : tr('{n} personas', { n: i.posibles })}` : (i.esperan === 1 ? tr('1 persona') : tr('{n} personas', { n: i.esperan }))].join(' · '))),
      ctx.el('div', { class: 'ad-link-estado' }, i.llegaron ? ctx.el('span', { class: 'ad-estado si' }, i.llegaron > 1 ? `${tr('Llegó')} (${i.llegaron})` : tr('Llegó')) : ctx.el('span', { class: 'ad-estado pend' }, tr('Todavía no'))),
      ctx.el('div', { class: 'ad-acciones' }, i.llego ? ctx.el('small', {}, fechaHora(i.llego)) : null, i.pase ? boton('Copiar pase', () => copiar(i.pase, 'Link copiado'), 'btn btn-sec btn-chico') : null)))
      : [ctx.el('p', { class: 'ayuda' }, datos.length ? 'No hay invitados con ese filtro.' : sinLista ? 'Todavía no hay confirmaciones.' : 'Todavía no hay invitados en la lista.')]));
  };
  const numero = (n, t, cl) => ctx.el('div', { class: `ad-numero ${cl}` }, ctx.el('strong', {}, String(n)), ctx.el('span', {}, tr(t)));
  const cargar = async () => {
    let d; try { d = await ctx.api('/puerta'); } catch (e) { vivo.replaceChildren(ctx.el('p', { class: 'ayuda' }, e.message)); return; }
    datos = d.invitados || [];
    // README (ronda 78): se esperan solo los confirmados (con sus acompañantes); los que no respondieron, aparte
    const llegaron = datos.reduce((s, i) => s + (i.llegaron || 0), 0), esperan = datos.reduce((s, i) => s + i.esperan, 0);
    const llegaronConf = datos.reduce((s, i) => s + (i.esperan ? Math.min(i.llegaron || 0, i.esperan) : 0), 0);
    const sinResp = datos.filter((i) => !i.respondio);
    cifras.replaceChildren(...[numero(llegaron, 'llegaron', 'si'), numero(esperan, 'se esperan', 'total'), numero(Math.max(0, esperan - llegaronConf), 'faltan', 'pend'),
      sinResp.length ? numero(sinResp.length, tr('sin responder ({n} personas)', { n: sinResp.reduce((s, i) => s + (i.posibles || 1), 0) }), 'total') : null].filter(Boolean));
    if (d.link !== linkPuerta) {
      linkPuerta = d.link;
      qrCaja.innerHTML = qrSvg(d.link, 190);
      acciones.replaceChildren(enlace('Abrir el control de acceso', d.link, 'btn'), boton('Copiar link', () => copiar(d.link, 'Link copiado'), 'btn btn-sec'),
        enlace('Enviar por WhatsApp', wa(`${tr('Link para el control de acceso de {nombres} (lista y lector de QR):', { nombres: nombres() })}\n${d.link}`), 'btn btn-wa'),
        boton('Ver QR grande', () => mostrarQR(d.link, 'Control de acceso'), 'btn btn-sec'));
    }
    pintar();
  };
  buscar.addEventListener('input', pintar);
  cargar();
  clearInterval(relojLlegadas);
  relojLlegadas = setInterval(() => { if (!document.body.contains(vivo)) { clearInterval(relojLlegadas); return; } if (!document.hidden) cargar(); }, 15000);
  const excel = () => descargarCSV('llegadas.csv', ['Invitado', 'Mesa', 'Personas', 'Llegaron', 'Hora'], datos.map((i) => [i.nombre, i.mesa || '', i.esperan, i.llegaron || 0, i.llego ? fechaHora(i.llego) : '']));
  return [
    // README (ronda 185): el pase de entrada primero, antes del QR del control de acceso
    tarjeta('Pase de entrada',
      ctx.el('p', { class: 'ayuda' }, sinLista
        ? 'Activado, quien confirma su asistencia recibe su pase de entrada: un link con un QR para mostrar en la puerta (queda guardado en su celular, en el botón de confirmar). Solo para las confirmaciones que lleguen con el pase activado.'
        : 'Activado, cada invitado que confirmó ve el botón "Mi pase de entrada" en su invitación: un QR para mostrar en la puerta. También sirve el QR de su link personal.'),
      ctx.el('label', { class: 'ad-check' }, activo, ' Mostrar el pase de entrada a los invitados')),
    // README (ronda 185): el QR del link a la vista (escritorio: a la izquierda con los botones a la derecha; celular: arriba)
    tarjeta(null, ctx.el('div', { class: 'ad-qr-acceso' }, qrCaja, ctx.el('div', { class: 'ad-qr-acceso-der' },
      ctx.el('p', { class: 'ayuda' }, sinLista
        ? 'Quien recibe a los invitados abre este link en su celular: escanea el QR del pase de entrada (o busca por nombre, también el de quien acompaña) y marca la llegada. Sin lista de invitados, se usan los que confirmaron con sus acompañantes. Pueden usarlo varias personas a la vez.'
        : 'Quien recibe a los invitados abre este link en su celular: escanea el QR (o busca por nombre) y marca la llegada. Pueden usarlo varias personas a la vez. Solo deja ver la lista y marcar llegadas.'),
      acciones))),
    tarjeta('En vivo', cifras, ctx.el('div', { class: 'ad-barra' }, chips, ctx.el('div', { class: 'ad-barra-der' }, buscar, boton('Actualizar', cargar, 'btn btn-sec btn-chico'), boton('Excel de llegadas', excel, 'btn btn-sec btn-chico'))), vivo),
  ];
}

// Accesos: quién más puede editar y administrar (la pareja en bodas y hasta 3 administradores)
const ROLES = { cliente: 'Titular', pareja: 'Pareja', admin: 'Administrador/a' };
function vistaAccesos() {
  const caja = ctx.el('div', {}, ctx.el('p', { class: 'ayuda' }, 'Cargando…'));
  const cargar = async () => {
    let d; try { d = await ctx.api('/accesos'); } catch (e) { caja.replaceChildren(ctx.el('p', { class: 'ayuda' }, e.message)); return; }
    const cuantos = (r) => d.accesos.filter((a) => a.rol === r).length;
    const filas = d.accesos.map((a) => ctx.el('tr', {},
      ctx.el('td', { class: 'ad-acceso' }, ctx.el('strong', {}, a.nombre || a.email), a.nombre ? ctx.el('small', {}, a.email) : null,
        ctx.el('span', { class: `ad-estado ${a.rol === 'cliente' ? 'si' : 'abrio'}` }, a.cargo || ROLES[a.rol] || a.rol), a.id === d.yo ? ctx.el('small', {}, 'Tu cuenta') : null),
      ctx.el('td', {}, d.gestiona && a.rol !== 'cliente' ? boton('Quitar', async () => {
        if (!confirm(tr('¿Quitarle el acceso a {email}?', { email: a.email }))) return;
        try { await ctx.api(`/accesos?u=${encodeURIComponent(a.id)}`, { method: 'DELETE' }); ctx.aviso('Acceso quitado'); cargar(); } catch (e) { ctx.aviso(e.message, true); }
      }, 'btn btn-chico btn-sec') : null)));
    // README (ronda 95): nombre, mail y cargo (opciones según el evento y «Otro» para escribirlo); la pareja va con su rol
    const hayPareja = cuantos('pareja') < (d.limite.pareja || 0), hayAdmin = cuantos('admin') < (d.limite.admin || 0);
    const CARGOS = corp() ? ['Organizador/a', 'Agencia', 'Equipo de la empresa', 'Recepción', 'Asistente']
      : ctx.S.evento.tipo === 'boda' ? ['Wedding planner', 'Organizador/a', 'Familiar', 'Amigo/a', 'Recepción'] : ['Organizador/a', 'Familiar', 'Amigo/a', 'Recepción'];
    const opciones = [...(hayPareja ? [['pareja', 'Pareja']] : []), ...(hayAdmin ? [...CARGOS.map((c) => [c, c]), ['otro', 'Otro (escribirlo)']] : [])];
    const nombreAcc = ctx.el('input', { type: 'text', placeholder: 'Nombre', maxlength: 80, autocomplete: 'off', class: 'ad-buscar' });
    const email = ctx.el('input', { type: 'email', placeholder: 'mail@ejemplo.com', autocomplete: 'off', class: 'ad-buscar' });
    const rol = ctx.el('select', { class: 'ad-orden', 'aria-label': 'Cargo' }, ctx.el('option', { value: '' }, 'Cargo…'), opciones.map(([v, t]) => ctx.el('option', { value: v }, t)));
    const otro = ctx.el('input', { type: 'text', placeholder: 'Escribir el cargo', maxlength: 60, class: 'ad-buscar', hidden: true });
    rol.addEventListener('change', () => { otro.hidden = rol.value !== 'otro'; if (!otro.hidden) otro.focus(); });
    const sumar = async () => {
      if (!rol.value) { ctx.aviso('Elegir el cargo', true); return; }
      const cargo = rol.value === 'otro' ? otro.value.trim() : rol.value === 'pareja' ? 'Pareja' : rol.value;
      if (!cargo) { ctx.aviso('Escribir el cargo', true); return; }
      try {
        await ctx.api('/accesos', { method: 'POST', body: JSON.stringify({ email: email.value, nombre: nombreAcc.value, cargo, rol: rol.value === 'pareja' ? 'pareja' : 'admin' }) });
        ctx.aviso(tr('Listo: le llegó un mail a {email} para entrar', { email: email.value })); cargar();
      } catch (e) { ctx.aviso(e.message, true); }
    };
    caja.replaceChildren(...[
      ctx.el('div', { class: 'envolver-tabla' }, ctx.el('table', { class: 'ad-tabla' }, ctx.el('tbody', {}, filas))),
      !d.accesos.length ? ctx.el('p', { class: 'ayuda' }, 'Por ahora se entra solo con el link del panel.') : null,
      d.gestiona && opciones.length ? ctx.el('div', { class: 'ad-acceso-nuevo' }, ctx.el('h3', { class: 'ad-subtitulo' }, 'Dar acceso'),
        ctx.el('div', { class: 'ad-barra ad-barra-acceso' }, nombreAcc, email, rol, otro, boton('Dar acceso', sumar, 'btn'))) : null,
      d.gestiona && !opciones.length ? ctx.el('p', { class: 'ayuda' }, 'Ya están todos los lugares ocupados (pareja y 3 administradores). Para sumar a alguien, quitar a otro.') : null,
      !d.gestiona ? ctx.el('p', { class: 'ayuda' }, 'Los accesos los cambian el titular o la pareja.') : null].filter(Boolean));
  };
  cargar();
  return [tarjeta('Accesos',
    ctx.el('p', { class: 'ayuda' }, 'Quiénes pueden editar y administrar la invitación, cada uno ingresa con su mail.', ' ', // README (ronda 46): frases completas para poder traducirlas
       ctx.S.evento.tipo === 'boda' ? 'Se puede sumar a la pareja y hasta 3 administradores: wedding planner, organizador, un familiar…' : corp() ? 'Se pueden sumar hasta 3 administradores: organizador, agencia, alguien del equipo…' : 'Se pueden sumar hasta 3 administradores: wedding planner, organizador, un familiar…'),
    caja)];
}

// ── README (ronda 36): pestaña «Recuerdo» (conservar la invitación cuando termina su tiempo online) ──
function vistaRecuerdo() {
  const rc = ctx.S.recuerdo, id = ctx.S.evento.id, k = encodeURIComponent(claveUrl());
  const fecha = (iso) => String(iso).slice(0, 10).split('-').reverse().join('/');
  const estado = rc.ilimitado ? 'Tu invitación está online sin fecha de vencimiento.' : rc.vence ? tr('Tu invitación está online hasta el {fecha}. Después de esa fecha el link deja de abrirse.', { fecha: fecha(rc.vence) }) : 'Todavía no tiene fecha de vencimiento: se calcula desde la fecha del evento.';
  const accion = (o) => {
    if (o.id === 'pdf' && o.comprado) return enlace('Abrir y guardar en PDF', `/recuerdo/${id}/pdf?k=${k}`, 'btn');
    if (o.id === 'web' && o.comprado) return enlace('Descargar la página (ZIP)', `/recuerdo/${id}/web?k=${k}`, 'btn');
    if (o.comprado) return ctx.el('span', { class: 'chip' }, 'Activa');
    return boton(`${tr('Elegir')} · ${o.precio}`, () => comprarRecuerdo(o));
  };
  return [tarjeta('Recuerdo de tu invitación', ctx.el('p', { class: 'ayuda' }, estado), ctx.el('p', { class: 'ayuda' }, 'Cuando la invitación termina su tiempo online puedes conservarla de tres maneras. Antes del vencimiento te avisamos por mail.')),
    ...rc.opciones.map((o) => tarjeta(o.nombre, ctx.el('p', {}, o.texto), ctx.el('p', { class: 'total' }, ctx.el('strong', {}, o.comprado ? 'Comprado' : o.precio)), ctx.el('div', { class: 'ad-botones' }, accion(o))))];
}
function comprarRecuerdo(o) {
  const id = ctx.S.evento.id, clave = claveUrl();
  const mail = ctx.S.usuario ? null : ctx.el('input', { type: 'email', required: true, placeholder: 'tu@mail.com', autocomplete: 'email' });
  const cupon = ctx.el('input', { type: 'text', placeholder: 'Cupón (opcional)', maxlength: 30 });
  const medios = ctx.el('div', { class: 'opciones medios' });
  const total = ctx.el('p', { class: 'total' }, ctx.el('span', {}, 'Total a pagar'), ctx.el('strong', {}, o.precio));
  const error = ctx.el('p', { class: 'motivo' });
  const boton1 = ctx.el('button', { type: 'button', class: 'btn btn-grande' }, 'Pagar');
  const post = (ruta, cuerpo) => fetch(ruta, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(cuerpo) }).then(async (x) => ({ ok: x.ok, ...(await x.json().catch(() => ({}))) }));
  const cotizar = async () => {
    try {
      const r = await post('/api/tienda/cotizar', { recuerdo: { evento: id, clave, opcion: o.id }, cupon: cupon.value });
      error.textContent = r.errorCupon || r.error || '';
      medios.replaceChildren(...(r.medios || []).map((m, i) => ctx.el('label', { class: 'opcion' }, ctx.el('input', { type: 'radio', name: 'medio', value: m.id, checked: i === 0 }),
        ctx.el('span', {}, ({ stripe: 'Tarjeta', mercadopago: 'Mercado Pago', paypal: 'PayPal', transfer: 'Transferencia' })[m.id] || m.id, ctx.el('small', {}, m.antes ? `${m.texto} (antes ${m.antes})` : m.texto)))));
      if (r.medios?.length) total.lastChild.textContent = r.medios[0].texto;
    } catch { error.textContent = 'No se pudo calcular el total. Revisa la conexión.'; }
  };
  cupon.addEventListener('change', cotizar);
  boton1.addEventListener('click', async () => {
    if (mail && !mail.reportValidity()) return;
    boton1.disabled = true; boton1.textContent = 'Un momento…';
    const r = await post('/api/tienda/comprar', { recuerdo: { evento: id, clave, opcion: o.id }, email: mail?.value || '', cupon: cupon.value, medio: medios.querySelector('input:checked')?.value });
    if (!r.ok || !r.url) { error.textContent = r.error || 'No se pudo seguir con el pago'; boton1.disabled = false; boton1.textContent = 'Pagar'; return; }
    location.href = r.url;
  });
  ctx.abrirModal(o.nombre, ctx.el('p', { class: 'ayuda' }, o.texto), total,
    mail ? ctx.el('label', { class: 'campo-modal' }, 'Mail para recibir el comprobante', mail) : null,
    ctx.el('div', { class: 'campo-modal' }, 'Medio de pago', medios), cupon, error, boton1);
  cotizar();
}
const VISTAS = { invitados: vistaInvitados, recordatorios: vistaRecordatorios, regalos: vistaRegalos, recuerdo: vistaRecuerdo, accesos: vistaAccesos, llegadas: vistaLlegadas, resumen: vistaResumen, enviar: vistaEnviar, respuestas: vistaRespuestas, mensajes: vistaMensajes, canciones: vistaCanciones, mesas: vistaMesas, album: vistaAlbum };

// ── Montaje ──
export async function montarAdmin(caja, c) {
  ctx = { ...c, redibujar: () => dibujar(caja) };
  if (window.__seccionAdmin) { seccion = window.__seccionAdmin; window.__seccionAdmin = null; }
  caja.replaceChildren(ctx.el('p', { class: 'ayuda' }, 'Cargando…')); // (el menú se vuelve a armar)
  try { respuestas = publicada() ? (await ctx.api('/respuestas')).respuestas : []; } catch { respuestas = []; }
  dibujar(caja);
}
// Arrastrar con el dedo o el mouse (pointer events: funciona igual en el celular)
function arrastrable(item, asa, alSoltar) {
  asa.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    const r = item.getBoundingClientRect();
    const fantasma = item.cloneNode(true);
    Object.assign(fantasma.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, zIndex: 9999, pointerEvents: 'none', opacity: '.9', boxShadow: '0 8px 24px rgba(0,0,0,.18)', background: '#fff', borderRadius: '8px', listStyle: 'none' });
    document.body.append(fantasma); item.classList.add('arrastrando');
    const dx = e.clientX - r.left, dy = e.clientY - r.top;
    let destino = null;
    const mover = (ev) => {
      fantasma.style.left = `${ev.clientX - dx}px`; fantasma.style.top = `${ev.clientY - dy}px`;
      const bajo = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.ad-mesa');
      if (bajo !== destino) { destino?.classList.remove('sobre'); destino = bajo; destino?.classList.add('sobre'); }
      // Cerca del borde de la pantalla, la página se desplaza sola
      if (ev.clientY < 60) scrollBy(0, -12); else if (ev.clientY > innerHeight - 60) scrollBy(0, 12);
    };
    const soltar = () => {
      removeEventListener('pointermove', mover); removeEventListener('pointerup', soltar); removeEventListener('pointercancel', soltar);
      fantasma.remove(); item.classList.remove('arrastrando'); destino?.classList.remove('sobre');
      if (destino && !destino.contains(item)) alSoltar(destino.dataset.mesa);
    };
    addEventListener('pointermove', mover); addEventListener('pointerup', soltar); addEventListener('pointercancel', soltar);
  });
}

let cajaAdmin = null;
const cerrarLateral = () => { cajaAdmin?.querySelector('.ad-lateral')?.classList.remove('abierta'); document.body.classList.remove('sin-scroll'); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarLateral(); });
// README (ronda 172): ir a otra pestaña desde una vista (los botones del Resumen)
const irA = (id) => { seccion = id; if (cajaAdmin) { dibujar(cajaAdmin); cajaAdmin.querySelector('.ad-cuerpo')?.scrollTo?.({ top: 0 }); cajaAdmin.scrollIntoView?.({ block: 'start', behavior: 'smooth' }); } };
function dibujar(caja) {
  cajaAdmin = caja;
  // El menú se arma una sola vez: al tocar una pestaña solo cambia el contenido,
  // así el menú deslizable del celular no vuelve al principio
  let menu = caja.querySelector('.ad-menu');
  if (!menu) {
    // Álbum: siempre, salvo que la sección use un link propio (ahí no hay nada que administrar)
    // README (ronda 87): en los eventos de empresa la ve solo el profesional (con la propuesta de Albunear para sus clientes)
    // README (ronda 122): con Duo, también el cliente del profesional ve su álbum
    const verAlbum = ctx.S.empresa ? (!ctx.S.empresa.cliente || !!ctx.S.empresa.duo) : !(albumActivo() && albumPropio());
    if (!verAlbum && seccion === 'album') seccion = 'resumen';
    const tabs = SECCIONES.filter(([id]) => (id !== 'album' || verAlbum) && visible(id));
    if (!tabs.some(([id]) => id === seccion)) seccion = 'resumen';
    const candado = (id) => (bloqueo(id) && !bloqueo(id).apagada ? ctx.el('span', { class: 'ad-candado', title: `Incluido en ${NOMBRE_NIVEL[bloqueo(id).nivel]}`, html: ctx.icono?.('candado', 14) || '🔒' }) : null);
    const ir = (id) => { seccion = id; cerrarLateral(); dibujar(caja); caja.querySelector('.ad-cuerpo')?.scrollTo?.({ top: 0 }); };
    // Celular: la barra blanca fija con las pestañas deslizables (como hasta ahora), el botón del menú y la flecha
    menu = ctx.el('nav', { class: 'ad-menu', 'aria-label': 'Administración' }, tabs.map(([id, t]) => ctx.el('button', { type: 'button', class: `ad-tab${bloqueo(id) ? ' bloqueada' : ''}`, 'data-id': id,
      title: bloqueo(id) ? `Incluido en ${NOMBRE_NIVEL[bloqueo(id).nivel]}` : null, onclick: () => ir(id) }, ctx.el('span', { class: 'ad-tab-ico', html: ctx.icono?.(id, 16) || '' }), t)));
    const mas = ctx.el('button', { type: 'button', class: 'ad-menu-mas', 'aria-label': 'Ver más opciones', html: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      onclick: () => menu.scrollBy({ left: menu.clientWidth * 0.6, behavior: 'smooth' }) });
    const flecha = () => mas.hidden = menu.scrollLeft + menu.clientWidth >= menu.scrollWidth - 4;
    menu.addEventListener('scroll', flecha, { passive: true }); addEventListener('resize', flecha);
    // README (ronda 174): menú lateral con cada sección (ícono y nombre; candado si no está en el plan). En la computadora va fijo
    // a la izquierda (como «Editar invitación»); en el celular se abre con el botón ☰ de la barra, a pantalla completa
    const lateral = ctx.el('nav', { class: 'ad-lateral', 'aria-label': 'Secciones de la administración' },
      ctx.el('div', { class: 'ad-lateral-cabeza' }, ctx.el('strong', {}, 'Administración'), ctx.el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: () => cerrarLateral() }, '✕')),
      ...tabs.map(([id, t]) => ctx.el('button', { type: 'button', class: `ad-lado${bloqueo(id) ? ' bloqueada' : ''}`, 'data-id': id, onclick: () => ir(id) },
        ctx.el('span', { class: 'num', html: ctx.icono?.(id, 15) || '' }), ctx.el('span', { class: 'nombre' }, LARGO[id] || t), candado(id))));
    const abrirMenu = ctx.el('button', { type: 'button', class: 'ad-menu-btn', 'aria-label': 'Ver todas las secciones', title: 'Ver todas las secciones', html: ctx.icono?.('menu', 20) || '☰',
      onclick: () => { lateral.classList.add('abierta'); document.body.classList.add('sin-scroll'); lateral.querySelector('[aria-current]')?.focus(); } });
    caja.classList.add('ad-con-lateral');
    caja.replaceChildren(lateral, ctx.el('div', { class: 'ad-cuerpo' },
      ctx.el('div', { class: 'ad-barra-movil' }, abrirMenu, ctx.el('div', { class: 'ad-menu-caja' }, menu, mas)), ctx.el('div', { class: 'ad-contenido' })));
    requestAnimationFrame(flecha);
  }
  document.body.classList.toggle('mp-en-mesas', seccion === 'mesas'); // README (ronda 185): el plano a lo ancho (y su barra en el celular)
  caja.querySelectorAll('.ad-tab, .ad-lado').forEach((b) => {
    const activo = b.dataset.id === seccion;
    b.classList.toggle('activo', activo);
    if (activo) { b.setAttribute('aria-current', 'page'); if (b.classList.contains('ad-tab')) b.parentElement.scrollTo?.({ left: b.offsetLeft - 8, behavior: 'smooth' }); } else b.removeAttribute('aria-current');
  });
  // README (ronda 95): el título de la pestaña con su ícono grande (como las secciones de «Editar invitación»)
  const nombreSec = TITULO[seccion] || LARGO[seccion] || (SECCIONES.find(([x]) => x === seccion) || [])[1] || '';
  let tituloSec = ctx.el('h2', { class: 'ad-titulo-sec' }, ctx.el('span', { class: 'ico-titulo', html: ctx.icono?.(seccion, 22) || '' }), nombreSec);
  // README (ronda 108): Álbum QR: «Powered by Albunear» a la derecha del título (link a Albunear). Los profesionales, como antes
  if (seccion === 'album' && !ctx.S.empresa) tituloSec = ctx.el('div', { class: 'ad-titulo-fila' }, tituloSec,
    ctx.el('a', { class: 'ad-powered', href: 'https://albunear.com', target: '_blank', rel: 'noopener' }, ctx.el('small', {}, 'Powered by'), ctx.el('img', { src: '/comun/img/albunear.svg', alt: 'Albunear', width: 104, height: 33 })));
  // README (ronda 122): Pro Duo: «Powered by» con el logo, sin link (el cliente del profesional no sale del panel). Studio: nada
  else if (seccion === 'album' && ctx.S.empresa?.duo && !ctx.S.empresa.studio) tituloSec = ctx.el('div', { class: 'ad-titulo-fila' }, tituloSec,
    ctx.el('span', { class: 'ad-powered' }, ctx.el('small', {}, 'Powered by'), ctx.el('img', { src: '/comun/img/albunear.svg', alt: 'Albunear', width: 104, height: 33 })));
  caja.querySelector('.ad-contenido').replaceChildren(tituloSec, ...((bloqueo(seccion) ? vistaBloqueada(seccion) : VISTAS[seccion]()) || []).filter(Boolean));
}
// ── README (ronda 29): lo que incluye cada plan ──
// Las funciones de un plan superior se ven con candado y una explicación (como la pestaña del álbum), con un botón
// para sumarlas. La invitación simple (Civil, Compromiso, Pedida, Party) solo trae lo suyo: envío y respuestas.
const NIVELES = ['gratis', 'basic', 'premium', 'deluxe'];
const NOMBRE_NIVEL = { gratis: 'Gratis', basic: 'Basic', premium: 'Premium', deluxe: 'Deluxe' };
const nivelPlan = () => {
  const p = ctx.S.plan || {};
  if (ctx.S.evento.producto === 'a-medida') return 'deluxe';
  return [p.plan, p.pagado, ctx.S.evento.paquete].filter((x) => NIVELES.includes(x)).sort((a, b) => NIVELES.indexOf(b) - NIVELES.indexOf(a))[0] || 'basic';
};
const alcanza = (n) => NIVELES.indexOf(nivelPlan()) >= NIVELES.indexOf(n);
const esSimple = () => !!ctx.S.esquema?.simple;
const FUNCIONES = {
  canciones: { nivel: 'premium', seccion: 'canciones', titulo: 'Canciones sugeridas', activar: 'Activar "Sugerir canciones"',
    texto: 'Tus invitados te sugieren desde la invitación las canciones que no pueden faltar en la fiesta.',
    puntos: ['Un formulario en la invitación para que cada invitado proponga sus temas.', 'Aquí ves todas las sugerencias juntas y quién pidió cada una.', 'Las pasas a una playlist de Spotify o se las compartes al DJ en un clic.'] },
  mesas: { nivel: 'deluxe', titulo: 'Organizador de mesas', activar: 'Ver secciones Deluxe',
    texto: 'Arma la distribución de mesas en minutos, sin planillas ni papeles.',
    puntos: ['Arrastras a los invitados confirmados a cada mesa, desde la computadora o el celular.', 'Croquis del salón para imprimir o compartir con el lugar del evento.', 'La página "Busca tu mesa": en la entrada, cada invitado escanea un QR y ve en qué mesa está. Sin filas ni carteles.'] },
  llegadas: { nivel: 'deluxe', titulo: 'Control de acceso', activar: 'Ver secciones Deluxe',
    texto: 'El día del evento, sabes en vivo quién llegó y quién falta.',
    puntos: ['Cada invitado tiene su pase de entrada con QR en la invitación.', 'En la recepción se escanea con el celular o se busca por nombre.', 'Ideal para listas cerradas, eventos con control de acceso o salones con aforo.'] },
};
// Qué pestañas existen: la invitación simple, solo envío y respuestas
// README (ronda 166): «Regalos recibidos» solo con la lista simbólica prendida
const conListaSimbolica = () => ctx.datos.regalos?.listaOn === true && ctx.datos.regalos?.listaTipo === 'simbolica';
const visible = (id) => id === 'invitados' ? true : id === 'recordatorios' ? conLista() : id === 'recuerdo' ? !!ctx.S.recuerdo : id === 'regalos' ? !esSimple() && conListaSimbolica() : (!esSimple() || ['resumen', 'enviar', 'respuestas', 'accesos'].includes(id));
const disponible = (id) => {
  if (id === 'mensajes') return !esSimple() && ctx.datos.rsvp?.preguntas?.mensaje !== false;
  if (id === 'canciones') return !esSimple() && alcanza('premium') && ctx.datos.secciones?.canciones !== false;
  return visible(id) && !bloqueo(id);
};
// La función que no incluye el plan (o la sección que está apagada)
const bloqueo = (id) => {
  const f = FUNCIONES[id];
  if (!f || esSimple()) return null;
  if ((id === 'mesas' || id === 'llegadas') && ctx.datos.mesasRegalo === true) return null; // README (ronda 185): de regalo desde la consola
  if (!alcanza(f.nivel)) return f;
  if (f.seccion && ctx.datos.secciones?.[f.seccion] === false) return { ...f, apagada: true };
  return null;
};
function vistaBloqueada(id) {
  const f = bloqueo(id);
  const accion = f.seccion ? () => ctx.activarSeccion?.(f.seccion) : () => ctx.verDeluxe?.();
  return [tarjeta(f.titulo,
    ctx.el('div', { class: `ad-bloqueo nivel-${f.nivel}` },
      ctx.el('p', { class: 'ad-bloqueo-cinta' }, f.apagada ? `Prende la sección "Sugerir canciones" para usar esta función` : `Activa ${NOMBRE_NIVEL[f.nivel]} para tener esta función`),
      ctx.el('p', { class: 'ad-bloqueo-texto' }, f.texto),
      ctx.el('ul', { class: 'ad-bloqueo-lista' }, f.puntos.map((x) => ctx.el('li', {}, x))),
      f.apagada ? null : ctx.el('p', { class: 'ayuda' }, f.seccion
        ? `Al activarla, tu invitación pasa a ${NOMBRE_NIVEL[f.nivel]} (pagas solo la diferencia al publicar).`
        : `Al sumar cualquier sección ${NOMBRE_NIVEL[f.nivel]} (itinerario, padrinos, hospedaje…), la invitación pasa a ${NOMBRE_NIVEL[f.nivel]} y esto se habilita.`),
      ctx.el('div', { class: 'ad-botones' }, boton(f.apagada ? 'Prender la sección' : f.activar, accion))))];
}
