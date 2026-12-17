// README (ronda 184) · Panel del «Organizador de mesas y accesos» (src/mesas/). El mismo estilo del panel de las invitaciones
// (barra verde, menú lateral en la computadora, pestañas deslizables con ☰ y flecha en el celular, íconos en botones y títulos):
// Resumen · Invitados · Mesas (plano.js) · Diseño y ajustes · QR («Busca tu mesa») · Enviar pases · Control de acceso · Permisos.
// Sin activar (sin pagar) se arma todo; la página, los pases y el control de acceso funcionan al activarlo («Activar»).
import { leerPlanilla } from '/panel/planilla.js';
import { crearPlano } from './plano.js?v=185';
import { icono } from './iconos.js?v=185'; // README (ronda 185): compartidos con el panel de las invitaciones

const { id: ID, k: K } = JSON.parse(document.getElementById('mesas-datos').textContent);
const API = `/api/mesas/${ID}`;
const $ = (s) => document.querySelector(s);
let D = null;
let seccion = (() => { try { return sessionStorage.getItem(`mp-tab-${ID}`) || 'resumen'; } catch { return 'resumen'; } })();

// ── Utilidades ─────────────────────────────────────────────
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
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function api(ruta = '', opc = {}) {
  const r = await fetch(API + ruta, { ...opc, headers: { 'content-type': 'application/json', ...(K ? { 'x-clave': K } : {}), ...(opc.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw Object.assign(new Error(j.error || tr('No se pudo guardar. Revisar la conexión.')), { datos: j });
  return j;
}
let avisoT;
function aviso(texto, error = false) {
  const a = $('#aviso'); a.textContent = tr(texto); a.classList.toggle('error', !!error); a.hidden = false;
  clearTimeout(avisoT); avisoT = setTimeout(() => { a.hidden = true; }, error ? 5000 : 2400);
}
function estado(t) { const e = $('#estado-guardado'); if (e) e.textContent = tr(t); }
// README (ronda 185): sin pagar se puede armar y ver todo, pero no copiar links, enviar, descargar ni imprimir
function pedirActivar() {
  const d = abrirDialogo('Se habilita al activar', el('div', { class: 'mp-pedir-activar' },
    el('span', { class: 'mp-activar-ico', html: icono('candado', 26) }),
    el('p', {}, tr('Puedes armar y probar todo gratis. Para compartir los links, enviar los pases, descargar o imprimir el QR, las mesas y el plano, activa el organizador.')),
    el('div', { class: 'ad-botones ad-centro' }, el('button', { type: 'button', class: 'btn', onclick: () => { d.cerrar(); abrirPago(); } }, tr('Activar')))));
  return false;
}
const sinPagar = () => !D?.evento?.activo && (pedirActivar(), true);
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('.ad-contenido a[href^="https://wa.me"], .modal a[href^="https://wa.me"], [data-pago]');
  if (a && D && !D.evento?.activo) { e.preventDefault(); e.stopImmediatePropagation(); pedirActivar(); }
}, true);
const copiar = (t, msg = 'Copiado') => sinPagar() || (navigator.clipboard?.writeText(t) || Promise.reject()).then(() => aviso(msg), () => prompt(tr('Copiar:'), t));
function abrirModal(titulo, ...contenido) {
  const m = $('#modal');
  $('#modal-cuerpo').replaceChildren(el('div', { class: 'modal-cabeza' }, el('h2', { id: 'modal-titulo' }, tr(titulo)), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrarModal }, '✕')), ...contenido.filter(Boolean));
  if (!m.open) m.showModal();
}
function cerrarModal() { $('#modal').close(); }
$('#modal').addEventListener('click', (e) => { if (e.target === $('#modal')) cerrarModal(); });
// Ventana aparte (encima de #modal), como el «Cargar invitado» del panel de las invitaciones
function abrirDialogo(titulo, cuerpo) {
  const d = el('dialog', { class: 'modal dialogo' });
  const cerrar = () => d.close();
  d.append(el('div', { class: 'modal-cuerpo' }, el('div', { class: 'modal-cabeza' }, el('h2', {}, tr(titulo)), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrar }, '✕')), cuerpo));
  d.addEventListener('click', (e) => { if (e.target === d) cerrar(); });
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
  return { cerrar, d };
}
const wa = (texto, tel = '') => `https://wa.me/${String(tel || '').replace(/\D/g, '')}?text=${encodeURIComponent(texto)}`;
function imprimirHTML(titulo, cuerpo, css = '') {
  if (sinPagar()) return;
  const w = window.open('', '_blank');
  if (!w) { aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<link rel="stylesheet" href="${location.origin}/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="${location.origin}/comun/fonts/catalogo/catalogo.css">
<style>body{font:13px/1.45 Jost,system-ui,sans-serif;color:#1f2421;margin:18px}@media print{.no-imprimir{display:none}}${css}</style></head>
<body><p class="no-imprimir"><button onclick="print()">${esc(tr('Imprimir o guardar en PDF'))}</button></p>${cuerpo}
<script>Promise.all([...document.images].map(function(i){return i.decode().catch(function(){})})).then(function(){return document.fonts&&document.fonts.ready}).then(function(){setTimeout(function(){print()},400)})<\/script></body></html>`);
  w.document.close();
}
function descargarCSV(nombre, filas) {
  if (sinPagar()) return;
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob([`﻿${filas.map((f) => f.map(celda).join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); a.remove();
}
function qrSvg(texto, tam = 240, color = '#1f2421', fondo = '#fff', margen = 4) {
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  const n = q.getModuleCount(), c = tam / (n + margen * 2);
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${((x + margen) * c).toFixed(2)},${((y + margen) * c).toFixed(2)}h${c.toFixed(2)}v${c.toFixed(2)}h-${c.toFixed(2)}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}"><rect width="100%" height="100%" fill="${fondo}"/><path d="${d}" fill="${color}"/></svg>`;
}
function mostrarQR(link, titulo) {
  const svg = qrSvg(link, 260);
  abrirModal(titulo, el('div', { class: 'mp-qr-grande', html: svg }), el('p', { class: 'mp-link-chico' }, link),
    el('div', { class: 'ad-botones ad-centro' }, boton('Copiar link', () => copiar(link, 'Link copiado'), 'btn btn-sec btn-chico', 'copiar'),
      el('a', { class: 'btn btn-sec btn-chico', href: link, target: '_blank', rel: 'noopener' }, ico('ojo', 15), tr('Abrir')),
      boton('Descargar QR', () => pngDeSvg(svg, 1000).then((u) => bajar(u, 'qr.png')), 'btn btn-sec btn-chico', 'descargar')));
}
const pngDeSvg = (svg, tam) => new Promise((res) => {
  const img = new Image();
  img.onload = () => { const cv = Object.assign(document.createElement('canvas'), { width: tam, height: tam }); cv.getContext('2d').drawImage(img, 0, 0, tam, tam); res(cv.toDataURL('image/png')); };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
});
const bajar = (url, nombre) => { if (sinPagar()) return; const a = el('a', { href: url, download: nombre }); document.body.append(a); a.click(); a.remove(); };

// ── Íconos (el mismo trazo del panel de las invitaciones) ─────────────
const ICONO_WA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.3-.2Z"/></svg>';
const ico = (n, tam = 16) => el('span', { class: 'ad-ico', html: n === 'whatsapp' ? ICONO_WA : icono(n, tam) });
// README (ronda 185): los botones que copian, envían, descargan o imprimen llevan candado mientras no esté activo
const DE_PAGO = /copiar\(|imprimir[A-Z]|bajar\(|enviarEnTanda|navigator\.share|descargarCSV/;
const boton = (texto, onclick, clase = 'btn', icn = '') => el('button', { type: 'button', class: clase, 'data-pago': DE_PAGO.test(String(onclick)) ? '' : null, onclick: (e) => onclick(e.currentTarget) }, icn ? ico(icn) : null, tr(texto));
const enlace = (texto, href, clase = 'btn btn-sec', icn = '') => el('a', { class: clase, href, target: '_blank', rel: 'noopener' }, icn ? ico(icn) : null, tr(texto));
const tarjeta = (titulo, ...hijos) => el('section', { class: 'ad-tarjeta' }, titulo ? el('h2', {}, tr(titulo)) : null, ...hijos);
const ayuda = (t) => el('p', { class: 'ayuda' }, tr(t));

// ── Datos ──────────────────────────────────────────────────
const M = () => D.mesas;
const lista = () => D.invitados;
const activo = () => !!D.evento.activo;
const separar = (x) => String(x || '').split(',').map((s) => s.trim()).filter(Boolean);
const personasDe = (i) => Math.max(1, separar(i.integrantes).length) + (parseInt(i.pases, 10) || 0);
const totalPersonas = () => lista().reduce((s, i) => s + personasDe(i), 0);
const anfitriones = () => [['a', D.nombres?.a], ['b', D.nombres?.b]].filter(([, x]) => x).map(([k, x]) => ({ k, nombre: x, mesa: M().anfitriones?.[k] || '' }));
const titulo = () => [D.nombres?.a, D.nombres?.b].filter(Boolean).join(' & ') || M().titulo || tr('Mi evento');
const linkPase = (i) => D.links.pase + encodeURIComponent(i.codigo);
const mesaDe = (n) => M().plano?.mesas?.find((m) => String(m.n) === String(n));
const textoMesa = (n) => { const m = mesaDe(n); return n ? (m?.nombre ? `${tr('Mesa')} ${n} · ${m.nombre}` : `${tr('Mesa')} ${n}`) : tr('Sin mesa'); };
const sinMesa = () => lista().filter((i) => !String(i.mesa || '').trim());
const fechaTexto = (f) => { if (!f) return ''; try { return new Date(`${f}T12:00:00`).toLocaleDateString(window.AI_REGIONAL?.clave?.() || 'es', { day: 'numeric', month: 'long', year: 'numeric' }); } catch { return f; } };
const fechaHora = (iso) => { if (!iso) return ''; try { return new Date(iso).toLocaleString(window.AI_REGIONAL?.clave?.() || 'es', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }); } catch { return iso; } };
const nombreTipo = () => tr((D.tipos.find(([v]) => v === M().tipo) || [])[1] || '');

let guardarListaT, versionLista = 0;
function guardarLista(ya = false) {
  clearTimeout(guardarListaT); versionLista++;
  const v = versionLista;
  const enviar = async () => {
    try {
      const r = await api('/invitados', { method: 'PUT', body: JSON.stringify({ invitados: lista().filter((i) => String(i.nombre || '').trim()) }) });
      // Los nuevos reciben su código (para el pase): si no se tocó nada mientras se guardaba, la lista queda como la del servidor
      if (v === versionLista) r.invitados.forEach((n) => { const x = lista().find((i) => !i.codigo && i.nombre === n.nombre); if (x) x.codigo = n.codigo; });
      estado('Guardado ✓');
    } catch (e) { estado('Sin guardar'); aviso(e.message, true); }
  };
  estado('Guardando…');
  if (ya) return enviar();
  guardarListaT = setTimeout(enviar, 700);
  return null;
}
async function guardarAjustes(cambios, { silencio = false } = {}) {
  try {
    estado('Guardando…');
    const r = await api('', { method: 'PUT', body: JSON.stringify(cambios) });
    // El plano sigue siendo el mismo objeto (para no perder lo que se está moviendo); el resto, lo que devuelve el servidor
    // (el plano y los anfitriones de la pantalla mandan: un guardado de otra cosa no los pisa con la copia del servidor)
    const plano = D.mesas.plano, anf = D.mesas.anfitriones;
    D.mesas = { ...r.mesas, plano, anfitriones: anf };
    if (r.nombres) D.nombres = r.nombres;
    if ('fecha' in r) D.fecha = r.fecha;
    $('#titulo-evento').textContent = titulo();
    estado('Guardado ✓');
    if (!silencio) aviso('Guardado');
    return true;
  } catch (e) { estado('Sin guardar'); aviso(e.message, true); return false; }
}

// ── Estructura: menú lateral (computadora) y barra con pestañas deslizables, ☰ y flecha (celular) ──
const SECCIONES = [['resumen', 'Resumen'], ['invitados', 'Invitados'], ['mesas', 'Mesas'], ['diseno', 'Diseño y ajustes'], ['qr', 'QR'], ['pases', 'Enviar pases'], ['control', 'Control de acceso'], ['permisos', 'Permisos']];
const TITULO = { invitados: 'Lista de invitados', qr: 'Busca tu mesa', pases: 'Pases de entrada con QR' };
const ICONO_SEC = { resumen: 'resumen', invitados: 'invitados', mesas: 'mesas', diseno: 'diseno', qr: 'qr', pases: 'pases', control: 'control', permisos: 'permisos' };
const cerrarLateral = () => { $('#admin .ad-lateral')?.classList.remove('abierta'); document.body.classList.remove('sin-scroll'); };
addEventListener('keydown', (e) => { if (e.key === 'Escape') cerrarLateral(); });
function irA(id) {
  seccion = id; try { sessionStorage.setItem(`mp-tab-${ID}`, id); } catch { /* nada */ }
  cerrarLateral(); dibujar(); $('#admin .ad-cuerpo')?.scrollTo?.({ top: 0 });
}
function dibujar() {
  const caja = $('#admin');
  let menu = caja.querySelector('.ad-menu');
  if (!menu) {
    menu = el('nav', { class: 'ad-menu', 'aria-label': tr('Organizador') }, SECCIONES.map(([id, t]) => el('button', { type: 'button', class: 'ad-tab', 'data-id': id, onclick: () => irA(id) }, el('span', { class: 'ad-tab-ico', html: icono(ICONO_SEC[id], 16) }), tr(t))));
    const mas = el('button', { type: 'button', class: 'ad-menu-mas', 'aria-label': tr('Ver más opciones'), html: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>',
      onclick: () => menu.scrollBy({ left: menu.clientWidth * 0.6, behavior: 'smooth' }) });
    const flecha = () => { mas.hidden = menu.scrollLeft + menu.clientWidth >= menu.scrollWidth - 4; };
    menu.addEventListener('scroll', flecha, { passive: true }); addEventListener('resize', flecha);
    const lateral = el('nav', { class: 'ad-lateral', 'aria-label': tr('Secciones del organizador') },
      el('div', { class: 'ad-lateral-cabeza' }, el('strong', {}, tr('Organizador de mesas y accesos')), el('button', { type: 'button', class: 'btn-icono', 'aria-label': 'Cerrar', onclick: cerrarLateral }, '✕')),
      el('p', { class: 'mp-lateral-titulo' }, tr('Organizador de mesas y accesos')),
      ...SECCIONES.map(([id, t]) => el('button', { type: 'button', class: 'ad-lado', 'data-id': id, onclick: () => irA(id) }, el('span', { class: 'num', html: icono(ICONO_SEC[id], 15) }), el('span', { class: 'nombre' }, tr(t)))));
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
  document.body.classList.toggle('mp-en-mesas', seccion === 'mesas');
  document.body.classList.toggle('mp-sin-pago', !activo()); // README (ronda 185)
  const nombreSec = TITULO[seccion] || (SECCIONES.find(([x]) => x === seccion) || [])[1] || '';
  const tituloSec = el('h2', { class: 'ad-titulo-sec' }, el('span', { class: 'ico-titulo', html: icono(ICONO_SEC[seccion], 22) }), tr(nombreSec));
  const vista = (VISTAS[seccion] || VISTAS.resumen)();
  caja.querySelector('.ad-contenido').replaceChildren(tituloSec, ...[].concat(vista).filter(Boolean));
}

// Aviso de «sin activar» (para las pestañas que lo necesitan)
const avisoActivar = (texto) => (activo() ? null : el('div', { class: 'mp-activar' }, el('span', { class: 'mp-activar-ico', html: icono('candado', 22) }),
  el('div', {}, el('strong', {}, tr('Todavía no está activo')), el('p', {}, tr(texto))), boton('Activar', () => abrirPago(), 'btn')));

// ── Resumen ──────────────────────────────────────────────
function vistaResumen() {
  const conMesa = lista().filter((i) => String(i.mesa || '').trim());
  const personasConMesa = conMesa.reduce((s, i) => s + personasDe(i), 0) + anfitriones().filter((a) => a.mesa).length;
  const total = totalPersonas() + anfitriones().length;
  const mesas = M().plano?.mesas || [];
  const sillas = mesas.reduce((s, m) => s + (Number(m.sillas) || 0), 0);
  const enviados = lista().filter((i) => i.enviado).length, abrieron = lista().filter((i) => i.abierto).length;
  const llegaron = lista().reduce((s, i) => s + (Number(i.llegaron) || 0), 0);
  // 1. Cuenta regresiva
  const DIA = 86400000, f = D.fecha;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const dEv = f ? Math.round((new Date(`${f}T00:00:00`) - hoy) / DIA) : null;
  const pct = dEv == null ? 0 : dEv <= 0 ? 1 : Math.max(0.03, Math.min(1, 1 - dEv / 365));
  const anillo = `<svg viewBox="0 0 120 120" aria-hidden="true"><circle cx="60" cy="60" r="52" class="rs-anillo-fondo"/><circle cx="60" cy="60" r="52" class="rs-anillo-valor" stroke-dasharray="${(pct * 326.7).toFixed(1)} 326.7" transform="rotate(-90 60 60)"/></svg>`;
  const caja = (clase, ...h) => el('section', { class: `ad-tarjeta rs-caja ${clase}` }, ...h);
  const tit = (t) => el('h3', { class: 'rs-titulo' }, tr(t));
  const faltan = caja('rs-faltan', tit(M().tipo === 'boda' ? 'Faltan para la boda' : 'Faltan para el evento'),
    el('div', { class: 'rs-anillo', html: anillo }, el('div', { class: 'rs-anillo-num' }, dEv != null && dEv <= 0
      ? el('strong', { class: 'texto' }, tr(dEv === 0 ? 'Hoy es el gran día' : 'Evento finalizado'))
      : [el('strong', {}, dEv == null ? '—' : String(dEv)), el('span', {}, dEv == null ? tr('Falta la fecha') : dEv === 1 ? tr('día') : tr('días'))])),
    f ? el('small', { class: 'mp-fecha' }, fechaTexto(f)) : null);
  const n = (num, t, cl) => el('div', { class: `rs-n ${cl}` }, el('strong', {}, String(num)), el('span', {}, tr(t)));
  const conteo = caja('rs-conteo-caja', tit('Invitados y mesas'), el('div', { class: 'rs-conteo' }, n(total, 'Personas', 'total'), n(personasConMesa, 'Con mesa', 'si'), n(Math.max(0, total - personasConMesa), 'Sin mesa', total - personasConMesa ? 'pend' : 'si'), n(mesas.length, `${tr('Mesas')} · ${sillas} ${tr('sillas')}`, 'total')),
    boton('Armar las mesas', () => irA('mesas'), 'btn btn-sec btn-chico', 'mesas'));
  // Pasos
  const hecho = {
    invitados: lista().length > 0,
    mesas: mesas.length > 0 && lista().length > 0 && !sinMesa().length,
    diseno: !!(M().estilo?.foto || (M().estilo?.paleta && M().estilo.paleta !== 'blanco') || (M().estilo?.fuente && M().estilo.fuente !== D.fuentes[0].id)),
    activar: activo(), qr: !!M().qrListo, pases: lista().length > 0 && enviados >= lista().length, control: llegaron > 0,
  };
  const pasos = [['invitados', 'Cargar la lista de invitados', 'invitados'], ['mesas', 'Armar el plano y sentar a todos', 'mesas'], ['diseno', 'Elegir el diseño de «Busca tu mesa»', 'diseno'],
    ['activar', 'Activar el organizador', null], ['qr', 'Imprimir o compartir el QR de «Busca tu mesa»', 'qr'], ['pases', 'Enviar los pases de entrada', 'pases'], ['control', 'El día del evento: control de acceso', 'control']];
  const hechos = pasos.filter(([k]) => hecho[k]).length;
  const listaPasos = caja('mp-pasos-caja', el('div', { class: 'mp-pasos-cabeza' }, tit('Paso a paso'), el('span', { class: 'mp-pasos-n' }, `${hechos}/${pasos.length}`)),
    el('div', { class: 'mp-progreso', style: `--avance:${(hechos / pasos.length) * 100}%` }),
    el('ol', { class: 'mp-pasos' }, pasos.map(([k, t, ir], i) => el('li', { class: hecho[k] ? 'hecho' : '' },
      el('span', { class: 'mp-check', html: hecho[k] ? icono('check', 15) : String(i + 1) }), el('span', { class: 'mp-paso-txt' }, tr(t)),
      hecho[k] ? null : boton(k === 'activar' ? 'Activar' : 'Ir', () => (ir ? irA(ir) : abrirPago()), k === 'activar' ? 'btn btn-chico' : 'btn btn-sec btn-chico')))));
  // Compartir: «Busca tu mesa» y control de acceso
  const msgBusca = `${tr('Encuentra tu mesa para {nombres}:', { nombres: titulo() })}\n${D.links.publico}`;
  const busca = caja('mp-compartir-caja', tit('Busca tu mesa'), el('div', { class: 'mp-mini-qr', html: qrSvg(D.links.publico, 140) }),
    el('p', { class: 'mp-link-chico' }, D.links.publico),
    el('div', { class: 'mp-botones-2' }, enlace('WhatsApp', wa(msgBusca), 'btn btn-wa btn-chico', 'whatsapp'), boton('Copiar', () => copiar(D.links.publico, 'Link copiado'), 'btn btn-sec btn-chico', 'copiar'),
      boton('Tarjeta con QR', () => irA('qr'), 'btn btn-sec btn-chico', 'qr'), enlace('Ver', activo() ? D.links.publico : D.links.vista, 'btn btn-sec btn-chico', 'ojo')));
  const control = caja('mp-compartir-caja', tit('Control de acceso'),
    el('div', { class: 'rs-dos' }, el('div', { class: 'rs-dato' }, el('span', {}, tr('Llegaron')), el('strong', {}, String(llegaron))), el('div', { class: 'rs-dato' }, el('span', {}, tr('Faltan')), el('strong', {}, String(Math.max(0, totalPersonas() - llegaron))))),
    activo() ? el('div', { class: 'mp-botones-2' }, enlace('Abrir', D.links.recepcion, 'btn btn-chico', 'control'), enlace('WhatsApp', wa(`${tr('Link para el control de acceso de {nombres} (lista y lector de QR):', { nombres: titulo() })}\n${D.links.recepcion}`), 'btn btn-wa btn-chico', 'whatsapp'),
      boton('Copiar', () => copiar(D.links.recepcion, 'Link copiado'), 'btn btn-sec btn-chico', 'copiar'), boton('QR del link', () => mostrarQR(D.links.recepcion, 'Control de acceso'), 'btn btn-sec btn-chico', 'qr'))
      : el('p', { class: 'ayuda' }, tr('Se habilita al activar el organizador.')));
  const pases = caja('mp-compartir-caja', tit('Pases de entrada'),
    el('div', { class: 'rs-dos' }, el('div', { class: 'rs-dato' }, el('span', {}, tr('Enviados')), el('strong', {}, `${enviados}/${lista().length}`)), el('div', { class: 'rs-dato' }, el('span', {}, tr('Lo abrieron')), el('strong', {}, String(abrieron)))),
    el('div', { class: 'mp-botones-2' }, boton('Enviar pases', () => irA('pases'), 'btn btn-wa btn-chico', 'whatsapp'), boton('Imprimir pases', () => imprimirPases(), 'btn btn-sec btn-chico', 'imprimir')));
  const rapidos = el('div', { class: 'rs-rapidos' },
    enlace('Ver «Busca tu mesa»', activo() ? D.links.publico : D.links.vista, 'btn btn-sec rs-ver', 'ojo'),
    boton('Armar las mesas', () => irA('mesas'), 'btn rs-oscuro', 'mesas'), boton('Enviar pases', () => irA('pases'), 'btn rs-oscuro', 'pases'));
  return [rapidos, avisoActivar('Puedes cargar la lista y armar las mesas desde ya. Al activarlo se habilitan la página «Busca tu mesa», los pases de entrada y el control de acceso.'),
    el('div', { class: 'mp-res-grilla' }, faltan, conteo, listaPasos), el('div', { class: 'mp-res-grilla mp-res-3' }, busca, pases, control)];
}

// ── Invitados (el mismo componente de la lista de las invitaciones) ──
let PREFIJOS = null;
const cargarPrefijos = () => (PREFIJOS ? Promise.resolve(PREFIJOS) : fetch('/panel/prefijos.json').then((r) => r.json()).then((x) => (PREFIJOS = x)).catch(() => (PREFIJOS = {})));
const zonaNavegador = () => { try { return Intl.DateTimeFormat().resolvedOptions().timeZone; } catch { return ''; } };
const prefijoEvento = () => PREFIJOS?.[zonaNavegador()] || null;
function telInternacional(t) {
  let n = String(t || '').trim();
  if (!n) return '';
  if (n.startsWith('+')) return '+' + n.slice(1).replace(/\D/g, '');
  if (n.startsWith('00')) return '+' + n.slice(2).replace(/\D/g, '');
  const p = prefijoEvento();
  n = n.replace(/\D/g, '').replace(/^0+/, '');
  if (!p || !n) return n;
  if (p.cod === '+54') {
    if (n.length === 12) for (const c of [2, 3, 4]) if (n.substr(c, 2) === '15') { n = n.slice(0, c) + n.slice(c + 2); break; }
    if (!n.startsWith('9')) n = `9${n}`;
  }
  return p.cod + n;
}
let verFamilias = false, verTel = false;
const NUEVA = '__nueva', OTRA = '__otra';
const mesasUsadas = () => [...new Set([...(M().plano?.mesas || []).map((m) => String(m.n)), ...lista().map((i) => String(i.mesa ?? '').trim()).filter(Boolean)])].sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
const selPases = (valor, alCambiar) => {
  const n = parseInt(valor, 10) || 0;
  const s = el('select', { 'aria-label': tr('Pases extra') }, el('option', { value: '0' }, tr('Sin pases')),
    ...[1, 2, 3, 4, 5, ...(n > 5 ? [n] : [])].map((k) => el('option', { value: String(k) }, k === 1 ? tr('1 pase') : tr('{n} pases', { n: k }))),
    el('option', { value: OTRA }, tr('Otra cantidad…')));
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
  const s = el('select', { 'aria-label': tr('Mesa') }, el('option', { value: '' }, tr('Sin mesa')),
    ...usadas.map((x) => el('option', { value: x }, textoMesa(x))),
    el('option', { value: NUEVA }, tr('Mesa {n} (nueva)', { n: sig })), el('option', { value: OTRA }, tr('Otra mesa…')));
  s.value = m;
  s.addEventListener('change', () => {
    if (s.value === NUEVA) { alCambiar(sig); return; }
    if (s.value !== OTRA) { alCambiar(s.value); return; }
    const x = prompt(tr('Número o nombre de la mesa'), m);
    if (x != null) alCambiar(x.trim().slice(0, 10)); else s.value = m;
  });
  return s;
};
// Una mesa nueva elegida desde la lista también aparece en el plano
function asegurarMesa(n) {
  if (!n || mesaDe(n)) return;
  const ms = M().plano.mesas;
  const i = ms.length;
  ms.push({ id: `m${Math.random().toString(36).slice(2, 8)}`, n: String(n), nombre: '', forma: 'redonda', sillas: Number(M().asientos) || 10, x: 160 + (i % 5) * 190, y: 160 + Math.floor(i / 5) * 190, rot: 0 });
  guardarAjustes({ plano: M().plano }, { silencio: true });
}
// Ventana «Cargar invitado» / «Editar invitado»
function editarInvitado(i = null, { alGuardar } = {}) {
  const nuevo = !i, item = i ? { ...i } : { nombre: '', pases: 0, mesa: '', telefono: '', integrantes: '' };
  const nombre = el('input', { type: 'text', value: item.nombre || '', maxlength: 80, autocomplete: 'off', placeholder: tr('Nombre y apellido') });
  const tel = el('input', { type: 'tel', value: item.telefono || '', inputmode: 'tel', autocomplete: 'off', placeholder: `${prefijoEvento()?.cod || '+1'} 111 111 111` });
  const fam = el('input', { type: 'text', value: item.integrantes || '', placeholder: tr('Solo si es familia: Juan, Ana…') });
  const pases = selPases(item.pases, (v) => { item.pases = v; }), mesa = selMesa(item.mesa, (v) => { item.mesa = v; });
  const fila = (et, c, ay) => el('label', { class: 'inv-campo' }, el('span', {}, tr(et)), c, ay ? el('small', { class: 'ayuda' }, tr(ay)) : null);
  const aplicar = () => {
    const n = nombre.value.trim();
    if (!n) { nombre.focus(); aviso('Falta el nombre', true); return false; }
    Object.assign(item, { nombre: n, telefono: telInternacional(tel.value.trim()), integrantes: fam.value.trim() });
    if (item.telefono) verTel = true;
    if (item.integrantes) verFamilias = true;
    if (nuevo) lista().push(item); else Object.assign(i, item);
    asegurarMesa(item.mesa);
    guardarLista(); (alGuardar || redibujarVista)();
    return true;
  };
  const { cerrar } = abrirDialogo(nuevo ? 'Cargar invitado' : 'Editar invitado', el('form', { class: 'inv-form', onsubmit: (e) => { e.preventDefault(); if (aplicar()) cerrar(); } },
    fila('Nombre', nombre), fila('WhatsApp', tel, 'Opcional: el pase sale directo a su número.'),
    fila('Integrantes (familia)', fam, 'Un solo pase para toda la familia.'),
    el('div', { class: 'inv-form-dos' }, fila('Pases extra', pases), fila('Mesa', mesa)),
    el('div', { class: 'ad-botones' }, el('button', { type: 'submit', class: 'btn' }, tr(nuevo ? 'Agregar' : 'Guardar')),
      nuevo ? el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { if (aplicar()) { cerrar(); editarInvitado(null, { alGuardar }); } } }, tr('Agregar y cargar otro')) : null)));
  setTimeout(() => nombre.focus(), 50);
}
let planoActual = null;
const redibujarVista = () => { if (seccion === 'mesas' && planoActual) planoActual.refrescar(); else dibujar(); };
function vistaInvitados() {
  const caja = el('div', { class: 'inv-caja' });
  if (!PREFIJOS) cargarPrefijos().then(() => { if (seccion === 'invitados') dibujar(); });
  verFamilias = verFamilias || lista().some((i) => i.integrantes);
  verTel = verTel || lista().some((i) => i.telefono);
  const sumar = (filas) => {
    const nuevas = filas.filter((x) => x.nombre);
    if (nuevas.some((x) => x.telefono)) verTel = true;
    lista().push(...nuevas);
    nuevas.forEach((x) => asegurarMesa(x.mesa));
    guardarLista(); dibujar();
    aviso(nuevas.length ? tr('{n} invitados sumados', { n: nuevas.length }) : 'No se encontraron nombres en el archivo', !nuevas.length);
  };
  const archivo = el('input', { type: 'file', accept: '.xlsx,.csv,.txt,.vcf,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv,text/vcard,text/x-vcard' });
  archivo.addEventListener('change', async () => {
    const a = archivo.files[0]; if (!a) return;
    try { sumar((await leerPlanilla(a)).map((i) => ({ ...i, telefono: telInternacional(i.telefono) }))); } catch (e) { aviso(e.message || 'No se pudo leer el archivo', true); }
    archivo.value = '';
  });
  const hayAgenda = 'contacts' in navigator && 'select' in (navigator.contacts || {});
  const guia = () => abrirDialogo('Guía para cargar invitados', el('div', { class: 'inv-guia' },
    el('p', {}, tr('Puedes cargarlos uno a uno, elegirlos desde la agenda de contactos (en el celular) o subir un archivo Excel, CSV o de contactos (.vcf).')),
    el('p', {}, tr('Puedes descargar nuestra planilla modelo, completarla en Excel y luego subirla. Si ya tienes una lista en Excel, para que se reconozca es importante que esté armada así:')),
    el('p', {}, tr('Columnas: nombre, pases extra y mesa (y, si se quiere, integrantes y teléfono). Si la planilla tiene títulos ("Nombre", "Pases", "Mesa", "Integrantes", "Teléfono"…) se reconocen solos, en cualquier orden.')),
    el('p', {}, tr('Contactos del iPhone: en la app Contactos, mantener apretada una lista (o un contacto) → Exportar → guardar el archivo .vcf y subirlo aquí.'))));
  const desdeAgenda = async () => {
    if (!hayAgenda) { guia(); return; }
    try { const cs = await navigator.contacts.select(['name', 'tel'], { multiple: true }); sumar(cs.map((c) => ({ nombre: String((c.name || [])[0] || '').slice(0, 80), telefono: telInternacional((c.tel || [])[0]), pases: 0, mesa: '' }))); } catch { /* canceló */ }
  };
  const quitar = (i) => { if (!confirm(tr('¿Quitar a {nombre} de la lista?', { nombre: i.nombre || '—' }))) return; lista().splice(lista().indexOf(i), 1); guardarLista(); dibujar(); };
  const chip = (icn, sel) => el('label', { class: `inv-chip${sel.value && sel.value !== '0' ? ' con-valor' : ''}` }, el('span', { class: 'inv-chip-ico', html: icono(icn, 14) }), sel);
  const buscar = el('input', { type: 'search', class: 'ad-buscar', placeholder: tr('Buscar invitado…'), autocomplete: 'off', name: 'buscar-invitado' });
  const cuerpo = el('div', { class: 'inv-filas' });
  const pintarFilas = () => {
    const q = buscar.value.trim().toLowerCase();
    const vis = lista().filter((i) => !q || `${i.nombre} ${i.integrantes || ''}`.toLowerCase().includes(q));
    cuerpo.replaceChildren(...(vis.length ? vis.map((i) => el('div', { class: 'inv-fila' },
      el('div', { class: 'inv-quien' }, el('strong', {}, i.nombre || '—'), el('small', {}, [i.telefono, i.integrantes ? tr('Familia: {x}', { x: i.integrantes }) : ''].filter(Boolean).join(' · '))),
      el('div', { class: 'inv-chips' },
        chip('invitados', selPases(i.pases, (v) => { i.pases = v; guardarLista(); dibujar(); })),
        chip('mesas', selMesa(i.mesa, (v) => { i.mesa = v; asegurarMesa(v); guardarLista(); dibujar(); }))),
      el('div', { class: 'inv-iconos' },
        el('button', { type: 'button', class: 'btn-icono', title: tr('Editar'), 'aria-label': tr('Editar a {nombre}', { nombre: i.nombre }), html: icono('editar', 17), onclick: () => editarInvitado(i) }),
        el('button', { type: 'button', class: 'btn-icono', title: tr('Quitar'), 'aria-label': tr('Quitar a {nombre}', { nombre: i.nombre }), html: icono('quitar', 17), onclick: () => quitar(i) }))))
      : [el('p', { class: 'ayuda inv-vacia' }, tr(lista().length ? 'No hay invitados con ese nombre.' : 'Todavía no hay invitados. Agrégalos uno a uno o súbelos desde un archivo.'))]));
  };
  buscar.addEventListener('input', pintarFilas);
  const base = lista().reduce((s, i) => s + Math.max(1, separar(i.integrantes).length), 0), personas = totalPersonas();
  const total = el('span', { class: 'inv-total' }, `${personas === 1 ? tr('1 invitado') : tr('{n} invitados', { n: personas })}${personas !== base ? ` (${tr('{n} sin contar pases', { n: base })})` : ''}`);
  const casilla = (marcado, texto, sub, alCambiar) => el('label', { class: 'inv-casilla' }, el('input', { type: 'checkbox', checked: marcado, onchange: (e) => alCambiar(e.target.checked) }), el('span', {}, el('strong', {}, tr(texto)), el('small', {}, tr(sub))));
  pintarFilas();
  caja.append(
    el('div', { class: 'inv-casillas' },
      casilla(verFamilias, 'Incluir familias', 'Un solo pase para toda la familia', (v) => { verFamilias = v; dibujar(); }),
      casilla(verTel, 'Incluir teléfonos', 'El pase por WhatsApp sale directo a su número', (v) => { verTel = v; dibujar(); })),
    el('div', { class: 'inv-acciones' }, el('button', { type: 'button', class: 'btn inv-agregar', onclick: () => editarInvitado() }, el('span', { 'aria-hidden': 'true' }, '＋ '), tr('Agregar invitado')), total),
    el('div', { class: 'inv-acciones inv-cargas' },
      el('label', { class: 'btn btn-sec btn-chico' }, archivo, ico('subir', 15), tr('Subir Excel, CSV o contactos (.vcf)')),
      el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: desdeAgenda }, ico('invitados', 15), tr('Elegir de mis contactos')),
      el('a', { class: 'btn-link inv-link', href: '/panel/plantilla-invitados.xlsx', download: 'invitados.xlsx' }, ico('descargar', 15), tr('Descargar planilla modelo')),
      el('button', { type: 'button', class: 'btn-link inv-link', onclick: guia }, tr('Ayuda')),
      el('button', { type: 'button', class: 'btn-link inv-link', onclick: () => descargarCSV('invitados.csv', [['Nombre', 'Pases', 'Mesa', 'Integrantes', 'Teléfono'], ...lista().map((i) => [i.nombre, i.pases || 0, i.mesa || '', i.integrantes || '', i.telefono || ''])]) }, ico('descargar', 15), tr('Descargar la lista (Excel)'))),
    ...(lista().length > 6 ? [buscar] : []), // README (ronda 185): append(null) escribía «null»
    cuerpo);
  return [tarjeta(null, caja)];
}

