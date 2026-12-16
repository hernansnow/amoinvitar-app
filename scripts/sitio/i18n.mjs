// README (ronda 40/42) · Traducción de las páginas de la web nueva (inglés, portugués, francés, italiano, alemán, neerlandés).
// El español es la fuente: scripts/sitio/i18n/fuente.json guarda los textos (en orden) y scripts/sitio/i18n/<idioma>.json trae
// la traducción por número ("12": "…"). Lo que no tiene traducción queda en español.
// Portugal (pt-pt) sale del portugués de Brasil con las palabras de allá (aPortugal); si existe i18n/pt-pt.json, lo pisa.
// Cuando se cambia un texto en español, corre `npm run sitio:i18n` para ver qué quedó sin traducir.
import { readFileSync, existsSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const AQUI = dirname(fileURLToPath(import.meta.url));
const fuente = JSON.parse(readFileSync(join(AQUI, 'i18n/fuente.json'), 'utf8'));
// clave de la web → archivo de traducción
export const ARCHIVO = { en: 'en', 'en-gb': 'en', 'pt-br': 'pt', 'pt-pt': 'pt', fr: 'fr', it: 'it', de: 'de', nl: 'nl' };
export const IDIOMAS = Object.keys(ARCHIVO).filter((l) => existsSync(join(AQUI, `i18n/${ARCHIVO[l]}.json`)));
const norm = (t) => t.replace(/\s+/g, ' ').trim();
const leer = (f) => (existsSync(join(AQUI, f)) ? JSON.parse(readFileSync(join(AQUI, f), 'utf8')) : {});

// README (ronda 180): la conversión a portugués de Portugal vive en src/lib/portugal.js (la usan también las invitaciones y los mails)
import { aPortugal, aTu } from '../../src/lib/portugal.js';
export { aPortugal, aTu };

// README (ronda 44): inglés británico (Reino Unido, Irlanda, Australia, Nueva Zelanda) a partir del inglés: ortografía y palabras
const GB = { color: 'colour', colors: 'colours', colored: 'coloured', colorful: 'colourful', favorite: 'favourite', favorites: 'favourites', favor: 'favour',
  honor: 'honour', honored: 'honoured', behavior: 'behaviour', center: 'centre', centers: 'centres', centered: 'centred', gray: 'grey', catalog: 'catalogue',
  catalogs: 'catalogues', jewelry: 'jewellery', traveling: 'travelling', traveler: 'traveller', travelers: 'travellers', canceled: 'cancelled', canceling: 'cancelling',
  labeled: 'labelled', modeling: 'modelling', 'cell phone': 'mobile', 'cell phones': 'mobiles', cellphone: 'mobile', cellphones: 'mobiles', mom: 'mum', moms: 'mums',
  'zip code': 'postcode', 'check out': 'check out', license: 'licence', 'math': 'maths', fulfill: 'fulfil', enrollment: 'enrolment' };
const RE_GB = new RegExp(`(?<![\\p{L}])(${Object.keys(GB).sort((a, b) => b.length - a.length).join('|')})(?![\\p{L}])`, 'giu');
// -ize / -ization → -ise / -isation (customize, personalize, organize, realize, recognize, apologize, memorize, finalize, optimize, prioritize…)
const RE_IZE = /(?<![\p{L}])(custom|personal|organ|real|recogn|apolog|memor|final|optim|priorit|synchron|summar|categor|author|util|minim|maxim|special|visual|emphas|characteri)(iz)(e|es|ed|ing|ation|ations|er|ers)(?![\p{L}])/giu;
export function aBritanico(t) {
  return String(t)
    .replace(RE_GB, (m) => { const n = GB[m.toLowerCase()]; return m[0] !== m[0].toLowerCase() ? n[0].toUpperCase() + n.slice(1) : n; })
    .replace(RE_IZE, (m, a, z, b) => a + (z === 'IZ' ? 'IS' : 'is') + b)
    .replace(/(?<![\p{L}])(analy)z(e|es|ed|ing)(?![\p{L}])/giu, '$1s$2');
}

export function cargaMapa(clave) {
  const tr = leer(`i18n/${ARCHIVO[clave]}.json`);
  const propio = clave === 'pt-pt' ? leer('i18n/pt-pt.json') : {};
  const m = new Map();
  for (const [i, v0] of Object.entries(tr)) {
    if (fuente[i] == null || !v0) continue;
    const v = propio[i] || (clave === 'pt-pt' ? aPortugal(v0) : clave === 'en-gb' ? aBritanico(v0) : v0);
    m.set(fuente[i], v);
  }
  return m;
}

const ATRIB = /\b(alt|title|placeholder|aria-label)="([^"]*)"/g;
const ESC = (t) => String(t).replace(/&/g, '&amp;').replace(/"/g, '&quot;');
export function traducir(html, mapa, lang) {
  const trozos = html.split(/(<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>|<figure class="opinion">[\s\S]*?<\/figure>|<[^>]+>)/);
  const out = trozos.map((x, i) => {
    if (i % 2 === 0) {
      const t = norm(x);
      if (!t || !mapa.has(t)) return x;
      return x.replace(/^(\s*)[\s\S]*?(\s*)$/, (m, a, b) => a + mapa.get(t) + b);
    }
    if (/^<script/.test(x) && /application\/ld\+json/.test(x)) return x.replace(/"((?:[^"\\]|\\.)*)"/g, (m, v) => { const s = norm(JSON.parse(m)); return mapa.has(s) ? JSON.stringify(mapa.get(s)) : m; });
    if (/^<(script|style|figure)/.test(x)) return x;
    // <title> y <meta content> también se traducen
    return x.replace(ATRIB, (m, a, v) => (mapa.has(v.trim()) ? `${a}="${ESC(mapa.get(v.trim()))}"` : m))
      .replace(/\b(content)="([^"]*)"/, (m, a, v) => (mapa.has(v.trim()) ? `${a}="${ESC(mapa.get(v.trim()))}"` : m));
  }).join('');
  return out.replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
}

// Textos de las páginas generadas que no tienen traducción todavía (para completar los archivos de idioma)
export function sinTraducir(paginas, mapa) {
  const f = new Set();
  for (const h of paginas) {
    const limpio = h.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<figure class="opinion">[\s\S]*?<\/figure>/g, '');
    for (const m of limpio.matchAll(/>([^<>]+)</g)) { const t = norm(m[1]); if (t.length > 1 && /[A-Za-zÁÉÍÓÚáéíóúñ]/.test(t) && !mapa.has(t)) f.add(t); }
  }
  return [...f];
}
