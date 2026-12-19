// Panel del cliente · se arma solo con el esquema que manda el servidor
// (src/panel/esquemas.js). No hay un panel distinto por modelo.

import { armarMiniatura, achicarFoto } from './miniatura.js?v=177a';
import { leerPlanilla } from './planilla.js?v=177a';
import { editorTarjeta, dibujarTarjeta } from './tarjeta.js?v=177a';
import { montarAdmin } from './admin.js?v=187';
import { TARJETA_I18N, traducirFijo } from './tarjeta-i18n.js?v=177a';

// README (ronda 172): en el celular, los botones de WhatsApp abren la app (whatsapp://) y no la web (Edge y otros navegadores
// abrían web.whatsapp.com con los links wa.me). En la computadora siguen igual (WhatsApp Web o la app de escritorio).
const ES_CELU = /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) || (navigator.maxTouchPoints > 1 && /Macintosh/.test(navigator.userAgent));
function waApp(url) {
  const m = /^https:\/\/wa\.me\/(\d*)\/?(?:\?text=(.*))?$/.exec(String(url));
  if (!ES_CELU || !m) return url;
  return `whatsapp://send?${m[1] ? `phone=${m[1]}&` : ''}text=${m[2] || ''}`;
}
const abrirWa = (url) => { if (ES_CELU && /^https:\/\/wa\.me\//.test(url)) location.href = waApp(url); else window.open(url, '_blank', 'noopener'); };
document.addEventListener('click', (e) => {
  const a = ES_CELU && e.target.closest?.('a[href^="https://wa.me/"]');
  if (!a || e.defaultPrevented) return;
  e.preventDefault();
  location.href = waApp(a.href);
}, true);

const $ = (s, r = document) => r.querySelector(s);
// README (ronda 98): frases con datos («{nombre} recibe: …»): se traduce la plantilla al idioma del panel y después se ponen
// los datos (el traductor del panel solo reconoce textos fijos). Los {x} que no estén en v quedan tal cual.
const tr = (t, v = {}) => String(window.AI_REGIONAL?.traduce ? window.AI_REGIONAL.traduce(t) : t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? String(v[k]) : m));

// ── Textos del panel ──────────────────────────────────────────────────
// El panel está escrito en español neutro (tú). Para las otras variantes
// (España, rioplatense, centroamericano) alcanza con sumar frases a
// VARIANTES_PANEL: todos los textos pasan por T() al armarse.
// Se elige con ?es=es-ES (o queda guardado en el navegador). Por ahora
// solo se usa el neutro.
const VARIANTES_PANEL = {
  'es-ES': { celular: 'móvil', Celular: 'Móvil', computadora: 'ordenador', Computadora: 'Ordenador' },
  'es-AR': {},
  'es-CR': {},
};
const variantePanel = (() => {
  const v = new URLSearchParams(location.search).get('es');
  try { if (v) localStorage.setItem('ai-panel-es', v); return v || localStorage.getItem('ai-panel-es') || 'es'; } catch { return v || 'es'; }
})();
const reemplazos = Object.entries(VARIANTES_PANEL[variantePanel] || {}).map(([a, b]) => [new RegExp(`(^|[^\\p{L}])${a}(?=$|[^\\p{L}])`, 'gu'), `$1${b}`]);
const T = (t) => (reemplazos.length && typeof t === 'string' ? reemplazos.reduce((x, [r, b]) => x.replace(r, b), t) : t);

const el = (tag, attrs = {}, ...hijos) => {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat()) if (h != null && h !== false) e.append(h.nodeType ? h : document.createTextNode(T(String(h))));
  return e;
};
const leer = (o, ruta) => ruta.split('.').reduce((x, k) => (x == null ? undefined : x[k]), o);
function escribir(o, ruta, v) {
  const ks = ruta.split('.'); let x = o;
  ks.slice(0, -1).forEach((k) => { if (typeof x[k] !== 'object' || x[k] === null) x[k] = {}; x = x[k]; });
  x[ks.at(-1)] = v;
}

// ── Estado ────────────────────────────────────────────────────────────
const id = location.pathname.split('/').filter(Boolean)[1];
// README (ronda 39): /panel sin invitación (el «Mi panel» de la web) va a «Mis invitaciones»; antes pedía una invitación inexistente y volvía a «Entrar» en bucle
if (!id) { location.replace('/mi-cuenta'); throw new Error('sin invitación'); }
const params = new URLSearchParams(location.search);
let clave = params.get('k');
try { if (clave) sessionStorage.setItem(`clave_${id}`, clave); else clave = sessionStorage.getItem(`clave_${id}`); } catch { /* modo privado */ }
if (params.has('k')) history.replaceState(null, '', location.pathname + location.hash);

let S = null;          // respuesta del servidor: evento, esquema, datos, textos, invitados…
let datos = {};
let pasoActual = null;
let guardarTimer = null, previaTimer = null, guardando = false, pendiente = false;

// README (ronda 95): «Ver como cliente» (solo el administrador): el servidor responde sin los permisos de superusuario
// README (ronda 185): la consola abre «Ver como el cliente» con ?cliente=1
const comoCliente = (() => { try { const q = new URLSearchParams(location.search); if (q.has('cliente')) { sessionStorage.setItem('ai-como-cliente', q.get('cliente') === '1' ? '1' : '0'); q.delete('cliente'); history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q : '') + location.hash); } return sessionStorage.getItem('ai-como-cliente') === '1'; } catch { return false; } })();
const api = (ruta = '', opciones = {}) => fetch(`/api/panel/${id}${ruta}`, {
  ...opciones, headers: { 'x-clave': clave || '', ...(comoCliente ? { 'x-como-cliente': '1' } : {}), ...(opciones.body && !(opciones.body instanceof FormData) ? { 'content-type': 'application/json' } : {}), ...(opciones.headers || {}) },
}).then(async (r) => { const j = await r.json().catch(() => ({})); if (!r.ok) throw Object.assign(new Error(j.error || 'Error'), { status: r.status, datos: j }); return j; });

function aviso(texto, error = false) {
  const a = $('#aviso');
  a.textContent = texto; a.className = `aviso${error ? ' error' : ''}`; a.hidden = false;
  clearTimeout(aviso.t); aviso.t = setTimeout(() => { a.hidden = true; }, 3500);
}
const estado = (t) => { $('#estado-guardado').textContent = t; };

// ── Guardado automático ───────────────────────────────────────────────
// Campos que copian a otro mientras el cliente no los cambie (texto de la dirección)
let espejos = [];
let verSobre = false; // README (ronda 147): la próxima vista previa muestra el sobre de apertura
function cambio(ruta, valor, { rearmar = false } = {}) {
  if (ruta === 'portada.sobre' && valor === true) verSobre = true;
  const antes = leer(datos, ruta) ?? '';
  // README (ronda 92): un campo del paso depende de este (desactivarSi): se vuelve a dibujar el paso
  if (pasoActual?.campos?.some((x) => x.desactivarSi?.campo === ruta) && !!valor !== !!antes) setTimeout(() => dibujarPaso(), 0);
  for (const e of espejos.filter((x) => x.de === ruta)) {
    const actual = leer(datos, e.id) ?? '';
    if (actual === '' || actual === antes) { escribir(datos, e.id, valor); e.input.value = valor; }
  }
  escribir(datos, ruta, valor);
  if (ruta === 'acceso.tipo') {
    const a = (datos.acceso ??= {});
    Object.assign(a, { modo: { abierta: 'abierta', pin: 'pin', lista: 'codigo', listaPin: 'pin' }[valor] || 'abierta',
      lista: valor === 'lista' || valor === 'listaPin', pinPorInvitado: valor === 'listaPin' });
  }
  // README (ronda 142): el lugar libre solo para un grupo usa la lista de invitados: se prende sola
  if (/^(previo|ceremonia|celebracion)\.soloGrupo$|^previo\.activo$/.test(ruta) && valor && algunGrupo() && !['lista', 'listaPin'].includes(datos.acceso?.tipo)) {
    cambio('acceso.tipo', 'lista');
    aviso(datos.lugaresV2 ? 'Se activó la lista de invitados: marca a los del grupo en la columna con el título del lugar.' : 'Se activó la lista de invitados: marca a los del grupo en la columna «Lugar/fecha adicional».');
  }
  if (ruta === 'miniatura.conTexto' && datos.miniatura?.foto) { encuadrandoMiniatura = false; setTimeout(() => dibujarPaso(), 0); } // README (ronda 108): la vista previa pasa a la miniatura con nombres
  if (ruta === 'meta.descripcion' && $('#compartir-desc')) $('#compartir-desc').textContent = valor || String(S.textos?.['meta.descripcion'] || '');
  if (ruta === 'std.tipo' || ruta === 'std.diseno') escribir(datos, 'std.tarjeta.textos', {});
  if (ruta === 'stdFoto.diseno') escribir(datos, 'stdFoto.tarjeta.textos', {}); // README (ronda 175)
  if (ruta === 'agradecimiento.tipo' || ruta === 'agradecimiento.diseno') escribir(datos, 'agradecimiento.tarjeta.textos', {});
  if (ruta.startsWith('nombres.')) $('#titulo-evento').textContent = [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & ') || 'Mi invitación';
  // README (ronda 169): solo para adultos apaga la pregunta por los niños; la canción del RSVP prende la sección «Sugerir canciones»
  if (ruta === 'rsvp.adultos' && valor && leer(datos, 'rsvp.preguntas.ninos')) escribir(datos, 'rsvp.preguntas.ninos', false);
  if (ruta === 'rsvp.preguntas.cancion' && valor && leer(datos, 'secciones.canciones') !== true && S.esquema.pasos.some((x) => x.seccion === 'canciones')) {
    escribir(datos, 'secciones.canciones', true); aviso('Se prendió también «Sugerir canciones»: las canciones se guardan juntas.'); rearmar = true;
  }
  if (rearmar) { dibujarPaso(); dibujarPasos(); }
  else actualizarCondiciones();
  estado('Sin guardar…');
  clearTimeout(guardarTimer);
  guardarTimer = setTimeout(guardar, 900);
}

async function guardar() {
  if (guardando) { pendiente = true; return; }
  guardando = true; estado('Guardando…');
  try {
    await quizasMiniatura();
    const r = await api('', { method: 'PUT', body: JSON.stringify({ datos }) });
    S.faltan = r.faltan;
    // README (ronda 141): el link del grupo del lugar extra se crea al guardar: se muestra apenas llega
    if (r.datos?.previo?.clave && !datos.previo?.clave) { escribir(datos, 'previo.clave', r.datos.previo.clave); if (pasoActual?.id === 'lugares' && !document.activeElement?.closest?.('#formulario input, #formulario textarea')) dibujarPaso(); }
    if (r.plan) {
      const antes = S.plan?.plan; S.plan = r.plan; pintarPlan();
      // README (ronda 186): cambió el plan: las insignias de la sección se vuelven a pintar (si no está escribiendo)
      if (antes && antes !== r.plan.plan && !document.activeElement?.closest?.('#formulario input, #formulario textarea')) setTimeout(() => dibujarPaso(), 0);
      // README (ronda 146): la Save The Date que se prendió sola con lo Premium se apaga si ya no queda nada Premium
      // (después solo se prende a mano)
      if (datos.std?.auto && leer(datos, 'secciones.std') === true && !['premium', 'deluxe'].includes(r.plan.plan) && !['premium', 'deluxe'].includes(S.evento?.paquete)) {
        escribir(datos, 'std.auto', false); cambio('secciones.std', false, { rearmar: true }); aviso('Se quitó la tarjeta Save The Date: venía incluida con Premium.');
      }
      // La portada de Basic es más baja: con otro plan, el encuadre se redibuja con la medida nueva
      if (antes && antes !== r.plan.plan && pasoActual?.id === 'portada' && !document.activeElement?.closest?.('#formulario input, #formulario textarea')) dibujarPaso();
    }
    if (r.textosIdiomas) S.textosIdiomas = r.textosIdiomas;
    if (r.formato) S.formato = r.formato; // README (ronda 40)
    // Si cambió el esquema (por ejemplo, un idioma adicional suma sus campos) se redibuja el paso
    const cambioEsquema = r.esquema && JSON.stringify(r.esquema.pasos.map((x) => [x.id, x.campos.length])) !== JSON.stringify(S.esquema.pasos.map((x) => [x.id, x.campos.length]));
    if (r.esquema) S.esquema = paraCliente(r.esquema);
    if (cambioEsquema) { pasoActual = S.esquema.pasos.find((x) => x.id === pasoActual?.id) || S.esquema.pasos[0]; if (!document.activeElement?.closest?.('#formulario input, #formulario textarea')) dibujarPaso(); }
    else pasoActual = S.esquema.pasos.find((x) => x.id === pasoActual?.id) || pasoActual;
    estado('Guardado ✓');
    dibujarPasos();
    pintarFaltan();
    refrescarPrevia();
  } catch (e) {
    if (e.datos?.error === 'slug') { aviso('Ese link ya está ocupado. Elegir otro.', true); mostrarSlugOcupado(e.datos); }
    else aviso(e.status === 403 ? 'El link del panel no es válido.' : 'No se pudo guardar. Revisar la conexión.', true);
    estado('Sin guardar');
  } finally {
    guardando = false;
    if (pendiente) { pendiente = false; guardar(); }
  }
}

// README (ronda 91): a medida y corporativo también tienen vista previa (sin diseño todavía, la plantilla provisoria)
const hayVista = () => !!(S.evento.modelo || S.evento.producto === 'a-medida');
// Vista previa con dos iframes: la nueva versión carga atrás y recién cuando terminó se
// muestra (así no se ve la página a medio armar ni los nombres encimados al recargar)
const marcos = () => [...document.querySelectorAll('#escala iframe')];
// Dónde está cada sección en la invitación (id del elemento en los modelos)
const ANCLAS = { portada: 'home-section', musica: 'home-section', historia: 'portfolio', galeria: 'galeria', lugares: 'inicio', rsvp: 'rsvp', invitados: 'rsvp', dresscode: 'dresscode', estilos: 'dresscode',
  hospedaje: 'hospedaje-bus', bus: 'traslado', itinerario: 'itinerario', testigos: 'testigos', instagram: 'hashtag', album: 'instagram', canciones: 'musica', playlist: 'playlist', regalos: 'regalos', redes: 'cierre', pie: 'cierre' };
function irEnPrevia(f = marcos().find((x) => !x.classList.contains('atras')), suave = true) {
  try {
    const w = f.contentWindow, destino = f.contentDocument?.getElementById(ANCLAS[pasoActual?.id]);
    if (!destino) return;
    w.scrollTo({ top: destino.getBoundingClientRect().top + w.scrollY - 10, behavior: suave ? 'smooth' : 'auto' });
  } catch { /* todavía cargando */ }
}
function cargarPrevia() {
  const [frente, atras] = [marcos().find((f) => !f.classList.contains('atras')), marcos().find((f) => f.classList.contains('atras'))];
  let y = 0;
  try { y = frente.contentWindow?.scrollY || 0; } catch { /* todavía vacío */ }
  const primera = !frente.src || frente.src === 'about:blank';
  atras.onload = () => {
    try {
      const w = atras.contentWindow;
      if (primera) irEnPrevia(atras, false); else w.scrollTo(0, y);
      w.dispatchEvent(new Event('scroll')); // las animaciones de entrada se disparan al hacer scroll
    } catch { /* otro origen */ }
    setTimeout(() => {
      atras.classList.remove('atras'); atras.removeAttribute('aria-hidden'); atras.removeAttribute('tabindex');
      frente.classList.add('atras'); frente.setAttribute('aria-hidden', 'true'); frente.setAttribute('tabindex', '-1');
    }, 120);
  };
  // README (ronda 147): recién prendido el sobre de apertura, esa vez la vista previa lo muestra
  const conSobre = verSobre; verSobre = false;
  atras.src = `/vista/${id}?k=${encodeURIComponent(clave)}&t=${Date.now()}${conSobre ? '&sobre=1' : ''}`;
}
function refrescarPrevia() {
  clearTimeout(previaTimer);
  previaTimer = setTimeout(() => { if (hayVista() && $('#previa')) cargarPrevia(); }, 300);
}

// La invitación se arma siempre al tamaño de un dispositivo real y se achica entera para
// entrar en el marco (si no, en un marco angosto se veía más apretada que en un teléfono).
// · Computadora: 1280 px de ancho.  · Celular: 390 × 845.
// · Vista dividida del celular: el ancho real de la pantalla y un alto fijo, así al mover la
//   división la invitación no cambia de alto (los fondos de 100vh no se estiran ni se achican).
function escalarPrevia() {
  const p = $('#pantalla'); if (!p) return;
  const e = $('#escala');
  const ancho = p.clientWidth, alto = p.clientHeight;
  if (!ancho) return;
  const pc = p.classList.contains('pc');
  const dividida = matchMedia('(max-width: 1023px)').matches && !document.body.classList.contains('ver-previa');
  let w, h, k;
  if (pc) { w = 1280; k = ancho / w; h = alto / k; }
  else if (dividida) { w = ancho; k = 1; h = Math.max(innerHeight, 560); }
  else { w = 390; k = ancho / w; h = alto / k; }
  e.style.cssText = `width:${w}px;height:${Math.round(h)}px;transform:scale(${k});transform-origin:0 0`;
}
if (window.ResizeObserver && $('#pantalla')) new ResizeObserver(() => escalarPrevia()).observe($('#pantalla'));
document.querySelectorAll('.modo-vista button').forEach((b) => b.addEventListener('click', () => {
  document.querySelectorAll('.modo-vista button').forEach((x) => x.setAttribute('aria-pressed', String(x.dataset.modo === b.dataset.modo)));
  $('#pantalla').className = `pantalla ${b.dataset.modo}`;
  requestAnimationFrame(escalarPrevia);
}));
addEventListener('resize', escalarPrevia);

// ── Miniatura para compartir ──────────────────────────────────────────
let firmaMiniatura = null;
const nombresInvitacion = () => [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & ');
// README (ronda 151): con Dantina (Black, Lovestory, Rouge, White…), ❤ en lugar de & (su & parece un símbolo de moneda)
const nombresMiniDefecto = () => (/dantina/i.test(S.modelo?.miniatura?.fuenteTitulos || '') ? nombresInvitacion().replace(/ & /g, ' ❤ ') : nombresInvitacion());
const nombresMiniatura = () => String(datos.miniatura?.nombres || '').trim() || nombresMiniDefecto();
// README (ronda 151): la fecha de la miniatura, editable (vacío = la del evento; «-» = sin fecha)
const fechaMiniDefecto = () => (datos.celebracion?.fecha || datos.celebracion?.inicio || datos.std?.fecha || '').slice(0, 10).split('-').reverse().join(' • ');
const fechaMiniatura = () => { const v = String(datos.miniatura?.fecha || '').trim(); return v === '-' ? '' : v || fechaMiniDefecto(); };
async function quizasMiniatura() {
  if (!S.esquema.pasos.some((p) => p.campos.some((c) => c.id === 'miniatura.generada'))) return;
  const portada = (datos.fotos?.portada || [])[0];
  const conFotoPortada = datos.fotosOn?.portada !== false;
  const foto = datos.miniatura?.foto || (conFotoPortada ? portada?.url : '') || datos.fotos?.rsvp || (datos.fotos?.galeria || [])[0]?.url || '';
  // La miniatura es horizontal: el encuadre elegido para ella, o el de la portada en computadora
  const pos = datos.miniatura?.foto ? datos.miniatura?.fotoPos || '50% 50%' : portada?.posPc || portada?.pos;
  const conTexto = !!datos.miniatura?.conTexto;
  const nombres = nombresMiniatura();
  const fecha = fechaMiniatura();
  const firma = firmaDeMiniatura();
  // README (ronda 58): también se compara con la firma guardada (si cambió la fecha o los nombres, se vuelve a armar)
  if (!firma || firma === firmaMiniatura || firma === datos.miniatura?.firma) return;
  firmaMiniatura = firma;
  // Foto sola sin nombres: alcanza con la foto, no hace falta armar nada
  if (foto && !conTexto && !datos.miniatura?.foto) { escribir(datos, 'miniatura.generada', ''); escribir(datos, 'miniatura.firma', firma); pintarMiniatura(); return; }
  try {
    const blob = await armarMiniatura({ foto, pos, nombres, fecha, conTexto, estilo: S.modelo?.miniatura });
    const url = await subirArchivo(new File([blob], 'miniatura.jpg', { type: 'image/jpeg' }));
    escribir(datos, 'miniatura.generada', url);
    escribir(datos, 'miniatura.firma', firma);
  } catch (e) { console.warn('miniatura', e); }
  pintarMiniatura();
}
// README (ronda 58): la fecha sale de «Fecha del evento» (celebracion.fecha); antes se tomaba celebracion.inicio, que el
// servidor recalcula recién al guardar, y la miniatura quedaba con la fecha anterior
function firmaDeMiniatura() {
  if (!S.esquema.pasos.some((p) => p.campos.some((c) => c.id === 'miniatura.generada'))) return null;
  const portada = (datos.fotos?.portada || [])[0];
  const conFotoPortada = datos.fotosOn?.portada !== false;
  const foto = datos.miniatura?.foto || (conFotoPortada ? portada?.url : '') || datos.fotos?.rsvp || (datos.fotos?.galeria || [])[0]?.url || '';
  const pos = datos.miniatura?.foto ? datos.miniatura?.fotoPos || '50% 50%' : portada?.posPc || portada?.pos;
  const nombres = nombresMiniatura();
  const fecha = fechaMiniatura();
  // README (ronda 149): 'r149' para que se vuelva a armar con las letras a medida y los fondos oscuros
  return nombres ? JSON.stringify([foto, pos || null, !!datos.miniatura?.conTexto, nombres, fecha, 'r149']) : null;
}
// Lo que se ve al compartir: la armada (con o sin nombres) o, si no hace falta armarla, la foto
const fuenteMiniatura = () => datos.miniatura?.generada || datos.miniatura?.foto || (datos.fotosOn?.portada !== false ? datos.fotos?.portada?.[0]?.url : '') || (S.evento.modelo ? `/modelos/${S.evento.modelo}/miniatura.jpg` : '');
function pintarMiniatura() {
  const img = $('#miniatura-previa'); if (img) img.src = fuenteMiniatura();
}

async function subirArchivo(archivo) {
  const f = new FormData(); f.append('archivo', archivo);
  return (await api('/archivo', { method: 'POST', body: f })).url;
}

// README (ronda 186): los lugares «solo para un grupo» (invitaciones con lugaresV2), con el título que puso el cliente (o el de base)
const TITULO_LUGAR = { previo: 'previo.titulo', ceremonia: 'ceremonia.titulo' };
function tituloLugar(k) {
  const base = (clave) => String(S.textos?.[clave] || '').replace(/<br\s*\/?>/gi, ' ').trim();
  if (k === 'previo') return String(datos.previo?.titulo || '').trim() || tr('Lugar adicional');
  if (k === 'ceremonia') return String(datos.ceremonia?.titulo || '').trim() || base('ceremonia.religiosa') || tr('Ceremonia');
  const m = datos.ceremonia?.modo;
  const [campo, clave] = m === 'separada' ? ['titulo', 'celebracion.titulo'] : m === 'mismo-lugar' ? ['tituloUnico', 'unificado.titulo'] : ['tituloSolo', 'celebracion.sola'];
  return String(datos.celebracion?.[campo] || '').trim() || base(clave) || tr('Celebración');
}
function lugaresConGrupo() {
  if (!datos.lugaresV2) return [];
  const conCer = datos.ceremonia?.modo === 'separada';
  const lugares = [...(datos.previo?.activo && datos.previo?.primero ? ['previo'] : []), ...(conCer ? ['ceremonia'] : []), 'celebracion', ...(datos.previo?.activo && !datos.previo?.primero ? ['previo'] : [])];
  return lugares.filter((k) => datos[k]?.soloGrupo).map((k) => [k, tituloLugar(k)]);
}
const algunGrupo = () => (datos.lugaresV2 ? lugaresConGrupo().length > 0 : !!(datos.previo?.activo && datos.previo?.soloGrupo));

// ── Condiciones (campos que aparecen según otros) ─────────────────────
// si: { campo, es | no } · [todas] · { o: [alguna] } (igual que en el servidor)
function cumple(s) {
  if (Array.isArray(s)) return s.every(cumple);
  if (s.o) return s.o.some(cumple);
  const v = leer(datos, s.campo);
  if (s.vacio) return Array.isArray(v) ? !v.length : v == null || v === ''; // README (ronda 150): sin foto, sin texto…
  return s.es !== undefined ? v === s.es : s.no !== undefined ? (v ?? '') !== s.no : Array.isArray(v) ? v.length > 0 : !!v;
}
const visible = (c) => !c.si || cumple(c.si);
function actualizarCondiciones() {
  document.querySelectorAll('[data-si]').forEach((n) => { n.hidden = !cumple(JSON.parse(n.dataset.si)); });
}

// ── Campos ────────────────────────────────────────────────────────────
const placeholder = (c) => c.placeholder || (c.placeholderClave ? (S.textos[c.placeholderClave] || '').replace(/<br>/g, ' ') : '');

// El "12 / 80" va dentro del campo, abajo a la derecha (no suma un renglón)
function conContador(input, max) {
  const n = contador(input, max);
  return n ? el('div', { class: `con-contador${input.tagName === 'TEXTAREA' ? ' area' : ''}` }, input, n) : input;
}
function contador(input, max) {
  if (!max) return null;
  const n = el('div', { class: 'contador' });
  const act = () => { n.textContent = `${input.value.length} / ${max}`; n.classList.toggle('lleno', input.value.length >= max); };
  input.addEventListener('input', act); act();
  return n;
}

// ── Fotos con encuadre ────────────────────────────────────────────────
// Cada foto se ve grande en su marco con la proporción fija del diseño y se
// encuadra arrastrándola (con el dedo o el mouse; también con las flechas).
const proporcionCSS = (p) => (p ? p.replace(':', ' / ') : '');
const leerPos = (p) => (p || '50% 50%').split(' ').map((x) => parseFloat(x) || 0);

// ── Íconos (trazo fino, del mismo estilo que el de la música) ────────────
const TRAZOS = {
  portada: '<path d="M3.5 11 12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M10 20v-5.5h4V20"/>',
  musica: '<path d="M9 18V6l11-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>',
  historia: '<path d="M12 6.5C10 5 7 4.5 3 5v13c4-.5 7 0 9 1.5 2-1.5 5-2 9-1.5V5c-4-.5-7 0-9 1.5Z"/><path d="M12 6.5v13"/>',
  galeria: '<rect x="7" y="3" width="14" height="14" rx="2"/><path d="M3 7v12a2 2 0 0 0 2 2h12"/><path d="M21 13l-4-4-6 6"/>',
  lugares: '<path d="M12 21s-6-5.3-6-11a6 6 0 1 1 12 0c0 5.7-6 11-6 11Z"/><circle cx="12" cy="10" r="2.2"/>',
  rsvp: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/>',
  invitados: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.4"/><path d="M15.5 14.2A5 5 0 0 1 21 19"/>',
  dresscode: '<path d="M12 6a2 2 0 1 1 2-2"/><path d="M12 6v2l-9 7a1.5 1.5 0 0 0 1 3h16a1.5 1.5 0 0 0 1-3l-9-7"/>',
  estilos: '<path d="M12 3a9 9 0 1 0 0 18c1 0 1.5-.8 1.5-1.5 0-1.2-1-1.6-1-2.6 0-.9.7-1.4 1.6-1.4H16a5 5 0 0 0 5-5c0-4.1-4-7.5-9-7.5Z"/><circle cx="7.5" cy="11" r="1"/><circle cx="10" cy="7" r="1"/><circle cx="14.5" cy="7" r="1"/>',
  hospedaje: '<path d="M3 18V7"/><path d="M3 14h18v4"/><path d="M21 14v-2a3 3 0 0 0-3-3h-7v5"/><circle cx="7" cy="11" r="1.8"/>',
  bus: '<rect x="5" y="3" width="14" height="15" rx="2"/><path d="M5 11h14"/><circle cx="8.5" cy="14.5" r="1"/><circle cx="15.5" cy="14.5" r="1"/><path d="M7 18v2M17 18v2"/>',
  itinerario: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  testigos: '<path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 1 1-4Z"/><path d="M14.5 5.5l3 3"/><path d="M4 21h16"/>',
  instagram: '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".8"/>',
  album: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  canciones: '<path d="M4 9.5h3.5L12 5.5v13l-4.5-4H4Z"/><path d="M15.5 9a4 4 0 0 1 0 6M18 6.5a7.5 7.5 0 0 1 0 11"/>',
  playlist: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><circle cx="12" cy="12" r=".6"/>',
  regalos: '<rect x="3" y="9" width="18" height="12" rx="1"/><path d="M3 13h18M12 9v12"/><path d="M12 9S9 3 6.5 5.5 12 9 12 9Zm0 0s3-6 5.5-3.5S12 9 12 9Z"/>',
  redes: '<circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="6" r="2.5"/><circle cx="18" cy="18" r="2.5"/><path d="M8.3 10.8l7.4-3.6M8.3 13.2l7.4 3.6"/>',
  pie: '<path d="M5 21V4"/><path d="M5 4h11l-2 4 2 4H5"/>',
  descargar: '<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>',
  std: '<rect x="3" y="5" width="18" height="15" rx="2"/><path d="M3 9.5h18M8 3v4M16 3v4"/><path d="M12 17.5s-3-1.8-3-4a1.6 1.6 0 0 1 3-.9 1.6 1.6 0 0 1 3 .9c0 2.2-3 4-3 4Z"/>',
  agradecimiento: '<path d="M7 11v9H4v-9z"/><path d="M7 11l4-7c1.3 0 2.2 1.1 2 2.4L12.5 10H18a2 2 0 0 1 2 2.3l-1.2 6A2 2 0 0 1 16.8 20H7"/>',
  diseno: '<path d="M12 3a9 9 0 1 0 0 18c1.4 0 2-1 2-2 0-1.4-1.3-1.6-1.3-3s1.3-2 3-2h1.6c2 0 3.7-1.4 3.7-3.5C21 6 17 3 12 3Z"/><circle cx="7.5" cy="10.5" r="1.2"/><circle cx="10.5" cy="6.8" r="1.2"/><circle cx="15" cy="7" r="1.2"/>',
  idiomaAdicional: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.7 3 2.7 15 0 18M12 3c-2.7 3-2.7 15 0 18"/>',
  seguridad: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  idioma: '<path d="M4 5h9M8.5 3v2M6 5c.6 3.5 3 6.5 6 8M11 5c-.8 4-3.6 7-7 9"/><path d="M13 21l4-10 4 10M14.5 17.5h5"/>',
  publicar: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  camara: '<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>',
  centrar: '<circle cx="12" cy="12" r="7"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  quitar: '<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>',
  prender: '<path d="M12 3v9"/><path d="M6.3 6.3a8 8 0 1 0 11.4 0"/>',
  enviar: '<path d="M21 3 10 14"/><path d="M21 3l-7 18-4-7-7-4z"/>',
  // README (ronda 95): pestañas de Administración
  resumen: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  respuestas: '<path d="M9 11l2.5 2.5L16 9"/><rect x="3" y="4" width="18" height="16" rx="2"/>',
  mensajes: '<path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/><path d="M9 11h6M9 14h4"/>',
  mesas: '<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="3.5" r="1.5"/><circle cx="12" cy="20.5" r="1.5"/><circle cx="3.5" cy="12" r="1.5"/><circle cx="20.5" cy="12" r="1.5"/>',
  llegadas: '<path d="M14 4h4a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-4"/><path d="M3 12h11M10 8l4 4-4 4"/>',
  accesos: '<circle cx="8" cy="15" r="4"/><path d="M11 12l9-9M17 6l3 3M15 8l2 2"/>',
  recuerdo: '<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z"/>',
  recordatorios: '<path d="M6 17V11a6 6 0 0 1 12 0v6l2 2H4l2-2Z"/><path d="M10 21h4"/>', // README (ronda 172)
  candado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  // README (ronda 174): lista de invitados y menú de Administración
  editar: '<path d="M4 20h4L19 9l-4-4L4 16v4Z"/><path d="M14 6l4 4"/>',
  subir: '<path d="M12 20V8M7 12.5l5-5 5 5M5 4h14"/>',
  menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
};
const icono = (n, tam = 18) => (TRAZOS[n] ? `<svg class="ico" viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${TRAZOS[n]}</svg>` : '');

// Arrastrar fotos sin desencuadrarlas al hacer scroll en el celular: con el dedo hay que
// mantener apretado un instante (vibra) y recién ahí se mueve; si se desliza enseguida, la
// página scrollea normal. Con el mouse se arrastra directo.
const esTactil = matchMedia('(pointer: coarse)').matches;
const PISTA = esTactil ? '✥ Mantener y arrastrar' : '✥ Arrastrar';
function arrastrable(elemento, { alEmpezar, alMover, alSoltar }) {
  const punto = (e) => ({ x: e.clientX, y: e.clientY, objetivo: e.target });
  elemento.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button > 0) return;
    e.preventDefault();
    elemento.setPointerCapture(e.pointerId);
    alEmpezar(punto(e));
    const mover = (ev) => alMover(punto(ev));
    const soltar = () => { elemento.removeEventListener('pointermove', mover); elemento.removeEventListener('pointerup', soltar); elemento.removeEventListener('pointercancel', soltar); alSoltar(); };
    elemento.addEventListener('pointermove', mover); elemento.addEventListener('pointerup', soltar); elemento.addEventListener('pointercancel', soltar);
  });
  let toque = null;
  elemento.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { toque = null; return; }
    const t = e.touches[0];
    toque = { x: t.clientX, y: t.clientY, objetivo: e.target, activo: false };
    toque.timer = setTimeout(() => {
      if (!toque) return;
      toque.activo = true; elemento.classList.add('activo');
      navigator.vibrate?.(12);
      alEmpezar({ x: toque.x, y: toque.y, objetivo: toque.objetivo });
    }, 230);
  }, { passive: true });
  elemento.addEventListener('touchmove', (e) => {
    if (!toque) return;
    const t = e.touches[0];
    if (!toque.activo) {
      if (Math.hypot(t.clientX - toque.x, t.clientY - toque.y) > 10) { clearTimeout(toque.timer); toque = null; }
      return;
    }
    e.preventDefault();
    alMover({ x: t.clientX, y: t.clientY, objetivo: toque.objetivo });
  }, { passive: false });
  const fin = () => { if (!toque) return; clearTimeout(toque.timer); if (toque.activo) { elemento.classList.remove('activo'); alSoltar(); } toque = null; };
  elemento.addEventListener('touchend', fin); elemento.addEventListener('touchcancel', fin);
}

