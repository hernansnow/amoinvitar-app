// Puerta del evento (check-in): la usa quien recibe a los invitados, desde el celular.
// Buscador + lector de QR (el QR es el link personal del invitado: su "pase de entrada").
// Lector: BarcodeDetector donde existe (Android) y jsQR en el resto (iPhone).
// Se actualiza sola cada 10 segundos, así varias personas pueden recibir a la vez.
import { selectorIdioma } from '../lib/idioma-pagina.js';

const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

// README (ronda 95): arriba, el logo de Amo Invitar (verde); en Pro, el del profesional y un «Powered by» chico;
// en Studio, solo el del profesional (nada de Amo Invitar)
function logoCabecera(marca) {
  const amo = '<img class="logo" src="/comun/img/amoinvitar-verde.svg" alt="Amo Invitar!">';
  if (!marca || (!marca.logo && !marca.nombre)) return marca?.blanca ? '' : amo;
  const propio = marca.logo ? `<img class="logo logo-pro" src="${esc(marca.logo)}" alt="${esc(marca.nombre || '')}">` : `<strong class="logo-nombre">${esc(marca.nombre)}</strong>`;
  return marca.blanca ? propio : `${propio}<span class="powered">Powered by <img src="/comun/img/amoinvitar-fondo-claro.svg" alt="Amo Invitar!"></span>`;
}
// README (ronda 98): en el idioma elegido con el selector, el del panel o el de la invitación (idioma: idiomaPagina()):
// los textos fijos los traduce /comun/js/regional.js (el mismo diccionario del panel) y las frases con datos, tr()
export function checkinHTML({ id, t, nombres, marca = null, idioma = { corto: 'es', regional: 'es' } }) {
  return `<!DOCTYPE html>
<html lang="${esc(idioma.corto)}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow"><title>Control de acceso · ${esc(nombres)}</title>
<link rel="stylesheet" href="/comun/fonts/google/great-vibes+jost.css">
<style>
  /* README (ronda 184): diseño del dueño: barra verde con el logo, el idioma y la ayuda; tres cifras; buscador con «Escanear QR»;
     filtros; la lista; abajo, «Actualizar», el botón grande del QR y «Excel de llegadas» */
  :root { --acento: #4e9c87; --borde: #e2e0dc; --suave: #6b706c; --naranja: #d9731a; --verde: #2f9a6a; }
  * { box-sizing: border-box; }
  body { margin: 0; font-family: Jost, system-ui, sans-serif; background: #f4f3f0; color: #1f2421; }
  .cab { position: sticky; top: 0; z-index: 5; background: #fff; border-bottom: 1px solid var(--borde); }
  .barra { display: flex; align-items: center; gap: 10px; background: var(--acento); padding: 10px 14px; min-height: 64px; }
  .barra .logo { height: 24px; width: auto; max-width: 45%; object-fit: contain; } /* README (ronda 185): más chico */
  .barra.pro { background: #fff; border-bottom: 1px solid var(--borde); }
  .barra .logo-pro { height: 34px; max-width: 50%; }
  .barra.pro .ayuda-btn { border-color: var(--borde); background: #fff; color: var(--acento); } /* README (ronda 185): en Pro y Studio la barra es blanca */ .barra .logo-nombre { font-size: 1.1rem; }
  .barra .powered { display: inline-flex; align-items: center; gap: 4px; font-size: 9px; color: var(--suave); }
  .barra .powered img { height: 10px; width: auto; }
  .barra .der { margin-left: auto; display: flex; align-items: center; gap: 10px; }
  .barra .sel-idioma { position: static !important; box-shadow: none; }
  .ayuda-btn { width: 40px; height: 40px; border-radius: 50%; border: 2px solid rgba(255,255,255,.85); background: rgba(255,255,255,.12); color: #fff; font: 700 1.1rem Jost, sans-serif; cursor: pointer; }
  .barra.pro .ayuda-btn { color: var(--acento); border-color: var(--acento); background: #fff; }
  .info { padding: 12px 16px 10px; max-width: 720px; margin: 0 auto; }
  h1 { margin: 0; font-size: 1.3rem; text-align: center; } h1 small { display: block; color: #1f2421; font-weight: 400; font-size: 1.15rem; margin-top: 2px; }
  .cifras { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px; margin: 12px 0; }
  .cifras div { background: #f4f3f0; border-radius: 14px; padding: 10px 6px; text-align: center; }
  .cifras strong { display: block; font-size: 2rem; font-weight: 800; line-height: 1.1; }
  .cifras span { font-size: .85rem; color: var(--suave); }
  #c-llegaron { color: var(--verde); } #c-faltan { color: var(--naranja); }
  .buscador { display: flex; gap: 10px; }
  input[type=search] { flex: 1; min-width: 0; font: inherit; font-size: 1.02rem; padding: 11px 16px; border: 1px solid var(--borde); border-radius: 999px; background: #fff; }
  button { font: inherit; cursor: pointer; }
  .btn { border: 1px solid var(--acento); background: var(--acento); color: #fff; border-radius: 999px; padding: 10px 18px; font-weight: 700; white-space: nowrap; }
  .btn.sec { background: #fff; color: var(--acento); }
  .filtros { display: flex; gap: 8px; margin-top: 12px; overflow-x: auto; }
  .filtros button { border: 1px solid var(--borde); background: #fff; border-radius: 999px; padding: 6px 16px; font-size: .95rem; white-space: nowrap; }
  .filtros button.activo { background: #1f2421; color: #fff; border-color: #1f2421; }
  main { padding: 14px 16px 120px; max-width: 720px; margin: 0 auto; }
  ul { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
  li { background: #fff; border: 1px solid var(--borde); border-radius: 16px; padding: 14px 14px 14px 16px; display: flex; align-items: center; gap: 10px; }
  li.llego { border-color: var(--acento); background: #f1f8f5; }
  li.foco { outline: 3px solid #e0a100; }
  .datos { flex: 1; min-width: 0; } .datos b { display: block; font-size: 1.08rem; } .datos small { color: var(--suave); display: block; font-size: .92rem; }
  .no { color: #b3261e; }
  .contador { display: flex; align-items: center; gap: 6px; }
  .contador button { width: 36px; height: 36px; border-radius: 50%; border: 1px solid var(--borde); background: #fff; font-size: 1.1rem; }
  .contador span { min-width: 22px; text-align: center; font-weight: 700; }
  li .btn { padding: 11px 22px; font-size: 1rem; }
  .vacio { text-align: center; color: var(--suave); padding: 30px 0; }
  .abajo { position: fixed; left: 0; right: 0; bottom: 0; z-index: 8; background: #fff; border-top: 1px solid var(--borde); display: grid; grid-template-columns: 1fr auto 1fr; align-items: center; gap: 10px; padding: 10px 14px calc(10px + env(safe-area-inset-bottom)); }
  .abajo .btn.sec { justify-self: center; padding: 8px 16px; font-size: .92rem; }
  /* README (ronda 185): «Actualizar» con ícono y el Excel solo con el ícono de descarga */
  .abajo .con-ico { display: inline-flex; align-items: center; gap: 6px; }
  .abajo .solo-ico { width: 46px; height: 46px; padding: 0 !important; border-radius: 50%; display: inline-grid; place-items: center; }
  .qr-grande { width: 76px; height: 76px; margin-top: -40px; border-radius: 50%; border: 0; background: var(--acento); color: #fff; display: grid; place-items: center; box-shadow: 0 6px 20px rgba(0,0,0,.22); }
  .qr-grande svg { width: 40px; height: 40px; }
  dialog { border: 0; border-radius: 18px; padding: 0; width: min(92vw, 420px); }
  dialog::backdrop { background: rgba(0,0,0,.55); }
  .camara { position: relative; background: #000; aspect-ratio: 1; }
  .camara video { width: 100%; height: 100%; object-fit: cover; display: block; }
  .camara::after { content: ''; position: absolute; inset: 18%; border: 3px solid rgba(255,255,255,.85); border-radius: 18px; }
  .pie { padding: 16px; text-align: center; } .pie p { margin: 0 0 10px; } .pie h2 { margin: 0 0 8px; }
  .pie ol { text-align: left; margin: 0 0 12px; padding-left: 20px; display: grid; gap: 6px; }
  .aviso { position: fixed; left: 50%; bottom: 110px; transform: translateX(-50%); background: #1f2421; color: #fff; padding: 10px 18px; border-radius: 999px; z-index: 50; max-width: 90vw; text-align: center; }
</style></head>
<body>
<div class="cab">
  <div class="barra${marca && (marca.logo || marca.nombre) ? ' pro' : ''}">${marca && (marca.logo || marca.nombre) ? logoCabecera(marca) : marca?.blanca ? '' : '<img class="logo" src="/comun/img/amoinvitar-blanco.svg" alt="Amo Invitar!">'}
    <div class="der">${selectorIdioma(idioma.corto)}<button type="button" class="ayuda-btn" id="ayuda" aria-label="Ayuda">?</button></div></div>
  <div class="info">
    <h1>Control de acceso<small>${esc(nombres)}</small></h1>
    <div class="cifras"><div><strong id="c-llegaron">0</strong><span>llegaron</span></div><div><strong id="c-esperan">0</strong><span>se esperan</span></div><div><strong id="c-faltan">0</strong><span>faltan</span></div></div>
    <div class="buscador"><input id="q" type="search" placeholder="Buscar por nombre o mesa…" autocomplete="off"><button class="btn" id="escanear" type="button">Escanear QR</button></div>
    <div class="filtros" id="filtros"><button type="button" data-f="todos" class="activo">Todos</button><button type="button" data-f="faltan">Faltan</button><button type="button" data-f="llegaron">Llegaron</button></div>
  </div>
</div>
<main><ul id="lista"></ul><p class="vacio" id="vacio" hidden>No hay invitados con ese nombre.</p></main>
<nav class="abajo"><button class="btn sec con-ico" type="button" id="actualizar"><svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-2.3 5.7M20 4v7h-7"/></svg><span>Actualizar</span></button>
  <button class="qr-grande" type="button" id="escanear-2" aria-label="Escanear QR"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><path d="M3 8V4h4M21 8V4h-4M3 16v4h4M21 16v4h-4"/><rect x="7" y="7" width="4" height="4"/><rect x="13" y="7" width="4" height="4"/><rect x="7" y="13" width="4" height="4"/><path d="M13 13h4v4M15 15h.01"/></svg></button>
  <button class="btn sec solo-ico" type="button" id="excel" aria-label="Excel de llegadas" title="Excel de llegadas"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.1" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg></button></nav>
<dialog id="lector"><div class="camara"><video id="video" playsinline muted></video></div>
  <div class="pie"><p id="lector-txt">Apuntar al QR del invitado (su pase de entrada o el link de su invitación).</p><button class="btn sec" type="button" id="cerrar-lector">Cerrar</button></div></dialog>
<dialog id="ficha"><div class="pie" id="ficha-cuerpo"></div></dialog>
<dialog id="dlg-ayuda"><div class="pie"><h2>Cómo usarlo</h2><ol><li>Toca el botón del QR y apunta al pase del invitado (o búscalo por nombre o mesa).</li><li>Confirma la llegada: queda marcada para todos los que usan este link.</li><li>Si llegan menos o más personas, ajusta el número con − y +.</li><li>«Excel de llegadas» descarga la lista con la hora de cada llegada.</li></ol><button class="btn" type="button" onclick="this.closest('dialog').close()">Entendido</button></div></dialog>
${idioma.corto !== 'es' ? '<script src="/comun/js/regional.js"></script>' : ''}
<script>
(function () {
  var E = ${json(id)}, T = ${json(t)}, gente = [], filtro = 'todos';
  if (window.AI_REGIONAL) AI_REGIONAL.activar(${json(idioma.regional)});
  var tr = function (x, v) { var s = window.AI_REGIONAL ? AI_REGIONAL.traduce(x) : x; return s.replace(/\\{(\\w+)\\}/g, function (m, k) { return v && k in v ? String(v[k]) : m; }); };
  var personasTxt = function (n) { return n === 1 ? tr('1 persona') : tr('{n} personas', { n: n }); };
  var $ = function (s) { return document.querySelector(s); };
  function aviso(m) { var a = document.createElement('div'); a.className = 'aviso'; a.textContent = m; document.body.append(a); setTimeout(function () { a.remove(); }, 2200); }
  function cargar() {
    return fetch('/api/puerta?e=' + encodeURIComponent(E) + '&t=' + encodeURIComponent(T), { cache: 'no-store' }).then(function (r) { return r.json(); })
      .then(function (d) { if (d.invitados) { gente = d.invitados; pintar(); } }).catch(function () {});
  }
  function marcar(i, personas) {
    i.llegaron = personas; i.llego = personas > 0 ? new Date().toISOString() : ''; pintar();
    return fetch('/api/puerta', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ e: E, t: T, codigo: i.codigo, personas: personas }) })
      .then(function (r) { if (!r.ok) throw 0; }).catch(function () { aviso(tr('No se pudo guardar. Revisar la conexión.')); cargar(); });
  }
  var sinTildes = function (x) { return String(x || '').toLowerCase().normalize('NFD').replace(/[\\u0300-\\u036f]/g, ''); };
  function pintar() {
    var q = sinTildes($('#q').value.trim());
    var llegaron = gente.reduce(function (s, i) { return s + (i.llegaron || 0); }, 0);
    var esperan = gente.reduce(function (s, i) { return s + i.esperan; }, 0);
    $('#c-llegaron').textContent = llegaron; $('#c-esperan').textContent = esperan; $('#c-faltan').textContent = Math.max(0, esperan - gente.reduce(function (t, i) { return t + (i.esperan ? Math.min(i.llegaron || 0, i.esperan) : 0); }, 0)); /* README (ronda 78): solo confirmados */
    var vis = gente.filter(function (i) {
      if (filtro === 'faltan' && (i.llegaron || !i.esperan)) return false;
      if (filtro === 'llegaron' && !i.llegaron) return false;
      return !q || sinTildes(i.nombre + ' ' + i.integrantes).indexOf(q) >= 0 || sinTildes('mesa ' + i.mesa) === q || String(i.mesa) === q;
    });
    $('#vacio').hidden = vis.length > 0;
    $('#lista').replaceChildren.apply($('#lista'), vis.map(fila));
  }
  function fila(i) {
    var li = document.createElement('li'); li.className = i.llegaron ? 'llego' : ''; li.id = 'i-' + i.codigo;
    var d = document.createElement('div'); d.className = 'datos';
    var b = document.createElement('b'); b.textContent = i.nombre;
    var s = document.createElement('small');
    s.textContent = [i.mesa ? tr('Mesa {n}', { n: i.mesa }) : tr('Sin mesa'), i.respondio === 'No' ? tr('Avisó que no va') : !i.respondio ? tr('Sin responder') + ' · ' + personasTxt(i.posibles || 1) : personasTxt(i.esperan), i.integrantes].filter(Boolean).join(' · ');
    if (i.respondio === 'No') s.className = 'no';
    d.append(b, s); li.append(d);
    if (i.llegaron) {
      var c = document.createElement('div'); c.className = 'contador';
      var menos = document.createElement('button'); menos.type = 'button'; menos.textContent = '−'; menos.setAttribute('aria-label', tr('Una persona menos'));
      menos.onclick = function () { marcar(i, i.llegaron - 1); };
      var n = document.createElement('span'); n.textContent = i.llegaron;
      var mas = document.createElement('button'); mas.type = 'button'; mas.textContent = '+'; mas.setAttribute('aria-label', tr('Una persona más'));
      mas.onclick = function () { marcar(i, i.llegaron + 1); };
      c.append(menos, n, mas); li.append(c);
    } else {
      var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'btn'; btn.textContent = tr('Llegó');
      btn.onclick = function () { marcar(i, Math.max(1, i.esperan || i.posibles || 1)); };
      li.append(btn);
    }
    return li;
  }
  // Ficha del invitado escaneado: un toque para confirmar la llegada
  function mostrarFicha(i) {
    var c = $('#ficha-cuerpo'); c.replaceChildren();
    var h = document.createElement('h2'); h.textContent = i.nombre; h.style.margin = '6px 0';
    var n = i.esperan || i.posibles || 1; var p = document.createElement('p'); p.textContent = [i.mesa ? tr('Mesa {n}', { n: i.mesa }) : tr('Sin mesa'), (i.respondio ? '' : tr('Sin responder') + ' · ') + personasTxt(n)].join(' · ');
    var ya = document.createElement('p'); ya.textContent = i.llegaron ? '✓ ' + tr('Ya registrado ({n})', { n: i.llegaron }) : (i.respondio === 'No' ? tr('Había avisado que no iba') : ''); ya.style.color = '#4e9c87';
    var ok = document.createElement('button'); ok.className = 'btn'; ok.type = 'button'; ok.textContent = i.llegaron ? tr('Listo') : tr('Confirmar llegada');
    ok.onclick = function () { if (!i.llegaron) marcar(i, Math.max(1, i.esperan || i.posibles || 1)); $('#ficha').close(); abrirLector(); };
    var no = document.createElement('button'); no.className = 'btn sec'; no.type = 'button'; no.textContent = tr('Cerrar'); no.style.marginLeft = '8px';
    no.onclick = function () { $('#ficha').close(); };
    c.append(h, p, ya, ok, no); $('#ficha').showModal();
  }
  // ── Lector de QR ──
  var flujo = null, detector = null, corriendo = false, lienzo = document.createElement('canvas');
  function codigoDe(texto) {
    // README (ronda 173): pase de quien confirmó sin lista: /mesa/<id>/pase/r<respuesta>.<firma>
    var p = /\\/mesa\\/[^/]+\\/pase\\/(r\\d+)\\./.exec(String(texto || ''));
    if (p) return p[1];
    try { var u = new URL(texto); return u.searchParams.get('inv') || ''; } catch (e) { var m = /inv=([^&\\s]+)/.exec(texto); return m ? decodeURIComponent(m[1]) : ''; }
  }
  function leido(texto) {
    var cod = codigoDe(texto), i = gente.find(function (x) { return x.codigo === cod; });
    if (!i) { $('#lector-txt').textContent = tr('Ese QR no es de un invitado de la lista.'); return false; }
    cerrarLector(); mostrarFicha(i); return true;
  }
  function cuadro() {
    if (!corriendo) return;
    var v = $('#video');
    if (v.readyState >= 2) {
      if (detector) {
        detector.detect(v).then(function (r) { if (r[0] && leido(r[0].rawValue)) return; requestAnimationFrame(cuadro); }).catch(function () { requestAnimationFrame(cuadro); });
        return;
      }
      if (window.jsQR) {
        var w = 480, hh = Math.round(w * v.videoHeight / v.videoWidth); lienzo.width = w; lienzo.height = hh;
        var cx = lienzo.getContext('2d', { willReadFrequently: true }); cx.drawImage(v, 0, 0, w, hh);
        var r = window.jsQR(cx.getImageData(0, 0, w, hh).data, w, hh, { inversionAttempts: 'dontInvert' });
        if (r && leido(r.data)) return;
      }
    }
    setTimeout(function () { requestAnimationFrame(cuadro); }, 120);
  }
  function abrirLector() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) { aviso(tr('Este navegador no permite usar la cámara. Usar el buscador.')); return; }
    var listo = ('BarcodeDetector' in window) ? Promise.resolve(detector = new window.BarcodeDetector({ formats: ['qr_code'] })) : cargarJsQR();
    listo.then(function () { return navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false }); }).then(function (s) {
      flujo = s; var v = $('#video'); v.srcObject = s; v.play(); corriendo = true;
      $('#lector-txt').textContent = tr('Apuntar al QR del invitado (su pase de entrada o el link de su invitación).');
      $('#lector').showModal(); cuadro();
    }).catch(function () { aviso(tr('No se pudo abrir la cámara. Revisar el permiso del navegador.')); });
  }
  function cargarJsQR() {
    if (window.jsQR) return Promise.resolve();
    return new Promise(function (ok, mal) { var s = document.createElement('script'); s.src = '/comun/js/jsqr.min.js'; s.onload = ok; s.onerror = mal; document.head.append(s); });
  }
  function cerrarLector() { corriendo = false; if (flujo) flujo.getTracks().forEach(function (x) { x.stop(); }); flujo = null; if ($('#lector').open) $('#lector').close(); }
  $('#escanear').onclick = abrirLector;
  $('#escanear-2').onclick = abrirLector;
  $('#ayuda').onclick = function () { $('#dlg-ayuda').showModal(); };
  $('#actualizar').onclick = function () { cargar().then(function () { aviso(tr('Actualizado')); }); };
  // README (ronda 184): Excel de llegadas (CSV que abre Excel), con la hora de cada una
  $('#excel').onclick = function () {
    var filas = [[tr('Invitado'), tr('Mesa'), tr('Personas'), tr('Llegaron'), tr('Hora')]].concat(gente.map(function (i) { return [i.nombre, i.mesa || '', i.esperan || i.posibles || 1, i.llegaron || 0, i.llego ? new Date(i.llego).toLocaleString() : '']; }));
    var csv = '\ufeff' + filas.map(function (f) { return f.map(function (v) { return '"' + String(v).replace(/"/g, '""') + '"'; }).join(';'); }).join('\\n');
    var a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8' })); a.download = 'llegadas.csv'; document.body.append(a); a.click(); a.remove();
  };
  $('#cerrar-lector').onclick = cerrarLector;
  $('#lector').addEventListener('close', function () { corriendo = false; if (flujo) cerrarLector(); });
  $('#q').addEventListener('input', pintar);
  [].forEach.call(document.querySelectorAll('#filtros button'), function (b) {
    b.onclick = function () { filtro = b.dataset.f; [].forEach.call(document.querySelectorAll('#filtros button'), function (x) { x.classList.toggle('activo', x === b); }); pintar(); };
  });
  cargar(); setInterval(function () { if (!document.hidden && !$('#ficha').open) cargar(); }, 10000);
})();
</script>
</body></html>`;
}
