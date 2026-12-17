// "Buscá tu mesa": la página del QR de la entrada. Cada invitado escribe su nombre
// y ve su número de mesa. Se activa desde Administración → Mesas; los nombres se
// buscan en el servidor (GET /api/mesa) y nunca se manda la lista entera.

import { pieChico } from './bloques.js';
import { cssNombres } from '../lib/estilo-nombres.js';
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// Mesa redonda con sillas, vista de arriba (mismo trazo que el ícono de la pantalla de acceso)
const SILLAS = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2, x = 100 + Math.cos(a) * 44, y = 60 + Math.sin(a) * 44, g = (a * 180) / Math.PI + 90;
  return `<rect x="${(x - 9).toFixed(1)}" y="${(y - 6).toFixed(1)}" width="18" height="12" rx="4" transform="rotate(${g.toFixed(0)} ${x.toFixed(1)} ${y.toFixed(1)})"/>`;
}).join('');
const ICONO_MESA = `<svg class="icono" viewBox="0 0 200 120" width="200" height="120" aria-hidden="true" fill="none" stroke="#2b2b2b" stroke-width="2.2" stroke-linejoin="round">
  <path d="M8 62c14-14 26 6 38-6" stroke-width="1.3" stroke-linecap="round"/><path d="M154 58c12 12 24-8 38 4" stroke-width="1.3" stroke-linecap="round"/>
  ${SILLAS}<circle cx="100" cy="60" r="30" fill="#fff"/><circle cx="100" cy="60" r="24" stroke-width="1.2"/>
  <path d="M100 68c-7-5-11-8-11-12a5 5 0 0 1 11-1 5 5 0 0 1 11 1c0 4-4 7-11 12z" fill="#2b2b2b" stroke="none"/></svg>`;

export function mesaHTML({ t, id, nombres, evento = '', lang = 'es', activa = true, estilos = [], marca = null, nombresEstilo = null, selector = '' }) {
  const tx = { mesa: t('mesa.mesa'), ninguno: t('mesa.ninguno'), sinMesa: t('mesa.sinMesa'), ayuda: t('mesa.ayuda') };
  return `<!DOCTYPE html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(t('mesa.titulo'))} · ${esc(nombres)}</title>
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css">
${nombresEstilo ? `<link rel="stylesheet" href="${esc(nombresEstilo.css)}">` : ''}
<link rel="stylesheet" href="/comun/fonts/icomoon/style.css">
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; justify-content: center; padding: 48px 20px; font-family: Jost, system-ui, sans-serif; background: #fff; color: #212529; text-align: center; line-height: 1.5; }
  main { max-width: 380px; width: 100%; }
  .icono { display: block; width: 200px; max-width: 70%; height: auto; margin: 0 auto 1rem; }
  .de { margin: 0 0 .25rem; font-family: 'Abril Fatface', Georgia, serif; font-size: 2.1rem; line-height: 1.2; color: #000; overflow-wrap: anywhere; }
  .evento { margin: 0 0 .2rem; font-size: 1.2rem; font-weight: 700; color: #000; } /* README (ronda 78): tipo de evento arriba de los nombres */
  .de.alta { font-size: 2.3rem; line-height: 1.9; margin: .9rem 0 1.3rem; } /* README (ronda 51): Dantina */
  ${cssNombres('.de, .de.alta', nombresEstilo, 2.1)} /* README (ronda 95/96): letra, color y tamaño del modelo */
  h1 { font-size: 1.1rem; text-transform: uppercase; font-weight: 800; letter-spacing: .08em; margin: 0 0 1rem; }
  hr { width: 66%; margin: 0 auto 1.2rem; border: 0; border-top: 1px solid #212529; }
  input { display: block; width: 100%; font: inherit; font-size: 1.05rem; text-align: center; padding: .6rem .8rem; border: 1px solid #212529; border-radius: 999px; }
  input:focus { outline: 2px solid rgba(33, 37, 41, .25); outline-offset: 2px; }
  .ayuda { font-size: .85rem; opacity: .6; margin: .5rem 0 0; }
  ul { list-style: none; padding: 0; margin: 1.2rem 0 0; display: grid; gap: 10px; }
  li { border: 2px dashed #dee2e6; border-radius: 28px; padding: 12px 16px; }
  li b { display: block; text-transform: uppercase; }
  li span { display: block; font-weight: 800; font-size: 1.5rem; }
  li small { display: block; opacity: .65; }
  footer { margin-top: 40px; }
</style>${lang === 'zh' ? '<link rel="stylesheet" href="/comun/fonts/zh/zh.css?v=185"><script src="/comun/js/fuentes-zh.js?v=185" defer></script>' : ''}</head>
<body>${selector /* README (ronda 98): selector de idioma */}<main>
  ${ICONO_MESA}
  ${evento ? `<p class="evento">${esc(evento)}</p>` : ''}
  <p class="de" data-nombres>${esc(nombres)}</p><script>(function(e){if(e&&/dantina/i.test(getComputedStyle(e).fontFamily))e.classList.add('alta')})(document.querySelector('[data-nombres]'))</script>
  <h1>${esc(t('mesa.titulo'))}</h1>
  <hr>
  ${activa ? `<label for="q" class="visually-hidden" hidden>${esc(t('mesa.placeholder'))}</label>
  <input id="q" type="search" autocomplete="off" placeholder="${esc(t('mesa.placeholder'))}" autofocus>
  <p class="ayuda" id="ayuda">${esc(tx.ayuda)}</p>
  <ul id="res" aria-live="polite"></ul>` : `<p>${esc(t('mesa.cerrada'))}</p>`}
  <footer>${pieChico(marca, '<img src="/comun/img/amoinvitar-line.svg" alt="Amo Invitar!" width="110" style="filter:invert(1);opacity:.45">')}</footer>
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
      if (x.con) { var c = document.createElement('small'); c.textContent = x.con; li.append(c); }
      res.append(li);
    });
  }
  q.addEventListener('input', function () {
    clearTimeout(t);
    var v = q.value.trim();
    if (v.length < (/[\\u3400-\\u9fff]/.test(v) ? 2 : 3)) { res.replaceChildren(); ayuda.textContent = tx.ayuda; return; }
    t = setTimeout(function () {
      ultimo = v;
      fetch('/api/mesa?e=${encodeURIComponent(id)}&q=' + encodeURIComponent(v)).then(function (r) { return r.json(); })
        .then(function (d) { if (v === ultimo) pintar(d.resultados || []); }).catch(function () {});
    }, 250);
  });
})();
</script>` : ''}
</body></html>`;
}

// README (ronda 173): pase de entrada de quien confirmó sin lista de invitados. El QR es el link de esta página: la recepción
// lo escanea y encuentra la confirmación. Se puede guardar (captura o favorito) y volver a abrir.
export function paseHTML({ t, nombres, evento = '', lang = 'es', nombresEstilo = null, invitado = '', gente = [], mesa = '', link = '', selector = '' }) {
  return `<!DOCTYPE html>