function marcoEncuadre({ url, pos, proporcion, etiqueta, redonda = false, zoom = null, alSoltar, alZoom }) {
  let [px, py] = leerPos(pos);
  let z = Math.max(1, Number(zoom) || 1);
  // La foto va en una capa: se encuadra con background-position y se acerca con scale (como en la invitación)
  const capa = el('div', { class: 'marco-img', style: `background-image:url("${url}")` });
  const marco = el('div', { class: `marco${redonda ? ' redonda' : ''}`, tabindex: 0, role: 'slider', 'aria-label': `${etiqueta || 'Encuadre'}: arrastrar la foto para encuadrarla`,
    style: `aspect-ratio:${proporcionCSS(proporcion)}` },
  capa, el('span', { class: 'pista' }, PISTA));
  const img = new Image(); img.src = url;
  const pintar = () => {
    capa.style.backgroundPosition = `${px}% ${py}%`;
    capa.style.transformOrigin = `${px}% ${py}%`;
    capa.style.transform = z > 1 ? `scale(${z})` : '';
  };
  pintar();
  const guardar = () => alSoltar(`${Math.round(px)}% ${Math.round(py)}%`);
  // Cuánto se puede mover la foto en cada eje (lo que sobra del marco, más lo que agranda el zoom)
  const sobrante = () => {
    const r = marco.getBoundingClientRect();
    if (!img.naturalWidth) return { ox: (z - 1) * r.width, oy: (z - 1) * r.height };
    const s = Math.max(r.width / img.naturalWidth, r.height / img.naturalHeight);
    return { ox: img.naturalWidth * s - r.width + (z - 1) * r.width, oy: img.naturalHeight * s - r.height + (z - 1) * r.height };
  };
  let inicio = null;
  const lim = (v) => Math.max(0, Math.min(100, v));
  arrastrable(marco, {
    alEmpezar: (p) => { inicio = { x: p.x, y: p.y, px, py, ...sobrante() }; marco.classList.add('moviendo'); },
    alMover: (p) => {
      if (!inicio) return;
      if (inicio.ox > 1) px = lim(inicio.px - ((p.x - inicio.x) / inicio.ox) * 100);
      if (inicio.oy > 1) py = lim(inicio.py - ((p.y - inicio.y) / inicio.oy) * 100);
      pintar();
    },
    alSoltar: () => { if (!inicio) return; inicio = null; marco.classList.remove('moviendo'); guardar(); },
  });
  marco.addEventListener('keydown', (e) => {
    const d = { ArrowLeft: [-5, 0], ArrowRight: [5, 0], ArrowUp: [0, -5], ArrowDown: [0, 5] }[e.key];
    if (!d) return; e.preventDefault();
    px = lim(px + d[0]); py = lim(py + d[1]); pintar(); guardar();
  });
  if (!alZoom) return marco;
  // Zoom con − y + (testigos, padrinos, lugares, historia, galería y dress code)
  const nivel = el('span', { class: 'zoom-nivel' });
  const cambiarZoom = (d) => { z = Math.round(Math.max(1, Math.min(3, z + d)) * 100) / 100; nivel.textContent = `${Math.round(z * 100)}%`; pintar(); alZoom(z > 1 ? z : undefined); };
  nivel.textContent = `${Math.round(z * 100)}%`;
  return el('div', { class: 'marco-con-zoom' }, marco,
    el('div', { class: 'zoom' }, el('button', { type: 'button', class: 'btn-zoom', 'aria-label': 'Alejar', onclick: () => cambiarZoom(-0.25) }, '−'), nivel,
      el('button', { type: 'button', class: 'btn-zoom', 'aria-label': 'Acercar', onclick: () => cambiarZoom(0.25) }, '+')));
}

// Encuadre de la portada: la foto entera con los dos recortes encima (celular y computadora).
// Arrastrando el punto (o la foto) se mueven los dos a la vez; arrastrando un marco, solo ese.
// Las proporciones son las de la portada real (medidas en la invitación): en Premium y Deluxe ocupa
// toda la pantalla (celular 9:19,5 como la vista previa; computadora 16:10); la portada de Basic
// (también Premium/Deluxe sin cuenta regresiva) es más baja: 80% del alto en el celular y 2:1 en la computadora.
const portadaBasic = () => ['gratis', 'basic'].includes(S.plan?.plan) || datos.portada?.cuenta === false;
// La foto redonda (globo): 1:1 en los dos recortes
const aspectoPortada = () => (S.modelo?.proporciones?.portada === '1:1' ? { cel: 1, pc: 1 } : portadaBasic() ? { cel: 9 / (19.5 * 0.8), pc: 2 } : { cel: 9 / 19.5, pc: 16 / 10 });
function encuadrePortada({ url, pos, posPc, zoom, zoomPc, alCambiar }) {
  const p = { cel: leerPos(pos), pc: leerPos(posPc || pos) };
  // README (ronda 67): zoom de cada recorte (1 a 3): el marco se achica sobre la foto
  const zm = { cel: Math.max(1, Number(zoom) || 1), pc: Math.max(1, Number(zoomPc ?? zoom) || 1) };
  const soloUno = S.modelo?.proporciones?.portada === '1:1'; // foto redonda (globo): un solo zoom
  const img = el('img', { src: url, alt: '', draggable: 'false' });
  const marcoCel = el('div', { class: 'recorte cel' }, el('span', { class: 'rotulo' }, 'Celular'));
  const marcoPc = el('div', { class: 'recorte pc' }, el('span', { class: 'rotulo' }, 'Computadora'));
  const punto = el('div', { class: 'foco', 'aria-hidden': 'true' });
  const lienzo = el('div', { class: 'lienzo', role: 'application', 'aria-label': 'Encuadre de la portada: arrastrar el punto para mover los dos recortes, o cada recorte por separado' }, img, marcoPc, marcoCel, punto);
  let W = 0, H = 0;
  const caja = (k) => { const a = aspectoPortada()[k]; const c = W / H > a ? { w: H * a, h: H } : { w: W, h: W / a }; return { w: c.w / zm[k], h: c.h / zm[k] }; };
  const marcoDe = { cel: marcoCel, pc: marcoPc };
  const pintar = () => {
    W = img.clientWidth; H = img.clientHeight;
    if (!W || !H) return;
    const centros = [];
    for (const k of ['cel', 'pc']) {
      const { w, h } = caja(k);
      const x = (p[k][0] / 100) * (W - w), y = (p[k][1] / 100) * (H - h);
      Object.assign(marcoDe[k].style, { left: `${x}px`, top: `${y}px`, width: `${w}px`, height: `${h}px` });
      centros.push([x + w / 2, y + h / 2]);
    }
    Object.assign(punto.style, { left: `${(centros[0][0] + centros[1][0]) / 2}px`, top: `${(centros[0][1] + centros[1][1]) / 2}px` });
  };
  // Centrar un recorte en un punto de la foto (sin salirse)
  const centrarEn = (k, cx, cy) => {
    const { w, h } = caja(k);
    const x = Math.max(0, Math.min(W - w, cx - w / 2)), y = Math.max(0, Math.min(H - h, cy - h / 2));
    p[k] = [W - w > 1 ? (x / (W - w)) * 100 : 50, H - h > 1 ? (y / (H - h)) * 100 : 50];
  };
  const emitir = () => alCambiar({ pos: `${Math.round(p.cel[0])}% ${Math.round(p.cel[1])}%`, posPc: `${Math.round(p.pc[0])}% ${Math.round(p.pc[1])}%`, zoom: zm.cel > 1 ? zm.cel : undefined, zoomPc: zm.pc > 1 ? zm.pc : undefined });
  let modo = null, inicio = null;
  const local = (pt) => { const r = img.getBoundingClientRect(); return [pt.x - r.left, pt.y - r.top]; };
  arrastrable(lienzo, {
    alEmpezar: (pt) => {
      const sobre = pt.objetivo?.closest?.('.recorte');
      modo = pt.objetivo === punto || !sobre ? 'ambos' : sobre.classList.contains('cel') ? 'cel' : 'pc';
      const [x, y] = local(pt);
      inicio = { x, y, cel: [...p.cel], pc: [...p.pc] };
      lienzo.classList.add('moviendo');
      if (modo === 'ambos' && pt.objetivo !== punto) { centrarEn('cel', x, y); centrarEn('pc', x, y); pintar(); }
    },
    alMover: (pt) => {
      if (!modo) return;
      const [x, y] = local(pt);
      if (modo === 'ambos') { centrarEn('cel', x, y); centrarEn('pc', x, y); } else {
        const { w, h } = caja(modo);
        const dx = x - inicio.x, dy = y - inicio.y;
        const x0 = (inicio[modo][0] / 100) * (W - w), y0 = (inicio[modo][1] / 100) * (H - h);
        centrarEn(modo, x0 + w / 2 + dx, y0 + h / 2 + dy);
      }
      pintar();
    },
    alSoltar: () => { if (!modo) return; modo = null; lienzo.classList.remove('moviendo'); emitir(); },
  });
  img.addEventListener('load', pintar);
  new ResizeObserver(pintar).observe(lienzo);
  const centrar = el('button', { type: 'button', class: 'btn btn-sec btn-chico', html: `${icono('centrar', 15)}<span>Centrar</span>`, onclick: () => { p.cel = [50, 50]; p.pc = [50, 50]; pintar(); emitir(); } });
  // − y + de cada recorte; el centro del marco queda en el mismo lugar de la foto
  const controlZoom = (ks, rotulo) => {
    const nivel = el('span', { class: 'zoom-nivel' }, `${Math.round(zm[ks[0]] * 100)}%`);
    const cambiar = (d) => {
      for (const k of ks) {
        const a = caja(k), cx = (p[k][0] / 100) * (W - a.w) + a.w / 2, cy = (p[k][1] / 100) * (H - a.h) + a.h / 2;
        zm[k] = Math.round(Math.max(1, Math.min(3, zm[k] + d)) * 100) / 100;
        centrarEn(k, cx, cy);
      }
      nivel.textContent = `${Math.round(zm[ks[0]] * 100)}%`; pintar(); emitir();
    };
    return el('div', { class: 'zoom' }, rotulo ? el('span', { class: 'zoom-rotulo' }, rotulo) : null,
      el('button', { type: 'button', class: 'btn-zoom', 'aria-label': rotulo ? `${tr('Alejar')} (${tr(rotulo)})` : 'Alejar', onclick: () => cambiar(-0.25) }, '−'), nivel,
      el('button', { type: 'button', class: 'btn-zoom', 'aria-label': rotulo ? `${tr('Acercar')} (${tr(rotulo)})` : 'Acercar', onclick: () => cambiar(0.25) }, '+'));
  };
  if (soloUno) zm.pc = zm.cel;
  const zooms = el('div', { class: 'zoom-portada' }, soloUno ? controlZoom(['cel', 'pc'], '') : [controlZoom(['cel'], 'Celular'), controlZoom(['pc'], 'Computadora')]);
  return el('div', { class: 'encuadre-portada' },
    el('div', { class: 'encuadre-cabeza' }, el('strong', {}, 'Encuadre de la portada'), centrar),
    lienzo, zooms,
    el('p', { class: 'ayuda' }, esTactil ? 'Mantener apretado y arrastrar: el punto mueve los dos recortes; cada marco, solo el suyo.' : 'Arrastrar el punto para mover los dos recortes a la vez, o cada marco por separado.'));
}

// README (ronda 64): cada foto se achica a la medida del lugar donde se ve (lado mayor, en px); solo se guarda esa versión
// README (ronda 168): portada 2000 y galería 1600. Una foto horizontal recortada en vertical en el celular (portada, galería
// vertical o cuadrada) usa solo una parte del ancho, y con 1000 px se veía pixelada en pantallas de alta densidad.
const LADO_FOTO = { 'fotos.portada': 2000, 'fotos.principal': 2000, 'fotos.extra': 2000, 'fotos.galeria': 1600, 'fotos.historia': 800, 'fotos.rsvp': 800,
  'fotos.instagram': 800, 'dresscode.fotos': 800, 'ceremonia.foto': 800, 'celebracion.foto': 800, foto: 500 };
const ladoDe = (c) => (c?.lado || (c?.tipo === 'fotoCompartir' ? 1200 : LADO_FOTO[c?.id] || 1600)); // README (ronda 165): c.lado (fotos chicas de los regalos)
async function subirVarias(input, cuantas, lado, alfa = false) {
  const urls = [];
  for (const a of [...input.files].slice(0, cuantas)) {
    try { urls.push(await subirArchivo(await achicarFoto(a, lado, alfa))); } catch (e) { aviso(e.message || 'No se pudo subir la foto', true); }
  }
  return urls;
}

function botonSubir({ texto, multiple, alSubir, cuantas, proporcion, clase = '', lado = 1600, alfa = false }) {
  const input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple });
  const boton = el('label', { class: `agregar ${clase}`, style: proporcion ? `aspect-ratio:${proporcionCSS(proporcion)}` : null }, input, el('span', { class: 'con-ico', html: `${icono('camara')}` }, String(texto).replace(/^＋\s*/, '')));
  input.addEventListener('change', async () => {
    boton.classList.add('subiendo'); boton.lastChild.lastChild.textContent = 'Subiendo…';
    alSubir(await subirVarias(input, cuantas, lado, alfa));
  });
  return boton;
}

// Una sola foto. Con encuadre, la posición se guarda aparte (ruta + "Pos"); con zoom, (ruta + "Zoom").
// El recuadro para subir y el marco de encuadre tienen el mismo tamaño.
function campoFoto(c, valor, alCambiar, { pos, alPos, zoom, alZoom } = {}) {
  const caja = el('div', { class: `foto-una${c.redonda ? ' chica' : ''}${c.circulo ? ' chica circulo' : ''}${c.sinRecorte ? ' sin-recorte' : ''}` }); // README (ronda 165): circulo = redonda y centrada, sin encuadre
  const dibujar = (url) => {
    caja.replaceChildren();
    if (url) {
      const vista = c.encuadre && c.proporcion && !c.sinRecorte
        ? marcoEncuadre({ url, pos: pos?.(), proporcion: c.proporcion, redonda: c.redonda, etiqueta: c.etiqueta, zoom: zoom?.(), alSoltar: (p) => alPos?.(p), alZoom: c.zoom ? (z) => alZoom?.(z) : null })
        : el('div', { class: 'foto-tal-cual' }, el('img', { src: url, alt: '' }));
      caja.append(el('div', { class: `con-quitar${c.sinRecorte ? ' tal-cual' : ''}` }, vista,
        el('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar foto', onclick: () => { alCambiar(''); alPos?.(undefined); alZoom?.(undefined); dibujar(''); } }, '✕')));
    } else if (!c.bloqueado && !c.cerrado) {
      caja.append(botonSubir({ lado: ladoDe(c), alfa: !!c.sinRecorte, texto: '＋ Subir foto', multiple: false, cuantas: 1, proporcion: c.sinRecorte ? null : (c.proporcion || '4:3'),
        alSubir: (urls) => { if (urls[0]) { alPos?.(undefined); alZoom?.(undefined); alCambiar(urls[0]); } dibujar(urls[0] || ''); } }));
    }
  };
  dibujar(valor);
  return caja;
}

// Varias fotos (galería, portada, dress code…)
const proporcionDe = (c) => (c.proporcionDe ? c.proporcionDe.valores[leer(datos, c.proporcionDe.campo)] || c.proporcion : c.proporcion);
function campoFotos(c, valor, alCambiar) {
  let lista = [].concat(valor || []).map((f) => (typeof f === 'string' ? { url: f } : { ...f }));
  if (c.portada || c.pestanas) return fotosEnPestanas(c, lista, alCambiar);
  const prop = proporcionDe(c);
  const caja = el('div', { class: `fotos-grilla${c.porFila ? ` por-fila-${c.porFila}` : ''}`, 'data-forma': forma(prop) });
  const emitir = () => alCambiar(lista.map((f) => ({ ...f })));
  const dibujar = () => {
    caja.replaceChildren();
    lista.forEach((f, i) => {
      const quitar = el('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar foto', onclick: () => { lista.splice(i, 1); dibujar(); emitir(); } }, '✕');
      const mover = i > 0 ? el('button', { type: 'button', class: 'mover', 'aria-label': 'Mover antes', onclick: () => { [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; dibujar(); emitir(); } }, '◀') : null;
      const vista = prop
        ? marcoEncuadre({ url: f.url, pos: f.pos, proporcion: prop, etiqueta: `Foto ${i + 1}`, alSoltar: (p) => { f.pos = p; emitir(); }, zoom: f.zoom, alZoom: c.zoom ? (z) => { if (z) f.zoom = z; else delete f.zoom; emitir(); } : null })
        : el('div', { class: 'foto' }, el('img', { src: f.url, alt: '', loading: 'lazy' }));
      caja.append(el('div', { class: 'con-quitar' }, vista, quitar, mover));
    });
    if (lista.length < (c.max || 12) && !c.bloqueado && !c.cerrado) {
      caja.append(botonSubir({ lado: ladoDe(c), texto: `＋ Agregar (${lista.length}/${c.max || 12})`, multiple: true, cuantas: (c.max || 12) - lista.length, proporcion: prop,
        alSubir: (urls) => { lista.push(...urls.map((url) => ({ url }))); dibujar(); emitir(); } }));
    }
  };
  dibujar();
  return caja;
}

// Portada: una pestaña por foto (si el modelo trae varias). El encuadre aparece recién
// cuando hay una foto cargada, así la pantalla no se llena de recuadros vacíos.
function fotosEnPestanas(c, lista, alCambiar) {
  const max = c.max || 1;
  let activa = 0;
  const emitir = () => alCambiar(lista.filter(Boolean).map((f) => ({ ...f })));
  const caja = el('div', { class: 'pestanas-fotos' });
  const dibujar = () => {
    const f = lista[activa];
    const n = max > 1 ? ` ${activa + 1}` : '';
    const tabs = max > 1 ? el('div', { class: 'pestanas', role: 'tablist' }, Array.from({ length: max }, (_, i) => el('button', {
      type: 'button', role: 'tab', class: 'pestana', 'aria-selected': String(i === activa), title: lista[i] ? 'Con foto' : 'Sin foto',
      onclick: () => { activa = Math.min(i, lista.length); dibujar(); } }, `Foto ${i + 1}`))) : null;
    const subir = botonSubir({ lado: ladoDe(c), texto: f ? `Cambiar foto${n}` : `Cargar foto${n}`, multiple: false, cuantas: 1, clase: 'cargar',
      alSubir: (urls) => { if (urls[0]) { const k = Math.min(activa, lista.length); lista[k] = { url: urls[0] }; activa = k; emitir(); } dibujar(); } });
    const quitar = f && !c.bloqueado ? el('button', { type: 'button', class: 'btn-link quitar-foto', onclick: () => {
      lista.splice(activa, 1); activa = Math.min(activa, Math.max(0, lista.length - 1)); emitir(); dibujar(); }, html: `${icono('quitar', 15)}<span>Quitar esta foto</span>` }) : null;
    caja.replaceChildren(...[tabs, el('div', { class: `pestana-cuerpo${max > 1 ? '' : ' sola'}` },
      el('div', { class: 'subir-portada' }, subir, quitar || el('span', { class: 'sin-archivo' }, 'Ninguna foto elegida')),
      // README (ronda 118): modelos que muestran la foto con su proporción (Romantic): sin encuadre por dispositivo
      f && c.sinEncuadre ? el('img', { class: 'portada-sin-encuadre', src: f.url, alt: '', style: 'display:block;max-width:100%;max-height:320px;border-radius:10px;margin-top:10px' }) : f ? encuadrePortada({ url: f.url, pos: f.pos, posPc: f.posPc, zoom: f.zoom, zoomPc: f.zoomPc, alCambiar: ({ pos, posPc, zoom, zoomPc }) => { f.pos = pos; f.posPc = posPc; if (zoom) f.zoom = zoom; else delete f.zoom; if (zoomPc) f.zoomPc = zoomPc; else delete f.zoomPc; emitir(); } }) : null)].filter(Boolean));
  };
  dibujar();
  return caja;
}
const forma = (p) => { if (!p) return 'libre'; const [a, b] = p.split(':').map(Number); return a / b > 1.2 ? 'ancha' : a / b < 0.8 ? 'alta' : 'cuadrada'; };

// Número con − y + (acompañantes, segundo de inicio de la canción…)
function campoContador(c, valor, alCambiar, idHtml) {
  const min = c.min ?? 0, max = c.max ?? 99, paso = c.paso || 1;
  let n = Number(valor ?? c.defecto ?? min) || min;
  const salida = el('output', { id: idHtml, 'aria-live': 'polite' }, String(n));
  const cambiar = (d) => { n = Math.max(min, Math.min(max, n + d)); salida.textContent = String(n); menos.disabled = n <= min; mas.disabled = n >= max; alCambiar(n); };
  const menos = el('button', { type: 'button', class: 'btn-contador', 'aria-label': 'Menos', disabled: !!c.bloqueado || n <= min, onclick: () => cambiar(-paso) }, '−');
  const mas = el('button', { type: 'button', class: 'btn-contador', 'aria-label': 'Más', disabled: !!c.bloqueado || n >= max, onclick: () => cambiar(paso) }, '+');
  return el('div', { class: 'contador-num' }, menos, salida, mas);
}

// Íconos del itinerario: desplegable con el ícono y su nombre
function selectorIconos(c, actual, alCambiar, idHtml) {
  let elegido = actual || '';
  const src = (v) => c.valores.find((o) => o.v === v)?.src || c.iconos.replace('{v}', v);
  const nombre = (v) => c.valores.find((o) => o.v === v)?.etiqueta || '';
  const lista = el('div', { class: 'lista-iconos', role: 'listbox', hidden: true });
  const muestra = el('span', { class: 'icono-tile' });
  const texto = el('span', { class: 'nombre' });
  const cerrar = () => { lista.hidden = true; boton.setAttribute('aria-expanded', 'false'); };
  const boton = el('button', { type: 'button', class: 'icono-actual', id: idHtml, 'aria-haspopup': 'listbox', 'aria-expanded': 'false', disabled: !!c.bloqueado,
    onclick: () => { lista.hidden = !lista.hidden; boton.setAttribute('aria-expanded', String(!lista.hidden)); if (!lista.hidden) lista.querySelector('[aria-selected="true"]')?.scrollIntoView({ block: 'nearest' }); } },
  muestra, texto, el('span', { class: 'flecha' }, '▾'));
  const pintar = () => {
    muestra.replaceChildren(elegido ? el('img', { src: src(elegido), alt: '' }) : el('span', { class: 'sin-icono' }, '?'));
    texto.textContent = elegido ? nombre(elegido) : 'Elegir ícono';
    lista.querySelectorAll('button').forEach((b) => b.setAttribute('aria-selected', String(b.dataset.v === elegido)));
  };
  lista.append(...c.valores.map((o) => el('button', { type: 'button', role: 'option', 'data-v': o.v,
    onclick: () => { elegido = o.v; cerrar(); pintar(); alCambiar(o.v); } },
  el('span', { class: 'icono-tile chico' }, el('img', { src: src(o.v), alt: '', loading: 'lazy' })), el('span', {}, o.etiqueta))));
  document.addEventListener('click', (e) => { if (!caja.contains(e.target)) cerrar(); });
  pintar();
  const caja = el('div', { class: 'selector-iconos' }, boton, lista);
  return caja;
}

function campoMp3(c, valor, alCambiar) {
  const caja = el('div', { class: 'campo-mp3' });
  const dibujar = (v) => {
    caja.replaceChildren();
    if (v) caja.append(el('audio', { controls: true, preload: 'none', src: v, style: 'width:100%' }),
      el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => { alCambiar(''); dibujar(''); } }, 'Quitar canción'));
    else {
      const input = el('input', { type: 'file', accept: 'audio/mpeg,.mp3', disabled: c.bloqueado });
      const estadoArchivo = el('span', { class: 'sin-archivo' }, '');
      input.addEventListener('change', async () => {
        const a = input.files[0]; if (!a) return;
        if (!/mpeg|mp3/.test(a.type) && !/\.mp3$/i.test(a.name)) { aviso('Solo archivos MP3', true); return; }
        if (a.size > (c.maxMB || 12) * 1048576) { aviso(`El MP3 supera ${c.maxMB || 12} MB`, true); return; }
        estadoArchivo.textContent = tr('Subiendo {archivo}…', { archivo: a.name });
        try { const url = await subirArchivo(new File([a], a.name, { type: 'audio/mpeg' })); alCambiar(url); dibujar(url); } catch (e) { aviso(e.message, true); estadoArchivo.textContent = 'No se pudo subir'; }
      });
      caja.append(el('label', { class: `btn btn-cargar${c.bloqueado ? ' deshabilitado' : ''}` }, input, `♫ ${c.boton || 'Cargar música'}`), estadoArchivo);
    }
  };
  dibujar(valor);
  return caja;
}

// Video de portada (MP4, hasta 30 segundos): se ve en pantalla vertical y horizontal
function campoVideo(c, valor, alCambiar) {
  const caja = el('div', { class: 'campo-video' });
  const dibujar = (v) => {
    caja.replaceChildren();
    if (v) {
      const video = (clase) => el('video', { class: clase, src: v, muted: true, autoplay: true, loop: true, playsinline: true });
      caja.append(el('div', { class: 'videos' },
        el('figure', { class: 'col-h' }, el('div', { class: 'pantalla h' }, video('fondo'), video('frente')), el('figcaption', {}, 'Pantalla horizontal')),
        el('figure', { class: 'col-v' }, el('div', { class: 'pantalla v' }, video('frente')), el('figcaption', {}, 'Pantalla vertical'))),
      el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => { alCambiar(''); dibujar(''); } }, 'Quitar video'));
      caja.querySelectorAll('video').forEach((x) => { x.muted = true; });
      return;
    }
    const input = el('input', { type: 'file', accept: 'video/mp4,.mp4', disabled: c.bloqueado });
    const estadoArchivo = el('span', { class: 'sin-archivo' }, 'Ningún archivo elegido');
    input.addEventListener('change', async () => {
      const a = input.files[0]; if (!a) return;
      if (a.size > (c.maxMB || 40) * 1048576) { aviso(`El video supera ${c.maxMB || 40} MB`, true); return; }
      const seg = await new Promise((ok) => { const v = document.createElement('video'); v.preload = 'metadata'; v.onloadedmetadata = () => ok(v.duration); v.onerror = () => ok(NaN); v.src = URL.createObjectURL(a); });
      if (!(seg <= (c.maxSeg || 30) + 0.5)) { aviso(`El video tiene que durar hasta ${c.maxSeg || 30} segundos`, true); return; }
      estadoArchivo.textContent = tr('Subiendo {archivo}…', { archivo: a.name });
      try { const url = await subirArchivo(new File([a], a.name, { type: 'video/mp4' })); alCambiar(url); dibujar(url); } catch (e) { aviso(e.message, true); estadoArchivo.textContent = 'No se pudo subir'; }
    });
    caja.append(el('label', { class: 'btn btn-cargar' }, input, '▶ Cargar video'), estadoArchivo);
  };
  dibujar(valor);
  return caja;
}

// Tarjetas con dibujo (cómo se ve la galería, proporción de las fotos)
const DIBUJOS = {
  carrusel: '<rect x="4" y="12" width="6" height="20" rx="1"/><rect x="14" y="6" width="20" height="32" rx="2" class="lleno"/><rect x="38" y="12" width="6" height="20" rx="1"/>',
  mosaico: '<rect x="4" y="6" width="22" height="32" rx="2" class="lleno"/><rect x="29" y="6" width="15" height="14.5" rx="2"/><rect x="29" y="23.5" width="15" height="14.5" rx="2"/>',
  grilla: '<rect x="4" y="6" width="19" height="14.5" rx="2" class="lleno"/><rect x="25" y="6" width="19" height="14.5" rx="2"/><rect x="4" y="23.5" width="19" height="14.5" rx="2"/><rect x="25" y="23.5" width="19" height="14.5" rx="2" class="lleno"/>',
  polaroids: '<g transform="rotate(-6 16 22)"><rect x="5" y="6" width="20" height="28" rx="1"/><rect x="8" y="9" width="14" height="15" class="lleno"/></g><g transform="rotate(6 32 22)"><rect x="23" y="8" width="20" height="28" rx="1"/><rect x="26" y="11" width="14" height="15" class="lleno"/></g>',
  cuadrada: '<rect x="12" y="6" width="24" height="24" rx="1"/>',
  horizontal: '<rect x="6" y="9" width="36" height="22" rx="1"/>',
  vertical: '<rect x="15" y="3" width="18" height="30" rx="1"/>',
};
function tarjetas(c, actual, alCambiar, dis) {
  const ayuda = el('p', { class: 'ayuda' });
  const pintarAyuda = (v) => { ayuda.textContent = c.valores.find((o) => o.v === v)?.ayuda || ''; ayuda.hidden = !ayuda.textContent; };
  const grupo = el('div', { class: `tarjetas tarjetas-${c.tarjetas}`, role: 'radiogroup' }, c.valores.map((o) => {
    const i = el('input', { type: 'radio', name: `t-${c.id}`, value: o.v, checked: o.v === actual, disabled: dis });
    i.addEventListener('change', () => { pintarAyuda(o.v); alCambiar(o.v, c.rearmar ? { rearmar: true } : undefined); });
    return el('label', { class: 'tarjeta-opcion' }, i, el('span', { class: 'dibujo', html: `<svg viewBox="0 0 48 40" aria-hidden="true">${DIBUJOS[o.v] || ''}</svg>` }), el('span', { class: 'nombre' }, o.etiqueta));
  }));
  pintarAyuda(actual);
  return [grupo, ayuda];
}

// Colores elegidos (dress code: colores a evitar): círculos con ✕ y "Agregar"
function campoColores(c, valor, alCambiar, dis) {
  let lista = [].concat(valor || []).filter(Boolean);
  const caja = el('div', { class: 'chips-color' });
  const dibujar = () => {
    caja.replaceChildren(...lista.map((col, i) => {
      const input = el('input', { type: 'color', value: col, 'aria-label': `Color ${i + 1}`, disabled: dis });
      input.addEventListener('change', () => { lista[i] = input.value; alCambiar([...lista]); dibujar(); });
      return el('span', { class: 'chip-color', style: `--c:${col}` }, input,
        dis ? null : el('button', { type: 'button', class: 'quitar-color', 'aria-label': 'Quitar color', onclick: () => { lista.splice(i, 1); alCambiar([...lista]); dibujar(); } }, '✕'));
    }));
    if (lista.length < (c.max || 4) && !dis) {
      const nuevo = el('input', { type: 'color', value: '#ffffff', class: 'oculto-color' });
      nuevo.addEventListener('change', () => { lista.push(nuevo.value); alCambiar([...lista]); dibujar(); });
      caja.append(el('label', { class: 'btn btn-sec btn-chico agregar-color' }, nuevo, '＋ Agregar'));
    }
  };
  dibujar();
  return caja;
}