// ── Mesas (plano.js) ──
function vistaMesas() {
  planoActual = crearPlano({ D, el, icono, aviso, tr, estado, guardarAjustes, guardarLista, abrirModal, cerrarModal, personasDe, editarInvitado: (i) => editarInvitado(i), titulo, imprimirHTML });
  return [planoActual.raiz];
}

// ── Diseño y ajustes ──
function vistaDiseno() {
  const m = M();
  // Datos del evento: sin activar se cambian directo; activado, quedan fijos y se piden con «Solicitar cambio»
  const dos = m.tipo === 'boda';
  const fijo = activo();
  const inp = (v, ph, tipo = 'text') => el('input', { type: tipo, value: v || '', placeholder: tr(ph), maxlength: 30, disabled: fijo });
  const tipo = el('select', { disabled: fijo }, D.tipos.map(([v, t]) => el('option', { value: v, selected: v === m.tipo }, tr(t))));
  const a = inp(D.nombres?.a, dos ? 'Nombre 1' : 'Nombre'), b = inp(D.nombres?.b, 'Nombre 2'), fecha = inp(D.fecha, '', 'date');
  const guardarDatos = () => guardarAjustes({ tipo: tipo.value, nombres: { a: a.value.trim(), b: b.value.trim() }, fecha: fecha.value }).then(() => dibujar());
  if (!fijo) { [a, b, fecha].forEach((x) => x.addEventListener('change', guardarDatos)); tipo.addEventListener('change', guardarDatos); }
  const campo = (t, c) => el('label', { class: 'campo-modal' }, tr(t), c);
  const pendiente = (D.cambios || []).find((c) => c.estado === 'abierto');
  const datos = tarjeta('Datos del evento',
    el('div', { class: 'mp-dos' }, campo('Tipo de evento', tipo), campo('Fecha', fecha)),
    el('div', { class: 'mp-dos' }, campo(dos ? 'Nombre 1' : 'Nombre', a), dos ? campo('Nombre 2', b) : null),
    fijo ? el('p', { class: 'ayuda' }, tr('Con el organizador activo, los nombres y la fecha quedan fijos. Si hay un error, solicita el cambio.'), ' ', el('button', { type: 'button', class: 'btn-link', onclick: pedirCambio }, tr('Solicitar cambio'))) : null,
    pendiente ? el('p', { class: 'mp-pendiente' }, tr('Cambio pedido · Pendiente de revisión')) : null,
    ...(D.cambios || []).filter((c) => c.estado !== 'abierto').slice(0, 2).map((c) => el('p', { class: 'ayuda' }, `${c.estado === 'aplicado' ? '✓ ' + tr('Cambio aplicado') : '✗ ' + tr('Cambio rechazado')}${c.nota ? ` · ${c.nota}` : ''}`)));
  // Ajustes: idioma de la página y link
  const NOMBRES_IDIOMA = { es: 'Español neutro', 'es-ar': 'Español (vos)', 'es-es': 'Español de España', en: 'English', 'pt-br': 'Português (Brasil)', 'pt-pt': 'Português (Portugal)', fr: 'Français', it: 'Italiano', de: 'Deutsch', nl: 'Nederlands', ca: 'Català', zh: '中文（简体）' };
  const idioma = el('select', {}, D.idiomas.map((x) => el('option', { value: x, selected: x === m.idioma }, NOMBRES_IDIOMA[x] || x)));
  idioma.addEventListener('change', () => guardarAjustes({ idioma: idioma.value }).then(recargarPrevia));
  const slug = el('input', { type: 'text', value: m.slug, maxlength: 40, autocomplete: 'off', class: 'mp-slug-input' });
  const base = D.links.publico.replace(/\/[^/]*$/, '/');
  const guardarSlug = async (btn) => {
    btn.disabled = true;
    try { const r = await api('', { method: 'PUT', body: JSON.stringify({ slug: slug.value }) }); D.mesas = { ...r.mesas, plano: M().plano }; await recargar(); aviso('Link guardado'); dibujar(); } catch (e) { aviso(e.message, true); }
    btn.disabled = false;
  };
  const ajustes = tarjeta('Ajustes',
    campo('Idioma de la página', idioma),
    el('div', { class: 'campo-modal' }, tr('Link de «Busca tu mesa»'), el('div', { class: 'mp-slug' }, el('span', {}, base.replace(/^https?:\/\//, '')), slug),
      el('div', { class: 'ad-botones' }, boton('Guardar link', guardarSlug, 'btn btn-chico', 'link'), boton('Copiar', () => copiar(D.links.publico, 'Link copiado'), 'btn btn-sec btn-chico', 'copiar'))),
    ayuda('Solo letras, números y guiones. Si lo cambias después de imprimir el QR, el QR viejo deja de funcionar.'));
  // Estilo: primero la foto (con encuadre y zoom), después la paleta y la tipografía
  const e = { ...(m.estilo || {}) };
  const guardarEstilo = () => guardarAjustes({ estilo: e }, { silencio: true }).then(recargarPrevia);
  const fotoCaja = el('div', { class: 'mp-foto-caja' });
  const pintarFoto = () => {
    if (!e.foto) {
      const subir = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
      subir.addEventListener('change', async () => {
        const f = subir.files[0]; if (!f) return;
        estado('Subiendo…');
        try {
          const blob = await achicar(f, 1600);
          const r = await fetch(`${API}/foto`, { method: 'POST', headers: { 'content-type': blob.type, ...(K ? { 'x-clave': K } : {}) }, body: blob }).then(async (x) => { const j = await x.json(); if (!x.ok) throw new Error(j.error); return j; });
          Object.assign(e, { foto: r.url, fotoPos: '50% 50%', fotoZoom: 1 }); await guardarEstilo(); pintarFoto();
        } catch (er) { aviso(er.message || 'No se pudo subir la foto', true); estado(''); }
      });
      fotoCaja.replaceChildren(el('label', { class: 'mp-foto-vacia' }, subir, el('span', { html: icono('camara', 30) }), el('strong', {}, tr('＋ Subir foto')), el('small', {}, tr('Opcional: arriba de la página, redonda o a todo el ancho.'))));
      return;
    }
    fotoCaja.replaceChildren(encuadreFoto(e, () => guardarEstilo(), () => { e.foto = ''; guardarEstilo(); pintarFoto(); }));
  };
  pintarFoto();
  const paletas = el('div', { class: 'mp-paletas' }, Object.entries(D.paletas).map(([k, p]) => {
    const b = el('button', { type: 'button', class: `mp-paleta${e.paleta === k ? ' activa' : ''}`, title: tr(p.nombre), onclick: () => { e.paleta = k; paletas.querySelectorAll('.mp-paleta').forEach((x) => x.classList.toggle('activa', x === b)); guardarEstilo(); } },
      el('span', { class: 'mp-paleta-muestra', style: `background:${p.fondo};border-color:${p.borde}` }, el('i', { style: `background:${p.texto}` }), el('i', { style: `background:${p.acento}` }), el('i', { style: `background:${p.boton}` })),
      el('small', {}, tr(p.nombre)));
    return b;
  }));
  // README (ronda 185): cada tipografía se ve con los nombres del evento (tarjetas, como los colores), no en una lista
  const fuente = el('div', { class: 'mp-fuentes', role: 'radiogroup', 'aria-label': tr('Tipografía del nombre') }, D.fuentes.map((f) => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(f.id === (e.fuente || D.fuentes[0].id)), class: `mp-fuente${f.id === (e.fuente || D.fuentes[0].id) ? ' activa' : ''}`,
      onclick: () => { e.fuente = f.id; fuente.querySelectorAll('.mp-fuente').forEach((x) => { x.classList.toggle('activa', x === b); x.setAttribute('aria-checked', String(x === b)); }); guardarEstilo(); } },
    el('span', { class: 'mp-fuente-texto', style: `font-family:'${f.id}'`, 'data-sin-regional': '' }, titulo()), el('small', {}, f.nombre.replace(/\s*\(.*\)$/, '')));
    return b;
  }));
  const muestra = null;
  const icn = el('input', { type: 'checkbox', checked: e.icono !== false });
  icn.addEventListener('change', () => { e.icono = icn.checked; guardarEstilo(); });
  const estilo = tarjeta('Estilo',
    el('h3', { class: 'ad-subtitulo' }, tr('Foto')), fotoCaja,
    el('h3', { class: 'ad-subtitulo' }, tr('Colores')), paletas,
    el('h3', { class: 'ad-subtitulo' }, tr('Tipografía del nombre')), fuente, muestra,
    el('label', { class: 'ad-check' }, icn, ' ', tr('Sin foto: mostrar el dibujo de la mesa')));
  // Vista previa de la página
  const previa = el('iframe', { class: 'mp-previa', title: tr('Vista previa de «Busca tu mesa»'), src: D.links.vista, loading: 'lazy' });
  function recargarPrevia() { try { previa.src = `${D.links.vista}&r=${Date.now()}`; } catch { /* nada */ } }
  const colPrevia = el('div', { class: 'mp-previa-col' }, el('div', { class: 'mp-celular' }, previa), enlace('Abrir en otra pestaña', activo() ? D.links.publico : D.links.vista, 'btn btn-sec btn-chico', 'ojo'));
  return [el('div', { class: 'mp-diseno' }, el('div', { class: 'mp-diseno-campos' }, datos, ajustes, estilo), colPrevia)];
}
// Achicar la foto en el navegador antes de subirla (como el panel de las invitaciones)
function achicar(archivo, max) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.86);
    };
    img.onerror = () => rej(new Error('No se pudo leer la foto'));
    img.src = URL.createObjectURL(archivo);
  });
}
// Encuadre: se arrastra la foto dentro del marco (redondo o ancho) y se acerca con el zoom
// Arrastrar con el mouse al instante; con el dedo, después de mantener apretado (copia de arrastrable() de /panel/panel.js)
function arrastrar(elemento, { alEmpezar, alMover, alSoltar }) {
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
    toque = { x: t.clientX, y: t.clientY, activo: false };
    toque.timer = setTimeout(() => { if (!toque) return; toque.activo = true; elemento.classList.add('activo'); navigator.vibrate?.(12); alEmpezar({ x: toque.x, y: toque.y }); }, 230);
  }, { passive: true });
  elemento.addEventListener('touchmove', (e) => {
    if (!toque) return;
    const t = e.touches[0];
    if (!toque.activo) { if (Math.hypot(t.clientX - toque.x, t.clientY - toque.y) > 10) { clearTimeout(toque.timer); toque = null; } return; }
    e.preventDefault();
    alMover({ x: t.clientX, y: t.clientY });
  }, { passive: false });
  const fin = () => { if (!toque) return; clearTimeout(toque.timer); if (toque.activo) { elemento.classList.remove('activo'); alSoltar(); } toque = null; };
  elemento.addEventListener('touchend', fin); elemento.addEventListener('touchcancel', fin);
}
function encuadreFoto(e, alCambiar, alQuitar) {
  const forma = e.forma === 'banner' ? 'banner' : 'circulo';
  const img = el('img', { src: e.foto, alt: '', draggable: 'false' });
  const marco = el('div', { class: `mp-encuadre ${forma}` }, img);
  const leer = () => (e.fotoPos || '50% 50%').split(' ').map((x) => parseFloat(x) || 50);
  const pintar = () => { const z = Number(e.fotoZoom) || 1; img.style.objectPosition = e.fotoPos || '50% 50%'; img.style.transform = z > 1 ? `scale(${z})` : ''; img.style.transformOrigin = e.fotoPos || '50% 50%'; };
  pintar();
  // README (ronda 185): el mismo sistema que las fotos del panel de las invitaciones: con el mouse se arrastra directo; en el
  // celular, se mantiene apretado un instante para mover la foto (deslizar de una mueve la página, no la foto)
  let ini = null;
  arrastrar(marco, {
    alEmpezar: (pt) => { ini = { x: pt.x, y: pt.y, p: leer() }; marco.classList.add('moviendo'); },
    alMover: (pt) => {
      if (!ini) return;
      const r = marco.getBoundingClientRect(), z = Number(e.fotoZoom) || 1;
      const px = Math.max(0, Math.min(100, ini.p[0] - ((pt.x - ini.x) / r.width) * 100 / z)), py = Math.max(0, Math.min(100, ini.p[1] - ((pt.y - ini.y) / r.height) * 100 / z));
      e.fotoPos = `${px.toFixed(1)}% ${py.toFixed(1)}%`; pintar();
    },
    alSoltar: () => { if (!ini) return; ini = null; marco.classList.remove('moviendo'); alCambiar(); },
  });
  const zoom = el('input', { type: 'range', min: 1, max: 3, step: 0.05, value: Number(e.fotoZoom) || 1, 'aria-label': tr('Zoom') });
  zoom.addEventListener('input', () => { e.fotoZoom = Number(zoom.value); pintar(); });
  zoom.addEventListener('change', alCambiar);
  const formas = el('div', { class: 'mp-formas' }, [['circulo', 'Redonda'], ['banner', 'A todo el ancho']].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(forma === v), onclick: () => { e.forma = v; alCambiar(); marco.replaceWith(encuadreFoto(e, alCambiar, alQuitar)); } }, tr(t))));
  return el('div', { class: 'mp-encuadre-caja' }, marco,
    el('div', { class: 'mp-encuadre-controles' }, el('p', { class: 'ayuda' }, tr(matchMedia('(pointer: coarse)').matches ? 'Mantén apretada la foto y muévela para elegir qué parte se ve.' : 'Arrastra la foto para elegir qué parte se ve.')),
      el('label', { class: 'mp-zoom' }, el('span', { html: icono('menos', 14) }), zoom, el('span', { html: icono('mas', 14) })),
      formas, el('div', { class: 'ad-botones' }, boton('Centrar', () => { e.fotoPos = '50% 50%'; e.fotoZoom = 1; zoom.value = 1; pintar(); alCambiar(); }, 'btn btn-sec btn-chico'), boton('Quitar foto', alQuitar, 'btn btn-sec btn-chico', 'quitar'))));
}
// Pedido de cambio de los nombres y la fecha (como las invitaciones): lo revisa el equipo desde la consola
function pedirCambio() {
  const dos = M().tipo === 'boda';
  const a = el('input', { type: 'text', value: D.nombres?.a || '', maxlength: 30 }), b = el('input', { type: 'text', value: D.nombres?.b || '', maxlength: 30 }), f = el('input', { type: 'date', value: D.fecha || '' });
  const motivo = el('textarea', { rows: 3, maxlength: 1000, placeholder: tr('Cuéntanos qué pasó') });
  const error = el('p', { class: 'motivo' });
  const campo = (t, c) => el('label', { class: 'campo' }, el('span', { class: 'etiqueta' }, tr(t)), c);
  abrirModal('Solicitar cambio', ayuda('Escribe cómo tiene que quedar. El equipo lo revisa y te avisa.'),
    el('div', { class: 'mp-dos' }, campo(dos ? 'Nombre 1' : 'Nombre', a), dos ? campo('Nombre 2', b) : null), campo('Fecha', f), campo('Motivo del cambio', motivo), error,
    boton('Enviar pedido', async (btn) => {
      if (!motivo.value.trim()) { error.textContent = tr('Cuéntanos el motivo del cambio.'); return; }
      btn.disabled = true;
      try {
        const campos = { 'nombres.a': a.value.trim(), 'celebracion.fecha': f.value, ...(dos ? { 'nombres.b': b.value.trim() } : {}) };
        const r = await api('/cambio', { method: 'POST', body: JSON.stringify({ campos, motivo: motivo.value.trim() }) });
        D.cambios = r.cambios || D.cambios; cerrarModal(); aviso('Pedido enviado: te avisamos cuando esté'); dibujar();
      } catch (e) { error.textContent = e.message; btn.disabled = false; }
    }, 'btn'));
}

