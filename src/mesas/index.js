// README (ronda 172) · Organizador de mesas y control de acceso con QR, como producto independiente de las invitaciones.
// README (ronda 184) · «Organizador de mesas y accesos»: se compra como las invitaciones (tipo de evento, nombres y fecha;
// en bodas, dos nombres), se arma gratis y se paga para activarlo (página «Busca tu mesa», pases y control de acceso).
// Pagado, los nombres y la fecha quedan fijos: se piden con «Solicitar cambio» (los mismos pedidos de la consola).
// Usa lo mismo que las invitaciones (tabla de invitados, accesos, control de acceso /puerta/<id> con su token y su lector
// de QR). El link vive en su propia carpeta (/mesas/<link>): no ocupa los links de las invitaciones.
//
//   GET  /mesas/nuevo                 crear uno (tipo, nombres, fecha)
//   GET  /mesas/panel/<id>[?k=]       panel (con la cuenta: dueño, coadministradores o el equipo; o con la clave del link)
//   GET  /mesas/<link>                «Busca tu mesa» con su estilo (sin pagar, solo para el dueño con ?k=)
//   GET  /mesas/<link>/pase?inv=<c>   pase de entrada con QR
//   GET  /api/mesas/buscar?s=&q=      búsqueda (3 letras como mínimo, hasta 6 resultados: nunca la lista entera)
//   GET|PUT /api/mesas/<id>           datos y ajustes · PUT /api/mesas/<id>/invitados · POST /api/mesas/<id>/foto
//   POST /api/mesas/<id>/enviado      pase enviado por WhatsApp · POST /api/mesas/<id>/cambio  pedido de cambio
//   GET|POST|DELETE /api/mesas/<id>/accesos   permisos (pareja en bodas y hasta 3 administradores, como las invitaciones)
import { usuarioActual, crearUsuario } from '../lib/auth.js';
import { nuevoCodigo, tokenPuerta } from '../acceso.js';
import { sendEmail, mailNuevoAcceso } from '../lib/email.js';
import { idiomaPara } from '../lib/idioma-mail.js';
import { claveVisitante } from '../sitio/visitante.js'; // README (ronda 185)
import { PALETAS, FUENTES, TIPOS } from './estilos.js';
import { paginaBuscar, paginaPase, paginaPanel, paginaNuevo, paginaAviso } from './paginas.js';

export const RESERVADOS_MESAS = ['nuevo', 'panel', 'api', 'demo', 'admin', 'precios', 'organizador'];
export const IDIOMAS_MESAS = ['es', 'es-ar', 'es-es', 'en', 'pt-br', 'pt-pt', 'fr', 'it', 'de', 'nl', 'ca', 'zh']; // README (ronda 185): + chino
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const html = (cuerpo, status = 200, extra = {}) => new Response(cuerpo, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', ...extra } });
const sinTildes = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const corto = (x, n) => String(x ?? '').trim().slice(0, n);
const slugDe = (x) => sinTildes(x).replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const random = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
const esFecha = (f) => /^\d{4}-\d{2}-\d{2}$/.test(f || '');
const num = (v, min, max, def) => { const n = Number(v); return Number.isFinite(n) ? Math.max(min, Math.min(max, n)) : def; };
function igual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}
const tipoValido = (t) => { if (t === 'revelacion') return 'babyshower'; return TIPOS.some(([v]) => v === t) ? t : t ? 'otro' : 'boda'; }; // README (ronda 185)
// En bodas (y otros eventos de pareja) van dos nombres; en los demás, uno (el agasajado o el evento)
export const esPareja = (tipo) => tipo === 'boda';
export const tituloDe = (d) => [d.nombres?.a, d.nombres?.b].filter(Boolean).join(' & ') || d.mesas?.titulo || '';
const idiomaValido = (v) => {
  const x = String(v || '').toLowerCase();
  if (x === 'pt') return 'pt-br';
  return IDIOMAS_MESAS.includes(x) ? x : 'es';
};

async function porSlug(env, slug) {
  const r = await env.DB.prepare("SELECT id FROM eventos WHERE producto = 'mesas' AND json_extract(datos, '$.mesas.slug') = ?").bind(String(slug || '').toLowerCase()).first();
  return r?.id || null;
}
async function slugLibre(env, base, excepto = null) {
  let s = slugDe(base) || 'mi-evento';
  if (RESERVADOS_MESAS.includes(s)) s = `${s}-1`;
  for (let n = 1; n < 50; n++) {
    const prueba = n === 1 ? s : `${s}-${n}`;
    const id = await porSlug(env, prueba);
    if (!id || id === excepto) return prueba;
  }
  return `${s}-${random(4)}`;
}

