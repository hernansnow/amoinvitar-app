// README (ronda 181/182) · Borrado automático de las invitaciones vencidas (clientes y profesionales), con aviso previo.
// Cada invitación publicada tiene su fecha de borrado: el día siguiente a su vencimiento (vencimiento.js, según el plan),
// pero nunca antes de 30 días desde el primer aviso: si una ya venció o vence pronto sin haber sido avisada, se posterga.
// Avisos por email 30, 15, 7 y 1 día antes del borrado (datos.recuerdo.borrado = { fecha, avisos }), con las 3 formas de
// conservarla (PDF, página para descargar, permanencia ilimitada). Clientes: los mails con acceso o que pagaron.
// Profesionales: los dueños de la cuenta (nunca el cliente final, por la marca blanca).
// No se tocan: permanencia ilimitada, borradores, invitaciones del sistema anterior mudadas (legado.js) o marcadas con
// datos.sistemaAnterior. Quedan los pedidos y las facturas (obligación fiscal). Constancia en admin_log.
import { almacenD1 } from './almacen.js';
import { venceEvento } from './vencimiento.js';
import { esIlimitado } from './recuerdo.js';
import { MUDADAS } from './sitio/legado.js';
import { sendEmail, mailBorradoAviso, mailAlbumVence } from './lib/email.js';
import { idiomaPara } from './lib/idioma-mail.js';

