// README (ronda 186) · Panel del Álbum QR vendido en Amo Invitar! (src/album-qr/, Albunear detrás con Socios.ventaAlbum).
// «Resumen» (estado del plan, contadores, días, datos del evento y activar) y debajo el álbum completo (public/panel/album-qr.js,
// el mismo de las invitaciones Deluxe, en modo «empresa»: nada lleva a Albunear). Sin pagar, el álbum funciona en Gratis.
import { vistaAlbumQr } from '/panel/album-qr.js?v=186b';

const { id: ID, k: K } = JSON.parse(document.getElementById('album-datos').textContent);
const API = `/api/panel/${ID}`;
const $ = (s) => document.querySelector(s);
let D = null;      // datos del panel (Amo Invitar!)
let INFO = null;   // datos del álbum (Albunear: event, counts, plan)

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
const I = {
  fotos: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-8 9"/></svg>',
  videos: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="6" width="13" height="12" rx="3"/><path d="M16 10l5-3v10l-5-3z"/></svg>',
  fav: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/></svg>',
  ocultas: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c5 0 9 6 9 6a16 16 0 0 1-2.6 3.2M6.5 7.6C4.3 9.2 3 12 3 12s4 6 9 6c1.4 0 2.7-.4 3.9-1"/></svg>',
  mensajes: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4z"/></svg>',
  invitados: '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="9" cy="8" r="3.5"/><path d="M2.5 20c.8-3.4 3.4-5.5 6.5-5.5s5.7 2.1 6.5 5.5M16 4.8a3.5 3.5 0 0 1 0 6.4M18.5 14.8c1.5.9 2.6 2.6 3 5.2"/></svg>',
  estrella: '<svg viewBox="0 0 24 24" width="22" height="22" fill="currentColor"><path d="M12 2.8l2.8 5.8 6.3.9-4.6 4.4 1.1 6.3L12 17.2l-5.6 3 1.1-6.3L2.9 9.5l6.3-.9z"/></svg>',
};

// Lo que incluye cada plan (el detalle de Albunear, en corto)
const PLANES = {
  classic: { nombre: 'Classic', lista: ['Fotos ilimitadas en alta calidad', 'Videos Full HD de hasta 30 segundos', 'Sin marca de agua', '10 días para subir desde el evento', 'Slideshow en vivo para proyectar', 'Libro de visitas digital', 'Moderación de fotos', 'Descarga de todo en un ZIP', 'Álbum online durante 90 días'] },
  platinum: { nombre: 'Platinum', lista: ['Fotos ilimitadas en calidad original', 'Videos 4K de hasta 60 segundos', 'Foto de portada y diseños exclusivos', '30 días para subir desde el evento', 'Mensajes de voz en el libro de visitas', 'Álbum Momentos', 'Todo lo de Classic', 'Álbum online durante 2 años'] },
};
const titulo = () => [D.nombres?.a, D.nombres?.b].filter(Boolean).join(' & ') || tr('Mi álbum');
const nombrePlan = () => (D.evento.pagado ? `${tr('Álbum QR')} ${PLANES[D.evento.pagado].nombre}` : tr('Prueba gratis'));

// Días hasta el evento: anillo como el de Albunear (lleno desde la creación hasta el día del evento)
function anillo() {
  const f = D.fecha ? new Date(`${D.fecha}T12:00:00`) : null;
  if (!f || Number.isNaN(+f)) return null;
  const hoy = new Date(); hoy.setHours(12, 0, 0, 0);
  const dias = Math.round((f - hoy) / 86400000);
  const creado = INFO?.event?.createdAt ? new Date(INFO.event.createdAt * 1000) : new Date(hoy - 30 * 86400000);
  const total = Math.max(1, (f - creado) / 86400000);
  const p = dias <= 0 ? 1 : Math.max(0.03, Math.min(1, 1 - dias / total));
  const r = 52, c = 2 * Math.PI * r;
  const arriba = dias > 0 ? tr(dias === 1 ? 'falta' : 'faltan') : dias === 0 ? '' : tr('hace');
  const centro = dias === 0 ? tr('¡Hoy!') : String(Math.abs(dias));
  const abajo = dias === 0 ? '' : tr(Math.abs(dias) === 1 ? 'día' : 'días');
  return el('div', { class: 'ap-anillo', html: `<svg viewBox="0 0 128 128" width="128" height="128" aria-hidden="true"><circle cx="64" cy="64" r="${r}" fill="none" stroke="#e8ece9" stroke-width="10"/><circle cx="64" cy="64" r="${r}" fill="none" stroke="var(--verde, #2f6b52)" stroke-width="10" stroke-linecap="round" stroke-dasharray="${(c * p).toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 64 64)"/></svg>` },
    el('div', { class: 'ap-anillo-txt' }, el('small', {}, arriba), el('strong', {}, centro), el('small', {}, abajo)));
}

