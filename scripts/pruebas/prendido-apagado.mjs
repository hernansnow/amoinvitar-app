// README (ronda 172) · Uso: BASE=/ruta/prueba.db npm run local (en otra terminal, con la misma BASE) y después
// BASE=/ruta/prueba.db node scripts/pruebas/prendido-apagado.mjs [modelo]. Sin avisos = todo bien.
// Prueba de secciones: para cada modelo × tipo × plan, todas prendidas (con marcadores en cada texto, botón y foto) y
// después cada sección apagada de a una. Lo que es de la sección tiene que desaparecer; lo de las demás, quedarse.
import { DatabaseSync } from 'node:sqlite';
import fs from 'fs';
import { MODELOS, conEvento } from '../../src/modelos.js';
const B = process.env.URL_LOCAL || 'http://localhost:8787';
const db = new DatabaseSync(process.env.BASE);
const R = new URL('../../public/modelos/', import.meta.url).pathname;
// prefijo del texto → sección
const SEC = { hashtag: 'instagram', album: 'album', dress: 'dresscode', dresscode: 'dresscode', hospedaje: 'hospedaje', bus: 'bus', canciones: 'canciones', rsvp: 'rsvp',
  regalos: 'regalos', itinerario: 'itinerario', testigos: 'testigos', redes: 'redes', playlist: 'playlist', historia: 'historia' };
