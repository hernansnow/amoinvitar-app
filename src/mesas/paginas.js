// README (ronda 172) · Organizador de mesas (producto independiente): páginas para los invitados y la página del panel.
//   /mesas/<link>               «Busca tu mesa» con la paleta, la tipografía y la foto elegidas
//   /mesas/<link>/pase?inv=<c>  pase de entrada de cada invitado (QR que lee la recepción, /puerta/<id>)
//   /mesas/panel/<id>           panel (public/comun/mesas/panel.js)
// Las invitaciones siguen con su «Busca tu mesa» de siempre (src/componentes/mesa.js): esto no las toca.
import { paletaDe, fuenteDe } from './estilos.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Mesa redonda con sillas vista de arriba (la misma de la página de las invitaciones), con los colores de la paleta
function iconoMesa(p) {
  const sillas = Array.from({ length: 8 }, (_, i) => {
    const a = (i / 8) * Math.PI * 2, x = 100 + Math.cos(a) * 44, y = 60 + Math.sin(a) * 44, g = (a * 180) / Math.PI + 90;
    return `<rect x="${(x - 9).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="18" height="12" rx="4" transform="rotate(${g.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
  }).join('');
  return `<svg class="icono" viewBox="0 0 200 120" width="200" height="120" aria-hidden="true" fill="none" stroke="${p.texto}" stroke-width="2.2" stroke-linejoin="round">
  <path d="M8 62c14-14 26 6 38-6" stroke-width="1.3" stroke-linecap="round"/><path d="M154 58c12 12 24-8 38 4" stroke-width="1.3" stroke-linecap="round"/>
  ${sillas}<circle cx="100" cy="60" r="30" fill="${p.tarjeta}"/><circle cx="100" cy="60" r="24" stroke-width="1.2"/>
  <path d="M100 68c-7-5-11-8-11-12a5 5 0 0 1 11-1 5 5 0 0 1 11 1c0 4-4 7-11 12z" fill="${p.acento}" stroke="none"/></svg>`;
}

// Fecha corta en el idioma de la página (25 de junio de 2027)
function fechaLarga(f, lang) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(f || '')) return '';
  try { return new Intl.DateTimeFormat(lang, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(`${f.slice(0, 10)}T12:00:00Z`)); } catch { return f; }
}

// CSS común de las dos páginas (paleta + tipografía)
function cssBase(m) {
  const p = paletaDe(m.estilo?.paleta), f = fuenteDe(m.estilo?.fuente);
  return `:root { --fondo: ${p.fondo}; --texto: ${p.texto}; --suave: ${p.suave}; --acento: ${p.acento}; --tarjeta: ${p.tarjeta}; --borde: ${p.borde}; --boton: ${p.boton}; --texto-boton: ${p.textoBoton}; color-scheme: ${p.oscura ? 'dark' : 'light'}; }
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; justify-content: center; padding: 40px 20px; font-family: Jost, system-ui, sans-serif; background: var(--fondo); color: var(--texto); text-align: center; line-height: 1.5; }
  main { max-width: 400px; width: 100%; }
  .icono { display: block; width: 200px; max-width: 70%; height: auto; margin: 0 auto 1rem; }
  .foto { display: block; margin: 0 auto 1.2rem; object-fit: cover; }
  .foto.circulo { width: 160px; height: 160px; border-radius: 50%; border: 3px solid var(--tarjeta); box-shadow: 0 0 0 1px var(--borde); }
  .foto.banner { width: calc(100% + 40px); max-width: none; margin: -40px -20px 1.4rem; height: 230px; border-radius: 0 0 28px 28px; }
  .evento { margin: 0 0 .2rem; font-size: 1.1rem; font-weight: 700; letter-spacing: .04em; color: var(--suave); }
  .de { margin: 0 0 .35rem; font-family: '${f.id}', Georgia, serif; font-size: ${f.tam}rem; line-height: 1.25; color: var(--texto); overflow-wrap: anywhere; font-weight: 400; }
  .fecha { margin: 0 0 1.1rem; color: var(--suave); font-size: .98rem; }
  h1 { font-size: 1.05rem; text-transform: uppercase; font-weight: 700; letter-spacing: .12em; margin: 0 0 1rem; }
  hr { width: 66%; margin: 0 auto 1.2rem; border: 0; border-top: 1px solid var(--acento); }
  footer { margin-top: 40px; }
  footer img { opacity: .45; ${p.oscura ? '' : 'filter: invert(1);'} }`;
}

export function paginaBuscar({ m, t, lang = 'es', origen = '' }) {
  const p = paletaDe(m.estilo?.paleta);
  const tx = { mesa: t('mesa.mesa'), ninguno: t('mesa.ninguno'), sinMesa: t('mesa.sinMesa'), ayuda: t('mesa.ayuda') };
  const foto = m.estilo?.foto ? `<img class="foto ${m.estilo.forma === 'banner' ? 'banner' : 'circulo'}" src="${esc(m.estilo.foto)}" alt="">` : '';
  const activa = m.activa !== false;
  return `<!DOCTYPE html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="${p.fondo}"><title>${esc(t('mesa.titulo'))} · ${esc(m.titulo)}</title>
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="/comun/fonts/catalogo/catalogo.css">
${origen ? `<meta property="og:title" content="${esc(t('mesa.titulo'))} · ${esc(m.titulo)}">` : ''}
<style>
  ${cssBase(m)}
  input { display: block; width: 100%; font: inherit; font-size: 1.05rem; text-align: center; padding: .65rem .9rem; border: 1px solid var(--texto); border-radius: 999px; background: var(--tarjeta); color: var(--texto); }
  input::placeholder { color: var(--suave); }
  input::-webkit-search-cancel-button { -webkit-appearance: none; }
  input:focus { outline: 2px solid var(--acento); outline-offset: 2px; }
  .ayuda { font-size: .88rem; color: var(--suave); margin: .55rem 0 0; }
  .mensaje { margin: 1.4rem 0 0; font-size: 1rem; white-space: pre-line; }
  ul { list-style: none; padding: 0; margin: 1.2rem 0 0; display: grid; gap: 10px; }
  li { border: 2px dashed var(--borde); background: var(--tarjeta); border-radius: 28px; padding: 12px 16px; animation: entra .25s ease-out; }
  li b { display: block; text-transform: uppercase; letter-spacing: .03em; }
  li span { display: block; font-weight: 800; font-size: 1.6rem; color: var(--acento); }
  li i { display: block; font-style: normal; font-weight: 600; }
  li small { display: block; color: var(--suave); }
  @keyframes entra { from { opacity: 0; transform: translateY(6px); } to { opacity: 1; transform: none; } }
</style></head>
<body><main>
  ${foto || (m.estilo?.icono === false ? '' : iconoMesa(p))}
  ${m.subtitulo ? `<p class="evento">${esc(m.subtitulo)}</p>` : ''}
  <p class="de">${esc(m.titulo)}</p>
  ${m.fecha ? `<p class="fecha">${esc(fechaLarga(m.fecha, lang))}</p>` : ''}
  <h1>${esc(t('mesa.titulo'))}</h1>
  <hr>
  ${activa ? `<input id="q" type="search" autocomplete="off" placeholder="${esc(t('mesa.placeholder'))}" aria-label="${esc(t('mesa.placeholder'))}">
  <p class="ayuda" id="ayuda">${esc(tx.ayuda)}</p>
  <ul id="res" aria-live="polite"></ul>` : `<p>${esc(t('mesa.cerrada'))}</p>`}
  ${m.mensaje ? `<p class="mensaje">${esc(m.mensaje)}</p>` : ''}
  <footer><img src="/comun/img/amoinvitar-line.svg" alt="Amo Invitar!" width="110"></footer>
</main>
${activa ? `<script>
(function () {
  var tx = ${json(tx)}, q = document.getElementById('q'), res = document.getElementById('res'), ayuda = document.getElementById('ayuda'), t, ultimo = '';
  function pintar(lista) {
    res.replaceChildren();
    if (!lista.length) { ayuda.textContent = tx.ninguno; return; }
    ayuda.textContent = '';
    lista.forEach(function (x) {
      var li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span');
      b.textContent = x.nombre; s.textContent = x.mesa ? tx.mesa + ' ' + x.mesa : tx.sinMesa;
      li.append(b, s);
      if (x.mesaNombre) { var n = document.createElement('i'); n.textContent = x.mesaNombre; li.append(n); }
      if (x.con) { var c = document.createElement('small'); c.textContent = x.con; li.append(c); }
      res.append(li);
    });
  }
  q.addEventListener('input', function () {
    clearTimeout(t);
    var v = q.value.trim();
    if (v.length < 3) { res.replaceChildren(); ayuda.textContent = tx.ayuda; return; }
    t = setTimeout(function () {
      ultimo = v;
      fetch('/api/mesas/buscar?s=${encodeURIComponent(m.slug)}&q=' + encodeURIComponent(v)).then(function (r) { return r.json(); })
        .then(function (d) { if (v === ultimo) pintar(d.resultados || []); }).catch(function () {});
    }, 250);
  });
})();
</script>` : ''}
</body></html>`;
}

// Pase de entrada de un invitado: su nombre, su mesa y el QR (el link de esta misma página, que lee la recepción)
export function paginaPase({ m, t, lang = 'es', invitado, mesaNombre = '', url }) {
  const p = paletaDe(m.estilo?.paleta);
  const familia = String(invitado.integrantes || '').split(',').map((x) => x.trim()).filter(Boolean);
  const personas = Math.max(1, familia.length) + (Number(invitado.pases) || 0);
  return `<!DOCTYPE html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><meta name="theme-color" content="${p.fondo}"><title>${esc(t('rsvp.form.pase'))} · ${esc(m.titulo)}</title>
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="/comun/fonts/catalogo/catalogo.css">
<style>
  ${cssBase(m)}
  .pase { background: var(--tarjeta); border: 1px solid var(--borde); border-radius: 26px; padding: 26px 20px 22px; margin-top: .4rem; }
  .pase h1 { margin-bottom: .6rem; }
  .quien { font-size: 1.35rem; font-weight: 700; margin: 0; text-transform: uppercase; letter-spacing: .03em; overflow-wrap: anywhere; }
  .familia { margin: .2rem 0 0; color: var(--suave); }
  .mesa { margin: .8rem 0 0; font-size: 1.9rem; font-weight: 800; color: var(--acento); line-height: 1.2; }
  .mesa small { display: block; font-size: 1rem; font-weight: 600; color: var(--texto); }
  .personas { margin: .3rem 0 0; color: var(--suave); }
  #qr { display: block; width: 230px; max-width: 80%; margin: 1.2rem auto .6rem; background: #fff; padding: 10px; border-radius: 16px; }
  #qr svg { display: block; width: 100%; height: auto; }
  .ayuda { font-size: .92rem; color: var(--suave); margin: 0; }
</style></head>
<body><main>
  ${m.subtitulo ? `<p class="evento">${esc(m.subtitulo)}</p>` : ''}
  <p class="de">${esc(m.titulo)}</p>
  ${m.fecha ? `<p class="fecha">${esc(fechaLarga(m.fecha, lang))}</p>` : ''}
  <div class="pase">
    <h1>${esc(t('rsvp.form.pase'))}</h1>
    <p class="quien">${esc(invitado.nombre)}</p>
    ${familia.length ? `<p class="familia">${esc(familia.join(', '))}</p>` : ''}
    ${invitado.mesa ? `<p class="mesa">${esc(t('mesa.mesa'))} ${esc(invitado.mesa)}${mesaNombre ? `<small>${esc(mesaNombre)}</small>` : ''}</p>` : ''}
    ${personas > 1 ? `<p class="personas">${personas} ${esc(t('rsvp.form.personas'))}</p>` : ''}
    <div id="qr" role="img" aria-label="QR"></div>
    <p class="ayuda">${esc(t('rsvp.form.paseAyuda'))}</p>
  </div>
  <footer><img src="/comun/img/amoinvitar-line.svg" alt="Amo Invitar!" width="110"></footer>
</main>
<script src="/panel/qrcode.js"></script>
<script>
(function () {
  var q = window.qrcode(0, 'M'); q.addData(${json(url)}); q.make();
  var n = q.getModuleCount(), d = '';
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + x + ',' + y + 'h1v1h-1z';
  document.getElementById('qr').innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + n + ' ' + n + '" shape-rendering="crispEdges"><path d="' + d + '" fill="#111"/></svg>';
})();
</script>
</body></html>`;
}

// Página del panel: el armado lo hace public/comun/mesas/panel.js
export function paginaPanel({ id, k = '' }) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Organizador de mesas · Amo Invitar!</title>
<link rel="icon" href="/favicon.svg">
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="/comun/fonts/catalogo/catalogo.css">
<link rel="stylesheet" href="/comun/mesas/panel.css?v=172">
</head><body>
<div id="app"><p class="cargando">Cargando…</p></div>
<script type="application/json" id="mesas-datos">${json({ id, k })}</script>
<script src="/panel/qrcode.js"></script>
<script type="module" src="/comun/mesas/panel.js?v=172"></script>
</body></html>`;
}

// Alta de prueba (solo el equipo, mientras el producto no está a la venta)
export function paginaNuevo({ tipos }) {
  return `<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Nuevo organizador de mesas</title>
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="/comun/mesas/panel.css?v=172">
</head><body><div id="app"><main class="mp-nuevo">
  <h1>Nuevo organizador de mesas</h1>
  <p class="ayuda">Organizador de mesas y control de acceso con QR, independiente de las invitaciones. (Alta de prueba: solo el equipo.)</p>
  <form id="f" class="mp-tarjeta">
    <label class="mp-campo">Nombre del evento<input name="titulo" required maxlength="60" placeholder="Lucía &amp; Martín"></label>
    <label class="mp-campo">Tipo de evento<select name="tipo">${tipos.map(([v, n]) => `<option value="${v}">${esc(n)}</option>`).join('')}</select></label>
    <label class="mp-campo">Fecha<input name="fecha" type="date"></label>
    <label class="mp-campo">Mail del cliente (opcional: queda como dueño)<input name="email" type="email" placeholder="cliente@ejemplo.com"></label>
    <button class="btn" type="submit">Crear</button>
    <p class="mp-error" id="err" hidden></p>
  </form>
</main></div>
<script>
document.getElementById('f').addEventListener('submit', function (e) {
  e.preventDefault();
  var f = new FormData(e.target), err = document.getElementById('err');
  fetch('/api/mesas', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(Object.fromEntries(f)) })
    .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || 'No se pudo crear'); return j; }); })
    .then(function (j) { location.href = j.panel; })
    .catch(function (x) { err.textContent = x.message; err.hidden = false; });
});
</script></body></html>`;
}
