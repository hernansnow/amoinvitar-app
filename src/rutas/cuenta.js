// Entrar, salir y "Mis invitaciones".
//   POST /auth/enlace            { email, siguiente } → manda el link por mail
//   GET  /auth/enlace?t=…        entra con el link del mail
//   GET  /auth/google            Continuar con Google
//   GET  /auth/google/vuelta
//   POST /auth/salir
//   GET  /api/cuenta             datos de la cuenta y sus eventos
//   POST /api/cuenta/eliminar    { id, confirmo: true } → borra la invitación (solo quien la creó)
//   POST /api/cuenta/perfil      { nombre } → cambia el nombre (README ronda 185)
//   POST|DELETE /api/cuenta/foto foto de perfil (si no hay, la de Google)
//   POST /api/cuenta/cerrar      { confirmo: true } → cierra la cuenta y borra sus invitaciones
import { json, redirect, readJson, isEmail, str, randomId, getCookie, cookie, isSecureRequest, HttpError } from '../lib/util.js';
import { usuarioActual, crearUsuario, cookieSesion, cerrarSesion, siguienteSeguro, crearTokenLogin, usarTokenLogin, urlGoogle, canjearGoogle } from '../lib/auth.js';
import { sendEmail, mailAcceso } from '../lib/email.js';
import { almacenD1 } from '../almacen.js';
import { TIPOS_EVENTO, MODELOS, nombreModelo } from '../modelos.js';
import { venceEvento } from '../vencimiento.js';
import { empresasDe } from '../pro/empresa.js';
import { idiomaPara, recordarIdioma, idiomaDeRequest } from '../lib/idioma-mail.js'; // README (ronda 118)
import { rutaDeFila } from '../lib/links.js'; // README (ronda 161)

