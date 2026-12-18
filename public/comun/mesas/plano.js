// README (ronda 184) · Organizador de mesas y accesos → pestaña «Mesas». Plano del salón (vista de plano o de lista):
// mesas redondas, largas, principal, cuadradas, imperiales y ovaladas; elementos (pista, DJ, barra…); mover, girar, copiar,
// ponerles nombre, insertar varias. Los asientos no llevan número: los ocupados se pintan. Los invitados se arrastran a la
// mesa (o, en el celular, se tocan y después se toca la mesa). Los anfitriones (los novios o el agasajado) también se sientan.
// Todo se guarda solo: el plano en datos.mesas.plano y la mesa de cada invitado en la lista (invitados.mesa = número de mesa).

const SVGNS = 'http://www.w3.org/2000/svg';
const sv = (tag, attrs = {}, ...hijos) => {
  const e = document.createElementNS(SVGNS, tag);
  for (const [k, v] of Object.entries(attrs)) if (v != null && v !== false) e.setAttribute(k, v);
  for (const h of hijos.flat()) if (h != null) e.append(h instanceof Node ? h : document.createTextNode(String(h)));
  return e;
};
const rid = (p) => `${p}${Math.random().toString(36).slice(2, 8)}`;
const REJILLA = 10;
const ajustar = (v) => Math.round(v / REJILLA) * REJILLA;
const esMovil = () => matchMedia('(max-width: 1023px)').matches;

export const FORMAS = [
  ['redonda', 'Redonda', 10], ['larga', 'Larga', 10], ['principal', 'Principal', 8], ['cuadrada', 'Cuadrada', 8], ['imperial', 'Imperial', 12], ['ovalada', 'Ovalada', 10],
];
export const ELEMENTOS = [
  ['pista', 'Pista de baile', 260, 200], ['dj', 'DJ', 120, 70], ['escenario', 'Escenario', 240, 110], ['barra', 'Barra', 220, 60], ['buffet', 'Buffet', 220, 70],
  ['torta', 'Torta', 80, 80], ['entrada', 'Entrada', 140, 40], ['banos', 'Baños', 120, 70], ['photobooth', 'Photobooth', 110, 110], ['regalos', 'Mesa de regalos', 140, 60],
  ['cabina', 'Cabina de fotos', 110, 90], ['planta', 'Planta', 50, 50], ['columna', 'Columna', 40, 40], ['pared', 'Pared', 300, 14], ['texto', 'Texto', 140, 40],
];
const nombreElemento = (t) => (ELEMENTOS.find((x) => x[0] === t) || [])[1] || 'Elemento';

// Medidas y lugares de las sillas de cada forma (en el sistema de la mesa, centrado en 0,0)
const SILLA = 11;
function geometria(m) {
  const n = Math.max(0, Number(m.sillas) || 0);
  const lugares = [];
  if (m.forma === 'redonda' || m.forma === 'ovalada') {
    const rx = m.forma === 'ovalada' ? Math.max(56, n * 7.5) : Math.max(34, n * 5.6), ry = m.forma === 'ovalada' ? Math.max(34, rx * 0.58) : rx;
    for (let i = 0; i < n; i++) { const a = (i / n) * Math.PI * 2 - Math.PI / 2; lugares.push([Math.cos(a) * (rx + 17), Math.sin(a) * (ry + 17)]); }
    return { tipo: 'elipse', rx, ry, lugares, ancho: (rx + 30) * 2, alto: (ry + 30) * 2 };
  }
  if (m.forma === 'cuadrada') {
    const porLado = Math.max(1, Math.ceil(n / 4)), lado = Math.max(70, porLado * 32 + 12), h = lado / 2;
    for (let i = 0; i < n; i++) {
      const s = i % 4, k = Math.floor(i / 4), cant = Math.ceil((n - s) / 4), pos = -h + ((k + 1) * lado) / (cant + 1);
      lugares.push(s === 0 ? [pos, -h - 17] : s === 1 ? [h + 17, pos] : s === 2 ? [-pos, h + 17] : [-h - 17, -pos]);
    }
    return { tipo: 'rect', w: lado, h: lado, lugares, ancho: lado + 60, alto: lado + 60 };
  }
  // Largas: principal (un solo lado, hacia el salón), larga (dos lados), imperial (dos lados y las cabeceras)
  const unLado = m.forma === 'principal' || m.unLado;
  const cabeceras = m.forma === 'imperial' ? Math.min(2, n) : 0;
  const costado = n - cabeceras;
  const arriba = unLado ? 0 : Math.floor(costado / 2), abajo = costado - arriba;
  const w = Math.max(120, Math.max(arriba, abajo) * 34 + 20), h = m.forma === 'principal' ? 48 : 60;
  const fila = (cant, y) => { for (let i = 0; i < cant; i++) lugares.push([-w / 2 + ((i + 1) * w) / (cant + 1), y]); };
  fila(abajo, h / 2 + 17); fila(arriba, -h / 2 - 17);
  if (cabeceras >= 1) lugares.push([-w / 2 - 17, 0]);
  if (cabeceras >= 2) lugares.push([w / 2 + 17, 0]);
  return { tipo: 'rect', w, h, lugares, ancho: w + 70, alto: h + 70 };
}