const PERD = { rsvp: 'rsvp', dresscode: 'dresscode', hospedaje: 'hospedaje', bus: 'bus', itinerario: 'itinerario', album: 'album', instagram: 'instagram', hashtag: 'instagram', canciones: 'canciones', regalos: 'regalos', testigos: 'testigos', galeria: 'galeria', historia: 'historia', playlist: 'playlist' };
const secDe = (k) => { const [a, b] = k.split('.'); if (a === 'perdiste') return PERD[b] || null; if (k === 'historia.bienvenida' || a === 'bienvenida') return null; return SEC[a] || null; };
const marca = (k) => `ZQ${k.replace(/[^a-zA-Z0-9]/g, '_')}QZ`;
const FOTOS = { hotel: 'hospedaje', testigo: 'testigos', zqreg: 'regalos', zqhash: 'instagram', 'zqfotoinstagram': 'instagram', 'zqfotoalbum': 'instagram', 'zqfotorsvp': 'rsvp', 'zqfotohistoria': 'historia', 'zqmusica': 'musica' };
const soloModelo = process.argv[2];
const salida = []; const log = (x) => { salida.push(x); console.log(x); };
for (const mod of MODELOS.filter((x) => !x.std && !x.kit && !x.simple && (!soloModelo || x.id === soloModelo))) {
  const mj0 = JSON.parse(fs.readFileSync(R + mod.id + '/modelo.json', 'utf8'));
  // todas las claves de texto de las plantillas del modelo
  const claves = new Set();
  for (const f of fs.readdirSync(R + mod.id).filter((x) => /^index.*\.html$/.test(x))) for (const m of fs.readFileSync(R + mod.id + '/' + f, 'utf8').matchAll(/data-t(?:-html)?="([a-zA-Z0-9.]+)"/g)) claves.add(m[1]);
  const textos = Object.fromEntries([...claves].filter((k) => secDe(k)).map((k) => [k, marca(k)]));
  for (const tipo of mod.eventos) {
    const mj = conEvento(structuredClone(mj0), tipo);
    for (const paq of ['basic', 'premium', 'deluxe']) {
      const secs = mj.paquetes?.[paq]?.secciones || [];
      if (!secs.length) continue;
      const r = await fetch(B + '/api/tienda/empezar', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ tipo, modelo: mod.id, nombres: { a: 'Ana', b: tipo === 'boda' ? 'Leo' : '' }, fecha: '2027-09-12' }) }).then((x) => x.json()).catch(() => null);
      if (!r?.panel) { log(`${mod.id}/${tipo}/${paq}: no se pudo crear`); continue; }
      const id = new URL(B + r.panel).pathname.split('/').pop(), slug = `p-${id.replace(/_/g, "-")}`;
      const datos0 = JSON.parse(db.prepare('SELECT datos FROM eventos WHERE id = ?').get(id).datos);
      const base = { ...datos0, variante: 'es', textos: { ...(datos0.textos || {}), ...textos },
        fotos: { ...(datos0.fotos || {}), instagram: '/media/zqfotoinstagram.jpg', album: '/media/zqfotoalbum.jpg', rsvp: '/media/zqfotorsvp.jpg', historia: '/media/zqfotohistoria.jpg' },
        musica: { archivo: '/media/zqmusica.mp3' }, historia: { texto: 'ZQhistoria_textoQZ' }, album: { hashtag: '#ZQHASH' },
        hospedaje: { texto: 'ZQhospedaje_textoQZ', items: [{ nombre: 'Hotel ZQ' }] }, testigos: [{ nombre: 'Testigo ZQ', rol: 'Padrino' }],
        regalos: { cuentasOn: true, cuentas: [{ etiqueta: 'Alias', dato: 'ZQREG' }] }, redes: { instagram: 'https://instagram.com/zq' } };
      const armar = async (secciones) => {
        db.prepare("UPDATE eventos SET estado = 'publicado', slug = ?, paquete = ?, datos = ? WHERE id = ?").run(slug, paq, JSON.stringify({ ...base, secciones }), id);
        const h = await fetch(`${B}/${tipo}/${slug}`).then((x) => x.text());
        const vistos = new Set([...h.matchAll(/ZQ([a-zA-Z0-9_]+)QZ/g)].map((m) => m[1]));
        for (const f of Object.keys(FOTOS)) if (h.includes(f)) vistos.add('#' + f);
        for (const [txt, k] of [['Hotel ZQ', 'hotel'], ['Testigo ZQ', 'testigo'], ['ZQREG', 'zqreg'], ['ZQHASH', 'zqhash']]) if (h.includes(txt)) vistos.add('#' + k);
        return vistos;
      };
      const todas = Object.fromEntries(secs.map((s) => [s, s !== 'album']));
      const on = await armar(todas);
      const DATOS = { historia_texto: 'historia', hospedaje_texto: 'hospedaje' };
      const secDeMarca = (m) => (m.startsWith('#') ? FOTOS[m.slice(1)] : DATOS[m] || secDe(Object.keys(textos).find((k) => marca(k) === `ZQ${m}QZ`) || ''));
      // Prendida: cada sección del plan tiene que mostrar algo (salvo las que no tienen textos en la plantilla)
      for (const s of secs.filter((x) => x !== 'album' && !['galeria', 'estilos', 'playlist', 'musica', 'redes'].includes(x))) {
        if (![...on].some((m) => secDeMarca(m) === s)) log(`${mod.id}/${tipo}/${paq}: «${s}» prendida y no se ve nada`);
      }
      for (const s of secs) {
        const apag = s === 'album' ? null : { ...todas, [s]: false };
        if (!apag) continue;
        const off = await armar(apag);
        const quedaron = [...on].filter((m) => off.has(m) && secDeMarca(m) === s);
        const sobra = [...on].filter((m) => !off.has(m) && secDeMarca(m) !== s && !(s === 'dresscode' && secDeMarca(m) === 'estilos') && !(s === 'canciones' && secDeMarca(m) === 'playlist'));
        if (quedaron.length) log(`${mod.id}/${tipo}/${paq}: «${s}» apagada y siguen: ${quedaron.join(', ')}`);
        if (sobra.length) log(`${mod.id}/${tipo}/${paq}: «${s}» apagada y también se fueron: ${sobra.join(', ')}`);
      }
      // Álbum QR (Deluxe): prendido (Instagram se apaga solo) muestra lo suyo
      if (secs.includes('album')) {
        const alb = await armar({ ...todas, album: true, instagram: false });
        if (![...alb].some((m) => /^album_/.test(m))) log(`${mod.id}/${tipo}/${paq}: «album» prendido y no se ve nada`);
        const off = await armar({ ...todas, album: false, instagram: false });
        const q = [...off].filter((m) => /^album_|^hashtag_|zqfoto(album|instagram)/.test(m.replace('#', '')));
        if (q.length) log(`${mod.id}/${tipo}/${paq}: «album» e «instagram» apagados y siguen: ${q.join(', ')}`);
      }
    }
  }

}

console.log('FIN', salida.length);