// Lo de antes de la ronda 184 (título y fecha dentro de «mesas») pasa a los nombres y la fecha del evento, como las invitaciones
function normalizar(ev) {
  const d = ev.datos || (ev.datos = {});
  const m = d.mesas || (d.mesas = {});
  if (!d.nombres?.a && m.titulo) d.nombres = { a: m.titulo };
  if (!d.celebracion?.fecha && esFecha(m.fecha)) d.celebracion = { ...(d.celebracion || {}), fecha: m.fecha, inicio: m.fecha };
  m.tipo = tipoValido(m.tipo);
  m.idioma = idiomaValido(m.idioma || d.variante);
  m.titulo = tituloDe(d);
  m.fecha = d.celebracion?.fecha || '';
  m.estilo = { paleta: 'blanco', fuente: FUENTES[0].id, foto: '', forma: 'circulo', icono: true, ...(m.estilo || {}) };
  m.plano = { mesas: [], elementos: [], ...(m.plano || {}) };
  // Mesas viejas (solo un número en la lista y su nombre aparte): pasan al plano, en filas
  if (!m.plano.migrado) {
    const ya = new Set(m.plano.mesas.map((x) => String(x.n)));
    const nombres = m.nombresMesas || {};
    const usadas = Object.keys(nombres).filter((k) => !ya.has(k));
    usadas.forEach((k, i) => m.plano.mesas.push({ id: `m${random(6)}`, n: k, nombre: nombres[k] || '', forma: 'redonda', sillas: Number(m.capacidad?.[k]) || Number(m.asientos) || 10, x: 140 + (i % 5) * 190, y: 160 + Math.floor(i / 5) * 190, rot: 0 }));
    m.plano.migrado = true;
  }
  m.anfitriones = { a: '', b: '', ...(m.anfitriones || {}) };
  return ev;
}

// Alta: desde la web (POST /api/tienda/empezar con producto «mesas») o desde /mesas/nuevo
export async function nuevoOrganizador(env, request, { tipo, a, b, fecha, variante = 'es', pais = null }) {
  const t = tipoValido(tipo);
  const n1 = corto(a, 30), n2 = esPareja(t) ? corto(b, 30) : '';
  if (!n1) throw Object.assign(new Error('Falta el nombre'), { status: 400 });
  if (esPareja(t) && !n2) throw Object.assign(new Error('Faltan los dos nombres'), { status: 400 });
  const f = esFecha(fecha) ? fecha : '';
  const ev = {
    id: `ev_${random(10)}`, producto: 'mesas', tipo: 'mesas', slug: null, modelo: null, paquete: 'borrador', aMedida: null, estado: 'borrador', clave: random(16), empresaId: null,
    datos: {
      variante: variante || 'es', paisAlta: /^[A-Z]{2}$/.test(pais || '') && pais !== 'XX' ? pais : null,
      nombres: n2 ? { a: n1, b: n2 } : { a: n1 }, celebracion: f ? { fecha: f, inicio: f } : {},
      mesas: { slug: await slugLibre(env, n2 ? `${n1} y ${n2}` : n1), tipo: t, idioma: idiomaValido(variante), asientos: 10,
        estilo: { paleta: 'blanco', fuente: FUENTES[0].id, foto: '', forma: 'circulo', icono: true },
        plano: { mesas: [], elementos: [], migrado: true }, anfitriones: { a: '', b: '' }, creado: new Date().toISOString() },
    },
  };
  normalizar(ev);
  const { almacenD1 } = await import('../almacen.js');
  await almacenD1(env).guardarEvento(ev);
  return ev;
}