const DIA = 86400000;
const AVISOS = [30, 15, 7, 1];
const TOPE = 200; // borrados por día
const MAX_MAILS = 80; // avisos por día (el resto sigue al día siguiente, con su fecha corrida)
const MUDADAS_SLUG = new Set(MUDADAS.filter((m) => !m.prefijo).map((m) => m.nuevo.replace(/^\//, '')));
export const delSistemaAnterior = (r, datos) => !!datos.sistemaAnterior || !!datos.albumPropioCliente || MUDADAS_SLUG.has(r.slug);
const finDia = (ms) => new Date(Math.ceil(ms / DIA) * DIA).toISOString(); // 00:00 UTC del día siguiente

async function destinatarios(env, r) {
  const q = r.empresa_id
    ? env.DB.prepare("SELECT u.email FROM miembros m JOIN usuarios u ON u.id = m.usuario_id WHERE m.empresa_id = ? AND m.rol = 'duenio'").bind(r.empresa_id)
    : env.DB.prepare('SELECT u.email FROM accesos_evento a JOIN usuarios u ON u.id = a.usuario_id WHERE a.evento_id = ?1 UNION SELECT email FROM pedidos WHERE evento_id = ?1').bind(r.id);
  const { results } = await q.all();
  return [...new Set((results || []).map((m) => String(m.email || '').toLowerCase()).filter(Boolean))];
}

export async function avisarYBorrar(env, ahora = Date.now(), { enviar = true } = {}) {
  const { results } = await env.DB.prepare("SELECT id, producto, tipo, paquete, slug, empresa_id, clave_panel, datos, vence FROM eventos WHERE estado = 'publicado'").all();
  const base = String(env.SITE_URL || 'https://amoinvitar.com').replace(/\/$/, '');
  const alm = almacenD1(env);
  const res = { revisadas: results?.length || 0, avisos: 0, borradas: 0, postergadas: 0, mails: 0 };
  for (const r of results || []) {
    try {
      let datos; try { datos = JSON.parse(r.datos || '{}'); } catch { continue; }
      const ev = { ...r, datos };
      if (delSistemaAnterior(r, datos) || esIlimitado(ev)) continue;
      if (r.producto === 'album') continue; // README (ronda 186): el Álbum QR vence y se borra en Albunear (con su plan)
      const v = venceEvento(ev);
      if (!v) continue;
      const natural = finDia(Date.parse(v) + 1); // el día siguiente al vencimiento
      let st = datos.recuerdo?.borrado || null;
      if (st && st.fecha < natural) st = null; // cambió la fecha o el plan: vuelve a empezar
      if (!st) {
        if (Date.parse(natural) - ahora > AVISOS[0] * DIA) continue; // todavía no toca avisar
        const fecha = Date.parse(natural) - ahora < AVISOS[0] * DIA - DIA ? finDia(ahora + AVISOS[0] * DIA) : natural;
        st = { fecha, avisos: [] };
      }
      let dias = Math.round((Date.parse(st.fecha) - ahora) / DIA);
      if (dias <= 0 && !st.avisos.includes(1)) { st = { ...st, fecha: finDia(ahora + DIA) }; dias = 1; } // falta el aviso del último día
      if (dias <= 0) { // borrar (ya se mandó el aviso del día anterior)
        if (res.borradas >= TOPE) continue;
        await alm.eliminarEvento(r.id);
        await env.DB.prepare('INSERT INTO admin_log (fecha, admin, accion, objeto, detalle) VALUES (?, ?, ?, ?, ?)')
          .bind(new Date(ahora).toISOString(), 'automático', 'evento.vencido.borrado', r.id, JSON.stringify({ slug: r.slug, empresa: r.empresa_id, vence: v })).run().catch(() => {});
        res.borradas++;
        continue;
      }
      const toca = AVISOS.filter((m) => dias <= m && !st.avisos.includes(m));
      if (!toca.length) continue;
      const para = await destinatarios(env, r);
      if (!para.length) continue; // sin a quién avisar no se programa el borrado
      if (res.mails + para.length > MAX_MAILS) continue;
      if (enviar) {
        const nombres = [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & ') || datos.evento?.nombre || r.slug || '';
        const url = `${base}/panel/${r.id}?k=${r.clave_panel}#recuerdo`;
        for (const to of para) {
          await sendEmail(env, { to, ...mailBorradoAviso(env, { idioma: await idiomaPara(env, to, { evento: r.id, variante: datos.variante }), nombres, vence: v, borra: st.fecha, dias: Math.max(dias, 1), ahora, url, compradas: ['pdf', 'web'].filter((o) => datos.recuerdo?.[o]) }) });
        }
      }
      res.mails += para.length;
      if (!st.avisos.length && st.fecha !== natural) res.postergadas++;
      st = { ...st, avisos: [...st.avisos, ...toca] };
      datos.recuerdo = { ...(datos.recuerdo || {}), borrado: st };
      await env.DB.prepare('UPDATE eventos SET datos = ? WHERE id = ?').bind(JSON.stringify(datos), r.id).run();
      res.avisos++;
    } catch (e) { console.error('[purga]', r.id, e); }
  }
  try { res.albumes = await avisarAlbumes(env, ahora, { enviar }); } catch (e) { console.error('[purga álbumes]', e); }
  return res;
}

// README (ronda 186): Álbum QR vendido acá. Lo borra Albunear al vencer (no manda su aviso a estos álbumes): desde acá se avisa por
// mail 30, 15, 7 y 1 día antes a quienes tienen acceso o pagaron. El vencimiento real se le pide a Albunear (album info).
// Lo avisado queda en datos.album.avisos = { vence, enviados }; si cambia el vencimiento (pagó, pasó a Platinum), vuelve a empezar.
async function avisarAlbumes(env, ahora, { enviar = true } = {}) {
  if (!env.ALBUNEAR?.album) return null;
  const { results } = await env.DB.prepare("SELECT id, producto, slug, empresa_id, clave_panel, datos FROM eventos WHERE producto = 'album'").all();
  const base = String(env.SITE_URL || 'https://amoinvitar.com').replace(/\/$/, '');
  const res = { revisados: 0, mails: 0 };
  for (const r of results || []) {
    try {
      let datos; try { datos = JSON.parse(r.datos || '{}'); } catch { continue; }
      // README (ronda 186 b): las copias del demo se borran un día después de vencer (en Albunear se borran solas a las 3 h)
      if (datos.demo) { if (Date.parse(datos.demoHasta || 0) < ahora - DIA) await almacenD1(env).eliminarEvento(r.id); continue; }
      if (!datos.album?.albunear) continue;
      res.revisados++;
      const info = await env.ALBUNEAR.album(r.id, { accion: 'info' }).catch(() => null);
      const e = info?.event;
      if (!e?.expiresAt || !['active', 'draft'].includes(e.status || 'active')) continue;
      const vence = new Date(e.expiresAt * 1000).toISOString();
      const dias = Math.ceil((e.expiresAt * 1000 - ahora) / DIA);
      if (dias <= 0 || dias > AVISOS[0]) continue;
      let st = datos.album.avisos;
      if (!st || st.vence !== vence) st = { vence, enviados: [] };
      const toca = AVISOS.filter((m) => dias <= m && !st.enviados.includes(m));
      if (!toca.length) continue;
      const para = await destinatarios(env, r);
      if (!para.length) continue;
      if (enviar) {
        const nombres = [datos.nombres?.a, datos.nombres?.b].filter(Boolean).join(' & ');
        const url = `${base}/album/panel/${r.id}?k=${r.clave_panel}`;
        for (const to of para) {
          await sendEmail(env, { to, ...mailAlbumVence(env, { idioma: await idiomaPara(env, to, { evento: r.id, variante: datos.variante }), nombres, vence, dias, prueba: e.planId === 'free', url }) });
        }
      }
      res.mails += para.length;
      datos.album = { ...datos.album, avisos: { vence, enviados: [...st.enviados, ...toca] } };
      await env.DB.prepare('UPDATE eventos SET datos = ? WHERE id = ?').bind(JSON.stringify(datos), r.id).run();
    } catch (e) { console.error('[purga álbum]', r.id, e); }
  }
  return res;
}