// ── QR: la tarjeta de «Busca tu mesa» (imagen con el diseño y el QR) para compartir e imprimir ──
async function dibujarTarjetaQR() {
  const m = M(), p = D.paletas[m.estilo?.paleta] || D.paletas.blanco, fuente = (D.fuentes.find((f) => f.id === m.estilo?.fuente) || D.fuentes[0]);
  const W = 1200, H = 1800;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d');
  try { await Promise.all([document.fonts.load(`80px "${fuente.id}"`), document.fonts.load('600 40px Jost'), document.fonts.load('400 40px Jost')]); } catch { /* sigue con lo que haya */ }
  c.fillStyle = p.fondo; c.fillRect(0, 0, W, H);
  c.strokeStyle = p.borde; c.lineWidth = 4; c.strokeRect(46, 46, W - 92, H - 92);
  c.strokeStyle = p.acento; c.lineWidth = 2; c.strokeRect(62, 62, W - 124, H - 124);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let y = 170;
  // Foto (redonda) o, sin foto, el dibujo de la mesa
  if (m.estilo?.foto) {
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = m.estilo.foto; });
      const r = 150, cx = W / 2, cy = y + r;
      const [px, py] = (m.estilo.fotoPos || '50% 50%').split(' ').map((x) => (parseFloat(x) || 50) / 100), z = Number(m.estilo.fotoZoom) || 1;
      const lado = Math.min(img.width, img.height) / z, sx = (img.width - lado) * px, sy = (img.height - lado) * py;
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip(); c.drawImage(img, sx, sy, lado, lado, cx - r, cy - r, r * 2, r * 2); c.restore();
      c.strokeStyle = p.tarjeta; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, r + 2, 0, Math.PI * 2); c.stroke();
      y += r * 2 + 70;
    } catch { y += 20; }
  } else if (m.estilo?.icono !== false) {
    const cx = W / 2, cy = y + 90;
    c.strokeStyle = p.texto; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.save(); c.translate(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92); c.rotate(a + Math.PI / 2); c.beginPath(); c.roundRect(-18, -12, 36, 24, 8); c.stroke(); c.restore(); }
    c.fillStyle = p.tarjeta; c.beginPath(); c.arc(cx, cy, 62, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = p.acento; c.font = '600 54px Jost'; c.fillText('♥', cx, cy + 18);
    y += 230;
  }
  const sub = m.subtitulo || nombreTipo();
  if (sub) { c.fillStyle = p.suave; c.font = '600 40px Jost'; c.fillText(sub.toUpperCase(), W / 2, y); y += 40; }
  // Nombres con la tipografía elegida (se achica si no entra)
  let tam = Math.round(fuente.tam * 52);
  c.fillStyle = p.texto;
  do { c.font = `${tam}px "${fuente.id}"`; tam -= 4; } while (c.measureText(titulo()).width > W - 220 && tam > 40);
  y += tam + 20; c.fillText(titulo(), W / 2, y);
  if (D.fecha) { y += 70; c.fillStyle = p.suave; c.font = '400 42px Jost'; c.fillText(fechaTexto(D.fecha), W / 2, y); }
  y += 110;
  c.fillStyle = p.texto; c.font = '700 58px Jost';
  const titBusca = tr('BUSCA TU MESA');
  c.save(); c.letterSpacing = '8px'; c.fillText(titBusca, W / 2, y); c.restore();
  y += 30; c.strokeStyle = p.acento; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 - 180, y); c.lineTo(W / 2 + 180, y); c.stroke();
  // QR (oscuro sobre blanco, con aire)
  y += 50;
  const lado = 560, qx = (W - lado) / 2;
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(qx - 26, y - 26, lado + 52, lado + 52, 36); c.fill();
  c.strokeStyle = p.borde; c.lineWidth = 3; c.stroke();
  const q = window.qrcode(0, 'M'); q.addData(D.links.publico); q.make();
  const n = q.getModuleCount(), cel = lado / n;
  c.fillStyle = '#1f2421';
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) if (q.isDark(yy, xx)) c.fillRect(qx + xx * cel, y + yy * cel, Math.ceil(cel), Math.ceil(cel));
  y += lado + 100;
  c.fillStyle = p.texto; c.font = '400 40px Jost';
  c.fillText(tr('Escanea el código con la cámara del celular'), W / 2, y);
  y += 54; c.fillStyle = p.suave; c.font = '400 32px Jost';
  c.fillText(D.links.publico.replace(/^https?:\/\//, ''), W / 2, y);
  return cv;
}
function vistaQR() {
  const imgCaja = el('div', { class: 'mp-tarjeta-qr cargando' }, el('p', { class: 'ayuda' }, tr('Armando la tarjeta…')));
  let png = null, blob = null;
  dibujarTarjetaQR().then((cv) => {
    png = cv.toDataURL('image/png');
    cv.toBlob((b) => { blob = b; }, 'image/png');
    imgCaja.classList.remove('cargando');
    imgCaja.replaceChildren(el('img', { src: png, alt: tr('Tarjeta con el QR de «Busca tu mesa»') }));
    if (!M().qrListo) { M().qrListo = true; }
  }).catch(() => imgCaja.replaceChildren(el('p', { class: 'ayuda' }, tr('No se pudo armar la tarjeta.'))));
  const archivo = `busca-tu-mesa-${M().slug}.png`;
  const msg = el('textarea', { class: 'mp-msg', rows: 4 });
  msg.value = `${tr('Encuentra tu mesa para {nombres}:', { nombres: titulo() })}\n${D.links.publico}`;
  const compartir = async () => {
    if (sinPagar() || !blob) return;
    const f = new File([blob], archivo, { type: 'image/png' });
    if (navigator.canShare?.({ files: [f] })) { try { await navigator.share({ files: [f], text: msg.value }); return; } catch { return; } }
    if (navigator.share) { try { await navigator.share({ text: msg.value }); } catch { /* cancelado */ } return; }
    copiar(msg.value, 'Mensaje copiado');
  };
  const columna = el('div', { class: 'mp-qr-col' },
    el('h3', {}, tr('Link para tus invitados')),
    el('div', { class: 'aq-linkbox mp-linkbox' }, el('code', {}, D.links.publico), boton('Copiar', () => copiar(D.links.publico, 'Link copiado'), 'btn btn-sec btn-chico', 'copiar')),
    el('label', { class: 'aq-etiqueta' }, tr('Mensaje para WhatsApp')), msg,
    el('div', { class: 'mp-qr-botones' },
      el('button', { type: 'button', class: 'btn btn-wa', 'data-pago': '', onclick: () => sinPagar() || window.open(wa(msg.value), '_blank', 'noopener') }, ico('whatsapp'), tr('Enviar por WhatsApp')),
      boton('Compartir…', compartir, 'btn btn-sec', 'compartir'),
      boton('Copiar mensaje', () => copiar(msg.value, 'Mensaje copiado'), 'btn btn-sec', 'copiar'),
      boton('Descargar imagen', () => png && bajar(png, archivo), 'btn btn-sec', 'descargar'),
      boton('Imprimir / PDF', () => png && imprimirImagen(png, 'Busca tu mesa'), 'btn btn-sec', 'imprimir'),
      boton('Cambiar el diseño', () => irA('diseno'), 'btn-link', 'diseno')),
    ayuda('Imprímela para la entrada del salón, las mesas o la barra: al escanearla, cada invitado escribe su nombre y ve su mesa.'));
  return [avisoActivar('La página «Busca tu mesa» se abre para los invitados cuando el organizador está activo. Ya puedes preparar la tarjeta.'),
    tarjeta(null, el('div', { class: 'mp-qr' }, imgCaja, columna))];
}
// Imprimir una imagen en el tamaño de hoja elegido (como la Save The Date y el QR del álbum): se elige y se abre la hoja
function imprimirImagen(src, nombre) {
  if (sinPagar()) return;
  const TAM = [['10 × 15 cm', '100mm 150mm', 1, 1], ['A5', '148mm 210mm', 1, 1], ['A4', '210mm 297mm', 1, 1], [tr('2 por hoja (A4)'), '297mm 210mm', 2, 1], [tr('4 por hoja (A4)'), '210mm 297mm', 2, 2], [tr('Carta (EE. UU.)'), '8.5in 11in', 1, 1]];
  const abrir = ([t, tam, cols, filas]) => imprimirHTML(`${tr(nombre)} · ${t}`, `<div class="hoja">${Array.from({ length: cols * filas }, () => `<div><img src="${src}"></div>`).join('')}</div>`,
    `@page{size:${tam};margin:0}body{margin:0}.no-imprimir{position:fixed;top:8px;left:8px}.hoja{display:grid;grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${filas},1fr);height:100vh}
     .hoja div{display:flex;align-items:center;justify-content:center;padding:${cols * filas > 1 ? '6mm' : '8mm'};box-sizing:border-box;overflow:hidden}img{max-width:100%;max-height:100%;object-fit:contain}`);
  abrirModal('Imprimir', ayuda('Elige el tamaño del papel. Se abre la hoja lista para imprimir o guardar en PDF.'),
    el('div', { class: 'ad-botones ad-centro' }, TAM.map((t) => boton(t[0], () => { cerrarModal(); abrir(t); }, 'btn btn-sec'))));
}

// ── Enviar pases ──
const TEXTO_PASE = () => tr('¡Hola {invitado}! Este es tu pase de entrada para {nombres}: muéstralo en la puerta y ahí verás tu mesa. {link}');
const textoPase = (i) => (M().textoPase || TEXTO_PASE()).replace(/\{invitado\}/g, i.nombre).replace(/\{nombres\}/g, titulo()).replace(/\{mesa\}/g, i.mesa ? textoMesa(i.mesa) : '').replace(/\{link\}/g, linkPase(i));
function marcarEnviado(i) { i.enviado = new Date().toISOString(); api('/enviado', { method: 'POST', body: JSON.stringify({ codigo: i.codigo }) }).catch(() => {}); }
function enviarEnTanda(lista2) {
  if (sinPagar()) return;
  if (!lista2.length) { aviso('Ya se les envió a todos'); return; }
  let n = 0, hechos = 0;
  const caja = el('div', { class: 'ad-tanda' });
  const pintar = () => {
    if (n >= lista2.length) {
      caja.replaceChildren(el('p', { class: 'ad-tanda-fin' }, '🎉'), el('p', { class: 'ad-centro' }, hechos === 1 ? tr('¡Listo! Se abrió 1 mensaje.') : tr('¡Listo! Se abrieron {n} mensajes.', { n: hechos })),
        el('div', { class: 'ad-botones ad-centro' }, boton('Cerrar', () => { cerrarModal(); dibujar(); })));
      return;
    }
    const i = lista2[n];
    const ir = el('a', { class: 'btn btn-wa btn-grande', href: wa(textoPase(i), i.telefono), target: '_blank', rel: 'noopener', onclick: () => { marcarEnviado(i); hechos++; setTimeout(() => { n++; pintar(); }, 350); } }, ico('whatsapp'), tr('Enviar a {nombre}', { nombre: i.nombre }));
    caja.replaceChildren(
      el('div', { class: 'ad-tanda-barra', style: `--avance:${(n / lista2.length) * 100}%` }),
      el('p', { class: 'ad-tanda-n' }, tr('{n} de {total}', { n: n + 1, total: lista2.length })),
      el('p', { class: 'ad-tanda-nombre' }, i.nombre),
      el('p', { class: 'ayuda ad-centro' }, i.telefono ? `📱 ${i.telefono}` : tr('Sin teléfono: en WhatsApp se elige el contacto.')),
      ir, el('p', { class: 'ayuda ad-centro' }, tr('Toca "Enviar" en WhatsApp y vuelve aquí para seguir con el siguiente. Se puede terminar y seguir después (se guardan los enviados).')),
      el('div', { class: 'ad-botones ad-centro' }, boton('Saltar', () => { n++; pintar(); }, 'btn btn-sec btn-chico'), boton('Terminar', () => { cerrarModal(); dibujar(); }, 'btn btn-sec btn-chico')));
  };
  pintar();
  abrirModal('Enviar pases', caja);
}
// Imprimir los pases en planchas (varios por hoja) o uno por hoja de 10 × 15
function imprimirPases(elegidos = null) {
  if (sinPagar()) return;
  const gente = (elegidos || lista()).filter((i) => i.codigo);
  if (!gente.length) { aviso('Todavía no hay invitados en la lista', true); return; }
  const p = D.paletas[M().estilo?.paleta] || D.paletas.blanco, fuente = D.fuentes.find((f) => f.id === M().estilo?.fuente) || D.fuentes[0];
  const TAM = [[tr('4 por hoja (A4)'), '210mm 297mm', 2, 2], [tr('6 por hoja (A4)'), '210mm 297mm', 2, 3], [tr('8 por hoja (A4)'), '210mm 297mm', 2, 4], [tr('Uno por hoja (10 × 15 cm)'), '100mm 150mm', 1, 1], [tr('4 por hoja (Carta)'), '8.5in 11in', 2, 2]];
  const pase = (i) => `<div class="pase"><small>${esc(nombreTipo())}</small><b class="nom">${esc(titulo())}</b><span class="tit">${esc(tr('Pase de entrada'))}</span>
    <strong>${esc(i.nombre)}</strong>${i.integrantes ? `<em>${esc(i.integrantes)}</em>` : ''}<span class="mesa">${esc(i.mesa ? textoMesa(i.mesa) : '')}</span>
    <span class="per">${personasDe(i) > 1 ? esc(tr('{n} personas', { n: personasDe(i) })) : ''}</span><div class="qr">${qrSvg(linkPase(i), 200, '#1f2421', '#fff', 2)}</div></div>`;
  const abrir = ([t, tam, cols, filas]) => {
    const porHoja = cols * filas, hojas = [];
    for (let k = 0; k < gente.length; k += porHoja) hojas.push(`<div class="hoja">${gente.slice(k, k + porHoja).map(pase).join('')}</div>`);
    imprimirHTML(`${tr('Pases de entrada')} · ${t}`, hojas.join(''), `@page{size:${tam};margin:0}body{margin:0}.no-imprimir{position:fixed;top:8px;left:8px;z-index:2}
      .hoja{display:grid;grid-template-columns:repeat(${cols},1fr);grid-template-rows:repeat(${filas},1fr);height:100vh;page-break-after:always;padding:5mm;box-sizing:border-box;gap:4mm}
      .pase{border:1px dashed #bbb;border-radius:4mm;background:${p.fondo};color:${p.texto};display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:3mm;overflow:hidden;box-sizing:border-box}
      .pase small{font-size:${filas > 3 ? 8 : 10}pt;letter-spacing:.12em;text-transform:uppercase;color:${p.suave}}.pase .nom{font-family:'${fuente.id}',serif;font-weight:400;font-size:${filas > 3 ? 15 : 20}pt;line-height:1.1}
      .pase .tit{font-size:${filas > 3 ? 7 : 9}pt;letter-spacing:.2em;text-transform:uppercase;margin:1mm 0 2mm;color:${p.acento};font-weight:700}
      .pase strong{font-size:${filas > 3 ? 11 : 14}pt;text-transform:uppercase}.pase em{font-style:normal;font-size:8pt;color:${p.suave}}.pase .mesa{font-size:${filas > 3 ? 13 : 18}pt;font-weight:800;color:${p.acento}}.pase .per{font-size:8pt;color:${p.suave}}
      .qr{background:#fff;padding:1.5mm;border-radius:2mm;margin-top:1.5mm;width:${filas > 3 ? 24 : filas > 2 ? 30 : 38}mm}.qr svg{display:block;width:100%;height:auto}`);
  };
  abrirModal('Imprimir pases', ayuda(gente.length === 1 ? 'Elige el tamaño. Se abre la hoja lista para imprimir o guardar en PDF.' : tr('{n} pases. Elige cuántos por hoja: se abren las hojas listas para imprimir o guardar en PDF (para recortar).', { n: gente.length })),
    el('div', { class: 'ad-botones ad-centro' }, TAM.map((t) => boton(t[0], () => { cerrarModal(); abrir(t); }, 'btn btn-sec'))));
}
function vistaPases() {
  let filtro = 'todos';
  const ESTADOS = {
    todos: ['Todos', () => true], sinEnviar: ['Sin enviar', (i) => !i.enviado && !i.abierto], enviados: ['Enviados', (i) => !!i.enviado || !!i.abierto],
    abrio: ['Lo abrieron', (i) => !!i.abierto], noAbrio: ['No lo abrieron', (i) => !i.abierto], sinMesa: ['Sin mesa', (i) => !String(i.mesa || '').trim()],
  };
  const buscar = el('input', { type: 'search', placeholder: tr('Buscar invitado…'), class: 'ad-buscar', autocomplete: 'off', name: 'buscar-pase' });
  const cuerpo = el('div', { class: 'ad-links-lista' });
  const chips = el('div', { class: 'ad-filtros' }, Object.entries(ESTADOS).map(([k, [t, f]]) => {
    const b = el('button', { type: 'button', class: `ad-chip${k === filtro ? ' activo' : ''}`, onclick: () => { filtro = k; chips.querySelectorAll('.ad-chip').forEach((x) => x.classList.toggle('activo', x === b)); pintar(); } }, `${tr(t)} (${lista().filter(f).length})`);
    return b;
  }));
  const estadoDe = (i) => (i.abierto ? el('span', { class: 'ad-estado abrio', title: tr('Última vez: {fecha}', { fecha: fechaHora(i.ultima || i.abierto) }) }, i.visitas > 1 ? `${tr('Lo abrió')} (${i.visitas})` : tr('Lo abrió'))
    : i.enviado ? el('span', { class: 'ad-estado enviado', title: fechaHora(i.enviado) }, tr('Enviado · no lo abrió'))
      : el('span', { class: 'ad-estado pend' }, tr('No enviado')));
  const fila = (i) => el('div', { class: 'ad-link-fila' },
    el('div', { class: 'ad-link-quien' }, el('strong', {}, i.nombre || '—'),
      el('small', {}, [i.mesa ? textoMesa(i.mesa) : tr('Sin mesa'), personasDe(i) > 1 ? tr('{n} personas', { n: personasDe(i) }) : '', i.telefono ? `📱 ${i.telefono}` : ''].filter(Boolean).join(' · '))),
    el('div', { class: 'ad-link-estado' }, estadoDe(i)),
    el('div', { class: 'ad-acciones' },
      i.codigo ? el('a', { class: 'btn btn-chico btn-wa', href: wa(textoPase(i), i.telefono), target: '_blank', rel: 'noopener', onclick: () => { marcarEnviado(i); setTimeout(pintar, 400); } }, ico('whatsapp', 15), 'WhatsApp') : null,
      i.codigo ? boton('Copiar', () => copiar(linkPase(i), 'Link copiado'), 'btn btn-chico btn-sec', 'copiar') : null,
      i.codigo ? boton('Ver QR', () => mostrarQR(linkPase(i), tr('Pase de {nombre}', { nombre: i.nombre })), 'btn btn-chico btn-sec', 'qr') : null,
      i.codigo ? boton('Imprimir', () => imprimirPases([i]), 'btn btn-chico btn-sec', 'imprimir') : null));
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    const vis = lista().filter((i) => ESTADOS[filtro][1](i) && (!q || `${i.nombre} ${i.integrantes || ''} ${i.mesa || ''}`.toLowerCase().includes(q)));
    cuerpo.replaceChildren(...(vis.length ? vis.map(fila) : [ayuda(lista().length ? 'No hay invitados con ese filtro.' : 'Todavía no hay invitados en la lista.')]));
  };
  buscar.addEventListener('input', pintar); pintar();
  const sinEnviar = lista().filter((i) => i.codigo && !i.enviado && !i.abierto);
  const texto = el('textarea', { rows: 3, class: 'mp-msg' }); texto.value = M().textoPase || TEXTO_PASE();
  texto.addEventListener('change', () => { M().textoPase = texto.value.trim() === TEXTO_PASE() ? '' : texto.value.trim(); guardarAjustes({ textoPase: M().textoPase }, { silencio: true }); });
  return [avisoActivar('Los pases se abren cuando el organizador está activo. Puedes enviarlos después de activarlo.'),
    tarjeta(null,
      ayuda('Cada invitado tiene su pase con un QR: lo muestra en la puerta y quien recibe lo escanea en el control de acceso. En el pase también ve su mesa.'),
      el('div', { class: 'ad-botones' },
        sinEnviar.length ? boton(tr('Enviar a todos ({n} sin enviar)', { n: sinEnviar.length }), () => enviarEnTanda(sinEnviar), 'btn btn-wa', 'whatsapp')
          : lista().length ? boton('Volver a enviar a todos', () => { if (confirm(tr('¿Abrir el mensaje para todos los de la lista, también a los que ya se les envió?'))) enviarEnTanda(lista().filter((i) => i.codigo)); }, 'btn btn-wa', 'whatsapp') : boton('Cargar la lista de invitados', () => irA('invitados'), 'btn btn-sec', 'invitados'),
        lista().length ? boton('Imprimir pases', () => imprimirPases(), 'btn btn-sec', 'imprimir') : null),
      el('details', { class: 'mp-detalle' }, el('summary', {}, tr('Mensaje de WhatsApp')), texto, el('small', { class: 'ayuda' }, tr('{invitado} es el nombre del invitado, {link} el link de su pase, {mesa} su mesa y {nombres} los de ustedes.')))),
    tarjeta(`${tr('Invitados')} (${lista().length})`, chips, buscar, cuerpo)];
}