function tarjetaResumen() {
  const c = INFO?.counts || {};
  const fotos = Math.max(0, (c.total || 0) - (c.videos || 0));
  const dato = (ico, n, t) => el('div', { class: 'ap-dato' }, el('span', { class: 'ap-dato-ico', html: I[ico] }), el('strong', {}, String(n ?? 0)), el('small', {}, tr(t)));
  const max = INFO?.event?.planFeatures?.maxMedia;
  return el('section', { class: 'ad-tarjeta ap-resumen' },
    el('div', { class: 'ap-cabeza' },
      el('div', {}, el('p', { class: 'ap-kicker' }, tr('Resumen')), el('h2', {}, titulo()),
        el('p', { class: 'ap-estado' }, el('span', { class: `ap-chip${D.evento.pagado ? ' ok' : ''}` }, nombrePlan()),
          !D.evento.pagado && max ? el('span', { class: 'ap-nota' }, tr('Hasta {n} fotos, 48 horas para subir y marca de agua. Actívalo para quitar los límites.', { n: max })) : null)),
      anillo()),
    INFO ? el('div', { class: 'ap-datos' },
      dato('fotos', fotos, 'Fotos'), dato('videos', c.videos, 'Videos'), dato('fav', c.fav, 'Favoritas'),
      dato('ocultas', c.hidden, 'Ocultas'), dato('mensajes', c.messages, 'Mensajes'), dato('invitados', c.guests, 'Invitados activos')) : null);
}

// Elegir plan y activar (o pasar de Classic a Platinum pagando la diferencia)
function tarjetaPlan() {
  if (D.evento.pagado === 'platinum') {
    const pl = INFO?.plan;
    return pl?.title ? el('section', { class: 'ad-tarjeta ap-plan-activo' }, el('p', { class: 'ap-kicker' }, pl.kicker), el('h3', {}, pl.title), pl.lines?.length ? el('ul', {}, pl.lines.map((l) => el('li', {}, l))) : null) : null;
  }
  const opcion = (id) => {
    const p = PLANES[id];
    const actual = D.evento.pagado === id;
    return el('div', { class: `ap-opcion${D.evento.plan === id && !actual ? ' elegida' : ''}${actual ? ' actual' : ''}` },
      id === 'platinum' ? el('span', { class: 'ap-opcion-ico', html: I.estrella }) : null,
      el('h3', {}, `${tr('Álbum QR')} ${p.nombre}`),
      el('ul', {}, p.lista.map((x) => el('li', {}, tr(x)))),
      actual ? el('p', { class: 'ap-actual' }, tr('Tu plan actual'))
        : el('button', { type: 'button', class: `btn${id === 'platinum' ? '' : ' btn-sec'}`, onclick: () => abrirPago(id) }, tr(D.evento.pagado ? 'Pasar a Platinum' : 'Activar {plan}', { plan: p.nombre })));
  };
  return el('section', { class: 'ad-tarjeta ap-planes' },
    el('h3', {}, tr(D.evento.pagado ? 'Pasa tu álbum a Platinum' : 'Activa tu álbum')),
    el('p', { class: 'ayuda' }, tr(D.evento.pagado ? 'Pagas solo la diferencia. Las fotos y los ajustes quedan como están.' : 'Ya puedes probarlo gratis con tus invitados. Al activarlo se quitan los límites y todo lo que subieron se conserva.')),
    el('div', { class: 'ap-opciones' }, opcion('classic'), opcion('platinum')));
}