// Quién entra al panel: con la clave del link, el equipo o una cuenta con acceso (dueño o coadministrador)
async function conAcceso(env, request, url, id, alm) {
  const ev = id && await alm.evento(id);
  if (!ev || ev.producto !== 'mesas') return null;
  normalizar(ev);
  const k = request.headers.get('x-clave') || url.searchParams.get('k') || '';
  const u = await usuarioActual(request, env).catch(() => null);
  // README (ronda 185): el administrador de Amo Invitar entra siempre como administrador (salvo «Ver como el cliente»)
  if (u?.esAdmin && !(k && igual(k, ev.clave) && request.headers.get('x-como-cliente') === '1')) return { ev, u, rol: 'equipo', admin: request.headers.get('x-como-cliente') !== '1' };
  if (k && igual(k, ev.clave)) {
    // Abierto con la sesión iniciada: queda en «Mi cuenta» si todavía no tiene dueño
    if (u && ev.estado === 'borrador' && alm.sinCliente && await alm.sinCliente(ev.id)) await alm.darAcceso(ev.id, u.id, 'cliente').catch(() => {});
    return { ev, u, rol: 'clave' };
  }
  if (u?.esAdmin) return { ev, u, rol: 'equipo', admin: request.headers.get('x-como-cliente') !== '1' };
  const rol = u ? await alm.rolDe(ev.id, u.id) : null;
  return rol ? { ev, u, rol } : null;
}

// Lo que ve el panel (los ajustes, la lista, los accesos y los links)
async function datosPanel(env, ev, alm, origen, secreto, a, h) {
  const m = ev.datos.mesas;
  const activo = ev.estado === 'publicado';
  return {
    evento: { id: ev.id, clave: ev.clave, estado: ev.estado, activo }, nombres: ev.datos.nombres || {}, fecha: ev.datos.celebracion?.fecha || '', mesas: m,
    invitados: await alm.invitados(ev.id), rol: a.rol, admin: !!a.admin, puedeVerComoAdmin: !!a.u?.esAdmin, // README (ronda 185)
    usuario: a.u ? { email: a.u.email, nombre: a.u.nombre || '', admin: !!a.u.esAdmin } : null,
    cambios: h.pedidosCambio ? await h.pedidosCambio(ev.id) : [],
    links: { publico: `${origen}/mesas/${m.slug}`, vista: `${origen}/mesas/${m.slug}?k=${ev.clave}`, pase: `${origen}/mesas/${m.slug}/pase?inv=`,
      recepcion: activo ? `${origen}/puerta/${ev.id}?t=${await tokenPuerta(ev, secreto)}` : null, panel: `${origen}/mesas/panel/${ev.id}?k=${ev.clave}` },
    paletas: PALETAS, fuentes: FUENTES, tipos: TIPOS, idiomas: IDIOMAS_MESAS, ayuda: { whatsapp: String(env.WHATSAPP || '').replace(/\D/g, '') },
  };
}

// El plano: mesas (redonda, larga, principal, cuadrada, imperial) y elementos del salón, con su lugar y su giro
const FORMAS = ['redonda', 'larga', 'principal', 'cuadrada', 'imperial', 'ovalada'];
const ELEMENTOS = ['pista', 'dj', 'escenario', 'barra', 'buffet', 'torta', 'entrada', 'banos', 'photobooth', 'regalos', 'cabina', 'planta', 'columna', 'pared', 'texto'];
export function limpiarPlano(p, previo = {}) { // README (ronda 185): también para el plano de las invitaciones
  const usados = new Set();
  const mesas = (Array.isArray(p?.mesas) ? p.mesas : []).slice(0, 300).map((x) => {
    let n = corto(x?.n, 10) || String(usados.size + 1);
    while (usados.has(n)) n = `${n}b`;
    usados.add(n);
    return { id: corto(x.id, 20) || `m${random(6)}`, n, nombre: corto(x.nombre, 40), forma: FORMAS.includes(x.forma) ? x.forma : 'redonda',
      sillas: Math.round(num(x.sillas, 0, 60, 10)), x: Math.round(num(x.x, -5000, 9000, 200)), y: Math.round(num(x.y, -5000, 9000, 200)), rot: Math.round(num(x.rot, -360, 360, 0)),
      ...(x.unLado ? { unLado: true } : {}) };
  });
  const elementos = (Array.isArray(p?.elementos) ? p.elementos : []).slice(0, 200).map((x) => ({
    id: corto(x?.id, 20) || `e${random(6)}`, tipo: ELEMENTOS.includes(x.tipo) ? x.tipo : 'texto', etiqueta: corto(x.etiqueta, 40),
    x: Math.round(num(x.x, -5000, 9000, 200)), y: Math.round(num(x.y, -5000, 9000, 200)), w: Math.round(num(x.w, 20, 3000, 160)), h: Math.round(num(x.h, 20, 3000, 100)), rot: Math.round(num(x.rot, -360, 360, 0)) }));
  return { mesas, elementos, migrado: true, ...(previo.vista ? { vista: previo.vista } : {}) };
}