export function crearPlano(ctx) {
  const { el, icono, aviso } = ctx;
  const D = ctx.D;
  const M = () => D.mesas;
  const P = () => M().plano;
  const lista = () => D.invitados;
  const tipoEvento = () => M().tipo;
  // Anfitriones: los novios (dos) o el agasajado (uno); sus nombres son los del evento
  const anfitriones = () => {
    const n = D.nombres || {};
    return [['a', n.a], ['b', n.b]].filter(([, x]) => x).map(([k, x]) => ({ k, nombre: x, mesa: M().anfitriones?.[k] || '' }));
  };
  const rotuloAnfitriones = () => (tipoEvento() === 'boda' ? 'Novios' : anfitriones().length > 1 ? 'Anfitriones' : 'Agasajado/a');
  const personasDe = ctx.personasDe;
  const ocupados = (n) => lista().filter((i) => String(i.mesa || '') === String(n)).reduce((s, i) => s + personasDe(i), 0)
    + anfitriones().filter((a) => String(a.mesa) === String(n)).length;
  function ocupadosIni(n) { return lista().filter((i) => String(i.mesa || '') === String(n)).reduce((s2, i) => s2 + personasDe(i), 0); }
  const textoMesa = (m) => (m.nombre ? (/^\d+$/.test(m.n) ? `${m.n} · ${m.nombre}` : m.nombre) : `${ctx.tr('Mesa')} ${m.n}`);
  const sigNumero = () => String(Math.max(0, ...P().mesas.map((m) => Number(m.n)).filter(Number.isFinite)) + 1);

  // Las mesas que ya tienen invitados (cargadas desde Excel o en «Invitados») y no están en el plano: se agregan en filas
  {
    const faltan = [...new Set(lista().map((i) => String(i.mesa || '').trim()).filter((n) => n && !P().mesas.some((m) => String(m.n) === n)))]
      .sort((a, b) => a.localeCompare(b, 'es', { numeric: true }));
    if (faltan.length) {
      const y0 = P().mesas.length || P().elementos.length ? Math.max(...P().mesas.concat(P().elementos).map((x) => x.y)) + 200 : 160;
      faltan.forEach((n, i) => P().mesas.push({ id: rid('m'), n, nombre: /^\d+$/.test(n) ? '' : n, forma: 'redonda', sillas: Math.max(Number(M().asientos) || 10, ocupadosIni(n)), x: 160 + (i % 5) * 190, y: y0 + Math.floor(i / 5) * 190, rot: 0 }));
      setTimeout(() => ctx.guardarAjustes({ plano: P() }, { silencio: true }), 0);
    }
  }
  // ── Guardado ──
  let tGuardar = null;
  const guardarPlano = () => { clearTimeout(tGuardar); ctx.estado('Guardando…'); tGuardar = setTimeout(() => ctx.guardarAjustes({ plano: P(), anfitriones: M().anfitriones }, { silencio: true }), 600); };
  const sentar = (codigo, mesa) => {
    const i = lista().find((x) => x.codigo === codigo || x === codigo);
    if (!i) return;
    i.mesa = mesa ? String(mesa) : '';
    ctx.guardarLista(); pintarTodo();
  };
  const sentarAnfitrion = (k, mesa) => { M().anfitriones = { ...(M().anfitriones || {}), [k]: mesa ? String(mesa) : '' }; guardarPlano(); pintarTodo(); };

  // ── Estado de la vista ──
  let modo = M().vistaPlano === 'lista' ? 'lista' : 'plano';
  let sel = null; // { tipo: 'mesa'|'elemento', id }
  let vista = { k: 1, x: 40, y: 40 };
  let filtroLado = 'sin'; // sin | todos
  let buscarTxt = '';
  let enEspera = null; // celular: invitado elegido para sentar (se toca la mesa)

  const raiz = el('div', { class: 'pl' });
  const lado = el('aside', { class: 'pl-lado' });
  const escenario = el('div', { class: 'pl-escenario' });
  const svg = sv('svg', { class: 'pl-svg', role: 'application', 'aria-label': 'Plano del salón' });
  const capa = sv('g');
  const defs = sv('defs', {}, sv('pattern', { id: 'pl-puntos', width: 20, height: 20, patternUnits: 'userSpaceOnUse' }, sv('circle', { cx: 1, cy: 1, r: 1, fill: '#d4d8d5' })),
    sv('pattern', { id: 'pl-pista', width: 24, height: 24, patternUnits: 'userSpaceOnUse' }, sv('rect', { width: 12, height: 12, fill: '#ececec' }), sv('rect', { x: 12, y: 12, width: 12, height: 12, fill: '#ececec' })));
  const fondo = sv('rect', { x: -20000, y: -20000, width: 40000, height: 40000, fill: 'url(#pl-puntos)', class: 'pl-fondo' });
  capa.append(fondo);
  svg.append(defs, capa);
  const barraSel = el('div', { class: 'pl-sel', hidden: true });
  const banner = el('div', { class: 'pl-banner', hidden: true });
  const listaCaja = el('div', { class: 'pl-lista' });
  const zoomTxt = el('span', { class: 'pl-zoom-num' }, '100 %');

  const aplicarVista = () => { capa.setAttribute('transform', `translate(${vista.x} ${vista.y}) scale(${vista.k})`); zoomTxt.textContent = `${Math.round(vista.k * 100)} %`; posicionarBarra(); };
  const aMundo = (cx, cy) => { const r = svg.getBoundingClientRect(); return [(cx - r.left - vista.x) / vista.k, (cy - r.top - vista.y) / vista.k]; };
  const zoom = (f, cx, cy) => {
    const r = svg.getBoundingClientRect();
    cx ??= r.left + r.width / 2; cy ??= r.top + r.height / 2;
    const k = Math.max(0.2, Math.min(3, vista.k * f));
    const [wx, wy] = aMundo(cx, cy);
    vista = { k, x: cx - r.left - wx * k, y: cy - r.top - wy * k };
    aplicarVista();
  };
  // Encuadrar todo lo que hay en el plano
  function encuadrar() {
    const r = svg.getBoundingClientRect();
    if (!r.width) return;
    const cajas = [...P().mesas.map((m) => { const g = geometria(m); const s = Math.max(g.ancho, g.alto) / 2; return [m.x - s, m.y - s, m.x + s, m.y + s]; }),
      ...P().elementos.map((e) => { const s = Math.max(e.w, e.h) / 2; return [e.x - s, e.y - s, e.x + s, e.y + s]; })];
    if (!cajas.length) { vista = { k: 1, x: 40, y: 40 }; aplicarVista(); return; }
    const x0 = Math.min(...cajas.map((c) => c[0])), y0 = Math.min(...cajas.map((c) => c[1])), x1 = Math.max(...cajas.map((c) => c[2])), y1 = Math.max(...cajas.map((c) => c[3]));
    const k = Math.max(0.2, Math.min(1.4, Math.min((r.width - 60) / (x1 - x0 || 1), (r.height - 60) / (y1 - y0 || 1))));
    vista = { k, x: (r.width - (x1 - x0) * k) / 2 - x0 * k, y: (r.height - (y1 - y0) * k) / 2 - y0 * k };
    aplicarVista();
  }
  // Lugar libre para algo nuevo: el centro de lo que se ve
  const centroVisible = () => { const r = svg.getBoundingClientRect(); const [x, y] = aMundo(r.left + r.width / 2, r.top + r.height / 2); return [ajustar(x), ajustar(y)]; };

  // ── Dibujo ──
  function dibujarMesa(m) {
    const g = geometria(m), oc = ocupados(m.n), lleno = oc > m.sillas;
    const grupo = sv('g', { class: `pl-mesa${sel?.id === m.id ? ' sel' : ''}${lleno ? ' llena' : ''}${enEspera ? ' destino' : ''}`, transform: `translate(${m.x} ${m.y}) rotate(${m.rot || 0})`, 'data-id': m.id, 'data-tipo': 'mesa', 'data-n': m.n });
    g.lugares.forEach(([x, y], i) => grupo.append(sv('circle', { cx: x.toFixed(1), cy: y.toFixed(1), r: SILLA, class: `pl-silla${i < oc ? ' ocupada' : ''}` })));
    if (g.tipo === 'elipse') grupo.append(sv('ellipse', { cx: 0, cy: 0, rx: g.rx, ry: g.ry, class: 'pl-tabla' }));
    else grupo.append(sv('rect', { x: -g.w / 2, y: -g.h / 2, width: g.w, height: g.h, rx: m.forma === 'cuadrada' ? 6 : 4, class: `pl-tabla${m.forma === 'principal' ? ' principal' : ''}` }));
    // Los textos no giran con la mesa (siempre derechos)
    const t = sv('g', { transform: `rotate(${-(m.rot || 0)})` },
      sv('text', { class: 'pl-num', y: m.nombre ? -4 : 2 }, m.nombre ? (m.nombre.length > 16 ? `${m.nombre.slice(0, 15)}…` : m.nombre) : `${ctx.tr('Mesa')} ${m.n}`),
      sv('text', { class: `pl-cuenta${lleno ? ' rojo' : ''}`, y: m.nombre ? 13 : 18 }, m.nombre ? `${m.n} · ${oc}/${m.sillas}` : `${oc}/${m.sillas}`));
    grupo.append(t);
    return grupo;
  }
  function dibujarElemento(e) {
    const grupo = sv('g', { class: `pl-elem pl-e-${e.tipo}${sel?.id === e.id ? ' sel' : ''}`, transform: `translate(${e.x} ${e.y}) rotate(${e.rot || 0})`, 'data-id': e.id, 'data-tipo': 'elemento' });
    grupo.append(sv('rect', { x: -e.w / 2, y: -e.h / 2, width: e.w, height: e.h, rx: e.tipo === 'planta' || e.tipo === 'columna' ? Math.min(e.w, e.h) / 2 : 8, class: 'pl-caja', ...(e.tipo === 'pista' ? { fill: 'url(#pl-pista)' } : {}) }));
    if (e.tipo !== 'pared' && e.tipo !== 'columna') grupo.append(sv('text', { class: 'pl-etiqueta', y: 5, transform: `rotate(${-(e.rot || 0)})` }, e.etiqueta || nombreElemento(e.tipo)));
    if (sel?.id === e.id) grupo.append(sv('rect', { x: e.w / 2 - 8, y: e.h / 2 - 8, width: 16, height: 16, rx: 3, class: 'pl-tirador', 'data-tirador': '1' }));
    return grupo;
  }
  function pintarPlano() {
    capa.replaceChildren(fondo, ...P().elementos.map(dibujarElemento), ...P().mesas.map(dibujarMesa));
    pintarBarraSel();
  }
  const itemSel = () => (sel ? (sel.tipo === 'mesa' ? P().mesas : P().elementos).find((x) => x.id === sel.id) : null);
  function posicionarBarra() {
    const it = itemSel();
    if (!it || modo !== 'plano') { barraSel.hidden = true; return; }
    const r = svg.getBoundingClientRect(), re = escenario.getBoundingClientRect();
    const alto = sel.tipo === 'mesa' ? geometria(it).alto / 2 : it.h / 2 + 10;
    const x = r.left - re.left + vista.x + it.x * vista.k, y = r.top - re.top + vista.y + (it.y - alto) * vista.k - 52;
    barraSel.style.left = `${Math.max(8, Math.min(re.width - 250, x - 120))}px`;
    barraSel.style.top = `${Math.max(56, y)}px`;
    barraSel.hidden = false;
  }
  function pintarBarraSel() {
    const it = itemSel();
    if (!it) { barraSel.hidden = true; return; }
    const b = (ico, titulo, fn, clase = '') => el('button', { type: 'button', class: `pl-sel-btn ${clase}`, title: ctx.tr(titulo), 'aria-label': ctx.tr(titulo), html: icono(ico, 18), onclick: (ev) => { ev.stopPropagation(); fn(); } });
    barraSel.replaceChildren(
      b('editar', sel.tipo === 'mesa' ? 'Editar mesa e invitados' : 'Editar', () => (sel.tipo === 'mesa' ? fichaMesa(it) : fichaElemento(it))),
      b('rotar', 'Girar 45°', () => { it.rot = ((Number(it.rot) || 0) + 45) % 360; guardarPlano(); pintarPlano(); }),
      b('copiar', 'Duplicar', () => duplicar(it)),
      b('quitar', 'Borrar', () => borrar(it), 'peligro'),
      b('cerrar', 'Listo', () => { sel = null; pintarPlano(); }));
    posicionarBarra();
  }

  // ── Acciones ──
  function nuevaMesa(forma, extra = {}) {
    const [x, y] = centroVisible();
    const f = FORMAS.find((z) => z[0] === forma) || FORMAS[0];
    const m = { id: rid('m'), n: sigNumero(), nombre: forma === 'principal' ? ctx.tr('Principal') : '', forma, sillas: Number(M().asientos) && forma === 'redonda' ? Number(M().asientos) : f[2], x, y, rot: 0, ...extra };
    // Que no caiga encima de otra: se corre a la derecha hasta encontrar lugar
    const pisa = (a) => P().mesas.some((o) => Math.hypot(o.x - a.x, o.y - a.y) < 150);
    for (let i = 0; i < 40 && pisa(m); i++) { m.x += 170; if (i % 5 === 4) { m.x -= 850; m.y += 170; } }
    P().mesas.push(m); sel = { tipo: 'mesa', id: m.id };
    guardarPlano(); pintarTodo();
    return m;
  }
  function nuevoElemento(tipo) {
    const [x, y] = centroVisible();
    const d = ELEMENTOS.find((z) => z[0] === tipo) || ELEMENTOS.at(-1);
    const e = { id: rid('e'), tipo, etiqueta: tipo === 'texto' ? ctx.tr('Texto') : '', x, y, w: d[2], h: d[3], rot: 0 };
    const choca = (a2) => P().mesas.some((o) => Math.abs(o.x - a2.x) < geometria(o).ancho / 2 + a2.w / 2 && Math.abs(o.y - a2.y) < geometria(o).alto / 2 + a2.h / 2)
      || P().elementos.some((o) => Math.abs(o.x - a2.x) < (o.w + a2.w) / 2 && Math.abs(o.y - a2.y) < (o.h + a2.h) / 2);
    for (let i = 0; i < 60 && choca(e); i++) { e.y -= 60; if (i % 6 === 5) { e.y += 360; e.x += 200; } }
    P().elementos.push(e); sel = { tipo: 'elemento', id: e.id };
    guardarPlano(); pintarTodo();
  }
  function duplicar(it) {
    if (sel.tipo === 'mesa') { const c = { ...it, id: rid('m'), n: sigNumero(), x: it.x + 60, y: it.y + 60 }; if (/^\d+$/.test(it.n) && it.nombre && it.forma !== 'principal') c.nombre = ''; P().mesas.push(c); sel = { tipo: 'mesa', id: c.id }; }
    else { const c = { ...it, id: rid('e'), x: it.x + 40, y: it.y + 40 }; P().elementos.push(c); sel = { tipo: 'elemento', id: c.id }; }
    guardarPlano(); pintarTodo();
  }
  function borrar(it) {
    if (sel.tipo === 'mesa') {
      const n = it.n, cuantos = lista().filter((i) => String(i.mesa) === String(n)).length;
      if (cuantos && !confirm(ctx.tr('La mesa {n} tiene {k} invitados sentados: quedan sin mesa. ¿Borrarla?', { n, k: cuantos }))) return;
      lista().forEach((i) => { if (String(i.mesa) === String(n)) i.mesa = ''; });
      anfitriones().forEach((a) => { if (String(a.mesa) === String(n)) M().anfitriones[a.k] = ''; });
      if (cuantos) ctx.guardarLista();
      P().mesas = P().mesas.filter((x) => x.id !== it.id);
    } else P().elementos = P().elementos.filter((x) => x.id !== it.id);
    sel = null; guardarPlano(); pintarTodo();
  }
  function insertarVarias() {
    const forma = el('select', {}, FORMAS.filter(([f]) => f !== 'principal').map(([f, t]) => el('option', { value: f }, ctx.tr(t))));
    const cant = el('input', { type: 'number', min: 1, max: 60, value: 10, inputmode: 'numeric' });
    const sillas = el('input', { type: 'number', min: 1, max: 40, value: Number(M().asientos) || 10, inputmode: 'numeric' });
    const porFila = el('input', { type: 'number', min: 1, max: 12, value: 5, inputmode: 'numeric' });
    const fila = (t, c) => el('label', { class: 'inv-campo' }, el('span', {}, t), c);
    ctx.abrirModal('Insertar varias mesas',
      el('p', { class: 'ayuda' }, 'Se arman en filas, numeradas a continuación de las que ya hay. Después se mueven, se giran y se les cambia la cantidad de sillas una por una.'),
      el('div', { class: 'inv-form-dos' }, fila('Forma', forma), fila('Cantidad', cant)),
      el('div', { class: 'inv-form-dos' }, fila('Sillas por mesa', sillas), fila('Mesas por fila', porFila)),
      el('div', { class: 'ad-botones' }, el('button', { type: 'button', class: 'btn', onclick: () => {
        const n = Math.max(1, Math.min(60, parseInt(cant.value, 10) || 1)), s = Math.max(1, Math.min(40, parseInt(sillas.value, 10) || 10)), pf = Math.max(1, Math.min(12, parseInt(porFila.value, 10) || 5));
        const base = P().mesas.concat(P().elementos);
        const y0 = base.length ? Math.max(...base.map((x) => x.y)) + 200 : 160, x0 = base.length ? Math.min(...base.map((x) => x.x)) : 160;
        const paso = forma.value === 'larga' || forma.value === 'imperial' ? 260 : 190;
        for (let i = 0; i < n; i++) P().mesas.push({ id: rid('m'), n: sigNumero(), nombre: '', forma: forma.value, sillas: s, x: ajustar(x0 + (i % pf) * paso), y: ajustar(y0 + Math.floor(i / pf) * 190), rot: 0 });
        ctx.cerrarModal(); sel = null; guardarPlano(); pintarTodo(); requestAnimationFrame(encuadrar);
        aviso(ctx.tr('{n} mesas agregadas', { n }));
      } }, el('span', { class: 'ad-ico', html: icono('mas', 16) }), ctx.tr('Insertar mesas'))));
  }

  // Ficha de una mesa: nombre, número, forma, sillas, giro y quiénes están sentados (con «sentar» y «quitar»)
  function fichaMesa(m) {
    const nombre = el('input', { type: 'text', value: m.nombre || '', maxlength: 40, placeholder: ctx.tr('Ej.: Familia de la novia') });
    const numero = el('input', { type: 'text', value: m.n, maxlength: 10 });
    const forma = el('select', {}, FORMAS.map(([f, t]) => el('option', { value: f, selected: m.forma === f }, ctx.tr(t))));
    const sillas = el('input', { type: 'number', min: 0, max: 60, value: m.sillas, inputmode: 'numeric' });
    const giro = el('input', { type: 'range', min: 0, max: 345, step: 15, value: ((Number(m.rot) || 0) % 360 + 360) % 360 });
    const fila = (t, c) => el('label', { class: 'inv-campo' }, el('span', {}, t), c);
    const sentados = el('div', { class: 'pl-ficha-lista' });
    const pintarSentados = () => {
      const aqui = lista().filter((i) => String(i.mesa) === String(m.n));
      const anf = anfitriones().filter((a) => String(a.mesa) === String(m.n));
      sentados.replaceChildren(
        el('p', { class: 'pl-ficha-cuenta' }, ctx.tr('{oc} de {s} lugares ocupados', { oc: ocupados(m.n), s: m.sillas })),
        ...anf.map((a) => el('div', { class: 'pl-fila anfitrion' }, el('span', { class: 'pl-fila-nombre' }, a.nombre), el('small', {}, ctx.tr(rotuloAnfitriones())),
          el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Quitar de la mesa'), html: icono('cerrar', 16), onclick: () => { sentarAnfitrion(a.k, ''); pintarSentados(); } }))),
        ...aqui.map((i) => el('div', { class: 'pl-fila' }, el('span', { class: 'pl-fila-nombre' }, i.nombre), el('small', {}, personasTxt(personasDe(i))),
          el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Quitar de la mesa'), html: icono('cerrar', 16), onclick: () => { sentar(i.codigo, ''); pintarSentados(); } }))),
        !aqui.length && !anf.length ? el('p', { class: 'ayuda' }, 'Todavía no hay nadie sentado en esta mesa.') : null);
    };
    pintarSentados();
    // Sentar: los que no tienen mesa (y los anfitriones sin mesa), con buscador
    const elegir = el('select', { class: 'pl-elegir' });
    const pintarElegir = () => {
      const sinMesa = lista().filter((i) => !String(i.mesa || '').trim());
      elegir.replaceChildren(el('option', { value: '' }, ctx.tr('＋ Sentar a alguien en esta mesa…')),
        ...anfitriones().filter((a) => !a.mesa).map((a) => el('option', { value: `@${a.k}` }, `${a.nombre} (${ctx.tr(rotuloAnfitriones())})`)),
        ...sinMesa.map((i) => el('option', { value: i.codigo }, `${i.nombre} · ${personasTxt(personasDe(i))}`)));
    };
    pintarElegir();
    elegir.addEventListener('change', () => {
      const v = elegir.value; if (!v) return;
      if (v.startsWith('@')) sentarAnfitrion(v.slice(1), m.n); else sentar(v, m.n);
      pintarSentados(); pintarElegir();
    });
    const aplicar = () => {
      const nuevoN = String(numero.value || '').trim().slice(0, 10) || m.n;
      if (nuevoN !== m.n && P().mesas.some((x) => x !== m && String(x.n) === nuevoN)) { aviso(ctx.tr('Ya hay una mesa {n}', { n: nuevoN }), true); return false; }
      if (nuevoN !== m.n) {
        let cambio = false;
        lista().forEach((i) => { if (String(i.mesa) === String(m.n)) { i.mesa = nuevoN; cambio = true; } });
        anfitriones().forEach((a) => { if (String(a.mesa) === String(m.n)) M().anfitriones[a.k] = nuevoN; });
        if (cambio) ctx.guardarLista();
        m.n = nuevoN;
      }
      Object.assign(m, { nombre: nombre.value.trim().slice(0, 40), forma: forma.value, sillas: Math.max(0, Math.min(60, parseInt(sillas.value, 10) || 0)), rot: Number(giro.value) || 0 });
      guardarPlano(); pintarTodo();
      return true;
    };
    [nombre, forma, sillas, giro].forEach((x) => x.addEventListener('change', aplicar));
    giro.addEventListener('input', () => { m.rot = Number(giro.value) || 0; pintarPlano(); });
    ctx.abrirModal(`${ctx.tr('Mesa')} ${m.n}`,
      el('div', { class: 'inv-form-dos' }, fila('Nombre (opcional)', nombre), fila('Número', numero)),
      el('div', { class: 'inv-form-dos' }, fila('Forma', forma), fila('Sillas', sillas)),
      fila('Giro', giro),
      el('h3', { class: 'ad-subtitulo' }, 'En esta mesa'), sentados, elegir,
      el('div', { class: 'ad-botones' }, el('button', { type: 'button', class: 'btn', onclick: () => { if (aplicar()) ctx.cerrarModal(); } }, ctx.tr('Listo')),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); duplicar(m); } }, el('span', { class: 'ad-ico', html: icono('copiar', 15) }), ctx.tr('Duplicar')),
        el('button', { type: 'button', class: 'btn btn-sec peligro', onclick: () => { ctx.cerrarModal(); sel = { tipo: 'mesa', id: m.id }; borrar(m); } }, el('span', { class: 'ad-ico', html: icono('quitar', 15) }), ctx.tr('Borrar'))));
  }
  function fichaElemento(e) {
    const etiqueta = el('input', { type: 'text', value: e.etiqueta || '', maxlength: 40, placeholder: ctx.tr(nombreElemento(e.tipo)) });
    const ancho = el('input', { type: 'number', min: 20, max: 3000, value: e.w, inputmode: 'numeric' });
    const alto = el('input', { type: 'number', min: 10, max: 3000, value: e.h, inputmode: 'numeric' });
    const giro = el('input', { type: 'range', min: 0, max: 345, step: 15, value: ((Number(e.rot) || 0) % 360 + 360) % 360 });
    const fila = (t, c) => el('label', { class: 'inv-campo' }, el('span', {}, t), c);
    const aplicar = () => { Object.assign(e, { etiqueta: etiqueta.value.trim().slice(0, 40), w: Math.max(20, parseInt(ancho.value, 10) || e.w), h: Math.max(10, parseInt(alto.value, 10) || e.h), rot: Number(giro.value) || 0 }); guardarPlano(); pintarPlano(); };
    [etiqueta, ancho, alto, giro].forEach((x) => x.addEventListener('change', aplicar));
    giro.addEventListener('input', () => { e.rot = Number(giro.value) || 0; pintarPlano(); });
    ctx.abrirModal(ctx.tr(nombreElemento(e.tipo)), fila('Texto', etiqueta), el('div', { class: 'inv-form-dos' }, fila('Ancho', ancho), fila('Alto', alto)), fila('Giro', giro),
      el('div', { class: 'ad-botones' }, el('button', { type: 'button', class: 'btn', onclick: () => { aplicar(); ctx.cerrarModal(); } }, ctx.tr('Listo')),
        el('button', { type: 'button', class: 'btn btn-sec peligro', onclick: () => { ctx.cerrarModal(); sel = { tipo: 'elemento', id: e.id }; borrar(e); } }, ctx.tr('Borrar'))));
  }
  const personasTxt = (n) => (n === 1 ? ctx.tr('1 persona') : ctx.tr('{n} personas', { n }));

  // ── Mover, encuadrar y arrastrar invitados ──
  const punteros = new Map();
  let gesto = null; // { tipo: 'pan'|'mover'|'tamano'|'pinch', ... }
  // README (ronda 185): en pantallas táctiles el plano arranca «fijo»: el dedo desplaza la página y un toque elige la mesa
  // (o sienta al invitado). Con «Mover plano» se mueven las mesas, se arrastra y se pellizca, como antes.
  const tactil = matchMedia('(pointer: coarse)').matches;
  let fijo = tactil, toque = null;
  const pintarFijo = () => {
    svg.style.touchAction = fijo ? 'pan-x pan-y' : 'none';
    raiz.classList.toggle('pl-fijo', fijo);
    const ay = raiz.querySelector('.pl-ayuda-plano');
    if (ay && tactil) ay.textContent = fijo ? ctx.tr('Plano fijo: desliza para recorrer la página y toca una mesa para elegirla. Para mover las mesas, toca «Mover plano».') : ctx.tr('Arrastra el fondo para moverte y usa dos dedos para acercar. Arrastra una mesa para moverla; tócala para editarla.');
    if (botonFijo) { botonFijo.innerHTML = icono(fijo ? 'candado' : 'mover', 16); botonFijo.append(fijo ? ctx.tr('Mover plano') : ctx.tr('Fijar plano')); botonFijo.setAttribute('aria-pressed', String(!fijo)); }
  };
  let botonFijo = null;
  svg.addEventListener('pointerdown', (ev) => {
    if (fijo && ev.pointerType === 'touch') { toque = { x: ev.clientX, y: ev.clientY, objetivo: ev.target }; return; }
    ev.preventDefault();
    punteros.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (punteros.size === 2) { // pellizcar para hacer zoom
      const [[ax, ay], [bx, by]] = [...punteros.values()];
      gesto = { tipo: 'pinch', d: Math.hypot(ax - bx, ay - by), k: vista.k };
      return;
    }
    const tirador = ev.target.closest('[data-tirador]');
    const g = ev.target.closest('[data-id]');
    svg.setPointerCapture(ev.pointerId);
    if (tirador && sel) { const it = itemSel(); gesto = { tipo: 'tamano', it, x0: ev.clientX, y0: ev.clientY, w: it.w, h: it.h }; return; }
    if (g) {
      const lista2 = g.dataset.tipo === 'mesa' ? P().mesas : P().elementos;
      const it = lista2.find((x) => x.id === g.dataset.id);
      gesto = { tipo: 'mover', it, g, x0: ev.clientX, y0: ev.clientY, ix: it.x, iy: it.y, movio: false, clase: g.dataset.tipo };
      return;
    }
    gesto = { tipo: 'pan', x0: ev.clientX, y0: ev.clientY, vx: vista.x, vy: vista.y, movio: false };
  });
  svg.addEventListener('pointermove', (ev) => {
    if (toque && Math.hypot(ev.clientX - toque.x, ev.clientY - toque.y) > 8) toque = null;
    if (!punteros.has(ev.pointerId)) return;
    punteros.set(ev.pointerId, [ev.clientX, ev.clientY]);
    if (!gesto) return;
    if (gesto.tipo === 'pinch' && punteros.size === 2) {
      const [[ax, ay], [bx, by]] = [...punteros.values()];
      const d = Math.hypot(ax - bx, ay - by);
      zoom((gesto.k * d) / gesto.d / vista.k, (ax + bx) / 2, (ay + by) / 2);
      return;
    }
    const dx = ev.clientX - gesto.x0, dy = ev.clientY - gesto.y0;
    if (Math.abs(dx) + Math.abs(dy) > 4) gesto.movio = true;
    if (gesto.tipo === 'pan' && gesto.movio) { vista.x = gesto.vx + dx; vista.y = gesto.vy + dy; aplicarVista(); }
    if (gesto.tipo === 'mover' && gesto.movio) {
      gesto.it.x = ajustar(gesto.ix + dx / vista.k); gesto.it.y = ajustar(gesto.iy + dy / vista.k);
      gesto.g.setAttribute('transform', `translate(${gesto.it.x} ${gesto.it.y}) rotate(${gesto.it.rot || 0})`);
      barraSel.hidden = true;
    }
    if (gesto.tipo === 'tamano') { gesto.it.w = Math.max(20, ajustar(gesto.w + (dx / vista.k) * 2)); gesto.it.h = Math.max(10, ajustar(gesto.h + (dy / vista.k) * 2)); pintarPlano(); }
  });
  const soltar = (ev) => {
    // Plano fijo: un toque sin deslizar elige la mesa o el elemento (o sienta al invitado elegido)
    if (toque) {
      const t = toque; toque = null;
      if (ev.type !== 'pointerup') return;
      const g = t.objetivo.closest?.('[data-id]');
      if (!g) { if (sel) { sel = null; pintarPlano(); } return; }
      const it = (g.dataset.tipo === 'mesa' ? P().mesas : P().elementos).find((x) => x.id === g.dataset.id);
      if (!it) return;
      if (enEspera && g.dataset.tipo === 'mesa') { soltarEnMesa(enEspera, it.n); enEspera = null; banner.hidden = true; pintarTodo(); return; }
      sel = { tipo: g.dataset.tipo, id: it.id }; pintarPlano();
      return;
    }
    punteros.delete(ev.pointerId);
    if (!gesto) return;
    const g = gesto; gesto = punteros.size ? gesto : null;
    if (g.tipo === 'pinch') { gesto = null; return; }
    if (g.tipo === 'mover') {
      if (g.movio) { guardarPlano(); sel = { tipo: g.clase, id: g.it.id }; pintarPlano(); return; }
      // Un toque: con un invitado elegido (celular), se lo sienta en esa mesa; si no, se elige la mesa
      if (enEspera && g.clase === 'mesa') { soltarEnMesa(enEspera, g.it.n); enEspera = null; banner.hidden = true; pintarTodo(); return; }
      sel = { tipo: g.clase, id: g.it.id }; pintarPlano();
      return;
    }
    if (g.tipo === 'tamano') { guardarPlano(); return; }
    if (g.tipo === 'pan' && !g.movio && sel) { sel = null; pintarPlano(); }
  };
  svg.addEventListener('pointerup', soltar);
  svg.addEventListener('pointercancel', soltar);
  svg.addEventListener('wheel', (ev) => { ev.preventDefault(); zoom(ev.deltaY < 0 ? 1.12 : 1 / 1.12, ev.clientX, ev.clientY); }, { passive: false });
  svg.addEventListener('dblclick', (ev) => { const g = ev.target.closest('[data-id]'); if (!g) return; const it = (g.dataset.tipo === 'mesa' ? P().mesas : P().elementos).find((x) => x.id === g.dataset.id); if (it) (g.dataset.tipo === 'mesa' ? fichaMesa(it) : fichaElemento(it)); });
  addEventListener('keydown', (ev) => {
    if (!document.body.contains(raiz) || modo !== 'plano' || !sel || /input|textarea|select/i.test(document.activeElement?.tagName || '') || document.querySelector('dialog[open]')) return;
    const it = itemSel(); if (!it) return;
    if (ev.key === 'Delete' || ev.key === 'Backspace') { ev.preventDefault(); borrar(it); }
    const flechas = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] };
    if (flechas[ev.key]) { ev.preventDefault(); it.x += flechas[ev.key][0] * REJILLA; it.y += flechas[ev.key][1] * REJILLA; guardarPlano(); pintarPlano(); }
  });

  // Arrastrar un invitado (o anfitrión) desde el costado o la lista hasta una mesa
  const soltarEnMesa = (quien, n) => {
    if (quien.startsWith('@')) sentarAnfitrion(quien.slice(1), n); else sentar(quien, n);
    const m = P().mesas.find((x) => String(x.n) === String(n));
    if (m && ocupados(n) > m.sillas) aviso(ctx.tr('La mesa {n} quedó con más personas que sillas', { n }), true);
  };
  function arrastrable(item, quien) {
    item.addEventListener('pointerdown', (e) => {
      if (e.button > 0 || e.target.closest('button,select')) return;
      const r = item.getBoundingClientRect();
      const x0 = e.clientX, y0 = e.clientY;
      let fantasma = null, destino = null, empezo = false;
      // En el celular, se arrastra después de mantener apretado un instante (si no, la lista se desplaza normal)
      const espera = e.pointerType === 'touch' ? 260 : 0;
      const t0 = Date.now();
      const mover = (ev) => {
        if (!empezo) {
          if (Math.hypot(ev.clientX - x0, ev.clientY - y0) < 6) return;
          if (Date.now() - t0 < espera) { quitar(); return; }
          empezo = true;
          fantasma = item.cloneNode(true);
          Object.assign(fantasma.style, { position: 'fixed', left: `${r.left}px`, top: `${r.top}px`, width: `${r.width}px`, zIndex: 9999, pointerEvents: 'none', opacity: '.92', boxShadow: '0 8px 24px rgba(0,0,0,.2)', background: '#fff', borderRadius: '10px' });
          document.body.append(fantasma); item.classList.add('arrastrando');
        }
        ev.preventDefault();
        fantasma.style.left = `${ev.clientX - (x0 - r.left)}px`; fantasma.style.top = `${ev.clientY - (y0 - r.top)}px`;
        const bajo = document.elementFromPoint(ev.clientX, ev.clientY);
        const d = bajo?.closest('.pl-mesa, .pl-tarjeta[data-n], .pl-sin');
        if (d !== destino) { destino?.classList.remove('sobre'); destino = d; destino?.classList.add('sobre'); }
      };
      const quitar = () => { removeEventListener('pointermove', mover); removeEventListener('pointerup', fin); removeEventListener('pointercancel', fin); };
      const fin = () => {
        quitar();
        if (!empezo) return;
        fantasma.remove(); item.classList.remove('arrastrando'); destino?.classList.remove('sobre');
        if (!destino) return;
        soltarEnMesa(quien, destino.classList.contains('pl-sin') ? '' : destino.dataset.n);
      };
      addEventListener('pointermove', mover, { passive: false }); addEventListener('pointerup', fin); addEventListener('pointercancel', fin);
    });
  }

  // ── Costado (computadora) / hoja de invitados (celular) ──
  const filaInvitado = (i, { conMesa = false } = {}) => {
    const fila = el('div', { class: 'pl-inv', title: ctx.tr('Arrastrar hasta una mesa') },
      el('span', { class: 'pl-inv-asa', html: icono('mover', 14) }), el('span', { class: 'pl-inv-nombre' }, i.nombre),
      conMesa && i.mesa ? el('small', { class: 'pl-inv-mesa' }, `${ctx.tr('Mesa')} ${i.mesa}`) : null,
      el('span', { class: 'pl-inv-n', title: personasTxt(personasDe(i)) }, String(personasDe(i))),
      esMovil() ? el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: () => elegirMesaPara(i.codigo, i.nombre) }, ctx.tr('Sentar')) : null);
    arrastrable(fila, i.codigo);
    return fila;
  };
  const filaAnfitrion = (a) => {
    const fila = el('div', { class: 'pl-inv anfitrion' }, el('span', { class: 'pl-inv-asa', html: icono('corazon', 14) }), el('span', { class: 'pl-inv-nombre' }, a.nombre),
      a.mesa ? el('small', { class: 'pl-inv-mesa' }, `${ctx.tr('Mesa')} ${a.mesa}`) : null, el('span', { class: 'pl-inv-n' }, '1'),
      esMovil() ? el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: () => elegirMesaPara(`@${a.k}`, a.nombre) }, ctx.tr('Sentar')) : null);
    arrastrable(fila, `@${a.k}`);
    return fila;
  };
  // Celular: se elige el invitado y después se toca la mesa (o se elige de la lista)
  function elegirMesaPara(quien, nombre) {
    ctx.cerrarModal();
    if (modo === 'lista') {
      const s = el('select', {}, el('option', { value: '' }, ctx.tr('Sin mesa')), P().mesas.map((m) => el('option', { value: m.n }, `${textoMesa(m)} · ${ocupados(m.n)}/${m.sillas}`)));
      ctx.abrirModal(nombre, el('label', { class: 'inv-campo' }, el('span', {}, ctx.tr('Mesa')), s), el('div', { class: 'ad-botones' }, el('button', { type: 'button', class: 'btn', onclick: () => { soltarEnMesa(quien, s.value); ctx.cerrarModal(); } }, ctx.tr('Listo'))));
      return;
    }
    enEspera = quien; sel = null;
    banner.replaceChildren(el('span', {}, ctx.tr('Toca la mesa para {nombre}', { nombre })), el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: () => { enEspera = null; banner.hidden = true; pintarPlano(); } }, ctx.tr('Cancelar')));
    banner.hidden = false; pintarPlano();
  }
  function listaInvitados() {
    const q = buscarTxt.trim().toLowerCase();
    const coincide = (x) => !q || String(x.nombre || '').toLowerCase().includes(q) || String(x.integrantes || '').toLowerCase().includes(q);
    const anf = anfitriones().filter(coincide);
    const sin = lista().filter((i) => !String(i.mesa || '').trim() && coincide(i));
    const con = filtroLado === 'todos' ? lista().filter((i) => String(i.mesa || '').trim() && coincide(i)) : [];
    const grupo = (t, filas, clase = '') => (filas.length ? [el('p', { class: `pl-grupo ${clase}` }, t), ...filas] : []);
    const totalSin = lista().filter((i) => !String(i.mesa || '').trim()).reduce((s, i) => s + personasDe(i), 0);
    return el('div', { class: 'pl-inv-lista pl-sin' },
      ...grupo(ctx.tr(rotuloAnfitriones()), anf.map(filaAnfitrion)),
      ...grupo(`${ctx.tr('Sin mesa')} (${totalSin})`, sin.map((i) => filaInvitado(i))),
      ...grupo(ctx.tr('Con mesa'), con.map((i) => filaInvitado(i, { conMesa: true }))),
      !lista().length ? el('p', { class: 'ayuda' }, 'Todavía no hay invitados. Agrégalos uno a uno aquí o carga la lista completa en la pestaña Invitados.') : null,
      lista().length && !sin.length && filtroLado === 'sin' && !q ? el('p', { class: 'pl-todos-sentados' }, ctx.tr('¡Todos tienen mesa!')) : null);
  }
  function pintarLado() {
    const filtros = el('div', { class: 'pl-filtros' }, [['sin', 'Sin mesa'], ['todos', 'Todos']].map(([k, t]) => el('button', { type: 'button', class: `ad-chip${filtroLado === k ? ' activo' : ''}`, onclick: () => { filtroLado = k; pintarLado(); } }, ctx.tr(t))));
    const buscar = el('input', { type: 'search', class: 'ad-buscar', placeholder: ctx.tr('Buscar invitado…'), value: buscarTxt, autocomplete: 'off', name: 'buscar-mesa' });
    buscar.addEventListener('input', () => { buscarTxt = buscar.value; lado.querySelector('.pl-inv-lista')?.replaceWith(listaInvitados()); });
    lado.replaceChildren(
      el('section', { class: 'pl-bloque' }, el('h3', {}, ctx.tr('Añadir mesa')),
        el('div', { class: 'pl-formas' }, FORMAS.map(([f, t]) => el('button', { type: 'button', class: 'pl-forma', title: ctx.tr(t), onclick: () => nuevaMesa(f) }, el('span', { html: iconoForma(f) }), el('small', {}, ctx.tr(t))))),
        el('button', { type: 'button', class: 'btn btn-sec btn-chico pl-varias', onclick: insertarVarias }, el('span', { class: 'ad-ico', html: icono('mas', 15) }), ctx.tr('Insertar varias mesas'))),
      el('section', { class: 'pl-bloque' }, el('h3', {}, ctx.tr('Añadir elemento')),
        el('div', { class: 'pl-elementos' }, ELEMENTOS.map(([t, n]) => el('button', { type: 'button', class: 'ad-chip', onclick: () => nuevoElemento(t) }, ctx.tr(n))))),
      el('section', { class: 'pl-bloque pl-bloque-inv' },
        el('div', { class: 'pl-inv-cabeza' }, el('h3', {}, ctx.tr('Invitados')), filtros),
        el('button', { type: 'button', class: 'btn inv-agregar pl-agregar', onclick: () => ctx.editarInvitado(null) }, el('span', { 'aria-hidden': 'true' }, '＋ '), ctx.tr('Agregar invitado')),
        buscar, listaInvitados()));
  }

  // ── Vista de lista: una tarjeta por mesa, los invitados se arrastran entre ellas ──
  function pintarLista() {
    const sinMesa = lista().filter((i) => !String(i.mesa || '').trim());
    const orden = [...P().mesas].sort((a, b) => String(a.n).localeCompare(String(b.n), 'es', { numeric: true }));
    // Mesas que aparecen en la lista de invitados pero no están en el plano (cargadas desde Excel)
    const huerfanas = [...new Set(lista().map((i) => String(i.mesa || '').trim()).filter((n) => n && !P().mesas.some((m) => String(m.n) === n)))];
    const tarjetaMesa = (m) => {
      const aqui = lista().filter((i) => String(i.mesa) === String(m.n));
      const anf = anfitriones().filter((a) => String(a.mesa) === String(m.n));
      const oc = ocupados(m.n);
      return el('section', { class: `pl-tarjeta${oc > m.sillas ? ' llena' : ''}`, 'data-n': m.n },
        el('header', {}, el('strong', {}, textoMesa(m)), el('span', { class: 'pl-tarjeta-cuenta' }, `${oc}/${m.sillas}`),
          el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Editar mesa'), html: icono('editar', 16), onclick: () => fichaMesa(m) })),
        el('div', { class: 'pl-sillas-mini', 'aria-hidden': 'true' }, Array.from({ length: Math.min(m.sillas, 40) }, (_, k) => el('i', { class: k < oc ? 'ocupada' : '' }))),
        ...anf.map(filaAnfitrion), ...aqui.map((i) => filaInvitado(i)),
        !aqui.length && !anf.length ? el('p', { class: 'ayuda pl-vacia' }, ctx.tr('Arrastra invitados aquí')) : null);
    };
    listaCaja.replaceChildren(
      el('div', { class: 'pl-lista-grilla' },
        el('section', { class: 'pl-tarjeta pl-sin-tarjeta pl-sin' }, el('header', {}, el('strong', {}, ctx.tr('Sin mesa')), el('span', { class: 'pl-tarjeta-cuenta' }, String(sinMesa.reduce((s, i) => s + personasDe(i), 0) + anfitriones().filter((a) => !a.mesa).length))),
          ...anfitriones().filter((a) => !a.mesa).map(filaAnfitrion), ...sinMesa.map((i) => filaInvitado(i)),
          !sinMesa.length ? el('p', { class: 'ayuda pl-vacia' }, ctx.tr('¡Todos tienen mesa!')) : null),
        ...orden.map(tarjetaMesa),
        ...huerfanas.map((n) => el('section', { class: 'pl-tarjeta', 'data-n': n }, el('header', {}, el('strong', {}, `${ctx.tr('Mesa')} ${n}`), el('button', { type: 'button', class: 'btn btn-chico btn-sec', onclick: () => { nuevaMesa('redonda', { n, sillas: Math.max(Number(M().asientos) || 10, ocupados(n)) }); } }, ctx.tr('Ponerla en el plano'))),
          ...lista().filter((i) => String(i.mesa) === n).map((i) => filaInvitado(i)))),
        el('button', { type: 'button', class: 'pl-tarjeta pl-nueva', onclick: () => nuevaMesa('redonda') }, el('span', { html: icono('mas', 26) }), ctx.tr('Nueva mesa'))));
  }
  // Ubicar automáticamente: los que no tienen mesa van a las mesas con lugar (las familias juntas, de mayor a menor)
  function ubicar() {
    const sin = lista().filter((i) => !String(i.mesa || '').trim()).sort((a, b) => personasDe(b) - personasDe(a));
    if (!sin.length) { aviso(ctx.tr('Todos tienen mesa')); return; }
    if (!P().mesas.length) { aviso(ctx.tr('Primero agrega las mesas'), true); return; }
    let ubicados = 0;
    for (const i of sin) {
      const m = P().mesas.find((x) => x.sillas - ocupados(x.n) >= personasDe(i));
      if (m) { i.mesa = String(m.n); ubicados++; }
    }
    ctx.guardarLista(); pintarTodo();
    aviso(ubicados === sin.length ? ctx.tr('Listo: {n} ubicados', { n: ubicados }) : ctx.tr('Se ubicaron {n}; para el resto no hay lugar: agrega mesas o sillas', { n: ubicados }), ubicados !== sin.length);
  }

  // ── Imprimir o guardar en PDF: el plano, la lista por mesa o la lista alfabética ──
  function imprimirMenu() {
    ctx.abrirModal('Imprimir o guardar en PDF', el('p', { class: 'ayuda' }, 'Se abre la hoja lista para imprimir o guardar en PDF (en «Destino», elegir «Guardar como PDF»).'),
      el('div', { class: 'ad-botones' },
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); imprimir('plano'); } }, el('span', { class: 'ad-ico', html: icono('mesas', 16) }), ctx.tr('Plano del salón')),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); imprimir('mesas'); } }, el('span', { class: 'ad-ico', html: icono('lista', 16) }), ctx.tr('Invitados por mesa')),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); imprimir('alfabetica'); } }, el('span', { class: 'ad-ico', html: icono('invitados', 16) }), ctx.tr('Lista alfabética')),
        el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); imprimir('carteles'); } }, el('span', { class: 'ad-ico', html: icono('pases', 16) }), ctx.tr('Números de mesa (carteles)'))));
  }
  function imprimir(que) {
    const titulo = ctx.titulo();
    const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
    let cuerpo = '';
    if (que === 'plano') {
      const copia = svg.cloneNode(true);
      const g = copia.querySelector('g');
      const items = [...P().mesas.map((m) => { const x = geometria(m); const s = Math.max(x.ancho, x.alto) / 2; return [m.x - s, m.y - s, m.x + s, m.y + s]; }), ...P().elementos.map((e) => { const s = Math.max(e.w, e.h) / 2 + 4; return [e.x - s, e.y - s, e.x + s, e.y + s]; })];
      const [x0, y0, x1, y1] = items.length ? [Math.min(...items.map((c) => c[0])), Math.min(...items.map((c) => c[1])), Math.max(...items.map((c) => c[2])), Math.max(...items.map((c) => c[3]))] : [0, 0, 800, 600];
      g.setAttribute('transform', ''); g.querySelector('.pl-fondo')?.remove();
      copia.setAttribute('viewBox', `${x0 - 20} ${y0 - 20} ${x1 - x0 + 40} ${y1 - y0 + 40}`); copia.removeAttribute('class'); copia.setAttribute('width', '100%');
      copia.querySelectorAll('.pl-tirador').forEach((x) => x.remove()); copia.querySelectorAll('.sel').forEach((x) => x.classList.remove('sel'));
      cuerpo = `<h1>${esc(titulo)}</h1><p class="sub">${esc(ctx.tr('Plano del salón'))}</p><div class="plano">${copia.outerHTML}</div>`;
    } else if (que === 'mesas') {
      const orden = [...P().mesas].sort((a, b) => String(a.n).localeCompare(String(b.n), 'es', { numeric: true }));
      cuerpo = `<h1>${esc(titulo)}</h1><p class="sub">${esc(ctx.tr('Invitados por mesa'))}</p><div class="cols">${orden.map((m) => {
        const gente = [...anfitriones().filter((a) => String(a.mesa) === String(m.n)).map((a) => a.nombre), ...lista().filter((i) => String(i.mesa) === String(m.n)).map((i) => `${i.nombre}${personasDe(i) > 1 ? ` (${personasDe(i)})` : ''}${i.integrantes ? ` · ${i.integrantes}` : ''}`)];
        return `<section><h2>${esc(textoMesa(m))} <small>${ocupados(m.n)}/${m.sillas}</small></h2><ol>${gente.map((x) => `<li>${esc(x)}</li>`).join('') || '<li class="vacia">—</li>'}</ol></section>`;
      }).join('')}</div>`;
      const sin = lista().filter((i) => !String(i.mesa || '').trim());
      if (sin.length) cuerpo += `<section class="sin"><h2>${esc(ctx.tr('Sin mesa'))}</h2><p>${sin.map((i) => esc(i.nombre)).join(', ')}</p></section>`;
    } else if (que === 'alfabetica') {
      const filas = [...anfitriones().map((a) => [a.nombre, a.mesa]), ...lista().flatMap((i) => [[i.nombre, i.mesa], ...String(i.integrantes || '').split(',').map((x) => x.trim()).filter((x) => x && x !== i.nombre).map((x) => [x, i.mesa])])]
        .sort((a, b) => a[0].localeCompare(b[0], 'es'));
      const nombreDe = (n) => { const m = P().mesas.find((x) => String(x.n) === String(n)); return m ? textoMesa(m) : n ? `${ctx.tr('Mesa')} ${n}` : '—'; };
      cuerpo = `<h1>${esc(titulo)}</h1><p class="sub">${esc(ctx.tr('Lista alfabética'))}</p><table><tbody>${filas.map(([n, m]) => `<tr><td>${esc(n)}</td><td>${esc(nombreDe(m))}</td></tr>`).join('')}</tbody></table>`;
    } else {
      const orden = [...P().mesas].sort((a, b) => String(a.n).localeCompare(String(b.n), 'es', { numeric: true }));
      cuerpo = orden.map((m) => `<div class="cartel"><small>${esc(ctx.tr('Mesa'))}</small><b>${esc(m.n)}</b>${m.nombre ? `<span>${esc(m.nombre)}</span>` : ''}</div>`).join('');
    }
    ctx.imprimirHTML(titulo, cuerpo, `
      h1{font-size:22px;margin:0}.sub{margin:2px 0 16px;color:#6b706c}.plano svg{max-height:85vh}
      .plano .pl-silla{fill:#fff;stroke:#9aa39e}.plano .pl-silla.ocupada{fill:#4e9c87;stroke:#2f6f5f}.plano .pl-tabla{fill:#fff;stroke:#1f2421;stroke-width:1.5}
      .plano text{font:600 13px Jost,sans-serif;text-anchor:middle;fill:#1f2421}.plano .pl-cuenta{font-weight:400;font-size:11px;fill:#6b706c}
      .plano .pl-caja{fill:#f3f3f1;stroke:#9aa39e;stroke-dasharray:6 4}.plano .pl-e-pared .pl-caja,.plano .pl-e-columna .pl-caja{fill:#6b706c;stroke:none}.plano .pl-etiqueta{font-size:14px;fill:#6b706c}
      .cols{columns:2 280px;column-gap:24px}section{break-inside:avoid;margin:0 0 14px}h2{font-size:15px;margin:0 0 4px;border-bottom:1px solid #ddd}h2 small{color:#6b706c;font-weight:400}
      ol{margin:0;padding-left:20px}table{width:100%;border-collapse:collapse}td{border-bottom:1px solid #eee;padding:4px 6px}
      .cartel{width:100%;height:48vh;display:flex;flex-direction:column;align-items:center;justify-content:center;border:1px dashed #ccc;break-inside:avoid;margin-bottom:2vh;font-family:Jost,sans-serif}
      .cartel small{font-size:28px;letter-spacing:.2em;text-transform:uppercase;color:#6b706c}.cartel b{font-size:140px;line-height:1}.cartel span{font-size:28px}`);
  }

  // ── Armado ──
  const segmento = el('div', { class: 'modo-vista pl-modo', role: 'group', 'aria-label': ctx.tr('Vista') },
    el('button', { type: 'button', 'data-m': 'plano', 'aria-pressed': 'true', onclick: () => cambiarModo('plano') }, el('span', { class: 'ad-ico', html: icono('mesas', 16) }), ctx.tr('Plano')),
    el('button', { type: 'button', 'data-m': 'lista', 'aria-pressed': 'false', onclick: () => cambiarModo('lista') }, el('span', { class: 'ad-ico', html: icono('lista', 16) }), ctx.tr('Lista')));
  botonFijo = tactil ? el('button', { type: 'button', class: 'btn btn-sec btn-chico pl-fijar solo-plano', onclick: () => { fijo = !fijo; pintarFijo(); ctx.aviso(fijo ? 'Plano fijo: desliza para recorrer la página' : 'Ya puedes mover las mesas y el plano'); } }) : null;
  const herramientas = el('div', { class: 'pl-herr' }, segmento, botonFijo,
    el('div', { class: 'pl-zoom solo-plano' },
      el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Alejar'), html: icono('menos', 18), onclick: () => zoom(1 / 1.2) }), zoomTxt,
      el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Acercar'), html: icono('mas', 18), onclick: () => zoom(1.2) }),
      el('button', { type: 'button', class: 'btn-icono', title: ctx.tr('Ver todo el plano'), html: icono('encuadrar', 18), onclick: encuadrar })),
    el('button', { type: 'button', class: 'btn btn-sec btn-chico solo-lista', onclick: ubicar }, el('span', { class: 'ad-ico', html: icono('magia', 15) }), ctx.tr('Ubicar automáticamente')),
    el('button', { type: 'button', class: 'btn btn-sec btn-chico pl-imprimir', 'data-pago': '', onclick: imprimirMenu }, el('span', { class: 'ad-ico', html: icono('imprimir', 15) }), ctx.tr('Imprimir / PDF')));
  // Celular: barra de abajo con íconos (mesa, elemento, invitados, varias, más)
  const sinMesaN = () => lista().filter((i) => !String(i.mesa || '').trim()).length + anfitriones().filter((a) => !a.mesa).length;
  const badge = el('span', { class: 'pl-badge' });
  const abajo = el('nav', { class: 'pl-abajo', 'aria-label': ctx.tr('Herramientas del plano') },
    el('button', { type: 'button', onclick: () => ctx.abrirModal('Añadir mesa', el('div', { class: 'pl-formas grande' }, FORMAS.map(([f, t]) => el('button', { type: 'button', class: 'pl-forma', onclick: () => { ctx.cerrarModal(); nuevaMesa(f); } }, el('span', { html: iconoForma(f) }), el('small', {}, ctx.tr(t))))),
      el('button', { type: 'button', class: 'btn btn-sec', onclick: () => { ctx.cerrarModal(); insertarVarias(); } }, ctx.tr('Insertar varias mesas'))) }, el('span', { html: icono('mesas', 22) }), el('small', {}, ctx.tr('Mesa'))),
    el('button', { type: 'button', onclick: () => ctx.abrirModal('Añadir elemento', el('div', { class: 'pl-elementos' }, ELEMENTOS.map(([t, n]) => el('button', { type: 'button', class: 'ad-chip', onclick: () => { ctx.cerrarModal(); nuevoElemento(t); } }, ctx.tr(n))))) }, el('span', { html: icono('elemento', 22) }), el('small', {}, ctx.tr('Elemento'))),
    el('button', { type: 'button', class: 'pl-abajo-principal', onclick: () => {
      const caja = el('div', {});
      const buscar = el('input', { type: 'search', class: 'ad-buscar', placeholder: ctx.tr('Buscar invitado…'), autocomplete: 'off', value: buscarTxt });
      const pintarCaja = () => caja.replaceChildren(listaInvitados());
      buscar.addEventListener('input', () => { buscarTxt = buscar.value; pintarCaja(); });
      pintarCaja();
      ctx.abrirModal('Invitados', el('p', { class: 'ayuda' }, ctx.tr('Toca «Sentar» y después la mesa en el plano.')), el('div', { class: 'pl-filtros' }, [['sin', 'Sin mesa'], ['todos', 'Todos']].map(([k, t]) => el('button', { type: 'button', class: `ad-chip${filtroLado === k ? ' activo' : ''}`, onclick: (e) => { filtroLado = k; e.target.parentElement.querySelectorAll('.ad-chip').forEach((b) => b.classList.toggle('activo', b === e.target)); pintarCaja(); } }, ctx.tr(t)))),
        buscar, caja, el('button', { type: 'button', class: 'btn inv-agregar', onclick: () => { ctx.cerrarModal(); ctx.editarInvitado(null); } }, '＋ ', ctx.tr('Agregar invitado')));
    } }, el('span', { html: icono('invitados', 24) }), badge, el('small', {}, ctx.tr('Invitados'))),
    el('button', { type: 'button', onclick: () => cambiarModo(modo === 'plano' ? 'lista' : 'plano') }, el('span', { class: 'pl-abajo-modo', html: icono('lista', 22) }), el('small', { class: 'pl-abajo-modo-t' }, ctx.tr('Lista'))),
    el('button', { type: 'button', onclick: imprimirMenu }, el('span', { html: icono('imprimir', 22) }), el('small', {}, ctx.tr('Imprimir'))));
  const lienzo = el('div', { class: 'pl-lienzo' }, svg, barraSel, banner,
    el('p', { class: 'pl-ayuda-plano' }, esMovil() ? ctx.tr('Arrastra el fondo para moverte y usa dos dedos para acercar. Arrastra una mesa para moverla; tócala para editarla.') : ctx.tr('Arrastra las mesas para ubicarlas; doble clic para editarlas. La rueda del mouse acerca y aleja.')));
  escenario.append(herramientas, lienzo, listaCaja);
  raiz.append(lado, escenario, abajo);

  function cambiarModo(m) {
    modo = m; M().vistaPlano = m;
    raiz.classList.toggle('en-lista', m === 'lista');
    segmento.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === m)));
    raiz.querySelector('.pl-abajo-modo').innerHTML = icono(m === 'plano' ? 'lista' : 'mesas', 22);
    raiz.querySelector('.pl-abajo-modo-t').textContent = ctx.tr(m === 'plano' ? 'Lista' : 'Plano');
    ctx.guardarAjustes({ vistaPlano: m }, { silencio: true });
    pintarTodo();
    if (m === 'plano') requestAnimationFrame(encuadrar);
  }
  function pintarTodo() {
    if (modo === 'plano') pintarPlano(); else pintarLista();
    pintarLado();
    const n = sinMesaN(); badge.textContent = n ? String(n) : ''; badge.hidden = !n;
    ctx.alCambiar?.();
  }
  raiz.classList.toggle('en-lista', modo === 'lista');
  segmento.querySelectorAll('button').forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.m === modo)));
  raiz.querySelector('.pl-abajo-modo').innerHTML = icono(modo === 'plano' ? 'lista' : 'mesas', 22);
  raiz.querySelector('.pl-abajo-modo-t').textContent = ctx.tr(modo === 'plano' ? 'Lista' : 'Plano');
  pintarTodo();
  // Al aparecer en pantalla: encuadrar todo (y al cambiar el tamaño de la ventana, reubicar la barra)
  pintarFijo();
  requestAnimationFrame(() => requestAnimationFrame(encuadrar));
  addEventListener('resize', () => { if (document.body.contains(raiz)) posicionarBarra(); });
  return { raiz, refrescar: pintarTodo };
}