// Datos del evento: sin pagar se editan; pagado, se pide el cambio
function tarjetaDatos() {
  const libre = !D.evento.pagado || D.usuario?.admin;
  const tipo = el('select', { disabled: !libre }, D.tipos.map((t) => el('option', { value: t.id, selected: t.id === D.evento.tipo }, tr(t.nombre))));
  const a = el('input', { type: 'text', maxlength: 30, value: D.nombres?.a || '', disabled: !libre });
  const b = el('input', { type: 'text', maxlength: 30, value: D.nombres?.b || '', disabled: !libre });
  const fecha = el('input', { type: 'date', value: D.fecha || '', disabled: !libre });
  const filaB = el('label', { class: 'campo-modal' }, tr('Nombre 2'), b);
  const pintar = () => { filaB.hidden = tipo.value !== 'boda'; };
  tipo.addEventListener('change', pintar); pintar();
  const guardar = el('button', { type: 'button', class: 'btn btn-chico', onclick: async () => {
    if (!a.value.trim()) { aviso('Falta el nombre', true); return; }
    guardar.disabled = true;
    try { D = await api('', { method: 'PUT', body: JSON.stringify({ tipo: tipo.value, nombres: { a: a.value, b: b.value }, fecha: fecha.value }) }); aviso('Guardado'); dibujar(); } catch (e) { aviso(e.message, true); guardar.disabled = false; }
  } }, tr('Guardar'));
  const w = D.ayuda?.whatsapp;
  return el('section', { class: 'ad-tarjeta ap-datos-evento' },
    el('h3', {}, tr('Datos del evento')),
    el('div', { class: 'ap-form' }, el('label', { class: 'campo-modal' }, tr('Tipo de evento'), tipo), el('label', { class: 'campo-modal' }, tr('Nombre'), a), filaB, el('label', { class: 'campo-modal' }, tr('Fecha del evento'), fecha)),
    libre ? el('div', { class: 'ap-fila' }, guardar, el('small', { class: 'ayuda' }, tr('Al activarlo, los nombres y la fecha quedan fijos.')))
      : el('p', { class: 'ayuda' }, tr('Los nombres y la fecha quedaron fijos al activarlo. Si hay un error, escríbenos.'), ' ',
        w ? el('a', { class: 'btn-link', href: wa(`${tr('¡Hola! Necesito cambiar un dato de mi Álbum QR')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, w), target: '_blank', rel: 'noopener' }, tr('Solicitar cambio')) : null));
}

// ── Pago: el mismo de las invitaciones (/api/tienda/cotizar y /comprar con el borrador) ──
async function abrirPago(plan) {
  if (plan && plan !== D.evento.plan) { try { D = await api('', { method: 'PUT', body: JSON.stringify({ plan }) }); } catch (e) { aviso(e.message, true); return; } }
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
    el('ul', { class: 'lista-secciones mp-incluye' }, p.lista.map((x) => el('li', {}, tr(x)))),
    total, mail ? el('label', { class: 'campo-modal' }, tr('Mail para recibir el acceso y la factura'), mail) : null,
    el('div', { class: 'campo-modal' }, tr('Medio de pago'), medios),
    window.AI_PAIS_COMPACTO ? window.AI_PAIS_COMPACTO(paisF) : el('label', { class: 'campo-modal' }, tr('País de facturación'), paisF),
    cupon, error, pagar, sinPagar);
  cotizar();
}

// ── Montaje ──
let caja = null;
function dibujar() {
  $('#titulo-evento').textContent = titulo();
  document.title = `${titulo()} · ${tr('Álbum QR')}`;
  const pub = $('#btn-publicar');
  pub.hidden = !!D.evento.pagado; pub.textContent = tr('Activar'); pub.onclick = () => abrirPago();
  const partes = [tarjetaResumen()];
  if (D.sinDueno) {
    partes.push(el('section', { class: 'ad-tarjeta' }, el('h3', {}, tr('Inicia sesión para crear tu álbum')),
      el('p', { class: 'ayuda' }, tr('El álbum queda a tu nombre y lo encuentras siempre en «Mi cuenta».')),
      el('a', { class: 'btn', href: `/entrar?siguiente=${encodeURIComponent(location.pathname + location.search)}` }, tr('Entrar'))));
  } else if (D.album?.link) {
    // El álbum completo (QR y Link, Fotos, Momentos, Libro de visitas, Diseño, Moderar, Ajustes)
    if (!caja) {
      const ctx = {
        el, aviso, api, S: { evento: { id: ID, tipo: D.evento.tipo } },
        datos: { nombres: D.nombres, celebracion: { fecha: D.fecha }, secciones: { album: true }, album: { albunear: D.album.link } },
        redibujarAdmin: () => iniciar(),
      };
      caja = vistaAlbumQr(ctx, { tr, album: { link: D.album.link }, empresa: true, mejora: false, suelto: true });
    }
    partes.push(caja);
  } else {
    partes.push(el('section', { class: 'ad-tarjeta' }, el('p', { class: 'ayuda' }, tr('El álbum no responde en este momento. Prueba en un rato.'))));
  }
  partes.push(tarjetaPlan(), tarjetaDatos());
  $('#admin').replaceChildren(...partes.filter(Boolean));
}
async function cargarInfo() {
  if (!D.album?.link) return;
  try { INFO = await api('/albumqr', { method: 'POST', body: JSON.stringify({ accion: 'info', lang: String(window.AI_REGIONAL?.clave?.() || 'es').toLowerCase() }) }); } catch { INFO = null; }
}
async function iniciar() {
  try { D = await api(''); } catch (e) { $('#admin').replaceChildren(el('p', { class: 'ayuda', style: 'padding:24px' }, e.message)); return; }
  try { if (K) sessionStorage.setItem(`clave_${ID}`, K); } catch { /* sin almacenamiento */ }
  caja = null;
  await cargarInfo();
  dibujar();
  const w = D.ayuda?.whatsapp;
  if (w) { const b = $('#btn-ayuda'); b.href = wa(`${tr('¡Hola! Necesito ayuda con mi Álbum QR')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, w); b.hidden = false; b.innerHTML = `<span class="texto">${tr('Asistencia')}</span>${ICONO_WA}`; }
  const q = new URLSearchParams(location.search);
  if (q.get('pago') === 'cancelado') aviso('El pago no se completó. Puedes intentarlo de nuevo con «Activar».', true);
  if (D.puedeVerComoAdmin && !document.querySelector('.como-cliente')) {
    const b = el('button', { type: 'button', class: `como-cliente${COMO_CLIENTE ? ' activo' : ''}` }, COMO_CLIENTE ? '👁 Viendo como el cliente · Volver a administración' : '👁 Administración · Ver como el cliente');
    b.onclick = () => { try { sessionStorage.setItem('ai-como-cliente', COMO_CLIENTE ? '0' : '1'); } catch { /* */ } location.reload(); };
    document.body.append(b);
  }
}
iniciar();
