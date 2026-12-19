// README (ronda 186) · Panel del Álbum QR vendido en Amo Invitar! (src/album-qr/, Albunear detrás con Socios.ventaAlbum).
// README (ronda 186 b) · Es su propio panel, como el de las invitaciones y el organizador de mesas: barra verde, menú lateral en la
// computadora y pestañas deslizables con ☰ en el celular. Arriba de cada pestaña, «Slideshow en vivo» y «Descargar todo (ZIP)», como
// en Albunear. Pestañas: Resumen (igual al de Albunear), QR y Link, Fotos, Momentos, Libro de visitas, Diseño, Moderar, Ajustes y
// Permisos. Todo lo del álbum sale de public/panel/album-qr.js (modo «externo»). Sin pagar, el álbum funciona en Gratis.
import { vistaAlbumQr } from '/panel/album-qr.js?v=187';
import { icono } from '/comun/mesas/iconos.js?v=185';

const { id: ID, k: K } = JSON.parse(document.getElementById('album-datos').textContent);
const API = `/api/panel/${ID}`;
const $ = (s) => document.querySelector(s);
let D = null;      // datos del panel (Amo Invitar!)
let A = null;      // el álbum (album-qr.js en modo externo)
let seccion = (() => { try { return sessionStorage.getItem(`ap-tab-${ID}`) || 'resumen'; } catch { return 'resumen'; } })();

