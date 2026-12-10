// README (ronda 169) · Sugerir canciones con buscador (public/comun/js/canciones.js en la invitación).
//   GET  /api/canciones/buscar?q=            hasta 5 canciones (Deezer; si no responde, iTunes). Sin claves ni registros.
//                                            Cada búsqueda queda 3 días en la caché de Cloudflare: si 15 invitados buscan
//                                            «Dancing Queen», se consulta una sola vez.
//   GET  /api/canciones/<evento>?v=<votante> las pedidas (agrupadas por canción), con sus votos y si este invitado ya votó
//   POST /api/canciones/<evento>             { accion: 'sugerir', cancion: { titulo, artista, tapa }, nombre, votante }
//                                            { accion: 'votar', clave, votante, on }
// Las sugerencias se guardan en respuestas (tipo 'cancion', como antes: el panel y el Excel las siguen leyendo) y los votos
// en canciones_votos. Una canción que ya estaba pedida no se repite: suma el voto de quien la pidió.
import { almacenD1 } from '../almacen.js';
import { puedeVer } from '../acceso.js';
import { enPrueba } from '../lib/pruebas.js';
import { claveCancion, claveTexto, cancionesCerradas } from '../lib/canciones.js';

const json = (d, status = 200, extra = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const txt = (v, max) => String(v ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const VOTANTE = /^[\w-]{6,40}$/;
const TAPA = /^https:\/\/[\w.-]+\.(dzcdn\.net|deezer\.com|mzstatic\.com)\//;

// ── Búsqueda ──────────────────────────────────────────────────────────
async function deDeezer(q) {
  const r = await fetch(`https://api.deezer.com/search/track?q=${encodeURIComponent(q)}&limit=10`, { headers: { accept: 'application/json' } });
  if (!r.ok) throw new Error(`deezer ${r.status}`);
  const d = await r.json();
  if (d.error) throw new Error('deezer');
  return (d.data || []).map((x) => ({ titulo: x.title || x.title_short, artista: x.artist?.name, tapa: x.album?.cover_small || '' }));
}
async function deItunes(q, pais) {
  const r = await fetch(`https://itunes.apple.com/search?term=${encodeURIComponent(q)}&entity=song&limit=10&country=${pais}`);
  if (!r.ok) throw new Error(`itunes ${r.status}`);
  const d = await r.json();
  return (d.results || []).map((x) => ({ titulo: x.trackName, artista: x.artistName, tapa: x.artworkUrl60 || '' }));
}
// En la compu (sin salida a esas APIs): una lista de muestra para probar
const MUESTRA = [['Dancing Queen', 'ABBA'], ["Don't Stop Me Now", 'Queen'], ['Bohemian Rhapsody', 'Queen'], ['Uptown Funk', 'Mark Ronson, Bruno Mars'], ['September', 'Earth, Wind & Fire'],
  ['Bailando', 'Enrique Iglesias'], ['Vivir Mi Vida', 'Marc Anthony'], ['I Gotta Feeling', 'Black Eyed Peas'], ['Shut Up and Dance', 'WALK THE MOON'], ['La Bicicleta', 'Carlos Vives, Shakira'],
  ['Mi Enfermedad', 'Fabiana Cantilo'], ['Tusa', 'KAROL G, Nicki Minaj'], ['Livin\' la Vida Loca', 'Ricky Martin'], ['Despacito', 'Luis Fonsi, Daddy Yankee'], ['Perfect', 'Ed Sheeran']];
const deMuestra = (q) => { const n = q.toLowerCase(); return MUESTRA.filter(([t, a]) => `${t} ${a}`.toLowerCase().includes(n)).map(([titulo, artista]) => ({ titulo, artista, tapa: '' })); };

export async function buscar(env, request, url, ctx) {
  const q = txt(url.searchParams.get('q'), 60);
  if (q.length < 2) return json({ resultados: [] });
  const pais = /^[A-Z]{2}$/.test(request.cf?.country || '') ? request.cf.country : 'US';
  const clave = new URL(`https://cache.amoinvitar.com/canciones?q=${encodeURIComponent(q.toLowerCase())}&p=${pais}`);
  const cache = typeof caches !== 'undefined' ? caches.default : null;
  const guardada = cache && await cache.match(clave).catch(() => null);
  if (guardada) return new Response(guardada.body, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600', 'x-cache': 'HIT' } });
  let lista = [];
  try { lista = await deDeezer(q); } catch (e) { console.error('[canciones]', e.message); }
  if (!lista.length) { try { lista = await deItunes(q, pais.toLowerCase()); } catch (e) { console.error('[canciones]', e.message); } }
  if (!lista.length && env.MODO_LOCAL) lista = deMuestra(q);
  // Sin repetir la misma canción (versiones remasterizadas, en vivo de igual nombre…)
  const vistas = new Set(), resultados = [];
  for (const x of lista) {
    if (!x.titulo || !x.artista) continue;
    const k = claveCancion(x.titulo, x.artista);
    if (vistas.has(k)) continue;
    vistas.add(k); resultados.push({ titulo: txt(x.titulo, 120), artista: txt(x.artista, 120), tapa: TAPA.test(x.tapa) ? x.tapa : '', clave: k });
    if (resultados.length === 5) break;
  }
  const cuerpo = JSON.stringify({ resultados });
  if (cache && resultados.length) ctx?.waitUntil?.(cache.put(clave, new Response(cuerpo, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=259200' } })).catch(() => {}));
  return new Response(cuerpo, { headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'public, max-age=3600' } });
}

// ── Lista de un evento ───────────────────────────────────────────────
// Agrupa las sugerencias por canción: quién la pidió primero, cuántos votos tiene y si este votante ya la votó
export async function listaCanciones(env, eventoId, votante = '') {
  const almacen = almacenD1(env);
  const respuestas = (await almacen.respuestas(eventoId)).filter((r) => r.tipo === 'cancion').sort((a, b) => String(a.creado).localeCompare(String(b.creado)));
  const grupos = new Map();
  for (const r of respuestas) {
    const d = r.datos || {};
    const clave = d.clave || claveTexto(d.cancion);
    if (!grupos.has(clave)) grupos.set(clave, { clave, titulo: d.titulo || d.cancion || '', artista: d.artista || '', tapa: d.tapa || '', pidio: d.nombre || '', pedidos: 0, votos: 0, mio: false, creado: r.creado });
    grupos.get(clave).pedidos++;
  }
  const { results } = await env.DB.prepare('SELECT clave, COUNT(*) AS n, SUM(CASE WHEN votante = ? THEN 1 ELSE 0 END) AS mio FROM canciones_votos WHERE evento_id = ? GROUP BY clave').bind(votante || '-', eventoId).all();
  for (const v of results || []) { const g = grupos.get(v.clave); if (g) { g.votos = v.n; g.mio = v.mio > 0; } }
  return [...grupos.values()].map((g) => ({ ...g, votos: Math.max(g.votos, 1) }))
    .sort((a, b) => b.votos - a.votos || b.pedidos - a.pedidos || String(a.creado).localeCompare(String(b.creado)));
}

// Guardar una sugerencia (también la que llega con la confirmación de asistencia)
export async function guardarCancion(env, ev, { titulo, artista, tapa, nombre, inv, votante, prueba }) {
  titulo = txt(titulo, 120); artista = txt(artista, 120);
  if (!titulo) return { error: 'vacia' };
  const clave = claveCancion(titulo, artista);
  const quien = inv || votante || '';
  const ya = (await almacenD1(env).respuestas(ev.id)).some((r) => r.tipo === 'cancion' && (r.datos?.clave || claveTexto(r.datos?.cancion)) === clave);
  if (!ya) {
    await almacenD1(env).guardarRespuesta(ev.id, 'cancion', { cancion: artista ? `${titulo} — ${artista}` : titulo, titulo, artista, tapa: TAPA.test(tapa || '') ? tapa : '', clave,
      nombre: txt(nombre, 80), ...(inv ? { inv } : {}), ...(prueba ? { prueba: '1' } : {}) });
  }
  if (quien) await env.DB.prepare('INSERT OR IGNORE INTO canciones_votos (evento_id, clave, votante, creado) VALUES (?, ?, ?, ?)').bind(ev.id, clave, quien, new Date().toISOString()).run();
  return { ok: true, ya, clave };
}

// Se puede guardar: publicada, o la invitación de prueba del dueño (enPrueba) también en borrador
async function permiso(env, request, ev, secreto) {
  // La vista previa del borrador (panel) no lleva la cookie de acceso: en la invitación de prueba se acepta igual
  if (ev.estado !== 'publicado' && enPrueba(ev.id, 'canciones')) return { ver: { ok: true, codigo: null, dueno: true } };
  const ver = await puedeVer({ ev, request, secreto });
  if (!ver.ok) return { error: json({ error: 'acceso' }, 403) };
  if (ev.estado !== 'publicado' && !enPrueba(ev.id, 'canciones')) return { prueba: true, ver };
  return { ver };
}

export async function apiCanciones(env, request, url, eventoId, { secreto }) {
  const ev = await almacenD1(env).evento(String(eventoId || '').slice(0, 40));
  if (!ev) return json({ error: 'no encontrado' }, 404);
  if (request.method === 'GET') {
    const votante = VOTANTE.test(url.searchParams.get('v') || '') ? url.searchParams.get('v') : '';
    const lista = ev.datos.canciones?.mostrar === false ? [] : await listaCanciones(env, ev.id, votante);
    return json({ lista: lista.map(({ creado, pedidos, ...x }) => x), total: lista.length, cerrado: cancionesCerradas(ev.datos) });
  }
  if (request.method !== 'POST') return json({ error: 'no encontrado' }, 404);
  const p = await permiso(env, request, ev, secreto);
  if (p.error) return p.error;
  if (p.prueba) return json({ ok: true, prueba: true });
  if (cancionesCerradas(ev.datos)) return json({ error: 'cerrado' }, 409);
  const b = await request.json().catch(() => ({}));
  const votante = p.ver.codigo || (VOTANTE.test(b.votante || '') ? b.votante : '');
  if (b.accion === 'votar') {
    if (ev.datos.canciones?.votos === false) return json({ error: 'sin votos' }, 409);
    const clave = txt(b.clave, 160);
    if (!votante || !clave) return json({ error: 'datos' }, 400);
    const existe = (await almacenD1(env).respuestas(ev.id)).some((r) => r.tipo === 'cancion' && (r.datos?.clave || claveTexto(r.datos?.cancion)) === clave);
    if (!existe) return json({ error: 'no encontrada' }, 404);
    if (b.on === false) await env.DB.prepare('DELETE FROM canciones_votos WHERE evento_id = ? AND clave = ? AND votante = ?').bind(ev.id, clave, votante).run();
    else await env.DB.prepare('INSERT OR IGNORE INTO canciones_votos (evento_id, clave, votante, creado) VALUES (?, ?, ?, ?)').bind(ev.id, clave, votante, new Date().toISOString()).run();
    return json({ ok: true });
  }
  // Sugerir (tope: 200 por día por evento, contra abusos)
  const hoy = (await almacenD1(env).respuestas(ev.id)).filter((r) => r.tipo === 'cancion' && r.creado > new Date(Date.now() - 86400000).toISOString()).length;
  if (hoy >= 200) return json({ error: 'limite' }, 429);
  const c = b.cancion || {};
  const nombre = p.ver.codigo ? (await almacenD1(env).invitado(ev.id, p.ver.codigo).catch(() => null))?.nombre || b.nombre : b.nombre;
  const r = await guardarCancion(env, ev, { titulo: c.titulo, artista: c.artista, tapa: c.tapa, nombre, inv: p.ver.codigo, votante, prueba: p.ver.dueno });
  if (r.error) return json({ error: r.error }, 400);
  return json(r);
}
