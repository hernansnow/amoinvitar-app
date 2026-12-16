// README (ronda 181) · Mails a los invitados (preparado, sin publicar: se activa con los secretos de SES y la migración 0012).
//   · encolarEnvios: el anfitrión toca «Enviar por email» → una fila por invitado en `envios` (estado pendiente).
//       invitacion   → con lista: los invitados con email (los que todavía no la recibieron, salvo «repetir»);
//                      sin lista (mismo link para todos): los mails que pega el anfitrión.
//       recordatorio → solo los de la lista que todavía no respondieron.
//       gracias, album → solo los que confirmaron que iban.
//     Nunca a los que se dieron de baja, rebotaron o marcaron como spam (`mail_bajas`).
//   · procesarEnvios: la tarea de cada minuto manda de a LOTE (Amazon SES; sin claves, a la consola).
//   · bajaInvitado: link «No recibir más mails» (y la baja en un clic de Gmail/Yahoo, List-Unsubscribe).
//   · avisosSes: los rebotes y quejas que avisa Amazon (SNS) pasan a `mail_bajas`.
import { enviarSES } from './lib/ses.js';
import { armarMailInvitado, TIPOS_MAIL } from './lib/mail-invitados.js';
import { escapeHtml } from './lib/util.js';

const LOTE = 50;            // por minuto (SES nuevo: 14 por segundo; sobra)
const TOPE_EVENTO = 3000;   // mails por evento y tipo
const MAX_INTENTOS = 5;
const MAIL_OK = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const ahora = () => new Date().toISOString();
const nuevoId = () => `en_${crypto.randomUUID().replace(/-/g, '').slice(0, 16)}`;
export const emailLimpio = (x) => { const m = String(x || '').trim().toLowerCase().slice(0, 150); return MAIL_OK.test(m) ? m : ''; };

// Firma de la baja (que nadie dé de baja a otro mail)
async function firma(secreto, txt) {
  const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(String(secreto || 'amoinvitar')), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const b = new Uint8Array(await crypto.subtle.sign('HMAC', k, new TextEncoder().encode(txt)));
  return btoa(String.fromCharCode(...b)).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '').slice(0, 22);
}
const tokenBaja = async (secreto, email, evento) => `${btoa(`${email}|${evento}`).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')}.${await firma(secreto, `${email}|${evento}`)}`;

// ── Encolar ───────────────────────────────────────────────────────────
// ev: el evento; opciones: { tipo, codigos?: [...], emails?: [...] (sin lista), repetir?: bool, mensaje?: texto propio }
export async function encolarEnvios(env, ev, { tipo, codigos = null, emails = null, repetir = false, mensaje = '' } = {}) {
  if (!TIPOS_MAIL.includes(tipo)) throw Object.assign(new Error('Tipo de mail desconocido'), { status: 400 });
  const db = env.DB;
  const bajas = new Set(((await db.prepare('SELECT email FROM mail_bajas').all()).results || []).map((r) => r.email));
  const yaEnviados = new Set(((await db.prepare("SELECT email FROM envios WHERE evento_id = ? AND tipo = ? AND estado IN ('pendiente', 'enviado')").bind(ev.id, tipo).all()).results || []).map((r) => r.email));
  let destinos = [];
  if (Array.isArray(emails)) {
    // Sin lista: mismo link para todos (los mails que pega el anfitrión)
    destinos = [...new Set(emails.map(emailLimpio).filter(Boolean))].slice(0, 1000).map((email) => ({ email, codigo: null, nombre: '' }));
  } else {
    const { results: inv } = await db.prepare('SELECT codigo, nombre, email FROM invitados WHERE evento_id = ? AND email IS NOT NULL').bind(ev.id).all();
    const { results: resp } = await db.prepare("SELECT datos FROM respuestas WHERE evento_id = ? AND tipo = 'rsvp'").bind(ev.id).all();
    const respuesta = new Map();
    for (const r of resp || []) { try { const d = JSON.parse(r.datos); if (d.inv && !d.prueba) respuesta.set(d.inv, d.asiste); } catch { /* fila rota */ } }
    const quiere = new Set(codigos || []);
    destinos = (inv || []).filter((i) => !codigos || quiere.has(i.codigo)).filter((i) => {
      if (tipo === 'recordatorio') return !respuesta.has(i.codigo);
      if (tipo === 'gracias' || tipo === 'album') return respuesta.get(i.codigo) === 'Si';
      return true;
    }).map((i) => ({ email: emailLimpio(i.email), codigo: i.codigo, nombre: i.nombre })).filter((x) => x.email);
  }
  const saltados = { baja: 0, repetido: 0 };
  destinos = destinos.filter((x) => {
    if (bajas.has(x.email)) { saltados.baja++; return false; }
    if (!repetir && yaEnviados.has(x.email)) { saltados.repetido++; return false; }
    return true;
  });
  const cuenta = (await db.prepare('SELECT COUNT(*) AS n FROM envios WHERE evento_id = ? AND tipo = ?').bind(ev.id, tipo).first())?.n || 0;
  if (cuenta + destinos.length > TOPE_EVENTO) throw Object.assign(new Error(`Se pueden enviar hasta ${TOPE_EVENTO} mails de este tipo por invitación.`), { status: 400 });
  const t = ahora();
  const stmts = destinos.map((x) => db.prepare('INSERT INTO envios (id, evento_id, tipo, codigo, nombre, email, estado, creado) VALUES (?, ?, ?, ?, ?, ?, \'pendiente\', ?)')
    .bind(nuevoId(), ev.id, tipo, x.codigo, x.nombre || null, x.email, t));
  for (let i = 0; i < stmts.length; i += 100) await db.batch(stmts.slice(i, i + 100));
  // El texto propio del anfitrión para este tipo de mail (opcional)
  if (mensaje !== undefined) {
    const txt = String(mensaje || '').trim().slice(0, 1500);
    const textos = { ...(ev.datos.admin?.textosMail || {}) };
    if (txt) textos[tipo] = txt; else delete textos[tipo];
    await db.prepare("UPDATE eventos SET datos = json_set(datos, '$.admin.textosMail', json(?)) WHERE id = ?").bind(JSON.stringify(textos), ev.id).run();
  }
  return { encolados: destinos.length, saltados };
}

