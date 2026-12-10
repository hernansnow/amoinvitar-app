// README (ronda 169): canciones sugeridas. Clave de cada canción y plazo para pedirlas (lo usan el motor y la API).
import { enPrueba } from './pruebas.js';
// Buscador, votos y «Las más pedidas»: las invitaciones con las reglas de la ronda 169 (nuevas y borradores sin activar) y las
// que estén en prueba. Las activadas antes siguen con la ventana «Sugerir canción» de siempre.
export const conBuscador = (id, datos) => enPrueba(id, 'canciones') || Number(datos?.reglas || 0) >= 169;
const sinMarcas = (s) => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
// «Bohemian Rhapsody - Remastered 2011» y «Bohemian Rhapsody» son la misma: sin lo que va entre paréntesis o después de « - »
export const normTitulo = (s) => sinMarcas(s).replace(/\s*[([].*?[)\]]/g, '').replace(/\s+-\s+.*$/, '').replace(/[^a-z0-9]+/g, ' ').trim();
export const normArtista = (s) => sinMarcas(s).split(/,|&| feat\.? | ft\.? | y | and /)[0].replace(/[^a-z0-9]+/g, ' ').trim();
export const claveCancion = (titulo, artista) => `${normArtista(artista)}|${normTitulo(titulo)}`.slice(0, 160);
// Las sugerencias viejas (texto libre): una clave con el texto
export const claveTexto = (txt) => `txt|${sinMarcas(txt).replace(/[^a-z0-9]+/g, ' ').trim()}`.slice(0, 160);

export const PLAZOS = ['evento', '1', '3', '7'];
// Último día para pedir canciones (AAAA-MM-DD, en la zona del evento) o '' si no hay fecha
export function cierreCanciones(datos) {
  // La fecha más tardía entre ceremonia y celebración (si una quedó mal cargada, no cierra antes de tiempo)
  const dia = [datos?.celebracion?.inicio, datos?.ceremonia?.inicio].map((x) => String(x || '').slice(0, 10)).filter((x) => /^\d{4}-\d{2}-\d{2}$/.test(x)).sort().pop() || '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dia)) return '';
  const n = Number(PLAZOS.includes(String(datos?.canciones?.hasta)) && datos.canciones.hasta !== 'evento' ? datos.canciones.hasta : 0);
  const d = new Date(`${dia}T12:00:00Z`); d.setUTCDate(d.getUTCDate() - n);
  return d.toISOString().slice(0, 10);
}
export function hoyEn(zona) {
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: zona || 'America/Argentina/Buenos_Aires', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date()); }
  catch { return new Date().toISOString().slice(0, 10); }
}
export const cancionesCerradas = (datos) => { const c = cierreCanciones(datos); return !!c && hoyEn(datos?.zonaHoraria) > c; };