<html lang="${esc(lang)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>${esc(t('rsvp.form.pase'))} · ${esc(nombres)}</title>
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css">
${nombresEstilo ? `<link rel="stylesheet" href="${esc(nombresEstilo.css)}">` : ''}
<style>
  * { box-sizing: border-box; }
  body { margin: 0; min-height: 100vh; min-height: 100dvh; display: flex; justify-content: center; padding: 40px 20px; font-family: Jost, system-ui, sans-serif; background: #f6f5f3; color: #212529; text-align: center; }
  main { max-width: 360px; width: 100%; background: #fff; border-radius: 24px; padding: 28px 22px; box-shadow: 0 6px 30px rgba(0,0,0,.08); align-self: flex-start; }
  .evento { margin: 0 0 .2rem; font-size: 1rem; font-weight: 700; }
  .de { margin: 0 0 1rem; font-family: 'Abril Fatface', Georgia, serif; font-size: 1.8rem; line-height: 1.2; overflow-wrap: anywhere; }
  ${cssNombres('.de', nombresEstilo, 1.8)}
  h1 { font-size: .95rem; text-transform: uppercase; font-weight: 800; letter-spacing: .1em; margin: 0 0 .8rem; }
  .quien { font-size: 1.25rem; font-weight: 700; margin: 0; }
  .gente { margin: .2rem 0 0; font-size: .9rem; opacity: .7; }
  .mesa { display: inline-block; margin-top: .8rem; padding: 4px 16px; border-radius: 999px; background: #eef4f2; font-weight: 700; }
  #qr { margin: 1.2rem auto .6rem; width: 220px; height: 220px; }
  #qr svg { width: 100%; height: 100%; }
  .ayuda { font-size: .85rem; opacity: .65; margin: 0; }
</style>${lang === 'zh' ? '<link rel="stylesheet" href="/comun/fonts/zh/zh.css?v=185"><script src="/comun/js/fuentes-zh.js?v=185" defer></script>' : ''}</head>
<body>${selector}<main>
  ${evento ? `<p class="evento">${esc(evento)}</p>` : ''}
  <p class="de">${esc(nombres)}</p>
  <h1>🎟️ ${esc(t('rsvp.form.pase'))}</h1>
  <p class="quien">${esc(invitado)}</p>
  ${gente.length > 1 ? `<p class="gente">${esc(gente.length)} ${esc(t('rsvp.form.personas'))}: ${esc(gente.join(', '))}</p>` : ''}
  ${mesa ? `<p class="mesa">${esc(t('mesa.mesa'))} ${esc(mesa)}</p>` : ''}
  <div id="qr" role="img" aria-label="QR"></div>
  <p class="ayuda">${esc(t('rsvp.form.paseAyuda'))}</p>
</main>
<script src="/comun/js/qrcode.js"></script>
<script>
(function () {
  var q = window.qrcode(0, 'M'); q.addData(${json(link)}); q.make();
  var n = q.getModuleCount(), d = '';
  for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + 2) + ',' + (y + 2) + 'h1v1h-1z';
  document.getElementById('qr').innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 4) + ' ' + (n + 4) + '" shape-rendering="crispEdges"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#111"/></svg>';
})();
</script>
</body></html>`;
}