// Ajustes que puede cambiar el cliente (todo lo demás queda como está). Pagado, los nombres y la fecha no (se piden)
function limpiarAjustes(b, ev, admin = false) {
  const d = ev.datos, previo = d.mesas;
  const m = { ...previo };
  const activo = ev.estado === 'publicado' && !admin; // README (ronda 185): el administrador cambia nombres y fecha aunque esté activo
  if (!activo) {
    if ('tipo' in b) m.tipo = tipoValido(b.tipo);
    if (b.nombres && typeof b.nombres === 'object') {
      const a = corto(b.nombres.a, 30), bb = esPareja(m.tipo) ? corto(b.nombres.b, 30) : '';
      if (a) d.nombres = bb ? { a, b: bb } : { a };
    }
    if ('fecha' in b) d.celebracion = esFecha(b.fecha) ? { ...(d.celebracion || {}), fecha: b.fecha, inicio: b.fecha } : {};
  }
  if ('subtitulo' in b) m.subtitulo = corto(b.subtitulo, 60);
  if ('textoPase' in b) m.textoPase = corto(b.textoPase, 600);
  if ('asientos' in b) m.asientos = Math.max(2, Math.min(40, parseInt(b.asientos, 10) || 10));
  if ('idioma' in b) m.idioma = idiomaValido(b.idioma);
  if ('plano' in b) m.plano = limpiarPlano(b.plano, previo.plano);
  if ('vistaPlano' in b) m.vistaPlano = b.vistaPlano === 'lista' ? 'lista' : 'plano';
  if (b.anfitriones && typeof b.anfitriones === 'object') m.anfitriones = { a: corto(b.anfitriones.a, 10), b: corto(b.anfitriones.b, 10) };
  if ('estilo' in b && b.estilo && typeof b.estilo === 'object') {
    const e = b.estilo, p = previo.estilo || {};
    const pos = (v) => (/^-?\d{1,3}(\.\d+)?% -?\d{1,3}(\.\d+)?%$/.test(v || '') ? v : '50% 50%');
    m.estilo = {
      paleta: PALETAS[e.paleta] ? e.paleta : p.paleta || 'blanco',
      fuente: FUENTES.some((f) => f.id === e.fuente) ? e.fuente : p.fuente || FUENTES[0].id,
      foto: typeof e.foto === 'string' && (e.foto === '' || e.foto.startsWith('/media/eventos/')) ? e.foto : p.foto || '',
      fotoPos: pos(e.fotoPos ?? p.fotoPos), fotoZoom: num(e.fotoZoom ?? p.fotoZoom, 1, 3, 1),
      forma: e.forma === 'banner' ? 'banner' : 'circulo',
      icono: e.icono !== false,
    };
  }
  m.titulo = tituloDe(d); m.fecha = d.celebracion?.fecha || '';
  return m;
}

// La lista que manda el panel: los que ya estaban conservan su código (su QR), su llegada y si se les envió el pase
function limpiarLista(lista, previos) {
  const porCodigo = new Map(previos.map((i) => [i.codigo, i]));
  const usados = new Set();
  return (Array.isArray(lista) ? lista : []).slice(0, 2000).map((x) => {
    const nombre = corto(x?.nombre, 80);
    if (!nombre) return null;
    const viejo = x.codigo && porCodigo.get(String(x.codigo));
    let codigo = viejo ? viejo.codigo : nuevoCodigo(nombre);
    while (usados.has(codigo)) codigo = nuevoCodigo(nombre);
    usados.add(codigo);
    return { ...(viejo || {}), codigo, nombre, pases: Math.max(0, Math.min(50, parseInt(x.pases, 10) || 0)), mesa: corto(x.mesa, 10) || null,
      integrantes: corto(x.integrantes, 300) || null, telefono: corto(x.telefono, 30) || null, pin: null };
  }).filter(Boolean);
}

