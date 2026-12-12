// Entrar, salir y "Mis invitaciones".
//   POST /auth/enlace            { email, siguiente } → manda el link por mail
//   GET  /auth/enlace?t=…        entra con el link del mail
//   GET  /auth/google            Continuar con Google
//   GET  /auth/google/vuelta
//   POST /auth/salir
//   GET  /api/cuenta             datos de la cuenta y sus eventos
//   POST /api/cuenta/eliminar    { id, confirmo: true } → borra la invitación (solo quien la creó)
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

export async function googleVuelta(request, env) {
  const url = new URL(request.url);
  const [state, siguiente] = String(getCookie(request, 'ai_g') || '').split('|');
  if (!state || state !== url.searchParams.get('state') || !url.searchParams.get('code')) return redirect('/entrar?error=google');
  const g = await canjearGoogle(env, request, url.searchParams.get('code'));
  const u = await crearUsuario(env, g.email, { nombre: g.nombre, googleSub: g.sub, pais: pais(request) });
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
    usuario: { email: u.email, nombre: u.nombre, admin: !!u.esAdmin },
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
      ...(e.producto === 'mesas' ? { panel: `/mesas/panel/${e.id}`, ruta: `/mesas/${e.datos.mesas?.slug || ''}`, slug: e.datos.mesas?.slug || null, fecha: e.datos.mesas?.fecha || '', vence: null } : {}),
    })),
  }, 200, recordados.length ? { 'set-cookie': cookie('ai_bor', '', { maxAge: 0, secure: isSecureRequest(request) }) } : {});
}


// README (ronda 30): el cliente puede borrar su invitación o borrador cuando quiera (con confirmación en la página)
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
  await alm.eliminarEvento(id);
  return json({ ok: true });
}
