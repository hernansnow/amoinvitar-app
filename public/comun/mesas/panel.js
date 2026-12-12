// README (ronda 172) · Panel del Organizador de mesas independiente (src/mesas/). Simple: una pestaña por tarea.
// Resumen · Invitados (a mano, Excel/CSV, agenda del celular) · Mesas (arrastrar, nombres, capacidad, armado automático,
// tarjetas de mesa) · Diseño de «Busca tu mesa» (8 paletas, tipografía, foto) · Compartir (link, QR, cartel para el salón,
// pases de entrada) · Recepción (link del personal, llegadas) · Accesos (coadministradores).
import { leerPlanilla } from '/panel/planilla.js';

const { id: ID, k: K } = JSON.parse(document.getElementById('mesas-datos').textContent);
const API = `/api/mesas/${ID}`;
const app = document.getElementById('app');
let D = null; // { evento, mesas, invitados, accesos, links, paletas, fuentes, tipos, rol }
let pestana = (() => { try { return sessionStorage.getItem(`mp-tab-${ID}`) || 'resumen'; } catch { return 'resumen'; } })();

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
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
async function api(ruta = '', opc = {}) {
  const r = await fetch(API + ruta, { ...opc, headers: { 'content-type': 'application/json', ...(K ? { 'x-clave': K } : {}), ...(opc.headers || {}) } });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(j.error || 'No se pudo guardar. Revisar la conexión.');
  return j;
}
let avisoT;
function aviso(texto, error = false) {
  let a = document.querySelector('.mp-aviso');
  if (!a) { a = el('div', { class: 'mp-aviso', role: 'status' }); document.body.append(a); }
  a.textContent = texto; a.classList.toggle('error', error); a.classList.add('ver');
  clearTimeout(avisoT); avisoT = setTimeout(() => a.classList.remove('ver'), error ? 5000 : 2200);
}
const copiar = (t, msg = 'Copiado') => navigator.clipboard?.writeText(t).then(() => aviso(msg), () => aviso(t));
const boton = (texto, onclick, clase = 'btn') => el('button', { type: 'button', class: clase, onclick }, texto);
const enlace = (texto, href, clase = 'btn btn-sec') => el('a', { class: clase, href, target: '_blank', rel: 'noopener' }, texto);
const tarjeta = (titulo, ...hijos) => el('section', { class: 'mp-tarjeta' }, titulo ? el('h2', {}, titulo) : null, ...hijos);
const ayuda = (t) => el('p', { class: 'ayuda' }, t);
function qrSvg(texto, tam = 240, color = '#1f2421', fondo = '#fff') {
  const q = window.qrcode(0, 'M'); q.addData(texto); q.make();
  const n = q.getModuleCount(), c = tam / (n + 8);
  let d = '';
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) if (q.isDark(y, x)) d += `M${((x + 4) * c).toFixed(2)},${((y + 4) * c).toFixed(2)}h${c.toFixed(2)}v${c.toFixed(2)}h-${c.toFixed(2)}z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${tam}" height="${tam}" viewBox="0 0 ${tam} ${tam}"><rect width="100%" height="100%" fill="${fondo}"/><path d="${d}" fill="${color}"/></svg>`;
}
function descargarPNG(svg, nombre) {
  const img = new Image();
  img.onload = () => {
    const cv = Object.assign(document.createElement('canvas'), { width: 1200, height: 1200 });
    cv.getContext('2d').drawImage(img, 0, 0, 1200, 1200);
    cv.toBlob((b) => { const a = el('a', { href: URL.createObjectURL(b), download: nombre }); document.body.append(a); a.click(); a.remove(); });
  };
  img.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}
