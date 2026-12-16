// Dónde se guardan los eventos, invitados, respuestas y archivos.
// En Cloudflare: D1 (base) y R2 (fotos y MP3). Para probar en la compu,
// servidor-local.mjs usa la misma base con el SQLite de Node (scripts/d1-local.mjs).

import { MODELOS, TIPOS_EVENTO } from './modelos.js';

// Un borrador que quedó con el tipo del grupo y un diseño de otro tipo (Cumpleaños con Cars, Baby Shower con
// Revelación, de antes de que se guardara el cambio de tipo): el tipo propio del diseño
function tipoReal(tipo, modelo) {
  const m = MODELOS.find((x) => x.id === modelo);
  if (!m || m.eventos.includes(tipo)) return tipo;
  const grupo = TIPOS_EVENTO.find((t) => t.id === tipo)?.grupo || tipo;
  return TIPOS_EVENTO.find((t) => (t.id === grupo || t.grupo === grupo) && m.eventos.includes(t.id))?.id || tipo;
}
// README (ronda 180): portugués de Portugal («pt-pt») separado del de Brasil («pt»). Las invitaciones creadas antes, que solo
// podían elegir «pt», se leen con la variante correcta según su país (sin tocar la base: al guardarlas queda «ptRevisado» y
// desde ahí manda lo que elija el cliente).
//   · Idioma principal: Portugal si el evento es en Portugal (zona), si se eligió la bandera de Portugal o, sin zona, si se creó desde Portugal.
//   · Idioma adicional: Portugal si se eligió la bandera de Portugal o, sin bandera, si el evento es en Europa (sus traducciones y bandera van a «pt-pt»).
const ZONA_PT = ['Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira'];
const UE_PT = ['AT', 'BE', 'BG', 'HR', 'CY', 'CZ', 'DK', 'EE', 'FI', 'FR', 'DE', 'GR', 'HU', 'IE', 'IT', 'LV', 'LT', 'LU', 'MT', 'NL', 'PL', 'PT', 'RO', 'SK', 'SI', 'ES', 'SE', 'GB', 'CH', 'AD'];
export function portuguesCorrecto(d, creado) {
  if (!d || d.ptRevisado || String(creado || '') >= '2026-12-17') return d;
  const usa = d.variante === 'pt' || [2, 3, 4].some((n) => d.idiomas?.[`l${n}`] === 'pt');
  if (!usa) return d;
  const zona = d.zonaHoraria || '', bandera = d.idiomas?.banderas?.pt;
  if (d.variante === 'pt' && (ZONA_PT.includes(zona) || bandera === 'pt' || (!zona && d.paisAlta === 'PT'))) d.variante = 'pt-pt';
  const europa = /^Europe\//.test(zona) || ['Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Canary'].includes(zona) || (!zona && UE_PT.includes(d.paisAlta));
  for (const n of [2, 3, 4]) {
    if (d.idiomas?.[`l${n}`] !== 'pt' || !(bandera === 'pt' || (!bandera && europa))) continue;
    d.idiomas[`l${n}`] = 'pt-pt';
    d.idiomas.banderas = { ...(d.idiomas.banderas || {}), 'pt-pt': 'pt' };
    if (d.traducciones?.pt && !d.traducciones['pt-pt']) d.traducciones['pt-pt'] = d.traducciones.pt;
  }
  d.ptRevisado = true;
  return d;
}
const fila = (r) => r && {
  id: r.id, producto: r.producto, tipo: r.estado === 'publicado' ? r.tipo : tipoReal(r.tipo, r.modelo), slug: r.slug, modelo: r.modelo, paquete: r.paquete,
  aMedida: r.a_medida, estado: r.estado, clave: r.clave_panel, empresaId: r.empresa_id,
  datos: portuguesCorrecto(JSON.parse(r.datos || '{}'), r.creado), vence: r.vence,
};