function el(tag, attrs = {}, ...hijos) {
  const e = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on')) e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v;
    else if (k === 'html') e.innerHTML = v;
    else e.setAttribute(k, v === true ? '' : v);
  }
  for (const h of hijos.flat(Infinity)) if (h != null && h !== false) e.append(h instanceof Node ? h : String(h));
  return e;
}
const tr = (x, v) => String((window.AI_REGIONAL?.traduce?.(x)) || x).replace(/\{(\w+)\}/g, (m, k) => (v && k in v ? String(v[k]) : m));
const COMO_CLIENTE = (() => { try { const q = new URLSearchParams(location.search); if (q.has('cliente')) sessionStorage.setItem('ai-como-cliente', q.get('cliente') === '0' ? '0' : '1'); else if (q.has('admin')) sessionStorage.setItem('ai-como-cliente', '0'); return sessionStorage.getItem('ai-como-cliente') === '1'; } catch { return false; } })();
async function api(ruta = '', opc = {}) {
  const r = await fetch(API + ruta, { ...opc, headers: { 'content-type': 'application/json', ...(K ? { 'x-clave': K } : {}), ...(COMO_CLIENTE ? { 'x-como-cliente': '1' } : {}), ...(opc.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || tr('No se pudo guardar. Revisar la conexión.')), { datos: j });
  return j;
}
let avisoT;
function aviso(texto, error = false) {
  const a = $('#aviso'); a.textContent = tr(texto); a.classList.toggle('error', !!error); a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, error ? 5000 : 2400);
}
function abrirModal(titulo, ...contenido) {
  const m = $('#modal');
  $('#modal-cuerpo').replaceChildren(el('div', { class: 'modal-cabeza' }, el('h2', { id: 'modal-titulo' }, tr(titulo)), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: () => m.close() }, '✕')), ...contenido.filter(Boolean));
  if (!m.open) m.showModal();
}
$('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) $('#modal').close(); });
const wa = (texto, tel = '') => `https://wa.me/${String(tel || '').replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
const ICONO_WA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.3-.2Z"/></svg>';
const SVG = (d) => `<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const IS = {
  fotos: SVG('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>'),
  videos: SVG('<rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/>'),
  fav: SVG('<path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/>'),
  ocultas: SVG('<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-2.6 3.2M6.5 7.6C4.3 9.2 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1"/>'),
  mensajes: SVG('<path d="M4 5h16v11H9l-5 4z"/>'),
  invitados: SVG('<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.5.9 2.6 2.6 3 5.2"/>'),
};

// Lo que incluye cada plan (la lista de Albunear, en corto)
const PLANES = {
  free: { nombre: 'Gratis', lista: ['Hasta 30 fotos de resolución web estándar', 'Con marca de agua', 'Subida desde el día del evento durante 48 horas', 'QR y link para compartir', 'Moderación básica', 'Descarga de cada foto', 'Online hasta 15 días después del evento'] },
  classic: { nombre: 'Classic', lista: ['Fotos ilimitadas en alta calidad', 'Videos Full HD de hasta 30 segundos', 'Sin marca de agua', '10 días para subir desde el evento', 'Slideshow en vivo para proyectar', 'Libro de visitas digital', 'Moderación de fotos', 'Descarga de todo en un ZIP', 'Álbum online durante 90 días'] },
  platinum: { nombre: 'Platinum', lista: ['Fotos ilimitadas en calidad original', 'Videos 4K de hasta 60 segundos', 'Foto de portada y diseños exclusivos', '30 días para subir desde el evento', 'Mensajes de voz en el libro de visitas', 'Álbum Momentos', 'Todo lo de Classic', 'Álbum online durante 2 años'] },
};
const titulo = () => [D.nombres?.a, D.nombres?.b].filter(Boolean).join(' & ') || tr('Mi álbum');
const planActual = () => D.evento.pagado || 'free';
const siguiente = () => (planActual() === 'free' ? 'classic' : planActual() === 'classic' ? 'platinum' : null);

// ── Estructura: menú lateral (computadora) y barra con pestañas deslizables, ☰ y flecha (celular), como el panel de las invitaciones ──
const SECCIONES = [['resumen', 'Resumen'], ['qr', 'QR y Link'], ['fotos', 'Fotos'], ['momentos', 'Momentos'], ['firmas', 'Libro de visitas'], ['diseno', 'Diseño'], ['moderar', 'Moderar'], ['ajustes', 'Ajustes'], ['permisos', 'Permisos']];
const ICO = (id, tam = 16) => ({ resumen: icono('resumen', tam), permisos: icono('permisos', tam), qr: icono('qr', tam), diseno: icono('diseno', tam) }[id]
  || (A?.I?.[{ fotos: 'fotos', momentos: 'camara', firmas: 'libro', moderar: 'moderar', ajustes: 'ajustes' }[id]] || '').replace(/width="18" height="18"/, `width="${tam}" height="${tam}"`));
const cerrarLateral = () => { $('#admin .ad-lateral')?.classList.remove('abierta'); document.body.classList.remove('sin-scroll'); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarLateral(); });
function irA(id) {
  seccion = id; try { sessionStorage.setItem(`ap-tab-${ID}`, id); } catch { /* nada */ }
  cerrarLateral(); dibujar(); $('#admin .ad-cuerpo')?.scrollTo?.({ top: 0 }); $('#admin')?.scrollTo?.({ top: 0 });
}
function dibujar() {
  const caja = $('#admin');
  let menu = caja.querySelector('.ad-menu');
  if (!menu) {
    menu = el('nav', { class: 'ad-menu', 'aria-label': tr('Álbum QR') }, SECCIONES.map(([id, t]) => el('button', { type: 'button', class: 'ad-tab', 'data-id': id, onclick: () => irA(id) }, el('span', { class: 'ad-tab-ico', html: ICO(id) }), tr(t))));
    const mas = el('button', { type: 'button', class: 'ad-menu-mas', 'aria-label': tr('Ver más opciones'), html: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      onclick: () => menu.scrollBy({ left: menu.clientWidth * 0.6, behavior: 'smooth' }) });
    const flecha = () => { mas.hidden = menu.scrollLeft + menu.clientWidth >= menu.scrollWidth - 4; };
    menu.addEventListener('scroll', flecha, { passive: true }); addEventListener('resize', flecha);
    const lateral = el('nav', { class: 'ad-lateral', 'aria-label': tr('Secciones del álbum') },
      el('div', { class: 'ad-lateral-cabeza' }, el('strong', {}, tr('Álbum QR')), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrarLateral }, '✕')),
      el('p', { class: 'mp-lateral-titulo' }, tr('Álbum QR')),
      ...SECCIONES.map(([id, t]) => el('button', { type: 'button', class: 'ad-lado', 'data-id': id, onclick: () => irA(id) }, el('span', { class: 'num', html: ICO(id, 15) }), el('span', { class: 'nombre' }, tr(t)))),
      el('a', { class: 'ap-powered', href: 'https://albunear.com', target: '_blank', rel: 'noopener' }, el('small', {}, 'Powered by'), el('img', { src: '/web/img/albunear-dark.svg', alt: 'Albunear', width: 86, height: 27 })));
    const abrirMenu = el('button', { type: 'button', class: 'ad-menu-btn', 'aria-label': tr('Ver todas las secciones'), title: tr('Ver todas las secciones'), html: icono('menu', 20),
      onclick: () => { lateral.classList.add('abierta'); document.body.classList.add('sin-scroll'); } });
    caja.classList.add('ad-con-lateral');
    caja.replaceChildren(lateral, el('div', { class: 'ad-cuerpo' }, el('div', { class: 'ad-barra-movil' }, abrirMenu, el('div', { class: 'ad-menu-caja' }, menu, mas)), el('div', { class: 'ad-contenido' })));
    requestAnimationFrame(flecha);
  }
  caja.querySelectorAll('.ad-tab, .ad-lado').forEach((b) => {
    const a = b.dataset.id === seccion;
    b.classList.toggle('activo', a);
    if (a) { b.setAttribute('aria-current', 'page'); if (b.classList.contains('ad-tab')) b.parentElement.scrollTo?.({ left: b.offsetLeft - 8, behavior: 'smooth' }); } else b.removeAttribute('aria-current');
  });
  const nombreSec = (SECCIONES.find(([x]) => x === seccion) || [])[1] || '';
  // Arriba, como en Albunear: Slideshow en vivo y Descargar todo.
  // README (ronda 187): en el celular van en la barra blanca del menú, en una segunda línea (siempre a mano)
  const movil = CELULAR.matches;
  let principales = A ? el('div', { class: 'aq-principales ap-principales' }, A.slideshow, A.zipBtn) : null;
  const barra = caja.querySelector('.ad-barra-movil');
  barra.querySelector('.ap-principales')?.remove();
  if (principales && movil) { barra.append(principales); principales = null; }
  menuAbajo();
  const tituloSec = el('h2', { class: 'ad-titulo-sec' }, el('span', { class: 'ico-titulo', html: ICO(seccion, 22) }), tr(nombreSec));
  const cont = el('div', { class: `aq-cuerpo ap-sec${['resumen', 'qr', 'permisos'].includes(seccion) ? '' : ' ap-blanca'}` });
  const pie = [bannerMejora(), el('a', { class: 'ap-powered ap-powered-pie', href: 'https://albunear.com', target: '_blank', rel: 'noopener' }, el('small', {}, 'Powered by'), el('img', { src: '/web/img/albunear-dark.svg', alt: 'Albunear', width: 86, height: 27 }))];
  caja.querySelector('.ad-contenido').replaceChildren(...[principales, seccion === 'resumen' ? null : tituloSec, cont, ...pie].filter(Boolean));
  if (!A) { cont.append(sinAlbum()); return; }
  if (seccion === 'resumen') vistaResumen(cont);
  else if (seccion === 'permisos') vistaPermisos(cont);
  else A.abrir(seccion, cont);
}