// Estado de los envíos de un evento (para el panel)
export async function estadoEnvios(env, eventoId) {
  const { results } = await env.DB.prepare('SELECT tipo, estado, COUNT(*) AS n FROM envios WHERE evento_id = ? GROUP BY tipo, estado').bind(eventoId).all();
  const out = {};
  for (const r of results || []) (out[r.tipo] ||= {})[r.estado] = r.n;
  const { results: porInvitado } = await env.DB.prepare("SELECT codigo, tipo, estado, enviado FROM envios WHERE evento_id = ? AND codigo IS NOT NULL ORDER BY creado").bind(eventoId).all();
  return { resumen: out, invitados: porInvitado || [] };
}

// ── Mandar (tarea de cada minuto) ─────────────────────────────────────
// h: { evento(id), origen(ev), marca(ev), responderA(ev), nombres(ev), secreto } (los pone src/index.js)
export async function procesarEnvios(env, h) {
  const { results: cola } = await env.DB.prepare("SELECT * FROM envios WHERE estado = 'pendiente' ORDER BY creado LIMIT ?").bind(LOTE).all();
  if (!cola?.length) return { enviados: 0 };
  const eventos = new Map();
  let enviados = 0, errores = 0;
  for (const e of cola) {
    try {
      if (!eventos.has(e.evento_id)) {
        const ev = await h.evento(e.evento_id);
        eventos.set(e.evento_id, ev && ev.estado === 'publicado' ? { ev, origen: await h.origen(ev), marca: await h.marca(ev), responderA: await h.responderA(ev) } : null);
      }
      const x = eventos.get(e.evento_id);
      if (!x) { await env.DB.prepare("UPDATE envios SET estado = 'error', error = 'La invitación no está publicada' WHERE id = ?").bind(e.id).run(); continue; }
      if (await env.DB.prepare('SELECT 1 FROM mail_bajas WHERE email = ?').bind(e.email).first()) { await env.DB.prepare("UPDATE envios SET estado = 'baja' WHERE id = ?").bind(e.id).run(); continue; }
      const { ev, origen, marca, responderA } = x;
      const d = ev.datos || {};
      const inv = e.codigo ? await env.DB.prepare('SELECT codigo, pin FROM invitados WHERE evento_id = ? AND codigo = ?').bind(ev.id, e.codigo).first() : null;
      const base = `${origen}${h.ruta(ev)}`;
      const link = e.tipo === 'album' ? (d.album?.albunear || base) : inv ? `${base}?inv=${encodeURIComponent(inv.codigo)}` : base;
      const acc = d.acceso || {};
      const pin = acc.modo === 'pin' ? (acc.pinPorInvitado ? inv?.pin || '' : acc.pin || '') : '';
      const variante = String(d.variante || 'es');
      let fecha = '';
      if (d.rsvp?.cierre) { try { fecha = new Intl.DateTimeFormat(variante === 'pt-pt' ? 'pt-PT' : variante, { day: 'numeric', month: 'long', timeZone: 'UTC' }).format(new Date(`${String(d.rsvp.cierre).slice(0, 10)}T12:00:00Z`)); } catch { fecha = String(d.rsvp.cierre).slice(0, 10); } }
      const baja = `${origen}/baja-invitado?t=${await tokenBaja(h.secreto, e.email, ev.id)}`;
      const nombres = h.nombres(ev);
      const m = armarMailInvitado({ tipo: e.tipo, variante, nombres, invitado: e.nombre || '', link, pin, fecha, mensaje: d.admin?.textosMail?.[e.tipo] || '', marca, baja });
      // Remitente: el nombre de los anfitriones (sin comillas ni símbolos que rompan la dirección)
      const de = `"${nombres.replace(/["<>\\]/g, '').slice(0, 70)}" <${env.SES_FROM || 'invitaciones@amoinvitar.com'}>`;
      const r = await enviarSES(env, { de, para: e.email, responderA, asunto: m.asunto, html: m.html, texto: m.texto, baja });
      await env.DB.prepare("UPDATE envios SET estado = 'enviado', enviado = ?, mensaje_id = ?, intentos = intentos + 1, error = NULL WHERE id = ?").bind(ahora(), r.id, e.id).run();
      if (e.codigo && e.tipo === 'invitacion') await env.DB.prepare('UPDATE invitados SET enviado = COALESCE(enviado, ?) WHERE evento_id = ? AND codigo = ?').bind(ahora(), ev.id, e.codigo).run();
      if (e.codigo && e.tipo === 'recordatorio') await env.DB.prepare('UPDATE invitados SET recordado = ? WHERE evento_id = ? AND codigo = ?').bind(ahora(), ev.id, e.codigo).run();
      enviados++;
    } catch (err) {
      errores++;
      const final = err.permanente || e.intentos + 1 >= MAX_INTENTOS;
      await env.DB.prepare('UPDATE envios SET estado = ?, intentos = intentos + 1, error = ? WHERE id = ?').bind(final ? 'error' : 'pendiente', String(err.message || err).slice(0, 300), e.id).run();
      if (/throttl|rate|429/i.test(String(err.message))) break; // SES pidió frenar: sigue el minuto que viene
    }
  }
  return { enviados, errores };
}