function descargarCSV(nombre, filas) {
  const celda = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const blob = new Blob([`﻿${filas.map((f) => f.map(celda).join(';')).join('\n')}`], { type: 'text/csv;charset=utf-8' });
  const a = el('a', { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); a.remove();
}
function imprimir(titulo, cuerpo, css = '') {
  const w = window.open('', '_blank');
  if (!w) { aviso('El navegador bloqueó la ventana: permitir ventanas emergentes', true); return; }
  w.document.write(`<!doctype html><html lang="es"><head><meta charset="utf-8"><title>${esc(titulo)}</title>
<link rel="stylesheet" href="${location.origin}/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="${location.origin}/comun/fonts/catalogo/catalogo.css">
<style>body{font:13px/1.45 Jost,system-ui,sans-serif;color:#1f2421;margin:24px}h1{font-size:20px;margin:0 0 4px}@media print{.no-imprimir{display:none}}${css}</style></head>
<body><p class="no-imprimir"><button onclick="print()">Imprimir o guardar en PDF</button></p>${cuerpo}</body></html>`);
  w.document.close();
  setTimeout(() => { try { w.focus(); } catch { /* nada */ } }, 300);
}
function modal(titulo, ...hijos) {
  const d = el('dialog', { class: 'mp-modal' }, el('div', { class: 'mp-modal-cab' }, el('h2', {}, titulo), boton('✕', () => d.close(), 'mp-x')), ...hijos);
  d.addEventListener('close', () => d.remove());
  document.body.append(d); d.showModal();
  return d;
}

// ── Datos ──────────────────────────────────────────────────
const M = () => D.mesas;
const lista = () => D.invitados;
const separar = (x) => String(x || '').split(',').map((s) => s.trim()).filter(Boolean);
const personasDe = (i) => Math.max(1, separar(i.integrantes).length) + (parseInt(i.pases, 10) || 0);
const totalPersonas = () => lista().reduce((s, i) => s + personasDe(i), 0);
const capacidadDe = (mesa) => Number(M().capacidad?.[mesa]) || Number(M().asientos) || 10;
const nombreMesa = (mesa) => M().nombresMesas?.[mesa] || '';
const ordenMesas = (a, b) => String(a).localeCompare(String(b), 'es', { numeric: true });
function mesasUsadas() {
  const s = new Set(lista().map((i) => String(i.mesa || '').trim()).filter(Boolean));
  for (const k of Object.keys(M().nombresMesas || {})) s.add(k);
  return [...s].sort(ordenMesas);
}
const linkPase = (i) => D.links.pase + encodeURIComponent(i.codigo);

let guardarListaT;
function guardarLista(ya = false) {
  clearTimeout(guardarListaT);
  const enviar = async () => {
    try {
      const r = await api('/invitados', { method: 'PUT', body: JSON.stringify({ invitados: lista() }) });
      // Los nuevos reciben su código (para el pase): se actualiza sin perder lo que se está escribiendo
      r.invitados.forEach((n, i) => { if (lista()[i] && lista()[i].nombre === n.nombre) lista()[i].codigo = n.codigo; });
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
    D.mesas = r.mesas; estado('Guardado ✓');
    if (!silencio) aviso('Guardado');
    return true;
  } catch (e) { estado('Sin guardar'); aviso(e.message, true); return false; }
}
function estado(t) { const e = document.querySelector('.mp-estado'); if (e) e.textContent = t; }

// ── Armado ────────────────────────────────────────────────
const PESTANAS = [['resumen', 'Resumen'], ['invitados', 'Invitados'], ['mesas', 'Mesas'], ['diseno', 'Diseño'], ['compartir', 'Compartir y QR'], ['recepcion', 'Recepción'], ['accesos', 'Accesos']];
function dibujar() {
  const cab = el('header', { class: 'mp-cab' },
    el('div', {}, el('p', { class: 'mp-producto' }, 'Organizador de mesas'), el('h1', {}, M().titulo || 'Mi evento')),
    el('div', { class: 'mp-cab-acc' }, el('span', { class: 'mp-estado' }, ''), enlace('Ver «Busca tu mesa»', D.links.publico, 'btn btn-chico'), el('a', { class: 'btn btn-sec btn-chico', href: '/mi-cuenta' }, 'Mi cuenta')));
  const nav = el('nav', { class: 'mp-tabs', role: 'tablist' }, PESTANAS.map(([id, t]) => el('button', { type: 'button', role: 'tab', class: id === pestana ? 'activa' : '', 'aria-selected': id === pestana ? 'true' : 'false',
    onclick: () => { pestana = id; try { sessionStorage.setItem(`mp-tab-${ID}`, id); } catch { /* nada */ } dibujar(); } }, t)));
  const cuerpo = el('main', { class: 'mp-cuerpo' }, ...(VISTAS[pestana] || VISTAS.resumen)());
  app.replaceChildren(cab, nav, cuerpo);
}

// ── Resumen ──────────────────────────────────────────────
function vistaResumen() {
  const sinMesa = lista().filter((i) => !String(i.mesa || '').trim());
  const llegaron = lista().reduce((s, i) => s + (Number(i.llegaron) || 0), 0);
  const llenas = mesasUsadas().filter((m) => lista().filter((i) => String(i.mesa) === m).reduce((s, i) => s + personasDe(i), 0) > capacidadDe(m));
  const num = (n, t) => el('div', { class: 'mp-num' }, el('b', {}, String(n)), el('span', {}, t));
  const paso = (hecho, texto, ir) => el('li', { class: hecho ? 'hecho' : '' }, el('span', { class: 'mp-check' }, hecho ? '✓' : ''), el('button', { type: 'button', class: 'btn-link', onclick: () => { pestana = ir; dibujar(); } }, texto));
  return [
    tarjeta(null, el('div', { class: 'mp-nums' }, num(lista().length, 'invitaciones'), num(totalPersonas(), 'personas'), num(mesasUsadas().length, 'mesas'), num(sinMesa.length, 'sin mesa'), num(`${llegaron}/${totalPersonas()}`, 'llegaron'))),
    llenas.length ? tarjeta(null, el('p', { class: 'mp-alerta' }, `⚠ Mesas con más personas que lugares: ${llenas.map((m) => `Mesa ${m}`).join(', ')}.`)) : null,
    tarjeta('Paso a paso',
      el('ol', { class: 'mp-pasos' },
        paso(lista().length > 0, 'Cargar la lista de invitados (a mano, desde Excel o desde la agenda del celular)', 'invitados'),
        paso(lista().length > 0 && !sinMesa.length, 'Asignar las mesas (arrastrando, o con el armado automático)', 'mesas'),
        paso(!!(M().estilo?.paleta && M().estilo.paleta !== 'blanco') || !!M().estilo?.foto, 'Elegir el diseño de la página «Busca tu mesa»', 'diseno'),
        paso(false, 'Imprimir el cartel con el QR para la entrada del salón y, si se quiere, los pases de entrada', 'compartir'),
        paso(false, 'El día del evento: abrir la recepción en el celular y escanear los pases', 'recepcion'))),
    tarjeta('Links', el('div', { class: 'mp-links' },
      el('div', {}, el('b', {}, 'Busca tu mesa (invitados): '), el('a', { href: D.links.publico, target: '_blank', rel: 'noopener' }, D.links.publico)),
      el('div', {}, el('b', {}, 'Recepción (personal de la entrada): '), boton('Copiar link', () => copiar(D.links.recepcion, 'Link de la recepción copiado'), 'btn-link')))),
  ];
}

// ── Invitados ────────────────────────────────────────────
let filtroInv = '';
let verFamilias = null, verTel = null;
function vistaInvitados() {
  if (verFamilias === null) verFamilias = lista().some((i) => i.integrantes);
  if (verTel === null) verTel = lista().some((i) => i.telefono);
  const tbody = el('tbody');
  const pintar = () => {
    const q = filtroInv.toLowerCase();
    tbody.replaceChildren(...lista().map((i, n) => [i, n]).filter(([i]) => !q || `${i.nombre} ${i.integrantes || ''} ${i.mesa || ''}`.toLowerCase().includes(q)).map(([i, n]) => {
      const campo = (k, attrs) => el('input', { ...attrs, value: i[k] ?? '', oninput: (e) => { i[k] = e.target.value; guardarLista(); }, onchange: k === 'mesa' ? () => dibujarSuave() : null });
      return el('tr', {},
        el('td', { 'data-et': 'Nombre' }, campo('nombre', { type: 'text', maxlength: 80, placeholder: 'Nombre y apellido', 'aria-label': 'Nombre' })),
        verFamilias ? el('td', { 'data-et': 'Integrantes' }, campo('integrantes', { type: 'text', maxlength: 300, placeholder: 'Ana, Pedro…', 'aria-label': 'Integrantes' })) : null,
        el('td', { 'data-et': 'Pases extra', class: 'mp-col-num' }, campo('pases', { type: 'number', min: 0, max: 50, 'aria-label': 'Pases extra' })),
        el('td', { 'data-et': 'Mesa', class: 'mp-col-num' }, campo('mesa', { type: 'text', maxlength: 10, placeholder: '—', 'aria-label': 'Mesa' })),
        verTel ? el('td', { 'data-et': 'Teléfono' }, campo('telefono', { type: 'tel', maxlength: 30, placeholder: '+34 600…', 'aria-label': 'Teléfono' })) : null,
        el('td', { class: 'mp-acc' },
          i.codigo ? boton('Pase', () => verPase(i), 'btn-link') : null,
          boton('✕', () => { if (!i.nombre || confirm(`¿Quitar a ${i.nombre} de la lista?`)) { lista().splice(n, 1); guardarLista(); pintar(); } }, 'mp-x')));
    }));
  };
  const dibujarSuave = () => { /* la mesa cambió: el resto de las pestañas lo toma al volver */ };
  const archivo = el('input', { type: 'file', accept: '.xlsx,.csv,.txt,.vcf', hidden: true, onchange: async () => {
    const f = archivo.files[0]; if (!f) return;
    try { sumar(await leerPlanilla(f)); } catch (e) { aviso(e.message || 'No se pudo leer el archivo', true); }
    archivo.value = '';
  } });
  const sumar = (nuevos) => {
    const ya = new Set(lista().map((i) => i.nombre.trim().toLowerCase()));
    const agregar = nuevos.filter((x) => x.nombre && !ya.has(x.nombre.trim().toLowerCase())).map((x) => ({ nombre: x.nombre, pases: parseInt(x.pases, 10) || 0, mesa: x.mesa || '', integrantes: x.integrantes || '', telefono: x.telefono || '' }));
    if (agregar.some((x) => x.integrantes)) verFamilias = true;
    if (agregar.some((x) => x.telefono)) verTel = true;
    lista().push(...agregar);
    guardarLista(true);
    aviso(agregar.length ? `${agregar.length} invitados sumados` : 'No había nombres nuevos', !agregar.length);
    dibujar();
  };
  const hayAgenda = 'contacts' in navigator && 'select' in (navigator.contacts || {});
  const agenda = async () => {
    try { const cs = await navigator.contacts.select(['name', 'tel'], { multiple: true }); sumar(cs.map((c) => ({ nombre: String((c.name || [])[0] || '').slice(0, 80), telefono: String((c.tel || [])[0] || '').replace(/[^\d+]/g, '') }))); } catch { /* canceló */ }
  };
  const buscar = el('input', { type: 'search', class: 'mp-buscar', placeholder: 'Buscar en la lista…', value: filtroInv, oninput: (e) => { filtroInv = e.target.value; pintar(); } });
  pintar();
  return [
    tarjeta(`Invitados (${lista().length} · ${totalPersonas()} personas)`,
      ayuda('Una fila por invitación: el nombre, los pases extra (acompañantes) y la mesa. Si una invitación es para una familia, se pueden poner sus integrantes (cada uno encuentra la mesa con su nombre). Se guarda solo.'),
      el('div', { class: 'mp-botones' },
        boton('＋ Agregar invitado', () => { lista().push({ nombre: '', pases: 0, mesa: '' }); filtroInv = ''; dibujar(); setTimeout(() => document.querySelector('.mp-tabla tbody tr:last-child input')?.focus(), 30); }),
        boton('Importar Excel / CSV / contactos (.vcf)', () => archivo.click(), 'btn btn-sec'), archivo,
        hayAgenda ? boton('Desde la agenda del celular', agenda, 'btn btn-sec') : null,
        boton('Descargar Excel', () => descargarCSV('invitados.csv', [['Nombre', 'Integrantes', 'Pases extra', 'Mesa', 'Mesa (nombre)', 'Teléfono', 'Link del pase'], ...lista().map((i) => [i.nombre, i.integrantes || '', i.pases || 0, i.mesa || '', nombreMesa(i.mesa), i.telefono || '', i.codigo ? linkPase(i) : ''])]), 'btn btn-sec'),
        el('a', { class: 'btn btn-sec', href: '/panel/plantilla-invitados.xlsx', download: '' }, 'Planilla modelo')),
      el('div', { class: 'mp-opciones' },
        el('label', {}, el('input', { type: 'checkbox', checked: verFamilias, onchange: (e) => { verFamilias = e.target.checked; dibujar(); } }), ' Integrantes (familias)'),
        el('label', {}, el('input', { type: 'checkbox', checked: verTel, onchange: (e) => { verTel = e.target.checked; dibujar(); } }), ' Teléfonos (para mandar el pase por WhatsApp)')),
      ayuda(hayAgenda ? 'Desde la agenda: se eligen los contactos del celular.' : 'Desde la agenda: en el iPhone, exportar los contactos a un archivo .vcf y usar «Importar». En Android (Chrome) aparece el botón «Desde la agenda».'),
      lista().length > 8 ? buscar : null,
      el('div', { class: 'mp-tabla-env' }, el('table', { class: 'mp-tabla' },
        el('thead', {}, el('tr', {}, el('th', {}, 'Nombre'), verFamilias ? el('th', {}, 'Integrantes') : null, el('th', {}, 'Pases extra'), el('th', {}, 'Mesa'), verTel ? el('th', {}, 'Teléfono') : null, el('th', {}, ''))),
        tbody))),
  ];
}
function textoPase(i) { return `Hola ${String(i.nombre).split(' ')[0]}: este es tu pase de entrada para ${M().titulo}${i.mesa ? ` (mesa ${i.mesa})` : ''}. Muéstralo en la entrada: ${linkPase(i)}`; }
function verPase(i) {
  const tel = String(i.telefono || '').replace(/^00/, '').replace(/\D/g, '');
  modal(`Pase de ${i.nombre}`, el('div', { class: 'mp-qr', html: qrSvg(linkPase(i), 220) }),
    el('p', { class: 'ayuda mp-centro' }, i.mesa ? `Mesa ${i.mesa}${nombreMesa(i.mesa) ? ` · ${nombreMesa(i.mesa)}` : ''} · ${personasDe(i)} ${personasDe(i) === 1 ? 'persona' : 'personas'}` : 'Todavía sin mesa'),
    el('div', { class: 'mp-botones mp-centro' }, enlace('Ver el pase', linkPase(i)), el('a', { class: 'btn btn-wa', href: `https://wa.me/${tel.length >= 8 ? tel : ''}?text=${encodeURIComponent(textoPase(i))}`, target: '_blank', rel: 'noopener' }, 'Enviar por WhatsApp'),
      boton('Copiar link', () => copiar(linkPase(i), 'Link del pase copiado'), 'btn btn-sec')));
}

// ── Mesas ─────────────────────────────────────────────────
function vistaMesas() {
  if (!lista().length) return [tarjeta('Mesas', ayuda('Primero se carga la lista de invitados; después aquí se reparten en las mesas.'), boton('Ir a Invitados', () => { pestana = 'invitados'; dibujar(); }))];
  const mesas = new Map(mesasUsadas().map((m) => [m, []]));
  const sin = [];
  for (const i of lista()) { const m = String(i.mesa || '').trim(); if (m) { if (!mesas.has(m)) mesas.set(m, []); mesas.get(m).push(i); } else sin.push(i); }
  const mover = (i, mesa) => { i.mesa = mesa; guardarLista(); dibujar(); };
  const siguiente = () => String(Math.max(0, ...[...mesas.keys()].map(Number).filter(Number.isFinite)) + 1);
  let arrastrado = null;
  const zona = (caja, mesa) => {
    caja.addEventListener('dragover', (e) => { e.preventDefault(); caja.classList.add('sobre'); });
    caja.addEventListener('dragleave', () => caja.classList.remove('sobre'));
    caja.addEventListener('drop', (e) => { e.preventDefault(); caja.classList.remove('sobre'); if (arrastrado) mover(arrastrado, mesa === '+' ? siguiente() : mesa); });
  };
  const persona = (i) => {
    const sel = el('input', { type: 'text', class: 'mp-mesa-num', value: i.mesa || '', placeholder: '—', 'aria-label': `Mesa de ${i.nombre}`, onchange: (e) => mover(i, e.target.value.trim()) });
    const li = el('li', { draggable: 'true' }, el('span', { class: 'mp-arr', 'aria-hidden': 'true' }, '⠿'), el('span', { class: 'mp-quien' }, i.nombre, personasDe(i) > 1 ? el('small', {}, ` +${personasDe(i) - 1}`) : null), sel);
    li.addEventListener('dragstart', () => { arrastrado = i; li.classList.add('arrastrando'); });
    li.addEventListener('dragend', () => { arrastrado = null; li.classList.remove('arrastrando'); });
    return li;
  };
  const cajaMesa = (m) => {
    const gente = mesas.get(m) || [], ocupados = gente.reduce((s, i) => s + personasDe(i), 0), cap = capacidadDe(m);
    const nom = el('input', { type: 'text', class: 'mp-mesa-nombre', value: nombreMesa(m), placeholder: 'Nombre (opcional)', maxlength: 50, 'aria-label': `Nombre de la mesa ${m}`,
      onchange: (e) => guardarAjustes({ nombresMesas: { ...(M().nombresMesas || {}), [m]: e.target.value.trim() } }, { silencio: true }) });
    const capI = el('input', { type: 'number', class: 'mp-mesa-cap', min: 1, max: 60, value: cap, 'aria-label': `Lugares de la mesa ${m}`, title: 'Lugares de esta mesa',
      onchange: (e) => guardarAjustes({ capacidad: { ...(M().capacidad || {}), [m]: parseInt(e.target.value, 10) || cap } }, { silencio: true }).then(dibujar) });
    const caja = el('div', { class: `mp-mesa${ocupados > cap ? ' llena' : ocupados === cap ? ' completa' : ''}` },
      el('div', { class: 'mp-mesa-cab' }, el('h3', {}, `Mesa ${m}`), el('span', { class: 'mp-ocupa' }, `${ocupados}/`, capI)), nom,
      el('ul', {}, gente.map(persona)));
    zona(caja, m);
    return caja;
  };
  const cajaSin = el('div', { class: 'mp-mesa mp-sin' }, el('div', { class: 'mp-mesa-cab' }, el('h3', {}, 'Sin mesa'), el('span', { class: 'mp-ocupa' }, String(sin.reduce((s, i) => s + personasDe(i), 0)))), el('ul', {}, sin.map(persona)));
  zona(cajaSin, '');
  const nueva = el('div', { class: 'mp-mesa mp-nueva' }, el('h3', {}, '＋ Mesa nueva'), ayuda('Soltar aquí a alguien para abrir otra mesa'));
  zona(nueva, '+');
  const asientos = el('input', { type: 'number', min: 2, max: 40, value: M().asientos || 10, class: 'mp-mesa-cap', onchange: (e) => guardarAjustes({ asientos: e.target.value }, { silencio: true }).then(dibujar) });
  // Armado automático: los que no tienen mesa van a las mesas con lugar (los grupos no se separan), y si no entran, a mesas nuevas
  const automatico = () => {
    if (!sin.length) { aviso('Todos tienen mesa'); return; }
    const libres = new Map([...mesas.keys()].map((m) => [m, capacidadDe(m) - (mesas.get(m) || []).reduce((s, i) => s + personasDe(i), 0)]));
    let n = Number(siguiente());
    for (const i of [...sin].sort((a, b) => personasDe(b) - personasDe(a))) {
      const p = personasDe(i);
      let destino = [...libres.entries()].filter(([, l]) => l >= p).sort((a, b) => a[1] - b[1])[0]?.[0];
      if (!destino) { destino = String(n++); libres.set(destino, (Number(M().asientos) || 10)); }
      i.mesa = destino; libres.set(destino, libres.get(destino) - p);
    }
    guardarLista(true); aviso(`${sin.length} invitados ubicados`); dibujar();
  };
  const ms = [...mesas.keys()].sort(ordenMesas);
  return [
    tarjeta('Mesas',
      ayuda('Arrastrar a cada invitado (⠿) a su mesa, o escribir el número. Cada mesa puede tener un nombre («Familia de la novia», «Amigos de la facu»…) y sus propios lugares. Cuenta cada invitado con sus pases extra.'),
      el('div', { class: 'mp-botones' }, el('label', { class: 'mp-inline' }, 'Lugares por mesa ', asientos),
        sin.length ? boton(`Ubicar automáticamente a los ${sin.length} sin mesa`, automatico, 'btn btn-sec') : null),
      el('div', { class: 'mp-mesas' }, sin.length ? cajaSin : null, ms.map(cajaMesa), nueva)),
    tarjeta('Para imprimir', el('div', { class: 'mp-botones' },
      boton('Lista por mesa (PDF)', listaPorMesa, 'btn btn-sec'), boton('Lista alfabética con mesa (PDF)', listaAlfabetica, 'btn btn-sec'),
      boton('Tarjetas de mesa (números para cada mesa)', tarjetasMesa, 'btn btn-sec'), boton('Plano de mesas', plano, 'btn btn-sec'),
      boton('Excel por mesa', () => descargarCSV('mesas.csv', [['Mesa', 'Nombre de la mesa', 'Invitado', 'Integrantes', 'Personas'], ...lista().slice().sort((a, b) => ordenMesas(a.mesa || 'zz', b.mesa || 'zz')).map((i) => [i.mesa || '', nombreMesa(i.mesa), i.nombre, i.integrantes || '', personasDe(i)])]), 'btn btn-sec'))),
  ];
}
function grupos() {
  const g = new Map();
  for (const i of lista()) { const m = String(i.mesa || '').trim() || 'Sin mesa'; if (!g.has(m)) g.set(m, []); g.get(m).push(i); }
  return [...g.entries()].sort(([a], [b]) => (a === 'Sin mesa') - (b === 'Sin mesa') || ordenMesas(a, b));
}
const quienes = (i) => (separar(i.integrantes).length ? separar(i.integrantes).join(', ') : i.nombre) + ((parseInt(i.pases, 10) || 0) ? ` (+${i.pases})` : '');
function listaPorMesa() {
  imprimir(`Mesas · ${M().titulo}`, `<h1>${esc(M().titulo)}</h1><p>Distribución de mesas · ${lista().length} invitaciones · ${totalPersonas()} personas</p>
${grupos().map(([m, g]) => `<h2 style="font-size:15px;margin:18px 0 4px">${m === 'Sin mesa' ? 'Sin mesa' : `Mesa ${esc(m)}`}${nombreMesa(m) ? ` · ${esc(nombreMesa(m))}` : ''} <small style="font-weight:400;color:#777">(${g.reduce((s, i) => s + personasDe(i), 0)} personas)</small></h2><ul style="margin:0;padding-left:18px">${g.map((i) => `<li>${esc(quienes(i))}</li>`).join('')}</ul>`).join('')}`);
}
function listaAlfabetica() {
  const filas = lista().flatMap((i) => (separar(i.integrantes).length ? separar(i.integrantes) : [i.nombre]).map((n) => [n, i.mesa || '—'])).sort((a, b) => a[0].localeCompare(b[0], 'es'));
  imprimir(`Invitados · ${M().titulo}`, `<h1>${esc(M().titulo)}</h1><p>Invitados por orden alfabético con su mesa</p><table style="border-collapse:collapse;width:100%;columns:2">${filas.map(([n, m]) => `<tr><td style="border-bottom:1px solid #eee;padding:4px 6px">${esc(n)}</td><td style="border-bottom:1px solid #eee;padding:4px 6px;text-align:right;font-weight:600">${esc(m)}</td></tr>`).join('')}</table>`);
}
function estiloImpresion() {
  const p = D.paletas[M().estilo?.paleta] || D.paletas.blanco, f = M().estilo?.fuente || 'Abril Fatface';
  return { p, f };
}
function tarjetasMesa() {
  const { p, f } = estiloImpresion();
  const ms = grupos().filter(([m]) => m !== 'Sin mesa');
  if (!ms.length) { aviso('Todavía no hay mesas asignadas', true); return; }
  imprimir(`Tarjetas de mesa · ${M().titulo}`, `<div class="hoja">${ms.map(([m]) => `<div class="tm"><p class="t">${esc(M().titulo)}</p><p class="m">Mesa</p><p class="n">${esc(m)}</p>${nombreMesa(m) ? `<p class="nn">${esc(nombreMesa(m))}</p>` : ''}</div>`).join('')}</div>`,
    `.hoja{display:grid;grid-template-columns:1fr 1fr;gap:14px}.tm{border:1px solid ${p.borde};background:${p.fondo};color:${p.texto};border-radius:16px;padding:28px 16px;text-align:center;break-inside:avoid;-webkit-print-color-adjust:exact;print-color-adjust:exact}
.t{font-family:'${f}',serif;font-size:22px;margin:0 0 10px}.m{text-transform:uppercase;letter-spacing:.2em;margin:0;font-size:12px;color:${p.suave}}.n{font-size:64px;font-weight:700;margin:0;line-height:1.1;color:${p.acento}}.nn{margin:6px 0 0;font-size:15px}`);
}
function plano() {
  const ms = grupos().filter(([m]) => m !== 'Sin mesa');
  if (!ms.length) { aviso('Todavía no hay mesas asignadas', true); return; }
  const cols = Math.min(3, ms.length), R = 62, celda = 250, filas = Math.ceil(ms.length / cols);
  let svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${cols * celda} ${filas * celda}" font-family="Jost, system-ui, sans-serif" style="width:100%;height:auto">`;
  ms.forEach(([m, g], n) => {
    const cx = (n % cols) * celda + celda / 2, cy = Math.floor(n / cols) * celda + celda / 2;
    const gente = g.flatMap((i) => [...(separar(i.integrantes).length ? separar(i.integrantes) : [i.nombre]), ...Array.from({ length: parseInt(i.pases, 10) || 0 }, (_, k) => `${i.nombre.split(' ')[0]} +${k + 1}`)]);
    const lugares = Math.max(capacidadDe(m), gente.length);
    svg += `<circle cx="${cx}" cy="${cy}" r="${R}" fill="#f4f4f1" stroke="#555" stroke-width="1.5"/><text x="${cx}" y="${cy + 2}" text-anchor="middle" font-size="17" font-weight="600">Mesa ${esc(m)}</text>${nombreMesa(m) ? `<text x="${cx}" y="${cy + 20}" text-anchor="middle" font-size="10" fill="#666">${esc(nombreMesa(m).slice(0, 22))}</text>` : ''}`;
    for (let a = 0; a < lugares; a++) {
      const ang = (a / lugares) * Math.PI * 2 - Math.PI / 2, x = cx + Math.cos(ang) * (R + 14), y = cy + Math.sin(ang) * (R + 14), tx = cx + Math.cos(ang) * (R + 30), ty = cy + Math.sin(ang) * (R + 30);
      svg += `<circle cx="${x}" cy="${y}" r="8" fill="${gente[a] ? '#555' : '#fff'}" stroke="#555"/>`;
      if (gente[a]) svg += `<text x="${tx}" y="${ty + 4}" text-anchor="${Math.cos(ang) > 0.3 ? 'start' : Math.cos(ang) < -0.3 ? 'end' : 'middle'}" font-size="10">${esc(String(gente[a]).split(' ')[0])}</text>`;
    }
  });
  imprimir(`Plano · ${M().titulo}`, `<h1>${esc(M().titulo)}</h1><p>Plano de mesas</p>${svg}</svg>`);
}

// ── Diseño ────────────────────────────────────────────────
function vistaDiseno() {
  const e = { paleta: 'blanco', fuente: D.fuentes[0].id, foto: '', forma: 'circulo', icono: true, ...(M().estilo || {}) };
  const vista = el('iframe', { class: 'mp-vista', title: 'Vista previa', src: `${D.links.publico}?v=${Date.now()}` });
  const recargar = () => { vista.src = `${D.links.publico}?v=${Date.now()}`; };
  const cambiar = async (c) => { Object.assign(e, c); if (await guardarAjustes({ estilo: e }, { silencio: true })) { recargar(); dibujarControles(); } };
  const controles = el('div');
  const subir = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true, onchange: async () => {
    const f = subir.files[0]; if (!f) return;
    try {
      estado('Subiendo la foto…');
      const blob = await achicar(f, 1400);
      const r = await fetch(`${API}/foto`, { method: 'POST', headers: { 'content-type': 'image/jpeg', ...(K ? { 'x-clave': K } : {}) }, body: blob });
      const j = await r.json(); if (!r.ok) throw new Error(j.error || 'No se pudo subir');
      await cambiar({ foto: j.url });
    } catch (x) { aviso(x.message, true); }
    subir.value = '';
  } });
  const dibujarControles = () => {
    controles.replaceChildren(
      el('h3', {}, 'Colores'),
      el('div', { class: 'mp-paletas' }, Object.entries(D.paletas).map(([id, p]) => el('button', { type: 'button', class: `mp-paleta${e.paleta === id ? ' activa' : ''}`, title: p.nombre, 'aria-pressed': e.paleta === id ? 'true' : 'false', onclick: () => cambiar({ paleta: id }) },
        el('span', { class: 'mp-muestra', style: `background:${p.fondo};border-color:${p.borde}` }, el('i', { style: `background:${p.texto}` }), el('i', { style: `background:${p.acento}` })), el('small', {}, p.nombre)))),
      el('h3', {}, 'Tipografía del nombre'),
      el('div', { class: 'mp-fuentes' }, D.fuentes.map((f) => el('button', { type: 'button', class: `mp-fuente${e.fuente === f.id ? ' activa' : ''}`, onclick: () => cambiar({ fuente: f.id }) },
        el('span', { style: `font-family:'${f.id}',serif` }, M().titulo || 'Lucía & Martín'), el('small', {}, f.nombre)))),
      el('h3', {}, 'Foto'),
      e.foto ? el('div', { class: 'mp-foto' }, el('img', { src: e.foto, alt: '' }), el('div', { class: 'mp-botones' },
        el('label', { class: 'mp-inline' }, el('input', { type: 'radio', name: 'forma', checked: e.forma !== 'banner', onchange: () => cambiar({ forma: 'circulo' }) }), ' Redonda'),
        el('label', { class: 'mp-inline' }, el('input', { type: 'radio', name: 'forma', checked: e.forma === 'banner', onchange: () => cambiar({ forma: 'banner' }) }), ' Ancha, arriba'),
        boton('Cambiar', () => subir.click(), 'btn btn-sec btn-chico'), boton('Quitar', () => cambiar({ foto: '' }), 'btn btn-sec btn-chico')))
        : el('div', { class: 'mp-botones' }, boton('Subir una foto', () => subir.click(), 'btn btn-sec'),
          el('label', { class: 'mp-inline' }, el('input', { type: 'checkbox', checked: e.icono !== false, onchange: (x) => cambiar({ icono: x.target.checked }) }), ' Sin foto: mostrar el dibujo de la mesa')),
      subir);
  };
  dibujarControles();
  const campo = (etq, k, attrs = {}) => el('label', { class: 'mp-campo' }, etq, el(attrs.area ? 'textarea' : 'input', { ...attrs, area: null, value: attrs.area ? null : M()[k] || '', onchange: async (x) => { if (await guardarAjustes({ [k]: x.target.value }, { silencio: true })) recargar(); } }, attrs.area ? M()[k] || '' : null));
  const idioma = el('select', { onchange: async (x) => { if (await guardarAjustes({ idioma: x.target.value }, { silencio: true })) recargar(); } },
    [['es', 'Español (tú)'], ['es-ar', 'Español (vos)'], ['es-es', 'Español de España'], ['en', 'English'], ['pt', 'Português'], ['fr', 'Français'], ['it', 'Italiano'], ['de', 'Deutsch'], ['nl', 'Nederlands'], ['ca', 'Català']]
      .map(([v, n]) => el('option', { value: v, selected: (M().idioma || 'es') === v }, n)));
  return [
    el('div', { class: 'mp-diseno' },
      el('div', {},
        tarjeta('Textos de la página',
          campo('Nombre del evento', 'titulo', { maxlength: 60 }), campo('Texto chico de arriba', 'subtitulo', { maxlength: 60, placeholder: 'Nuestra boda' }),
          campo('Fecha', 'fecha', { type: 'date' }), campo('Mensaje al final (opcional)', 'mensaje', { area: true, maxlength: 300, rows: 2, placeholder: '¡Gracias por acompañarnos!' }),
          el('label', { class: 'mp-campo' }, 'Idioma de la página', idioma),
          el('label', { class: 'mp-inline' }, el('input', { type: 'checkbox', checked: M().activa !== false, onchange: async (x) => { if (await guardarAjustes({ activa: x.target.checked })) recargar(); } }), ' Página activa (si se apaga, nadie puede buscar en la lista)')),
        tarjeta('Estilo', controles)),
      el('div', { class: 'mp-vista-env' }, el('p', { class: 'ayuda' }, 'Así se ve en el celular'), el('div', { class: 'mp-celu' }, vista))),
  ];
}
// Achica la foto en el navegador (JPG de hasta 1400 px): sube rápido y pesa poco para los invitados
function achicar(archivo, max) {
  return new Promise((ok, mal) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob((b) => (b ? ok(b) : mal(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.85);
    };
    img.onerror = () => mal(new Error('No se pudo leer la foto'));
    img.src = URL.createObjectURL(archivo);
  });
}

