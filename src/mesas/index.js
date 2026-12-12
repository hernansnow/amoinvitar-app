// README (ronda 172) · Organizador de mesas y control de acceso con QR, como producto independiente de las invitaciones.
// Usa lo mismo que ya tienen las invitaciones (tabla de invitados, accesos, recepción /puerta/<id> con su token y su lector
// de QR) sin cambiarlo. Cada organizador es un evento con producto «mesas» y su link vive en su propia carpeta
// (/mesas/<link>): no ocupa los links de las invitaciones (no usa la columna slug ni el link corto).
//
//   GET  /mesas/nuevo                 alta de prueba (solo el equipo, hasta que se venda)
//   GET  /mesas/panel/<id>[?k=]       panel (con la cuenta: dueño, coadministradores o el equipo; o con la clave del link)
//   GET  /mesas/<link>                «Busca tu mesa» con su estilo
//   GET  /mesas/<link>/pase?inv=<c>   pase de entrada con QR
//   POST /api/mesas                   crear (equipo)
//   GET  /api/mesas/buscar?s=&q=      búsqueda (3 letras como mínimo, hasta 6 resultados: nunca la lista entera)
//   GET|PUT /api/mesas/<id>           datos y ajustes · PUT /api/mesas/<id>/invitados · POST /api/mesas/<id>/foto
//   POST /api/mesas/<id>/accesos      coadministrador por mail · DELETE /api/mesas/<id>/accesos/<usuario>
import { usuarioActual, crearUsuario } from '../lib/auth.js';
import { nuevoCodigo, tokenPuerta } from '../acceso.js';
import { sendEmail, plantilla } from '../lib/email.js';
import { escapeHtml } from '../lib/util.js';
import { PALETAS, FUENTES, TIPOS } from './estilos.js';
import { paginaBuscar, paginaPase, paginaPanel, paginaNuevo } from './paginas.js';