// Paleta del diseño: los 4 colores originales del modelo para cambiar (o quitar)
function campoPaleta(c, valor, alCambiar, dis) {
  const original = c.original || [];
  let lista = original.map((o, i) => (Array.isArray(valor) && i in valor ? valor[i] : o));
  const caja = el('div', { class: 'paleta' });
  const emitir = () => alCambiar([...lista]);
  const dibujar = () => caja.replaceChildren(...lista.map((col, i) => {
    const muestra = el('input', { type: 'color', value: col || '#ffffff', 'aria-label': `Color ${i + 1}`, disabled: dis });
    const hex = el('input', { type: 'text', value: col || '', maxlength: 7, placeholder: 'Quitar', spellcheck: 'false', 'aria-label': `Color ${i + 1} en hexadecimal`, disabled: dis });
    muestra.addEventListener('input', () => { lista[i] = muestra.value; hex.value = muestra.value; emitir(); });
    hex.addEventListener('input', () => { const v = hex.value.trim(); if (/^#[0-9a-f]{6}$/i.test(v)) { lista[i] = v; muestra.value = v; emitir(); } });
    return el('div', { class: `color-fila${col ? '' : ' quitado'}` }, el('span', { class: 'nombre' }, `Color ${i + 1}`), muestra, hex,
      el('button', { type: 'button', class: 'btn-icono', title: col ? 'Quitar este color' : 'Volver al original', disabled: dis,
        onclick: () => { lista[i] = col ? '' : original[i]; emitir(); dibujar(); } }, col ? '✕' : '↺'));
  }));
  dibujar();
  return caja;
}

// Tipografías: grilla con "Abc" en cada fuente y una prueba con texto y tamaño
// README (ronda 145): Dantina y Amsterdam tienen trazos muy largos: más chicas para que no se salgan del botón
const ESCALA_FUENTE = { Dantina: 0.47, 'Amsterdam Four': 0.52, 'Fleur De Leah': 0.85, Monoton: 0.8, Neonderthaw: 0.9, 'Mrs Saint Delafield': 0.85, 'Passions Conflict': 0.95 };
function campoFuente(c, valor, alCambiar, dis) {
  let elegida = valor || '';
  let tam = 34, todas = false;
  const caja = el('div', { class: 'fuentes' });
  const prueba = el('input', { type: 'text', class: 'prueba-texto', value: '', placeholder: 'Escribir un texto para probar', maxlength: 60 });
  const dibujar = () => {
    const visibles = todas ? c.valores : c.valores.slice(0, 20);
    const grilla = el('div', { class: 'grilla-fuentes', role: 'radiogroup' }, visibles.map((f) => el('button', {
      type: 'button', role: 'radio', 'aria-checked': String(f === elegida), class: 'fuente', disabled: dis,
      onclick: () => { elegida = f; alCambiar(f); dibujar(); } }, el('span', { class: 'abc', style: `font-family:'${f}';font-size:${Math.round(28 * (ESCALA_FUENTE[f] || 1))}px` }, 'Abc'), el('span', { class: 'nombre' }, f))));
    const mas = c.valores.length > 20 ? el('button', { type: 'button', class: 'btn-link', onclick: () => { todas = !todas; dibujar(); } }, todas ? 'Ver menos fuentes' : `${tr('Ver todas')} (${c.valores.length})`) : null;
    prueba.style.fontFamily = elegida ? `'${elegida}'` : '';
    const k = () => ESCALA_FUENTE[elegida] || 1;
    prueba.style.fontSize = `${tam * k()}px`;
    const muestra = elegida ? el('div', { class: 'prueba' }, el('small', {}, 'Fuente elegida'), el('strong', {}, elegida), prueba,
      el('div', { class: 'tamano' }, 'Tamaño', el('button', { type: 'button', class: 'btn-zoom', 'aria-label': 'Más chico', onclick: () => { tam = Math.max(16, tam - 4); prueba.style.fontSize = `${tam * k()}px`; } }, '−'),
        el('button', { type: 'button', class: 'btn-zoom', 'aria-label': 'Más grande', onclick: () => { tam = Math.min(72, tam + 4); prueba.style.fontSize = `${tam * k()}px`; } }, '+'))) : null;
    caja.replaceChildren(...[grilla, mas, muestra].filter(Boolean));
  };
  dibujar();
  return caja;
}

// Idioma principal: un desplegable y, para el español, sus variantes
function campoIdioma(c, valor, alCambiar, idHtml, dis) {
  const actual = valor || c.defecto || 'es';
  const base = actual.startsWith('es') ? 'es' : actual;
  const s = el('select', { id: idHtml, disabled: dis }, c.idiomas.map((o) => el('option', { value: o.v, selected: o.v === base }, o.etiqueta)));
  s.addEventListener('change', () => alCambiar(s.value === 'es' ? (actual.startsWith('es') ? actual : 'es') : s.value, { rearmar: true }));
  const radios = base === 'es' ? el('div', { class: 'opciones variantes compactas', role: 'radiogroup' }, c.variantes.map((o) => {
    const i = el('input', { type: 'radio', name: `var-${idHtml}`, value: o.v, checked: o.v === actual, disabled: dis });
    i.addEventListener('change', () => alCambiar(o.v));
    return el('label', { class: 'opcion' }, i, el('span', {}, o.etiqueta));
  })) : null;
  return [s, radios];
}

// País y zona horaria: un buscador sobre la lista de todos los países
function campoZona(c, valor, alCambiar, idHtml, dis) {
  const s = el('select', { id: idHtml, disabled: dis }, el('option', { value: '' }, 'Elegir…'),
    (c.valores || []).map((o) => el('option', { value: o.v, selected: o.v === valor }, o.etiqueta)));
  s.addEventListener('change', () => alCambiar(s.value));
  return s;
}

// Foto para compartir: el botón para subirla; se encuadra directo en la vista previa de abajo
function campoFotoCompartir(c, valor, alCambiar) {
  const caja = el('div', { class: 'foto-compartir' });
  caja.append(botonSubir({ lado: ladoDe(c), texto: valor ? 'Cambiar foto' : 'Subir foto', multiple: false, cuantas: 1, clase: 'btn-cargar-foto',
    alSubir: (urls) => { if (urls[0]) { escribir(datos, `${c.id}Pos`, undefined); alCambiar(urls[0], { rearmar: true }); } } }));
  return caja;
}

// Cómo se ve el link al compartirlo (como en Facebook o WhatsApp). Con foto propia se
// encuadra arrastrándola ahí mismo; la ✕ la quita.
let encuadrandoMiniatura = false; // README (ronda 108)
function vistaCompartir() {
  const nombres = nombresInvitacion();
  const t = (k) => String(S.textos?.[k] || '');
  const tituloLink = t('meta.titulo').replace('{evento}', t('evento.nombre')).replace('{nombres}', nombres || '…');
  const desc = datos.meta?.descripcion || t('meta.descripcion');
  const propia = datos.miniatura?.foto;
  const quitar = el('button', { type: 'button', class: 'quitar', 'aria-label': 'Quitar foto', onclick: () => { escribir(datos, 'miniatura.fotoPos', undefined); cambio('miniatura.foto', '', { rearmar: true }); } }, '✕');
  // README (ronda 108): con foto propia y «Imagen y nombres», la vista previa es la miniatura armada (con los nombres), igual
  // a lo que se ve al compartir; el encuadre se ajusta aparte, con «Ajustar encuadre». Antes se veía solo la foto, sin nombres.
  const conNombres = !!datos.miniatura?.conTexto && !encuadrandoMiniatura;
  const imagen = propia && !conNombres
    ? el('div', {}, el('div', { class: 'con-quitar' }, marcoEncuadre({ url: propia, pos: datos.miniatura?.fotoPos, proporcion: '1.91:1', etiqueta: 'Foto al compartir', alSoltar: (p) => cambio('miniatura.fotoPos', p) }), quitar),
      datos.miniatura?.conTexto ? el('button', { type: 'button', class: 'btn-link', onclick: () => { encuadrandoMiniatura = false; dibujarPaso(); } }, 'Listo: ver con los nombres') : null)
    : propia
      ? el('div', {}, el('div', { class: 'con-quitar' }, el('img', { id: 'miniatura-previa', alt: '', src: fuenteMiniatura() }), quitar),
        el('button', { type: 'button', class: 'btn-link', onclick: () => { encuadrandoMiniatura = true; dibujarPaso(); } }, 'Ajustar encuadre'))
      : el('img', { id: 'miniatura-previa', alt: '', src: fuenteMiniatura() });
  return el('div', { class: 'tarjeta-compartir' }, imagen,
    el('div', { class: 'cuerpo' }, el('small', {}, dominioInv().toUpperCase()), el('strong', { id: 'compartir-titulo' }, tituloLink), el('span', { id: 'compartir-desc' }, desc)));
}

function campoSlug(c, valor, alCambiar) {
  const input = el('input', { type: 'text', value: valor || '', maxlength: c.max, autocomplete: 'off', spellcheck: 'false', 'aria-describedby': 'estado-slug' });
  const info = el('div', { class: 'estado-slug', id: 'estado-slug', 'aria-live': 'polite' });
  const chips = el('div', { class: 'chips' });
  let t = null;
  const revisar = async () => {
    const s = input.value;
    if (s.length < 3) { info.textContent = 'Mínimo 3 letras.'; info.className = 'estado-slug no'; return; }
    const r = await api(`/slug?s=${encodeURIComponent(s)}`);
    if (r.pedido !== s) input.value = r.pedido;
    info.textContent = r.disponible ? '✓ Disponible' : 'Ese link ya está ocupado. Opciones libres:';
    info.className = `estado-slug ${r.disponible ? 'ok' : 'no'}`;
    chips.replaceChildren(...(r.disponible ? [] : r.alternativas.map((x) => el('button', { type: 'button', onclick: () => { input.value = x; revisar(); } }, x))));
    if (r.disponible) alCambiar(r.pedido);
  };
  input.addEventListener('input', () => { clearTimeout(t); t = setTimeout(revisar, 500); });
  mostrarSlugOcupado = (r) => { info.textContent = 'Ese link ya está ocupado. Opciones libres:'; info.className = 'estado-slug no'; chips.replaceChildren(...r.alternativas.map((x) => el('button', { type: 'button', onclick: () => { input.value = x; revisar(); } }, x))); };
  if (!valor) {
    // Primera vez: el servidor propone uno libre con los nombres (README ronda 161: juana-y-pedro, martina-15, juan-40…)
    api('/slug?s=').then((r) => { if (r?.pedido && !input.value) { input.value = r.pedido; revisar(); } }).catch(() => {});
  }
  return el('div', {}, el('div', { class: 'slug' }, el('span', {}, S.evento.linkCorto ? `${dominioInv()}/` : String(c.prefijo || '').replace('amoinvitar.com', dominioInv())), input), info, chips);
}
let mostrarSlugOcupado = () => {};
// README (ronda 89): el dominio de las invitaciones (el propio del profesional Studio, si está activo)
const dominioInv = () => S?.empresa?.host || 'amoinvitar.com';
// README (ronda 161): las invitaciones nuevas van con el link corto (amoinvitar.com/juana-y-pedro); las publicadas antes, con el tipo
const rutaTipo = () => (S?.evento?.linkCorto ? '' : `${S.evento.tipo}/`);

// Lo que recibe un invitado según la opción elegida (con el primero de la lista, o un ejemplo)
function ejemploAcceso() {
  const t = datos.acceso?.tipo || 'abierta';
  const base = `${dominioInv()}/${rutaTipo()}${datos.slug || S.evento.slug || 'tu-link'}`;
  const i = (S.invitados || [])[0] || { nombre: 'Juan', codigo: 'juan-xk2p', pin: '4821' };
  const quien = String(i.nombre || 'Juan').split(' ')[0];
  const txt = {
    abierta: `Todos reciben: ${base}`,
    pin: `Todos reciben: ${base} · PIN ${datos.acceso?.pin || '1234'}`,
    lista: `${tr('{nombre} recibe:', { nombre: quien })} ${base}?inv=${i.codigo || 'juan-xk2p'}`,
    listaPin: `${tr('{nombre} recibe:', { nombre: quien })} ${base}?inv=${i.codigo || 'juan-xk2p'} · PIN ${i.pin || '4821'}`,
  }[t];
  const ej = el('p', { class: 'ejemplo-acceso' }, el('span', { 'aria-hidden': 'true' }, '💬 '), txt);
  // README (ronda 174): con lista, el aviso de lista cerrada va debajo del ejemplo (antes estaba en «Enviar»)
  if (!t.startsWith('lista')) return ej;
  return el('div', { class: 'ejemplo-caja' }, ej, el('p', { class: 'ad-aviso aviso-lista-cerrada' }, '🔒 ', t === 'listaPin'
    ? 'Lista cerrada: solo entran los invitados de la lista, cada uno con su link personal y su PIN.'
    : 'Lista cerrada: solo entran los invitados de la lista, cada uno con su link personal.'));
}

// Prefijo telefónico y número de ejemplo según el país / zona horaria del evento (scripts/prefijos.py)
let PREFIJOS = null;
const cargarPrefijos = () => (PREFIJOS ? Promise.resolve(PREFIJOS) : fetch('/panel/prefijos.json').then((r) => r.json()).then((x) => (PREFIJOS = x)).catch(() => (PREFIJOS = {})));
const prefijoEvento = () => PREFIJOS?.[datos.zonaHoraria] || null;
const ZONA_NOMBRE = () => {
  const c = S.esquema?.pasos?.flatMap((p) => p.campos || []).find((x) => x.id === 'zonaHoraria');
  return c?.valores?.find((z) => z.v === datos.zonaHoraria)?.pais || 'el país del evento';
};
// Un número sin código de país se completa con el del evento (sin el 0 del principio; en Argentina, sin el 15 y con el 9 de los celulares)
function telInternacional(t) {
  let n = String(t || '').trim();
  if (!n) return '';
  if (n.startsWith('+')) return '+' + n.slice(1).replace(/\D/g, '');
  if (n.startsWith('00')) return '+' + n.slice(2).replace(/\D/g, '');
  const p = prefijoEvento();
  n = n.replace(/\D/g, '').replace(/^0+/, '');
  if (!p || !n) return n;
  if (p.cod === '+54') {
    // Celular argentino escrito como característica + 15 + número (ej. 11 15 5555-1234): se saca el 15
    if (n.length === 12) for (const c of [2, 3, 4]) if (n.substr(c, 2) === '15') { n = n.slice(0, c) + n.slice(c + 2); break; }
    if (!n.startsWith('9')) n = `9${n}`;
  }
  return p.cod + n;
}

// README (ronda 174): ventana propia (aparte de #modal), para abrir encima de otra (la lista dentro de «Mesas»)
function abrirDialogo(titulo, cuerpo, pie = null) {
  const d = el('dialog', { class: 'modal dialogo' });
  const cerrar = () => d.close();
  d.append(el('div', { class: 'modal-cuerpo' }, el('div', { class: 'modal-cabeza' }, el('h2', {}, titulo), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrar }, '✕')), cuerpo, pie));
  d.addEventListener('click', (e) => { if (e.target === d) cerrar(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
  return { cerrar, d };
}
// README (ronda 174): ¿quién puede entrar? (las tarjetas de «Invitados y acceso»), para la pestaña «Invitados» de Administración.
// Al cambiar el tipo se guarda y se avisa (la administración se vuelve a armar: cambian las pestañas que dependen de la lista)
function cajaAcceso(alCambiarTipo) {
  const paso = S.esquema.pasos.find((p) => p.campos?.some((c) => c.id === 'acceso.tipo'));
  const campos = (paso?.campos || []).filter((c) => c.id.startsWith('acceso.'));
  const caja = el('div', { class: 'modal-acceso' });
  const pintar = () => caja.replaceChildren(...campos.filter((c) => !c.si || cumple(c.si)).map((c) => campo(c, leer(datos, c.id), async (v) => {
    cambio(c.id, v);
    if (c.id !== 'acceso.tipo') return;
    pintar(); clearTimeout(guardarTimer);
    try { await guardar(); } catch { /* el aviso ya salió */ }
    alCambiarTipo?.();
  }, 'aj-')).filter(Boolean));
  pintar();
  return caja;
}
// README (ronda 174): la lista de invitados, igual en «Invitados y acceso» (edición), la pestaña «Invitados» y «Mesas»
// (administración): una fila por invitado con sus pases y su mesa a mano (selectores), y nombre, teléfono o familia desde el lápiz.
function campoInvitados({ aviso: conAviso = false, titulo = 'Lista de invitados' } = {}) {
  const caja = el('div', { class: 'inv-caja' });
  let lista = S.invitados.map((i) => ({ ...i }));
  // README (ronda 32): el plan Gratis admite hasta 35 invitados (el servidor también lo controla)
  const TOPE = S.plan?.plan === 'gratis' ? (S.plan?.topeGratis || 35) : 0; // README (ronda 147): solo mientras siga en Gratis
  let t = null, version = 0;
  const guardarLista = () => { version++; clearTimeout(t); t = setTimeout(async () => {
    const v = version;
    try {
      const r = await api('/invitados', { method: 'PUT', body: JSON.stringify({ invitados: lista.filter((i) => String(i.nombre || '').trim()) }) });
      S.invitados = r.invitados;
      // Si no se tocó nada mientras se guardaba, la lista queda con los códigos y PIN que dio el servidor
      if (v === version) { lista = r.invitados.map((i) => ({ ...i })); pintarFilas(); }
      estado('Guardado ✓');
    } catch (e) { aviso(e?.message && /Gratis/.test(e.message) ? e.message : 'No se pudo guardar la lista', true); }
  }, 600); };
  const sumar = (filas) => {
    let nuevas = filas.filter((x) => x.nombre);
    let cortado = false;
    if (TOPE && lista.length + nuevas.length > TOPE) { nuevas = nuevas.slice(0, Math.max(0, TOPE - lista.length)); cortado = true; }
    if (nuevas.some((x) => x.telefono)) verTel = true;
    lista.push(...nuevas);
    dibujar(); guardarLista();
    aviso(cortado ? tr('El plan Gratis admite hasta {tope} invitados: se sumaron {n}. Mejora tu plan para sumar más.', { tope: TOPE, n: nuevas.length }) : nuevas.length ? tr('{n} invitados sumados', { n: nuevas.length }) : 'No se encontraron nombres en el archivo', cortado || !nuevas.length);
  };
  const archivo = el('input', { type: 'file', accept: '.xlsx,.csv,.txt,.vcf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/vcard,text/x-vcard' });
  archivo.addEventListener('change', async () => {
    const a = archivo.files[0]; if (!a) return;
    try { sumar((await leerPlanilla(a)).map((i) => ({ ...i, telefono: telInternacional(i.telefono) }))); } catch (e) { aviso(e.message || 'No se pudo leer el archivo', true); }
    archivo.value = '';
  });
  // Contactos del celular: en Android (Chrome) se eligen directo de la agenda; en el iPhone, con el archivo .vcf (la ayuda lo explica)
  const hayAgenda = 'contacts' in navigator && 'select' in (navigator.contacts || {});
  const desdeAgenda = async () => {
    if (!hayAgenda) { ayuda(); return; }
    try {
      const cs = await navigator.contacts.select(['name', 'tel'], { multiple: true });
      sumar(cs.map((c) => ({ nombre: String((c.name || [])[0] || '').slice(0, 80), telefono: telInternacional((c.tel || [])[0]), pases: 0, mesa: '' })));
    } catch { /* canceló */ }
  };
  // Dos opciones independientes: familias (un link para varios) y teléfonos (WhatsApp directo)
  let verFamilias = lista.some((i) => i.integrantes);
  let verTel = lista.some((i) => i.telefono);
  if (!PREFIJOS) cargarPrefijos().then(() => dibujar());
  const lleno = () => { if (TOPE && lista.length >= TOPE) { aviso(tr('El plan Gratis admite hasta {tope} invitados. Mejora tu plan para sumar más.', { tope: TOPE }), true); return true; } return false; };
  const textoTel = () => (prefijoEvento() ? tr('Teléfono con código de país ({cod} es el de {pais}). Si se escribe sin código, se completa solo con el del país del evento.', { cod: prefijoEvento().cod, pais: tr(ZONA_NOMBRE()) })
    : 'Teléfono con código de país. Si se escribe sin código, se completa solo con el del país del evento.');
  const ayuda = () => abrirDialogo('Guía para cargar invitados', el('div', { class: 'inv-guia' },
    el('p', {}, 'Puedes cargarlos uno a uno, elegirlos desde la agenda de contactos (en el celular) o subir un archivo Excel, CSV o de contactos (.vcf).'),
    el('p', {}, 'Puedes descargar nuestra planilla modelo, completarla en Excel y luego subirla. Si ya tienes una lista en Excel, para que se reconozca es importante que esté armada así:'),
    el('p', {}, 'Columnas: nombre, pases extra y mesa (y, si se quiere, integrantes y teléfono). Si la planilla tiene títulos ("Nombre", "Pases", "Mesa", "Integrantes", "Teléfono"…) se reconocen solos, en cualquier orden.'),
    el('p', {}, 'Contactos del iPhone: en la app Contactos, mantener apretada una lista (o un contacto) → Exportar → guardar el archivo .vcf y subirlo aquí.'),
    hayAgenda ? el('p', {}, 'Con "Elegir de mis contactos" se suman nombre y teléfono desde la agenda del celular.') : null,
    el('p', {}, textoTel())));
  // Selectores de pases y mesa (los de cada fila y los de la ventana de carga)
  const NUEVA = '__nueva', OTRA = '__otra';
  const mesasUsadas = () => [...new Set(lista.map((i) => String(i.mesa ?? '').trim()).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
  const textoMesa = (m) => (/^\d+$/.test(m) ? tr('Mesa {n}', { n: m }) : m);
  const selPases = (valor, alCambiar) => {
    const n = parseInt(valor, 10) || 0;
    const s = el('select', { 'aria-label': 'Pases extra' }, el('option', { value: '0' }, 'Sin pases'),
      ...[1, 2, 3, 4, 5, ...(n > 5 ? [n] : [])].map((k) => el('option', { value: String(k) }, k === 1 ? tr('1 pase') : tr('{n} pases', { n: k }))),
      el('option', { value: OTRA }, 'Otra cantidad…'));
    s.value = String(n);
    s.addEventListener('change', () => {
      if (s.value !== OTRA) { alCambiar(Number(s.value)); return; }
      const x = parseInt(prompt(tr('¿Cuántos pases extra?'), String(n)) ?? '', 10);
      if (Number.isFinite(x) && x >= 0 && x <= 50) alCambiar(x); else s.value = String(n);
    });
    return s;
  };
  const selMesa = (valor, alCambiar) => {
    const m = String(valor ?? '').trim(), usadas = mesasUsadas();
    const sig = String(Math.max(0, ...usadas.filter((x) => /^\d+$/.test(x)).map(Number)) + 1);
    const s = el('select', { 'aria-label': 'Mesa' }, el('option', { value: '' }, 'Sin mesa'),
      ...usadas.map((x) => el('option', { value: x }, textoMesa(x))),
      el('option', { value: NUEVA }, tr('Mesa {n} (nueva)', { n: sig })), el('option', { value: OTRA }, 'Otra mesa…'));
    s.value = m;
    s.addEventListener('change', () => {
      if (s.value === NUEVA) { alCambiar(sig); return; }
      if (s.value !== OTRA) { alCambiar(s.value); return; }
      const x = prompt(tr('Número o nombre de la mesa'), m);
      if (x != null) alCambiar(x.trim().slice(0, 20)); else s.value = m;
    });
    return s;
  };
  const chip = (ico, sel) => el('label', { class: `inv-chip${sel.value && sel.value !== '0' ? ' con-valor' : ''}` }, el('span', { class: 'inv-chip-ico', html: icono(ico, 14) }), sel);
  // Ventana «Cargar invitado» / «Editar invitado»
  const editar = (i = null) => {
    if (!i && lleno()) return;
    const nuevo = !i, item = i ? { ...i } : { nombre: '', pases: 0, mesa: '', telefono: '', integrantes: '' };
    const nombre = el('input', { type: 'text', value: item.nombre || '', maxlength: 80, autocomplete: 'off', placeholder: 'Nombre y apellido' });
    const tel = el('input', { type: 'tel', value: item.telefono || '', inputmode: 'tel', autocomplete: 'off', placeholder: `${prefijoEvento()?.cod || '+1'} 111 111 111` });
    const fam = el('input', { type: 'text', value: item.integrantes || '', placeholder: 'Solo si es familia: Juan, Ana…' });
    const pases = selPases(item.pases, (v) => { item.pases = v; }), mesa = selMesa(item.mesa, (v) => { item.mesa = v; });
    const fila = (et, c, ayudaTxt) => el('label', { class: 'inv-campo' }, el('span', {}, et), c, ayudaTxt ? el('small', { class: 'ayuda' }, ayudaTxt) : null);
    const aplicar = () => {
      const n = nombre.value.trim();
      if (!n) { nombre.focus(); aviso('Falta el nombre', true); return false; }
      Object.assign(item, { nombre: n, telefono: telInternacional(tel.value.trim()), integrantes: verFamilias || fam.value.trim() ? fam.value.trim() : item.integrantes || '' });
      if (item.telefono) verTel = true;
      if (item.integrantes) verFamilias = true;
      if (nuevo) lista.push(item); else Object.assign(i, item);
      dibujar(); guardarLista();
      return true;
    };
    const { cerrar } = abrirDialogo(nuevo ? 'Cargar invitado' : 'Editar invitado', el('form', { class: 'inv-form', onsubmit: (e) => { e.preventDefault(); if (aplicar()) cerrar(); } },
      fila('Nombre', nombre), fila('WhatsApp', tel, 'Opcional: el envío sale directo a su número.'),
      verFamilias || item.integrantes ? fila('Integrantes (familia)', fam) : null,
      el('div', { class: 'inv-form-dos' }, fila('Pases extra', pases), fila('Mesa', mesa)),
      el('div', { class: 'ad-botones' }, el('button', { type: 'submit', class: 'btn' }, nuevo ? 'Agregar' : 'Guardar'),
        nuevo ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { if (aplicar()) { cerrar(); editar(); } } }, 'Agregar y cargar otro') : null)));
    setTimeout(() => nombre.focus(), 50);
  };
  const quitar = (i) => {
    if (!confirm(tr('¿Quitar a {nombre} de la lista?', { nombre: i.nombre || '—' }))) return;
    lista.splice(lista.indexOf(i), 1); dibujar(); guardarLista();
  };
  const cuerpo = el('div', { class: 'inv-filas' });
  const total = el('span', { class: 'inv-total' });
  const pintarFilas = () => {
    const pinVisible = datos.acceso?.modo === 'pin' && datos.acceso?.pinPorInvitado;
    const verGrupo = !datos.lugaresV2 && !!(datos.previo?.activo && datos.previo?.soloGrupo); // README (ronda 141)
    const grupos = lugaresConGrupo(); // README (ronda 186): una casilla por cada lugar «solo para un grupo», con su título
    cuerpo.replaceChildren(...(lista.length ? lista.map((i) => el('div', { class: 'inv-fila' },
      el('div', { class: 'inv-quien' }, el('strong', {}, i.nombre || '—'),
        el('small', {}, [i.telefono, i.integrantes ? tr('Familia: {x}', { x: i.integrantes }) : '', pinVisible ? `PIN ${i.pin || '…'}` : ''].filter(Boolean).join(' · '))),
      el('div', { class: 'inv-chips' },
        chip('invitados', selPases(i.pases, (v) => { i.pases = v; pintarFilas(); guardarLista(); })),
        chip('mesas', selMesa(i.mesa, (v) => { i.mesa = v; pintarFilas(); guardarLista(); })),
        verGrupo ? el('label', { class: 'inv-chip', title: tr('Ve el lugar/fecha adicional (solo para un grupo)') }, el('input', { type: 'checkbox', checked: !!i.grupo, onchange: (e) => { i.grupo = e.target.checked; guardarLista(); } }), tr('Lugar/fecha adicional')) : null,
        ...grupos.map(([k, titulo]) => el('label', { class: 'inv-chip', title: tr('Ve «{lugar}» (solo para un grupo)', { lugar: titulo }) }, el('input', { type: 'checkbox', checked: !!i.lugares?.[k],
          onchange: (e) => { i.lugares = { ...(i.lugares || {}), [k]: e.target.checked }; if (k === 'previo') i.grupo = e.target.checked; guardarLista(); } }), titulo))),
      el('div', { class: 'inv-iconos' },
        el('button', { type: 'button', class: 'btn-icono', title: 'Editar', 'aria-label': tr('Editar a {nombre}', { nombre: i.nombre }), html: icono('editar', 17), onclick: () => editar(i) }),
        el('button', { type: 'button', class: 'btn-icono', title: 'Quitar', 'aria-label': tr('Quitar a {nombre}', { nombre: i.nombre }), html: icono('quitar', 17), onclick: () => quitar(i) }))))
      : [el('p', { class: 'ayuda inv-vacia' }, 'Todavía no hay invitados. Agrégalos uno a uno o súbelos desde un archivo.')]));
    const base = lista.reduce((s, i) => s + Math.max(1, String(i.integrantes || '').split(',').filter((x) => x.trim()).length), 0);
    const personas = base + lista.reduce((s, i) => s + (parseInt(i.pases, 10) || 0), 0);
    total.textContent = `${personas === 1 ? tr('1 invitado') : tr('{n} invitados', { n: personas })}${personas !== base ? ` (${tr('{n} sin contar pases', { n: base })})` : ''}${TOPE ? ` · ${tr('{n} de {tope} del plan Gratis', { n: lista.length, tope: TOPE })}` : ''}`;
  };
  const casilla = (marcado, texto, sub, alCambiar) => el('label', { class: 'inv-casilla' }, el('input', { type: 'checkbox', checked: marcado, onchange: (e) => alCambiar(e.target.checked) }),
    el('span', {}, el('strong', {}, texto), el('small', {}, sub)));
  const dibujar = () => {
    pintarFilas();
    caja.replaceChildren(...[
      titulo ? el('h3', { class: 'inv-titulo' }, titulo) : null,
      conAviso ? el('p', { class: 'ayuda inv-aviso' }, 'Si aún no tienes la lista, la puedes cargar y editar luego con la invitación publicada.') : null,
      el('div', { class: 'inv-casillas' },
        casilla(verFamilias, 'Incluir familias', 'Un link para toda la familia; cada integrante confirma por separado', (v) => { verFamilias = v; dibujar(); }),
        casilla(verTel, 'Incluir teléfonos', 'El envío por WhatsApp sale directo a su número', (v) => { verTel = v; dibujar(); }),
        // README (ronda 179): apagado, se asignan mesas sin que los invitados las vean (con el pase de entrada activo, la ven en su pase)
        casilla(leer(datos, 'acceso.verMesa') !== false, 'Mostrar número de mesa', 'El invitado puede ver la mesa que tiene asignada', (v) => cambio('acceso.verMesa', v))),
      el('div', { class: 'inv-acciones' }, el('button', { type: 'button', class: 'btn inv-agregar', onclick: () => editar() }, el('span', { 'aria-hidden': 'true' }, '＋ '), 'Agregar invitado'), total),
      el('div', { class: 'inv-acciones inv-cargas' },
        el('label', { class: 'btn btn-sec btn-chico' }, archivo, el('span', { class: 'ad-ico', html: icono('subir', 15) }), 'Subir Excel, CSV o contactos (.vcf)'),
        el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: desdeAgenda }, el('span', { class: 'ad-ico', html: icono('invitados', 15) }), 'Elegir de mis contactos'),
        el('a', { class: 'btn-link inv-link', href: '/panel/plantilla-invitados.xlsx', download: 'invitados.xlsx' }, el('span', { class: 'ad-ico', html: icono('descargar', 15) }), 'Descargar planilla modelo'),
        el('button', { type: 'button', class: 'btn-link inv-link', onclick: ayuda }, 'Ayuda')),
      cuerpo].filter(Boolean));
  };
  dibujar();
  return caja;
}

function campoLista(c, valor, alCambiar) {
  const lista = [].concat(valor || []).map((x) => ({ ...x }));
  // README (ronda 166): con «inicial», la primera fila ya aparece para completar (no se guarda hasta escribir algo)
  // Listas con un id fijo por fila (los regalos de la lista simbólica): se crea al agregarla
  const nueva = () => (c.campos.some((sc) => sc.id === 'id') ? { id: `r${Math.random().toString(36).slice(2, 10)}` } : {});
  if (c.inicial && !lista.length && !c.bloqueado && !c.cerrado) for (let k = 0; k < c.inicial; k++) lista.push(nueva());
  const caja = el('div');
  const emitir = () => alCambiar(lista.map((x) => ({ ...x })));
  const dibujar = () => {
    caja.replaceChildren(...lista.map((item, i) => el('div', { class: `item-lista${c.unaColumna ? ' una-columna' : ''}` },
      el('div', { class: 'cabeza' }, `${i + 1}`, el('span', {},
        i > 0 ? el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Subir', onclick: () => { [lista[i - 1], lista[i]] = [lista[i], lista[i - 1]]; dibujar(); emitir(); } }, '↑') : null,
        el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Quitar', onclick: () => { lista.splice(i, 1); dibujar(); emitir(); } }, '✕'))),
      el('div', { class: 'sub' }, c.campos.map((sc) => campo(sc, item[sc.id] ?? sc.defecto, (v) => { item[sc.id] = v; emitir(); }, `${c.id}-${i}`,
        { pos: () => item[`${sc.id}Pos`], alPos: (p) => { item[`${sc.id}Pos`] = p; emitir(); }, zoom: () => item[`${sc.id}Zoom`], alZoom: (z) => { item[`${sc.id}Zoom`] = z; emitir(); } }))))));
    if (lista.length < (c.max || 10) && !c.bloqueado && !c.cerrado && !c.sinExtra) caja.append(el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => { lista.push(nueva()); dibujar(); emitir(); } }, `＋ ${(!lista.length && c.agregarPrimero) || c.agregar || 'Agregar'}`));
  };
  dibujar();
  return caja;
}

// Texto en un idioma adicional: vacío usa el texto sugerido de ese idioma; si en el idioma
// principal el cliente escribió algo propio, se avisa que falta traducirlo
function campoTraduccion(c, valor, alCambiar, idHtml, dis) {
  const { idioma, de, base } = c.traduccion;
  const propio = String(leer(datos, de) || '').trim();
  const sugerido = base ? String(S.textosIdiomas?.[idioma]?.[base] || '').replace(/<br\s*\/?>/gi, '\n') : '';
  const area = c.tipo === 'area';
  const i = el(area ? 'textarea' : 'input', { id: idHtml, type: area ? null : 'text', maxlength: c.max, disabled: dis, rows: area ? 3 : null,
    placeholder: propio ? `Traducir: ${propio.replace(/\n/g, ' ')}` : sugerido.replace(/\n/g, ' ') });
  i.value = valor ?? '';
  const falta = el('small', { class: 'falta-traducir' }, 'Falta traducir: hasta entonces se ve el texto del idioma principal.');
  const pintar = () => { falta.hidden = !propio || !!i.value.trim(); };
  i.addEventListener('input', () => { alCambiar(i.value); pintar(); });
  pintar();
  return [conContador(i, c.max > 20 ? c.max : 0), falta];
}

// Texto sugerido (el del diseño) ya escrito en el campo, para que se entienda de qué se trata
const textoBase = (c) => (c.base ? String(S.textos?.[c.base] || '').replace(/<br\s*\/?>/gi, '\n') : '');
function conBase(c, i, valor, alCambiar) {
  if (!c.base) return null;
  const base = textoBase(c);
  if (valor == null || valor === '') i.value = base;
  const volver = el('button', { type: 'button', class: 'btn-link', hidden: (i.value === base), onclick: () => { i.value = base; volver.hidden = true; alCambiar(''); } }, '↺ Volver al texto sugerido');
  i.addEventListener('input', () => { volver.hidden = i.value === base; });
  return volver;
}

function control(c, valor, alCambiar, idHtml, extra = {}) {
  const dis = !!(c.cerrado || extra.desactivado);
  switch (c.tipo) {
    case 'texto': case 'url': {
      if (c.traduccion) return campoTraduccion(c, valor, alCambiar, idHtml, dis);
      // Títulos de sección: el campo vacío muestra "Cambiar título" con el título que va por defecto
      const phTitulo = c.titulo ? `Cambiar título${textoBase(c) ? ` · ${textoBase(c).replace(/\n/g, ' ')}` : ''}` : '';
      const i = el('input', { id: idHtml, type: c.tipo === 'url' ? 'url' : 'text', value: valor ?? '', maxlength: c.max, placeholder: phTitulo || placeholder(c) || (c.tipo === 'url' ? 'https://' : ''), disabled: dis, inputmode: c.patron ? 'numeric' : null,
        'aria-label': c.titulo ? 'Título de la sección' : null });
      // README (ronda 92): título que se puede dejar vacío (no se muestra): el texto sugerido ya escrito; vacío = sin título
      if (c.vacioOculta) {
        i.placeholder = 'Vacío: sin título';
        if (!valor) i.value = leer(datos, c.vacioOculta) ? '' : textoBase(c);
        i.addEventListener('input', () => { alCambiar(i.value.trim() === textoBase(c).trim() ? '' : i.value); cambio(c.vacioOculta, !i.value.trim()); });
        return [conContador(i, c.max > 20 ? c.max : 0)];
      }
      if (c.titulo) {
        i.addEventListener('input', () => alCambiar(i.value.trim() === textoBase(c).trim() ? '' : i.value));
        return [conContador(i, c.max > 20 ? c.max : 0)];
      }
      // README (ronda 150): los nombres de la miniatura: escritos con los de la invitación; si no se cambian, quedan vacíos
      // (siguen a los de la invitación)
      if (c.nombresInvitacion) {
        if (!i.value) i.value = nombresMiniDefecto();
        i.addEventListener('input', () => alCambiar(i.value.trim() === nombresMiniDefecto() ? '' : i.value));
        return [conContador(i, 0)];
      }
      if (c.fechaMiniatura) {
        const guardada = String(datos.miniatura?.fecha || '').trim();
        i.value = guardada === '-' ? '' : guardada || fechaMiniDefecto();
        i.addEventListener('input', () => { const v = i.value.trim(); alCambiar(v === '' ? '-' : v === fechaMiniDefecto() ? '' : i.value); });
        return [conContador(i, 0)];
      }
      const volver = conBase(c, i, valor, alCambiar);
      i.addEventListener('input', () => alCambiar(c.base && i.value === textoBase(c) ? '' : i.value));
      if (c.espejo) {
        espejos.push({ id: c.id, de: c.espejo, input: i });
        if (!i.value) i.value = leer(datos, c.espejo) || '';
      }
      return [conContador(i, c.tipo === 'texto' && c.max > 20 ? c.max : 0), volver];
    }
    case 'area': {
      if (c.traduccion) return campoTraduccion(c, valor, alCambiar, idHtml, dis);
      const i = el('textarea', { id: idHtml, maxlength: c.max, placeholder: placeholder(c), disabled: dis, rows: 3 });
      i.value = valor ?? '';
      const volver = conBase(c, i, valor, alCambiar);
      i.addEventListener('input', () => alCambiar(c.base && i.value === textoBase(c) ? '' : i.value));
      return [conContador(i, c.max), volver];
    }
    case 'numero': {
      const i = el('input', { id: idHtml, type: 'number', value: valor ?? '', min: c.min, max: c.max, disabled: dis });
      i.addEventListener('input', () => alCambiar(i.value === '' ? '' : Number(i.value)));
      return i;
    }
    case 'fecha': case 'fechaHora': case 'hora': {
      const i = el('input', { id: idHtml, type: { fecha: 'date', fechaHora: 'datetime-local', hora: 'time' }[c.tipo], value: valor ?? '', disabled: dis });
      i.addEventListener('change', () => alCambiar(i.value));
      return i;
    }
    case 'color': {
      const i = el('input', { id: idHtml, type: 'color', value: valor || '#a78977', disabled: dis });
      i.addEventListener('input', () => alCambiar(i.value));
      return i;
    }
    case 'contador': return campoContador({ ...c, bloqueado: dis }, valor, alCambiar, idHtml);
    case 'switch': {
      if (c.estilo === 'check') {
        const i = el('input', { id: idHtml, type: 'checkbox', disabled: dis });
        i.checked = !!(valor ?? c.defecto);
        i.addEventListener('change', () => alCambiar(i.checked, c.rearmar ? { rearmar: true } : undefined));
        // README (ronda 186): «(i)» en la misma línea: al tocarlo se ve la explicación en un cuadro
        const info = c.info ? el('button', { type: 'button', class: 'info-btn', 'aria-label': tr('Más información'), title: tr('Más información'),
          onclick: (e) => { e.preventDefault(); e.stopPropagation(); abrirModal(tr(c.etiqueta), el('p', {}, tr(c.info)), el('div', { class: 'acciones-modal' }, el('button', { type: 'button', class: 'btn', onclick: () => document.querySelector('#modal')?.close?.() }, tr('Entendido')))); } }, 'i') : null;
        return el('label', { class: `casilla${c.linea || c.info ? ' casilla-linea' : ''}` }, i, el('span', {}, c.etiqueta, c.detalle ? el('small', {}, ` · ${c.detalle}`) : null, info));
      }
      const i = el('input', { id: idHtml, type: 'checkbox', role: 'switch', disabled: dis || extra.fijo });
      i.checked = extra.fijo ? true : !!(valor ?? c.defecto);
      const [a, b] = c.opciones || [];
      const ladoA = a ? el('span', { class: 'lado' }, a) : null, ladoB = b ? el('span', { class: 'lado' }, b) : null;
      const marcar = () => { ladoA?.classList.toggle('activo', !i.checked); ladoB?.classList.toggle('activo', i.checked); };
      i.addEventListener('change', () => { marcar(); alCambiar(i.checked, c.rearmar ? { rearmar: true } : undefined); });
      marcar();
      // README (ronda 166): la insignia del plan va al lado del nombre, no debajo
      return el('label', { class: 'interruptor' }, ladoA, i, ladoB || (a ? null : el('span', {}, c.etiqueta, extra.insignia || null)));
    }
    // README (ronda 175): «oblea» de cada opción de la Save The Date: nombre, precio, para qué es y su interruptor. Activada, su
    // contenido se despliega debajo (dentro de la oblea); desactivada, se cierra. Se pueden tener varias activas a la vez
    case 'stdOpcion': {
      // Con «fijo» (la tarjeta incluida en Premium y Deluxe) queda siempre activa: no se apaga
      const i = el('input', { id: idHtml, type: 'checkbox', role: 'switch', disabled: dis || !!c.fijo, 'aria-label': c.etiqueta, title: c.fijo ? tr('Incluida en tu plan') : null });
      i.checked = !!valor || !!c.fijo;
      i.addEventListener('change', () => {
        alCambiar(i.checked, { rearmar: true });
        if (i.checked && c.grupo === 'medida') aviso('Cuéntanos tu idea y envíala al equipo de diseño');
      });
      const precio = c.extra && S.plan?.preciosExtras?.[c.extra];
      return el('label', { class: 'oblea-cabeza', for: idHtml },
        el('span', { class: 'oblea-texto' }, el('strong', {}, c.etiqueta, precio ? el('b', { class: 'precio-opcion' }, ` ${precio}`) : null), c.ayuda ? el('small', {}, c.ayuda) : null),
        el('span', { class: `interruptor${c.fijo ? ' fijo' : ''}` }, i));
    }
    case 'opciones': {
      const actual = valor ?? c.defecto;
      if (c.multiple) {
        const marcados = new Set([].concat(actual || []));
        return el('div', { class: 'opciones' }, c.valores.map((o) => {
          const i = el('input', { type: 'checkbox', checked: marcados.has(o.v), disabled: dis });
          i.addEventListener('change', () => { i.checked ? marcados.add(o.v) : marcados.delete(o.v); alCambiar([...marcados]); });
          return el('label', { class: 'opcion' }, i, el('span', {}, o.etiqueta));
        }));
      }
      if (c.iconos) return selectorIconos(c, actual, alCambiar, idHtml);
      // README (ronda 166): casillas que se excluyen (una u otra, o ninguna), con su explicación debajo
      if (c.casillas) return el('div', { class: 'casillas' }, c.valores.map((o) => {
        const i = el('input', { type: 'checkbox', checked: o.v === actual, disabled: dis });
        i.addEventListener('change', () => alCambiar(i.checked ? o.v : '', { rearmar: true }));
        return el('label', { class: `casilla${o.v === actual ? ' elegida' : ''}` }, i, el('span', {}, el('strong', {}, o.etiqueta), o.ayuda ? el('small', {}, o.ayuda) : null));
      }));
      if (c.tarjetas) return tarjetas(c, actual, alCambiar, dis);
      if (c.distintoDe) {
        // Idiomas adicionales: sin repetir el principal
        const principal = String(leer(datos, c.distintoDe) || 'es').slice(0, 2);
        c = { ...c, valores: c.valores.filter((o) => o.v.slice(0, 2) !== principal) }; // README (ronda 180): ni el otro portugués
      }
      if (c.tarjetasAcceso) {
        // ¿Quién puede entrar? Cuatro tarjetas con ícono, plan y lo que vive el invitado
        const nombre = `r-${idHtml}`;
        // README (ronda 142): con el lugar libre solo para un grupo hace falta la lista de invitados (sin lista, no se elige)
        const conGrupo = c.id === 'acceso.tipo' && algunGrupo();
        return el('div', { class: 'opciones-acceso', role: 'radiogroup' }, ...(conGrupo ? [el('p', { class: 'ayuda' }, datos.lugaresV2 ? 'Hay lugares solo para un grupo: la invitación usa la lista de invitados.' : 'El lugar/fecha adicional es solo para un grupo: la invitación usa la lista de invitados.')] : []), c.valores.map((o) => {
          const sinLista = conGrupo && !['lista', 'listaPin'].includes(o.v);
          const i = el('input', { type: 'radio', name: nombre, value: o.v, checked: o.v === actual, disabled: dis || sinLista });
          i.addEventListener('change', () => {
            // README (ronda 108): la ficha «A medida» de la Save The Date: se recuerda lo que estaba elegido (para «Volver a los diseños»)
            if (o.medida && actual && !/-medida$/.test(actual)) cambio('std.tipoAntes', actual);
            alCambiar(o.v, { rearmar: true });
            if (o.medida) aviso('Cuéntanos tu idea y envíala al equipo de diseño');
          });
          return el('label', { class: `opcion-acceso${o.v === actual ? ' elegida' : ''}${sinLista ? ' apagada' : ''}` }, i,
            el('span', { class: 'oa-icono', 'aria-hidden': 'true' }, o.icono),
            el('span', { class: 'oa-texto' }, el('strong', {}, o.etiqueta, ' ', insigniaSiSube(o.nivel)), el('small', {}, o.ayuda)));
        }));
      }
      c = { ...c, valores: c.valores.filter((o) => !o.oculta) };
      if (c.valores.length <= 4 && !c.desplegable) { // README (ronda 169): desplegable: true = siempre un selector
        const nombre = `r-${idHtml}`;
        return el('div', { class: 'opciones', role: 'radiogroup' }, c.valores.map((o) => {
          // Opción que necesita otra cosa activada antes (p. ej. link personal → lista de invitados)
          const falta = o.requiere && !cumple(o.requiere) && o.v !== actual;
          const i = el('input', { type: 'radio', name: nombre, value: o.v, checked: o.v === actual, disabled: dis || falta });
          i.addEventListener('change', () => {
            // README (ronda 108): la ficha «A medida» de la Save The Date: se recuerda lo que estaba elegido (para «Volver a los diseños»)
            if (o.medida && actual && !/-medida$/.test(actual)) cambio('std.tipoAntes', actual);
            alCambiar(o.v, { rearmar: true });
            if (o.medida) aviso('Cuéntanos tu idea y envíala al equipo de diseño');
          });
          // Opciones con precio (tarjetas): lo que cuesta con el plan actual
          const precio = o.extra && S.plan?.preciosExtras?.[o.extra];
          return el('label', { class: `opcion${falta ? ' apagada' : ''}` }, i, el('span', {}, o.etiqueta, precio ? el('b', { class: 'precio-opcion' }, ` ${precio}`) : null, o.ayuda ? el('small', {}, o.ayuda) : null,
            falta ? el('small', { class: 'motivo' }, o.motivo, ' ', o.irA ? el('button', { type: 'button', class: 'btn-link', onclick: (e) => { e.preventDefault(); irA(o.irA); } }, 'Ir a la sección →') : null) : null));
        }));
      }
      const s = el('select', { id: idHtml, disabled: dis }, el('option', { value: '' }, 'Elegir…'), c.valores.map((o) => el('option', { value: o.v, selected: o.v === actual }, o.etiqueta)));
      s.addEventListener('change', () => alCambiar(s.value, c.rearmar ? { rearmar: true } : undefined));
      return s;
    }
    case 'zona': return campoZona(c, valor, alCambiar, idHtml, dis);
    case 'bandera': return campoBandera(c, valor, alCambiar);
    case 'tarjeta': return campoTarjeta(c, valor, alCambiar);
    case 'disenoFoto': {
      const plural = !!datos.nombres?.b;
      const actual = valor || c.defecto;
      const muestra = (v) => `/comun/tarjetas/${c.carpeta || 'foto'}/${v}/muestra-${plural ? 'boda' : '15'}.jpg`;
      // README (ronda 30): elegido un diseño, la grilla se colapsa en "Cambiar de diseño"
      if (c.colapsar && leer(datos, c.colapsar) && !uiDisenos.has(c.id)) {
        const o = c.valores.find((x) => x.v === actual);
        return disenoElegido(c, muestra(actual), o?.etiqueta || '');
      }
      return el('div', { class: 'disenos-foto', role: 'radiogroup' }, c.valores.map((o) => {
        const i = el('input', { type: 'radio', name: `d-${idHtml}`, value: o.v, checked: o.v === actual && (!c.colapsar || !!leer(datos, c.colapsar)), disabled: dis });
        i.addEventListener('change', () => { uiDisenos.delete(c.id); if (c.colapsar) cambio(c.colapsar, true); alCambiar(o.v, { rearmar: true }); });
        return el('label', { class: 'diseno-foto' }, i, el('img', { src: `/comun/tarjetas/${c.carpeta || 'foto'}/${o.v}/muestra-${plural ? 'boda' : '15'}.jpg`, alt: '', loading: 'lazy' }), el('span', {}, o.etiqueta));
      }), opcionMedida(c, idHtml, dis));
    }
    // README (ronda 30): Save The Date tarjeta suelta: los modelos del evento en una grilla (como la foto)
    case 'disenoModelo': {
      const tipo = S.evento.tipo;
      const lista = (S.modelos || []).filter((m) => m.id !== 'a-medida');
      const img = (m) => `/modelos/${m.id}/std-muestra-${m.tipo || tipo}.jpg`;
      const actual = lista.find((m) => m.id === S.evento.modelo);
      if (leer(datos, 'std.modeloElegido') && actual && !uiDisenos.has(c.id)) return disenoElegido(c, img(actual), actual.nombre);
      return el('div', { class: 'disenos-foto', role: 'radiogroup' }, lista.map((m) => {
        const i = el('input', { type: 'radio', name: `d-${idHtml}`, value: m.id, checked: m.id === S.evento.modelo && !!leer(datos, 'std.modeloElegido'), disabled: dis });
        i.addEventListener('change', async () => {
          uiDisenos.delete(c.id); cambio('std.modeloElegido', true);
          try { clearTimeout(guardarTimer); await guardar(); if (m.id !== S.evento.modelo) await api('/modelo', { method: 'POST', body: JSON.stringify({ modelo: m.id }) }); await recargar(); }
          catch (e) { aviso(e.message, true); }
        });
        return el('label', { class: 'diseno-foto' }, i, el('img', { src: img(m), alt: '', loading: 'lazy', onerror: (e) => { if (e.target.dataset.f) return; e.target.dataset.f = 1; e.target.src = `/modelos/${m.id}/tienda-${tipo}.jpg`; } }), el('span', {}, m.nombre));
      }), opcionMedida(c, idHtml, dis));
    }
    // Diseño de la Save The Date web (Classic o Soft)
    case 'disenoStd': {
      const actual = valor || c.defecto;
      return el('div', { class: 'disenos-foto', role: 'radiogroup' }, c.valores.map((o) => {
        const i = el('input', { type: 'radio', name: `d-${idHtml}`, value: o.v, checked: o.v === actual, disabled: dis });
        i.addEventListener('change', () => alCambiar(o.v, { rearmar: true }));
        // README (ronda 29): las dos en versión celular, como la opción a medida
        const img = o.v === 'std-soft' ? 'std-web-soft.jpg' : S.evento.tipo === '15' ? 'std-web15.jpg' : 'std-web-classic.jpg';
        return el('label', { class: 'diseno-foto celular' }, i, el('img', { src: `/comun/img/${img}`, alt: '', loading: 'lazy' }), el('span', {}, o.etiqueta));
      }), opcionMedida(c, idHtml, dis, true));
    }
    // README (ronda 29): debajo de la tarjeta, "¿Quieres un diseño a medida?" con su precio
    case 'activarMedida': {
      const precio = c.convertir ? S.aMedida?.precio : S.plan?.preciosExtras?.[c.extra];
      return el('div', { class: 'activar-medida' }, el('p', {}, c.texto), el('div', { class: 'activar-medida-fila' },
        el('button', { type: 'button', class: 'btn', disabled: dis, onclick: () => pasarAMedida(c) }, tr(c.boton).toUpperCase() /* README (ronda 98): traducido antes de pasarlo a mayúsculas */),
        precio ? el('span', { class: 'precio-opcion' }, precio) : null));
    }
    case 'medidaStd': return avisoMedidaStd();
    case 'crearStd': return crearStdCaja(c); // README (ronda 144)
    case 'stdVinculado': return stdVinculadoCaja(c);
    case 'avisoDiseno': return avisoDisenoEnviado();
    case 'avisoPersonalizacion': return el('div', { class: 'aviso-medida en-paso' }, // README (ronda 96)
      el('p', {}, el('strong', {}, 'Tu diseño se hizo con estas ideas.'), ' Para cambiar algo del diseño (colores, estilo, imágenes…), contáctanos y lo habilitamos.'),
      el('p', {}, contactoCambios(tr('el diseño de mi invitación'))));
    // El link de la Save The Date web: copiar, mandar por WhatsApp y verla
    case 'linkStd': {
      // README (ronda 144): el link se ve (y se manda) recién pagada la Save The Date web
      const pagadaWeb = S.usuario?.admin || (['std-web', 'std-web-medida'].includes(S.evento.producto) || S.esquema?.std ? S.evento.paquete !== 'borrador' && !!S.plan?.pagado : (datos.extras || []).some((x) => ['std-web', 'std-web-medida'].includes(x)));
      if (!pagadaWeb) return avisoPagarTarjeta('El link de tu Save The Date aparece aquí una vez pagada.');
      const link = `${location.origin}/std/${S.evento.id}`;
      const ver = `${link}?k=${encodeURIComponent(clave || '')}`;
      const caja = el('div', { class: 'link-std' },
        el('input', { type: 'text', readonly: true, value: link, onclick: (e) => e.target.select(), 'aria-label': c.etiqueta }),
        el('div', { class: 'link-std-botones' },
          el('button', { type: 'button', class: 'btn btn-chico', onclick: async () => { try { await navigator.clipboard.writeText(link); aviso('Link copiado'); } catch { aviso('No se pudo copiar: seleccionarlo y copiarlo a mano', true); } } }, 'Copiar link'),
          el('a', { class: 'btn btn-sec btn-chico', target: '_blank', rel: 'noopener', href: `https://wa.me/?text=${encodeURIComponent(`${tr('¡Reserva la fecha!')} ${link}`)}` }, 'Mandar por WhatsApp'),
          el('a', { class: 'btn btn-sec btn-chico', target: '_blank', rel: 'noopener', href: ver }, 'Ver')));
      return caja;
    }
    // README (ronda 141): link del grupo que ve el lugar extra (la invitación con ?g=)
    case 'linkGrupo': {
      const clave = datos.previo?.clave;
      if (!clave) return el('p', { class: 'ayuda' }, 'El link del grupo aparece en unos segundos (al guardar).');
      const link = `${dominioInv()}/${rutaTipo()}${datos.slug || S.evento.slug || 'tu-link'}?g=${clave}`;
      return el('div', { class: 'link-std' },
        el('input', { type: 'text', readonly: true, value: link, onclick: (e) => e.target.select(), 'aria-label': tr(c.etiqueta) }),
        el('div', { class: 'link-std-botones' },
          el('button', { type: 'button', class: 'btn btn-chico', onclick: async () => { try { await navigator.clipboard.writeText(link); aviso('Link copiado'); } catch { aviso('No se pudo copiar: seleccionarlo y copiarlo a mano', true); } } }, 'Copiar link'),
          el('a', { class: 'btn btn-sec btn-chico', target: '_blank', rel: 'noopener', href: `https://wa.me/?text=${encodeURIComponent(link)}` }, 'Mandar por WhatsApp')),
        el('p', { class: 'ayuda' }, 'Con la lista de invitados, marca a los del grupo en la columna «Lugar/fecha adicional»: su link personal ya lo muestra.'));
    }
    case 'botonTextos': {
      const abierto = uiIdiomas.abiertos.has(c.idioma);
      return el('button', { type: 'button', class: 'btn btn-textos', 'aria-expanded': abierto ? 'true' : 'false',
        onclick: () => { abierto ? uiIdiomas.abiertos.delete(c.idioma) : uiIdiomas.abiertos.add(c.idioma); dibujarPaso(); } },
      `${abierto ? '▾' : '▸'} ${c.etiqueta}`);
    }
    case 'revelar': {
      // Botón "＋ Agregar …" que muestra un campo (c.texto); con el campo a la vista, "Quitar"
      const abierto = !!valor || !!String(leer(datos, c.texto) || '').trim();
      if (dis) return el('span', {});
      return abierto
        ? el('button', { type: 'button', class: 'btn-link', onclick: () => { cambio(c.texto, ''); alCambiar(false, { rearmar: true }); } }, `✕ Quitar ${c.etiqueta.replace(/^Agregar\s+/i, '')}`)
        : el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => alCambiar(true, { rearmar: true }) }, `＋ ${c.etiqueta}`);
    }
    case 'agregarIdioma':
      return el('button', { type: 'button', class: 'btn btn-borde', onclick: () => { uiIdiomas.extra = proximoIdioma(); dibujarPaso(); } }, `+ ${c.etiqueta}`);
    case 'idioma': return campoIdioma(c, valor, alCambiar, idHtml, dis);
    case 'paleta': return campoPaleta(c, valor, alCambiar, dis);
    case 'colores': return campoColores(c, valor, alCambiar, dis);
    case 'fuente': return campoFuente(c, valor, alCambiar, dis);
    case 'video': return campoVideo({ ...c, bloqueado: dis }, valor, alCambiar);
    case 'vistaCompartir': return vistaCompartir();
    case 'fotoCompartir': return campoFotoCompartir(c, valor, alCambiar);
    case 'foto': return campoFoto({ ...c, bloqueado: dis }, valor, alCambiar, extra);
    case 'fotos': return campoFotos(c, valor, alCambiar);
    case 'mp3': return campoMp3({ ...c, bloqueado: dis }, valor, alCambiar);
    case 'lista': return campoLista(c, valor, alCambiar);
    case 'slug': return campoSlug(c, valor, alCambiar);
    case 'invitados': return campoInvitados({ aviso: true }); // README (ronda 174): en edición, con el aviso
    case 'ejemploAcceso': return ejemploAcceso();
    case 'nota': {
      // {precio:idioma}, {precio:diseno}: el precio en la moneda del cliente (S.plan.preciosExtras)
      // README (ronda 85): el precio va en su propio trozo, así el resto del texto se traduce por texto exacto
      if (c.texto && c.texto.includes('{precio:') && (!c.estilo || c.estilo === 'ayuda')) {
        const trozos = c.texto.split(/(\{precio:[\w-]+\})/).flatMap((x) => {
          const k = /^\{precio:([\w-]+)\}$/.exec(x);
          if (k) return [el('strong', {}, String(S.plan?.preciosExtras?.[k[1]] || '').replace(/^\+/, ''))];
          const m = /^([.,;:]\s*)([\s\S]*)$/.exec(x);
          return m ? [m[1], el('span', {}, m[2])] : [el('span', {}, x)];
        });
        return el('p', { class: c.estilo === 'ayuda' ? 'ayuda' : 'nota' }, ...trozos);
      }
      if (c.estilo === 'linea') return el('hr', { class: 'separador' });
      if (c.estilo === 'etiqueta') return el('div', { class: 'etiqueta' }, c.texto);
      if (c.estilo === 'subtitulo') return el('h3', { class: 'subtitulo-bloque' }, c.texto); // README (ronda 169)
      if (c.estilo === 'ayuda') return el('p', { class: 'ayuda' }, c.texto);
      // README (ronda 78): «Activar álbum QR gratis» (Deluxe ya pagada, álbum de Albunear todavía sin crear) → Administración → Álbum
      if (c.estilo === 'albunear') {
        const pagada = S.evento.paquete === 'deluxe' && S.evento.estado === 'publicado';
        if (!pagada || datos.album?.albunear || datos.secciones?.album === false) return el('span', {}, '');
        return el('button', { type: 'button', class: 'btn btn-albunear btn-alb-activar', onclick: () => { window.__seccionAdmin = 'album'; ponerModo('admin'); } }, c.texto);
      }
      if (c.estilo === 'boton') return el('div', { class: 'nota nota-boton' }, el('p', {}, c.texto), el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => irA(c.irA) }, c.boton));
      return el('p', { class: c.estilo === 'subtitulo' ? 'subtitulo-nota' : 'nota' }, c.texto);
    }
    default: return el('span', {}, '');
  }
}