// README (ronda 187): menú de acceso rápido abajo (celular), como el del organizador de mesas: Compartir, Slideshow,
// «Tomar foto» en el centro (abre la página de los invitados con la cámara lista, sin escanear el QR), Ver álbum y Ver QR.
const CELULAR = matchMedia('(max-width: 1023px)');
CELULAR.addEventListener?.('change', () => { if (D) dibujar(); });
function menuAbajo() {
  let nav = document.querySelector('.ap-abajo');
  if (!A) { nav?.remove(); document.body.classList.remove('ap-con-abajo'); return; }
  if (nav) return;
  const SV = (d, t = 22) => `<svg viewBox="0 0 24 24" width="${t}" height="${t}" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
  const ic = {
    compartir: SV('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'),
    slide: SV('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4M10 8.5v4l3.5-2z"/>'),
    camara: SV('<path d="M4 8h3l2-3h6l2 3h3a1 1 0 011 1v10a1 1 0 01-1 1H4a1 1 0 01-1-1V9a1 1 0 011-1z"/><circle cx="12" cy="13" r="4"/>', 26),
    album: SV('<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/>'),
    qr: SV('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
  };
  const boton = (k, t, onclick, extra = '') => el('button', { type: 'button', class: extra, onclick }, el('span', { html: ic[k] }), el('small', {}, tr(t)));
  const L = () => A.links();
  nav = el('nav', { class: 'ap-abajo', 'aria-label': tr('Acceso rápido') },
    boton('compartir', 'Compartir', async () => {
      const texto = A.mensajeWa();
      if (navigator.share) { try { await navigator.share({ title: titulo(), text: texto }); } catch { /* cancelado */ } return; }
      try { await navigator.clipboard.writeText(texto); aviso('Mensaje copiado'); } catch { window.open(`https://wa.me/?text=${encodeURIComponent(texto)}`, '_blank', 'noopener'); }
    }),
    boton('slide', 'Slideshow', () => A.slideshow.click()),
    boton('camara', 'Tomar foto', () => {
      const u = new URL(L().subir, location.href); u.searchParams.set('camara', '1');
      window.open(u.href, '_blank', 'noopener');
    }, 'ap-abajo-principal'),
    boton('album', 'Ver álbum', () => window.open(L().ver, '_blank', 'noopener')),
    boton('qr', 'Ver QR', () => abrirModal('Tu código QR', el('p', { class: 'ayuda' }, tr('Que lo escaneen desde tu pantalla para entrar al álbum.')), A.bloqueQr({ chico: true }))));
  document.body.append(nav);
  document.body.classList.add('ap-con-abajo');
}