// ── Baja ──────────────────────────────────────────────────────────────
export async function bajaInvitado(env, request, url, secreto) {
  const [b64, f] = String(url.searchParams.get('t') || '').split('.');
  let email = '', evento = '';
  try { [email, evento] = atob(String(b64 || '').replace(/-/g, '+').replace(/_/g, '/')).split('|'); } catch { /* inválido */ }
  const ok = email && f && f === await firma(secreto, `${email}|${evento}`);
  if (ok) {
    await env.DB.prepare('INSERT OR IGNORE INTO mail_bajas (email, motivo, evento_id, creado) VALUES (?, \'baja\', ?, ?)').bind(email, evento || null, ahora()).run();
    await env.DB.prepare("UPDATE envios SET estado = 'baja' WHERE email = ? AND estado = 'pendiente'").bind(email).run();
  }
  if (request.method === 'POST') return new Response(null, { status: ok ? 200 : 400 }); // baja en un clic (List-Unsubscribe-Post)
  const txt = ok ? ['Listo', 'No vas a recibir más mails de invitaciones en esta dirección. / You will not receive more invitation emails at this address.']
    : ['Link no válido', 'Este link de baja no es válido. / This unsubscribe link is not valid.'];
  return new Response(`<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${txt[0]}</title></head>
<body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:90vh;margin:0;background:#f4f2ee"><div style="background:#fff;border-radius:16px;padding:30px;max-width:420px;text-align:center"><h1 style="font-size:22px">${escapeHtml(txt[0])}</h1><p>${escapeHtml(txt[1])}</p></div></body></html>`,
  { status: ok ? 200 : 400, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' } });
}

// ── Rebotes y quejas (Amazon SES → SNS → POST /api/ses/avisos?k=<SES_AVISOS_CLAVE>) ──
export async function avisosSes(env, request, url) {
  if (!env.SES_AVISOS_CLAVE || url.searchParams.get('k') !== env.SES_AVISOS_CLAVE) return new Response('No', { status: 403 });
  const sns = await request.json().catch(() => null);
  if (!sns) return new Response('Sin datos', { status: 400 });
  if (env.SES_TOPIC && sns.TopicArn !== env.SES_TOPIC) return new Response('Tema no esperado', { status: 403 });
  // Al crear la suscripción, Amazon manda un link para confirmarla
  if (sns.Type === 'SubscriptionConfirmation' && /^https:\/\/sns\.[a-z0-9-]+\.amazonaws\.com\//.test(sns.SubscribeURL || '')) { await fetch(sns.SubscribeURL); return new Response('ok'); }
  if (sns.Type !== 'Notification') return new Response('ok');
  let m = {}; try { m = JSON.parse(sns.Message); } catch { return new Response('ok'); }
  const tipo = m.eventType || m.notificationType;
  const msgId = m.mail?.messageId;
  let mails = [], motivo = '';
  if (tipo === 'Bounce' && m.bounce?.bounceType === 'Permanent') { mails = (m.bounce.bouncedRecipients || []).map((x) => x.emailAddress); motivo = 'rebote'; }
  if (tipo === 'Complaint') { mails = (m.complaint?.complainedRecipients || []).map((x) => x.emailAddress); motivo = 'queja'; }
  for (const x of mails.map(emailLimpio).filter(Boolean)) {
    await env.DB.prepare('INSERT OR IGNORE INTO mail_bajas (email, motivo, evento_id, creado) VALUES (?, ?, NULL, ?)').bind(x, motivo, ahora()).run();
    if (msgId) await env.DB.prepare('UPDATE envios SET estado = ? WHERE mensaje_id = ?').bind(motivo, msgId).run();
  }
  return new Response('ok');
}