export const RESERVADOS_MESAS = ['nuevo', 'panel', 'api', 'demo', 'admin', 'precios', 'organizador'];
const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const html = (cuerpo, status = 200, extra = {}) => new Response(cuerpo, { status, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex', ...extra } });
const sinTildes = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const corto = (x, n) => String(x ?? '').trim().slice(0, n);
const slugDe = (x) => sinTildes(x).replace(/&/g, ' y ').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);
const random = (n = 16) => [...crypto.getRandomValues(new Uint8Array(n))].map((b) => 'abcdefghijkmnpqrstuvwxyz23456789'[b % 32]).join('');
function igual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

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

// Quién entra al panel: con la clave del link, el equipo o una cuenta con acceso (dueño o coadministrador)
async function conAcceso(env, request, url, id, alm) {
  const ev = id && await alm.evento(id);
  if (!ev || ev.producto !== 'mesas') return null;
  const k = request.headers.get('x-clave') || url.searchParams.get('k') || '';
  const u = await usuarioActual(request, env).catch(() => null);
  if (k && igual(k, ev.clave)) return { ev, u, rol: 'clave' };
  if (u?.esAdmin) return { ev, u, rol: 'equipo' };
  const rol = u ? await alm.rolDe(ev.id, u.id) : null;
  return rol ? { ev, u, rol } : null;
}

// Lo que ve el panel (los ajustes, la lista, los accesos y los links)
async function datosPanel(env, ev, alm, origen, secreto, rol) {
  const m = ev.datos.mesas || {};
  const accesos = (await alm.accesos(ev.id)).map((a) => ({ id: a.id, email: a.email, nombre: a.nombre || '', rol: a.rol }));
  return {
    evento: { id: ev.id, clave: ev.clave }, mesas: m, invitados: await alm.invitados(ev.id), accesos, rol,
    links: { publico: `${origen}/mesas/${m.slug}`, pase: `${origen}/mesas/${m.slug}/pase?inv=`, recepcion: `${origen}/puerta/${ev.id}?t=${await tokenPuerta(ev, secreto)}`, panel: `${origen}/mesas/panel/${ev.id}?k=${ev.clave}` },
    paletas: PALETAS, fuentes: FUENTES, tipos: TIPOS,
  };
}

// Ajustes que puede cambiar el cliente (todo lo demás queda como está)
function limpiarAjustes(b, previo) {
  const m = { ...previo };
  if ('titulo' in b) m.titulo = corto(b.titulo, 60) || previo.titulo;
  if ('subtitulo' in b) m.subtitulo = corto(b.subtitulo, 60);
  if ('fecha' in b) m.fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '';
  if ('tipo' in b) m.tipo = TIPOS.some(([v]) => v === b.tipo) ? b.tipo : 'otro';
  if ('mensaje' in b) m.mensaje = corto(b.mensaje, 300);
  if ('activa' in b) m.activa = b.activa !== false;
  if ('asientos' in b) m.asientos = Math.max(2, Math.min(40, parseInt(b.asientos, 10) || 10));
  if ('idioma' in b) m.idioma = ['es', 'es-ar', 'es-es', 'en', 'pt', 'fr', 'it', 'de', 'nl', 'ca'].includes(b.idioma) ? b.idioma : 'es';
  if ('nombresMesas' in b && b.nombresMesas && typeof b.nombresMesas === 'object') {
    m.nombresMesas = Object.fromEntries(Object.entries(b.nombresMesas).slice(0, 200).map(([k, v]) => [corto(k, 10), corto(v, 50)]).filter(([k, v]) => k && v));
  }
  if ('capacidad' in b && b.capacidad && typeof b.capacidad === 'object') {
    m.capacidad = Object.fromEntries(Object.entries(b.capacidad).slice(0, 200).map(([k, v]) => [corto(k, 10), Math.max(1, Math.min(60, parseInt(v, 10) || 0))]).filter(([k, v]) => k && v));
  }
  if ('estilo' in b && b.estilo && typeof b.estilo === 'object') {
    const e = b.estilo, p = previo.estilo || {};
    m.estilo = {
      paleta: PALETAS[e.paleta] ? e.paleta : p.paleta || 'blanco',
      fuente: FUENTES.some((f) => f.id === e.fuente) ? e.fuente : p.fuente || FUENTES[0].id,
      foto: typeof e.foto === 'string' && (e.foto === '' || e.foto.startsWith('/media/eventos/')) ? e.foto : p.foto || '',
      forma: e.forma === 'banner' ? 'banner' : 'circulo',
      icono: e.icono !== false,
    };
  }
  return m;
}

// La lista que manda el panel: los que ya estaban conservan su código (su QR) y su llegada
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

async function buscar(env, request, url, alm) {
  const id = await porSlug(env, url.searchParams.get('s'));
  const ev = id && await alm.evento(id);
  const q = sinTildes(url.searchParams.get('q')).trim();
  if (!ev || ev.datos.mesas?.activa === false || q.length < 3) return json({ resultados: [] }, ev ? 200 : 404);
  if (env.LIMITE_PIN) {
    const { success } = await env.LIMITE_PIN.limit({ key: `mesas:${ev.id}:${request.headers.get('cf-connecting-ip') || ''}` });
    if (!success) return json({ resultados: [] }, 429);
  }
  const nombres = ev.datos.mesas?.nombresMesas || {};
  const palabras = q.split(/\s+/);
  const coincide = (nombre) => { const p = sinTildes(nombre).split(/[\s-]+/); return palabras.every((w) => p.some((x) => x.startsWith(w))); };
  const resultados = [];
  for (const i of await alm.invitados(ev.id)) {
    const fila = (nombre, con) => ({ nombre, mesa: i.mesa || '', mesaNombre: nombres[i.mesa] || '', ...(con ? { con } : {}) });
    if (coincide(i.nombre)) resultados.push(fila(i.nombre));
    // Los integrantes de una familia también encuentran su mesa (la de su grupo)
    for (const n of String(i.integrantes || '').split(',').map((x) => x.trim()).filter((x) => x && x !== i.nombre)) if (coincide(n)) resultados.push(fila(n, i.nombre));
    if (resultados.length >= 6) break;
  }
  return json({ resultados: resultados.slice(0, 6) });
}

async function avisarAcceso(env, { email, titulo, quien, url }) {
  const p = plantilla(env, {
    titulo: `Acceso al organizador de mesas de ${titulo}`,
    lineas: [`${quien ? `<b>${escapeHtml(quien)}</b> te dio` : 'Se te dio'} acceso al organizador de mesas de <b>${escapeHtml(titulo)}</b>: la lista de invitados, las mesas y la recepción con QR.`,
      'Se entra con este mismo mail (link por correo o con Google), sin contraseña.'],
    boton: 'Abrir el organizador', url,
  });
  await sendEmail(env, { to: email, subject: `Acceso al organizador de mesas de ${titulo}`, ...p });
}

// Entrada desde src/index.js. h: { alm, secreto, origen, traductor(variante) → t }
export async function rutasMesas(env, request, url, partes, h) {
  const { alm, secreto, origen, traductor } = h;
  const M = request.method;
  // ── API ──
  if (partes[0] === 'api') {
    const [, , id, sub, x] = partes;
    if (id === 'buscar' && M === 'GET') return buscar(env, request, url, alm);
    if (!id && M === 'POST') {
      const u = await usuarioActual(request, env).catch(() => null);
      if (!u?.esAdmin) return json({ error: 'Todavía no está a la venta: solo el equipo puede crear organizadores de prueba.' }, 403);
      const b = await request.json().catch(() => ({}));
      const titulo = corto(b.titulo, 60);
      if (!titulo) return json({ error: 'Falta el nombre del evento' }, 400);
      const tipo = TIPOS.some(([v]) => v === b.tipo) ? b.tipo : 'boda';
      const ev = {
        id: `ev_${random(10)}`, producto: 'mesas', tipo: 'mesas', slug: null, modelo: null, paquete: 'mesas', aMedida: null, estado: 'publicado', clave: random(16), empresaId: null,
        datos: { variante: 'es', nombres: { a: titulo }, mesas: { slug: await slugLibre(env, titulo), titulo, tipo, subtitulo: TIPOS.find(([v]) => v === tipo)?.[1] || '', fecha: /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '',
          activa: true, asientos: 10, nombresMesas: {}, capacidad: {}, mensaje: '', idioma: 'es', estilo: { paleta: 'blanco', fuente: FUENTES[0].id, foto: '', forma: 'circulo', icono: true }, creado: new Date().toISOString() } },
      };
      await alm.guardarEvento(ev);
      const email = String(b.email || '').trim().toLowerCase();
      const duenio = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) ? await crearUsuario(env, email) : u;
      await alm.darAcceso(ev.id, duenio.id, 'cliente');
      return json({ ok: true, id: ev.id, panel: `/mesas/panel/${ev.id}?k=${ev.clave}` });
    }
    const a = await conAcceso(env, request, url, id, alm);
    if (!a) return json({ error: 'Sin acceso a este organizador' }, 403);
    const { ev } = a;
    if (!sub && M === 'GET') return json(await datosPanel(env, ev, alm, origen, secreto, a.rol));
    if (!sub && M === 'PUT') {
      const b = await request.json().catch(() => ({}));
      const m = limpiarAjustes(b, ev.datos.mesas || {});
      // El link: solo letras, números y guiones; si está ocupado se avisa
      if ('slug' in b) {
        const s = slugDe(b.slug);
        if (!s || s.length < 3 || RESERVADOS_MESAS.includes(s)) return json({ error: 'Ese link no se puede usar: elegir otro (3 letras como mínimo).' }, 400);
        const otro = await porSlug(env, s);
        if (otro && otro !== ev.id) return json({ error: 'Ese link ya está ocupado: elegir otro.' }, 409);
        m.slug = s;
      }
      ev.datos = { ...ev.datos, mesas: m, nombres: { a: m.titulo } };
      await alm.guardarEvento(ev);
      return json({ ok: true, mesas: m });
    }
    if (sub === 'invitados' && M === 'PUT') {
      const b = await request.json().catch(() => ({}));
      const lista = limpiarLista(b.invitados, await alm.invitados(ev.id));
      await alm.guardarInvitados(ev.id, lista);
      return json({ ok: true, invitados: await alm.invitados(ev.id) });
    }
    if (sub === 'foto' && M === 'POST') {
      const tipo = request.headers.get('content-type') || '';
      if (!/^image\/(jpeg|png|webp)$/.test(tipo)) return json({ error: 'La foto tiene que ser JPG, PNG o WEBP' }, 400);
      const cuerpo = await request.arrayBuffer();
      if (cuerpo.byteLength > 4 * 1024 * 1024) return json({ error: 'La foto es muy pesada (hasta 4 MB)' }, 413);
      const clave = `eventos/${ev.id}/mesas-${random(8)}.${tipo.split('/')[1].replace('jpeg', 'jpg')}`;
      await alm.subir(clave, cuerpo, tipo);
      return json({ ok: true, url: `/media/${clave}` });
    }
    if (sub === 'accesos' && M === 'POST') {
      const b = await request.json().catch(() => ({}));
      const email = String(b.email || '').trim().toLowerCase();
      if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return json({ error: 'El mail no parece válido' }, 400);
      if ((await alm.accesos(ev.id)).length >= 10) return json({ error: 'Hasta 10 personas con acceso' }, 400);
      const u = await crearUsuario(env, email);
      await alm.darAcceso(ev.id, u.id, 'admin');
      try { await avisarAcceso(env, { email, titulo: ev.datos.mesas?.titulo || '', quien: a.u?.nombre || a.u?.email || '', url: `${origen}/entrar?siguiente=${encodeURIComponent(`/mesas/panel/${ev.id}`)}` }); } catch (e) { console.error('[mesas acceso]', e); }
      return json({ ok: true, accesos: (await alm.accesos(ev.id)).map((y) => ({ id: y.id, email: y.email, nombre: y.nombre || '', rol: y.rol })) });
    }
    if (sub === 'accesos' && x && M === 'DELETE') {
      if (!['cliente', 'clave', 'equipo'].includes(a.rol)) return json({ error: 'Solo el dueño puede quitar accesos' }, 403);
      await alm.quitarAcceso(ev.id, x);
      return json({ ok: true, accesos: (await alm.accesos(ev.id)).map((y) => ({ id: y.id, email: y.email, nombre: y.nombre || '', rol: y.rol })) });
    }
    return json({ error: 'No encontrado' }, 404);
  }
  // ── Páginas ──
  const [, p1, p2] = partes;
  if (M !== 'GET') return null;
  if (!p1) return Response.redirect(`${origen}/mi-cuenta`, 302);
  if (p1 === 'nuevo') {
    const u = await usuarioActual(request, env).catch(() => null);
    if (!u) return Response.redirect(`${origen}/entrar?siguiente=/mesas/nuevo`, 302);
    if (!u.esAdmin) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Todavía no está disponible.</p>', 403);
    return html(paginaNuevo({ tipos: TIPOS }));
  }
  if (p1 === 'panel' && p2) {
    const a = await conAcceso(env, request, url, p2, alm);
    if (!a) {
      const u = await usuarioActual(request, env).catch(() => null);
      if (!u) return Response.redirect(`${origen}/entrar?siguiente=${encodeURIComponent(url.pathname)}`, 302);
      return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Esta cuenta no tiene acceso a este organizador.</p>', 403);
    }
    return html(paginaPanel({ id: a.ev.id, k: url.searchParams.get('k') || '' }));
  }
  const id = await porSlug(env, p1);
  const ev = id && await alm.evento(id);
  if (!ev) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">No encontrado.</p>', 404);
  const m = ev.datos.mesas;
  const v = m.idioma || 'es', t = traductor(m.tipo === 'otro' ? 'boda' : m.tipo, v), lang = v.slice(0, 2);
  if (!p2) return html(paginaBuscar({ m, t, lang, origen }));
  if (p2 === 'pase') {
    const cod = url.searchParams.get('inv') || '';
    const i = cod && await alm.invitado(ev.id, cod);
    if (!i) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Pase no encontrado.</p>', 404);
    return html(paginaPase({ m, t, lang, invitado: i, mesaNombre: m.nombresMesas?.[i.mesa] || '', url: `${origen}/mesas/${m.slug}/pase?inv=${encodeURIComponent(i.codigo)}` }));
  }
  return html('<p style="font-family:sans-serif;text-align:center;padding:40px">No encontrado.</p>', 404);
}
