/* Confirmación de asistencia por pasos (común a todas las invitaciones).
   1. ¿Asistirás? (y el nombre, si no viene del link personal)
   2. ¿Con acompañantes? Sí → los nombres en el mismo paso (no hace falta completarlos todos)
   3. Una pregunta por paso: restricciones, alcohol, niños, traslado, preguntas propias
   4. Mensaje para los anfitriones (opcional)  →  Enviar
   Los textos y las preguntas vienen en #rsvp-config (componentes/bloques.js → rsvpForm).
   Lo que se envía es lo mismo que antes (nombre, asiste, acompanantes, comida…, labels), más "mensaje". */
document.addEventListener('DOMContentLoaded', function () {
  var form = document.getElementById('rsvp-form');
  var cfgEl = document.getElementById('rsvp-config');
  if (!form || !cfgEl) return;
  var cfg = cfgEl.dataset;
  var t = function (k, d) { return cfg[k] != null && cfg[k] !== '' ? cfg[k] : (d || ''); };
  var si = function (k) { return cfg[k] === 'true'; };
  var url = (window.INVITACION_CONFIG && window.INVITACION_CONFIG.rsvp_url) || cfg.url;
  var params = new URLSearchParams(location.search);
  var inv = params.get('inv') || params.get('id') || 'inv-' + Date.now();
  var invitado = window.INVITADO_DATA || null;
  window.addEventListener('invitado-ready', function () { invitado = window.INVITADO_DATA; reiniciar(); });
  window.addEventListener('invitado-bloqueado', function () { form.style.display = 'none'; });

  // Estado de las respuestas
  var r, paso, caja;
  function vacio() {
    return { nombre: invitado && invitado.nombre ? invitado.nombre : '', asiste: '', conAcomp: '', acomp: [], comida: '', comidaOtra: '', comidaAcomp: '',
      alcohol: '', ninos: '', ninosCant: '', traslado: '', extras: {}, mensaje: '', van: {}, cancion: null, momentos: {} };
  }
  // Si ya respondió (link personal), primero ve lo que respondió y puede cambiarlo
  function reiniciar() {
    r = vacio(); paso = 0;
    if (invitado && invitado.respuesta) resumen(); else dibujar();
    // README (ronda 173): sin lista, el pase de quien ya confirmó desde este celular queda a mano arriba del formulario
    var pl = !invitado && paseLibre();
    if (pl) form.prepend(botonPaseLibre(pl.url, pl.nombre));
    tarjeta();
  }
  // README (ronda 173): pase de entrada sin lista de invitados: un link con su QR que da el servidor al confirmar
  function claveEvento() { return 'ai-pase-' + ((window.INVITACION_CONFIG && window.INVITACION_CONFIG.event_id) || ''); }
  function paseLibre() { try { return JSON.parse(localStorage.getItem(claveEvento()) || 'null'); } catch (e) { return null; } }
  function botonPaseLibre(url, nombre) {
    return h('a', { class: 'rp-opcion rp-pase-libre', href: url, target: '_blank', rel: 'noopener' }, '🎟️ ' + t('textPase', 'Mi pase de entrada') + (nombre ? ' · ' + nombre : ''));
  }
  // README (ronda 78): si ya respondió, el botón dice «Cambiar mi respuesta»; si confirmó y el anfitrión activó el pase,
  // la tarjeta del invitado (nombre, pases, mesa) pasa a ser su pase: al tocarla se abre el QR
  function tarjeta() {
    var x = invitado && invitado.respuesta;
    if (!x) return;
    document.querySelectorAll('[data-rsvp="boton"]').forEach(function (b) {
      var abierto = b.dataset.textoAbierto, cerrado = b.dataset.textoCerrado;
      var sinTags = function (x) { return String(x || '').replace(/<[^>]*>/g, '').trim(); };
      if (!abierto || (cerrado && sinTags(b.innerHTML) === sinTags(cerrado))) return; // cerrado: queda como está
      var icono = (abierto.match(/^\s*<i[^>]*><\/i>\s*/) || [''])[0];
      var plano = abierto.replace(/<[^>]*>/g, '').trim();
      var txt = t('textCambiar', 'Cambiar mi respuesta');
      b.innerHTML = icono + (plano && plano === plano.toLocaleUpperCase() ? txt.toLocaleUpperCase() : txt);
      b.dataset.cambiado = '1';
    });
    var bi = document.getElementById('bloque-invitado');
    if (!bi || x.asiste !== 'Si' || !invitado.pase || !invitado.codigo || bi.querySelector('.rp-pase-tarjeta')) return;
    // README (ronda 178): el pase es el ticket compacto (ícono QR, «Mi pase de entrada», nombre y «Abrir QR»)
    var b = h('button', { type: 'button', class: 'rp-pase-tarjeta', onclick: paseFlotante });
    if (window.aiTicket) b.appendChild(window.aiTicket({ pase: true, titulo: t('textPase', 'Mi pase de entrada'), nombre: invitado.nombre, mesa: invitado.mesa ? ((window.INVITACION_CONFIG || {}).txtMesaPrefix || 'Mesa:') + ' ' + invitado.mesa : '', boton: t('textAbrirQr', 'Abrir QR') }));
    else b.textContent = '🎟️ ' + t('textPase', 'Mi pase de entrada') + ' · ' + invitado.nombre;
    bi.replaceChildren(b);
    bi.style.display = 'block';
  }
  function qrEn(caja) {
    var link = location.origin + location.pathname + '?inv=' + encodeURIComponent(invitado.codigo);
    var pintar = function () {
      var q = window.qrcode(0, 'M'); q.addData(link); q.make();
      var n = q.getModuleCount(), d = '';
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (q.isDark(y, x)) d += 'M' + (x + 2) + ',' + (y + 2) + 'h1v1h-1z';
      caja.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + (n + 4) + ' ' + (n + 4) + '" width="220" height="220" shape-rendering="crispEdges" role="img" aria-label="QR"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#111"/></svg>';
    };
    if (window.qrcode) pintar();
    else { var s = document.createElement('script'); s.src = '/comun/js/qrcode.js'; s.onload = pintar; document.head.appendChild(s); }
  }
  // El pase en una ventana propia, encima de la invitación
  function paseFlotante() {
    var caja = h('div', { class: 'rp-qr' }, '…');
    var esc = function (e) { if (e.key === 'Escape') cerrar(); };
    var capa;
    var cerrar = function () { capa.remove(); document.removeEventListener('keydown', esc); };
    capa = h('div', { class: 'rp-pase-capa', role: 'dialog', 'aria-modal': 'true', onclick: function (e) { if (e.target === capa) cerrar(); } }, [
      h('div', { class: 'rp-pase-caja rp-pase' }, [
        h('button', { type: 'button', class: 'rp-pase-cerrar', 'aria-label': t('textVolver', 'Volver'), onclick: cerrar }, '×'),
        h('p', { class: 'rp-pregunta' }, t('textPase', 'Mi pase de entrada')), h('p', { class: 'rp-hola' }, invitado.nombre), datosInvitado(true), caja,
        h('p', { class: 'rp-ayuda' }, t('textPaseAyuda')),
      ]),
    ]);
    document.body.appendChild(capa); document.addEventListener('keydown', esc);
    qrEn(caja);
  }
  // Familia o grupo con un solo link: cada integrante dice si va
  function integrantes() { return invitado && invitado.integrantes && invitado.integrantes.length > 1 ? invitado.integrantes : null; }
  function cargarPrevia(x) {
    r = vacio();
    r.asiste = x.asiste || '';
    if (x.acompanantes && !/^no$/i.test(x.acompanantes)) { r.conAcomp = 'Si'; r.acomp = x.acompanantes.split(',').map(function (n) { return n.trim(); }); }
    else if (x.acompanantes) r.conAcomp = 'No';
    var ops = t('comidaOpciones', 'No').split('|');
    if (x.comida) { if (ops.indexOf(x.comida) >= 0) r.comida = x.comida; else { r.comida = '__otra'; r.comidaOtra = x.comida; } }
    r.comidaAcomp = x.comida_acomp || ''; r.alcohol = x.alcohol || ''; r.traslado = x.traslado || ''; r.mensaje = x.mensaje || '';
    if (/^\d+$/.test(x.ninos || '')) { r.ninos = 'Si'; r.ninosCant = x.ninos; } else r.ninos = x.ninos || '';
    extras().forEach(function (e) { if (x[e.campo]) r.extras[e.campo] = x[e.campo]; });
    momentos().forEach(function (m) { if (x[m.campo]) r.momentos[m.campo] = x[m.campo]; });
    var fam = integrantes();
    if (fam) { var van = String(x.asisten || '').split(',').map(function (n) { return n.trim(); }); fam.forEach(function (n) { r.van[n] = van.indexOf(n) >= 0 ? 'Si' : 'No'; }); }
  }
  function personasDe(x) {
    if (x.asiste !== 'Si') return 0;
    if (/^\d+$/.test(x.personas || '')) return Number(x.personas);
    return 1 + (x.acompanantes && !/^no$/i.test(x.acompanantes) ? x.acompanantes.split(',').filter(function (n) { return n.trim(); }).length : 0);
  }
  function resumen() {
    var x = invitado.respuesta, n = personasDe(x);
    var fecha = x.creado ? new Date(x.creado).toLocaleDateString(document.documentElement.lang || 'es', { day: 'numeric', month: 'long' }) : '';
    var lineas = [x.asiste === 'Si' ? t('textSiAsiste') : t('textNoAsiste')];
    if (x.asiste === 'Si' && n) lineas.push(n + ' ' + t('textPersonas', 'personas') + (x.asisten ? ': ' + x.asisten : x.acompanantes && !/^no$/i.test(x.acompanantes) ? ': ' + [invitado.nombre].concat(x.acompanantes.split(',')).join(', ') : ''));
    form.replaceChildren(h('div', { class: 'rp-listo rp-resumen' }, [
      h('p', { class: 'rp-hola' }, invitado.nombre), datosInvitado(),
      h('p', { class: 'rp-pregunta' }, t('textYaRespondiste', 'Ya respondiste') + (fecha ? ' · ' + fecha : '')),
      h('div', { class: 'rp-respuesta' }, lineas.map(function (l) { return h('p', {}, l); })),
      x.asiste === 'Si' && invitado.pase ? h('button', { type: 'button', class: 'rp-opcion', onclick: mostrarPase }, '🎟️ ' + t('textPase', 'Mi pase de entrada')) : null,
      h('button', { type: 'button', class: 'rp-siguiente rp-cambiar', onclick: function () { cargarPrevia(x); paso = 0; dibujar(); } }, t('textCambiar', 'Cambiar mi respuesta')),
    ]));
  }
  // Pase de entrada: el QR de su link personal, para que lo escaneen en la puerta
  function mostrarPase() {
    var caja = h('div', { class: 'rp-qr' }, '…');
    form.replaceChildren(h('div', { class: 'rp-listo rp-pase' }, [h('p', { class: 'rp-pregunta' }, t('textPase', 'Mi pase de entrada')), h('p', { class: 'rp-hola' }, invitado.nombre), datosInvitado(true), caja,
      h('p', { class: 'rp-ayuda' }, t('textPaseAyuda')), h('button', { type: 'button', class: 'rp-atras', onclick: reiniciar }, '← ' + t('textVolver', 'Volver'))]));
    qrEn(caja);
  }

  // ¿Cuántos acompañantes puede sumar?
  function maxAcomp() {
    var pases = parseInt(invitado && invitado.pases, 10) || 0;
    if (invitado && invitado.nombre) return pases;
    return parseInt(cfg.maxAcompanantesLibre, 10) || 0;
  }
  var entradaCfg;
  function entrada() {
    if (entradaCfg === undefined) { try { entradaCfg = cfg.entrada ? JSON.parse(cfg.entrada) : null; } catch (e) { entradaCfg = null; } }
    return entradaCfg;
  }
  // Pasos que piden «Entendido» antes de seguir
  var CON_OK = { adultos: 'okAdultos', entrada: 'okEntrada' };
  function casillaOk(id) {
    var k = CON_OK[id];
    var i = h('input', { type: 'checkbox', checked: r[k] ? true : null, onchange: function (e) {
      r[k] = e.target.checked;
      var b = form.querySelector('.rp-siguiente, .rp-enviar'); if (b) b.disabled = !r[k];
    } });
    return h('label', { class: 'rp-entendido' }, [i, h('span', {}, t('textEntendido', 'Entendido'))]);
  }
  function copiar(txt, boton) {
    var hecho = function () { boton.textContent = t('textCopiado', '¡Copiado!'); setTimeout(function () { boton.textContent = t('textCopiar', 'Copiar'); }, 1600); };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(hecho, function () { /* sin permiso */ });
    else { var a = h('textarea', {}, txt); document.body.appendChild(a); a.select(); try { document.execCommand('copy'); hecho(); } catch (e) { /* nada */ } a.remove(); }
  }
  function extras() {
    var lista = [];
    for (var i = 1; i <= 6; i++) { // README (ronda 141): 5 propias + la del lugar libre
      var suf = i === 1 ? '' : String(i);
      if (!si('preguntasExtra' + suf)) continue;
      lista.push({ campo: 'extra' + suf, label: t('labelExtra' + suf), tipo: cfg['extraTipo' + suf], opciones: (cfg['extraOpciones' + suf] || '').split('|').filter(Boolean) });
    }
    return lista;
  }
  // README (ronda 185): «¿Asistirás a la Ceremonia?», «¿Y a la Celebración?»… (uno por lugar que ve el invitado)
  var momentosCfg;
  function momentos() {
    if (momentosCfg === undefined) { try { momentosCfg = cfg.momentos ? JSON.parse(cfg.momentos) : []; } catch (e) { momentosCfg = []; } }
    return momentosCfg;
  }
  // Los pasos según lo que va respondiendo
  function pasos() {
    var p = ['asiste'];
    if (r.asiste === 'No') { if (si('preguntasMensaje')) p.push('mensaje'); return p; }
    if (r.asiste !== 'Si') return p;
    // README (ronda 169): aviso de «solo para adultos» y pago de la entrada, justo después de confirmar
    momentos().forEach(function (m) { p.push('momento:' + m.campo); });
    if (si('adultos')) p.push('adultos');
    if (entrada()) p.push('entrada');
    if (maxAcomp() > 0) p.push('acomp');
    if (si('preguntasComida')) p.push('comida');
    if (si('preguntasAlcohol')) p.push('alcohol');
    if (si('preguntasNinos')) p.push('ninos');
    if (si('preguntasTraslado')) p.push('traslado');
    extras().forEach(function (x) { p.push('extra:' + x.campo); });
    // README (ronda 169): la canción que no puede faltar, con el buscador de canciones.js (sin votos ni lista)
    if (si('preguntasCancion') && window.AiCanciones) p.push('cancion');
    if (si('preguntasMensaje')) p.push('mensaje');
    return p;
  }

  // ── Piezas ──
  function h(tag, attrs, hijos) {
    var e = document.createElement(tag);
    for (var k in attrs || {}) {
      if (attrs[k] == null || attrs[k] === false) continue;
      if (k.indexOf('on') === 0) e.addEventListener(k.slice(2), attrs[k]);
      else if (k === 'class') e.className = attrs[k];
      else if (k === 'html') e.innerHTML = attrs[k];
      else e.setAttribute(k, attrs[k] === true ? '' : attrs[k]);
    }
    [].concat(hijos || []).forEach(function (c) { if (c != null && c !== false) e.appendChild(c.nodeType ? c : document.createTextNode(c)); });
    return e;
  }
  function opciones(valores, actual, alElegir) {
    return h('div', { class: 'rp-opciones' }, valores.map(function (o) {
      return h('button', { type: 'button', class: 'rp-opcion' + (actual === o.v ? ' elegida' : ''), 'aria-pressed': actual === o.v ? 'true' : 'false',
        onclick: function () { alElegir(o.v); } }, o.etiqueta);
    }));
  }
  var SI_NO = function (no) { return [{ v: 'Si', etiqueta: t('textSi', 'Sí') }, { v: 'No', etiqueta: no || t('textNo', 'No') }]; };
  function error(msg) { var e = caja.querySelector('.rp-error'); if (e) { e.textContent = msg; e.hidden = !msg; } }

  // Con link personal: sus pases y su mesa, debajo del nombre
  // README (ronda 179): la mesa se ve si el anfitrión la muestra o en el pase de entrada (enPase)
  function datosInvitado(enPase) {
    if (!invitado || !invitado.nombre) return null;
    var c = window.INVITACION_CONFIG || {}, partes = [];
    var pases = parseInt(invitado.pases, 10) || 0;
    if (pases > 0) partes.push((pases === 1 ? (c.txtPaseExtra || 'Pase extra') : (c.txtPasesExtras || 'Pases extras')) + ': ' + pases);
    if (invitado.mesa && (enPase || invitado.verMesa !== false)) partes.push((c.txtMesaPrefix || 'Mesa') + ' ' + invitado.mesa);
    return partes.length ? h('p', { class: 'rp-datos' }, partes.map(function (x) { return h('span', {}, x); })) : null;
  }

  // ── Cada paso ──
  function contenido(id) {
    var avanzar = function () { siguiente(); };
    if (id === 'asiste' && integrantes()) {
      return [h('p', { class: 'rp-hola' }, invitado.nombre), datosInvitado(), h('p', { class: 'rp-pregunta' }, t('labelQuienes', '¿Quiénes van a asistir?')),
        h('div', { class: 'rp-familia' }, integrantes().map(function (n) {
          return h('div', { class: 'rp-integrante' }, [h('span', {}, n),
            opciones([{ v: 'Si', etiqueta: t('textVa', 'Va') }, { v: 'No', etiqueta: t('textNoVa', 'No va') }], r.van[n], function (v) {
              r.van[n] = v;
              var todos = integrantes().every(function (x) { return r.van[x]; });
              r.asiste = todos ? (integrantes().some(function (x) { return r.van[x] === 'Si'; }) ? 'Si' : 'No') : '';
              dibujar();
            })]);
        }))];
    }
    if (id === 'asiste') {
      var nombre = invitado && invitado.nombre ? null : h('input', { type: 'text', class: 'rp-input', name: 'nombre', maxlength: 120, autocomplete: 'name',
        placeholder: t('labelNombre'), value: r.nombre, oninput: function (e) { r.nombre = e.target.value; } });
      return [invitado && invitado.nombre ? h('p', { class: 'rp-hola' }, invitado.nombre) : null, datosInvitado(), nombre,
        h('p', { class: 'rp-pregunta' }, t('labelAsiste')),
        opciones([{ v: 'Si', etiqueta: t('textSiAsiste') }, { v: 'No', etiqueta: t('textNoAsiste') }], r.asiste, function (v) {
          if (!String(r.nombre).trim()) { error(t('msgCamposVacios')); nombre && nombre.focus(); return; }
          r.asiste = v; avanzar();
        })];
    }
    if (id === 'adultos') return [h('p', { class: 'rp-pregunta' }, t('adultosTitulo')), h('p', { class: 'rp-aviso' }, t('adultosTexto')), casillaOk(id)];
    if (id === 'entrada') {
      var E = entrada();
      return [h('p', { class: 'rp-pregunta' }, E.titulo), E.valor ? h('p', { class: 'rp-valor' }, E.valor) : null, E.texto ? h('p', { class: 'rp-aviso' }, E.texto) : null,
        E.cuentas && E.cuentas.length ? h('div', { class: 'rp-cuentas' }, E.cuentas.map(function (c) {
          var b = h('button', { type: 'button', class: 'rp-copiar' }, t('textCopiar', 'Copiar'));
          b.addEventListener('click', function () { copiar(c.dato, b); });
          return h('div', { class: 'rp-cuenta' }, [h('span', {}, [c.etiqueta ? h('strong', {}, c.etiqueta + ': ') : null, c.dato]), b]);
        })) : null, casillaOk(id)];
    }
    if (id === 'acomp') {
      var max = maxAcomp();
      var lista = h('div', { class: 'rp-acomp', hidden: r.conAcomp !== 'Si' });
      for (var i = 0; i < max; i++) {
        (function (i) {
          lista.appendChild(h('input', { type: 'text', class: 'rp-input', maxlength: 120, placeholder: t('textAcompanante', 'Acompañante') + ' ' + (i + 1),
            value: r.acomp[i] || '', oninput: function (e) { r.acomp[i] = e.target.value; } }));
        })(i);
      }
      return [h('p', { class: 'rp-pregunta' }, t('labelAcompanantesSelect')),
        opciones(SI_NO(t('textNoAcompanantes')), r.conAcomp, function (v) { r.conAcomp = v; if (v === 'No') avanzar(); else { dibujar(); var x = caja.querySelector('.rp-acomp input'); x && x.focus(); } }),
        h('p', { class: 'rp-ayuda', hidden: r.conAcomp !== 'Si' }, t('labelAcompanantesNombres')), lista];
    }
    if (id === 'comida') {
      var ops = t('comidaOpciones', 'No').split('|').map(function (x) { return { v: x, etiqueta: x }; }).concat([{ v: '__otra', etiqueta: t('textOtra', 'Otra') }]);
      var otra = h('input', { type: 'text', class: 'rp-input', maxlength: 200, placeholder: t('textDetalle'), value: r.comidaOtra, hidden: r.comida !== '__otra',
        oninput: function (e) { r.comidaOtra = e.target.value; } });
      var acomp = r.conAcomp === 'Si' && r.acomp.some(function (x) { return x && x.trim(); });
      return [h('p', { class: 'rp-pregunta' }, t('labelComida')),
        opciones(ops, r.comida, function (v) { r.comida = v; if (v === '__otra' || acomp) { dibujar(); var x = caja.querySelector('.rp-input'); x && x.focus(); } else avanzar(); }), otra,
        acomp ? h('textarea', { class: 'rp-input', rows: 2, maxlength: 300, placeholder: t('labelComidaAcomp'), oninput: function (e) { r.comidaAcomp = e.target.value; } }, r.comidaAcomp) : null];
    }
    if (id === 'alcohol') return [h('p', { class: 'rp-pregunta' }, t('labelAlcohol')), opciones(SI_NO(), r.alcohol, function (v) { r.alcohol = v; avanzar(); })];
    if (id === 'ninos') {
      var cant = h('input', { type: 'number', class: 'rp-input rp-numero', min: 1, max: 20, inputmode: 'numeric', placeholder: t('labelNinosInput'), value: r.ninosCant,
        hidden: r.ninos !== 'Si', oninput: function (e) { r.ninosCant = e.target.value; } });
      return [h('p', { class: 'rp-pregunta' }, t('labelNinos')),
        opciones(SI_NO(), r.ninos, function (v) { r.ninos = v; if (v === 'No') avanzar(); else { dibujar(); var x = caja.querySelector('.rp-numero'); x && x.focus(); } }), cant];
    }
    if (id === 'traslado') return [h('p', { class: 'rp-pregunta' }, t('labelTraslado')), t('sublabelTraslado') ? h('p', { class: 'rp-ayuda' }, t('sublabelTraslado')) : null,
      opciones(SI_NO(t('textNoTraslado')), r.traslado, function (v) { r.traslado = v; avanzar(); })];
    if (id.indexOf('momento:') === 0) {
      var mo = momentos().filter(function (m) { return m.campo === id.slice(8); })[0];
      return [h('p', { class: 'rp-pregunta' }, mo.pregunta), opciones(SI_NO(), r.momentos[mo.campo], function (v) { r.momentos[mo.campo] = v; avanzar(); })];
    }
    if (id.indexOf('extra:') === 0) {
      var x = extras().filter(function (e) { return e.campo === id.slice(6); })[0];
      if (x.opciones.length) return [h('p', { class: 'rp-pregunta' }, x.label), opciones(x.opciones.map(function (o) { return { v: o, etiqueta: o }; }), r.extras[x.campo], function (v) { r.extras[x.campo] = v; avanzar(); })];
      return [h('p', { class: 'rp-pregunta' }, x.label), h('textarea', { class: 'rp-input', rows: 2, maxlength: 400, oninput: function (e) { r.extras[x.campo] = e.target.value; } }, r.extras[x.campo] || '')];
    }
    if (id === 'cancion') {
      var TC = window.AiCanciones.textos || {};
      if (r.cancion) {
        var c = r.cancion;
        return [h('p', { class: 'rp-pregunta' }, t('labelCancion')), h('div', { class: 'rp-cancion-elegida' }, [
          c.tapa ? h('img', { src: c.tapa, alt: '', width: 40, height: 40 }) : h('span', { class: 'ai-cn-sintapa', 'aria-hidden': 'true' }, '♫'),
          h('span', { class: 'ai-cn-txt' }, [h('b', {}, c.titulo), h('small', {}, c.artista)]),
          h('button', { type: 'button', onclick: function () { r.cancion = null; dibujar(); var x = caja.querySelector('.rp-buscar input'); x && x.focus(); } }, TC.quitar || '×')])];
      }
      var input = h('input', { type: 'search', class: 'rp-input', maxlength: 60, autocomplete: 'off', placeholder: TC.buscar || '' });
      var ul = h('ul', { class: 'ai-cn-res', role: 'listbox', hidden: true });
      window.AiCanciones.buscador(input, ul, function (x) { if (x) { r.cancion = x; dibujar(); } });
      return [h('p', { class: 'rp-pregunta' }, t('labelCancion')), t('sublabelCancion') ? h('p', { class: 'rp-ayuda' }, t('sublabelCancion')) : null, h('div', { class: 'rp-buscar' }, [input, ul])];
    }
    if (id === 'mensaje') return [h('p', { class: 'rp-pregunta' }, t('labelMensaje')),
      h('textarea', { class: 'rp-input rp-mensaje', rows: 4, maxlength: 600, placeholder: t('placeholderMensaje'), oninput: function (e) { r.mensaje = e.target.value; } }, r.mensaje)];
    return [];
  }

  function dibujar() {
    var lista = pasos();
    if (paso >= lista.length) paso = lista.length - 1;
    var id = lista[paso];
    var ultimo = paso === lista.length - 1 && r.asiste !== '';
    caja = h('div', { class: 'rp-paso', 'data-paso': id });
    var puntos = h('div', { class: 'rp-puntos', 'aria-hidden': 'true' }, lista.map(function (_, i) { return h('span', { class: i === paso ? 'activo' : i < paso ? 'hecho' : '' }); }));
    contenido(id).forEach(function (c) { if (c) caja.appendChild(c); });
    caja.appendChild(h('p', { class: 'rp-error', role: 'alert', hidden: true }));
    var nav = h('div', { class: 'rp-nav' }, [
      paso > 0 ? h('button', { type: 'button', class: 'rp-atras', onclick: function () { paso--; dibujar(); } }, '← ' + t('textAtras', 'Atrás')) : h('span'),
      ultimo ? h('button', { type: 'submit', class: 'rp-enviar' }, t('textBtnSubmit', 'Enviar'))
        : (id === 'asiste' && !integrantes() ? null : h('button', { type: 'button', class: 'rp-siguiente', onclick: siguiente }, t('textSiguiente', 'Siguiente') + ' →')),
    ]);
    form.replaceChildren(caja, nav, puntos);
    // README (ronda 169): sin tildar «Entendido», no se puede seguir
    if (CON_OK[id] && !r[CON_OK[id]]) { var b = nav.querySelector('.rp-siguiente, .rp-enviar'); if (b) b.disabled = true; }
  }
  function siguiente() {
    var lista = pasos();
    if (lista[paso] === 'asiste' && !r.asiste) { error(integrantes() ? t('labelQuienes') : t('msgCamposVacios')); return; }
    if (CON_OK[lista[paso]] && !r[CON_OK[lista[paso]]]) return;
    if (paso < lista.length - 1) { paso++; dibujar(); } else dibujar();
    var foco = form.querySelector('.rp-input, .rp-opcion'); if (foco && foco.focus) foco.focus({ preventScroll: true });
  }

  // ── Enviar ──
  form.addEventListener('submit', function (e) {
    e.preventDefault();
    var btn = form.querySelector('.rp-enviar'); if (!btn || btn.disabled) return;
    var datos = { nombre: r.nombre.trim(), asiste: r.asiste }, labels = { nombre: t('labelNombre', 'Nombre'), asiste: t('labelAsiste', 'Asistirá') };
    var poner = function (campo, valor, label) { if (valor != null && String(valor).trim() !== '') { datos[campo] = String(valor).trim(); labels[campo] = label; } };
    var fam = integrantes();
    if (fam && r.asiste === 'Si') {
      var van = fam.filter(function (n) { return r.van[n] === 'Si'; });
      poner('asisten', van.join(', '), t('labelQuienes', 'Asisten'));
      var noVan = fam.filter(function (n) { return r.van[n] !== 'Si'; });
      if (noVan.length) poner('no_asisten', noVan.join(', '), t('textNoVa', 'No va'));
      var extrasN = r.conAcomp === 'Si' ? r.acomp.slice(0, maxAcomp()).filter(function (x) { return x && x.trim(); }).length : 0;
      poner('personas', String(van.length + extrasN), t('textPersonas', 'Personas'));
    }
    if (r.asiste === 'Si') {
      var nombres = r.acomp.slice(0, maxAcomp()).map(function (x) { return (x || '').trim(); }).filter(Boolean);
      if (r.conAcomp === 'No' || (maxAcomp() > 0 && !nombres.length && r.conAcomp)) poner('acompanantes', t('textNoAcompanantes', 'No'), t('labelAcompanante', 'Acompañantes'));
      else if (nombres.length) poner('acompanantes', nombres.join(', '), t('labelAcompanante', 'Acompañantes'));
      poner('comida', r.comida === '__otra' ? (r.comidaOtra || t('textOtra', 'Otra')) : r.comida, t('labelComida', 'Restricción alimentaria'));
      poner('comida_acomp', r.comidaAcomp, t('labelComidaAcomp', 'Restricción de acompañantes'));
      poner('alcohol', r.alcohol, t('labelAlcohol', 'Alcohol'));
      poner('ninos', r.ninos === 'Si' && r.ninosCant ? r.ninosCant : r.ninos, t('labelNinos', 'Niños'));
      poner('traslado', r.traslado, t('labelTraslado', 'Traslado'));
      momentos().forEach(function (m) { poner(m.campo, r.momentos[m.campo], m.pregunta); });
      extras().forEach(function (x) { poner(x.campo, r.extras[x.campo], x.label); });
      if (r.cancion) poner('cancion', r.cancion.titulo + ' — ' + r.cancion.artista, t('labelCancion', 'Canción'));
    }
    poner('mensaje', r.mensaje, t('labelMensaje', 'Mensaje'));
    var fd = new FormData();
    fd.set('event_id', (window.INVITACION_CONFIG && window.INVITACION_CONFIG.event_id) || '');
    fd.set('inv', inv);
    for (var k in datos) fd.set(k, datos[k]);
    fd.set('labels', JSON.stringify(labels));
    if (r.asiste === 'Si' && r.cancion) { fd.set('cancion_titulo', r.cancion.titulo); fd.set('cancion_artista', r.cancion.artista); fd.set('cancion_tapa', r.cancion.tapa || ''); }
    btn.disabled = true; var original = btn.textContent; btn.textContent = t('textEnviando', 'Enviando…');
    var listo = function (prueba, paseUrl) {
      if (invitado && invitado.codigo && !prueba) { invitado.respuesta = Object.assign({ creado: new Date().toISOString() }, datos); tarjeta(); }
      form.replaceChildren(h('div', { class: 'rp-listo' }, [h('p', { class: 'rp-listo-icono', 'aria-hidden': 'true' }, r.asiste === 'Si' ? '🎉' : '💌'),
        h('p', {}, r.asiste === 'Si' ? t('msgOk') : t('msgNoAsiste')), prueba ? h('p', { class: 'rp-ayuda' }, t('msgPrueba', 'Vista previa: esta respuesta no se guarda.')) : null,
        r.asiste === 'Si' && invitado && invitado.pase && !prueba ? h('button', { type: 'button', class: 'rp-opcion', onclick: mostrarPase }, '🎟️ ' + t('textPase', 'Mi pase de entrada')) : null,
        paseUrl ? botonPaseLibre(paseUrl) : null, paseUrl ? h('p', { class: 'rp-ayuda' }, t('textPaseAyuda')) : null]));
    };
    // Vista previa del panel: se puede recorrer entero, pero no se manda
    if (window.INVITACION_CONFIG && window.INVITACION_CONFIG.prueba) { listo(true); return; }
    fetch(url, { method: 'POST', body: fd }).then(function (x) {
      return x.json().catch(function () { return { result: 'error' }; });
    }).then(function (res) {
      if (res.result !== 'ok') throw Object.assign(new Error('rsvp'), { lleno: !!res.lleno, acceso: !!res.acceso, respondio: true });
      // Para atar después la canción que sugiera a su nombre (sin link personal)
      try { localStorage.setItem('ai-nombre-' + fd.get('event_id'), datos.nombre || ''); } catch (e) { /* sin almacenamiento */ }
      if (res.pase) { try { localStorage.setItem(claveEvento(), JSON.stringify({ url: res.pase, nombre: datos.nombre || '' })); } catch (e) { /* sin almacenamiento */ } }
      listo(!!res.prueba, res.pase);
    }).catch(function (err) {
      btn.disabled = false; btn.textContent = original;
      error(err.lleno ? t('msgLleno') : err.acceso ? t('msgAcceso', t('msgError')) : err.respondio ? t('msgRespuestaInvalida', t('msgError')) : t('msgError'));
    });
  });

  // Cada vez que se abre, desde el principio (si todavía no envió)
  window.addEventListener('ai-modal-abierto', function (e) { if (e.detail && e.detail.id === '#confirmar-rsvp' && (!form.querySelector('.rp-listo') || (invitado && invitado.respuesta))) reiniciar(); });
  reiniciar();
  // El botón lo pinta rsvp-fecha-fin-evento.js (abierto o cerrado): se repasa cuando terminó de cargar todo
  window.addEventListener('load', tarjeta);
});