// ── Compartir y QR ───────────────────────────────────────
function vistaCompartir() {
  const qr = qrSvg(D.links.publico, 240);
  const slug = el('input', { type: 'text', value: M().slug, maxlength: 40, class: 'mp-slug', 'aria-label': 'Link' });
  return [
    tarjeta('Link de «Busca tu mesa»',
      ayuda('Los invitados escanean el QR (o abren el link), escriben su nombre y ven su mesa. Nunca se muestra la lista entera.'),
      el('div', { class: 'mp-slug-fila' }, el('span', {}, `${location.host}/mesas/`), slug, boton('Guardar', async () => {
        if (await guardarAjustes({ slug: slug.value })) { const r = await api(); D = r; dibujar(); }
      }, 'btn btn-sec btn-chico')),
      el('div', { class: 'mp-qr', html: qr }),
      el('div', { class: 'mp-botones mp-centro' }, boton('Cartel para imprimir (A4)', () => cartel('a4'), 'btn'), boton('Cartel chico (A5)', () => cartel('a5'), 'btn btn-sec'),
        boton('Descargar QR (PNG)', () => descargarPNG(qrSvg(D.links.publico, 1200), `qr-${M().slug}.png`), 'btn btn-sec'), boton('Copiar link', () => copiar(D.links.publico, 'Link copiado'), 'btn btn-sec'),
        el('a', { class: 'btn btn-wa', href: `https://wa.me/?text=${encodeURIComponent(`Busca tu mesa en ${M().titulo}: ${D.links.publico}`)}`, target: '_blank', rel: 'noopener' }, 'Compartir por WhatsApp'))),
    tarjeta('Pases de entrada con QR',
      ayuda('Cada invitado tiene su pase (su nombre, su mesa y un QR). En la entrada, la recepción lo escanea y marca la llegada. Se puede mandar por WhatsApp a cada uno o imprimir todos.'),
      el('div', { class: 'mp-botones' }, boton('Imprimir todos los pases', imprimirPases, 'btn'),
        boton('Excel con los links de los pases', () => descargarCSV('pases.csv', [['Nombre', 'Mesa', 'Teléfono', 'Link del pase'], ...lista().filter((i) => i.codigo).map((i) => [i.nombre, i.mesa || '', i.telefono || '', linkPase(i)])]), 'btn btn-sec')),
      lista().length ? el('ul', { class: 'mp-pases' }, lista().filter((i) => i.codigo).map((i) => {
        const tel = String(i.telefono || '').replace(/^00/, '').replace(/\D/g, '');
        return el('li', {}, el('span', {}, i.nombre, i.mesa ? el('small', {}, ` · Mesa ${i.mesa}`) : null),
          el('span', { class: 'mp-acc' }, boton('Ver QR', () => verPase(i), 'btn-link'), el('a', { class: 'btn-link', href: `https://wa.me/${tel.length >= 8 ? tel : ''}?text=${encodeURIComponent(textoPase(i))}`, target: '_blank', rel: 'noopener' }, 'WhatsApp')));
      })) : ayuda('Todavía no hay invitados en la lista.')),
  ];
}
function cartel(tam) {
  const { p, f } = estiloImpresion();
  const foto = M().estilo?.foto ? `<img class="foto" src="${location.origin}${esc(M().estilo.foto)}" alt="">` : '';
  imprimir(`Cartel · ${M().titulo}`, `<div class="cartel">${foto}${M().subtitulo ? `<p class="sub">${esc(M().subtitulo)}</p>` : ''}<p class="tit">${esc(M().titulo)}</p><p class="bt">Busca tu mesa</p><hr>
<div class="qr">${qrSvg(D.links.publico, 600, '#111', '#fff')}</div><p class="ins">Escanea el código con la cámara del celular<br>y escribe tu nombre para ver tu mesa</p><p class="url">${esc(D.links.publico.replace(/^https?:\/\//, ''))}</p></div>`,
    `@page{size:${tam === 'a5' ? 'A5' : 'A4'};margin:0}body{margin:0}.cartel{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:${p.fondo};color:${p.texto};min-height:${tam === 'a5' ? '210mm' : '297mm'};box-sizing:border-box;padding:${tam === 'a5' ? '14mm' : '22mm'} 16mm;text-align:center;display:flex;flex-direction:column;align-items:center;justify-content:center}
.foto{width:${tam === 'a5' ? 34 : 48}mm;height:${tam === 'a5' ? 34 : 48}mm;object-fit:cover;border-radius:50%;margin-bottom:6mm}.sub{margin:0;color:${p.suave};font-size:${tam === 'a5' ? 13 : 17}px;letter-spacing:.06em}
.tit{font-family:'${f}',serif;font-size:${tam === 'a5' ? 34 : 50}px;margin:2mm 0 4mm;line-height:1.2}.bt{text-transform:uppercase;letter-spacing:.2em;font-weight:700;font-size:${tam === 'a5' ? 15 : 21}px;margin:0}
hr{width:40%;border:0;border-top:1px solid ${p.acento};margin:5mm auto 7mm}.qr{background:#fff;padding:4mm;border-radius:6mm;width:${tam === 'a5' ? 62 : 92}mm}.qr svg{display:block;width:100%;height:auto}
.ins{margin:7mm 0 2mm;font-size:${tam === 'a5' ? 13 : 17}px}.url{margin:0;color:${p.suave};font-size:${tam === 'a5' ? 11 : 13}px}.no-imprimir{position:fixed;top:8px;left:8px}`);
}
function imprimirPases() {
  const { p, f } = estiloImpresion();
  const gente = lista().filter((i) => i.codigo);
  if (!gente.length) { aviso('Todavía no hay invitados en la lista', true); return; }
  imprimir(`Pases · ${M().titulo}`, `<div class="hoja">${gente.map((i) => `<div class="pase"><p class="tit">${esc(M().titulo)}</p><p class="quien">${esc(i.nombre)}</p>${i.mesa ? `<p class="mesa">Mesa ${esc(i.mesa)}${nombreMesa(i.mesa) ? ` · ${esc(nombreMesa(i.mesa))}` : ''}</p>` : ''}${personasDe(i) > 1 ? `<p class="pers">${personasDe(i)} personas</p>` : ''}<div class="qr">${qrSvg(linkPase(i), 300, '#111', '#fff')}</div></div>`).join('')}</div>`,
    `.hoja{display:grid;grid-template-columns:repeat(3,1fr);gap:10px}.pase{-webkit-print-color-adjust:exact;print-color-adjust:exact;background:${p.fondo};color:${p.texto};border:1px solid ${p.borde};border-radius:12px;padding:12px 10px;text-align:center;break-inside:avoid}
.tit{font-family:'${f}',serif;font-size:15px;margin:0 0 6px}.quien{font-weight:700;text-transform:uppercase;margin:0;font-size:12px}.mesa{margin:2px 0 0;color:${p.acento};font-weight:700}.pers{margin:0;color:${p.suave};font-size:11px}.qr{background:#fff;width:110px;margin:8px auto 0;padding:4px;border-radius:6px}.qr svg{display:block;width:100%;height:auto}`);
}