// Sin álbum todavía: hay que entrar con la cuenta (el álbum queda a su nombre) o Albunear no responde
function sinAlbum() {
  if (D.sinDueno) return el('div', { class: 'ad-tarjeta' }, el('h3', {}, tr('Inicia sesión para crear tu álbum')),
    el('p', { class: 'ayuda' }, tr('El álbum queda a tu nombre y lo encuentras siempre en «Mi cuenta».')),
    el('a', { class: 'btn', href: `/entrar?siguiente=${encodeURIComponent(location.pathname + location.search)}` }, tr('Entrar')));
  return el('div', { class: 'ad-tarjeta' }, el('p', { class: 'ayuda' }, tr('El álbum no responde en este momento. Prueba en un rato.')));
}

// Mejora de plan al pie (como en Albunear): Gratis → Classic, Classic → Platinum
function bannerMejora() {
  const s = siguiente();
  if (!s || !A) return null;
  return el('div', { class: 'ap-up' },
    el('div', {}, el('h3', {}, tr('Pásate a {plan}', { plan: PLANES[s].nombre })),
      el('p', {}, tr(s === 'classic' ? 'Fotos ilimitadas en alta resolución, videos, estilos personalizados, slideshow en vivo y descarga en ZIP.' : 'Fotos en resolución original, videos 4K de 60 s, álbum Momentos, mensajes de voz y 2 años de álbum.'))),
    el('button', { type: 'button', class: 'btn btn-negro', onclick: () => abrirPago(s) }, tr('Mejorar plan')));
}