// Nombre de cada mesa (para «Busca tu mesa» y el pase): el del plano o el de la lista vieja
const nombresDeMesas = (m) => ({ ...(m.nombresMesas || {}), ...Object.fromEntries((m.plano?.mesas || []).filter((x) => x.nombre).map((x) => [String(x.n), x.nombre])) });

async function buscar(env, request, url, alm) {
  const id = await porSlug(env, url.searchParams.get('s'));
  const ev = id && await alm.evento(id);
  const q = sinTildes(url.searchParams.get('q')).trim();
  if (!ev) return json({ resultados: [] }, 404);
  const k = url.searchParams.get('k') || '';
  if ((ev.estado !== 'publicado' && !(k && igual(k, ev.clave))) || q.length < (/[\u3400-\u9fff]/.test(q) ? 2 : 3)) return json({ resultados: [] }); // README (ronda 185): en chino, 2 caracteres
  if (env.LIMITE_PIN) {
    const { success } = await env.LIMITE_PIN.limit({ key: `mesas:${ev.id}:${request.headers.get('cf-connecting-ip') || ''}` });
    if (!success) return json({ resultados: [] }, 429);
  }
  normalizar(ev);
  const m = ev.datos.mesas, nombres = nombresDeMesas(m);
  const palabras = q.split(/\s+/);
  const coincide = (nombre) => { const p = sinTildes(nombre).split(/[\s-]+/); return palabras.every((w) => p.some((x) => x.startsWith(w) || (/[\u3400-\u9fff]/.test(w) && x.includes(w)))); };
  const resultados = [];
  // Los anfitriones (los novios, el agasajado) también encuentran su mesa
  for (const [k2, nombre] of [['a', ev.datos.nombres?.a], ['b', ev.datos.nombres?.b]]) {
    const mesa = m.anfitriones?.[k2];
    if (nombre && mesa && coincide(nombre)) resultados.push({ nombre, mesa, mesaNombre: nombres[mesa] || '' });
  }
  for (const i of await alm.invitados(ev.id)) {
    const fila = (nombre, con) => ({ nombre, mesa: i.mesa || '', mesaNombre: nombres[i.mesa] || '', ...(con ? { con } : {}) });
    if (coincide(i.nombre)) resultados.push(fila(i.nombre));
    // Los integrantes de una familia también encuentran su mesa (la de su grupo)
    for (const n of String(i.integrantes || '').split(',').map((x) => x.trim()).filter((x) => x && x !== i.nombre)) if (coincide(n)) resultados.push(fila(n, i.nombre));
    if (resultados.length >= 6) break;
  }
  return json({ resultados: resultados.slice(0, 6) });
}

// Permisos: la pareja (en bodas) y hasta 3 administradores, con su nombre y su cargo (igual que las invitaciones)
async function accesos(env, request, url, ev, alm, a, origen) {
  const lista = await alm.accesos(ev.id);
  const usuario = a.u;
  const mio = usuario && lista.find((x) => x.id === usuario.id);
  const gestiona = a.rol === 'clave' || a.rol === 'equipo' || ['cliente', 'pareja'].includes(mio?.rol);
  const LIMITE = { pareja: esPareja(ev.datos.mesas.tipo) ? 1 : 0, admin: 3 };
  const info = ev.datos.accesosInfo || {};
  if (request.method === 'GET') return json({ accesos: lista.map(({ id: uid, email, nombre, rol }) => ({ id: uid, email, nombre: info[uid]?.nombre || nombre, cargo: info[uid]?.cargo || '', rol })), gestiona, limite: LIMITE, yo: usuario?.id || null });
  if (!gestiona) return json({ error: 'Solo el titular o la pareja pueden cambiar los permisos.' }, 403);
  if (request.method === 'DELETE') {
    const uid = url.searchParams.get('u') || '';
    if (lista.find((x) => x.id === uid)?.rol === 'cliente') return json({ error: 'El titular no se puede quitar.' }, 400);
    await alm.quitarAcceso(ev.id, uid);
    if (ev.datos.accesosInfo?.[uid]) { delete ev.datos.accesosInfo[uid]; await alm.guardarEvento(ev); }
    return json({ ok: true });
  }
  const b = await request.json().catch(() => ({}));
  const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
  const rol = b.rol === 'pareja' ? 'pareja' : 'admin';
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'El mail no parece válido.' }, 400);
  if (lista.some((x) => x.email === email)) return json({ error: 'Ese mail ya tiene acceso.' }, 400);
  if (lista.filter((x) => x.rol === rol).length >= LIMITE[rol]) return json({ error: rol === 'pareja' ? 'Ya hay una pareja con acceso.' : 'Ya hay 3 administradores. Quitar uno para sumar otro.' }, 400);
  const u = await crearUsuario(env, email);
  await alm.darAcceso(ev.id, u.id, rol);
  const nombreAcc = corto(b.nombre, 80), cargo = corto(b.cargo, 60);
  if (nombreAcc || cargo) { ev.datos.accesosInfo = { ...(ev.datos.accesosInfo || {}), [u.id]: { nombre: nombreAcc, cargo } }; await alm.guardarEvento(ev); }
  await sendEmail(env, { to: email, ...mailNuevoAcceso(env, { idioma: await idiomaPara(env, email, { request }), nombres: tituloDe(ev.datos), rol, quien: mio?.nombre || mio?.email || usuario?.email || '',
    url: `${origen}/entrar?siguiente=${encodeURIComponent(`/mesas/panel/${ev.id}`)}` }) }).catch((e) => console.error('[mesas acceso]', e));
  return json({ ok: true });
}