// Íconos de las formas de mesa (para los botones «Añadir mesa»)
export function iconoForma(f) {
  const s = (c) => `<svg viewBox="0 0 48 48" width="40" height="40" fill="none" stroke="currentColor" stroke-width="1.8" aria-hidden="true">${c}</svg>`;
  const sillasCirc = (n, r, cx = 24, cy = 24, rx = r, ry = r) => Array.from({ length: n }, (_, i) => { const a = (i / n) * Math.PI * 2; return `<circle cx="${(cx + Math.cos(a) * rx).toFixed(1)}" cy="${(cy + Math.sin(a) * ry).toFixed(1)}" r="3"/>`; }).join('');
  if (f === 'redonda') return s(`<circle cx="24" cy="24" r="10"/>${sillasCirc(8, 0, 24, 24, 17, 17)}`);
  if (f === 'ovalada') return s(`<ellipse cx="24" cy="24" rx="14" ry="8"/>${sillasCirc(8, 0, 24, 24, 20, 14)}`);
  if (f === 'cuadrada') return s('<rect x="14" y="14" width="20" height="20" rx="2"/><circle cx="20" cy="8" r="3"/><circle cx="28" cy="8" r="3"/><circle cx="20" cy="40" r="3"/><circle cx="28" cy="40" r="3"/><circle cx="8" cy="20" r="3"/><circle cx="8" cy="28" r="3"/><circle cx="40" cy="20" r="3"/><circle cx="40" cy="28" r="3"/>');
  if (f === 'principal') return s('<rect x="5" y="16" width="38" height="12" rx="2"/><circle cx="11" cy="35" r="3"/><circle cx="19" cy="35" r="3"/><circle cx="29" cy="35" r="3"/><circle cx="37" cy="35" r="3"/><path d="M19 22h10" stroke-width="1.4"/>');
  if (f === 'imperial') return s('<rect x="9" y="18" width="30" height="12" rx="2"/><circle cx="15" cy="11" r="3"/><circle cx="24" cy="11" r="3"/><circle cx="33" cy="11" r="3"/><circle cx="15" cy="37" r="3"/><circle cx="24" cy="37" r="3"/><circle cx="33" cy="37" r="3"/><circle cx="3.5" cy="24" r="3"/><circle cx="44.5" cy="24" r="3"/>');
  return s('<rect x="6" y="18" width="36" height="12" rx="2"/><circle cx="12" cy="11" r="3"/><circle cx="21" cy="11" r="3"/><circle cx="30" cy="11" r="3"/><circle cx="39" cy="11" r="3"/><circle cx="12" cy="37" r="3"/><circle cx="21" cy="37" r="3"/><circle cx="30" cy="37" r="3"/><circle cx="39" cy="37" r="3"/>');
}