// ── Sugerir canciones (formulario de la sección Canciones) ──
function enviarCancion() {
  var cfg = (document.getElementById('canciones-config') || {}).dataset || {};
  var input = document.getElementById('input-cancion'), btn = document.getElementById('btn-cancion');
  var cancion = input.value.trim();
  if (!cancion) { mostrarMsgCancion(cfg.msgVacio, 'error'); return; }
  btn.disabled = true; btn.textContent = cfg.msgEnviando;
  var fd = new FormData();
  fd.set('action', 'cancion'); fd.set('event_id', window.INVITACION_CONFIG && window.INVITACION_CONFIG.event_id); fd.set('cancion', cancion);
  try { var quien = localStorage.getItem('ai-nombre-' + fd.get('event_id')); if (quien) fd.set('nombre', quien); } catch (e) { /* sin almacenamiento */ }
  if (window.INVITADO_DATA && window.INVITADO_DATA.nombre && !fd.get('nombre')) fd.set('nombre', window.INVITADO_DATA.nombre);
  fetch(window.INVITACION_CONFIG && window.INVITACION_CONFIG.rsvp_url, { method: 'POST', body: fd })
    .then(function (r) { return r.json(); })
    .then(function (data) { btn.disabled = false; btn.textContent = cfg.textoBtn; if (data.result === 'ok') { input.value = ''; mostrarMsgCancion(cfg.msgOk, 'ok'); } else mostrarMsgCancion(cfg.msgError, 'error'); })
    .catch(function () { btn.disabled = false; btn.textContent = cfg.textoBtn; mostrarMsgCancion(cfg.msgErrorConexion, 'error'); });
}
function mostrarMsgCancion(texto, tipo) {
  var msg = document.getElementById('msg-cancion');
  msg.textContent = texto; msg.style.display = 'block'; msg.style.color = tipo === 'ok' ? 'green' : 'crimson';
  setTimeout(function () { msg.style.display = 'none'; }, 5000);
}
