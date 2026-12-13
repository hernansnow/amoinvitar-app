// README (ronda 172) · Uso: node scripts/pruebas/marcas-secciones.mjs  (sin servidor). Avisa lo que queda fuera de la marca de su sección.
// Revisión de marcas: cada elemento de una sección tiene que estar dentro de su marca (data-seccion o la condición equivalente)
import { parseDocument, DomUtils } from 'htmlparser2';
import fs from 'fs'; import path from 'path';
const R = new URL('../../public/modelos/', import.meta.url).pathname;
// prefijo → lo que lo prende: secciones (data-seccion) o condiciones (data-si)
const REQ = {
  hashtag: { sec: ['instagram', 'album'] }, album: { sec: ['album', 'instagram'] }, dress: { sec: ['dresscode', 'estilos'] }, dresscode: { sec: ['dresscode', 'estilos'] },
  hospedaje: { sec: ['hospedaje'] }, bus: { sec: ['bus'] }, canciones: { sec: ['canciones'] }, rsvp: { sec: ['rsvp'] }, regalos: { sec: ['regalos'] },
  itinerario: { sec: ['itinerario'] }, testigos: { sec: ['testigos'] }, redes: { sec: ['redes'] }, playlist: { sec: ['playlist'] },
  historia: { si: ['historia.activa', 'historia.conTitulo'] }, musica: { si: ['musica.archivo', 'bienvenidaModal.activa'], no: [] },
  'fotos.instagram': { sec: ['instagram', 'album'] }, 'fotos.album': { sec: ['album', 'instagram'] }, 'fotos.rsvp': { sec: ['rsvp'] }, 'fotos.historia': { si: ['historia.activa', 'fotos.historia'] },
};
const PERDISTE = { rsvp: 'rsvp', dresscode: 'dresscode', hospedaje: 'hospedaje', bus: 'bus', itinerario: 'itinerario', album: 'album', instagram: 'instagram', hashtag: 'instagram', canciones: 'canciones', regalos: 'regalos', testigos: 'testigos', galeria: 'galeria', historia: null, playlist: 'playlist' };
const anc = (n) => { const a = []; for (let x = n; x; x = x.parent) a.push(x); return a; };
const claves = (e) => { const a = e.attribs || {}; return [a['data-t'], a['data-t-html'], a['data-campo'], a['data-campo-html'], a['data-si'], ...(a['data-attr'] || '').split(';').map((x) => x.split(':').slice(2).join(':'))].filter(Boolean).map((x) => x.trim()); };
const reqDe = (k) => REQ[k.split('.').slice(0, 2).join('.')] || REQ[k.split('.')[0]];
const res = []; const modelos = new Set();
for (const m of fs.readdirSync(R).sort()) {
  const dir = path.join(R, m); if (!fs.statSync(dir).isDirectory()) continue;
  for (const f of fs.readdirSync(dir).filter((x) => /^index.*\.html$/.test(x)).sort()) {
    const doc = parseDocument(fs.readFileSync(path.join(dir, f), 'utf8'), { withStartIndices: true });
    for (const e of DomUtils.findAll((x) => !!x.attribs, doc.children)) {
      for (const k of claves(e)) {
        // Ya revisados y bien: la bienvenida es lo que va con la historia apagada; el pie la reemplaza (Rouge); el contenedor del link
        // del hashtag solo envuelve Instagram (BYN); en los diseños simples la confirmación no se apaga
        if (k === 'historia.bienvenida' || (k === 'historia.texto' && anc(e).some((x) => x.attribs?.['data-si'] === 'pie.mostrar'))
          || (k === 'hashtag.link' && DomUtils.findOne((x) => x.attribs?.['data-seccion'] === 'instagram', e.children)) || (['civil', 'compromiso', 'party', 'pedida'].includes(m) && k.startsWith('rsvp.'))) continue;
        let req = reqDe(k);
        if (k.startsWith('perdiste.')) { const s = PERDISTE[k.split('.')[1]]; req = s ? { sec: [s] } : (k.split('.')[1] === 'historia' ? { si: ['historia.activa'] } : null); }
        if (!req) continue;
        const cad = anc(e);
        const ok = cad.some((x) => (req.sec || []).includes(x.attribs?.['data-seccion']) || (req.si || []).includes(x.attribs?.['data-si']));
        if (ok) continue;
        // ¿dentro de un componente o un modal? (se arman o se abren solo desde su sección)
        const modal = cad.some((x) => x.attribs?.['data-componente'] || /\bmodal\b|animated-modal|fancybox/.test(x.attribs?.class || '') || (x.attribs?.style || '').includes('display: none') || (x.attribs?.style || '').includes('display:none'));
        res.push({ m, f, k, tag: e.name, modal, linea: fs.readFileSync(path.join(dir, f), 'utf8').slice(0, e.startIndex).split('\n').length });
        modelos.add(m);
      }
    }
  }
}
const fuera = res.filter((r) => !r.modal), modal = res.filter((r) => r.modal);
console.log('fuera de su marca:', fuera.length, '· en modales/componentes:', modal.length);
const porClave = {}; for (const r of fuera) { const c = r.k.split('.').slice(0, 2).join('.'); porClave[c] = porClave[c] || new Set(); porClave[c].add(r.m); }
for (const [c, s] of Object.entries(porClave).sort()) console.log(c.padEnd(28), [...s].join(' '));