// ── Control de acceso ──
let relojControl = null;
function vistaControl() {
  if (!activo()) return [avisoActivar('El control de acceso se habilita al activar el organizador: el día del evento, quien recibe a los invitados escanea los pases (o los busca por nombre) desde el celular.'),
    tarjeta('Cómo funciona', el('ol', { class: 'mp-como' }, ['Envía los pases de entrada (o imprímelos).', 'Comparte el link del control de acceso con quien recibe a los invitados. Pueden usarlo varias personas a la vez.', 'En la puerta: se escanea el QR del pase (o se busca por nombre) y se marca la llegada.', 'Desde aquí ves en vivo quién llegó y quién falta.'].map((x) => el('li', {}, tr(x)))))];
  const cifras = el('div', { class: 'ad-numeros' });
  const vivo = el('div', { class: 'ad-links-lista' });
  let filtro = 'todos', datos = [];
  const buscar = el('input', { type: 'search', placeholder: tr('Buscar por nombre o mesa…'), class: 'ad-buscar', autocomplete: 'off' });
  const chips = el('div', { class: 'ad-filtros' }, [['todos', 'Todos'], ['faltan', 'Faltan'], ['llegaron', 'Llegaron']].map(([k, t]) => {
    const b = el('button', { type: 'button', class: `ad-chip${k === filtro ? ' activo' : ''}`, onclick: () => { filtro = k; chips.querySelectorAll('.ad-chip').forEach((x) => x.classList.toggle('activo', x === b)); pintar(); } }, tr(t));
    return b;
  }));
  const numero = (n, t, cl) => el('div', { class: `ad-numero ${cl}` }, el('strong', {}, String(n)), el('span', {}, tr(t)));
  const pintar = () => {
    const q = buscar.value.trim().toLowerCase();
    const vis = datos.filter((i) => (filtro === 'todos' || (filtro === 'faltan' ? !i.llegaron : !!i.llegaron)) && (!q || `${i.nombre} ${i.integrantes} mesa ${i.mesa}`.toLowerCase().includes(q)))
      .sort((a, b) => String(b.llego).localeCompare(String(a.llego)) || a.nombre.localeCompare(b.nombre, 'es'));
    vivo.replaceChildren(...(vis.length ? vis.map((i) => el('div', { class: `ad-link-fila${i.llegaron ? ' fila-si' : ''}` },
      el('div', { class: 'ad-link-quien' }, el('strong', {}, i.nombre), el('small', {}, [i.mesa ? textoMesa(i.mesa) : tr('Sin mesa'), i.esperan === 1 ? tr('1 persona') : tr('{n} personas', { n: i.esperan })].join(' · '))),
      el('div', { class: 'ad-link-estado' }, i.llegaron ? el('span', { class: 'ad-estado si' }, i.llegaron > 1 ? `${tr('Llegó')} (${i.llegaron})` : tr('Llegó')) : el('span', { class: 'ad-estado pend' }, tr('Todavía no'))),
      el('div', { class: 'ad-acciones' }, i.llego ? el('small', {}, fechaHora(i.llego)) : null))) : [ayuda('No hay invitados con ese filtro.')]));
  };
  const cargar = async () => {
    try {
      const u = new URL(D.links.recepcion);
      const r = await fetch(`/api/puerta?e=${encodeURIComponent(ID)}&t=${encodeURIComponent(u.searchParams.get('t'))}`, { cache: 'no-store' }).then((x) => x.json());
      datos = r.invitados || [];
      const llegaron = datos.reduce((s, i) => s + (i.llegaron || 0), 0), esperan = datos.reduce((s, i) => s + i.esperan, 0);
      cifras.replaceChildren(numero(llegaron, 'llegaron', 'si'), numero(esperan, 'se esperan', 'total'), numero(Math.max(0, esperan - datos.reduce((t, i) => t + Math.min(i.llegaron || 0, i.esperan), 0)), 'faltan', 'pend'));
      pintar();
    } catch { vivo.replaceChildren(ayuda('No se pudo cargar. Revisar la conexión.')); }
  };
  cargar();
  clearInterval(relojControl);
  relojControl = setInterval(() => { if (!document.body.contains(vivo)) { clearInterval(relojControl); return; } if (!document.hidden) cargar(); }, 15000);
  buscar.addEventListener('input', pintar);
  const excel = () => descargarCSV('llegadas.csv', [['Invitado', 'Mesa', 'Personas', 'Llegaron', 'Hora'], ...datos.map((i) => [i.nombre, i.mesa || '', i.esperan, i.llegaron || 0, i.llego ? fechaHora(i.llego) : ''])]);
  // README (ronda 185): el QR del link a la vista, para que el asistente lo escanee con su celular (escritorio: QR a la izquierda; celular: arriba)
  return [tarjeta(null, el('div', { class: 'ad-qr-acceso' }, el('div', { class: 'ad-qr-acceso-qr', html: qrSvg(D.links.recepcion, 190) }), el('div', { class: 'ad-qr-acceso-der' },
    ayuda('Quien recibe a los invitados escanea este QR (o abre el link) en su celular: escanea el QR del pase de cada invitado (o lo busca por nombre) y marca la llegada. Pueden usarlo varias personas a la vez. Solo deja ver la lista y marcar llegadas.'),
    el('div', { class: 'ad-botones' }, enlace('Abrir el control de acceso', D.links.recepcion, 'btn', 'control'), boton('Copiar link', () => copiar(D.links.recepcion, 'Link copiado'), 'btn btn-sec', 'copiar'),
      enlace('Enviar por WhatsApp', wa(`${tr('Link para el control de acceso de {nombres} (lista y lector de QR):', { nombres: titulo() })}\n${D.links.recepcion}`), 'btn btn-wa', 'whatsapp'),
      boton('Descargar QR', () => pngDeSvg(qrSvg(D.links.recepcion, 260), 1000).then((u) => bajar(u, 'control-de-acceso-qr.png')), 'btn btn-sec', 'descargar'))))),
  tarjeta('En vivo', cifras, el('div', { class: 'ad-barra' }, chips, el('div', { class: 'ad-barra-der' }, buscar, boton('Actualizar', cargar, 'btn btn-sec btn-chico', 'actualizar'), boton('Excel de llegadas', excel, 'btn btn-sec btn-chico', 'descargar'))), vivo)];
}

