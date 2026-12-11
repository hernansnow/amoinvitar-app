/* README (ronda 165/166): Regalos dentro de la invitación (lo arma src/motor/render.js, regalosExtra).
   · [data-ai-regalos]: la lista simbólica (#ai-regalos) a pantalla completa. «Regalar» abre la tarjeta del regalo con su valor,
     los datos para la transferencia y las billeteras digitales, todo para copiar o abrir. El «atrás» del celular la cierra.
   · [data-ai-cuentas]: los datos bancarios y las billeteras, en la misma tarjeta (diseños sin ventana propia, como Navidad).
   · «Ya hice mi regalo»: nombre, mensaje y email opcionales → POST /api/regalos/<evento>. Con uso único, el regalo pasa a
     «Regalado»; con conteo, muestra cuántas veces se regaló. Lo que el invitado avisó queda en este navegador y, si los
     anfitriones le responden, la respuesta aparece en ese regalo. */
(function () {
  var caja = document.getElementById('ai-regalos');
  var json = document.getElementById('ai-regalos-datos');
  if (!caja || !json) return;
  var D = {};
  try { D = JSON.parse(json.textContent); } catch (e) { return; }
  var detalle = caja.querySelector('.ai-rg-detalle');
  var hoja = caja.querySelector('.ai-rg-hoja');
  var T = D.t || {};
  var ultimo = null, estado = { cuentas: {}, mios: [] }, cargado = false;
  var CLAVE = 'ai-rg-' + (D.evento || 'demo');
  var misIds = function () { try { return JSON.parse(localStorage.getItem(CLAVE) || '[]'); } catch (e) { return []; } };
  var guardarId = function (id) { try { var l = misIds(); l.push(id); localStorage.setItem(CLAVE, JSON.stringify(l.slice(-20))); } catch (e) { /* sin almacenamiento */ } };

  function el(tag, clase, texto) { var e = document.createElement(tag); if (clase) e.className = clase; if (texto != null) e.textContent = texto; return e; }
  function copiar(texto, boton) {
    var listo = function () {
      boton.textContent = T.copiado || '✓'; boton.classList.add('ok');
      setTimeout(function () { boton.textContent = T.copiar || 'Copiar'; boton.classList.remove('ok'); }, 1600);
    };
    if (navigator.clipboard && window.isSecureContext) { navigator.clipboard.writeText(texto).then(listo, function () { viejo(texto); listo(); }); }
    else { viejo(texto); listo(); }
  }
  function viejo(texto) {
    var a = document.createElement('textarea'); a.value = texto; a.setAttribute('readonly', ''); a.style.position = 'fixed'; a.style.opacity = '0';
    document.body.appendChild(a); a.select(); try { document.execCommand('copy'); } catch (e) { /* sin portapapeles */ } a.remove();
  }
  function fila(etiqueta, valor, grande) {
    var f = el('div', 'ai-rg-fila'), s = el('span');
    if (etiqueta) s.appendChild(el('b', null, etiqueta + ': '));
    s.appendChild(el('span', grande ? 'ai-rg-grande' : null, valor));
    var b = el('button', 'ai-rg-copiar', T.copiar || 'Copiar'); b.type = 'button';
    b.addEventListener('click', function () { copiar(valor, b); });
    f.appendChild(s); f.appendChild(b);
    return f;
  }

  // Colores: el título y los botones toman las clases del diseño, pero hay diseños oscuros (título blanco, botón con borde
  // blanco) que sobre la hoja blanca no se ven. Si no contrastan, se usa un tono oscuro: el del título o el del botón.
  function rgb(c) { var m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; }
  function luz(c) { var x = rgb(c); if (!x) return 1; var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]); }
  function visible(c) { var x = rgb(c); return x && x[3] > 0.25 && luz(c) < 0.55; }
  function ajustarColores() {
    if (caja.getAttribute('data-colores')) return;
    caja.setAttribute('data-colores', '1');
    var titulo = caja.querySelector('.ai-rg-titulo'), muestra = caja.querySelector('.ai-rg-regalar') || document.querySelector('.ai-rg-muestra');
    var cs = muestra ? getComputedStyle(muestra) : null, ct = titulo ? getComputedStyle(titulo) : null;
    var acento = [cs && cs.backgroundColor, cs && cs.borderTopColor, ct && ct.color].filter(visible)[0] || 'rgb(58, 58, 58)';
    // Los diseños oscuros fuerzan el blanco con !important: se pisa igual
    if (ct && !visible(ct.webkitTextFillColor || ct.color)) { titulo.style.setProperty('color', acento, 'important'); titulo.style.setProperty('-webkit-text-fill-color', acento, 'important'); titulo.style.setProperty('background', 'none', 'important'); }
    if (cs) {
      var fondoOk = visible(cs.backgroundColor), textoOk = luz(cs.color) < 0.55;
      // Botón sin fondo y con texto claro, o sin fondo ni borde visibles: relleno con el acento y texto blanco
      if (!fondoOk && (!textoOk || !visible(cs.borderTopColor))) caja.classList.add('ai-rg-botones-solidos');
    } else caja.classList.add('ai-rg-botones-solidos');
    caja.style.setProperty('--ai-rg-acento', acento);
  }

  // Estado (cuántas veces se regaló cada uno y las respuestas a lo que avisó este invitado)
  function cargar() {
    if (cargado || D.demo || !D.evento) { pintarEstado(); return; }
    cargado = true;
    fetch(D.api + '/regalos/' + encodeURIComponent(D.evento) + '?mios=' + encodeURIComponent(misIds().join(',')), { credentials: 'same-origin' })
      .then(function (r) { return r.ok ? r.json() : null; }).then(function (r) { if (r) { estado = r; pintarEstado(); } }).catch(function () { /* sin red: igual se ve la lista */ });
  }
  function veces(id) { return (estado.cuentas && estado.cuentas[id]) || 0; }
  function tomado(id) { return D.uso === 'unico' && veces(id) > 0; }
  function respuestaDe(id) { var m = (estado.mios || []).filter(function (x) { return x.regalo === id && x.respuesta; }); return m.length ? m[m.length - 1].respuesta : ''; }
  function pintarEstado() {
    [].forEach.call(caja.querySelectorAll('.ai-rg-item[data-ai-rg-id]'), function (li) {
      var id = li.getAttribute('data-ai-rg-id'), n = veces(id), p = li.querySelector('.ai-rg-estado'), b = li.querySelector('.ai-rg-regalar');
      var txt = tomado(id) ? T.regalado : (D.conteo && n > 0 ? (n === 1 ? T.vecesUno : String(T.veces || '').replace('{n}', n)) : '');
      p.textContent = txt; p.hidden = !txt;
      // La respuesta de los anfitriones a lo que avisó este invitado, también en la tarjeta (con uso único ya no se abre)
      var resp = respuestaDe(id), rp = li.querySelector('.ai-rg-resp-mini');
      if (resp && !rp) { rp = el('p', 'ai-rg-resp-mini'); li.insertBefore(rp, b); }
      if (rp) { rp.textContent = resp ? T.respuesta + ' «' + resp + '»' : ''; rp.hidden = !resp; }
      li.classList.toggle('ai-rg-tomado', tomado(id));
      if (b) b.disabled = tomado(id);
    });
  }

  function abrir() {
    ultimo = document.activeElement;
    caja.classList.remove('ai-rg-solo'); if (hoja) hoja.hidden = false;
    caja.hidden = false; document.documentElement.classList.add('ai-rg-abierta'); ajustarColores();
    try { history.pushState({ aiRegalos: 1 }, ''); } catch (e) { /* sin historial */ }
    var x = caja.querySelector('.ai-rg-x'); if (x) x.focus();
    cargar();
  }
  // Solo la tarjeta de los datos bancarios (sin la lista)
  function abrirCuentas() {
    ultimo = document.activeElement;
    caja.classList.add('ai-rg-solo'); if (hoja) hoja.hidden = true;
    caja.hidden = false; document.documentElement.classList.add('ai-rg-abierta'); ajustarColores();
    try { history.pushState({ aiRegalos: 1 }, ''); } catch (e) { /* sin historial */ }
    tarjeta(null);
  }
  function cerrar(desdeHistorial) {
    if (caja.hidden) return;
    cerrarDetalle(true);
    caja.hidden = true; document.documentElement.classList.remove('ai-rg-abierta');
    if (!desdeHistorial && history.state && history.state.aiRegalos) { try { history.back(); } catch (e) { /* nada */ } }
    if (ultimo && ultimo.focus) ultimo.focus();
  }

  // La tarjeta: un regalo, el aporte libre o solo los datos bancarios (p = null)
  function tarjeta(p, id) {
    var t = el('div', 'ai-rg-tarjeta');
    var solo = !p;
    var x = el('button', 'ai-rg-x', '×'); x.type = 'button'; x.style.position = 'absolute'; x.setAttribute('aria-label', solo ? (D.cerrar || '') : (T.volverLista || ''));
    x.addEventListener('click', function () { cerrarDetalle(); }); t.appendChild(x);
    if (solo) t.appendChild(el('h3', 'ai-rg-nombre', T.modalCuenta));
    else {
      if (p.foto) { var im = el('img', 'ai-rg-foto'); im.src = p.foto; im.alt = ''; t.appendChild(im); }
      t.appendChild(el('h3', 'ai-rg-nombre', p.nombre));
      if (p.precio) { var b1 = el('div', 'ai-rg-bloque'); b1.appendChild(el('h4', null, T.valor)); b1.appendChild(fila('', p.precio, true)); t.appendChild(b1); }
      var resp = id && respuestaDe(id);
      if (resp) { var rr = el('div', 'ai-rg-respuesta'); rr.appendChild(el('b', null, T.respuesta + ' ')); rr.appendChild(el('span', null, resp)); t.appendChild(rr); }
    }
    var cuentas = (D.cuentas || []).filter(function (c) { return c.dato; });
    if (cuentas.length) {
      var b2 = el('div', 'ai-rg-bloque'); b2.appendChild(el('h4', null, T.transferencia));
      cuentas.forEach(function (c) { b2.appendChild(fila(c.etiqueta, c.dato)); });
      t.appendChild(b2);
    }
    (D.billeteras || []).forEach(function (w) {
      var b3 = el('div', 'ai-rg-bloque ai-rg-billetera'); b3.appendChild(el('h4', null, w.nombre));
      // README (ronda 172): un link abre «Enviar dinero»; un número o alias se copia
      if (w.esLink === false) b3.appendChild(fila('', w.link));
      else { var a = el('a', 'ai-rg-boton ' + (D.claseBoton || ''), T.enviarDinero); a.href = w.link; a.target = '_blank'; a.rel = 'noopener'; b3.appendChild(a); }
      t.appendChild(b3);
    });
    if (!solo && cuentas.length && T.concepto) t.appendChild(el('p', 'ai-rg-nota', T.concepto));
    if (!solo) t.appendChild(formulario(id || 'aporte', p));
    var acc = el('div', 'ai-rg-acciones'), v = el('button', 'ai-rg-boton ' + (D.claseBoton || ''), solo ? (D.cerrar || '×') : T.volverLista); v.type = 'button';
    v.addEventListener('click', function () { cerrarDetalle(); }); acc.appendChild(v); t.appendChild(acc);
    detalle.replaceChildren(t); detalle.hidden = false;
    x.focus();
  }
  // «Ya hice mi regalo»: avisa a los anfitriones con nombre, mensaje y (si quiere) email para la respuesta
  function formulario(id, p) {
    var caja2 = el('div', 'ai-rg-avisar');
    var abrirF = el('button', 'ai-rg-link', T.yaRegale + ' ›'); abrirF.type = 'button';
    var f = el('form', 'ai-rg-form'); f.hidden = true;
    var nombre = el('input'); nombre.required = true; nombre.maxLength = 60; nombre.placeholder = T.tuNombre; nombre.value = D.nombreInvitado || ''; nombre.autocomplete = 'name';
    var msj = el('textarea'); msj.maxLength = 500; msj.rows = 3; msj.placeholder = T.tuMensaje;
    var mail = el('input'); mail.type = 'email'; mail.maxLength = 120; mail.placeholder = T.tuEmail; mail.autocomplete = 'email';
    var enviar = el('button', 'ai-rg-boton ' + (D.claseBoton || ''), T.enviar); enviar.type = 'submit';
    var ok = el('p', 'ai-rg-ok'); ok.hidden = true;
    [nombre, msj, mail, enviar].forEach(function (x) { f.appendChild(x); });
    abrirF.addEventListener('click', function () { abrirF.hidden = true; f.hidden = false; nombre.focus(); });
    f.addEventListener('submit', function (e) {
      e.preventDefault(); enviar.disabled = true;
      var fin = function (bien, n) {
        enviar.disabled = false;
        if (!bien) { ok.textContent = T.error; ok.className = 'ai-rg-ok mal'; ok.hidden = false; return; }
        f.hidden = true; ok.textContent = T.avisado; ok.className = 'ai-rg-ok'; ok.hidden = false;
        if (id !== 'aporte') { estado.cuentas = estado.cuentas || {}; estado.cuentas[id] = n != null ? n : veces(id) + 1; pintarEstado(); }
      };
      if (D.demo || !D.evento) { fin(true); return; }
      fetch(D.api + '/regalos/' + encodeURIComponent(D.evento), { method: 'POST', credentials: 'same-origin', headers: { 'content-type': 'application/json' },
        body: JSON.stringify({ regalo: id, nombre: nombre.value, mensaje: msj.value, email: mail.value, inv: D.inv || '' }) })
        .then(function (r) { return r.json().then(function (j) { return { r: r, j: j }; }); })
        .then(function (x) {
          if (x.r.status === 409) { estado.cuentas = estado.cuentas || {}; estado.cuentas[id] = 1; pintarEstado(); ok.textContent = T.regalado; ok.className = 'ai-rg-ok mal'; ok.hidden = false; enviar.disabled = false; return; }
          if (!x.r.ok) { fin(false); return; }
          if (x.j.id) guardarId(x.j.id);
          fin(true, x.j.veces);
        }).catch(function () { fin(false); });
    });
    caja2.appendChild(abrirF); caja2.appendChild(f); caja2.appendChild(ok);
    return caja2;
  }
  function cerrarDetalle(todo) {
    if (!detalle.hidden) { detalle.hidden = true; detalle.replaceChildren(); }
    if (!todo && caja.classList.contains('ai-rg-solo')) cerrar(false);
  }

  document.addEventListener('click', function (e) {
    var c = e.target.closest && e.target.closest('[data-ai-cuentas]');
    if (c) { e.preventDefault(); abrirCuentas(); return; }
    var b = e.target.closest && e.target.closest('[data-ai-regalos]');
    if (b) { e.preventDefault(); abrir(); return; }
    if (e.target.closest && e.target.closest('[data-ai-rg-cerrar]')) { e.preventDefault(); cerrar(false); return; }
    var r = e.target.closest && e.target.closest('[data-ai-rg]');
    if (r) {
      e.preventDefault();
      var k = r.getAttribute('data-ai-rg');
      if (k === 'aporte') tarjeta({ nombre: T.aporteLibre, precio: '' }, 'aporte');
      else { var p = (D.productos || [])[+k]; if (p && !tomado(p.id)) tarjeta(p, p.id); }
      return;
    }
    if (e.target === detalle) cerrarDetalle();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || caja.hidden) return;
    if (!detalle.hidden) cerrarDetalle(); else cerrar(false);
  });
  window.addEventListener('popstate', function () { if (!caja.hidden) cerrar(true); });
})();
