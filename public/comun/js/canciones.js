/* README (ronda 169) · Sugerir canciones con buscador (lo agrega src/motor/render.js → cancionesExtra).
   · Buscador: al dejar de escribir 350 ms consulta /api/canciones/buscar (caché en Cloudflare); lista flotante de hasta 5.
   · Enviar canción: con lista de invitados el nombre sale del link personal; sin lista, se pide (y se recuerda).
   · «Las más pedidas»: las 3 con más votos, quién la pidió primero y los votos; «Ver todas» abre la lista completa para votar.
   · window.AiCanciones.buscador() también lo usa la confirmación de asistencia (rsvp-pasos.js), sin votos ni lista. */
(function () {
  var json = document.getElementById('ai-canciones-datos');
  if (!json) return;
  var D; try { D = JSON.parse(json.textContent); } catch (e) { return; }
  var T = D.t || {};
  var API = (D.api || '/api') + '/canciones';
  var fmt = function (s, n) { return String(s || '').replace('{n}', n); };
  function el(tag, attrs, hijos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'class') e.className = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    [].concat(hijos == null ? [] : hijos).forEach(function (c) { if (c != null && c !== false) e.appendChild(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  var guardar = function (k, v) { try { localStorage.setItem(k, v); } catch (e) { /* sin almacenamiento */ } };
  var leer = function (k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } };
  // Quién vota: un id de este navegador (con link personal, el servidor usa el código del invitado)
  var votante = leer('ai-votante');
  if (!votante) { votante = 'v' + Math.random().toString(36).slice(2, 12) + Date.now().toString(36); guardar('ai-votante', votante); }

  // ── Buscador (también para la confirmación) ──
  function buscador(input, lista, alElegir) {
    var tiempo, ctrl, res = [], activo = -1;
    function cerrar() { lista.hidden = true; lista.replaceChildren(); activo = -1; input.setAttribute('aria-expanded', 'false'); }
    function pintar() {
      lista.replaceChildren();
      if (!res.length) { lista.appendChild(el('li', { class: 'ai-cn-vacio' }, T.sinResultados)); lista.hidden = false; return; }
      res.forEach(function (x, i) {
        var li = el('li', { class: 'ai-cn-op' + (i === activo ? ' activo' : ''), role: 'option', 'aria-selected': i === activo ? 'true' : 'false' }, [
          x.tapa ? el('img', { src: x.tapa, alt: '', width: 44, height: 44, loading: 'lazy' }) : el('span', { class: 'ai-cn-sintapa', 'aria-hidden': 'true' }, '♫'),
          el('span', { class: 'ai-cn-txt' }, [el('b', {}, x.titulo), el('small', {}, x.artista)]),
          el('span', { class: 'ai-cn-elegir' }, T.elegir),
        ]);
        li.addEventListener('mousedown', function (e) { e.preventDefault(); elegir(i); });
        lista.appendChild(li);
      });
      lista.hidden = false; input.setAttribute('aria-expanded', 'true');
    }
    function elegir(i) { var x = res[i]; if (!x) return; input.value = x.titulo + ' - ' + x.artista; cerrar(); alElegir(x); }
    input.setAttribute('role', 'combobox'); input.setAttribute('aria-autocomplete', 'list'); input.setAttribute('aria-expanded', 'false');
    input.addEventListener('input', function () {
      alElegir(null);
      clearTimeout(tiempo); if (ctrl) ctrl.abort();
      var q = input.value.trim();
      if (q.length < 2) { cerrar(); return; }
      tiempo = setTimeout(function () {
        ctrl = window.AbortController ? new AbortController() : null;
        fetch(API + '/buscar?q=' + encodeURIComponent(q), ctrl ? { signal: ctrl.signal } : {}).then(function (r) { return r.json(); })
          .then(function (d) { if (input.value.trim() !== q) return; res = d.resultados || []; activo = -1; pintar(); })
          .catch(function () { /* cancelada o sin conexión */ });
      }, 350);
    });
    input.addEventListener('keydown', function (e) {
      if (lista.hidden || !res.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); activo = (activo + (e.key === 'ArrowDown' ? 1 : res.length - 1)) % res.length; pintar(); }
      else if (e.key === 'Enter' && activo >= 0) { e.preventDefault(); elegir(activo); }
      else if (e.key === 'Escape') cerrar();
    });
    input.addEventListener('blur', function () { setTimeout(cerrar, 120); });
  }
  window.AiCanciones = { buscador: buscador, textos: T };

  // ── La sección ──
  var caja = document.querySelector('[data-ai-canciones]');
  if (!caja) return;
  var q = caja.querySelector('.ai-cn-q'), res = caja.querySelector('.ai-cn-res'), nombre = caja.querySelector('.ai-cn-nombre');
  var boton = caja.querySelector('[data-ai-cn-enviar]'), msg = caja.querySelector('.ai-cn-msg'), top = caja.querySelector('.ai-cn-top');
  var elegida = null, canciones = D.demoLista ? D.demoLista.slice() : [];
  var invitado = function () { return window.INVITADO_DATA || null; };
  if (nombre) nombre.value = leer('ai-nombre-' + D.evento);
  buscador(q, res, function (x) { elegida = x; });
  var tMsg;
  function aviso(txt, error) { msg.textContent = txt; msg.hidden = !txt; msg.classList.toggle('error', !!error); clearTimeout(tMsg); if (txt) tMsg = setTimeout(function () { msg.hidden = true; }, 5000); }

  if (D.cerrado) { q.disabled = true; if (nombre) nombre.disabled = true; boton.setAttribute('aria-disabled', 'true'); boton.classList.add('ai-cn-apagado'); }

  boton.addEventListener('click', function (e) {
    e.preventDefault();
    if (D.cerrado) { aviso(T.cerrado, true); return; }
    if (!elegida) { aviso(T.elegirPrimero, true); q.focus(); return; }
    var quien = nombre ? nombre.value.trim() : ((invitado() && invitado().nombre) || D.nombreInvitado || '');
    if (nombre && !quien) { aviso(T.nombreFalta, true); nombre.focus(); return; }
    if (nombre) guardar('ai-nombre-' + D.evento, quien);
    var x = elegida;
    var listo = function (ya, prueba) {
      q.value = ''; elegida = null; aviso(ya ? T.yaEsta : T.msgOk);
      if (D.demo || prueba) {
        var k = (x.clave || x.titulo + '|' + x.artista), c = canciones.filter(function (y) { return y.clave === k; })[0];
        if (c) { if (!c.mio) { c.mio = true; c.votos++; } } else canciones.push({ clave: k, titulo: x.titulo, artista: x.artista, pidio: quien, votos: 1, mio: true });
        pintarTop();
      } else cargar();
    };
    if (D.demo || !D.evento) { listo(false); return; }
    boton.setAttribute('aria-busy', 'true');
    fetch(API + '/' + encodeURIComponent(D.evento), { method: 'POST', headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ accion: 'sugerir', cancion: { titulo: x.titulo, artista: x.artista, tapa: x.tapa }, nombre: quien, votante: votante }) })
      .then(function (r) { return r.json().then(function (d) { return { ok: r.ok, d: d }; }); })
      .then(function (r) { boton.removeAttribute('aria-busy'); if (r.d.error === 'cerrado') aviso(T.cerrado, true); else if (!r.ok) aviso(T.msgError, true); else listo(!!r.d.ya, !!r.d.prueba); })
      .catch(function () { boton.removeAttribute('aria-busy'); aviso(T.msgConexion, true); });
  });

  // ── Las más pedidas ──
  function cargar() {
    if (!D.mostrar || D.demo || !D.evento) { pintarTop(); return; }
    fetch(API + '/' + encodeURIComponent(D.evento) + '?v=' + encodeURIComponent(votante)).then(function (r) { return r.json(); })
      .then(function (d) { canciones = d.lista || []; if (d.cerrado) D.cerrado = true; pintarTop(); }).catch(function () { /* sin lista */ });
  }
  function ordenar() { canciones.sort(function (a, b) { return b.votos - a.votos; }); }
  function corazon(c, redibujar) {
    if (!D.votos) return null;
    var b = el('button', { type: 'button', class: 'ai-cn-voto' + (c.mio ? ' mio' : ''), 'aria-pressed': c.mio ? 'true' : 'false', 'aria-label': T.meGusta, disabled: D.cerrado || null }, [
      el('span', { class: 'ai-cn-heart', 'aria-hidden': 'true' }), el('span', {}, String(c.votos))]);
    b.firstChild.innerHTML = '<svg viewBox="0 0 24 24" width="18" height="18"><path d="M12 21s-7.5-4.6-9.6-9.2C1 8.6 3 5 6.6 5c2.1 0 3.6 1.2 4.4 2.6h2C13.8 6.2 15.3 5 17.4 5 21 5 23 8.6 21.6 11.8 19.5 16.4 12 21 12 21z"/></svg>';
    b.addEventListener('click', function () {
      var on = !c.mio; c.mio = on; c.votos = Math.max(1, c.votos + (on ? 1 : -1)); redibujar();
      if (D.demo || !D.evento) return;
      fetch(API + '/' + encodeURIComponent(D.evento), { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ accion: 'votar', clave: c.clave, votante: votante, on: on }) })
        .catch(function () { /* se verá al recargar */ });
    });
    return b;
  }
  function fila(c, redibujar) {
    var sub = [c.pidio ? fmt(T.lePidio, c.pidio) : '', D.votos ? (c.votos === 1 ? T.voto1 : fmt(T.votos, c.votos)) : ''].filter(Boolean).join(' · ');
    return el('li', { class: 'ai-cn-item' }, [
      el('div', { class: 'ai-cn-item-txt' }, [el('p', {}, [el('b', {}, c.titulo), c.artista ? el('span', {}, ' · ' + c.artista) : null]), sub ? el('small', {}, sub) : null]),
      corazon(c, redibujar)]);
  }
  function pintarTop() {
    ordenar();
    if (!D.mostrar || !canciones.length) { top.hidden = true; return; }
    var pie = [canciones.length === 1 ? T.total1 : fmt(T.total, canciones.length), D.cierre ? String(T.cierran || '').replace('{fecha}', D.cierre) : ''].filter(Boolean).join(' · ') + '.';
    top.replaceChildren(el('p', { class: 'ai-cn-top-tit' }, T.masPedidas), el('ul', { class: 'ai-cn-lista' }, canciones.slice(0, 3).map(function (c) { return fila(c, pintarTop); })), el('p', { class: 'ai-cn-pie' }, pie));
    if (canciones.length > 3) top.appendChild(el('button', { type: 'button', class: 'ai-cn-todas', onclick: verTodas }, T.verTodas));
    top.hidden = false;
  }
  // ── Ver todas ──
  function verTodas() {
    var capa, ul = el('ul', { class: 'ai-cn-lista' });
    var pintar = function () { ordenar(); ul.replaceChildren.apply(ul, canciones.map(function (c) { return fila(c, function () { pintar(); pintarTop(); }); })); };
    var cerrar = function () { capa.remove(); document.documentElement.classList.remove('ai-cn-abierta'); document.removeEventListener('keydown', esc); };
    var esc = function (e) { if (e.key === 'Escape') cerrar(); };
    capa = el('div', { class: 'ai-cn-capa', role: 'dialog', 'aria-modal': 'true', 'aria-label': T.todas, onclick: function (e) { if (e.target === capa) cerrar(); } }, [
      el('div', { class: 'ai-cn-ventana' }, [el('button', { type: 'button', class: 'ai-cn-x', 'aria-label': D.cerrar || '×', onclick: cerrar }, '×'), el('p', { class: 'ai-cn-top-tit' }, T.todas), ul])]);
    pintar();
    document.body.appendChild(capa); document.documentElement.classList.add('ai-cn-abierta'); document.addEventListener('keydown', esc);
    capa.querySelector('.ai-cn-x').focus();
  }
  cargar();
})();
