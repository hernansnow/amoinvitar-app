// README (ronda 181) · Borrado automático de las invitaciones vencidas (clientes y profesionales), en la tarea diaria.
// Cuando una invitación publicada pasa su fecha de vencimiento (vencimiento.js: según el plan, desde la fecha del evento;
// la permanencia ilimitada lleva el vencimiento a 2099), al día siguiente se borra entera: datos, invitados, respuestas,
// fotos y archivos (almacen.eliminarEvento). Quedan los pedidos y las facturas (obligación fiscal). El álbum de Albunear
// vinculado sigue su propio vencimiento. Queda constancia en el registro de la consola (admin_log).
import { almacenD1 } from './almacen.js';
import { venceEvento } from './vencimiento.js';

const MARGEN = 24 * 3600 * 1000; // un día después del vencimiento (para que ninguna zona horaria lo vea antes)
const TOPE = 200;                 // por día

export async function purgarVencidas(env, ahora = Date.now()) {
  const { results } = await env.DB.prepare("SELECT id, producto, tipo, paquete, slug, empresa_id, datos, vence FROM eventos WHERE estado = 'publicado'").all();
  const limite = new Date(ahora - MARGEN).toISOString();
  const vencidas = [];
  for (const r of results || []) {
    let datos = {}; try { datos = JSON.parse(r.datos || '{}'); } catch { continue; }
    const v = venceEvento({ ...r, datos });
    if (v && v < limite) vencidas.push({ id: r.id, slug: r.slug, empresa: r.empresa_id, vence: v });
    if (vencidas.length >= TOPE) break;
  }
  const alm = almacenD1(env);
  let borradas = 0;
  for (const x of vencidas) {
    try {
      await alm.eliminarEvento(x.id);
      await env.DB.prepare('INSERT INTO admin_log (fecha, admin, accion, objeto, detalle) VALUES (?, ?, ?, ?, ?)')
        .bind(new Date(ahora).toISOString(), 'automático', 'evento.vencido.borrado', x.id, JSON.stringify({ slug: x.slug, empresa: x.empresa, vence: x.vence })).run().catch(() => {});
      borradas++;
    } catch (e) { console.error('[purga]', x.id, e); }
  }
  return { revisadas: results?.length || 0, borradas };
}
