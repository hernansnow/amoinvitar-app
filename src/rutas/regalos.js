// README (ronda 166) · «Ya hice mi regalo» de la lista simbólica (public/comun/js/regalos.js en la invitación).
//   GET  /api/regalos/<evento>?mios=<ids>  cuántas veces se regaló cada uno + las respuestas a lo que avisó este invitado
//   POST /api/regalos/<evento>             { regalo, nombre, mensaje?, email?, inv? } → { ok, id, veces }
//   Panel (dueños): GET /api/panel/<id>/regalos · POST /api/panel/<id>/regaloResponder { id, texto } · regaloBorrar { id }
// Con uso único, el segundo aviso del mismo regalo responde 409 (ya está «Regalado»). A los anfitriones les llega un mail con
// cada aviso y al invitado la respuesta (si dejó su email). Con marca blanca de un profesional no se mandan mails (serían de
// Amo Invitar!): se ve todo en el panel y la respuesta aparece en la invitación, en ese regalo.
import { almacenD1 } from '../almacen.js';
import { puedeVer } from '../acceso.js';
import { sendEmail, mailRegaloAviso, mailRegaloRespuesta } from '../lib/email.js';
import { idiomaPara } from '../lib/idioma-mail.js';
import { marcaEfectiva } from '../pro/empresa.js';
import { normalizarRegalos } from '../panel/esquemas.js';
import { contactoDe } from '../borradores.js';

const json = (d, status = 200) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' } });
const txt = (v, max) => String(v ?? '').replace(/\s+$/g, '').trim().slice(0, max);
const nuevoId = () => `rg_${crypto.randomUUID().replace(/-/g, '').slice(0, 14)}`;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const nombresDe = (n = {}) => [n.a, n.b].filter(Boolean).join(' & ');

// La lista simbólica de la invitación (o null si no está prendida)
function listaDe(ev) {
  const r = normalizarRegalos({ regalos: structuredClone(ev.datos?.regalos || {}) }).regalos;
  if (r.listaOn !== true || r.listaTipo !== 'simbolica') return null;
  const productos = (r.productos || []).filter((x) => x && (x.nombre || x.foto)).map((x, i) => ({ id: String(x.id || `r${i + 1}`), nombre: String(x.nombre || '') }));
  return { productos, unico: r.uso === 'unico', aporte: r.aporteLibre !== false };
}
async function cuentas(env, eventoId) {
  const { results } = await env.DB.prepare('SELECT regalo, COUNT(*) AS n FROM regalos_hechos WHERE evento_id = ? GROUP BY regalo').bind(eventoId).all();
  return Object.fromEntries((results || []).map((r) => [r.regalo, r.n]));
}
async function blanca(env, ev) {
  if (!ev.empresaId) return false;
  const emp = await almacenD1(env).empresa(ev.empresaId).catch(() => null);
  return !!(await marcaEfectiva(env, emp, ev).catch(() => null))?.blanca; // README (ronda 181)
}