// ── Resumen (igual al de Albunear): indicadores y anillo de días; debajo QR + Slideshow y Compartir + Plan ──
function anillo() {
  const f = D.fecha ? new Date(`${D.fecha}T00:00:00`) : null;
  if (!f || Number.isNaN(+f)) return el('div', { class: 'ap-anillo' });
  const ahora = Date.now(), target = f.getTime();
  let inicio = A?.info()?.event?.createdAt ? A.info().event.createdAt * 1000 : target - 365 * 86400000;
  if (inicio >= target) inicio = target - 30 * 86400000;
  const faltan = Math.ceil((target - ahora) / 86400000);
  let frac = 1, arriba = '', num = '', abajo = '';
  if (faltan > 0) { frac = Math.min(1, Math.max(0.03, (ahora - inicio) / (target - inicio))); arriba = tr(faltan === 1 ? 'falta' : 'faltan'); num = String(faltan); abajo = tr(faltan === 1 ? 'día' : 'días'); }
  else { const hace = Math.floor((ahora - target) / 86400000); if (hace === 0) abajo = tr('¡Hoy es el día!'); else { arriba = tr('hace'); num = String(hace); abajo = tr(hace === 1 ? 'día' : 'días'); } }
  const R = 46, L = 2 * Math.PI * R;
  return el('div', { class: 'ap-anillo', html: `<svg viewBox="0 0 100 100" aria-hidden="true"><circle class="rg-bg" cx="50" cy="50" r="${R}"/><circle class="rg-fg" cx="50" cy="50" r="${R}" stroke-dasharray="${(L * frac).toFixed(2)} ${L.toFixed(2)}" transform="rotate(-90 50 50)"/></svg>` },
    el('div', { class: 'ap-anillo-txt' }, arriba ? el('span', {}, arriba) : null, num ? el('b', {}, num) : null, el('span', { class: num ? '' : 'hoy' }, abajo)));
}
function tarjetaPlan() {
  const pl = A.info()?.plan || {};
  const s = siguiente();
  const caja = el('div', { class: 'aq-tarjeta ap-plan' },
    el('p', { class: 'ap-kicker' }, pl.kicker || `${tr('Estado')} · ${tr('Activo')}`),
    el('h3', {}, D.evento.pagado ? pl.title || `${tr('Plan')} ${PLANES[planActual()].nombre}` : `${tr('Plan')} ${tr('Gratis')}`),
    el('ul', {}, (pl.lines?.length ? pl.lines : PLANES[planActual()].lista.map((x) => tr(x))).map((l) => el('li', {}, l))),
    !D.evento.pagado ? el('p', { class: 'ayuda' }, tr('Estás usando la prueba gratis. Actívalo en Classic o Platinum para quitar los límites; todo lo que ya subieron se conserva.')) : null,
    el('div', { class: 'aq-fila' },
      el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => irA('ajustes') }, el('span', { html: ICO('ajustes', 16) }), tr('Ajustes')),
      s ? el('button', { type: 'button', class: 'btn btn-chico', onclick: () => abrirPago(D.evento.pagado ? s : null) }, tr(D.evento.pagado ? 'Pasar a Platinum' : 'Activar mi álbum')) : null));
  return caja;
}
function vistaResumen(cont) {
  const info = A.info() || {}, c = info.counts || {};
  const conLibro = info.plan?.guestbook !== false;
  const dato = (k, n, t) => el('div', { class: 'ap-dato' }, el('span', { class: 'ap-dato-ico', html: IS[k] }), el('b', {}, String(n ?? 0)), el('span', {}, tr(t)));
  const resumen = el('div', { class: 'aq-tarjeta ap-sum' },
    el('div', { class: 'ap-sum-main' },
      el('h3', { class: 'aq-tit-ico' }, el('span', { class: 'aq-tit-c', html: ICO('resumen', 18) }), el('span', {}, tr('Resumen'))),
      el('div', { class: 'ap-datos' }, dato('fotos', Math.max(0, (c.total || 0) - (c.videos || 0)), 'Fotos'), dato('videos', c.videos, 'Videos'), dato('fav', c.fav, 'Favoritas'),
        dato('ocultas', c.hidden, 'Ocultas'), dato('mensajes', conLibro ? c.messages : '–', 'Mensajes'), dato('invitados', c.guests, 'Invitados activos'))),
    anillo());
  const qr = el('div', { class: 'aq-tarjeta aq-col ap-o1' },
    el('h3', { class: 'aq-tit-ico' }, el('span', { class: 'aq-tit-c', html: ICO('qr', 18) }), el('span', {}, tr('Tu código QR'))),
    el('p', { class: 'aq-texto' }, tr('Imprímelo en las mesas, la entrada o la barra. Al escanearlo se abre tu álbum.')), A.bloqueQr({ chico: true }));
  const slide = A.tarjetaSlideshow(false); slide.classList.add('ap-o3');
  const comp = A.tarjetaCompartir(); comp.classList.add('ap-o2');
  const plan = tarjetaPlan(); plan.classList.add('ap-o4');
  cont.replaceChildren(resumen, el('div', { class: 'ap-cols' }, el('div', { class: 'ap-pila' }, qr, slide), el('div', { class: 'ap-pila' }, comp, plan)));
}