// ── Idioma adicional: lo que se ve en el paso (solo en el panel, no se guarda) ──
// Primero el selector; con un idioma elegido, "Editar textos en …" despliega sus campos
// y "Agregar otro idioma" suma el siguiente selector (hasta 3 idiomas adicionales).
const uiIdiomas = { abiertos: new Set(), extra: 2 };
const idiomaElegido = (n) => { const l = leer(datos, `idiomas.l${n}`); return l && l.slice(0, 2) !== String(datos.variante || 'es').slice(0, 2) ? l : null; };
const slotsVisibles = () => Math.max(2, uiIdiomas.extra, ...[2, 3, 4].filter(idiomaElegido));
function proximoIdioma() { return Math.min(4, slotsVisibles() + 1); }
function visibleUi(c) {
  if (c.uiIdioma) return c.uiIdioma <= slotsVisibles();
  if (c.uiTextos) return uiIdiomas.abiertos.has(c.uiTextos);
  if (c.tipo === 'agregarIdioma') { const n = slotsVisibles(); return n < 4 && !!idiomaElegido(n); }
  return true;
}

// Bandera de cada idioma en la invitación: el país que elige el cliente
function campoBandera(c, valor, alCambiar) {
  const actual = valor || c.defecto;
  // Muchos países (español): un desplegable con la bandera al lado
  if (c.valores.length > 6) {
    const img = el('img', { class: 'bandera-actual', src: `/comun/banderas/${actual}.svg`, alt: '', width: 32, height: 32 });
    const s = el('select', {}, c.valores.map((o) => el('option', { value: o.v, selected: o.v === actual }, o.etiqueta)));
    s.addEventListener('change', () => { img.src = `/comun/banderas/${s.value}.svg`; alCambiar(s.value); });
    return el('div', { class: 'bandera-select' }, img, s);
  }
  return el('div', { class: 'banderas', role: 'radiogroup' }, c.valores.map((o) => {
    const i = el('input', { type: 'radio', name: `b-${c.id}`, value: o.v, checked: o.v === actual });
    i.addEventListener('change', () => alCambiar(o.v));
    return el('label', { class: 'bandera', title: o.etiqueta }, i, el('img', { src: `/comun/banderas/${o.v}.svg`, alt: '', width: 26, height: 26, loading: 'lazy' }), el('span', {}, o.etiqueta));
  }));
}

// ── Tarjetas (Save The Date y agradecimiento) ─────────────────────────
// Se editan sobre la tarjeta (ver tarjeta.js). "Generar" arma el JPG, lo sube y queda fijo:
// desde ahí se descarga o se comparte, pero ya no se modifica.
const MENSAJE_GRACIAS = 'Gracias por acompañarnos en un día tan especial. Fue un placer compartirlo con ustedes.';
const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
const DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
const may = (x) => x.charAt(0).toUpperCase() + x.slice(1);
// Frases según el evento (dos nombres: boda; uno: 15, bautismo, comunión, cumple…)
const FRASES = {
  boda: { evento: 'Nuestra boda', exclama: '¡Nos casamos!', invitamos: 'Te invitamos a celebrar\nnuestra boda' },
  15: { evento: 'Mis 15 años', exclama: '¡Mis quince años!', invitamos: 'Te invito a celebrar mis 15 años' },
  bautismo: { evento: 'Mi bautismo', exclama: '¡Mi bautismo!', invitamos: 'Te invito a celebrar mi bautismo' },
  comunion: { evento: 'Mi primera comunión', exclama: '¡Mi primera comunión!', invitamos: 'Te invito a celebrar mi primera comunión' },
  cumple: { evento: 'Mi cumpleaños', exclama: '¡Mi cumpleaños!', invitamos: 'Te invito a celebrar mi cumpleaños' },
  infantil: { evento: 'Mi cumpleaños', exclama: '¡Mi cumple!', invitamos: 'Te invito a celebrar mi cumpleaños' },
  graduacion: { evento: 'Mi graduación', exclama: '¡Me gradúo!', invitamos: 'Te invito a celebrar mi graduación' },
  babyshower: { evento: 'Baby shower', exclama: '¡Baby shower!', invitamos: 'Te invitamos a celebrar\nla llegada del bebé' },
  revelacion: { evento: 'Revelación', exclama: '¿Niño o niña?', invitamos: 'Te invitamos a descubrir\nsi es niño o niña' },
};
// README (ronda 40): la hora y la fecha como se usan en el país del evento (viene del servidor en S.formato)
function horaPais(hora, corta = false) {
  const m = /^(\d{1,2}):(\d{2})/.exec(hora || '');
  if (!m) return '';
  const f = S.formato || { h: 24, suf: 'hs' }, h = Number(m[1]);
  if (f.h === 12) return `${h % 12 || 12}${corta && m[2] === '00' ? '' : ':' + m[2]} ${h < 12 ? 'am' : 'pm'}`;
  return `${corta ? m[1] + (m[2] === '00' ? '' : ':' + m[2]) : m[1].padStart(2, '0') + ':' + m[2]}${f.suf}`;
}
// README (ronda 177): igual que nombrePropio en src/lib/estilo-nombres.js
const PARTICULAS_NOMBRE = new Set(['de', 'del', 'la', 'las', 'los', 'el', 'y', 'e', 'da', 'do', 'dos', 'das', 'di', 'van', 'von', 'der', 'den', 'du', 'le']);
function nombrePropio(s) {
  const t = String(s ?? '');
  if (!/\p{L}/u.test(t) || t === t.toLocaleUpperCase()) return t;
  let i = 0;
  return t.replace(/[\p{L}\p{M}]+/gu, (p) => (i++ && PARTICULAS_NOMBRE.has(p) ? p : p.charAt(0).toLocaleUpperCase() + p.slice(1)));
}
function varsTarjetaEs(o = {}) {
  // o: lo que el cliente cambió en los campos de la tarjeta (nombres, fecha, hora); si no, lo de la invitación
  // README (ronda 177): con la primera letra de cada nombre en mayúscula, como en la invitación (salvo todo en mayúsculas)
  const np = (x) => (S.evento.tipo === 'empresarial' ? x : nombrePropio(x));
  const nA = np(o.a ?? datos.nombres?.a ?? ''), nB = np(o.b ?? datos.nombres?.b ?? '');
  const lugar = datos.celebracion?.nombre || datos.ceremonia?.nombre || '';
  const iso = o.fecha || datos.celebracion?.fecha || (datos.celebracion?.inicio || '').slice(0, 10) || datos.ceremonia?.fecha || datos.std?.fecha || '';
  const hora = o.hora ?? datos.celebracion?.hora ?? '';
  const [a, m, d] = iso ? iso.split('-') : [];
  const fecha = iso ? new Date(`${iso}T12:00:00`) : null;
  const mes = fecha ? MESES[Number(m) - 1] : '';
  const MDY = S.formato?.fecha === 'MDY';
  const plural = !!nB;
  let f = FRASES[S.evento.tipo] || FRASES[plural ? 'boda' : 'cumple'];
  // README (ronda 42): «bautizo» si la invitación se creó en un país donde se dice así (o si la frase de la portada lo dice)
  const sub = datos.textos?.portada?.subtitulo || '';
  if (S.evento.tipo === 'bautismo' && (/bautiz/i.test(sub) || (datos.bautizo && !/bautism/i.test(sub)))) f = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, x.replace(/bautismo/g, 'bautizo')]));
  // README (ronda 44): en Estados Unidos, mes/día/año
  const cierre = datos.rsvp?.cierre ? (([ca, cm, cd]) => (MDY ? `${cm}/${cd}/${ca}` : `${cd}/${cm}/${ca}`))(datos.rsvp.cierre.split('-')) : '';
  return {
    iso, horaIso: hora, nombres: [nA, nB].filter(Boolean).join(' & '), a: nA || '', b: nB || '',
    fecha: iso ? (MDY ? `${m} · ${d} · ${a}` : `${d} · ${m} · ${a}`) : '', fechaCorta: iso ? `${d} ${mes.slice(0, 3).toUpperCase()} ${a}` : '',
    fechaLarga: iso ? `${Number(d)} ${may(mes)} ${a}` : '', fechaPuntos: iso ? `${Number(d)}·${may(mes)}·${a}` : '',
    dia: iso ? String(Number(d)) : '', mes: may(mes), mesCorto: may(mes.slice(0, 3)), mesNum: m || '', anio: a || '', anioCorto: a ? a.slice(2) : '',
    diaSemana: fecha ? may(DIAS[fecha.getDay()]) : '', hora: horaPais(hora),
    // Día con dos cifras ("05"), día de la semana corto ("Sáb") y la hora sin los minutos en punto ("21hs", "21:30hs")
    dd: d || '', diaSemanaCorto: fecha ? may(DIAS[fecha.getDay()]).slice(0, 3) : '', horaCorta: horaPais(hora, true),
    lugar, horaLugar: [horaPais(hora), lugar.toUpperCase()].filter(Boolean).join(' - '),
    rsvpAntes: cierre ? `Responder RSVP antes del ${cierre}` : '',
    evento: f.evento, eventoExclama: f.exclama, invitamos: plural ? f.invitamos.replace('Te invito', 'Te invitamos') : f.invitamos,
    teEsperamos: plural ? 'Te esperamos' : 'Te espero', mensaje: MENSAJE_GRACIAS.replace(/\s*\n+\s*/g, ' '),
    // Iniciales (monograma), fechas en otros formatos y frases cortas de los diseños con foto
    ia: (nA || '').trim().charAt(0).toUpperCase(), ib: (nB || '').trim().charAt(0).toUpperCase(),
    fechaGuion: iso ? `${Number(d)} de ${mes} - ${a}` : '', fechaBullets: iso ? `${Number(d)} • ${may(mes)} • ${a}` : '',
    invitamosLinea: (plural ? f.invitamos.replace('Te invito', 'Te invitamos') : f.invitamos).replace(/\s*\n\s*/g, ' '),
    acompanar: plural ? 'Esperamos que nos puedas acompañar' : 'Espero que me puedas acompañar',
    exclamaCorta: S.evento.tipo === 'boda' || (plural && !FRASES[S.evento.tipo]) ? 'Nos casamos!' : S.evento.tipo === '15' ? 'Mis quince!' : f.exclama.replace(/^¡/, ''),
    // Agradecimiento
    citaMomentos: '“Hay momentos en la vida que son especiales por sí solos. Compartirlos con las personas que queremos, los convierte en inolvidables”',
    citaFelices: '“Los momentos felices de la vida se tornan geniales si tenemos la suerte de compartirlos con la familia y los amigos más queridos.”',
    graciasAcomp: plural ? '¡Gracias por acompañarnos y haber hecho que sea inolvidable para nosotros!' : '¡Gracias por acompañarme y haber hecho que sea inolvidable!',
    teQueremos: plural ? '¡Te queremos!' : '¡Te quiero!', quince: S.evento.tipo === '15' ? '15' : '',
  };
}
// README (ronda 99): la tarjeta en el idioma de la invitación (en castellano, como siempre). Las frases y los nombres de
// meses y días se cambian acá; los textos fijos de cada diseño, al rellenarlos (vars.__tr, ver tarjeta.js)
function varsTarjeta(o = {}) {
  const v = varsTarjetaEs(o);
  const base = String(datos.variante || 'es').slice(0, 2), I = TARJETA_I18N[base];
  if (!I) return v;
  const plural = !!v.b, k = plural ? 1 : 0;
  const f = I.frases[S.evento.tipo] || I.frases[plural ? 'boda' : 'cumple'];
  const fecha = v.iso ? new Date(`${v.iso}T12:00:00`) : null;
  const fmt = (op) => { try { return new Intl.DateTimeFormat(base, op).format(fecha); } catch { return ''; } };
  const may = (x) => x.charAt(0).toUpperCase() + x.slice(1);
  const mes = fecha ? fmt({ month: 'long' }) : '', dia = fecha ? fmt({ weekday: 'long' }) : '';
  const [a, m, d] = v.iso ? v.iso.split('-') : [];
  const cierre = datos.rsvp?.cierre ? (([ca, cm, cd]) => (S.formato?.fecha === 'MDY' ? `${cm}/${cd}/${ca}` : `${cd}/${cm}/${ca}`))(datos.rsvp.cierre.split('-')) : '';
  return { ...v, __tr: (x) => traducirFijo(x, base),
    evento: f.evento, eventoExclama: f.exclama, invitamos: f.invitamos[k], invitamosLinea: f.invitamos[k].replace(/\s*\n\s*/g, ' '),
    teEsperamos: I.teEsperamos[k], acompanar: I.acompanar[k], mensaje: I.mensaje, citaMomentos: I.citaMomentos, citaFelices: I.citaFelices,
    graciasAcomp: I.graciasAcomp[k], teQueremos: I.teQueremos[k], rsvpAntes: cierre ? I.rsvpAntes.replace('{fecha}', cierre) : '',
    exclamaCorta: S.evento.tipo === 'boda' || (plural && !I.frases[S.evento.tipo]) ? I.exclamaBoda.replace(/[!¡]/g, '').trim() + '!' : S.evento.tipo === '15' ? I.exclama15 : f.exclama,
    ...(fecha ? { mes: may(mes), mesCorto: may(mes.slice(0, 3)), diaSemana: may(dia), diaSemanaCorto: may(dia).slice(0, 3),
      fechaCorta: `${d} ${mes.slice(0, 3).toUpperCase()} ${a}`, fechaLarga: fmt({ day: 'numeric', month: 'long', year: 'numeric' }),
      fechaPuntos: `${Number(d)}·${may(mes)}·${a}`, fechaGuion: fmt({ day: 'numeric', month: 'long', year: 'numeric' }), fechaBullets: `${Number(d)} • ${may(mes)} • ${a}` } : {}) };
}
// Catálogo de tarjetas con foto (se carga una vez)
const catalogos = {};
const cargarCatalogo = (carpeta) => (catalogos[carpeta] ??= fetch(`/comun/tarjetas/${carpeta}/catalogo.json`).then((r) => r.json()).catch(() => ({ disenos: [] })));
// El diseño que corresponde a la tarjeta: el del modelo o uno del catálogo con foto
async function disenoTarjeta(c) {
  const t = S.modelo?.tarjetas;
  // Con foto: la Save The Date con foto (stdFoto; en la suelta, std con tipo «foto») y el agradecimiento (siempre con foto)
  // README (ronda 175): en la invitación la con foto es su propia tarjeta (stdFoto): la del diseño (std) ya no cambia a foto
  const conFoto = c.clase === 'std' ? !datos.std?.activas && leer(datos, 'std.tipo') === 'foto' : true;
  if (conFoto) {
    const carpeta = c.clase === 'agradecimiento' ? 'gracias' : 'foto';
    const cat = await cargarCatalogo(carpeta);
    const d = cat.disenos.find((x) => x.id === leer(datos, `${c.clase}.diseno`)) || cat.disenos[0];
    if (!d) return null;
    return { def: { ancho: d.ancho, alto: d.alto, fondo: d.fondo, fuentes: cat.fuentes }, diseno: d[datos.nombres?.b ? 'plural' : 'singular'], base: `/comun/tarjetas/${carpeta}` };
  }
  const diseno = c.clase === 'std' ? t?.std?.tarjeta : t?.agradecimiento;
  if (!diseno) return null;
  return { def: { ...t, ancho: diseno.ancho || t.ancho, alto: diseno.alto || t.alto, fondo: diseno.fondo || t.fondo }, diseno, base: `/modelos/${S.evento.modelo}` };
}
// README (ronda 29): Save The Date a medida dentro de la invitación. Se elige como un diseño más (foto y web) o con el
// botón debajo de la tarjeta; el paso muestra el brief y se envía al equipo, que lo aprueba antes de cobrarlo
// Grillas de diseños abiertas a mano con "Cambiar de diseño"
const uiDisenos = new Set();
function disenoElegido(c, img, nombre) {
  return el('div', { class: 'diseno-elegido' }, el('img', { src: img, alt: '' }), el('div', {}, el('small', {}, 'Diseño elegido'), el('strong', {}, nombre),
    el('button', { type: 'button', class: 'btn btn-sec btn-chico', title: 'Volver a ver todos los diseños para elegir otro', onclick: () => { uiDisenos.add(c.id); dibujarPaso(); } }, 'Cambiar de diseño')));
}
async function pasarAMedida(c) {
  // Save The Date comprada sola: pasa al producto a medida (su propio panel, con el envío al equipo)
  if (c.convertir) {
    if (!confirm('¿Pasar a una Save The Date con diseño a medida? Nos cuentas tu idea y la diseñamos para ti.')) { dibujarPaso(); return; }
    try { clearTimeout(guardarTimer); await guardar(); await api('/modelo', { method: 'POST', body: JSON.stringify({ modelo: 'a-medida' }) }); await recargar(); irA('brief'); aviso('Cuéntanos tu idea y envíala al equipo de diseño'); }
    catch (e) { aviso(e.message, true); }
    return;
  }
  const antes = leer(datos, c.campo);
  if (typeof antes === 'string' && antes && !/-medida$/.test(antes)) cambio('std.tipoAntes', antes);
  cambio(c.campo, c.v, { rearmar: true });
  aviso('Cuéntanos tu idea y envíala al equipo de diseño');
}
function opcionMedida(c, idHtml, dis, celular = false) {
  if (!c.medida) return null;
  const precio = S.plan?.preciosExtras?.[c.medida.extra] || (c.medida.convertir ? S.aMedida?.precio : null);
  const i = el('input', { type: 'radio', name: `d-${idHtml}`, value: c.medida.v, checked: false, disabled: dis });
  i.addEventListener('change', () => pasarAMedida(c.medida));
  return el('label', { class: `diseno-foto a-medida${celular ? ' celular' : ''}` }, i, precio ? el('span', { class: 'cinta-precio' }, precio.replace(/^\+/, '')) : null,
    el('img', { src: c.medida.img, alt: '', loading: 'lazy' }), el('span', {}, 'Diseño a medida'));
}
// README (ronda 93): «Si quieres modificar algo, contáctanos» con el botón de WhatsApp
function contactoCambios(que) {
  const base = whatsapp();
  if (!base) return null;
  const numero = base.match(/wa\.me\/(\d+)/)?.[1];
  // README (ronda 102): el mensaje va en el idioma del panel (así se sabe en qué idioma contestar)
  const texto = `${tr('¡Hola! Quiero modificar algo de {que}', { que })}${nombresWa()}. ${tr('Código: {id}', { id })}`;
  return el('a', { class: 'btn btn-wa btn-chico', target: '_blank', rel: 'noopener', href: `https://wa.me/${numero}?text=${encodeURIComponent(texto)}`, html: `${ICONO_WA}<span>${T('Escríbenos por WhatsApp')}</span>` });
}
// README (ronda 93): administración: volver a abrir (o cerrar) la edición del cliente
function botonEdicionAdmin(parte, abierta) {
  if (!S.usuario?.admin) return null;
  return el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: async (e) => {
    const b = e.currentTarget; b.disabled = true;
    try {
      const r = await fetch(`/api/admin/medidas/${S.evento.id}/${abierta ? 'cerrar' : 'abrir'}`, { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ parte }) });
      if (!r.ok) throw new Error((await r.json().catch(() => ({}))).error || 'No se pudo');
      await recargar(); aviso(abierta ? 'Edición bloqueada' : 'Edición habilitada al cliente');
    } catch (x) { b.disabled = false; aviso(x.message, true); }
  } }, abierta ? 'Volver a bloquear la edición (administración)' : 'Habilitar edición al cliente (administración)');
}
// README (ronda 93): «Cambios de diseño» ya enviado: solo este mensaje (la administración lo reabre desde la consola)
function avisoDisenoEnviado() {
  return el('div', { class: 'aviso-medida en-paso' },
    el('p', {}, el('strong', {}, 'Tu pedido de cambios de diseño ya está con el equipo.'), ' Ya no se puede modificar desde aquí. Si quieres cambiar algo, contáctanos.'),
    el('p', {}, contactoCambios(tr('los cambios de diseño de mi invitación'))));
}
// README (ronda 144): la Save The Date web y las a medida se crean aparte, con su propio panel (quedan en Mis invitaciones).
// En la invitación: elegir y «Crear Save The Date» (con los nombres, el evento y la fecha de la invitación, que se pueden
// cambiar); creada, solo el botón para ir a su panel. Se paga en ese panel.
const TIPOS_STD = [['boda', 'Boda'], ['15', '15 años'], ['cumple', 'Cumpleaños'], ['infantil', 'Cumpleaños infantil'], ['bautismo', 'Bautismo'], ['comunion', 'Comunión'],
  ['babyshower', 'Baby shower'], ['revelacion', 'Revelación de género'], ['graduacion', 'Egreso'], ['navidad', 'Navidad'], ['empresarial', 'Evento de empresa']];