// ── Recepción ────────────────────────────────────────────
function vistaRecepcion() {
  const llegaron = lista().filter((i) => Number(i.llegaron) > 0);
  const total = totalPersonas(), ya = llegaron.reduce((s, i) => s + Number(i.llegaron), 0);
  return [
    tarjeta('Recepción del día del evento',
      ayuda('Quien recibe a los invitados abre este link en su celular: escanea el QR del pase (o busca por nombre) y marca cuántos llegaron. Pueden usarlo varias personas a la vez. Solo deja ver la lista y marcar llegadas.'),
      el('div', { class: 'mp-qr', html: qrSvg(D.links.recepcion, 200) }),
      el('div', { class: 'mp-botones mp-centro' }, enlace('Abrir la recepción', D.links.recepcion, 'btn'), boton('Copiar link', () => copiar(D.links.recepcion, 'Link de la recepción copiado'), 'btn btn-sec'),
        el('a', { class: 'btn btn-wa', href: `https://wa.me/?text=${encodeURIComponent(`Recepción de ${M().titulo}: ${D.links.recepcion}`)}`, target: '_blank', rel: 'noopener' }, 'Mandar por WhatsApp')),
      ayuda('Este link no necesita cuenta: compartirlo solo con quien hace la recepción.')),
    tarjeta(`Llegadas: ${ya} de ${total} personas`,
      el('div', { class: 'mp-barra' }, el('span', { style: `width:${total ? Math.round((ya / total) * 100) : 0}%` })),
      el('div', { class: 'mp-botones' }, boton('Actualizar', async () => { D = await api(); dibujar(); }, 'btn btn-sec btn-chico'),
        boton('Excel de llegadas', () => descargarCSV('llegadas.csv', [['Nombre', 'Mesa', 'Esperados', 'Llegaron', 'Hora'], ...lista().map((i) => [i.nombre, i.mesa || '', personasDe(i), i.llegaron || 0, i.llego ? new Date(i.llego).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : ''])]), 'btn btn-sec btn-chico')),
      llegaron.length ? el('ul', { class: 'mp-pases' }, llegaron.sort((a, b) => String(b.llego).localeCompare(String(a.llego))).map((i) => el('li', {}, el('span', {}, i.nombre, el('small', {}, ` · ${i.llegaron}/${personasDe(i)}${i.mesa ? ` · Mesa ${i.mesa}` : ''}`)), el('small', {}, i.llego ? new Date(i.llego).toLocaleTimeString('es', { hour: '2-digit', minute: '2-digit' }) : ''))))
        : ayuda('Todavía no llegó nadie.')),
  ];
}