// ── Permisos (como «Accesos» del panel de las invitaciones): quiénes administran el álbum, cada uno con su mail ──
const ROLES = { cliente: 'Titular', pareja: 'Pareja', admin: 'Administrador' };
function vistaPermisos(cont) {
  const caja = el('div', {}, el('p', { class: 'ayuda' }, tr('Cargando…')));
  const boda = D.evento.tipo === 'boda';
  const cargar = async () => {
    let d; try { d = await api('/accesos'); } catch (e) { caja.replaceChildren(el('p', { class: 'ayuda' }, e.message)); return; }
    const cuantos = (r) => d.accesos.filter((a) => a.rol === r).length;
    const filas = d.accesos.map((a) => el('tr', {},
      el('td', { class: 'ad-acceso' }, el('strong', {}, a.nombre || a.email), a.nombre ? el('small', {}, a.email) : null,
        el('span', { class: `ad-estado ${a.rol === 'cliente' ? 'si' : 'abrio'}` }, a.cargo || tr(ROLES[a.rol] || a.rol)), a.id === d.yo ? el('small', {}, tr('Tu cuenta')) : null),
      el('td', {}, d.gestiona && a.rol !== 'cliente' ? el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: async () => {
        if (!confirm(tr('¿Quitarle el acceso a {email}?', { email: a.email }))) return;
        try { await api(`/accesos?u=${encodeURIComponent(a.id)}`, { method: 'DELETE' }); aviso('Acceso quitado'); cargar(); } catch (e) { aviso(e.message, true); }
      } }, tr('Quitar')) : null)));
    const hayPareja = cuantos('pareja') < (d.limite.pareja || 0), hayAdmin = cuantos('admin') < (d.limite.admin || 0);
    const CARGOS = boda ? ['Wedding planner', 'Organizador/a', 'Familiar', 'Amigo/a', 'Fotógrafo/a'] : ['Organizador/a', 'Familiar', 'Amigo/a', 'Fotógrafo/a'];
    const opciones = [...(hayPareja ? [['pareja', 'Pareja']] : []), ...(hayAdmin ? [...CARGOS.map((x) => [x, x]), ['otro', 'Otro (escribirlo)']] : [])];
    const nombreAcc = el('input', { type: 'text', placeholder: tr('Nombre'), maxlength: 80, autocomplete: 'off', class: 'ad-buscar' });
    const email = el('input', { type: 'email', placeholder: 'mail@ejemplo.com', autocomplete: 'off', class: 'ad-buscar' });
    const rol = el('select', { class: 'ad-orden', 'aria-label': tr('Cargo') }, el('option', { value: '' }, tr('Cargo…')), opciones.map(([v, t]) => el('option', { value: v }, tr(t))));
    const otro = el('input', { type: 'text', placeholder: tr('Escribir el cargo'), maxlength: 60, class: 'ad-buscar', hidden: true });
    rol.addEventListener('change', () => { otro.hidden = rol.value !== 'otro'; if (!otro.hidden) otro.focus(); });
    const sumar = async () => {
      if (!rol.value) { aviso('Elegir el cargo', true); return; }
      const cargo = rol.value === 'otro' ? otro.value.trim() : rol.value === 'pareja' ? 'Pareja' : rol.value;
      if (!cargo) { aviso('Escribir el cargo', true); return; }
      try {
        await api('/accesos', { method: 'POST', body: JSON.stringify({ email: email.value, nombre: nombreAcc.value, cargo, rol: rol.value === 'pareja' ? 'pareja' : 'admin' }) });
        aviso(tr('Listo: le llegó un mail a {email} para entrar', { email: email.value })); cargar();
      } catch (e) { aviso(e.message, true); }
    };
    caja.replaceChildren(...[
      el('div', { class: 'envolver-tabla' }, el('table', { class: 'ad-tabla' }, el('tbody', {}, filas))),
      d.gestiona && opciones.length ? el('div', { class: 'ad-acceso-nuevo' }, el('h3', { class: 'ad-subtitulo' }, tr('Dar acceso')),
        el('div', { class: 'ad-barra ad-barra-acceso' }, nombreAcc, email, rol, otro, el('button', { type: 'button', class: 'btn', onclick: sumar }, tr('Dar acceso')))) : null,
      d.gestiona && !opciones.length ? el('p', { class: 'ayuda' }, tr(boda ? 'Ya están todos los lugares ocupados (pareja y 3 administradores). Para sumar a alguien, quitar a otro.' : 'Ya están los 3 administradores. Para sumar a alguien, quitar a otro.')) : null,
      !d.gestiona ? el('p', { class: 'ayuda' }, tr('Los accesos los cambian el titular o la pareja.')) : null].filter(Boolean));
  };
  cargar();
  cont.replaceChildren(el('div', { class: 'aq-tarjeta' },
    el('p', { class: 'aq-texto' }, tr('Quiénes pueden administrar el álbum (fotos, mensajes, diseño y ajustes). Cada uno entra con su mail, sin contraseña.'), ' ',
      tr(boda ? 'Se puede sumar a la pareja y hasta 3 administradores: wedding planner, organizador, un familiar…' : 'Se pueden sumar hasta 3 administradores: organizador, un familiar, el fotógrafo…')),
    caja));
}