export function almacenD1(env) {
  const db = env.DB;
  return {
    async evento(id) { return fila(await db.prepare('SELECT * FROM eventos WHERE id = ?').bind(id).first()); },
    async eventoPorSlug(tipo, slug) { return fila(await db.prepare('SELECT * FROM eventos WHERE tipo = ? AND slug = ?').bind(tipo, slug).first()); },
    async slugOcupado(tipo, slug, excepto) {
      return !!(await db.prepare('SELECT 1 FROM eventos WHERE tipo = ? AND slug = ? AND id != ?').bind(tipo, slug, excepto || '').first()) || this.linkViejoDeOtro(`/${tipo}/${slug}`, excepto);
    },
    // README (ronda 161): links cortos (amoinvitar.com/<link>): únicos entre todas las invitaciones
    async slugEnUso(slug, excepto) {
      if (await db.prepare('SELECT 1 FROM eventos WHERE slug = ? AND id != ?').bind(slug, excepto || '').first()) return true;
      return this.linkViejoDeOtro(`/${slug}`, excepto);
    },
    // README (ronda 162): links que tuvo una invitación publicada antes de cambiarlo (siguen llevando a ella)
    async linkViejoDeOtro(ruta, excepto) { return !!(await db.prepare('SELECT 1 FROM links_viejos WHERE ruta = ? AND evento_id != ?').bind(ruta, excepto || '').first().catch(() => null)); },
    async guardarLinkViejo(ruta, eventoId) { await db.prepare('INSERT OR REPLACE INTO links_viejos (ruta, evento_id, creado) VALUES (?, ?, ?)').bind(ruta, eventoId, new Date().toISOString()).run(); },
    async eventoDeLinkViejo(ruta) {
      const r = await db.prepare('SELECT evento_id FROM links_viejos WHERE ruta = ?').bind(ruta).first().catch(() => null);
      return r ? this.evento(r.evento_id) : null;
    },
    async eventoCorto(slug) { return fila(await db.prepare("SELECT * FROM eventos WHERE slug = ? AND json_extract(datos, '$.linkCorto') = 1").bind(slug).first()); },
    async guardarEvento(e) {
      // README (ronda 161): toda invitación que se guarda sin estar publicada pasa al link corto (amoinvitar.com/<link>);
      // las publicadas antes de este cambio no tienen la marca y siguen con /<tipo>/<link>
      if (e.estado !== 'publicado' && e.datos && e.datos.linkCorto === undefined) e.datos.linkCorto = true;
      const ahora = new Date().toISOString();
      await db.prepare(`INSERT INTO eventos (id, producto, tipo, slug, modelo, paquete, a_medida, estado, clave_panel, empresa_id, datos, vence, creado, actualizado)
        VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12, ?13, ?13)
        ON CONFLICT(id) DO UPDATE SET producto = ?2, tipo = ?3, a_medida = ?7, slug = ?4, modelo = ?5, paquete = ?6, estado = ?8, datos = ?11, vence = ?12, actualizado = ?13`)
        .bind(e.id, e.producto, e.tipo, e.slug ?? null, e.modelo ?? null, e.paquete, e.aMedida ?? null, e.estado, e.clave, e.empresaId ?? null, JSON.stringify(e.datos), e.vence ?? null, ahora).run();
    },
    async invitados(id) {
      const { results } = await db.prepare('SELECT codigo, nombre, pases, mesa, pin, integrantes, telefono, abierto, ultima, visitas, llego, llegaron, enviado, recordado FROM invitados WHERE evento_id = ? ORDER BY orden').bind(id).all();
      return results;
    },
    async invitado(id, codigo) { return db.prepare('SELECT codigo, nombre, pases, mesa, pin, integrantes, telefono, abierto, ultima, visitas, llego, llegaron, enviado, recordado FROM invitados WHERE evento_id = ? AND codigo = ?').bind(id, codigo).first(); },
    async guardarInvitados(id, lista) {
      await db.batch([
        db.prepare('DELETE FROM invitados WHERE evento_id = ?').bind(id),
        ...lista.map((i, n) => db.prepare(`INSERT INTO invitados (evento_id, codigo, nombre, pases, mesa, pin, orden, integrantes, telefono, abierto, ultima, visitas, llego, llegaron, enviado, recordado)
          VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
          .bind(id, i.codigo, i.nombre, i.pases, i.mesa ?? null, i.pin ?? null, n, i.integrantes || null, i.telefono || null,
            i.abierto ?? null, i.ultima ?? null, Number(i.visitas) || 0, i.llego ?? null, i.llegaron ?? null, i.enviado ?? null, i.recordado ?? null)),
      ]);
    },
    // El invitado abrió su link (no cuenta al dueño mirando)
    async visita(id, codigo) {
      const ahora = new Date().toISOString();
      await db.prepare('UPDATE invitados SET visitas = visitas + 1, ultima = ?3, abierto = COALESCE(abierto, ?3) WHERE evento_id = ?1 AND codigo = ?2').bind(id, codigo, ahora).run();
    },
    // Se le mandó la invitación (o un recordatorio) por WhatsApp desde el panel
    async marcarEnvio(id, codigo, tipo) {
      const col = tipo === 'recordatorio' ? 'recordado' : 'enviado';
      await db.prepare(`UPDATE invitados SET ${col} = ?3 WHERE evento_id = ?1 AND codigo = ?2`).bind(id, codigo, new Date().toISOString()).run();
    },
    // Check-in en la puerta: llegaron N personas (0 = deshacer)
    async llegada(id, codigo, personas) {
      await db.prepare('UPDATE invitados SET llego = ?3, llegaron = ?4 WHERE evento_id = ?1 AND codigo = ?2')
        .bind(id, codigo, personas > 0 ? new Date().toISOString() : null, personas > 0 ? personas : null).run();
    },
    // README (ronda 173): sin lista de invitados, la mesa y la llegada se guardan en la confirmación misma
    async marcarRespuesta(id, rid, cambios) {
      const r = await db.prepare("SELECT datos FROM respuestas WHERE evento_id = ? AND id = ? AND tipo = 'rsvp'").bind(id, Number(rid)).first();
      if (!r) return null;
      const datos = { ...JSON.parse(r.datos), ...cambios };
      for (const k of Object.keys(cambios)) if (cambios[k] == null || cambios[k] === '') delete datos[k];
      await db.prepare('UPDATE respuestas SET datos = ? WHERE evento_id = ? AND id = ?').bind(JSON.stringify(datos), id, Number(rid)).run();
      return datos;
    },
    // Su última respuesta (para mostrársela y que la pueda cambiar)
    async respuestaDe(id, codigo) {
      const r = await db.prepare("SELECT id, datos, creado FROM respuestas WHERE evento_id = ? AND tipo = 'rsvp' AND json_extract(datos, '$.inv') = ? ORDER BY creado DESC LIMIT 1").bind(id, codigo).first();
      return r ? { ...JSON.parse(r.datos), creado: r.creado } : null;
    },
    async guardarRespuesta(id, tipo, datos) {
      const r = await db.prepare('INSERT INTO respuestas (evento_id, tipo, datos, creado) VALUES (?, ?, ?, ?)').bind(id, tipo, JSON.stringify(datos), new Date().toISOString()).run();
      return r?.meta?.last_row_id ?? null; // README (ronda 173): para el pase de entrada sin lista
    },
    async respuesta(id, rid) {
      const r = await db.prepare('SELECT id, tipo, datos, creado FROM respuestas WHERE evento_id = ? AND id = ?').bind(id, Number(rid)).first();
      return r ? { ...r, datos: JSON.parse(r.datos) } : null;
    },
    async respuestas(id) {
      const { results } = await db.prepare('SELECT id, tipo, datos, creado FROM respuestas WHERE evento_id = ? ORDER BY creado DESC').bind(id).all();
      return results.map((r) => ({ ...r, datos: JSON.parse(r.datos) }));
    },
    async borrarRespuesta(id, rid) {
      await db.prepare('DELETE FROM respuestas WHERE evento_id = ? AND id = ?').bind(id, Number(rid)).run();
    },
    async empresa(id) {
      const r = id && await db.prepare('SELECT * FROM empresas WHERE id = ?').bind(id).first();
      return r && { ...r, marca: JSON.parse(r.marca || '{}') };
    },
    // Quién puede editar cada evento
    async darAcceso(eventoId, usuarioId, rol = 'cliente') {
      await db.prepare('INSERT INTO accesos_evento (evento_id, usuario_id, rol) VALUES (?, ?, ?) ON CONFLICT DO NOTHING').bind(eventoId, usuarioId, rol).run();
    },
    async accesos(eventoId) {
      const { results } = await db.prepare('SELECT u.id, u.email, u.nombre, a.rol FROM accesos_evento a JOIN usuarios u ON u.id = a.usuario_id WHERE a.evento_id = ? ORDER BY a.rowid').bind(eventoId).all();
      return results;
    },
    async quitarAcceso(eventoId, usuarioId) {
      await db.prepare("DELETE FROM accesos_evento WHERE evento_id = ? AND usuario_id = ? AND rol <> 'cliente'").bind(eventoId, usuarioId).run();
    },
    async sinCliente(eventoId) {
      return !(await db.prepare("SELECT 1 FROM accesos_evento WHERE evento_id = ? AND rol = 'cliente'").bind(eventoId).first());
    },
    // README (ronda 30): el cliente borra su invitación o borrador: se va todo (respuestas, invitados, accesos y
    // fotos). Los pedidos y facturas quedan (son registros contables)
    async eliminarEvento(id) {
      await db.batch([
        db.prepare('DELETE FROM respuestas WHERE evento_id = ?').bind(id),
        db.prepare('DELETE FROM invitados WHERE evento_id = ?').bind(id),
        db.prepare('DELETE FROM accesos_evento WHERE evento_id = ?').bind(id),
        db.prepare('DELETE FROM eventos WHERE id = ?').bind(id),
      ]);
      // README (ronda 181): todo lo demás del evento (regalos avisados, votos de canciones, pedidos de cambio, links viejos,
      // mails a los invitados y sus datos sueltos en app_state). Cada uno aparte: una tabla que todavía no existe no frena el resto.
      for (const sql of ['DELETE FROM regalos_hechos WHERE evento_id = ?', 'DELETE FROM canciones_votos WHERE evento_id = ?',
        'DELETE FROM pedidos_cambio WHERE evento_id = ?', 'DELETE FROM links_viejos WHERE evento_id = ?', 'DELETE FROM envios WHERE evento_id = ?']) {
        try { await db.prepare(sql).bind(id).run(); } catch { /* tabla sin crear */ }
      }
      try {
        await db.prepare('DELETE FROM app_state WHERE key IN (?, ?, ?, ?, ?, ?)')
          .bind(`contacto:${id}`, `idiomacli:${id}`, `mailborrador:${id}`, `ingreso:${id}`, `mesa:${id}`, `mesas:${id}`).run();
      } catch { /* nada */ }
      // Archivos: las fotos del evento y su diseño propio (también el de su Save The Date web a medida)
      for (const prefix of [`eventos/${id}/`, `propio/${id}/`, `propio/${id}std/`]) {
        try {
          let cursor;
          do {
            const l = await env.MEDIA.list({ prefix, cursor });
            if (l.objects.length) await env.MEDIA.delete(l.objects.map((o) => o.key));
            cursor = l.truncated ? l.cursor : null;
          } while (cursor);
        } catch { /* sin archivos o sin listado (local) */ }
      }
    },
    async rolDe(eventoId, usuarioId) {
      return (await db.prepare('SELECT rol FROM accesos_evento WHERE evento_id = ? AND usuario_id = ?').bind(eventoId, usuarioId).first())?.rol || null;
    },
    async tieneAcceso(eventoId, usuarioId) {
      return !!(usuarioId && await db.prepare('SELECT 1 FROM accesos_evento WHERE evento_id = ? AND usuario_id = ?').bind(eventoId, usuarioId).first());
    },
    async eventosDe(usuarioId) {
      const { results } = await db.prepare(`SELECT e.* FROM eventos e JOIN accesos_evento a ON a.evento_id = e.id
        WHERE a.usuario_id = ? ORDER BY e.actualizado DESC`).bind(usuarioId).all();
      return results.map(fila);
    },
    async subir(clave, cuerpo, tipo) { await env.MEDIA.put(clave, cuerpo, { httpMetadata: { contentType: tipo, cacheControl: 'public, max-age=31536000, immutable' } }); },
    async archivo(clave) {
      const o = await env.MEDIA.get(clave);
      return o && { cuerpo: o.body, tipo: o.httpMetadata?.contentType || 'application/octet-stream' };
    },
  };
}