// ── Accesos ──────────────────────────────────────────────
function vistaAccesos() {
  const mail = el('input', { type: 'email', placeholder: 'mail@ejemplo.com', class: 'mp-mail', 'aria-label': 'Mail' });
  const sumar = async () => {
    try { const r = await api('/accesos', { method: 'POST', body: JSON.stringify({ email: mail.value }) }); D.accesos = r.accesos; aviso('Acceso dado: le llega un mail'); dibujar(); } catch (e) { aviso(e.message, true); }
  };
  const quitar = async (a) => {
    if (!confirm(`¿Quitarle el acceso a ${a.email}?`)) return;
    try { const r = await api(`/accesos/${encodeURIComponent(a.id)}`, { method: 'DELETE' }); D.accesos = r.accesos; dibujar(); } catch (e) { aviso(e.message, true); }
  };
  return [
    tarjeta('Quién puede administrar',
      ayuda('Coadministradores: pueden editar la lista, las mesas y el diseño, y ver la recepción. Entran con su mail, sin contraseña.'),
      el('ul', { class: 'mp-pases' }, D.accesos.map((a) => el('li', {}, el('span', {}, a.nombre || a.email, el('small', {}, ` · ${a.rol === 'cliente' ? 'dueño' : 'coadministrador'}${a.nombre ? ` · ${a.email}` : ''}`)),
        a.rol !== 'cliente' && ['cliente', 'clave', 'equipo'].includes(D.rol) ? boton('Quitar', () => quitar(a), 'btn-link') : null))),
      el('div', { class: 'mp-slug-fila' }, mail, boton('Dar acceso', sumar, 'btn btn-chico'))),
    tarjeta('Link del panel', ayuda('Con este link se entra al panel sin cuenta (guardarlo en un lugar seguro).'), boton('Copiar link del panel', () => copiar(D.links.panel, 'Link del panel copiado'), 'btn btn-sec btn-chico')),
  ];
}

const VISTAS = { resumen: vistaResumen, invitados: vistaInvitados, mesas: vistaMesas, diseno: vistaDiseno, compartir: vistaCompartir, recepcion: vistaRecepcion, accesos: vistaAccesos };

api().then((r) => { D = r; dibujar(); }).catch((e) => { app.replaceChildren(el('p', { class: 'mp-error' }, e.message)); });
window.addEventListener('beforeunload', (e) => { if (document.querySelector('.mp-estado')?.textContent === 'Guardando…') { e.preventDefault(); e.returnValue = ''; } });