const PLURAL_STD = new Set(['boda']);
function productoStdElegido(c) {
  if (!c.medida) return { producto: 'std-web', modelo: datos.std?.web || 'std-classic' };
  // README (ronda 175): la web a medida (dentro de la oblea «Web») o la tarjeta a medida (oblea «A medida»)
  if (datos.std?.activas) return { producto: c.web ? 'std-web-medida' : 'std-tarjeta-medida' };
  return { producto: datos.std?.tipo === 'web-medida' ? 'std-web-medida' : 'std-tarjeta-medida' };
}
function crearStdCaja(c) {
  const { producto } = productoStdElegido(c);
  const web = producto !== 'std-tarjeta-medida';
  const precio = S.plan?.preciosExtras?.[producto];
  const volver = () => (datos.std?.activas ? cambio(c.web ? 'std.webMedida' : 'std.activas.medida', false, { rearmar: true }) // README (ronda 175)
    : cambio('std.tipo', datos.std?.tipoAntes || (S.modelo?.tarjetas?.std ? 'tarjeta' : 'foto'), { rearmar: true }));
  const texto = c.medida
    ? (web ? 'Tu Save The Date web a medida se diseña aparte, con su propio panel: allí nos cuentas tu idea y la envías al equipo de diseño.' : 'Tu tarjeta Save The Date a medida se diseña aparte, con su propio panel: allí nos cuentas tu idea y la envías al equipo de diseño.')
    : 'Tu Save The Date web se arma aparte, con su propio panel: fotos, textos, música y su link para compartir.';
  return el('div', { class: 'crear-std' },
    el('p', {}, tr(texto), ' ', tr('Queda en Mi cuenta y se paga en ese panel.'), precio && !/^\+?0/.test(precio) ? el('strong', {}, ` ${precio.replace(/^\+/, '')}`) : null),
    el('div', { class: 'crear-std-botones' },
      el('button', { type: 'button', class: 'btn', onclick: () => modalCrearStd(c) }, 'Crear Save The Date'),
      c.medida && !c.sinVolver && S.esquema?.producto !== 'a-medida' && (!datos.std?.activas || c.web) ? el('button', { type: 'button', class: 'btn-link', onclick: volver }, '← Volver a los diseños') : null)); // README (ronda 175): la oblea «A medida» se apaga con su interruptor
}
function modalCrearStd(c) {
  const { producto, modelo } = productoStdElegido(c);
  const soloBoda15 = producto === 'std-web';
  // README (ronda 144): la web a medida no existe en cumpleaños, bautismo, comunión, baby shower ni revelación
  const sinWebMedida = ['cumple', 'infantil', 'bautismo', 'comunion', 'babyshower', 'revelacion'];
  const tipos = TIPOS_STD.filter(([v]) => (soloBoda15 ? ['boda', '15'].includes(v) : producto === 'std-web-medida' ? !sinWebMedida.includes(v) : true));
  const tipoIni = tipos.some(([v]) => v === S.evento.tipo) ? S.evento.tipo : tipos[0][0];
  const selTipo = el('select', { 'aria-label': tr('Tipo de evento') }, tipos.map(([v, t]) => el('option', { value: v, selected: v === tipoIni }, tr(t))));
  const nA = el('input', { type: 'text', maxlength: 20, value: datos.nombres?.a || '', 'aria-label': tr('Nombre') });
  const nB = el('input', { type: 'text', maxlength: 20, value: datos.nombres?.b || '', 'aria-label': tr('Nombre 2') });
  const fecha = el('input', { type: 'date', value: datos.celebracion?.fecha || String(datos.celebracion?.inicio || '').slice(0, 10) || datos.ceremonia?.fecha || '' });
  const filaB = el('label', { class: 'campo' }, el('span', {}, tr('Nombre 2')), nB);
  const pintarB = () => { filaB.hidden = !PLURAL_STD.has(selTipo.value); };
  selTipo.addEventListener('change', pintarB); pintarB();
  const error = el('p', { class: 'motivo', hidden: true });
  const boton = el('button', { type: 'button', class: 'btn' }, 'Crear y abrir su panel');
  boton.addEventListener('click', async () => {
    if (!nA.value.trim()) { error.hidden = false; error.textContent = tr('Falta el nombre'); return; }
    // La ventana se abre ya (si no, el navegador la bloquea) y se le da el link cuando está creada
    const v = window.open('about:blank', '_blank');
    boton.disabled = true;
    try {
      const r = await fetch('/api/tienda/empezar', { method: 'POST', credentials: 'include', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ producto, tipo: selTipo.value, ...(modelo ? { modelo } : {}), nombres: { a: nA.value.trim(), ...(PLURAL_STD.has(selTipo.value) && nB.value.trim() ? { b: nB.value.trim() } : {}) }, fecha: fecha.value }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo crear');
      await api('/vincularStd', { method: 'POST', body: JSON.stringify({ id: j.id, clave: j.clave }) });
      if (v) v.location.href = j.panel; else location.href = j.panel;
      cerrarModal(); await recargar(); aviso('¡Listo! Tu Save The Date se abrió en otra pestaña');
    } catch (e) { if (v) v.close(); boton.disabled = false; error.hidden = false; error.textContent = e.message; }
  });
  abrirModal(tr('Crear Save The Date'),
    el('p', { class: 'ayuda' }, tr('Tomamos los datos de tu invitación: puedes cambiarlos.')),
    el('div', { class: 'form-crear-std' },
      el('label', { class: 'campo' }, el('span', {}, tr('Tipo de evento')), selTipo),
      el('label', { class: 'campo' }, el('span', {}, tr('Nombre')), nA), filaB,
      el('label', { class: 'campo' }, el('span', {}, tr('Fecha del evento')), fecha)),
    error, el('div', { class: 'modal-botones' }, boton));
}
// README (ronda 175): cada Save The Date con su propio panel (web o a medida) tiene su vínculo, y su botón va dentro de su oblea
const tipoVinculo = (producto) => (producto === 'std-tarjeta-medida' ? 'medida' : 'web');
const stdVinculo = (tipo) => { const s = datos.std || {}; return s.vinculos?.[tipo]?.id ? s.vinculos[tipo] : s.vinculado?.id && tipoVinculo(s.vinculado.producto) === tipo ? s.vinculado : null; };
function stdVinculadoCaja(c = {}) {
  const v = (c.vinculo ? stdVinculo(c.vinculo) : datos.std?.vinculado || stdVinculo('web') || stdVinculo('medida')) || {};
  const nombre = { 'std-web': 'Save The Date web', 'std-web-medida': 'Save The Date web a medida', 'std-tarjeta-medida': 'Save The Date a medida' }[v.producto] || 'Save The Date';
  return el('div', { class: 'crear-std' },
    el('p', {}, tr('Tu {nombre} tiene su propio panel (también está en Mi cuenta).', { nombre: tr(nombre) })),
    el('div', { class: 'crear-std-botones' },
      el('a', { class: 'btn', href: `/panel/${v.id}?k=${encodeURIComponent(v.clave || '')}`, target: '_blank', rel: 'noopener' }, 'Editar / administrar Save The Date')));
}
function avisoMedidaStd() {
  const md = datos.std?.medida || {};
  // README (ronda 175): con opciones activas a la vez, la web a medida es std.webMedida y la tarjeta a medida, la oblea «A medida»
  const web = datos.std?.activas ? !!datos.std?.webMedida : datos.std?.tipo === 'web-medida';
  const volver = () => { if (datos.std?.activas) cambio(web ? 'std.webMedida' : 'std.activas.medida', false, { rearmar: true }); else cambio('std.tipo', datos.std?.tipoAntes || (S.modelo?.tarjetas?.std ? 'tarjeta' : 'foto'), { rearmar: true }); };
  const enviar = async (b) => {
    b.disabled = true; clearTimeout(guardarTimer); await guardar();
    try { await api('/enviarMedida', { method: 'POST', body: JSON.stringify({ parte: 'std' }) }); await recargar(); aviso('¡Enviado al equipo de diseño!'); }
    catch (e) { b.disabled = false; aviso(e.datos?.faltan?.length ? `${tr('Antes de enviarlo, completa:')} ${e.datos.faltan.map((x) => tr(x.etiqueta)).join(', ')}` : e.message, true); }
  };
  const aprobar = async (b) => { b.disabled = true; try { await api('/aprobarMedida', { method: 'POST', body: JSON.stringify({ parte: 'std' }) }); await recargar(); aviso('Proyecto aprobado: se avisó al cliente'); } catch (e) { b.disabled = false; aviso(e.message, true); } };
  const listo = async (b) => { b.disabled = true; try { await api('/medidaLista', { method: 'POST', body: JSON.stringify({ parte: 'std' }) }); await recargar(); aviso('Lista: el cliente ya la puede ver'); } catch (e) { b.disabled = false; aviso(e.message, true); } };
  const precio = S.plan?.preciosExtras?.[web ? 'std-web-medida' : 'std-tarjeta-medida'];
  // README (ronda 92): el diseño terminado. La tarjeta: las imágenes que sube el equipo (descargar y compartir).
  // La web: su link (/std/<evento>), que el equipo arma en «Diseño propio» de la consola
  const linkWeb = `${location.origin}/std/${S.evento.id}`;
  const cerrada = md.enviado && !md.abierta;
  const fila = md.listo && web ? [el('strong', {}, '¡Tu Save The Date web está lista!'), ' Este es su link para compartir: ', el('a', { href: linkWeb, target: '_blank', rel: 'noopener' }, linkWeb)]
    : md.listo ? [el('strong', {}, '¡Tu tarjeta Save The Date está lista!'), ' Descárgala o compártela todas las veces que quieras.']
      // README (ronda 164): aprobado pero sin pagar el complemento: primero el pago (antes decía «ya estamos creando»)
      : md.aprobado && !S.empresa && !(datos.extras || []).includes(web ? 'std-web-medida' : 'std-tarjeta-medida') ? [el('strong', {}, '✓ Tu proyecto fue aprobado por el equipo de diseño.'), ' Completa el pago para que comencemos a crear tu Save The Date. ',
        el('button', { type: 'button', class: 'btn btn-chico', onclick: () => mostrarResumen(true) }, 'Completar el pago'),
        S.usuario?.admin ? el('span', { class: 'meta' }, ' (administración: todavía no está pagado)') : null]
      : md.aprobado ? [el('strong', {}, '✓ Proyecto aprobado.'), ' Ya estamos creando tu Save The Date: te avisaremos cuando esté lista.',
        S.usuario?.admin && web ? el('a', { class: 'btn btn-chico', href: `/admin/diseno.html?id=${S.evento.id}std`, target: '_blank', rel: 'noopener' }, 'Diseño propio de la web (administración)') : null,
        S.usuario?.admin && web ? el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: (e) => listo(e.currentTarget) }, 'Marcar lista (administración)') : null]
        : md.enviado ? [el('strong', {}, 'Recibimos tu idea: está esperando la aprobación del equipo de diseño.'), ' Te avisaremos por email. Mientras tanto, ya no se puede modificar.',
          S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-chico', onclick: (e) => aprobar(e.currentTarget) }, 'Aprobar proyecto (administración)') : null]
          : [`${precio && !/Gratis/i.test(precio) && !(datos.extras || []).includes(web ? 'std-web-medida' : 'std-tarjeta-medida') ? tr('Completa tu idea (lo obligatorio, con *) y envíala al equipo de diseño ({precio}).', { precio: precio.replace(/^\+/, '') }) : tr('Completa tu idea (lo obligatorio, con *) y envíala al equipo de diseño.')} ${tr('Pagas solo cuando el proyecto esté aprobado.')} `,
            el('button', { type: 'button', class: 'btn btn-chico', onclick: (e) => enviar(e.currentTarget) }, 'Enviar al equipo de diseño'),
            S.esquema?.producto === 'a-medida' ? null : el('button', { type: 'button', class: 'btn-link', onclick: volver }, '← Volver a los diseños')];
  return el('div', { class: 'aviso-medida en-paso' }, el('p', {}, ...fila.filter(Boolean)),
    !web && (md.aprobado || md.listo) ? entregaTarjetaMedida(md, 'std') : null,
    md.listo && cerrada ? el('p', {}, 'Si quieres modificar algo, contáctanos. ', contactoCambios(tr('mi Save The Date a medida'))) : null,
    md.enviado ? el('p', {}, botonEdicionAdmin('std', !!md.abierta)) : null);
}
// README (ronda 92): la tarjeta Save The Date a medida terminada. El equipo sube las imágenes (JPG/PNG, la versión con
// y sin foto, etc.) y queda lista; el cliente las ve con «Descargar» y «Compartir»
function entregaTarjetaMedida(md, parte) {
  const urls = md.entrega || [];
  const guardarEntrega = async (lista, b) => {
    if (b) b.disabled = true;
    try { await api('/entregaMedida', { method: 'POST', body: JSON.stringify({ parte, entrega: lista }) }); await recargar(); aviso(lista.length ? 'Tarjeta entregada: el cliente ya la puede descargar' : 'Entrega quitada'); }
    catch (e) { aviso(e.message, true); } finally { if (b) b.disabled = false; }
  };
  const compartir = async (u, i) => {
    try {
      const blob = await (await fetch(u)).blob();
      const archivo = new File([blob], `save-the-date-${i + 1}.${(blob.type.split('/')[1] || 'jpg').replace('jpeg', 'jpg')}`, { type: blob.type });
      if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo] }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
    abrirWa(`https://wa.me/?text=${encodeURIComponent(location.origin + u)}`);
  };
  const tarjetas = urls.map((u, i) => el('div', { class: 'tj-lista' },
    el('img', { src: u, alt: 'Tarjeta Save The Date' }),
    el('div', { class: 'tj-acciones' },
      el('a', { class: 'btn', href: u, download: `save-the-date-${i + 1}`, html: `${icono('descargar', 16) || ''}<span>Descargar</span>` }),
      el('button', { type: 'button', class: 'btn btn-wa', onclick: () => compartir(u, i), html: `${ICONO_WA}<span>Compartir por WhatsApp</span>` }),
      S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: (e) => { if (confirm('¿Quitar esta imagen de la entrega?')) guardarEntrega(urls.filter((x) => x !== u), e.currentTarget); } }, 'Quitar (administración)') : null)));
  let admin = null;
  if (S.usuario?.admin) {
    const input = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', multiple: true, hidden: true, onchange: async () => {
      const archivos = [...input.files]; input.value = '';
      if (!archivos.length) return;
      boton.disabled = true; boton.textContent = 'Subiendo…';
      try { const nuevas = []; for (const f of archivos) nuevas.push(await subirArchivo(f)); await guardarEntrega([...urls, ...nuevas]); }
      catch (e) { aviso(e.message, true); } finally { boton.disabled = false; boton.textContent = 'Subir la tarjeta terminada (administración)'; }
    } });
    const boton = el('button', { type: 'button', class: 'btn btn-chico', onclick: () => input.click() }, 'Subir la tarjeta terminada (administración)');
    admin = el('div', { class: 'tj-admin' }, input, boton, el('p', { class: 'ayuda' }, 'JPG, PNG o WEBP (hasta 4 MB cada una; se pueden subir varias). Al subirla queda «Lista» y el cliente la descarga desde aquí.'));
  }
  if (!tarjetas.length && !admin) return null;
  return el('div', { class: 'entrega-medida' }, ...tarjetas, admin);
}
// README (ronda 144): la tarjeta se genera, se descarga y se comparte solo pagada (igual que controla el servidor). El
// administrador (no en «Ver como el cliente») sí puede, para preparar o corregir tarjetas
function tarjetaPagada(clase) {
  const ext = datos.extras || [];
  if (['std-tarjeta', 'std-foto', 'agradecimiento'].includes(S.evento?.producto)) return !!S.plan?.pagado;
  if (clase === 'stdFoto') return ext.includes('std-foto'); // README (ronda 175)
  if (clase === 'std') return !datos.std?.activas && datos.std?.tipo === 'foto' ? ext.includes('std-foto') : ['premium', 'deluxe'].includes(S.evento?.paquete) || ext.includes('std-tarjeta');
  return ext.includes('agradecimiento');
}
const sinPagarTarjeta = (clase) => !S.usuario?.admin && !tarjetaPagada(clase);
// README (ronda 153): en Administración → Enviar, arriba, las tarjetas complemento ya generadas y pagadas (Save The Date con
// tarjeta o foto, agradecimiento): título y los mismos botones que en la edición (descargar, WhatsApp y compartir)
async function compartirTarjeta(url, nombre, soloWa = false) {
  if (!soloWa) {
    try {
      const blob = await (await fetch(url)).blob();
      const archivo = new File([blob], nombre, { type: blob.type || 'image/jpeg' });
      if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo] }); return; }
    } catch (e) { if (e.name === 'AbortError') return; }
  }
  abrirWa(`https://wa.me/?text=${encodeURIComponent(new URL(url, location.origin).href)}`);
}
// README (ronda 172): los datos de las tarjetas generadas (el Resumen muestra la Save The Date; Enviar, el resto)
// README (ronda 175): con opciones activas a la vez (std.activas), la del diseño (std) y la con foto (stdFoto) por separado
const stdOn = (k) => (datos.std?.activas ? !!datos.std.activas[k] : ({ tarjeta: ['tarjeta', undefined, ''], foto: ['foto'], web: ['web', 'web-medida'], medida: ['tarjeta-medida'] }[k] || []).includes(datos.std?.tipo));
function tarjetasDatos() {
  if (S.esquema?.sinAdmin || S.esquema?.suelta) return [];
  const on = (k) => leer(datos, `secciones.${k}`) === true;
  const lista = [];
  if (on('std')) {
    const viejaFoto = !datos.std?.activas && datos.std?.tipo === 'foto';
    if ((stdOn('tarjeta') || viejaFoto) && datos.std?.tarjeta?.generada && tarjetaPagada('std')) lista.push({ clase: 'std', titulo: viejaFoto ? 'Save The Date con foto' : 'Tarjeta Save The Date', url: datos.std.tarjeta.generada, archivo: 'save-the-date.jpg' });
    if (stdOn('foto') && datos.stdFoto?.tarjeta?.generada && tarjetaPagada('stdFoto')) lista.push({ clase: 'stdFoto', titulo: 'Save The Date con foto', url: datos.stdFoto.tarjeta.generada, archivo: 'save-the-date-foto.jpg' });
    // A medida (la tarjeta que entregó el equipo de diseño)
    const urls = datos.std?.medida?.listo && !stdWebMediaLista() ? datos.std.medida.entrega || [] : [];
    urls.forEach((u, i) => lista.push({ clase: 'std', medida: true, titulo: 'Save The Date a medida', url: u, archivo: urls.length > 1 ? `save-the-date-${i + 1}.jpg` : 'save-the-date-a-medida.jpg' }));
  }
  if (on('agradecimiento') && datos.agradecimiento?.tarjeta?.generada && tarjetaPagada('agradecimiento')) {
    lista.push({ clase: 'agradecimiento', titulo: 'Tarjeta de agradecimiento', url: datos.agradecimiento.tarjeta.generada, archivo: 'gracias.jpg' });
  }
  return lista;
}
const stdWebMediaLista = () => (datos.std?.activas ? !!datos.std?.webMedida && !stdOn('medida') : datos.std?.tipo === 'web-medida');
// README (ronda 174): las fichas de tarjetas del Resumen: Save The Date (del modelo, con foto, web o a medida) y agradecimiento.
// estado: «lista» (generada y pagada), «pagar» (generada, falta pagar), «pendiente» (activa sin generar: vista previa y
// «Generar tarjeta»), «web» (su propio panel) o «medida» (la diseña el equipo). paso: la sección de edición
function tarjetasResumen() {
  if (S.esquema?.sinAdmin || S.esquema?.suelta) return [];
  const on = (k) => leer(datos, `secciones.${k}`) === true;
  const hay = (paso, campo) => !!S.esquema?.pasos?.some((p) => p.id === paso && p.campos?.some((c) => c.id === campo));
  const gen = tarjetasDatos(), out = [];
  if (on('std')) {
    // README (ronda 175): una ficha por cada opción activa (la del diseño, con foto, web y a medida)
    const std = datos.std || {}, v = stdVinculo('web') || {}, vm = stdVinculo('medida') || {};
    const ficha = (clase, titulo, campo, generada) => {
      const g = gen.find((t) => t.clase === clase && !t.medida);
      if (g) return { ...g, paso: 'std', estado: 'lista' };
      if (generada) return { clase, paso: 'std', estado: 'pagar', titulo, url: generada };
      return hay('std', campo) ? { clase, paso: 'std', estado: 'pendiente', titulo } : null;
    };
    if (stdOn('tarjeta') || (!std.activas && std.tipo === 'foto')) out.push(ficha('std', !std.activas && std.tipo === 'foto' ? 'Save The Date con foto' : 'Tarjeta Save The Date', 'std.tarjeta', std.tarjeta?.generada));
    if (stdOn('foto') && std.activas) out.push(ficha('stdFoto', 'Save The Date con foto', 'stdFoto.tarjeta', datos.stdFoto?.tarjeta?.generada));
    if (stdOn('web') || v.id) out.push({ clase: 'std', paso: 'std', estado: 'web', titulo: v.producto === 'std-web-medida' || (!v.id && datos.std?.webMedida) ? 'Save The Date web a medida' : 'Save The Date web',
      panel: v.id ? `/panel/${v.id}?k=${encodeURIComponent(v.clave || '')}` : null });
    // La tarjeta a medida con su propio panel (creada aparte): el botón a ese panel
    if (vm.id) out.push({ clase: 'std', paso: 'std', estado: 'web', titulo: 'Save The Date a medida', panel: `/panel/${vm.id}?k=${encodeURIComponent(vm.clave || '')}` });
    else if (stdOn('medida')) {
      const g = gen.filter((t) => t.medida);
      if (g.length) out.push(...g.map((t) => ({ ...t, paso: 'std', estado: 'lista' })));
      else out.push({ clase: 'std', paso: 'std', estado: 'medida', titulo: 'Save The Date a medida' });
    }
  }
  if (on('agradecimiento')) {
    const a = datos.agradecimiento || {}, g = gen.find((t) => t.clase === 'agradecimiento');
    if (g) out.push({ ...g, paso: 'agradecimiento', estado: 'lista' });
    else if (a.tarjeta?.generada) out.push({ clase: 'agradecimiento', paso: 'agradecimiento', estado: 'pagar', titulo: 'Tarjeta de agradecimiento', url: a.tarjeta.generada });
    else if (hay('agradecimiento', 'agradecimiento.tarjeta')) out.push({ clase: 'agradecimiento', paso: 'agradecimiento', estado: 'pendiente', titulo: 'Tarjeta de agradecimiento' });
  }
  return out.filter(Boolean);
}
// Vista previa de una tarjeta todavía sin generar (dibujada con lo que hay: el diseño, los nombres, la fecha y la foto si ya la subió)
async function previaTarjeta(clase = 'std') {
  try {
    const x = await disenoTarjeta({ clase, id: `${clase}.tarjeta` });
    if (!x) return null;
    const actual = leer(datos, `${clase}.tarjeta`) || {};
    const blob = await dibujarTarjeta({ def: x.def, diseno: x.diseno, base: x.base, tipo: S.evento.tipo, valor: actual, vars: varsTarjeta(actual.datos) });
    return URL.createObjectURL(blob);
  } catch (e) { console.error('[previa tarjeta]', clase, e); return null; }
}
function tarjetasParaEnviar({ sinStd = false } = {}) {
  return tarjetasDatos().filter((t) => !sinStd || !['std', 'stdFoto'].includes(t.clase)).map((t) => el('section', { class: 'ad-tarjeta ad-tarjeta-lista' }, el('h2', {}, t.titulo),
    el('div', { class: 'ad-enviar' },
      el('a', { class: 'btn', href: t.url, download: t.archivo, html: `${icono('descargar', 16) || ''}<span>${tr('Descargar')}</span>` }),
      el('button', { type: 'button', class: 'btn btn-wa', onclick: () => compartirTarjeta(t.url, t.archivo, true), html: `${ICONO_WA}<span>${tr('Enviar por WhatsApp')}</span>` }),
      navigator.share ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => compartirTarjeta(t.url, t.archivo) }, 'Compartir…') : null)));
}
const avisoPagarTarjeta = (texto) => el('div', { class: 'aviso-pagar-tarjeta' }, el('p', {}, texto),
  S.plan ? el('button', { type: 'button', class: 'btn btn-chico', onclick: () => mostrarResumen(true) }, 'Ir a pagar') : null);