// ── Permisos (idéntico al panel de las invitaciones) ──
const ROLES = { cliente: 'Titular', pareja: 'Pareja', admin: 'Administrador/a' };
function vistaPermisos() {
  const caja = el('div', {}, ayuda('Cargando…'));
  const cargar = async () => {
    let d; try { d = await api('/accesos'); } catch (e) { caja.replaceChildren(ayuda(e.message)); return; }
    const cuantos = (r) => d.accesos.filter((a) => a.rol === r).length;
    const filas = d.accesos.map((a) => el('tr', {},
      el('td', { class: 'ad-acceso' }, el('strong', {}, a.nombre || a.email), a.nombre ? el('small', {}, a.email) : null,
        el('span', { class: `ad-estado ${a.rol === 'cliente' ? 'si' : 'abrio'}` }, a.cargo || tr(ROLES[a.rol] || a.rol)), a.id === d.yo ? el('small', {}, tr('Tu cuenta')) : null),
      el('td', {}, d.gestiona && a.rol !== 'cliente' ? boton('Quitar', async () => {
        if (!confirm(tr('¿Quitarle el acceso a {email}?', { email: a.email }))) return;
        try { await api(`/accesos?u=${encodeURIComponent(a.id)}`, { method: 'DELETE' }); aviso('Acceso quitado'); cargar(); } catch (e) { aviso(e.message, true); }
      }, 'btn btn-chico btn-sec', 'quitar') : null)));
    const hayPareja = cuantos('pareja') < (d.limite.pareja || 0), hayAdmin = cuantos('admin') < (d.limite.admin || 0);
    const CARGOS = M().tipo === 'empresarial' ? ['Organizador/a', 'Agencia', 'Equipo de la empresa', 'Recepción', 'Asistente']
      : M().tipo === 'boda' ? ['Wedding planner', 'Organizador/a', 'Familiar', 'Amigo/a', 'Recepción'] : ['Organizador/a', 'Familiar', 'Amigo/a', 'Recepción'];
    const opciones = [...(hayPareja ? [['pareja', 'Pareja']] : []), ...(hayAdmin ? [...CARGOS.map((c) => [c, c]), ['otro', 'Otro (escribirlo)']] : [])];
    const nombreAcc = el('input', { type: 'text', placeholder: tr('Nombre'), maxlength: 80, autocomplete: 'off', class: 'ad-buscar' });
    const email = el('input', { type: 'email', placeholder: 'mail@ejemplo.com', autocomplete: 'off', class: 'ad-buscar' });
    const rol = el('select', { class: 'ad-orden', 'aria-label': tr('Cargo') }, el('option', { value: '' }, tr('Cargo…')), opciones.map(([v, t]) => el('option', { value: v }, tr(t))));
    const otro = el('input', { type: 'text', placeholder: tr('Escribir el cargo'), maxlength: 60, class: 'ad-buscar', hidden: true });
    rol.addEventListener('change', () => { otro.hidden = rol.value !== 'otro'; if (!otro.hidden) otro.focus(); });
    const sumar = async () => {
      if (!rol.value) { aviso('Elegir el cargo', true); return; }
      const cargo = rol.value === 'otro' ? otro.value.trim() : rol.value === 'pareja' ? 'Pareja' : rol.value;
      if (!cargo) { aviso('Escribir el cargo', true); return; }
      try { await api('/accesos', { method: 'POST', body: JSON.stringify({ email: email.value, nombre: nombreAcc.value, cargo, rol: rol.value === 'pareja' ? 'pareja' : 'admin' }) }); aviso(tr('Listo: le llegó un mail a {email} para entrar', { email: email.value })); cargar(); } catch (e) { aviso(e.message, true); }
    };
    caja.replaceChildren(...[
      el('div', { class: 'envolver-tabla' }, el('table', { class: 'ad-tabla' }, el('tbody', {}, filas))),
      !d.accesos.length ? ayuda('Por ahora se entra solo con el link del panel.') : null,
      d.gestiona && opciones.length ? el('div', { class: 'ad-acceso-nuevo' }, el('h3', { class: 'ad-subtitulo' }, tr('Dar acceso')),
        el('div', { class: 'ad-barra ad-barra-acceso' }, nombreAcc, email, rol, otro, boton('Dar acceso', sumar, 'btn', 'permisos'))) : null,
      d.gestiona && !opciones.length ? ayuda('Ya están todos los lugares ocupados (pareja y 3 administradores). Para sumar a alguien, quitar a otro.') : null,
      !d.gestiona ? ayuda('Los permisos los cambian el titular o la pareja.') : null].filter(Boolean));
  };
  cargar();
  return [tarjeta('Quién puede entrar', el('p', { class: 'ayuda' }, tr('Quiénes pueden editar y administrar el organizador, cada uno ingresa con su mail.'), ' ',
    tr(M().tipo === 'boda' ? 'Se puede sumar a la pareja y hasta 3 administradores: wedding planner, organizador, un familiar…' : 'Se pueden sumar hasta 3 administradores: organizador, un familiar, quien recibe a los invitados…')), caja)];
}