const sitio = (env, request) => String(env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
const pais = (request) => request.cf?.country || request.headers.get('cf-ipcountry') || null;

export async function pedirEnlace(request, env) {
  const b = await readJson(request);
  const email = str(b.email, 200).toLowerCase();
  if (!isEmail(email)) throw new HttpError(400, 'El mail no parece válido');
  const token = await crearTokenLogin(env, email, b.siguiente);
  const url = `${sitio(env, request)}/auth/enlace?t=${token}`;
  await recordarIdioma(env, email, request); // README (ronda 118): el link llega en el idioma de la web desde la que lo pidió
  await sendEmail(env, { to: email, ...mailAcceso(env, url, await idiomaPara(env, email, { request })) });
  // Probando en la compu (sin servicio de mail) el link vuelve en la respuesta
  return json({ ok: true, ...(!env.RESEND_API_KEY && env.MODO_LOCAL ? { prueba: url } : {}) });
}

export async function entrarConEnlace(request, env) {
  const t = await usarTokenLogin(env, new URL(request.url).searchParams.get('t'));
  if (!t) return redirect('/entrar?error=vencido');
  const u = await crearUsuario(env, t.email, { pais: pais(request) });
  return redirect(siguienteSeguro(t.siguiente), 302, { 'set-cookie': await cookieSesion(request, env, u.id) });
}

export async function google(request, env) {
  if (!env.GOOGLE_CLIENT_ID) return redirect('/entrar?error=google');
  const state = randomId(16);
  const siguiente = siguienteSeguro(new URL(request.url).searchParams.get('siguiente'));
  return redirect(urlGoogle(env, request, state), 302, {
    'set-cookie': cookie('ai_g', `${state}|${siguiente}`, { maxAge: 600, secure: isSecureRequest(request) }),
  });
}

// README (ronda 187) · Invitados de un Álbum QR de Amo Invitar! que entran con Google: la pantalla de Google es la de Amo Invitar!
// (antes, en Albunear, decía «Albunear» y por eso no se mostraba). GET /auth/google/album?slug&back&code → Google (mismo
// /auth/google/vuelta ya registrado; se distingue por la cookie ai_gg) → Albunear crea o encuentra al invitado
// (Socios.invitadoGoogle) → vuelve a la página del invitado con el token en el fragmento (#gt=…), como hace Albunear.
const HOSTS_ALBUM = ['amoinvitar.com', 'www.amoinvitar.com', 'app.amoinvitar.com', 'albunear.com', 'localhost'];
function vueltaAlbum(request, back, slug) {
  const def = `/a/${encodeURIComponent(slug)}`;
  try {
    const u = new URL(String(back || def), request.url);
    if (!['https:', 'http:'].includes(u.protocol) || (u.protocol === 'http:' && u.hostname !== 'localhost')) return def;
    if (!HOSTS_ALBUM.includes(u.hostname) || !/\/a\/[\w-]+/.test(u.pathname)) return def;
    return u.origin + u.pathname + u.search;
  } catch { return def; }
}
export async function googleAlbum(request, env) {
  const q = new URL(request.url).searchParams;
  const slug = String(q.get('slug') || '').slice(0, 60);
  const back = vueltaAlbum(request, q.get('back'), slug);
  if (!env.GOOGLE_CLIENT_ID || !/^[\w-]{2,60}$/.test(slug)) return redirect(`${back}#gerr=1`);
  const state = randomId(16);
  const valor = encodeURIComponent(JSON.stringify({ state, slug, back, code: String(q.get('code') || '').slice(0, 40) }));
  return redirect(urlGoogle(env, request, state), 302, { 'set-cookie': cookie('ai_gg', valor, { maxAge: 600, secure: isSecureRequest(request) }) });
}
async function googleAlbumVuelta(request, env, url, dato) {
  const limpiar = cookie('ai_gg', '', { maxAge: 0, secure: isSecureRequest(request) });
  const ir = (dest) => new Response(null, { status: 302, headers: { location: dest, 'set-cookie': limpiar } });
  const sep = dato.back.includes('#') ? '&' : '#';
  if (!url.searchParams.get('code')) return ir(`${dato.back}${sep}gerr=1`);
  try {
    const g = await canjearGoogle(env, request, url.searchParams.get('code'));
    const r = await env.ALBUNEAR.invitadoGoogle({ slug: dato.slug, code: dato.code, g: { sub: g.sub, email: g.email, name: g.nombre } });
    if (!r?.token) return ir(`${dato.back}${sep}gerr=1`);
    return ir(`${dato.back}${sep}gt=${encodeURIComponent(r.token)}`);
  } catch { return ir(`${dato.back}${sep}gerr=1`); }
}

export async function googleVuelta(request, env) {
  const url = new URL(request.url);
  // README (ronda 187): vuelta de Google de un invitado del Álbum QR
  try {
    const gg = JSON.parse(decodeURIComponent(getCookie(request, 'ai_gg') || '') || 'null');
    if (gg?.state && gg.state === url.searchParams.get('state')) return await googleAlbumVuelta(request, env, url, gg);
  } catch { /* cookie vieja o rota: sigue el acceso normal */ }
  const [state, siguiente] = String(getCookie(request, 'ai_g') || '').split('|');
  if (!state || state !== url.searchParams.get('state') || !url.searchParams.get('code')) return redirect('/entrar?error=google');
  const g = await canjearGoogle(env, request, url.searchParams.get('code'));
  const u = await crearUsuario(env, g.email, { nombre: g.nombre, googleSub: g.sub, pais: pais(request) });
  if (g.foto) await guardarDatosPerfil(env, u.id, { google: g.foto }).catch(() => {}); // README (ronda 185)
  const h = new Headers({ location: siguienteSeguro(siguiente) });
  h.append('set-cookie', await cookieSesion(request, env, u.id));
  h.append('set-cookie', cookie('ai_g', '', { maxAge: 0, secure: isSecureRequest(request) }));
  return new Response(null, { status: 302, headers: h });
}

export async function salir(request, env) {
  return redirect('/', 303, { 'set-cookie': await cerrarSesion(request, env) });
}

export async function cuenta(request, env) {
  const u = await usuarioActual(request, env);
  if (!u) return json({ usuario: null });
  // Los borradores armados en este navegador sin la cuenta se suman a la cuenta
  const recordados = (getCookie(request, 'ai_bor') || '').split(',').map((x) => x.split(':')).filter(([id, k]) => /^ev_[a-z0-9]+$/i.test(id || '') && k);
  const alm = almacenD1(env);
  for (const [id, k] of recordados) {
    const ev = await alm.evento(id).catch(() => null);
    if (ev && ev.clave === k && !(await alm.tieneAcceso(id, u.id))) await alm.darAcceso(id, u.id, 'cliente');
  }
  const eventos = await alm.eventosDe(u.id);
  const roles = Object.fromEntries(await Promise.all(eventos.map(async (e) => [e.id, await alm.rolDe(e.id, u.id)])));
  const { results: pendientes } = await env.DB.prepare("SELECT id, numero, importe, moneda, medio, evento_id FROM pedidos WHERE usuario_id = ? AND estado = 'pendiente' AND medio = 'transferencia'").bind(u.id).all();
  return json({
    usuario: { email: u.email, nombre: u.nombre, admin: !!u.esAdmin, google: !!u.google_sub, creado: u.creado || null, ...(await fotoDe(env, u.id)) }, // README (ronda 185)
    // README (ronda 39): si es de una cuenta profesional, «Mis invitaciones» ofrece el tablero
    empresas: (await empresasDe(env, u.id).catch(() => [])).map((e) => ({ id: e.id, nombre: e.nombre })),
    eventos: eventos.map((e) => ({
      id: e.id, producto: e.producto, tipo: e.tipo, tipoNombre: TIPOS_EVENTO.find((t) => t.id === e.tipo)?.nombre || null,
      modeloNombre: (() => { const m = MODELOS.find((x) => x.id === e.modelo); return m ? nombreModelo(m, e.tipo) : null; })(), modelo: e.modelo, paquete: e.paquete, estado: e.estado, slug: e.slug, ruta: rutaDeFila(e),
      nombres: [e.datos.nombres?.a, e.datos.nombres?.b].filter(Boolean).join(' & '),
      fecha: (e.datos.celebracion?.inicio || e.datos.std?.fecha || '').slice(0, 10),
      pagoPendiente: pendientes.some((p) => p.evento_id === e.id),
      puedeEliminar: roles[e.id] === 'cliente' || !!u.esAdmin,
      // README (ronda 31): hasta cuándo se ve (según el plan, desde la fecha del evento)
      vence: e.estado === 'publicado' ? venceEvento(e) : null,
      // README (ronda 172): organizador de mesas independiente: su panel y su página van en /mesas/
      ...(e.producto === 'album' ? { panel: `/album/panel/${e.id}`, vence: null } : {}), // README (ronda 186): Álbum QR vendido acá
      ...(e.producto === 'mesas' ? { panel: `/mesas/panel/${e.id}`, ruta: `/mesas/${e.datos.mesas?.slug || ''}`, slug: e.datos.mesas?.slug || null, fecha: e.datos.mesas?.fecha || '', vence: null } : {}),
    })),
  }, 200, recordados.length ? { 'set-cookie': cookie('ai_bor', '', { maxAge: 0, secure: isSecureRequest(request) }) } : {});
}


// README (ronda 30): el cliente puede borrar su invitación o borrador cuando quiera (con confirmación en la página)
// README (ronda 186): el Álbum QR vendido acá vive en Albunear: al eliminarlo se borra también allá (fotos, videos y mensajes)
async function borrarAlbumVenta(env, ev) {
  if (ev?.producto !== 'album' || !ev.datos?.album?.albunear || !env.ALBUNEAR?.album) return;
  try { await env.ALBUNEAR.album(ev.id, { accion: 'borrar' }); } catch (e) { console.error('borrar álbum', e); }
}
export async function eliminar(request, env) {
  const u = await usuarioActual(request, env);
  if (!u) throw new HttpError(401, 'Hay que entrar con la cuenta');
  const b = await readJson(request);
  const id = str(b.id, 40);
  if (b.confirmo !== true) throw new HttpError(400, 'Falta confirmar que entiendes que se borra todo');
  const alm = almacenD1(env);
  const ev = await alm.evento(id).catch(() => null);
  if (!ev) throw new HttpError(404, 'No existe esa invitación');
  const rol = await alm.rolDe(id, u.id);
  if (rol !== 'cliente' && !u.esAdmin) throw new HttpError(403, 'Solo quien creó la invitación la puede eliminar');
  await borrarAlbumVenta(env, ev);
  await alm.eliminarEvento(id);
  return json({ ok: true });
}

// ── README (ronda 185): «Mi cuenta» renovada: nombre, foto de perfil (la propia o la de Google) y cerrar la cuenta ──
// La foto se guarda en R2 (perfil/<usuario>/…) con un datos.json chico: { foto, google } (sin cambiar la base).
const clavePerfil = (id) => `perfil/${id}/datos.json`;
async function datosPerfil(env, id) {
  try { const o = await env.MEDIA.get(clavePerfil(id)); return o ? await new Response(o.body).json() : {}; } catch { return {}; }
}
async function guardarDatosPerfil(env, id, cambios) {
  const d = { ...(await datosPerfil(env, id)), ...cambios };
  await env.MEDIA.put(clavePerfil(id), JSON.stringify(d), { httpMetadata: { contentType: 'application/json', cacheControl: 'no-store' } });
  return d;
}
async function fotoDe(env, id) {
  const d = await datosPerfil(env, id);
  return { foto: d.foto || d.google || null, fotoPropia: !!d.foto, fotoGoogle: d.google || null };
}
async function quien(request, env) {
  const u = await usuarioActual(request, env);
  if (!u) throw new HttpError(401, 'Hay que entrar con la cuenta');
  return u;
}
export async function guardarPerfil(request, env) {
  const u = await quien(request, env);
  const b = await readJson(request);
  const nombre = str(b.nombre, 80).replace(/\s+/g, ' ').trim();
  await env.DB.prepare('UPDATE usuarios SET nombre = ? WHERE id = ?').bind(nombre || null, u.id).run();
  return json({ ok: true, nombre });
}
const TIPOS_FOTO = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };
export async function fotoPerfil(request, env) {
  const u = await quien(request, env);
  const previa = (await datosPerfil(env, u.id)).foto;
  const borrarPrevia = async () => { if (previa?.startsWith('/media/perfil/')) await env.MEDIA.delete(previa.slice(7)).catch(() => {}); };
  if (request.method === 'DELETE') {
    await borrarPrevia();
    await guardarDatosPerfil(env, u.id, { foto: null });
    return json({ ok: true, ...(await fotoDe(env, u.id)) });
  }
  const f = (await request.formData()).get('archivo');
  const ext = f && TIPOS_FOTO[f.type];
  if (!ext) throw new HttpError(415, 'Formato no permitido (JPG, PNG o WEBP)');
  if (f.size > 3 * 1024 * 1024) throw new HttpError(413, 'La foto supera 3 MB');
  const clave = `perfil/${u.id}/${crypto.randomUUID()}.${ext}`;
  await env.MEDIA.put(clave, f.stream(), { httpMetadata: { contentType: f.type, cacheControl: 'public, max-age=31536000, immutable' } });
  await borrarPrevia();
  await guardarDatosPerfil(env, u.id, { foto: `/media/${clave}` });
  return json({ ok: true, ...(await fotoDe(env, u.id)) });
}
// Cerrar la cuenta: se borran las invitaciones que creó (y sus datos), sus accesos y sesiones, y la foto. Los pedidos y las
// facturas se conservan (obligación legal): la cuenta queda anónima, sin el mail. Profesionales y administración: por soporte.
export async function cerrarCuenta(request, env) {
  const u = await quien(request, env);
  const b = await readJson(request);
  if (b.confirmo !== true) throw new HttpError(400, 'Falta confirmar que entiendes que se borra todo');
  if (u.esAdmin) throw new HttpError(403, 'La cuenta de administración no se puede cerrar desde aquí');
  if ((await empresasDe(env, u.id).catch(() => [])).length) throw new HttpError(409, 'Esta cuenta es de un profesional: para cerrarla, escríbenos y lo hacemos por ti.');
  const alm = almacenD1(env);
  for (const e of await alm.eventosDe(u.id)) {
    if (await alm.rolDe(e.id, u.id) === 'cliente') { await borrarAlbumVenta(env, e); await alm.eliminarEvento(e.id); }
  }
  const d = await datosPerfil(env, u.id);
  if (d.foto?.startsWith('/media/perfil/')) await env.MEDIA.delete(d.foto.slice(7)).catch(() => {});
  await env.MEDIA.delete(clavePerfil(u.id)).catch(() => {});
  await env.DB.batch([
    env.DB.prepare('DELETE FROM accesos_evento WHERE usuario_id = ?').bind(u.id),
    env.DB.prepare('DELETE FROM sesiones WHERE usuario_id = ?').bind(u.id),
    env.DB.prepare('UPDATE usuarios SET email = ?, nombre = NULL, google_sub = NULL WHERE id = ?').bind(`baja+${u.id}@cuenta-cerrada.invalid`, u.id),
  ]);
  return json({ ok: true }, 200, { 'set-cookie': await cerrarSesion(request, env) });
}