// Invitados
export async function apiRegalos(env, request, url, eventoId, { secreto, origen }) {
  const almacen = almacenD1(env);
  const ev = await almacen.evento(String(eventoId || '').slice(0, 40));
  if (!ev) return json({ error: 'no encontrado' }, 404);
  const lista = listaDe(ev);
  if (!lista) return json({ error: 'sin lista' }, 404);
  if (request.method === 'GET') {
    const mios = String(url.searchParams.get('mios') || '').split(',').filter((x) => /^rg_[a-f0-9]{14}$/.test(x)).slice(0, 20);
    let respuestas = [];
    if (mios.length) {
      const { results } = await env.DB.prepare(`SELECT id, regalo, respuesta FROM regalos_hechos WHERE evento_id = ? AND id IN (${mios.map(() => '?').join(',')})`).bind(ev.id, ...mios).all();
      respuestas = (results || []).map((r) => ({ id: r.id, regalo: r.regalo, respuesta: r.respuesta || '' }));
    }
    return json({ cuentas: await cuentas(env, ev.id), mios: respuestas });
  }
  if (request.method !== 'POST') return json({ error: 'no encontrado' }, 404);
  // Sin publicar (vista previa del dueño): se acepta para probar, pero no se guarda
  if (ev.estado !== 'publicado') return json({ ok: true, prueba: true });
  const ver = await puedeVer({ ev, request, secreto });
  if (!ver.ok) return json({ error: 'acceso' }, 403);
  const b = await request.json().catch(() => ({}));
  const regalo = String(b.regalo || '');
  const producto = lista.productos.find((x) => x.id === regalo);
  if (!producto && !(regalo === 'aporte' && lista.aporte)) return json({ error: 'regalo' }, 400);
  const nombre = txt(b.nombre, 60);
  if (!nombre) return json({ error: 'nombre' }, 400);
  const email = EMAIL.test(txt(b.email, 120)) ? txt(b.email, 120).toLowerCase() : null;
  // Tope por invitación y por día (para que nadie llene la lista de avisos)
  const hoy = await env.DB.prepare('SELECT COUNT(*) AS n FROM regalos_hechos WHERE evento_id = ? AND creado > ?').bind(ev.id, new Date(Date.now() - 86400000).toISOString()).first();
  if ((hoy?.n || 0) >= 300) return json({ error: 'tope' }, 429);
  if (producto && lista.unico) {
    const ya = await env.DB.prepare('SELECT 1 FROM regalos_hechos WHERE evento_id = ? AND regalo = ?').bind(ev.id, regalo).first();
    if (ya) return json({ error: 'regalado' }, 409);
  }
  const id = nuevoId();
  await env.DB.prepare('INSERT INTO regalos_hechos (id, evento_id, regalo, nombre, mensaje, email, inv, creado) VALUES (?, ?, ?, ?, ?, ?, ?, ?)')
    .bind(id, ev.id, regalo, nombre, txt(b.mensaje, 500) || null, email, ver.codigo || txt(b.inv, 40) || null, new Date().toISOString()).run();
  const veces = (await cuentas(env, ev.id))[regalo] || 1;
  // Aviso a los anfitriones (sin marca blanca)
  if (!(await blanca(env, ev))) {
    try {
      let clientes = (await almacen.accesos(ev.id)).filter((x) => x.email && ['cliente', 'pareja'].includes(x.rol));
      // Sin cuenta todavía: el mail que dejó al armarla
      if (!clientes.length) { const c = await contactoDe(env, ev.id).catch(() => null); if (c?.email) clientes = [{ email: c.email }]; }
      for (const c of clientes.slice(0, 3)) {
        const idioma = await idiomaPara(env, c.email, { evento: ev.id, variante: ev.datos?.variante });
        await sendEmail(env, { to: c.email, ...(email ? { replyTo: email } : {}), ...mailRegaloAviso(env, { idioma, quien: nombre, regalo: producto?.nombre || null, mensaje: txt(b.mensaje, 500), nombres: nombresDe(ev.datos?.nombres), url: `${origen}/panel/${ev.id}#regalos-recibidos` }) });
      }
    } catch (e) { console.error('[regalo aviso]', e); }
  }
  return json({ ok: true, id, veces });
}

// Panel de los anfitriones (ya autorizado por apiPanel)
export async function panelRegalos(env, request, ev, accion, { origen }) {
  if (accion === 'regalos') {
    const { results } = await env.DB.prepare('SELECT id, regalo, nombre, mensaje, email, respuesta, respondido, creado FROM regalos_hechos WHERE evento_id = ? ORDER BY creado DESC LIMIT 500').bind(ev.id).all().catch(() => ({ results: [] }));
    const nombres = Object.fromEntries((listaDe(ev)?.productos || []).map((x) => [x.id, x.nombre]));
    return json({ regalos: (results || []).map((r) => ({ ...r, regaloNombre: r.regalo === 'aporte' ? null : nombres[r.regalo] || '—', email: r.email ? r.email.replace(/^(.).*(@.*)$/, '$1…$2') : null, conEmail: !!r.email })) });
  }
  const b = await request.json().catch(() => ({}));
  const fila = await env.DB.prepare('SELECT * FROM regalos_hechos WHERE id = ? AND evento_id = ?').bind(String(b.id || ''), ev.id).first();
  if (!fila) return json({ error: 'No existe ese aviso' }, 404);
  if (accion === 'regaloBorrar') {
    await env.DB.prepare('DELETE FROM regalos_hechos WHERE id = ?').bind(fila.id).run();
    return json({ ok: true });
  }
  // regaloResponder
  const texto = txt(b.texto, 600);
  if (!texto) return json({ error: 'Escribe la respuesta.' }, 400);
  await env.DB.prepare('UPDATE regalos_hechos SET respuesta = ?, respondido = ? WHERE id = ?').bind(texto, new Date().toISOString(), fila.id).run();
  let mail = false;
  if (fila.email && !(await blanca(env, ev))) {
    try {
      const idioma = String(ev.datos?.variante || 'es');
      const nombreRegalo = fila.regalo === 'aporte' ? null : (listaDe(ev)?.productos || []).find((x) => x.id === fila.regalo)?.nombre || null;
      await sendEmail(env, { to: fila.email, ...mailRegaloRespuesta(env, { idioma, nombres: nombresDe(ev.datos?.nombres), quien: fila.nombre, regalo: nombreRegalo, texto }) });
      mail = true;
    } catch (e) { console.error('[regalo respuesta]', e); }
  }
  return json({ ok: true, mail });
}