// Entrada desde src/index.js. h: { alm, secreto, origen, traductor(tipo, variante) → t, pedidosCambio, pedirCambio }
export async function rutasMesas(env, request, url, partes, h) {
  const { alm, secreto, origen, traductor } = h;
  const M = request.method;
  // ── API ──
  if (partes[0] === 'api') {
    const [, , id, sub] = partes;
    if (id === 'buscar' && M === 'GET') return buscar(env, request, url, alm);
    // README (ronda 185): paletas y tipografías para la pestaña Mesas → Estilo de las invitaciones
    if (id === 'estilos' && M === 'GET') return json({ paletas: PALETAS, fuentes: FUENTES }, 200, { 'cache-control': 'public, max-age=3600' });
    if (!id && M === 'POST') {
      // Alta desde /mesas/nuevo (lo mismo que la web con /api/tienda/empezar)
      const b = await request.json().catch(() => ({}));
      try {
        const ev = await nuevoOrganizador(env, request, { tipo: b.tipo, a: b.nombres?.a ?? b.titulo, b: b.nombres?.b, fecha: b.fecha, variante: 'es', pais: request.cf?.country || null });
        const u = await usuarioActual(request, env).catch(() => null);
        const email = String(b.email || '').trim().toLowerCase();
        const duenio = u?.esAdmin && /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? await crearUsuario(env, email) : u;
        if (duenio) await alm.darAcceso(ev.id, duenio.id, 'cliente');
        return json({ ok: true, id: ev.id, clave: ev.clave, panel: `/mesas/panel/${ev.id}?k=${ev.clave}` }, 201);
      } catch (e) { return json({ error: e.message }, e.status || 500); }
    }
    const a = await conAcceso(env, request, url, id, alm);
    if (!a) return json({ error: 'Sin acceso a este organizador' }, 403);
    const { ev } = a;
    if (!sub && M === 'GET') return json(await datosPanel(env, ev, alm, origen, secreto, a, h));
    if (!sub && M === 'PUT') {
      const b = await request.json().catch(() => ({}));
      const m = limpiarAjustes(b, ev, !!a.admin);
      // El link: solo letras, números y guiones; si está ocupado se avisa
      if ('slug' in b) {
        const s = slugDe(b.slug);
        if (!s || s.length < 3 || RESERVADOS_MESAS.includes(s)) return json({ error: 'Ese link no se puede usar: elige otro (3 letras como mínimo).' }, 400);
        const otro = await porSlug(env, s);
        if (otro && otro !== ev.id) return json({ error: 'Ese link ya está ocupado: elige otro.' }, 409);
        m.slug = s;
      }
      ev.datos.mesas = m;
      await alm.guardarEvento(ev);
      return json({ ok: true, mesas: m, nombres: ev.datos.nombres, fecha: ev.datos.celebracion?.fecha || '' });
    }
    if (sub === 'invitados' && M === 'PUT') {
      const b = await request.json().catch(() => ({}));
      const lista = limpiarLista(b.invitados, await alm.invitados(ev.id));
      await alm.guardarInvitados(ev.id, lista);
      return json({ ok: true, invitados: await alm.invitados(ev.id) });
    }
    if (sub === 'enviado' && M === 'POST') {
      const b = await request.json().catch(() => ({}));
      for (const c of [].concat(b.codigos || b.codigo || []).map(String).slice(0, 2000)) await alm.marcarEnvio(ev.id, c, 'invitacion');
      return json({ ok: true });
    }
    if (sub === 'cambio' && M === 'POST') {
      if (ev.estado !== 'publicado') return json({ error: 'Mientras no esté activo, los nombres y la fecha se cambian directamente.' }, 400);
      return h.pedirCambio(request, ev, a.u);
    }
    if (sub === 'foto' && M === 'POST') {
      const tipo = request.headers.get('content-type') || '';
      if (!/^image\/(jpeg|png|webp)$/.test(tipo)) return json({ error: 'La foto tiene que ser JPG, PNG o WEBP' }, 400);
      const cuerpo = await request.arrayBuffer();
      if (cuerpo.byteLength > 6 * 1024 * 1024) return json({ error: 'La foto es muy pesada (hasta 6 MB)' }, 413);
      const clave = `eventos/${ev.id}/mesas-${random(8)}.${tipo.split('/')[1].replace('jpeg', 'jpg')}`;
      await alm.subir(clave, cuerpo, tipo);
      return json({ ok: true, url: `/media/${clave}` });
    }
    if (sub === 'accesos') return accesos(env, request, url, ev, alm, a, origen);
    return json({ error: 'No encontrado' }, 404);
  }
  // ── Páginas ──
  const [, p1, p2] = partes;
  if (M !== 'GET') return null;
  if (!p1) return Response.redirect(`${origen}/mesas/nuevo`, 302);
  if (p1 === 'nuevo') return html(paginaNuevo({ tipos: TIPOS, clave: claveVisitante(request) }));
  if (p1 === 'panel' && p2) {
    const a = await conAcceso(env, request, url, p2, alm);
    if (!a) {
      const u = await usuarioActual(request, env).catch(() => null);
      if (!u) return Response.redirect(`${origen}/entrar?siguiente=${encodeURIComponent(url.pathname)}`, 302);
      return html(paginaAviso('Esta cuenta no tiene acceso a este organizador.'), 403);
    }
    return html(paginaPanel({ id: a.ev.id, k: url.searchParams.get('k') || '', clave: claveVisitante(request) }));
  }
  const id = await porSlug(env, p1);
  const ev = id && await alm.evento(id);
  if (!ev) return html(paginaAviso('No encontrado.'), 404);
  normalizar(ev);
  const m = ev.datos.mesas;
  const k = url.searchParams.get('k') || '';
  const duenio = !!(k && igual(k, ev.clave));
  const v = m.idioma || 'es', t = traductor(m.tipo === 'otro' ? 'boda' : m.tipo, v === 'pt-br' ? 'pt' : v), lang = v.slice(0, 2);
  // Sin activar (sin pagar): solo lo ve el dueño desde su panel
  if (ev.estado !== 'publicado' && !duenio) return html(paginaAviso(t('mesa.cerrada') || 'Todavía no está disponible.', m), 200);
  const vista = { ...m, nombresMesas: nombresDeMesas(m) };
  if (!p2) return html(paginaBuscar({ m: vista, t, lang, origen, k: duenio ? k : '' }));
  if (p2 === 'pase') {
    const cod = url.searchParams.get('inv') || '';
    const i = cod && await alm.invitado(ev.id, cod);
    if (!i) return html(paginaAviso('Pase no encontrado.', m), 404);
    // Abrió su pase (no cuenta el dueño mirando desde el panel ni los robots que arman la vista previa del link)
    const robot = /bot|crawl|spider|facebookexternalhit|whatsapp|telegram|slack|discord|preview/i.test(request.headers.get('user-agent') || '');
    if (!duenio && !robot && url.searchParams.get('vista') !== '1') await alm.visita(ev.id, i.codigo).catch(() => {});
    return html(paginaPase({ m: vista, t, lang, invitado: i, mesaNombre: vista.nombresMesas[i.mesa] || '', url: `${origen}/mesas/${m.slug}/pase?inv=${encodeURIComponent(i.codigo)}` }));
  }
  return html(paginaAviso('No encontrado.', m), 404);
}

// Para la consola y otros: el organizador normalizado (título y fecha a partir de los nombres del evento)
export { normalizar as normalizarMesas };