function campoTarjeta(c, valor, alCambiar) {
  const caja = el('div', { class: 'tj-campo' }, el('p', { class: 'ayuda' }, 'Cargando la tarjeta…'));
  disenoTarjeta(c).then((x) => caja.replaceWith(x ? armarTarjeta(c, valor, alCambiar, x)
    : el('p', { class: 'nota' }, 'Este modelo todavía no tiene su tarjeta. Escríbenos por WhatsApp y la preparamos.')));
  return caja;
}
function armarTarjeta(c, valor, alCambiar, { def, diseno, base }) {
  const tipo = S.evento.tipo;
  const nombreArchivo = c.clase === 'agradecimiento' ? 'gracias.jpg' : c.clase === 'stdFoto' ? 'save-the-date-foto.jpg' : 'save-the-date.jpg';
  // Ya generada: la imagen, descargar y compartir
  if (valor?.generada) {
    const compartir = async () => {
      try {
        const blob = await (await fetch(valor.generada)).blob();
        const archivo = new File([blob], nombreArchivo, { type: 'image/jpeg' });
        if (navigator.canShare?.({ files: [archivo] })) { await navigator.share({ files: [archivo] }); return; }
      } catch (e) { if (e.name === 'AbortError') return; }
      abrirWa(`https://wa.me/?text=${encodeURIComponent(location.origin + valor.generada)}`);
    };
    const bloqueada = sinPagarTarjeta(c.clase); // README (ronda 144)
    return el('div', { class: 'tj-lista' },
      el('img', { src: valor.generada, alt: c.clase === 'std' ? 'Tarjeta Save The Date' : 'Tarjeta de agradecimiento' }),
      bloqueada ? avisoPagarTarjeta('La tarjeta se descarga y se comparte una vez pagada.') : el('div', { class: 'tj-acciones' },
        el('a', { class: 'btn', href: valor.generada, download: nombreArchivo, html: `${icono('descargar', 16) || ''}<span>Descargar</span>` }),
        el('button', { type: 'button', class: 'btn btn-wa', onclick: compartir, html: `${ICONO_WA}<span>Compartir por WhatsApp</span>` })),
      el('p', { class: 'ayuda' }, 'La tarjeta ya está generada: se puede descargar y compartir todas las veces que haga falta, pero ya no se modifica.'),
      // Superusuario: puede volver a abrirla para editarla
      S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: async () => {
        if (!confirm('¿Volver a abrir la tarjeta para editarla? (solo administración)')) return;
        await api('/tarjeta', { method: 'POST', body: JSON.stringify({ clase: c.clase, reabrir: true }) });
        const t = leer(datos, c.id) || {}; delete t.generada; escribir(datos, c.id, t); dibujarPaso();
      } }, 'Volver a editar (administración)') : null);
  }
  let actual = valor || {};
  const editor = editorTarjeta({ def, diseno, base, tipo, clase: c.clase, valor: actual, vars: varsTarjeta(actual.datos), varsDe: (o) => varsTarjeta(o), alCambiar: (v) => { actual = v; alCambiar(v); },
    subirFoto: async (archivo) => subirArchivo(await achicarFoto(archivo, 1600)) });
  const generar = el('button', { type: 'button', class: 'btn btn-grande', onclick: async () => {
    if (diseno.foto && !actual.foto) { aviso('Falta subir la foto de la tarjeta.', true); return; }
    if (!confirm('Al generar la tarjeta ya no se puede modificar (ni los textos ni la foto). Después se descarga y se comparte todas las veces que quieras. ¿Generarla?')) return;
    generar.disabled = true; generar.lastChild.textContent = 'Generando…';
    try {
      clearTimeout(guardarTimer); await guardar();
      await api('/tarjeta', { method: 'POST', body: JSON.stringify({ clase: c.clase, verificar: true }) });
      const blob = await dibujarTarjeta({ def, diseno, base, tipo, valor: actual, vars: varsTarjeta(actual.datos) });
      const url = await subirArchivo(new File([blob], nombreArchivo, { type: 'image/jpeg' }));
      await api('/tarjeta', { method: 'POST', body: JSON.stringify({ clase: c.clase, url }) });
      escribir(datos, c.id, { ...actual, generada: url });
      dibujarPaso(); aviso('¡Tarjeta lista!');
    } catch (e) {
      if (e.datos?.error === 'pagar') {
        aviso(c.clase === 'std' ? 'Para generarla, la tarjeta se suma al pago de la invitación (incluida en Premium y Deluxe).' : 'Para generarla, la tarjeta se suma al pago de la invitación.');
        if (S.plan) mostrarResumen(true);
      } else aviso(e.message, true);
    } finally { generar.disabled = false; generar.lastChild.textContent = 'Generar tarjeta'; }
  }, html: `${icono('std', 18)}<span>Generar tarjeta</span>` });
  // README (ronda 144): sin pagar se diseña, pero no se genera (ni se descarga)
  const bloqueo = sinPagarTarjeta(c.clase);
  if (bloqueo) generar.disabled = true;
  return el('div', { class: 'tj-campo' }, editor, generar,
    bloqueo ? avisoPagarTarjeta(c.clase === 'std' ? 'Puedes diseñarla ahora: se genera y se descarga una vez pagada.' : 'Puedes diseñarla ahora: se genera y se descarga una vez pagada.') : null,
    el('p', { class: 'ayuda' }, 'Los textos salen de la invitación, pero aquí se pueden cambiar sin tocar la invitación. Para mover o agrandar los textos, toca "Editar sobre la tarjeta". Una vez generada, la tarjeta queda fija.'));
}

let contadorIds = 0;
function campo(c, valor, alCambiar, prefijo = '', posicion = {}) {
  if (c.oculto) return null;
  if (!visibleUi(c)) return null;
  const idHtml = `c-${prefijo}${c.id.replace(/\W/g, '-')}-${++contadorIds}`;
  // Funciones de un plan más alto: se pueden usar y suben el plan (el aviso lo indica)
  // README (ronda 174): una foto que depende de su interruptor («Incluir foto/s») no repite la insignia: la lleva solo el interruptor
  const siFoto = ['foto', 'fotos'].includes(c.tipo) && (JSON.stringify(c.si || '').match(/fotosOn\.[\w-]+/) || [])[0];
  const padreFoto = siFoto && pasoActual?.campos?.find((x) => x.id === siFoto && x.tipo === 'switch');
  const insignia = S.esquema?.sinNiveles || (padreFoto && padreFoto.paquete === c.paquete) ? null : c.insigniaGratis ? insigniaNivel(c.insigniaGratis, true) : c.paquete && c.paquete !== 'basic' && pasoActual?.nivel !== c.paquete ? insigniaSiSube(c.paquete) : null;
  // Necesita algo de otra sección, o queda fijo por lo que se eligió en otra
  // README (ronda 92): desactivarSi = se desactiva aunque tenga algo escrito (ej.: el título del cierre cuando hay logo)
  const desactivado = (c.requiere && !cumple(c.requiere) && !leer(datos, c.id)) || !!(c.desactivarSi && cumple(c.desactivarSi));
  const fijo = c.fijoSi && cumple(c.fijoSi);
  const motivo = desactivado || fijo ? el('p', { class: 'motivo' }, c.motivo, ' ',
    desactivado && c.irA ? el('button', { type: 'button', class: 'btn-link', onclick: () => irA(c.irA) }, 'Ir →') : null) : null;
  // README (ronda 162): «Invitación publicada: solicitar cambio» abre el pedido dentro del panel (lo aplica el equipo)
  const aviso = c.cerrado ? el('p', { class: 'motivo' }, tr(c.cerrado), ' ', c.pedirCambio ? botonCambio(c) : null) : null;
  const enLinea = c.tipo === 'switch' && !c.opciones && c.estilo !== 'check' && !!insignia;
  const extra = { ...posicion, desactivado, fijo, insignia: enLinea ? insignia : null };
  if (!posicion.pos && (c.tipo === 'foto' && c.encuadre)) { extra.pos = () => leer(datos, `${c.id}Pos`); extra.alPos = (p) => cambio(`${c.id}Pos`, p); }
  // README (ronda 66): zoom en las fotos con encuadre (lugares, historia)
  if (c.tipo === 'foto' && c.zoom && !extra.alZoom) { extra.zoom = () => leer(datos, `${c.id}Zoom`); extra.alZoom = (z) => cambio(`${c.id}Zoom`, z); }
  const sinEtiqueta = (c.tipo === 'switch' && !c.opciones) || ['nota', 'botonTextos', 'agregarIdioma', 'revelar', 'stdOpcion'].includes(c.tipo) || c.titulo || c.sinEtiqueta;
  const etiqueta = sinEtiqueta ? null
    : ['texto', 'url', 'area', 'numero', 'fecha', 'fechaHora', 'hora', 'color', 'zona', 'idioma'].includes(c.tipo) || (c.tipo === 'opciones' && !c.multiple && !c.tarjetas && (c.iconos || c.valores.length > 4 || c.desplegable))
      ? el('label', { for: idHtml, class: c.requerido ? 'requerido' : '' }, c.etiqueta, insignia)
      : el('div', { class: `etiqueta${c.requerido ? ' requerido' : ''}` }, c.etiqueta, insignia);
  const clases = ['campo', c.ancho === 'mitad' ? (c.id.startsWith('nombres.') ? 'mitad nombre-par' : 'mitad') : '', c.tipo === 'nota' && c.estilo ? `nota-${c.estilo}` : '', c.cerrado || desactivado ? 'bloqueado' : ''].filter(Boolean).join(' ');
  const oblea = c.tipo === 'stdOpcion'; // README (ronda 175)
  const nodo = el('div', { class: `${clases}${oblea ? ` oblea${valor || c.fijo ? ' abierta' : ''}` : ''}`, 'data-si': c.si ? JSON.stringify(c.si) : null, 'data-grupo': c.grupo || null },
    etiqueta, c.subtitulo ? el('p', { class: 'subtitulo-campo' }, c.subtitulo) : null, control(c, valor, alCambiar, idHtml, extra), sinEtiqueta && !enLinea && insignia, motivo, aviso, c.ayuda && !oblea ? el('p', { class: 'ayuda' }, c.ayuda) : null,
    oblea ? el('div', { class: 'oblea-cuerpo' }) : null);
  if (c.si) nodo.hidden = !visible(c);
  return nodo;
}

// ── Respuestas: confirmaciones y canciones que mandan los invitados ───
function panelRespuestas() {
  const caja = el('div', {}, el('div', { class: 'tarjeta' }, el('p', { class: 'ayuda' }, 'Cargando respuestas…')));
  (async () => {
    let r;
    try { r = (await api('/respuestas')).respuestas || []; } catch { caja.replaceChildren(el('div', { class: 'tarjeta' }, el('p', {}, 'No se pudieron cargar las respuestas.'))); return; }
    const rsvp = r.filter((x) => x.tipo === 'rsvp'), canciones = r.filter((x) => x.tipo === 'cancion');
    const publicada = S.evento.estado === 'publicado';
    // Si un invitado respondió más de una vez, vale la última
    const ultimas = new Map();
    for (const x of rsvp) { const k = x.datos.inv && !String(x.datos.inv).startsWith('inv-') ? x.datos.inv : `${x.datos.nombre}|${x.creado}`; if (!ultimas.has(k)) ultimas.set(k, x); }
    const filas = [...ultimas.values()];
    // Invitado + acompañantes + niños (igual que el aforo en el servidor)
    const personas = (x) => (x.datos.asiste === 'Si' ? 1 + (x.datos.acompanantes && x.datos.acompanantes !== 'No' ? String(x.datos.acompanantes).split(',').filter((n) => n.trim()).length : 0)
      + (/^\d+$/.test(String(x.datos.ninos || '').trim()) ? Number(x.datos.ninos) : 0) : 0);
    const si = filas.filter((x) => x.datos.asiste === 'Si'), no = filas.filter((x) => x.datos.asiste === 'No');
    const total = si.reduce((t, x) => t + personas(x), 0);
    const respondieron = new Set(filas.map((x) => x.datos.inv));
    const pendientes = (S.invitados || []).filter((i) => !respondieron.has(i.codigo));
    // Columnas: las que mandó el formulario, con sus títulos
    const titulos = {};
    for (const x of filas) { try { Object.assign(titulos, JSON.parse(x.datos.labels || '{}')); } catch { /* sin títulos */ } }
    const columnas = Object.keys(titulos).filter((k) => !['nombre', 'asiste'].includes(k));
    const fecha = (iso) => new Date(iso).toLocaleString('es', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    const csv = () => {
      const cab = [tr('Nombre'), tr('Asiste'), tr('Personas'), ...columnas.map((k) => titulos[k]), tr('Fecha')]; // README (ronda 98): en el idioma del panel
      const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
      const cuerpo = filas.map((x) => [x.datos.nombre, x.datos.asiste === 'Si' ? tr('Sí') : tr('No'), personas(x), ...columnas.map((k) => x.datos[k]), fecha(x.creado)].map(celda).join(';'));
      const blob = new Blob([`\uFEFF${[cab.map(celda).join(';'), ...cuerpo].join('\n')}`], { type: 'text/csv;charset=utf-8' });
      const a = el('a', { href: URL.createObjectURL(blob), download: 'confirmaciones.csv' }); document.body.append(a); a.click(); a.remove();
    };
    caja.replaceChildren(...[
      publicada ? null : el('div', { class: 'tarjeta nota' }, 'La invitación todavía no está publicada: cuando se publique, aquí van llegando las confirmaciones y las canciones que sugieran los invitados.'),
      el('div', { class: 'resumen' },
        el('div', { class: 'dato' }, el('strong', {}, String(total)), el('span', {}, 'personas confirmadas')),
        el('div', { class: 'dato' }, el('strong', {}, String(si.length)), el('span', {}, 'respuestas "sí"')),
        el('div', { class: 'dato' }, el('strong', {}, String(no.length)), el('span', {}, 'no pueden ir')),
        S.invitados?.length ? el('div', { class: 'dato' }, el('strong', {}, String(pendientes.length)), el('span', {}, 'sin responder')) : null),
      el('div', { class: 'tarjeta' },
        el('div', { class: 'cabeza-tabla' }, el('h2', {}, 'Confirmaciones'), filas.length ? el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: csv }, '⬇ Descargar Excel') : null),
        filas.length ? el('div', { class: 'envolver-tabla' }, el('table', { class: 'tabla-invitados' },
          el('thead', {}, el('tr', {}, el('th', {}, 'Nombre'), el('th', {}, 'Asiste'), el('th', {}, 'Personas'), columnas.map((k) => el('th', {}, titulos[k])), el('th', {}, 'Fecha'))),
          el('tbody', {}, filas.map((x) => el('tr', {}, el('td', {}, x.datos.nombre || ''), el('td', {}, x.datos.asiste === 'Si' ? '✅ Sí' : '❌ No'), el('td', {}, String(personas(x))),
            columnas.map((k) => el('td', {}, x.datos[k] || '')), el('td', {}, fecha(x.creado)))))))
          : el('p', { class: 'ayuda' }, 'Todavía no hay confirmaciones.')),
      pendientes.length && S.invitados?.length ? el('div', { class: 'tarjeta' }, el('h2', {}, 'Sin responder'),
        el('ul', { class: 'lista-simple' }, pendientes.map((i) => el('li', {}, i.nombre)))) : null,
      el('div', { class: 'tarjeta' }, el('h2', {}, 'Canciones sugeridas'),
        canciones.length ? el('ul', { class: 'lista-simple' }, canciones.map((x) => el('li', {}, `🎵 ${x.datos.cancion || ''}`, el('small', {}, ` · ${fecha(x.creado)}`))))
          : el('p', { class: 'ayuda' }, 'Todavía no hay canciones sugeridas.')),
    ].filter(Boolean));
  })();
  return caja;
}

// ── Pasos ─────────────────────────────────────────────────────────────
const NOMBRE_NIVEL = { gratis: 'Gratis', basic: 'Basic', premium: 'Premium', deluxe: 'Deluxe', complemento: 'Complemento' };
const esGratis = () => S.plan?.plan === 'gratis';
const nivelDe = (n) => (n === 'basic' && esGratis() ? 'gratis' : n);
// README (ronda 186): las insignias dentro de cada sección solo si piden un plan más alto que el que ya tiene (el pagado o el que
// piden las secciones activadas): con Premium, «Incluir fotos» (Premium) no lleva insignia; «Agregar un lugar» (Deluxe) sí
const RANGO_NIVEL = { gratis: 0, basic: 1, premium: 2, deluxe: 3 };
const nivelTiene = () => Math.max(RANGO_NIVEL[S.plan?.plan] || 0, RANGO_NIVEL[S.evento?.paquete] || 0);
const insigniaSiSube = (n, fijo) => ((RANGO_NIVEL[n] ?? 9) > nivelTiene() ? insigniaNivel(n, fijo) : null);
// Invitados y acceso tiene opciones de Basic y de Premium: lleva las dos insignias
const insigniasPaso = (p) => (p.niveles ? el('span', { class: 'insignias' }, p.niveles.map(insigniaNivel)) : insigniaNivel(p.nivel, p.basicFijo));
// Productos sueltos, invitación simple y diseño a medida: sin insignias de plan (no hay nada para ampliar)
// README (ronda 146): fijo = sin pasar a «Gratis» en el plan gratis (la galería, la cuenta regresiva y las preguntas son de Basic)
const insigniaNivel = (n, fijo) => { const k = fijo ? n : nivelDe(n); return n && n !== 'complemento' && !S.esquema?.sinNiveles && !S.empresa ? el('span', { class: `insignia-nivel nivel-${k}` }, NOMBRE_NIVEL[k]) : null; };

// Si un paso está prendido en la invitación (las obligatorias siempre)
function albumPrendido(d) { return d?.secciones?.album === true || (d?.secciones?.album !== false && !!(d?.album?.albunear || d?.album?.url)); }
function pasoActivo(p) {
  if (p.obligatoria || p.fijo) return true;
  if (p.interruptor) return !!leer(datos, p.interruptor) || !!(p.fijoSi && cumple(p.fijoSi));
  if (!p.seccion) return true;
  // Las referencias de estilos dependen del dress code: con el dress code apagado, se ven apagadas
  if (p.seccion === 'estilos' && leer(datos, 'secciones.dresscode') === false) return false;
  const v = leer(datos, `secciones.${p.seccion}`);
  return p.complemento ? v === true : v !== false;
}
function prenderPaso(p, on) {
  if (p.interruptor) { cambio(p.interruptor, on, { rearmar: true }); return; }
  // Instagram Wall y álbum compartido: uno u otro
  if (on && p.excluye) {
    const otro = S.esquema.pasos.find((x) => x.id === p.excluye);
    if (otro?.seccion && pasoActivo(otro)) { escribir(datos, `secciones.${otro.seccion}`, false); aviso(tr('Se apagó "{seccion}": va uno u otro.', { seccion: tr(otro.titulo) })); }
  }
  // README (ronda 169): la sección de canciones prende la pregunta de la canción en la confirmación (si la tiene)
  if (on && p.seccion === 'canciones' && S.esquema.pasos.some((x) => x.campos.some((c) => c.id === 'rsvp.preguntas.cancion'))) escribir(datos, 'rsvp.preguntas.cancion', true);
  // Sin dress code no van las sugerencias de estilos
  if (!on && p.seccion === 'dresscode') escribir(datos, 'secciones.estilos', false);
  // Y las sugerencias de estilos van siempre con el dress code: prenderlas prende también el dress code
  if (on && p.seccion === 'estilos' && leer(datos, 'secciones.dresscode') === false) { escribir(datos, 'secciones.dresscode', true); aviso('Se prendió también "Dress code": las referencias de estilo van con él.'); }
  // La primera sección Premium o Deluxe prende la Save The Date del diseño (viene incluida en esos planes)
  if (on && ['premium', 'deluxe'].includes(p.nivel)) {
    const std = S.esquema.pasos.find((x) => x.id === 'std');
    if (std?.incluidaPremium && leer(datos, 'secciones.std') === undefined) { escribir(datos, 'secciones.std', true); escribir(datos, 'std.activas', { ...(datos.std?.activas || {}), tarjeta: true }) /* README (ronda 175) */; escribir(datos, 'std.auto', true) /* README (ronda 146) */; aviso('Se sumó la tarjeta Save The Date: viene incluida en Premium y Deluxe.'); }
  }
  cambio(`secciones.${p.seccion}`, on, { rearmar: true });
}
// README (ronda 87): cliente final de un profesional: no ve lo que el profesional apagó (secciones, funciones,
// complementos) ni puede prenderlo o apagarlo; si el profesional lo prende, vuelve a aparecer solo
const esClienteEmp = () => !!S?.empresa?.cliente;
function paraCliente(esq) {
  if (!esClienteEmp() || !esq?.pasos) return esq;
  return { ...esq, pasos: esq.pasos.filter((p) => p.obligatoria || p.sinInterruptor || (!p.seccion && !p.interruptor) || pasoActivo(p)).map((p, i, l) => (p.separado && !l.slice(i).some((x) => x.complemento) ? { ...p, separado: false } : p)) };
}
// README (ronda 87): complementos de un evento de empresa: sin crédito de complemento, en lugar de prenderlo se pide
const CLAVES_COMP = { idiomaAdicional: ['idioma'], agradecimiento: ['agradecimiento'], diseno: ['diseno'], std: ['std-tarjeta', 'std-foto', 'std-web', 'std-tarjeta-medida', 'std-web-medida'] };
const NOMBRE_COMP = { idiomaAdicional: 'Idioma adicional', agradecimiento: 'Tarjeta de agradecimiento', diseno: 'Cambios de diseño', std: 'Tarjeta Save The Date' };
const saldoComp = (p) => (CLAVES_COMP[p.id] || []).reduce((t, k) => t + (Number(S.empresa?.saldo?.[k]) || 0), 0);
const compBloqueado = (p) => !!S.empresa && !!p.complemento && !!CLAVES_COMP[p.id] && !pasoActivo(p) && !saldoComp(p);
function linkContacto(p) {
  const txt = tr('¡Hola! Quiero solicitar el complemento «{nombre}» para la invitación {id}.', { nombre: tr(NOMBRE_COMP[p.id] || p.titulo), id: S.evento.id }); // README (ronda 102): en el idioma del panel
  const wa = S.ayuda?.whatsapp;
  return el('a', { class: 'btn btn-chico btn-contacto', href: wa ? `https://wa.me/${wa}?text=${encodeURIComponent(txt)}` : `mailto:hola@amoinvitar.com?subject=${encodeURIComponent(txt)}`, target: '_blank', rel: 'noopener' }, 'Contactanos');
}
function interruptorPaso(p) {
  if (esClienteEmp()) return el('span');
  if (compBloqueado(p)) return el('span');
  // Las secciones obligatorias (y las que no se apagan) no llevan interruptor: siempre están
  if (p.sinInterruptor || p.obligatoria || (!p.seccion && !p.interruptor)) return el('span');
  const fijo = p.obligatoria || !!p.fijo /* README (ronda 175): la Save The Date incluida en Premium y Deluxe */ || (p.fijoSi && cumple(p.fijoSi)) || !!S.esquema?.cerrada || !!p.bloqueado; // README (ronda 93): bloqueado = ya enviado
  const sinComplementos = false; // README (ronda 28): los complementos se suman siempre (en gratis, pasa a Basic)
  const chk = el('input', { type: 'checkbox', role: 'switch', 'aria-label': `${pasoActivo(p) ? 'Apagar' : 'Prender'} ${p.titulo}`, disabled: fijo || sinComplementos,
    title: p.obligatoria ? 'Sección obligatoria' : sinComplementos ? 'No disponible en el plan gratis' : '' });
  chk.checked = pasoActivo(p);
  chk.addEventListener('change', () => prenderPaso(p, chk.checked));
  return el('label', { class: `interruptor mini${fijo ? ' fijo' : ''}` }, chk);
}

function dibujarPasos() {
  const nav = $('#pasos');
  const conFaltas = new Set((S.faltan || []).map((f) => f.paso));
  const pasos = S.esquema.pasos;
  nav.replaceChildren(
    el('div', { class: 'pasos-cabeza' }, el('strong', {}, 'Pasos'), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrarPasos }, '✕')),
    ...pasos.flatMap((p, i) => [p.separado ? el('hr', { class: 'pasos-division' }) : null, p.separado ? el('div', { class: 'pasos-subtitulo' }, 'Complementos') : null, el('div', { class: `paso-fila${p.sinInterruptor || pasoActivo(p) ? '' : ' apagado'}` },
      el('button', { type: 'button', class: 'paso', 'aria-current': p.id === pasoActual?.id ? 'step' : null, onclick: () => { cerrarPasos(); if (document.body.classList.contains('editor-plegado')) plegarEditor(false); irA(p.id); } },
        el('span', { class: 'num', title: `Paso ${i + 1}`, html: icono(p.id, 15) || String(i + 1) }), el('span', { class: 'nombre' }, p.titulo, insigniasPaso(p)),
        conFaltas.has(p.id) ? el('span', { class: 'falta', 'aria-label': 'Faltan datos' }) : null),
      interruptorPaso(p))]).filter(Boolean));
  const i = pasos.indexOf(pasoActual);
  const avance = `${((i + 1) / pasos.length) * 100}%`;
  $('#donde').replaceChildren(el('small', {}, `Paso ${i + 1} de ${pasos.length}`), el('strong', {}, pasoActual?.titulo || ''));
  $('#progreso-movil').style.setProperty('--avance', avance);
  $('#linea-pasos').replaceChildren(el('small', {}, `Paso ${i + 1} de ${pasos.length}`), el('span', { class: 'progreso', style: `--avance:${avance}` }));
  $('#btn-anterior').disabled = i <= 0;
  $('#btn-siguiente').firstElementChild.textContent = i >= pasos.length - 1 ? textoPublicar()[1] : 'Siguiente';
}
function abrirPasos() { $('#pasos').classList.add('abierta'); document.body.classList.add('sin-scroll'); $('#pasos [aria-current="step"]')?.focus(); }
function cerrarPasos() { $('#pasos').classList.remove('abierta'); document.body.classList.remove('sin-scroll'); }
$('#btn-ver-pasos').addEventListener('click', abrirPasos);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarPasos(); });
$('#btn-anterior').addEventListener('click', () => { const i = S.esquema.pasos.indexOf(pasoActual); if (i > 0) irA(S.esquema.pasos[i - 1].id); });
$('#btn-siguiente').addEventListener('click', () => {
  const i = S.esquema.pasos.indexOf(pasoActual);
  if (i < S.esquema.pasos.length - 1) irA(S.esquema.pasos[i + 1].id); else publicar();
});

function irA(idPaso) {
  pasoActual = S.esquema.pasos.find((p) => p.id === idPaso) || S.esquema.pasos[0];
  history.replaceState(null, '', `#${pasoActual.id}`);
  dibujarPasos(); dibujarPaso();
  irEnPrevia();
  $('#formulario').focus({ preventScroll: true });
  $('#formulario').scrollTo?.({ top: 0 });
  window.scrollTo({ top: 0 });
  $('#pasos [aria-current="step"]')?.scrollIntoView({ block: 'nearest' });
}

// Aviso de lo que falta en el paso actual (se actualiza al guardar)
function pintarFaltan() {
  const caja = $('#faltan-aca'); if (!caja) return;
  const faltan = (S.faltan || []).filter((x) => x.paso === pasoActual?.id);
  caja.replaceChildren(...(faltan.length ? [el('div', { class: 'tarjeta faltan' }, 'Faltan datos:', el('ul', {}, faltan.map((x) => el('li', {}, x.etiqueta))))] : []));
}

// README (ronda 85): el precio del complemento en el renglón del interruptor (verde, a la derecha). La Save The Date
// tiene varios precios: «desde» y el más bajo de las opciones del paso
function precioComplemento(p) {
  if (!p.complemento || !S.plan?.preciosExtras || S.empresa) return null; // README (ronda 87): sin precios en eventos de empresa · (ronda 106): también en simples, STD web y a medida
  const pr = S.plan.preciosExtras;
  const num = (x) => Number(String(x || '').replace(/[^\d,.]/g, '').replace(/\.(?=\d{3}\b)/g, '').replace(',', '.')) || 0;
  let claves = { idiomaAdicional: ['idioma'], agradecimiento: ['agradecimiento'], diseno: ['diseno'] }[p.id];
  if (p.id === 'std') claves = [...new Set(p.campos.flatMap((c) => (c.valores || []).map((o) => o.extra)).filter((x) => x && pr[x] != null))];
  if (!claves?.length) return null;
  const orden = claves.map((k) => [k, num(pr[k])]).sort((a, b) => a[1] - b[1]);
  const [k, n] = orden[0];
  const txt = n ? String(pr[k]).replace(/^\+/, '') : 'Incluida';
  return el('span', { class: 'precio-comp' }, claves.length > 1 && n ? el('small', {}, 'desde') : null, txt);
}
function dibujarPaso() {
  espejos = [];
  const p = pasoActual;
  const f = $('#formulario');
  const i = S.esquema.pasos.indexOf(p);
  const anterior = S.esquema.pasos[i - 1], siguiente = S.esquema.pasos[i + 1];
  const activo = p.sinInterruptor || pasoActivo(p);
  const apagar = !p.obligatoria && !p.sinInterruptor && (p.seccion || p.interruptor) ? interruptorPaso(p) : null;
  const plegar = el('button', { type: 'button', class: 'btn-redondo chico solo-escritorio', id: 'btn-plegar', 'aria-label': 'Achicar el panel', title: 'Achicar el panel (vista previa más grande)', onclick: () => plegarEditor(true) },
    el('span', { html: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>' }));
  const ayudaSeccion = p.ayudaSeccion ? el('p', { class: 'ayuda ayuda-seccion' }, p.ayudaSeccion) : null;
  const bloq = compBloqueado(p);
  const apagada = !activo ? (bloq ? el('div', { class: 'tarjeta nota apagada-aviso' }, `${NOMBRE_COMP[p.id]} es un complemento: Escríbenos para solicitarlo.`, ' ', linkContacto(p))
    : el('div', { class: 'tarjeta nota apagada-aviso' }, S.empresa && p.complemento ? `${p.titulo} es un complemento: al prenderlo se usa 1 crédito de complemento al publicar (te quedan ${saldoComp(p)}).` : p.complemento ? `${p.titulo} es un complemento: al prenderlo se suma al total.` : 'Esta sección está apagada: no se ve en la invitación.', ' ',
      el('button', { type: 'button', class: 'btn btn-chico', onclick: () => prenderPaso(p, true), html: `${icono('prender', 15)}<span>Prender</span>` }))) : null;
  const motivo = p.fijoSi && cumple(p.fijoSi) ? el('p', { class: 'motivo' }, p.motivo) : null;
  // Campos "siempre": se editan aunque la sección esté apagada (p. ej. quién puede ver la invitación)
  const siempre = p.campos.filter((c) => c.siempre);
  const arriba = siempre.length ? el('div', { class: 'tarjeta' }, siempre.map((c) => campo(c, leer(datos, c.id), (v, op) => cambio(c.id, v, op)))) : null;
  const cuerpo = el('div', { class: `tarjeta${activo ? '' : ' atenuada'}` }, p.campos.filter((c) => !c.siempre).map((c) => campo(c, leer(datos, c.id), (v, op) => cambio(c.id, v, op))));
  // README (ronda 175): lo de cada opción de la Save The Date va dentro de su oblea (los campos de su mismo grupo, que siguen)
  cuerpo.querySelectorAll(':scope > .campo.oblea').forEach((ob) => {
    const dest = ob.querySelector('.oblea-cuerpo');
    for (let n = ob.nextElementSibling; n && !n.classList.contains('oblea') && n.dataset.grupo === ob.dataset.grupo;) { const sig = n.nextElementSibling; dest.append(n); n = sig; }
  });
  // Apagada: no se puede editar ni subir nada hasta prenderla
  if (!activo) { cuerpo.inert = true; cuerpo.setAttribute('aria-disabled', 'true'); }
  f.replaceChildren(...[
    el('div', { class: 'paso-titulo' }, el('div', { class: 'paso-acciones' }, bloq && !esClienteEmp() ? linkContacto(p) : apagar && !esClienteEmp() ? el('span', { class: 'mostrar' }, apagar, el('span', { class: 'lado' }, p.complemento ? 'Agregar' : T('Mostrar en la invitación'))) : null, precioComplemento(p), plegar),
      el('h1', {}, el('span', { class: 'ico-titulo', html: icono(p.id, 22) }), p.titulo, insigniasPaso(p))),
    ayudaSeccion, motivo, banderaGuardar(), arriba, apagada,
    el('div', { id: 'faltan-aca' }),
    cuerpo,
    el('div', { class: 'navegar solo-escritorio' },
      anterior ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => irA(anterior.id) }, el('small', {}, '← Anterior'), el('span', {}, anterior.titulo)) : el('span'),
      siguiente ? el('button', { type: 'button', class: 'btn siguiente', onclick: () => irA(siguiente.id) }, el('small', {}, 'Siguiente →'), el('span', {}, siguiente.titulo))
        : el('button', { type: 'button', class: 'btn siguiente', onclick: publicar }, el('small', {}, 'Listo'), el('span', {}, textoPublicar()[0]))),
  ].filter(Boolean));
  pintarFaltan();
}

// Borrador sin cuenta: invitar a guardarlo con Google (o con el mail) para no perderlo
// README (ronda 83): «Guardar mi invitación»: sin cuenta, se pide el mail en cualquier paso (con la opción de recibir
// novedades, sin marcar) y llega el link para volver desde cualquier dispositivo. «Ahora no» la esconde 3 días.
function banderaGuardar() {
  if (S.usuario || S.volvio?.contacto || S.evento.paquete !== 'borrador' || S.evento.estado === 'publicado' || S.empresa) return null;
  try { if (Date.now() - Number(localStorage.getItem(`ai-guardar-${id}`) || 0) < 3 * 86400000) return null; } catch { /* sin almacenamiento */ }
  const siguiente = `${location.pathname}?vincular=1${location.hash}`;
  const mail = el('input', { type: 'email', required: true, autocomplete: 'email', placeholder: 'email@gmail.com', 'aria-label': 'Mail' });
  const promos = el('input', { type: 'checkbox' });
  let caja;
  const enviar = async (e) => {
    e.preventDefault();
    const b = caja.querySelector('button[type=submit]'); b.disabled = true;
    try {
      const r = await api('/contacto', { method: 'POST', body: JSON.stringify({ email: mail.value, promos: promos.checked, idioma: window.AI_REGIONAL?.clave?.() || 'es' }) });
      S.volvio = { ...(S.volvio || {}), contacto: true };
      caja.replaceChildren(el('p', { class: 'guardada' }, '✓ ', el('span', {}, 'Invitación guardada. Llegó un mail a'), ` ${r.contacto.email} `, el('span', {}, 'con el link para volver cuando se quiera.')));
    } catch (err) { aviso(err.message, true); b.disabled = false; }
  };
  caja = el('form', { class: 'tarjeta guardar-cuenta', onsubmit: enviar },
    el('p', { class: 'guardar-titulo' }, el('strong', {}, 'Guardar mi invitación')),
    el('p', {}, 'Para no perder lo cargado y seguir desde cualquier celular o computadora, dejar un mail: llega el link para volver.'),
    el('div', { class: 'guardar-fila' }, mail, el('button', { type: 'submit', class: 'btn' }, 'Guardar')),
    el('label', { class: 'guardar-promos' }, promos, el('span', {}, 'Quiero recibir novedades y descuentos de Amo Invitar!')),
    el('div', { class: 'botones' },
      el('a', { class: 'btn-link chico', href: `/auth/google?siguiente=${encodeURIComponent(siguiente)}` }, 'O guardarla en una cuenta con Google'),
      el('button', { type: 'button', class: 'btn-link chico', onclick: () => { try { localStorage.setItem(`ai-guardar-${id}`, String(Date.now())); } catch { /* nada */ } caja.remove(); } }, 'Ahora no')));
  return caja;
}

// README (ronda 83): al volver al panel después de unos días sin terminarla, un aviso para ofrecer ayuda por WhatsApp
function ayudaAlVolver() {
  const wa = whatsapp();
  if (!wa || S.evento.estado === 'publicado' || (S.volvio?.dias || 0) < 2) return;
  try { if (sessionStorage.getItem(`ai-volvio-${id}`)) return; sessionStorage.setItem(`ai-volvio-${id}`, '1'); } catch { /* nada */ }
  const caja = el('div', { class: 'aviso-volvio', role: 'status' },
    el('p', {}, el('strong', {}, '¡Qué bueno verlos de nuevo!'), ' ', el('span', {}, 'Todo lo cargado sigue guardado. ¿Les ayudamos a terminarla? Con cualquier duda de diseño, textos o fotos, escribirnos y la terminamos juntos.')),
    el('div', { class: 'botones' },
      el('a', { class: 'btn btn-wa btn-chico', href: wa, target: '_blank', rel: 'noopener', html: `${ICONO_WA}<span>Escribir por WhatsApp</span>` }),
      el('button', { type: 'button', class: 'btn-link chico', onclick: () => caja.remove() }, 'Cerrar')));
  $('#formulario').before(caja);
}

// README (ronda 187): mucha gente no paga porque cree que después no podrá cambiar la invitación. Al volver a entrar a un borrador
// sin pagar, un aviso flotante lo aclara. Se cierra solo cuando da tiempo a leerlo (se pausa si lo tocan) o con «Entendido», y
// vuelve a aparecer como mucho cada 3 días en ese navegador. La primera visita no lo muestra.
function avisoBorrador() {
  if (S.empresa || S.esquema?.suelta || S.evento.estado === 'publicado' || S.evento.paquete !== 'borrador' || S.usuario?.admin) return;
  const k = `ai-aviso-borrador-${id}`, vio = `ai-panel-visto-${id}`;
  try {
    const visto = localStorage.getItem(vio);
    if (!visto) { localStorage.setItem(vio, String(Date.now())); if (!((S.volvio?.dias || 0) >= 1)) return; }
    if (Date.now() - Number(localStorage.getItem(k) || 0) < 3 * 86400000) return;
    localStorage.setItem(k, String(Date.now()));
  } catch { return; }
  const MS = 14000;
  const barra = el('i', { class: 'ab-barra' });
  const cerrar = () => { caja.classList.add('saliendo'); setTimeout(() => caja.remove(), 300); };
  const caja = el('div', { class: 'aviso-borrador', role: 'status' },
    el('strong', {}, tr('Tu invitación sigue en borrador')),
    el('p', {}, tr('¿Sabías que puedes activarla hoy mismo, aunque te falten datos, y seguir completándola después? Los datos y los textos se pueden cambiar hasta el día del evento.')),
    el('div', { class: 'botones' },
      el('button', { type: 'button', class: 'btn-link chico', onclick: () => { cerrar(); $('#btn-publicar')?.click(); } }, tr('Activar ahora')),
      el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: cerrar }, tr('Entendido'))),
    barra);
  let resta = MS, desde = 0, t = null;
  const correr = () => { desde = Date.now(); barra.style.transition = `transform ${resta}ms linear`; barra.style.transform = 'scaleX(0)'; t = setTimeout(cerrar, resta); };
  const pausar = () => { clearTimeout(t); resta = Math.max(1500, resta - (Date.now() - desde)); barra.style.transition = 'none'; barra.style.transform = `scaleX(${resta / MS})`; };
  caja.addEventListener('pointerenter', pausar); caja.addEventListener('pointerleave', correr);
  caja.addEventListener('touchstart', () => { pausar(); setTimeout(correr, 4000); }, { passive: true });
  setTimeout(() => { document.body.append(caja); requestAnimationFrame(() => requestAnimationFrame(correr)); }, 1800);
}

