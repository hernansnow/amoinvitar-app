/* README (ronda 165): lista de regalos simbólica dentro de la invitación. El botón «Lista de regalos» del diseño
   ([data-ai-regalos]) abre #ai-regalos; «Regalar» muestra el valor del regalo y los datos bancarios, todo para copiar.
   El botón «atrás» del celular cierra la ventana (en lugar de salir de la invitación). */
(function () {
  var caja = document.getElementById('ai-regalos');
  var json = document.getElementById('ai-regalos-datos');
  if (!caja || !json) return;
  var D = {};
  try { D = JSON.parse(json.textContent); } catch (e) { return; }
  var detalle = caja.querySelector('.ai-rg-detalle');
  // Colores: el título y los botones toman las clases del diseño, pero hay diseños oscuros (título blanco, botón con borde
  // blanco) que sobre la hoja blanca no se ven. Si no contrastan, se usa un tono oscuro: el del título o el del botón.
  function rgb(c) { var m = /rgba?\(([\d.]+),\s*([\d.]+),\s*([\d.]+)(?:,\s*([\d.]+))?/.exec(c || ''); return m ? [+m[1], +m[2], +m[3], m[4] == null ? 1 : +m[4]] : null; }
  function luz(c) { var x = rgb(c); if (!x) return 1; var f = function (v) { v /= 255; return v <= 0.03928 ? v / 12.92 : Math.pow((v + 0.055) / 1.055, 2.4); }; return 0.2126 * f(x[0]) + 0.7152 * f(x[1]) + 0.0722 * f(x[2]); }
  function visible(c) { var x = rgb(c); return x && x[3] > 0.25 && luz(c) < 0.55; }
  function ajustarColores() {
    if (caja.getAttribute('data-colores')) return;
    caja.setAttribute('data-colores', '1');
    var titulo = caja.querySelector('.ai-rg-titulo'), muestra = caja.querySelector('.ai-rg-regalar');
    var cs = muestra ? getComputedStyle(muestra) : null, ct = titulo ? getComputedStyle(titulo) : null;
    var acento = [cs && cs.backgroundColor, cs && cs.borderTopColor, ct && ct.color].filter(visible)[0] || 'rgb(58, 58, 58)';
    // Los diseños oscuros fuerzan el blanco con !important: se pisa igual
    if (ct && !visible(ct.webkitTextFillColor || ct.color)) { titulo.style.setProperty('color', acento, 'important'); titulo.style.setProperty('-webkit-text-fill-color', acento, 'important'); titulo.style.setProperty('background', 'none', 'important'); }
    if (cs) {
      var fondoOk = visible(cs.backgroundColor), textoOk = luz(cs.color) < 0.55;
      // Botón sin fondo y con texto claro (pensado para un fondo oscuro): relleno con el acento y texto blanco
      // o sin fondo ni borde visibles (quedaría solo el texto)
      if (!fondoOk && (!textoOk || !visible(cs.borderTopColor))) caja.classList.add('ai-rg-botones-solidos');
      caja.style.setProperty('--ai-rg-acento', acento);
    }
  }
  var T = D.t || {};
  var ultimo = null;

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
    if (etiqueta) { s.appendChild(el('b', null, etiqueta + ': ')); }
    s.appendChild(el('span', grande ? 'ai-rg-grande' : null, valor));
    var b = el('button', 'ai-rg-copiar', T.copiar || 'Copiar'); b.type = 'button';
    b.addEventListener('click', function () { copiar(valor, b); });
    f.appendChild(s); f.appendChild(b);
    return f;
  }

  function abrir() {
    ultimo = document.activeElement;
    caja.hidden = false; ajustarColores(); document.documentElement.classList.add('ai-rg-abierta');
    try { history.pushState({ aiRegalos: 1 }, ''); } catch (e) { /* sin historial */ }
    var x = caja.querySelector('.ai-rg-x'); if (x) x.focus();
  }
  function cerrar(desdeHistorial) {
    if (caja.hidden) return;
    cerrarDetalle();
    caja.hidden = true; document.documentElement.classList.remove('ai-rg-abierta');
    if (!desdeHistorial && history.state && history.state.aiRegalos) { try { history.back(); } catch (e) { /* nada */ } }
    if (ultimo && ultimo.focus) ultimo.focus();
  }
  function verRegalo(i) {
    var p = (D.productos || [])[i]; if (!p) return;
    var t = el('div', 'ai-rg-tarjeta');
    var x = el('button', 'ai-rg-x', '×'); x.type = 'button'; x.style.position = 'absolute'; x.setAttribute('aria-label', T.volverLista || '');
    x.addEventListener('click', cerrarDetalle); t.appendChild(x);
    if (p.foto) { var im = el('img', 'ai-rg-foto'); im.src = p.foto; im.alt = ''; t.appendChild(im); }
    t.appendChild(el('h3', 'ai-rg-nombre', p.nombre));
    if (p.precio) { var b1 = el('div', 'ai-rg-bloque'); b1.appendChild(el('h4', null, T.valor)); b1.appendChild(fila('', p.precio, true)); t.appendChild(b1); }
    var cuentas = (D.cuentas || []).filter(function (c) { return c.dato; });
    if (cuentas.length) {
      var b2 = el('div', 'ai-rg-bloque'); b2.appendChild(el('h4', null, T.transferencia));
      cuentas.forEach(function (c) { b2.appendChild(fila(c.etiqueta, c.dato)); });
      t.appendChild(b2);
      if (T.concepto) t.appendChild(el('p', 'ai-rg-nota', T.concepto));
    }
    var acc = el('div', 'ai-rg-acciones'), v = el('button', 'ai-rg-boton ' + (D.claseBoton || ''), T.volverLista); v.type = 'button';
    v.addEventListener('click', cerrarDetalle); acc.appendChild(v); t.appendChild(acc);
    detalle.replaceChildren(t); detalle.hidden = false;
    x.focus();
  }
  function cerrarDetalle() { if (!detalle.hidden) { detalle.hidden = true; detalle.replaceChildren(); } }

  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-ai-regalos]');
    if (b) { e.preventDefault(); abrir(); return; }
    if (e.target.closest && e.target.closest('[data-ai-rg-cerrar]')) { e.preventDefault(); cerrar(false); return; }
    var r = e.target.closest && e.target.closest('[data-ai-rg]');
    if (r) { e.preventDefault(); verRegalo(+r.getAttribute('data-ai-rg')); return; }
    if (e.target === detalle) cerrarDetalle();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key !== 'Escape' || caja.hidden) return;
    if (!detalle.hidden) cerrarDetalle(); else cerrar(false);
  });
  window.addEventListener('popstate', function () { if (!caja.hidden) cerrar(true); });
})();