// ── Pago: el mismo de las invitaciones (/api/tienda/cotizar y /comprar con el borrador). Sin plan elegido, primero los planes ──
let catalogo = null;
const precioDe = async (id) => {
  try { catalogo = catalogo || await fetch('/api/tienda/catalogo').then((r) => r.json()); } catch { catalogo = {}; }
  return (catalogo.productos || []).find((p) => p.id === `album-${id}`)?.precio?.texto || '';
};
async function abrirPago(plan) {
  if (D.demo) { aviso('Es un demo: acá no se paga. Crea tu álbum para activarlo.', true); return; } // README (ronda 186 b)
  if (!plan) { elegirPlan(); return; }
  if (plan !== D.evento.plan) { try { D = await api('', { method: 'PUT', body: JSON.stringify({ plan }) }); } catch (e) { aviso(e.message, true); return; } }
  const clave = D.evento.clave;
  const mail = D.usuario ? null : el('input', { type: 'email', required: true, placeholder: 'tu@mail.com', autocomplete: 'email' });
  const cupon = el('input', { type: 'text', placeholder: tr('Cupón (opcional)'), maxlength: 30 });
  const paisF = el('select', { class: 'campo-modal' });
  const medios = el('div', { class: 'opciones medios' });
  const total = el('p', { class: 'total' }, el('span', {}, tr('Total a pagar')), el('strong', {}, '…'));
  const error = el('p', { class: 'motivo' });
  const pagar = el('button', { type: 'button', class: 'btn btn-grande' }, tr('Pagar y activar'));
  const cuerpo = (extra = {}) => JSON.stringify({ borrador: { evento: ID, clave }, cupon: cupon.value, paisFact: paisF.value || undefined, ...extra });
  const cotizar = async () => {
    try {
      const r = await fetch('/api/tienda/cotizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: cuerpo() }).then((x) => x.json());
      if (!paisF.dataset.listo && r.paisIp) { window.AI_PAISES_FACT?.(paisF, r.paisIp); paisF.dataset.listo = '1'; }
      error.textContent = r.errorCupon || r.error || '';
      medios.replaceChildren(...(r.medios || []).map((m, i) => el('label', { class: 'opcion' }, el('input', { type: 'radio', name: 'medio', value: m.id, checked: i === 0 }),
        el('span', {}, ({ stripe: tr('Tarjeta'), mercadopago: 'Mercado Pago', paypal: 'PayPal', transfer: tr('Transferencia') })[m.id] || m.id, el('small', {}, m.antes ? `${m.texto} (${tr('antes')} ${m.antes})` : m.texto)))));
      if (r.medios?.length) total.lastChild.textContent = r.medios[0].texto;
    } catch { error.textContent = tr('No se pudo calcular el total. Revisar la conexión.'); }
  };
  cupon.addEventListener('change', cotizar); paisF.addEventListener('change', cotizar);
  const comprar = async (extra, boton) => {
    boton.disabled = true;
    try {
      const r = await fetch('/api/tienda/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: cuerpo(extra) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) }));
      if (!r.ok || !r.url) throw new Error(r.error || tr('No se pudo seguir con el pago'));
      location.href = r.url;
    } catch (e) { error.textContent = e.message; boton.disabled = false; }
  };
  pagar.addEventListener('click', () => { if (mail && !mail.reportValidity()) return; comprar({ email: mail?.value || '', medio: medios.querySelector('input:checked')?.value }, pagar); });
  const sinPagar = D.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-sec btn-chico btn-envolver', onclick: (e) => comprar({ medio: 'admin', sinPagar: true }, e.currentTarget) }, tr('Activar sin pagar (administración, prueba)')) : null;
  const p = PLANES[D.evento.plan];
  abrirModal(`${tr('Álbum QR')} ${p.nombre}`,
    D.evento.pagado === 'classic' ? el('p', { class: 'ayuda' }, tr('Pagas solo la diferencia. Las fotos y los ajustes quedan como están.')) : null,
    el('ul', { class: 'lista-secciones mp-incluye' }, p.lista.map((x) => el('li', {}, tr(x)))),
    total, mail ? el('label', { class: 'campo-modal' }, tr('Mail para recibir el acceso y la factura'), mail) : null,
    el('div', { class: 'campo-modal' }, tr('Medio de pago'), medios),
    window.AI_PAIS_COMPACTO ? window.AI_PAIS_COMPACTO(paisF) : el('label', { class: 'campo-modal' }, tr('País de facturación'), paisF),
    cupon, error, pagar, sinPagar);
  cotizar();
}
// Los tres planes, como en Albunear: Gratis (el que tiene en la prueba), Classic y Platinum
async function elegirPlan() {
  const tarjeta = (id, precio) => {
    const actual = planActual() === id;
    return el('div', { class: `ap-opcion${actual ? ' actual' : ''}${id === 'platinum' ? ' destacada' : ''}` },
      el('h3', {}, PLANES[id].nombre), el('p', { class: 'ap-precio' }, id === 'free' ? tr('Gratis') : precio || '…'),
      el('ul', {}, PLANES[id].lista.map((x) => el('li', {}, tr(x)))),
      actual ? el('p', { class: 'ap-actual' }, tr('Tu plan actual'))
        : id === 'free' ? null : el('button', { type: 'button', class: `btn${id === 'platinum' ? '' : ' btn-sec'}`, onclick: () => abrirPago(id) }, tr('Elegir {plan}', { plan: PLANES[id].nombre })));
  };
  const [pc, pp] = await Promise.all([precioDe('classic'), precioDe('platinum')]);
  abrirModal('Activa tu álbum', el('p', { class: 'ayuda' }, tr('Ya puedes probarlo gratis con tus invitados. Al activarlo se quitan los límites y todo lo que subieron se conserva.')),
    el('div', { class: 'ap-opciones' }, tarjeta('free'), tarjeta('classic', pc), tarjeta('platinum', pp)));
  $('#modal').classList.add('ap-modal-planes');
  $('#modal').addEventListener('close', () => $('#modal').classList.remove('ap-modal-planes'), { once: true });
}

// ── Montaje ──
async function iniciar() {
  // README (ronda 186 b): dentro del demo, sin la barra de arriba (la pone la página del demo)
  if (new URLSearchParams(location.search).get('enmarco') === '1') document.body.classList.add('ap-enmarco');
  try { D = await api(''); } catch (e) { $('#admin').replaceChildren(el('p', { class: 'ayuda', style: 'padding:24px' }, e.message)); return; }
  try { if (K) sessionStorage.setItem(`clave_${ID}`, K); } catch { /* sin almacenamiento */ }
  A = null;
  if (D.album?.link) {
    const ctx = {
      el, aviso, api, S: { evento: { id: ID, tipo: D.evento.tipo } },
      datos: { nombres: D.nombres, celebracion: { fecha: D.fecha }, secciones: { album: true }, album: { albunear: D.album.link } },
      redibujarAdmin: () => iniciar(),
    };
    const pagado = !!D.evento.pagado;
    const A0 = vistaAlbumQr(ctx, { tr, album: { link: D.album.link }, empresa: true, mejora: false, suelto: true, externo: true, irA, onMejorar: (plan) => abrirPago(D.evento.pagado ? 'platinum' : plan === 'platinum' ? 'platinum' : null),
      tarjetas: true, datosEvento: { tipos: D.tipos, tipo: D.evento.tipo, editable: !pagado || !!D.usuario?.admin,
        guardar: async (b) => { D = await api('', { method: 'PUT', body: JSON.stringify(b) }); ctx.datos.nombres = D.nombres; ctx.datos.celebracion = { fecha: D.fecha }; $('#titulo-evento').textContent = titulo(); },
        pedirCambio: () => window.open(wa(`${tr('¡Hola! Necesito cambiar un dato de mi Álbum QR')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, D.ayuda?.whatsapp), '_blank', 'noopener') } });
    try { await A0.listo; A = A0; } catch { A = null; }
  }
  $('#titulo-evento').textContent = titulo();
  document.title = `${titulo()} · ${tr('Álbum QR')}`;
  const pub = $('#btn-publicar');
  pub.hidden = planActual() === 'platinum'; pub.textContent = tr(D.evento.pagado ? 'Mejorar plan' : 'Activar'); pub.onclick = () => abrirPago(D.evento.pagado ? 'platinum' : null);
  const w = D.ayuda?.whatsapp;
  if (w) { const b = $('#btn-ayuda'); b.href = wa(`${tr('¡Hola! Necesito ayuda con mi Álbum QR')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, w); b.hidden = false; b.innerHTML = `<span class="texto">${tr('Asistencia')}</span>${ICONO_WA}`; }
  if (location.hash && SECCIONES.some(([x]) => x === location.hash.slice(1))) seccion = location.hash.slice(1);
  const q = new URLSearchParams(location.search);
  if (q.get('pago') === 'cancelado') aviso('El pago no se completó. Puedes intentarlo de nuevo con «Activar».', true);
  dibujar();
  if (D.puedeVerComoAdmin && !document.querySelector('.como-cliente')) {
    const b = el('button', { type: 'button', class: `como-cliente${COMO_CLIENTE ? ' activo' : ''}` }, COMO_CLIENTE ? '👁 Viendo como el cliente · Volver a administración' : '👁 Administración · Ver como el cliente');
    b.onclick = () => { try { sessionStorage.setItem('ai-como-cliente', COMO_CLIENTE ? '0' : '1'); } catch { /* */ } location.reload(); };
    document.body.append(b);
  }
}
iniciar();