// ── Plan y precio ─────────────────────────────────────────────────────
function pintarPlan() {
  // README (ronda 35): evento de una empresa profesional: se publica con un crédito (no hay precio ni planes que mostrar)
  if (S.empresa) {
    $('#plan-mini').hidden = true;
    const caja = $('#caja-plan');
    if (S.empresa.limpio) { caja.hidden = true; pintarMedida(); return; }
    caja.hidden = false;
    caja.replaceChildren(el('span', { class: 'plan-resumen' }, el('span', {}, 'Publicar usa ', el('strong', {}, '1 crédito'), S.empresa.credito ? ' (ya usado)' : '')));
    pintarMedida(); return;
  }
  const pl = S.plan;
  if (!pl) { $('#caja-plan').hidden = true; $('#plan-mini').hidden = true; return; }
  // README (ronda 113): ya pagada, solo el nombre del plan; si después suma algo pago, lo que resta pagar
  const yaPago = !!pl.pagado && !pl.activar;
  const precioBarra = () => (!yaPago ? precioConPromo(pl) : pl.aPagar?.eur ? [el('span', { class: 'precio-resta' }, tr('Falta pagar {precio}', { precio: pl.aPagar.texto }))] : []);
  const extra = !yaPago && pl.complementos.length ? ` + ${pl.complementos.length} complemento${pl.complementos.length > 1 ? 's' : ''}` : '';
  const cambiarPlan = pl.gratisPosible && !pl.pagado
    ? el('button', { type: 'button', class: 'btn-link chico', onclick: () => pasarAGratis(pl.plan !== 'gratis') }, pl.plan === 'gratis' ? 'Ver planes pagos' : 'Pasar a plan gratis') : null;
  $('#caja-plan').replaceChildren(...[el('button', { type: 'button', class: 'plan-resumen', onclick: () => mostrarResumen(false) },
    el('span', {}, pl.producto ? '' : el('span', { class: 'plan-rotulo' }, 'Plan: '), el('strong', {}, pl.nombre), ' ', ...precioBarra()), extra ? el('small', {}, extra) : null), cambiarPlan].filter(Boolean));
  $('#plan-mini').replaceChildren(...[el('span', {}, pl.producto ? '' : 'Plan: ', el('strong', {}, pl.nombre), ' ', ...precioBarra()), extra ? el('small', {}, extra) : null].filter(Boolean));
  $('#plan-mini').onclick = () => mostrarResumen(false);
  document.body.classList.toggle('suelta', !!S.esquema?.suelta);
  pintarMedida(); if (typeof pintarPublicar === "function" && S.evento) pintarPublicar();
  pintarBarraPago();
  // README (ronda 86): ya hay otra invitación gratis activa del mismo cliente: esta va con un plan (se avisa una vez)
  if (pl.otraGratis && !pintarPlan.avisoGratis) { pintarPlan.avisoGratis = true; aviso('Ya tienes una invitación gratis activa: se puede tener una sola. Esta invitación va con un plan (Basic o superior).'); }
}
// README (ronda 28): diseño a medida. Se completa, se envía al equipo, el equipo lo aprueba y recién ahí se paga
function pintarMedida() {
  const md = S.plan?.medida;
  let caja = $('#aviso-medida');
  if (!md) { caja?.remove(); document.body.classList.remove('edicion-oculta'); return; }
  if (!caja) { caja = el('div', { id: 'aviso-medida', class: 'aviso-medida' }); $('#formulario').before(caja); }
  const pagado = !!S.plan.pagado;
  const enviar = async (b) => {
    b.disabled = true; clearTimeout(guardarTimer); await guardar();
    try { await api('/enviarMedida', { method: 'POST', body: '{}' }); await recargar(); aviso('¡Enviado al equipo de diseño!'); }
    catch (e) {
      b.disabled = false;
      const f = e.datos?.faltan || [];
      aviso(f.length ? `${tr('Antes de enviarlo, completa:')} ${f.map((x) => tr(x.etiqueta)).join(', ')}` : e.message, true);
      if (f[0]?.paso) irA(f[0].paso);
    }
  };
  const listo = async (b) => { b.disabled = true; try { await api('/medidaLista', { method: 'POST', body: '{}' }); await recargar(); aviso('Listo: el cliente puede volver a editar'); } catch (e) { b.disabled = false; aviso(e.message, true); } };
  const aprobar = async (b) => {
    if (!confirm('¿Aprobar el proyecto? Al cliente le llega un mail para que complete el pago.')) return;
    b.disabled = true; try { await api('/aprobarMedida', { method: 'POST', body: '{}' }); await recargar(); aviso('Proyecto aprobado: se avisó al cliente'); } catch (e) { b.disabled = false; aviso(e.message, true); }
  };
  // README (ronda 92): la tarjeta Save The Date a medida suelta se entrega aquí (imágenes); la web a medida suelta, con su link
  const tarjetaSuelta = S.esquema?.producto === 'std-tarjeta-medida', webSuelta = S.esquema?.producto === 'std-web-medida';
  // README (ronda 93): enviado → solo este mensaje (sin los pasos ni los campos) hasta que la administración lo reabra
  const oculta = !!S.esquema?.edicionOculta && !S.usuario?.admin;
  document.body.classList.toggle('edicion-oculta', oculta);
  const abierta = !!datos.medida?.abierta;
  const contacto = md.listo && !abierta ? el('p', {}, contactoCambios(tr('mi diseño a medida'))) : null;
  const fila = pagado && md.listo && tarjetaSuelta ? [el('strong', {}, '¡Tu tarjeta Save The Date está lista!'), ' Descárgala o compártela todas las veces que quieras.']
    : pagado && md.listo && webSuelta ? [el('strong', {}, '¡Tu Save The Date web está lista!'), ' Su link: ', el('a', { href: `${location.origin}/std/${S.evento.id}`, target: '_blank', rel: 'noopener' }, `${location.origin}/std/${S.evento.id}`)]
    : md.listo && abierta ? [el('strong', {}, '¡Tu diseño está listo!'), ' Ya puedes revisar y completar el contenido.']
    : md.listo ? [el('strong', {}, '¡Tu diseño está listo!'), ' Ya puedes revisar y completar el contenido. Las ideas del diseño quedan fijas: para cambiar algo del diseño, contáctanos.']
    : pagado && md.aprobado ? [el('strong', {}, '✓ Proyecto aprobado y pago recibido.'), ' El equipo de diseño ya está trabajando en tu diseño: te avisaremos cuando esté listo.',
      S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-chico', onclick: (e) => listo(e.currentTarget) }, 'Diseño listo (administración)') : null]
    : md.aprobado ? [el('strong', {}, '✓ Tu proyecto fue aprobado por el equipo de diseño.'), ' Completa el pago para que comencemos a crear tu diseño. ',
      el('button', { type: 'button', class: 'btn btn-chico', onclick: () => mostrarResumen(true) }, 'Completar el pago')]
      : md.enviado ? [el('strong', {}, 'Recibimos tu idea: está esperando la aprobación del equipo de diseño.'), ' Te avisaremos por email. Mientras tanto, la personalización queda en pausa y no se puede modificar.',
        S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-chico', onclick: (e) => aprobar(e.currentTarget) }, 'Aprobar proyecto (administración)') : null]
        : ['Cuando completes lo obligatorio (*) de "Ideas para el diseño", envíalo al equipo de diseño. ',
          el('button', { type: 'button', class: 'btn btn-chico', onclick: (e) => enviar(e.currentTarget) }, 'Enviar al equipo de diseño')];
  caja.replaceChildren(...[el('p', {}, ...fila.filter(Boolean)), tarjetaSuelta && pagado ? entregaTarjetaMedida(datos.medida || {}, 'medida') : null, contacto,
    md.enviado && S.usuario?.admin ? el('p', {}, botonEdicionAdmin('medida', abierta)) : null].filter(Boolean));
  if (webSuelta && pagado && !md.listo && S.usuario?.admin) caja.append(el('p', {}, el('a', { class: 'btn btn-chico', href: `/admin/diseno.html?id=${S.evento.id}`, target: '_blank', rel: 'noopener' }, 'Diseño propio de la web (administración)')));
}
// README (ronda 85): barra de pago en Administración (como la del editor en el celular): el plan y lo agregado que falta
// pagar, con el botón para pagar. Si no se debe nada, no se ve.
function pintarBarraPago() {
  const b = $('#barra-pago'); if (!b) return;
  const pl = S.plan;
  const debe = !!pl && !pl.producto && !S.esquema?.suelta && !S.empresa && (pl.activar || (pl.aPagar?.eur || 0) > 0);
  b.hidden = !debe;
  document.body.classList.toggle('con-barra-pago', debe);
  // README (ronda 139): el mismo botón en la barra de abajo del editor en el celular; con promo, el precio con descuento
  const mini = $('#btn-pagar-mini');
  const total = pl?.promo?.total || pl?.aPagar?.texto;
  const textoBoton = () => (pl.aPagar?.eur ? [el('span', {}, 'Pagar'), ` ${total}`] : [el('span', {}, 'Activar')]);
  if (mini) { mini.hidden = !debe; document.body.classList.toggle('con-pagar-mini', debe); if (debe) { mini.replaceChildren(...textoBoton()); mini.onclick = () => mostrarResumen(true); } }
  // Con el botón, a la izquierda el plan (y lo agregado) con el precio anterior tachado; el precio va en el botón
  if (debe && $('#plan-mini')) {
    const sinPagar = pl.complementos.filter((x) => !x.pagado);
    // README (ronda 142): la misma barra en Editar y en Administración (celular); el aviso rojo solo se ve en Administración
    $('#plan-mini').replaceChildren(el('small', { class: 'bp-aviso' }, pl.activar ? 'Falta activar la invitación' : 'Falta pagar lo agregado'),
      el('span', {}, pl.activar || pl.aPagar?.eurPlan ? ['Plan: ', el('strong', {}, pl.nombre)] : [], pl.promo?.total ? [' ', el('s', { class: 'tachado' }, pl.aPagar.texto)] : []),
      ...(sinPagar.length ? [el('small', {}, `+ ${sinPagar.length} complemento${sinPagar.length > 1 ? 's' : ''}`)] : []));
  }
  if (!debe) return;
  const sinPagar = pl.complementos.filter((x) => !x.pagado);
  const partes = [...(pl.activar || pl.aPagar?.eurPlan ? [el('span', {}, 'Plan ', el('strong', {}, pl.nombre))] : []), ...sinPagar.map((x) => el('span', {}, x.nombre))];
  b.replaceChildren(
    el('div', { class: 'bp-txt' }, el('small', { class: 'bp-aviso' }, pl.activar ? 'Falta activar la invitación' : 'Falta pagar lo agregado'), el('span', { class: 'bp-detalle' }, ...partes.flatMap((x, i) => (i ? [' + ', x] : [x])),
      pl.promo?.total ? [' ', el('s', { class: 'tachado' }, pl.aPagar.texto)] : [])),
    el('button', { type: 'button', class: 'btn', onclick: () => mostrarResumen(true) }, ...textoBoton()));
}
async function pasarAGratis(gratis) {
  if (gratis && !confirm('En el plan gratis se apagan la galería, la cuenta regresiva y las secciones Premium y Deluxe. ¿Seguir?')) return;
  clearTimeout(guardarTimer); await guardar();
  try { await api('/gratis', { method: 'POST', body: JSON.stringify({ gratis }) }); await recargar(); aviso(gratis ? 'Listo: plan gratis' : 'Listo: se pueden sumar secciones'); } catch (e) { aviso(e.message, true); }
}
async function recargar() {
  S = await api(); datos = S.datos || {};
  window.AI_REGIONAL?.activar(S.clave); // README (ronda 40): textos del panel en la variante del español del país
  aplicarDefectos(); pintarPlan(); pintarModelo(); irA(pasoActual?.id); refrescarPrevia();
}

// ── Modelo ────────────────────────────────────────────────────────────
function pintarModelo() {
  const actual = (S.modelos || []).find((m) => m.id === S.evento.modelo);
  const caja = $('#selector-modelo');
  const movil = $('#modelo-movil');
  // README (ronda 89): con diseño a medida (todavía sin enviar al equipo) se puede volver a un modelo de catálogo
  if (!actual && S.evento.producto === 'a-medida' && (S.modelos || []).length && !S.plan?.medida?.enviado && !esClienteEmp()) {
    caja.hidden = false; movil.hidden = false;
    caja.replaceChildren(el('button', { type: 'button', class: 'btn-modelo', onclick: elegirModelo }, el('span', { class: 'btn-modelo-txt' }, el('strong', {}, 'Diseño a medida'), el('small', { class: 'btn-modelo-tipo' }, S.evento.tipoNombre || '')), el('small', {}, 'cambiar ▾')));
    movil.replaceChildren(el('span', {}, 'Diseño a medida'), ' - ', el('button', { type: 'button', class: 'btn-link', onclick: elegirModelo }, 'Cambiar'));
    return;
  }
  // README (ronda 30): la tarjeta Save The Date suelta elige su diseño en la grilla del paso, no arriba
  if (!actual || S.evento.producto === 'std-tarjeta') { caja.hidden = true; movil.hidden = true; return; }
  const tipo = S.evento.tipoNombre || '';
  // Escritorio: el modelo y, chico, el tipo de evento
  // README (ronda 47): ya publicada, el modelo queda fijo: solo se muestra su nombre (sin «cambiar»)
  // README (ronda 56): el administrador de Amo Invitar! sí puede cambiarlo (lo pide el cliente y corresponde)
  // README (ronda 87): el cliente final de un profesional no cambia el modelo (lo elige el profesional)
  if ((S.evento.estado && S.evento.estado !== 'borrador' && !S.esquema?.admin) || esClienteEmp()) {
    caja.replaceChildren(el('div', { class: 'btn-modelo fijo', title: 'El modelo se elige antes de publicar' }, el('span', { class: 'btn-modelo-txt' }, el('strong', {}, actual.nombre), tipo ? el('small', { class: 'btn-modelo-tipo' }, tipo) : null)));
    movil.hidden = false;
    movil.replaceChildren(el('span', {}, actual.nombre), ' ', tipo ? el('span', {}, tipo) : '');
    return;
  }
  caja.replaceChildren(el('button', { type: 'button', class: 'btn-modelo', onclick: elegirModelo },
    el('span', { class: 'btn-modelo-txt' }, el('strong', {}, actual.nombre), tipo ? el('small', { class: 'btn-modelo-tipo' }, tipo) : null), el('small', {}, 'cambiar ▾')));
  // Celular: debajo de "Paso 1 de 26" → "Rockabilly Boda - Cambiar"
  movil.hidden = false;
  movil.replaceChildren(el('span', {}, actual.nombre), ' ', tipo ? el('span', {}, tipo) : '', ' - ', el('button', { type: 'button', class: 'btn-link', onclick: elegirModelo }, 'Cambiar'));
}
function elegirModelo() {
  // Toda la tarjeta (imagen, nombre y botón) elige el modelo
  const usar = async (m) => {
    if (m.id === S.evento.modelo) return;
    try {
      const invitacion = S.evento.producto === 'invitacion';
      clearTimeout(guardarTimer); await guardar(); await api('/modelo', { method: 'POST', body: JSON.stringify({ modelo: m.id }) }); cerrarModal();
      // README (ronda 136): una invitación de catálogo que pasa a diseño a medida (o corporativa) sigue en la página de pasos
      if (m.id === 'a-medida' && invitacion && !S.empresa) { location.href = `/medida/${id}${location.search}`; return; }
      await recargar(); aviso(`Ahora con ${m.nombre}`);
      // README (ronda 29): al pasar a diseño a medida, directo a "Ideas para el diseño" (así no se lo pierde)
      if (m.id === 'a-medida' && S.esquema.pasos.some((p) => p.id === 'brief')) irA('brief');
    } catch (e) { aviso(e.message, true); }
  };
  abrirModal('Cambiar de modelo', el('div', { class: 'modelos-grilla' }, (S.modelos || []).map((m) => el('div', { class: `modelo-opcion${m.id === S.evento.modelo ? ' actual' : ''}`, role: 'button', tabindex: '0',
      onclick: () => usar(m), onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); usar(m); } } },
    el('img', { src: `/modelos/${m.id}/tienda-${m.tipo || S.evento.tipo}.jpg`, alt: '', loading: 'lazy', onerror: (e) => { if (e.target.dataset.f) return; e.target.dataset.f = 1; e.target.src = `/modelos/${m.id}/miniatura.jpg`; } }), el('strong', {}, m.nombre),
    m.tipo && m.tipo !== S.evento.tipo ? el('small', {}, m.tipoNombre) : null, m.gratis && !S.empresa ? el('small', {}, 'También en plan gratis') : null,
    m.id === S.evento.modelo ? el('span', { class: 'chip' }, 'En uso') : el('span', { class: 'btn btn-chico' }, 'Usar este'))),
    // README (ronda 28): el diseño a medida, con su precio
    // README (ronda 89): en eventos de profesionales el diseño a medida se pide (WhatsApp), sin precio: lo autoriza Amo Invitar
    S.aMedida ? el('div', { class: 'modelo-opcion a-medida', role: 'button', tabindex: '0', onclick: () => (S.empresa ? solicitarMedida() : usar({ id: 'a-medida', nombre: 'Diseño a medida' })),
      onkeydown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); if (S.empresa) solicitarMedida(); else usar({ id: 'a-medida', nombre: 'Diseño a medida' }); } } },
    // README (ronda 29): con la imagen del diseño a medida (la de la Save The Date en las tarjetas y la web)
    el('img', { class: 'a-medida-img', alt: '', loading: 'lazy', src: !S.aMedida.std ? '/comun/img/modelo-a-medida.webp' : S.evento.producto === 'std-web' ? '/comun/img/std-medida-web.webp' : '/comun/img/std-medida-tarjeta.jpg' }), el('strong', {}, S.aMedida.empresarial ? 'Diseño para empresas' : 'Diseño a medida'),
    S.empresa ? null : el('small', {}, `${tr('Creado para ti')} · ${S.aMedida.precio}`), el('span', { class: 'btn btn-chico' }, S.empresa ? 'Solicitar' : 'Elegir')) : null),
  // README (ronda 89): para los profesionales, «aquí» lleva a su muestrario de modelos
  S.empresa?.id ? el('p', { class: 'ayuda' }, 'Lo cargado se mantiene: cambia solo el diseño. Más modelos ', el('a', { href: `/muestrario/${S.empresa.id}`, target: '_blank' }, 'aquí'), '.')
    : el('p', { class: 'ayuda' }, 'Lo cargado se mantiene: cambia solo el diseño. Más modelos en ', el('a', { href: '/crear-invitacion', target: '_blank' }, 'la web'), '.'));
  // El foco en el modelo que está en uso, no al principio de la lista
  requestAnimationFrame(() => document.querySelector('.modelo-opcion.actual')?.scrollIntoView({ block: 'center' }));
}

// README (ronda 89): el profesional pide el diseño a medida a Amo Invitar (no lo activa solo)
function solicitarMedida() {
  const wa = S.ayuda?.whatsapp, txt = tr('Quiero contratar un extra · Empresa: {empresa} · Diseño a medida para la invitación {id}', { empresa: S.empresa?.nombre || '', id: S.evento.id });
  abrirWa(wa ? `https://wa.me/${wa}?text=${encodeURIComponent(txt)}` : `mailto:hola@amoinvitar.com?subject=${encodeURIComponent(txt)}`);
}

// ── README (ronda 162): pedidos de cambio (link, nombres, fechas) ─────────────────────────────────────────────────
// Lo que queda fijo al publicar se pide desde acá con el motivo; el equipo lo aplica o lo rechaza y avisa por mail.
const ESTADO_CAMBIO = { abierto: 'Pendiente de revisión', aplicado: 'Aplicado', rechazado: 'No aplicado' };
const cambioPendiente = () => (S.cambios || []).find((x) => x.estado === 'abierto');
const valorFijo = (idc) => String((idc === 'slug' ? S.evento.slug : leer(datos, idc)) ?? '');
function botonCambio(c) {
  const p = cambioPendiente();
  if (p?.cambios?.[c.id]) return el('span', { class: 'cambio-pedido' }, `${tr('Cambio pedido: «{x}»', { x: p.cambios[c.id].a || '—' })} · ${tr(ESTADO_CAMBIO.abierto)} `, el('button', { type: 'button', class: 'btn-link', onclick: () => abrirPedidoCambio(c.id) }, 'Ver'));
  return el('button', { type: 'button', class: 'btn-link', onclick: () => abrirPedidoCambio(c.id) }, 'Solicitar cambio');
}
function abrirPedidoCambio(foco) {
  // Los campos fijos de todos los pasos (nombres, fechas, link), con lo que tienen ahora
  const vistos = new Set(), campos = [];
  for (const p of S.esquema?.pasos || []) for (const c of p.campos || []) if (c.pedirCambio && !vistos.has(c.id) && !(/fecha$/.test(c.id) && !valorFijo(c.id))) { vistos.add(c.id); campos.push(c); }
  const fecha = (x) => (x ? x.split('-').reverse().join('/') : '—');
  const ins = {};
  const filas = campos.map((c) => {
    const tipoFecha = /fecha$/.test(c.id);
    const i = el('input', { type: tipoFecha ? 'date' : 'text', value: valorFijo(c.id), maxlength: c.id === 'slug' ? 40 : 60, autocomplete: 'off', spellcheck: 'false' });
    ins[c.id] = i;
    return el('label', { class: 'campo cambio-campo' }, el('span', { class: 'etiqueta' }, c.etiqueta),
      c.id === 'slug' ? el('div', { class: 'slug' }, el('span', {}, `${dominioInv()}/${rutaTipo()}`), i) : i);
  });
  const motivo = el('textarea', { rows: 3, maxlength: 1000, placeholder: tr('Por ejemplo: nos equivocamos en la fecha, el salón cambió el día…') });
  const error = el('p', { class: 'motivo', hidden: true });
  const chips = el('div', { class: 'chips' });
  const historial = (S.cambios || []).length ? el('div', { class: 'cambio-historial' }, el('strong', {}, 'Pedidos anteriores'),
    ...(S.cambios || []).map((x) => el('div', { class: `cambio-item ${x.estado}` },
      el('div', {}, el('b', {}, tr(ESTADO_CAMBIO[x.estado] || x.estado)), ` · ${fecha(String(x.creado || '').slice(0, 10))}`),
      el('div', {}, Object.entries(x.cambios || {}).map(([k, v]) => `${tr((campos.find((c) => c.id === k) || {}).etiqueta || k)}: «${v.de || '—'}» → «${v.a || '—'}»`).join(' · ')),
      x.nota ? el('div', { class: 'cambio-nota' }, `${tr('Respuesta del equipo:')} ${x.nota}`) : null))) : null;
  const enviar = el('button', { type: 'submit', class: 'btn' }, 'Enviar pedido');
  const form = el('form', { class: 'pedido-cambio' },
    el('p', { class: 'ayuda' }, 'Escribe cómo tiene que quedar y por qué. El equipo lo revisa y te avisamos cuando esté listo. Si cambia el link, el anterior sigue funcionando.'),
    cambioPendiente() ? el('p', { class: 'cambio-aviso' }, 'Ya hay un pedido pendiente: si envías otro, reemplaza al anterior.') : null,
    ...filas, chips,
    el('label', { class: 'campo' }, el('span', { class: 'etiqueta requerido' }, 'Motivo del cambio'), motivo), error,
    el('div', { class: 'acciones-modal' }, el('button', { type: 'button', class: 'btn btn-sec', onclick: cerrarModal }, 'Cancelar'), enviar), historial);
  form.addEventListener('submit', async (e) => {
    e.preventDefault(); error.hidden = true; chips.replaceChildren();
    const pedido = {};
    for (const c of campos) { const v = ins[c.id].value.trim(); if (v !== valorFijo(c.id)) pedido[c.id] = v; }
    if (!Object.keys(pedido).length) { error.textContent = tr('Cambia al menos un dato.'); error.hidden = false; return; }
    if (!motivo.value.trim()) { error.textContent = tr('Cuéntanos el motivo del cambio.'); error.hidden = false; motivo.focus(); return; }
    enviar.disabled = true;
    try {
      const r = await api('/cambio', { method: 'POST', body: JSON.stringify({ campos: pedido, motivo: motivo.value.trim() }) });
      S.cambios = r.cambios; cerrarModal(); aviso(tr('Pedido enviado. Te avisamos cuando esté listo.')); dibujarPaso();
    } catch (err) {
      const d = err.datos || {};
      if (d.error === 'slug') {
        error.textContent = tr('Ese link ya está ocupado. Opciones libres:');
        chips.replaceChildren(...(d.alternativas || []).map((x) => el('button', { type: 'button', onclick: () => { ins.slug.value = x; chips.replaceChildren(); error.hidden = true; } }, x)));
      } else error.textContent = tr(err.message);
      error.hidden = false;
    } finally { enviar.disabled = false; }
  });
  abrirModal(tr('Solicitar cambio'), form);
  setTimeout(() => (ins[foco] || motivo).focus(), 50);
}