const VISTAS = { resumen: vistaResumen, invitados: vistaInvitados, mesas: vistaMesas, diseno: vistaDiseno, qr: vistaQR, pases: vistaPases, control: vistaControl, permisos: vistaPermisos };

// ── Activar (pagar): el mismo pago de las invitaciones (/api/tienda/cotizar y /comprar con el borrador) ──
function abrirPago() {
  if (activo()) return;
  const clave = D.evento.clave;
  const mail = D.usuario ? null : el('input', { type: 'email', required: true, placeholder: 'tu@mail.com', autocomplete: 'email' });
  const cupon = el('input', { type: 'text', placeholder: tr('Cupón (opcional)'), maxlength: 30 });
  const paisF = el('select', { class: 'campo-modal' });
  const medios = el('div', { class: 'opciones medios' });
  const total = el('p', { class: 'total' }, el('span', {}, tr('Total a pagar')), el('strong', {}, '…'));
  const error = el('p', { class: 'motivo' });
  const pagar = el('button', { type: 'button', class: 'btn btn-grande', html: `${icono('enviar')}<span>${esc(tr('Pagar y activar'))}</span>` });
  const cotizar = async () => {
    try {
      const r = await fetch('/api/tienda/cotizar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrador: { evento: ID, clave }, cupon: cupon.value, paisFact: paisF.value || undefined }) }).then((x) => x.json());
      if (!paisF.dataset.listo && r.paisIp) { window.AI_PAISES_FACT?.(paisF, r.paisIp); paisF.dataset.listo = '1'; }
      error.textContent = r.errorCupon || r.error || '';
      medios.replaceChildren(...(r.medios || []).map((m, i) => el('label', { class: 'opcion' }, el('input', { type: 'radio', name: 'medio', value: m.id, checked: i === 0 }),
        el('span', {}, ({ stripe: tr('Tarjeta'), mercadopago: 'Mercado Pago', paypal: 'PayPal', transfer: tr('Transferencia') })[m.id] || m.id, el('small', {}, m.antes ? `${m.texto} (${tr('antes')} ${m.antes})` : m.texto)))));
      if (r.medios?.length) total.lastChild.textContent = r.medios[0].texto;
    } catch { error.textContent = tr('No se pudo calcular el total. Revisar la conexión.'); }
  };
  cupon.addEventListener('change', cotizar); paisF.addEventListener('change', cotizar);
  pagar.addEventListener('click', async () => {
    if (mail && !mail.reportValidity()) return;
    pagar.disabled = true; pagar.textContent = tr('Un momento…');
    try {
      const r = await fetch('/api/tienda/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrador: { evento: ID, clave }, email: mail?.value || '', cupon: cupon.value, paisFact: paisF.value || undefined, medio: medios.querySelector('input:checked')?.value }) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) }));
      if (!r.ok || !r.url) throw new Error(r.error || tr('No se pudo seguir con el pago'));
      location.href = r.url;
    } catch (e) { error.textContent = e.message; pagar.disabled = false; pagar.innerHTML = `${icono('enviar')}<span>${esc(tr('Pagar y activar'))}</span>`; }
  });
  const sinPagar = D.usuario?.admin ? el('button', { type: 'button', class: 'btn btn-sec btn-chico btn-envolver', onclick: async (e) => {
    e.target.disabled = true;
    try {
      const r = await fetch('/api/tienda/comprar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ borrador: { evento: ID, clave }, medio: 'admin', sinPagar: true }) }).then(async (x) => ({ ok: x.ok, ...(await x.json()) }));
      if (!r.ok || !r.url) throw new Error(r.error || 'No se pudo activar');
      location.href = r.url;
    } catch (err) { error.textContent = err.message; e.target.disabled = false; }
  } }, tr('Activar sin pagar (administración, prueba)')) : null;
  abrirModal('Organizador de mesas y accesos',
    el('ul', { class: 'lista-secciones mp-incluye' }, ['Plano de mesas y lista de invitados', 'Página «Busca tu mesa» con QR', 'Pases de entrada con QR por WhatsApp o impresos', 'Control de acceso el día del evento', 'Hasta 3 administradores'].map((x) => el('li', {}, tr(x)))),
    total, mail ? el('label', { class: 'campo-modal' }, tr('Mail para recibir el acceso y la factura'), mail) : null,
    el('div', { class: 'campo-modal' }, tr('Medio de pago'), medios),
    window.AI_PAIS_COMPACTO ? window.AI_PAIS_COMPACTO(paisF) : el('label', { class: 'campo-modal' }, tr('País de facturación'), paisF),
    cupon, error, pagar, sinPagar,
    ayuda('Al activarlo, los nombres y la fecha quedan fijos (si hay un error, se pide el cambio). Todo lo demás se sigue editando.'));
  cotizar();
}

// ── Ayuda ──
const MANUAL = [
  ['Cómo funciona', 'Carga la lista de invitados, arma el plano y sienta a cada uno en su mesa. Al activarlo, tus invitados encuentran su mesa escaneando el QR de «Busca tu mesa», y el día del evento se controla la entrada con los pases.'],
  ['Mesas', 'En «Mesas» agregas mesas redondas, largas, la principal o varias a la vez, y elementos del salón (pista, DJ, barra…). Se mueven arrastrándolas, se giran, se copian y se les pone nombre. Los invitados se arrastran hasta la mesa (en el celular: «Sentar» y tocar la mesa). Los lugares ocupados se pintan.'],
  ['Busca tu mesa', 'Es la página que ven tus invitados: escriben su nombre y aparece su mesa. Su diseño (foto, colores y tipografía) se elige en «Diseño y ajustes». En «QR» está la tarjeta para imprimir o compartir.'],
  ['Pases y control de acceso', 'Cada invitado tiene su pase con QR (por WhatsApp o impreso). En la puerta, quien recibe abre el link del control de acceso en su celular, escanea el pase o busca por nombre y marca la llegada.'],
  ['Permisos', 'Puedes sumar a la pareja y hasta 3 administradores (wedding planner, un familiar, quien recibe a los invitados…). Cada uno entra con su mail.'],
];
function mostrarManual() {
  const w = D.ayuda?.whatsapp;
  abrirModal('Ayuda', el('div', { class: 'manual' }, MANUAL.map(([t, x], i) => el('details', { open: i === 0 }, el('summary', {}, tr(t)), el('p', {}, tr(x))))),
    el('div', { class: 'botones-ayuda' }, w ? el('a', { class: 'btn btn-wa', href: wa(`${tr('¡Hola! Necesito ayuda con mi organizador de mesas')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, w), target: '_blank', rel: 'noopener', html: `${ICONO_WA}<span>${esc(tr('Solicitar asistencia personalizada'))}</span>` }) : null,
      el('a', { class: 'btn btn-sec', href: 'https://amoinvitar.com/contacto', target: '_blank', rel: 'noopener' }, '✉ ', tr('Escribir por mail'))));
}

// ── Montaje ──
async function recargar() { D = await api(''); }
async function iniciar() {
  try { await recargar(); } catch (e) { $('#admin').replaceChildren(el('p', { class: 'ayuda', style: 'padding:24px' }, e.message)); return; }
  $('#titulo-evento').textContent = titulo();
  document.title = `${titulo()} · ${tr('Organizador de mesas y accesos')}`;
  estado('Organizador de mesas y accesos');
  const pub = $('#btn-publicar');
  pub.hidden = activo(); pub.textContent = tr('Activar'); pub.onclick = abrirPago;
  $('#btn-manual').onclick = mostrarManual;
  const w = D.ayuda?.whatsapp;
  if (w) { const b = $('#btn-ayuda'); b.href = wa(`${tr('¡Hola! Necesito ayuda con mi organizador de mesas')} (${titulo()}). ${tr('Código: {id}', { id: ID })}`, w); b.hidden = false; b.innerHTML = `<span class="texto">${esc(tr('Asistencia'))}</span>${ICONO_WA}`; }
  if (new URLSearchParams(location.search).get('pago') === 'cancelado') aviso('El pago no se completó. Puedes intentarlo de nuevo con «Activar».', true);
  if (location.hash && SECCIONES.some(([x]) => x === location.hash.slice(1))) seccion = location.hash.slice(1);
  cargarPrefijos();
  dibujar();
}
iniciar();
