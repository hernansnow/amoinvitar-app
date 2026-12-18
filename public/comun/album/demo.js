// README (ronda 186 b) · Demo del Álbum QR en Amo Invitar!, como el de Albunear.
//  · En la web (/album): los botones con data-demo-album abren una tarjeta con el QR de la página del invitado de la copia del demo
//    (para abrirla en el celular) y el botón «Prueba el álbum», que lleva a /album/panel/demo.
//  · En /album/panel/demo: barra con «Cambiar vista» (Invitado / Tu panel) y Escritorio / Móvil; abajo la copia en un marco.
// La copia la crea POST /api/album/demo (Albunear la borra sola a las 3 h); id y clave quedan en el navegador para reusarla.
(function () {
  'use strict';
  var d = document;
  var tr = function (x) { return (window.AI_REGIONAL && window.AI_REGIONAL.traduce && window.AI_REGIONAL.traduce(x)) || x; };
  var GUARDA = 'ai-demo-album';
  function leer() { try { return JSON.parse(localStorage.getItem(GUARDA) || 'null'); } catch (e) { return null; } }
  function crear(nuevo) {
    var g = leer() || {};
    return fetch('/api/album/demo', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ id: g.id, clave: g.clave, nuevo: !!nuevo }) })
      .then(function (r) { return r.json().then(function (j) { if (!r.ok) throw new Error(j.error || tr('El demo no está disponible en este momento.')); return j; }); })
      .then(function (j) { try { localStorage.setItem(GUARDA, JSON.stringify({ id: j.id, clave: j.clave })); } catch (e) { /* sin almacenamiento */ } return j; });
  }
  function cargar(src) { return new Promise(function (ok, mal) { if (d.querySelector('script[src="' + src + '"]')) return ok(); var s = d.createElement('script'); s.src = src; s.onload = ok; s.onerror = mal; d.head.appendChild(s); }); }
  function fecha(f) { try { return new Date(f + 'T12:00:00').toLocaleDateString(d.documentElement.lang || 'es', { day: 'numeric', month: 'long', year: 'numeric' }); } catch (e) { return f; } }
  function qr(caja, texto) {
    return cargar('/panel/qrcode.js').then(function () {
      var q = window.qrcode(0, 'M'); q.addData(texto); q.make();
      var n = q.getModuleCount(), m = 1, t = 8, c = d.createElement('canvas');
      c.width = c.height = (n + m * 2) * t;
      var x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.fillStyle = '#3a3a36';
      for (var r = 0; r < n; r++) for (var k = 0; k < n; k++) if (q.isDark(r, k)) x.fillRect((k + m) * t, (r + m) * t, t, t);
      caja.innerHTML = ''; caja.appendChild(c);
    });
  }
  // Tarjeta con el QR (diseño Garden, como la del demo de Albunear)
  function modal(enDemo) {
    var viejo = d.getElementById('dmModal'); if (viejo) viejo.remove();
    if (!d.querySelector('link[href*="great-vibes"]')) { var fg = d.createElement('link'); fg.rel = 'stylesheet'; fg.href = '/comun/fonts/google/abril-fatface+great-vibes+jost.css'; d.head.appendChild(fg); }
    if (!d.querySelector('link[href^="/comun/album/demo.css"]')) { var l = d.createElement('link'); l.rel = 'stylesheet'; l.href = '/comun/album/demo.css?v=186'; d.head.appendChild(l); }
    var w = d.createElement('div');
    w.id = 'dmModal'; w.className = 'dm-modal'; w.setAttribute('role', 'dialog'); w.setAttribute('aria-modal', 'true');
    w.innerHTML = '<div class="dm-garden"><button type="button" class="dm-x" aria-label="Cerrar">×</button><div class="dm-cardq">' +
      '<p class="dm-k"></p><h3 class="dm-names">Emma &amp; Leo</h3><p class="dm-sub"></p><p class="dm-date"></p>' +
      '<div class="dm-qrbox"><span class="dm-spin"></span></div><p class="dm-txt"></p><a class="dm-go" href="/album/panel/demo"></a></div></div>';
    w.querySelector('.dm-k').textContent = tr('¡Comparte tus fotos!');
    w.querySelector('.dm-sub').textContent = tr('Nuestra boda');
    w.querySelector('.dm-txt').textContent = tr('Escanea el código con tu celular o usa el botón para probar el álbum.');
    w.querySelector('.dm-go').textContent = tr(enDemo ? 'Volver al demo' : 'Prueba el álbum');
    d.body.appendChild(w); d.documentElement.classList.add('dm-abierto');
    var cerrar = function () { w.remove(); d.documentElement.classList.remove('dm-abierto'); };
    w.addEventListener('click', function (e) { if (e.target === w || e.target.closest('.dm-x')) cerrar(); });
    if (enDemo) w.querySelector('.dm-go').addEventListener('click', function (e) { e.preventDefault(); cerrar(); });
    crear(false).then(function (j) {
      w.querySelector('.dm-date').textContent = fecha(j.fecha);
      return qr(w.querySelector('.dm-qrbox'), j.invitado);
    }).catch(function (e) { w.querySelector('.dm-qrbox').innerHTML = '<p class="dm-err"></p>'; w.querySelector('.dm-err').textContent = e.message; });
  }
  d.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-demo-album]');
    if (!a || e.metaKey || e.ctrlKey) return;
    e.preventDefault(); modal(false);
  });
  window.AI_DEMO_ALBUM = { modal: modal };

  // ── Página del demo ──
  if (!d.body || !d.body.classList.contains('dm-pagina')) return;
  var $ = function (s) { return d.querySelector(s); }, $$ = function (s) { return [].slice.call(d.querySelectorAll(s)); };
  var D = null, vista = new URLSearchParams(location.search).get('v') === 'panel' ? 'panel' : 'guest', cargado = {};
  var marco = function (v) { return v === 'panel' ? $('#dmPanel') : $('#dmGuest'); };
  function mostrar(v) {
    vista = v;
    $$('.dm-seg [data-v]').forEach(function (b) { b.classList.toggle('on', b.dataset.v === v); });
    var f = marco(v), otro = marco(v === 'panel' ? 'guest' : 'panel');
    otro.hidden = true; f.hidden = false;
    // Lo que se hizo en una vista se ve en la otra: al volver, se recarga
    if (!cargado[v]) { cargado[v] = true; f.src = v === 'panel' ? D.panel + '&enmarco=1' : D.invitado; } else f.src = f.src;
    try { history.replaceState(null, '', '/album/panel/demo' + (v === 'panel' ? '?v=panel' : '')); } catch (e) { /* nada */ }
  }
  function empezar(nuevo) {
    $('#dmLoading').hidden = false; $('#dmFrame').hidden = true;
    crear(nuevo).then(function (j) {
      D = j; cargado = {};
      $('#dmGuest').removeAttribute('src'); $('#dmPanel').removeAttribute('src');
      $('#dmLoading').hidden = true; $('#dmFrame').hidden = false; $('#dmNote').hidden = false;
      mostrar(vista);
    }).catch(function (e) { $('#dmLoading').textContent = e.message; });
  }
  $$('.dm-seg [data-v]').forEach(function (b) { b.addEventListener('click', function () { if (D && b.dataset.v !== vista) mostrar(b.dataset.v); }); });
  $$('.dm-dev [data-d]').forEach(function (b) {
    b.addEventListener('click', function () {
      $$('.dm-dev [data-d]').forEach(function (x) { x.classList.toggle('on', x === b); });
      $('#dmStage').classList.toggle('como-movil', b.dataset.d === 'mob');
    });
  });
  $('#dmReset').addEventListener('click', function () { if (confirm(tr('¿Empezar el demo de nuevo? Se borran los cambios que hiciste.'))) empezar(true); });
  empezar(false);
})();