// ── Ventanas (manual, resumen y pago, modelos) ────────────────────────
function abrirModal(titulo, ...contenido) {
  const m = $('#modal');
  $('#modal-cuerpo').replaceChildren(el('div', { class: 'modal-cabeza' }, el('h2', { id: 'modal-titulo' }, titulo), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrarModal }, '✕')), ...contenido.filter(Boolean));
  if (!m.open) m.showModal();
}
function cerrarModal() { $('#modal').close(); }
$('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) cerrarModal(); });

const whatsapp = () => {
  if (S.empresa?.limpio) return null; // el cliente de una empresa no ve contactos de Amo Invitar!
  const numero = S.marca?.blanca ? String(S.marca.whatsapp || '').replace(/\D/g, '') : S.ayuda?.whatsapp;
  if (!numero) return null;
  // README (ronda 102): en el idioma del panel
  return `https://wa.me/${numero}?text=${encodeURIComponent(`${tr('¡Hola! Necesito ayuda con mi invitación')}${nombresWa()}. ${tr('Código: {id}', { id })}`)}`;
};
const nombresWa = () => { const n = [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & '); return n ? ` (${n})` : ''; };
const ICONO_WA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.3-.2Z"/></svg>';

// Manual de uso corto (el completo está en /ayuda/panel/)
const MANUAL = [
  ['Cómo funciona', 'A la izquierda (o en "Ver todos", en el celular) están los pasos. Cada uno tiene su interruptor: prendido, la sección se ve en la invitación. Lo que se carga se guarda solo y la vista previa se actualiza al instante.'],
  ['Plan y precio', 'El plan sale de las secciones prendidas: Basic, Premium o Deluxe (cada paso tiene su aviso). Las tarjetas (Save The Date y agradecimiento), Cambios de diseño e Idioma adicional son complementos: van al final del menú, en "Complementos". La Save The Date viene incluida en Premium y Deluxe. Una sección apagada no se puede editar hasta prenderla. No se paga nada hasta obtener el link.'],
  ['Fotos y encuadre', 'Después de subir una foto se elige qué parte se ve. En la portada, el punto mueve los recortes del celular y de la computadora a la vez; cada marco se puede mover solo. En el celular, mantener apretado un instante antes de arrastrar.'],
  ['Portada', 'En Premium y Deluxe la invitación se abre desde un sobre lacrado; apagado el "Sobre de apertura", aparece la ventana de bienvenida del diseño. En infantiles, graduaciones y revelación de género hay una segunda línea debajo del nombre (la edad, la clase o la frase).'],
  ['Lugar y fecha', 'Con el link de Google Maps se arma solo el mapa y el botón "¿Cómo llegar?". En Google Maps: buscar el lugar, tocar Compartir y Copiar link. En Hospedaje y Traslado, "Agregar indicaciones" suma un texto que se ve en la ventana antes de la lista.'],
  ['Confirmación e invitados', 'La confirmación se cierra sola en la fecha límite o al llegar al aforo. Con la lista de invitados, cada uno recibe su link personal con su nombre, pases y mesa.'],
  ['Idiomas', 'El idioma principal se elige en "Idioma". Con un idioma adicional, cada invitado ve la invitación en el suyo y puede cambiarlo desde el botón flotante (con la bandera elegida para cada idioma). Los textos se ajustan con "Editar textos en…" y se pueden sumar hasta tres idiomas.'],
  ['Invitados y acceso', 'Una sola pregunta: ¿quién puede entrar? Abierta (cualquiera con el link), Con PIN (uno para todos), Lista de invitados (cada uno con su link personal; solo entran los de la lista) o Lista + PIN (además, cada uno con su PIN). Los dueños la ven siempre con "Ver la invitación" desde Administración; lo que confirmen ahí queda como prueba y se puede borrar.'],
  ['Obtener mi link', 'Al tocar "Obtener mi link" se ve el resumen con lo elegido y el total. Después del pago, la invitación queda online en su link (no se envía nada a los invitados: el link se comparte cuando se quiera) y se puede seguir editando. Después, el botón dice "Guardar cambios".'],
  ['Lista de invitados', 'En "Invitados y acceso" se elige quién puede entrar: Abierta, Con PIN, Lista de invitados o Lista + PIN. Con lista, cada invitado recibe su link personal. Para familias: un solo link y cada integrante confirma por separado. Con el teléfono, el WhatsApp sale directo a su número; los contactos se suman desde la agenda (Android) o con el archivo .vcf (iPhone). Si el invitado vuelve a abrir su link, ve lo que respondió y puede cambiarlo. "Enviar a todos" (en Enviar) y "Recordar a todos" (en Respuestas) abren WhatsApp con el mensaje de cada uno, uno tras otro.'],
  ['Control de acceso', 'El día del evento: cada invitado muestra su pase de entrada (QR) y quien recibe lo escanea con el link del control de acceso, o lo busca por nombre. En Administración → Control de acceso se ve en vivo quién llegó.'], // README (ronda 98): ex Llegadas · (ronda 185): ex Recepción
  ['Administración', 'Resumen con la cuenta regresiva; Enviar (WhatsApp, link, QR o los links personales); Respuestas con filtros, recordatorios y descarga en Excel o PDF (casilla "Solo confirmados"); Mensajes; Canciones (pasarlas a una playlist de Spotify); Mesas (plano del salón con mesas de todas las formas, arrastrar a los invitados, imprimir y el QR "Busca tu mesa" para la entrada); Control de acceso; Álbum de fotos; Accesos (la pareja y hasta 3 administradores, cada uno con su mail). En Enviar se ve quién abrió su link y quién no.'],
];
function mostrarManual() {
  const wa = whatsapp();
  abrirModal('Ayuda',
    el('div', { class: 'manual' }, MANUAL.filter(([t]) => !S.empresa || !['Plan y precio', 'Obtener mi link'].includes(t)).map(([t, x], i) => el('details', { open: i === 0 }, el('summary', {}, t), el('p', {}, x)))),
    S.empresa?.limpio ? null : el('p', {}, el('a', { href: '/ayuda/panel/', target: '_blank', rel: 'noopener' }, 'Ver el manual completo →')),
    S.empresa?.limpio ? null : el('div', { class: 'botones-ayuda' },
      wa ? el('a', { class: 'btn btn-wa', href: wa, target: '_blank', rel: 'noopener', html: `${ICONO_WA}<span>Solicitar asistencia personalizada</span>` }) : null,
      el('a', { class: 'btn btn-sec', href: 'https://amoinvitar.com/contacto.html', target: '_blank', rel: 'noopener' }, '✉ Escribir por mail')));
}
$('#btn-manual').addEventListener('click', mostrarManual);
function botonAyuda() {
  const wa = whatsapp(); const b = $('#btn-ayuda');
  if (!wa) return;
  b.href = wa; b.hidden = false; b.innerHTML = `<span class="texto">Asistencia</span>${ICONO_WA}`;
  b.title = 'Asistencia: escríbenos por WhatsApp y te ayudamos con tu invitación';
}

// README (ronda 30): tooltips en todos los botones y enlaces del panel (los fijos por su id y los que se arman en el
// momento por su texto). El que ya trae su propio title lo conserva.
const TOOLTIPS_ID = {
  'btn-volver': 'Volver a Mi cuenta', marca: 'Ir a la página de Amo Invitar!', 'btn-manual': 'Ayuda: cómo usar el panel, paso a paso',
  'btn-ojo': 'Ver cómo queda tu invitación', 'btn-completa': 'Ver la vista previa en pantalla completa', 'btn-publicar': 'Revisar el resumen y obtener el link de tu invitación',
  'btn-publicar-2': 'Revisar el resumen y obtener el link de tu invitación', 'btn-editar': 'Volver a editar la invitación', 'btn-hoja': 'Agrandar o achicar el panel',
  'btn-ver-pasos': 'Ver todas las secciones de la invitación', 'btn-desplegar': 'Abrir el panel de edición', 'btn-anterior': 'Ir a la sección anterior',
  'btn-siguiente': 'Ir a la sección siguiente', 'plan-mini': 'Ver el resumen de tu plan y lo que falta pagar',
};
const TOOLTIPS_TEXTO = [
  [/^Editar invitación$/, 'Cargar y cambiar los datos, fotos y secciones de la invitación'],
  [/^Administración$/, 'Enviar la invitación y ver respuestas, mensajes, mesas y más'],
  [/^Mi cuenta$/, 'Ver tu cuenta, tus invitaciones y borradores'],
  [/^cambiar/i, 'Cambiar el modelo de la invitación (lo cargado se mantiene)'],
  [/^Usar este$/, 'Pasar la invitación a este modelo'], [/^Elegir$/, 'Elegir esta opción'],
  [/Generar|Descargar/i, 'Crear la tarjeta lista para descargar o compartir'],
  [/^Enviar al equipo/, 'Mandar tu idea al equipo de diseño para que la evalúe'],
  [/^Activar|^ACTIVAR/, 'Activar esta opción'], [/^Cambiar de diseño$/, 'Volver a ver todos los diseños para elegir otro'],
  [/^Copiar/, 'Copiar al portapapeles'], [/WhatsApp/, 'Abrir WhatsApp con el mensaje listo'], [/^Ver$|^Ver /, 'Abrir en una pestaña nueva'],
  [/^Plan|^Save The Date|^Tarjeta|^STD|^Invitación/, 'Ver el resumen de tu plan y lo que falta pagar'],
  [/^✕$|^Cerrar$/, 'Cerrar'], [/^↶/, 'Deshacer el último cambio'], [/^↷/, 'Rehacer'], [/Original/, 'Volver a la tarjeta original del diseño'],
  [/^Guardar con Google/, 'Guardar la invitación en tu cuenta con Google'], [/^Con mi mail/, 'Guardar la invitación en tu cuenta con tu mail'],
];
function ponerTooltips(raiz = document) {
  raiz.querySelectorAll('button:not([title]), a:not([title]), [role="button"]:not([title]), input[role="switch"]:not([title])').forEach((x) => {
    const id = x.id && TOOLTIPS_ID[x.id];
    const texto = (x.getAttribute('aria-label') || x.textContent || '').replace(/\s+/g, ' ').trim();
    const t = id || TOOLTIPS_TEXTO.find(([re]) => re.test(texto))?.[1] || texto;
    if (t) x.title = t.length > 90 ? `${t.slice(0, 87)}…` : t;
  });
}
new MutationObserver(() => { clearTimeout(ponerTooltips.t); ponerTooltips.t = setTimeout(() => ponerTooltips(), 120); }).observe(document.body, { childList: true, subtree: true });
ponerTooltips();

// Resumen: secciones elegidas, plan y complementos. Al publicar, también el pago.
// README (ronda 48): con una promo vigente, el precio de lista tachado y el precio con descuento
function precioConPromo(pl) {
  if (pl.plan === 'gratis' && !pl.producto) return [''];
  if (!pl.promo) return [pl.precio];
  return [el('s', { class: 'tachado' }, pl.promo.antes), ' ', el('span', { class: 'precio-promo' }, pl.promo.texto)];
}
async function mostrarResumen(paraPagar, plan = S.plan) {
  if (!plan) return;
  const lineas = [
    el('li', {}, el('span', {}, plan.producto ? '' : 'Plan ', el('strong', {}, plan.nombre)), el('span', {}, plan.plan === 'gratis' && !plan.producto ? 'Gratis' : plan.promo ? el('s', { class: 'tachado' }, plan.promo.antes) : plan.precio)),
    ...plan.complementos.map((x) => el('li', {}, el('span', {}, x.nombre, x.pagado ? ' (ya pagado)' : ''), el('span', {}, x.precio))),
  ];
  // Descuento de la promo (solo sobre el plan o el producto; los complementos van a precio de lista)
  const lineaPromo = plan.promo?.descuento ? el('li', { class: 'linea-promo' }, el('span', {}, plan.promo.nombre ? `${tr('Descuento')} · ${plan.promo.nombre} (−${plan.promo.porcentaje} %)` : `${tr('Descuento')} (−${plan.promo.porcentaje} %)`), el('span', {}, plan.promo.descuento)) : null;
  if (lineaPromo) lineas.push(lineaPromo);
  const secciones = el('ul', { class: 'lista-secciones' }, plan.secciones.map((x) => el('li', {}, x.titulo, insigniaNivel(x.nivel))));
  const partes = [
    plan.producto ? null : el('p', { class: 'ayuda' }, 'Secciones elegidas (además de portada, lugar y fecha, confirmación y cierre):'), plan.producto ? null : secciones,
    el('ul', { class: 'lista-precios' }, lineas),
    // README (ronda 91): a medida y corporativo: sin planes ni «diferencia»; pagada, se dice así
    plan.pagado ? el('p', { class: 'ayuda' }, plan.medida ? 'Tu diseño a medida ya está pagado.' : `Ya pagado: plan ${NOMBRE_NIVEL[plan.pagado]}. Se paga solo la diferencia.`) : null,
    el('p', { class: 'total' }, el('span', {}, paraPagar ? 'Total a pagar' : 'Total'), el('strong', {}, plan.aPagar.eur ? (plan.promo?.total || plan.aPagar.texto) : plan.cero || 'Gratis')), // README (ronda 113): «Total 0 €»
  ];
  if (!paraPagar) { abrirModal(plan.producto ? plan.nombre : 'Tu invitación', ...partes.filter(Boolean), el('p', { class: 'ayuda' }, plan.medida ? 'Incluye todas las secciones. Se paga una sola vez, al enviar tu proyecto a producción (cuando el equipo de diseño lo aprueba).' : plan.pagado && !plan.activar
      // README (ronda 114): ya pagada: el link ya está; lo que se agregue se paga aparte
      ? (plan.aPagar?.eur ? 'Lo que agregaste se paga con el botón Pagar. Las secciones se prenden y apagan desde los pasos.' : 'Tu invitación ya está pagada. Las secciones se prenden y apagan desde los pasos.')
      : 'Se paga recién al obtener el link. Las secciones se prenden y apagan desde los pasos.')); return; }
  // Pago: mail (si no entró con su cuenta), cupón y medio de pago
  const mail = S.usuario ? null : el('input', { type: 'email', required: true, placeholder: 'tu@mail.com', autocomplete: 'email' });
  const cupon = el('input', { type: 'text', placeholder: 'Cupón (opcional)', maxlength: 30 });
  // README (ronda 40): país de facturación (con la IP define el IVA y los descuentos)
  const paisF = el('select', { class: 'campo-modal' });
  const medios = el('div', { class: 'opciones medios' });
  const total = partes.at(-1);
  const boton = el('button', { type: 'button', class: 'btn btn-grande', html: `${icono('enviar')}<span>${plan.aPagar.eur ? 'Pagar y obtener mi link' : 'Obtener mi link'}</span>` });
  const error = el('p', { class: 'motivo' });
  const cotizar = async () => {
    try {
      const r = await fetch('/api/tienda/cotizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrador: { evento: id, clave }, cupon: cupon.value, paisFact: paisF.value || undefined }) }).then((x) => x.json());
      if (!paisF.dataset.listo && r.paisIp) { window.AI_PAISES_FACT?.(paisF, r.paisIp); paisF.dataset.listo = '1'; }
      error.textContent = r.errorCupon || r.error || '';
      medios.replaceChildren(...(r.medios || []).map((m, i) => el('label', { class: 'opcion' }, el('input', { type: 'radio', name: 'medio', value: m.id, checked: i === 0 }),
        el('span', {}, ({ stripe: 'Tarjeta', mercadopago: 'Mercado Pago', paypal: 'PayPal', transfer: 'Transferencia' })[m.id] || m.id, el('small', {}, m.antes ? `${m.texto} (antes ${m.antes})` : m.texto)))));
      if (r.medios?.length) total.lastChild.textContent = r.medios[0].texto;
      if (lineaPromo && r.medios?.[0]?.descuentoPromo) lineaPromo.lastChild.textContent = `−${r.medios[0].descuentoPromo}`;
      else if (r.gratis) total.lastChild.textContent = plan.cero || 'Gratis';
    } catch { error.textContent = 'No se pudo calcular el total. Revisar la conexión.'; }
  };
  cupon.addEventListener('change', cotizar);
  paisF.addEventListener('change', cotizar);
  boton.addEventListener('click', async () => {
    if (mail && !mail.reportValidity()) return;
    boton.disabled = true; boton.textContent = 'Un momento…';
    try {
      const r = await fetch('/api/tienda/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({
        borrador: { evento: id, clave }, email: mail?.value || '', cupon: cupon.value, paisFact: paisF.value || undefined, medio: medios.querySelector('input:checked')?.value }) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) }));
      if (!r.ok || !r.url) throw new Error(r.error || 'No se pudo seguir con el pago');
      location.href = r.url;
    } catch (e) { error.textContent = e.message; boton.disabled = false; boton.textContent = plan.aPagar.eur ? 'Pagar y obtener mi link' : 'Obtener mi link'; }
  });
  // Solo administradores: publicar sin cobrar (para probar; no genera factura)
  const sinPagar = S.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-sec btn-chico btn-envolver', onclick: async (e) => {
    e.target.disabled = true;
    try {
      const r = await fetch('/api/tienda/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrador: { evento: id, clave }, medio: 'admin', sinPagar: true }) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) }));
      if (!r.ok || !r.url) throw new Error(r.error || 'No se pudo publicar');
      location.href = r.url;
    } catch (err) { error.textContent = err.message; e.target.disabled = false; }
  } }, 'Obtener el link sin pagar (administración, prueba)') : null;
  abrirModal(plan.producto ? plan.nombre : 'Obtener el link de la invitación', ...partes.filter(Boolean),
    mail ? el('label', { class: 'campo-modal' }, 'Mail para recibir el acceso y la factura', mail) : null,
    plan.aPagar.eur ? el('div', { class: 'campo-modal' }, 'Medio de pago', medios) : null,
    plan.aPagar.eur ? (window.AI_PAIS_COMPACTO ? window.AI_PAIS_COMPACTO(paisF) : el('label', { class: 'campo-modal' }, 'País de facturación', paisF)) : null, // README (ronda 176)
    plan.aPagar.eur ? cupon : null, error, boton, sinPagar,
    el('p', { class: 'ayuda' }, 'No se envía nada a los invitados: el link lo compartes tú cuando quieras. Y la invitación se puede seguir editando todas las veces que haga falta.'));
  if (plan.aPagar.eur) cotizar();
}

// ── Publicar ──────────────────────────────────────────────────────────
// Ya publicada, el botón dice "Actualizar" (los cambios se guardan solos; Actualizar
// confirma que está todo completo y, si se sumó algo pago, lo cobra)
const esInvitacionWeb = () => ['invitacion', 'std-web', 'compromiso-web', 'std-web-medida'].includes(S.evento.producto);
// "Obtener mi link" (y no "Publicar"): deja claro que no se envía nada a los invitados; el link lo comparte el cliente.
// En el celular va la versión corta. Ya con link, los cambios se confirman con "Guardar cambios".
function textoPublicar() {
  const md = S.plan?.medida;
  if (md) return md.aprobado && !S.plan.pagado ? ['Completar el pago', 'Pagar'] : ['Enviar al equipo de diseño', 'Enviar'];
  if (!esInvitacionWeb()) return ['Enviar al diseño', 'Enviar'];
  // README (ronda 87): el cliente final sin permiso para publicar solo guarda
  // README (ronda 128): la demo Event Studio Duo sí publica (con su crédito Duo demo)
  if (S.empresa && !S.empresa.puedePublicar) return ['Guardar cambios', 'Guardar'];
  if (S.empresa) return S.evento.estado === 'publicado' ? ['Guardar cambios', 'Guardar'] : ['Publicar la invitación', 'Publicar'];
  return S.evento.estado === 'publicado' ? ['Guardar cambios', 'Guardar'] : ['Obtener mi link', 'Obtener link'];
}
function pintarPublicar() {
  const [largo, corto] = textoPublicar();
  // Tarjetas sueltas: se generan (y se pagan) desde su propio paso
  ['#btn-publicar', '#btn-publicar-2'].forEach((x) => { const b = $(x); if (b) b.hidden = !!S.esquema?.suelta; });
  ['#btn-publicar', '#btn-publicar-2'].forEach((x) => { const b = $(x); if (b) { b.replaceChildren(el('span', { class: 'txt-largo' }, largo), el('span', { class: 'txt-corto' }, corto)); b.title = largo; } });
  if (pasoActual) dibujarPasos();
}
async function publicar() {
  clearTimeout(guardarTimer); await guardar();
  if (S.empresa && !S.empresa.puedePublicar) { aviso(S.evento.estado === 'publicado' ? '¡Cambios guardados en tu invitación!' : 'Cambios guardados. La invitación la publica quien organiza tu evento.'); return; }
  // Diseño a medida: primero se envía al equipo; con el proyecto aprobado, se paga
  const md = S.plan?.medida;
  if (md) {
    if (md.aprobado && !S.plan.pagado) { mostrarResumen(true); return; }
    if (md.enviado) { aviso('Ya lo recibimos: vamos a evaluar tu idea y te avisaremos por mail.'); return; }
    try { await api('/enviarMedida', { method: 'POST', body: '{}' }); await recargar(); aviso('¡Enviado! Vamos a evaluar tu idea y, si todo está bien, recibirás la confirmación pronto.'); }
    catch (e) { if (e.datos?.faltan) { S.faltan = e.datos.faltan; dibujarPasos(); irA(e.datos.faltan[0].paso); aviso('Antes de enviarlo, completa lo que falta.', true); } else aviso(e.message, true); }
    return;
  }
  try {
    const yaEstaba = S.evento.estado === 'publicado';
    const r = await api('/publicar', { method: 'POST' });
    S.evento.estado = r.estado;
    pintarPublicar();
    if (r.link && yaEstaba) { aviso('¡Cambios guardados en tu invitación!'); estado('Publicada'); }
    else if (r.link) { aviso('¡Listo! Tu link está copiado: compártelo cuando quieras.'); navigator.clipboard?.writeText(r.link).catch(() => {}); window.open(`${location.origin}/acceso/${S.evento.id}/dueno${clave ? `?k=${encodeURIComponent(clave)}` : ''}`, '_blank', 'noopener'); }
    else aviso('¡Listo! El equipo de diseño ya tiene todo para empezar.');
  } catch (e) {
    if (e.datos?.error === 'pagar') { S.plan = e.datos.plan; pintarPlan(); mostrarResumen(true, e.datos.plan); return; }
    if (e.datos?.faltan) { S.faltan = e.datos.faltan; dibujarPasos(); irA(e.datos.faltan[0].paso); aviso('Faltan algunos datos para obtener el link.', true); }
    else aviso(e.message, true);
  }
}
$('#btn-publicar').addEventListener('click', publicar);
$('#btn-publicar-2').addEventListener('click', () => { verPrevia(false); publicar(); });

// ── Pantallas: vista dividida en el celular, vista sola, panel plegado ──
function verPrevia(on) {
  document.body.classList.toggle('ver-previa', on);
  if (!on) dispatchEvent(new Event('panel:salir-previa'));
  if (on && marcos().every((x) => x.src === 'about:blank')) cargarPrevia();
  requestAnimationFrame(escalarPrevia);
}
// En Administración el ojo muestra la invitación (no una vista previa de la administración)
$('#btn-ojo').addEventListener('click', () => { if (document.body.classList.contains('modo-admin')) ponerModo('editar'); verPrevia(true); });
$('#btn-editar').addEventListener('click', () => verPrevia(false));
function plegarEditor(on) {
  document.body.classList.toggle('editor-plegado', on);
  requestAnimationFrame(escalarPrevia);
}
$('#btn-desplegar').addEventListener('click', () => plegarEditor(false));
$('#btn-completa').addEventListener('click', () => {
  const on = document.body.classList.toggle('pantalla-completa');
  $('#btn-completa').setAttribute('aria-pressed', String(on));
  requestAnimationFrame(escalarPrevia);
});
$('#btn-volver').addEventListener('click', () => {
  if (document.body.classList.contains('ver-previa')) { verPrevia(false); return; }
  if (document.referrer && new URL(document.referrer).origin === location.origin && history.length > 1) history.back();
  else location.href = S.empresa ? (S.empresa.limpio ? location.pathname + location.search : '/empresa/') : '/crear-invitacion';
});
// La división entre la invitación (arriba) y el panel (abajo) se mueve arrastrando la manija
(function division() {
  const raiz = document.documentElement;
  // Tope de abajo: la línea de avance queda justo encima del menú inferior (con el precio); más abajo la taparía
  // y no habría de dónde volver a agarrar el panel
  const maximo = () => {
    const previa = $('#previa').getBoundingClientRect(), cabeza = $('#hoja-cabeza').getBoundingClientRect();
    const linea = $('#progreso-movil').getBoundingClientRect(), barra = $('#barra-inferior').getBoundingClientRect();
    const hastaLinea = (linea.height ? linea.bottom : cabeza.bottom) - cabeza.top;
    const piso = barra.height ? barra.top : innerHeight;
    return Math.max(0, Math.min(innerHeight * 0.8, piso - previa.top - hastaLinea - 2));
  };
  const poner = (px) => { raiz.style.setProperty('--alto-previa', `${Math.max(0, Math.min(maximo(), px))}px`); requestAnimationFrame(escalarPrevia); };
  // Si la pantalla cambia (girar el teléfono, aparece el teclado), que no quede tapada
  // README (ronda 69): en la vista previa la invitación ocupa toda la pantalla: ahí no se mide (si no, al volver el panel
  // quedaba tapado y solo se veía la barra del precio); al salir se acomoda
  const acomodar = () => { if (document.body.classList.contains('ver-previa')) return; const alto = $('#previa').getBoundingClientRect().height; if (alto > maximo()) poner(alto); };
  addEventListener('resize', acomodar);
  addEventListener('panel:salir-previa', () => requestAnimationFrame(acomodar));
  let inicio = null;
  const agarre = $('#hoja-cabeza');
  agarre.addEventListener('pointerdown', (e) => {
    if (e.target.closest('button')) return;
    inicio = { y: e.clientY, alto: $('#previa').getBoundingClientRect().height };
    agarre.setPointerCapture(e.pointerId);
  });
  agarre.addEventListener('pointermove', (e) => { if (inicio) poner(inicio.alto + (e.clientY - inicio.y)); });
  const soltar = () => { inicio = null; };
  agarre.addEventListener('pointerup', soltar); agarre.addEventListener('pointercancel', soltar);
  $('#agarre').addEventListener('keydown', (e) => { const d = { ArrowUp: -40, ArrowDown: 40 }[e.key]; if (d) { e.preventDefault(); poner($('#previa').getBoundingClientRect().height + d); } });
  $('#btn-hoja').addEventListener('click', () => {
    const alto = $('#previa').getBoundingClientRect().height;
    const arriba = alto > 40;
    poner(arriba ? 0 : innerHeight * 0.42);
    $('#btn-hoja').classList.toggle('abajo', arriba);
    $('#btn-hoja').setAttribute('aria-label', arriba ? 'Mostrar la vista previa' : 'Agrandar el panel');
  });
})();

// ── Marca blanca: logo y colores de la empresa ────────────────────────
function aplicarMarca(m) {
  if (!m?.blanca) return;
  const raiz = document.documentElement.style;
  if (m.colores?.principal) raiz.setProperty('--acento', m.colores.principal);
  if (m.colores?.principal) raiz.setProperty('--claro-panel', `color-mix(in srgb, ${m.colores.principal} 14%, #fff)`); // README (ronda 142)
  if (m.colores?.texto) raiz.setProperty('--acento-texto', m.colores.texto);
  const a = $('#marca');
  a.href = m.web || '#'; a.classList.add('propia');
  a.replaceChildren(m.logo ? el('img', { src: m.logo, alt: m.nombre || '' }) : el('strong', {}, m.nombre || ''));
  document.title = `Panel · ${m.nombre || ''}`;
}

// README (ronda 35): panel de un evento de empresa. Para el cliente final (y el equipo Studio) va limpio: sin logo, links ni
// contactos de Amo Invitar!; se ve el logo o el nombre de la empresa.
// README (ronda 87): colores del panel del cliente final elegidos por el profesional (el resto sale de --acento)
function quitarCargador() { const c = $('#cargador'); if (!c) return; c.classList.add('fuera'); setTimeout(() => c.remove(), 250); }
const PALETAS = { negro: '#1f1f1f', azul: '#2f5d9e', rojo: '#b0353f', dorado: '#a8823c', violeta: '#6b4c9a' };
// README (ronda 95): botón flotante del administrador para alternar entre su vista (superusuario) y la del cliente
function botonComoCliente() {
  if (!S.usuario?.superusuario || $('#como-cliente')) return;
  // README (ronda 134): a medida/corporativa sin el diseño listo: el cliente ve los pasos, no este panel
  if (S.evento.producto === 'a-medida' && !S.empresa && !datos.medida?.listo && S.evento.estado !== 'publicado') {
    const q = new URLSearchParams(location.search); q.delete('admin');
    document.body.append(el('a', { id: 'como-cliente', class: 'como-cliente', title: 'Solo lo ves vos (administración)', href: `/medida/${id}${q.toString() ? '?' + q : ''}` }, '👁 Ver como el cliente (pasos)'));
    return;
  }
  const b = el('button', { type: 'button', id: 'como-cliente', class: `como-cliente${comoCliente ? ' activo' : ''}`, title: 'Solo lo ves vos (administración)',
    onclick: () => { try { if (comoCliente) sessionStorage.removeItem('ai-como-cliente'); else sessionStorage.setItem('ai-como-cliente', '1'); } catch { /* sin almacenamiento */ } location.reload(); } },
  comoCliente ? '👁 Viendo como el cliente · Volver a administración' : '👁 Ver como el cliente');
  document.body.append(b);
}
function aplicarEmpresa(e) {
  document.getElementById('marca')?.classList.remove('esperando');
  if (!e) return;
  document.body.classList.add('con-empresa');
  if (PALETAS[e.paleta]) document.documentElement.style.setProperty('--acento', PALETAS[e.paleta]);
  if (PALETAS[e.paleta]) document.documentElement.style.setProperty('--claro-panel', `color-mix(in srgb, ${PALETAS[e.paleta]} 14%, #fff)`); // README (ronda 142)
  // README (ronda 128): colores libres elegidos por el profesional (uno oscuro para botones y barras, uno claro de fondo)
  if (e.paleta === 'libre' && /^#[0-9a-f]{6}$/i.test(e.panelOscuro || '')) document.documentElement.style.setProperty('--acento', e.panelOscuro);
  if (e.paleta === 'libre' && /^#[0-9a-f]{6}$/i.test(e.panelOscuro || '')) document.documentElement.style.setProperty('--claro-panel', `color-mix(in srgb, ${e.panelOscuro} 14%, #fff)`);
  if (e.paleta === 'libre' && /^#[0-9a-f]{6}$/i.test(e.panelClaro || '')) document.documentElement.style.setProperty('--fondo', e.panelClaro);
  // README (ronda 128): favicon del profesional (el ícono que subió o uno genérico), nunca el de Amo Invitar!
  document.querySelectorAll('link[rel~="icon"], link[rel="apple-touch-icon"]').forEach((x) => x.remove());
  document.head.append(el('link', { rel: 'icon', href: e.icono || '/comun/img/pro-icono.svg' }));
  if (e.demo) document.body.classList.add('cuenta-demo');
  // El cliente final no va a «Mis invitaciones» ni a otras invitaciones
  if (e.cliente || e.limpio) document.querySelectorAll('.btn-mis-invitaciones').forEach((x) => x.remove());
  if (e.cliente) { document.querySelectorAll('.link-cuenta').forEach((x) => x.remove()); const v = $('#btn-volver'); if (v) v.hidden = true; }
  if (!e.limpio) return;
  document.body.classList.add('panel-limpio');
  const a = $('#marca');
  a.removeAttribute('href'); a.classList.add('propia');
  // README (ronda 88): el logo (o el nombre) del profesional, en Pro y en Studio. En Pro, abajo a la derecha de la barra,
  // un «Powered by Amo Invitar» muy chico; en Studio, nada de Amo Invitar
  a.replaceChildren(e.logo ? el('img', { src: e.logo, alt: e.nombre || '' }) : el('strong', {}, e.nombre || ''));
  if (!e.studio && !document.querySelector('.barra .powered')) { const ac = $('.barra .acciones'); (ac || $('.barra')).prepend(el('span', { class: 'powered' }, 'Powered by', el('img', { src: '/comun/img/amoinvitar-blanco.svg', alt: 'Amo Invitar!' }))); }
  document.title = `Panel · ${e.nombre || ''}`;
  document.querySelectorAll('.link-cuenta').forEach((x) => x.remove());
  if (!e.rol) { const v = $('#btn-volver'); if (v) v.hidden = true; }
}

// Opciones que ya vienen elegidas (p. ej. "hay ceremonia"): cuentan desde el principio
function aplicarDefectos() {
  for (const p of ['ceremonia', 'celebracion']) {
    const l = datos[p];
    if (l?.inicio && !l.fecha) { l.fecha = l.inicio.slice(0, 10); if (l.inicio.length > 10) l.hora = l.inicio.slice(11, 16); }
  }
  for (const p of S.esquema.pasos) for (const c of p.campos) {
    if (['opciones', 'contador'].includes(c.tipo) && c.defecto !== undefined && leer(datos, c.id) === undefined && !c.multiple) escribir(datos, c.id, c.defecto);
  }
}

// Borradores de este navegador (la tienda los muestra para seguir editando)
function recordarBorrador() {
  try {
    const lista = JSON.parse(localStorage.getItem('ai-borradores') || '[]').filter((x) => x.id !== id);
    lista.unshift({ id, clave, nombres: [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & '), modelo: S.evento.modelo, tipo: S.evento.tipo, t: Date.now() });
    localStorage.setItem('ai-borradores', JSON.stringify(lista.slice(0, 10)));
  } catch { /* sin almacenamiento */ }
}

// ── Inicio ────────────────────────────────────────────────────────────
(async () => {
  try { S = await api(); window.AI_REGIONAL?.activar(S.clave); } catch (e) {
    if (e.status === 403 && !clave) { location.href = `/entrar?siguiente=${encodeURIComponent(location.pathname)}`; return; }
    $('#formulario').replaceChildren(el('div', { class: 'tarjeta mejorar' }, el('h2', {}, 'No se pudo abrir el panel'), el('p', {}, e.status === 423 ? e.message : e.status === 403 ? 'El link no es válido o venció. Entrar con el mail de la compra en amoinvitar.com/entrar.' : 'Revisar la conexión y volver a intentar.')));
    $('#titulo-evento').textContent = '';
    $('#marca')?.classList.remove('esperando');
    quitarCargador();
    return;
  }
  datos = S.datos || {};
  // README (ronda 134): la invitación a medida/corporativa se arma paso a paso en /medida/ hasta que el diseño está listo
  if (S.evento.producto === 'a-medida' && !S.empresa && !datos.medida?.listo && S.evento.estado !== 'publicado'
    && !(S.usuario?.superusuario && new URLSearchParams(location.search).get('admin') === '1')) {
    location.replace(`/medida/${id}${location.search}`); return;
  }
  // README (ronda 130): con el álbum QR prendido (o ya con su álbum) el Instagram Wall queda apagado: van uno u otro
  if (albumPrendido(datos) && leer(datos, 'secciones.instagram') !== false) escribir(datos, 'secciones.instagram', false);
  S.esquema = paraCliente(S.esquema);
  // Volvió de entrar con Google o con el mail: la invitación queda guardada en su cuenta
  if (params.has('vincular')) {
    history.replaceState(null, '', location.pathname + location.hash);
    try { const r = await api('/vincular', { method: 'POST' }); S.usuario = { email: r.email }; aviso(`Guardada en la cuenta ${r.email}`); } catch { aviso('No se pudo guardar en la cuenta. Probar de nuevo.', true); }
  }
  aplicarDefectos();
  // La Save The Date web no tiene administración (respuestas, envío, mesas)
  document.body.classList.toggle('sin-admin', !!S.esquema?.sinAdmin);
  if (S.modelo?.miniatura?.colorTitulos) document.documentElement.style.setProperty('--icono-fondo', S.modelo.miniatura.colorTitulos);
  aplicarMarca(S.empresa?.limpio ? null : S.marca);
  aplicarEmpresa(S.empresa); botonComoCliente();
  botonAyuda();
  pintarPlan();
  pintarModelo();
  if (clave) recordarBorrador();
  const medirBarra = () => document.documentElement.style.setProperty('--alto-barra', `${$('.barra').offsetHeight}px`);
  medirBarra(); addEventListener('resize', medirBarra);
  const nombres = nombresInvitacion();
  $('#titulo-evento').textContent = nombres || 'Mi invitación';
  if (!hayVista()) { $('#btn-ojo').hidden = true; $('#previa').remove(); document.body.classList.add('sin-previa'); }
  pintarPublicar();
  estado(S.evento.estado === 'publicado' ? 'Publicada' : 'Guardado ✓');
  ayudaAlVolver();
  avisoBorrador();
  quitarCargador();
  // README (ronda 58): miniatura para compartir desactualizada (otra fecha, otros nombres…) → se rearma y se guarda
  { const f = !S.esquema?.cerrada && firmaDeMiniatura(); if (f && f !== datos.miniatura?.firma && (datos.miniatura?.generada || datos.miniatura?.conTexto || !(datos.fotos?.portada || []).length)) { clearTimeout(guardarTimer); guardarTimer = setTimeout(guardar, 1500); } }
  // Publicada: el panel abre en la administración (siempre se puede volver a editar)
  const hash = location.hash.slice(1);
  if (hash === 'recuerdo' && S.recuerdo) window.__seccionAdmin = 'recuerdo'; // desde el mail de aviso de vencimiento
  if (hash === 'album') window.__seccionAdmin = 'album'; // README (ronda 78): desde «Activar álbum QR gratis» de la página de gracias
  if (hash === 'regalos-recibidos') window.__seccionAdmin = 'regalos'; // README (ronda 166): desde el mail «Un regalo de…»
  if (hash === 'admin' || hash === 'recuerdo' || hash === 'album' || hash === 'regalos-recibidos' || (!hash && S.evento.estado === 'publicado')) { irA(''); ponerModo('admin'); }
  else irA(hash);
  refrescarPrevia();
})();

// Desde la administración, la lista de invitados y el tipo de acceso se editan en una ventana
// (sin salir de "Administración"); al cerrarla se guarda y se vuelve a armar la administración
function alCerrarModal(fn) { $('#modal').addEventListener('close', fn, { once: true }); }
function modalLista() {
  abrirModal('Lista de invitados', campoInvitados({ titulo: '' }));
  alCerrarModal(() => ponerModo('admin'));
}
function modalAjusteAcceso() {
  const paso = S.esquema.pasos.find((p) => p.campos?.some((c) => c.id === 'acceso.tipo'));
  const campos = (paso?.campos || []).filter((c) => c.id.startsWith('acceso.') && c.tipo !== 'ejemploAcceso');
  const caja = el('div', { class: 'modal-acceso' });
  const pintar = () => caja.replaceChildren(...campos.map((c) => campo(c, leer(datos, c.id), (v) => { cambio(c.id, v); if (c.id === 'acceso.tipo') pintar(); }, 'aj-')).filter(Boolean));
  pintar();
  abrirModal('Cambiar ajuste', caja, el('div', { class: 'ad-botones' }, el('button', { type: 'button', class: 'btn', onclick: cerrarModal }, 'Listo')));
  alCerrarModal(async () => { clearTimeout(guardarTimer); try { await guardar(); } catch { /* el aviso ya salió */ } ponerModo('admin'); });
}

// ── Editar o administrar ─────────────────────────────────────────────
function ponerModo(m) {
  const admin = m === 'admin';
  document.body.classList.toggle('modo-admin', admin);
  $('#admin').hidden = !admin;
  document.querySelectorAll('#modos .modos-switch > button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.modo === m)));
  if (admin) {
    history.replaceState(null, '', '#admin');
    montarAdmin($('#admin'), { S, datos, api, el, aviso, abrirModal, icono, iconoWa: ICONO_WA,
      irAPaso: (id) => { ponerModo('editar'); irA(id); }, // README (ronda 173): «Cambiar fecha» del Resumen
      listaInvitados: (o) => campoInvitados(o), cajaAcceso, // README (ronda 174): pestaña «Invitados»
      tarjetasResumen, previaTarjeta, // README (ronda 174): las tarjetas (también sin generar) en el Resumen
      clave, editarLista: modalLista, cambiarAjuste: modalAjusteAcceso, redibujarAdmin: () => ponerModo('admin'),
      // README (ronda 29): desde una función con candado, se prende su sección (y el plan sube) o se ven las de Deluxe
      activarSeccion: (sec) => { const p = S.esquema.pasos.find((x) => x.seccion === sec); if (!p) return; prenderPaso(p, true); ponerModo('editar'); irA(p.id); aviso(tr('Listo: se sumó "{seccion}"', { seccion: tr(p.titulo) })); },
      // README (ronda 85): pagar lo que falte y pasar de Gratis a Basic desde Administración
      pagar: () => mostrarResumen(true), subirBasic: () => pasarAGratis(false),
      tarjetasEnviar: tarjetasParaEnviar, tarjetasDatos, compartirTarjeta, // README (ronda 153)
      verDeluxe: () => { ponerModo('editar'); const p = S.esquema.pasos.find((x) => x.nivel === 'deluxe' && x.seccion && !pasoActivo(x)); if (p) irA(p.id); aviso('Prende cualquier sección Deluxe y la invitación pasa a Deluxe'); },
      guardarInvitados: async () => { const r = await api('/invitados', { method: 'PUT', body: JSON.stringify({ invitados: S.invitados }) }); S.invitados = r.invitados; } });
  } else if (pasoActual) { history.replaceState(null, '', `#${pasoActual.id}`); requestAnimationFrame(escalarPrevia); }
}
document.querySelectorAll('#modos .modos-switch > button').forEach((b) => b.addEventListener('click', () => ponerModo(b.dataset.modo)));
