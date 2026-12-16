/* Amo Invitar 2.0 · lo que la invitación hace en el navegador.
   Los datos vienen en window.INV (los pone el motor). Abierto el modelo
   suelto en Dreamweaver no hay INV y no hace nada. */
(function () {
  var INV = window.INV;
  if (!INV) return;

  // Videos de fondo del diseño (Disco): esperan al sobre o a la ventana de bienvenida; sin ninguno de los dos, cargan ya
  function cargarVideosFondo() { [].forEach.call(document.querySelectorAll('iframe[data-sobre-src]'), function (f) { f.src = f.getAttribute('data-sobre-src'); f.removeAttribute('data-sobre-src'); }); }
  var bv = document.getElementById('ai-bienvenida');
  if (!document.getElementById('sobre') && (!bv || bv.hidden || getComputedStyle(bv).display === 'none')) cargarVideosFondo();
  // Nunca queda sin video: aunque el sobre o la bienvenida sigan cerrados, a los 4 s de cargar la página se pide igual
  addEventListener('load', function () { setTimeout(cargarVideosFondo, 4000); });

  // Cuenta regresiva
  if (INV.cuenta && window.jQuery && jQuery.fn.countdown) {
    var tx = INV.textos;
    jQuery('#clock-b').countdown(INV.cuenta).on('update.countdown', function (e) {
      // El formato propio del diseño (data-formato, con {d} {dias} {h} {horas} {m} {min} {s} {seg})
      var f = this.getAttribute('data-formato');
      if (f) {
        jQuery(this).html(f.replace('{d}', e.strftime('%-D')).replace('{dias}', e.offset.totalDays === 1 ? tx.dia : tx.dias)
          .replace('{h}', e.strftime('%H')).replace('{horas}', tx.horas).replace('{m}', e.strftime('%M')).replace('{min}', tx.min)
          .replace('{s}', e.strftime('%S')).replace('{seg}', tx.seg));
        return;
      }
      jQuery(this).html(e.strftime(
        '<div class="holder m-2"><span class="font-weight-lighter mb-2">%-D</span> ' + (e.offset.totalDays === 1 ? tx.dia : tx.dias) + '</div>' +
        '<div class="holder m-2"><span class="font-weight-lighter mb-2">%H</span> ' + tx.horas + '</div>' +
        '<div class="holder m-2"><span class="font-weight-lighter mb-2">%M</span> ' + tx.min + '</div>' +
        '<div class="holder m-2"><span class="font-weight-lighter mb-2">%S</span> ' + tx.seg + '</div>'));
    });
  }

  // Cuenta regresiva con casilleros propios del diseño (#days #hours #minutes #seconds, p. ej. Graffiti)
  if (INV.cuenta && !document.getElementById('clock-b') && document.getElementById('days')) {
    var fin = new Date(INV.cuenta.replace(/\//g, '-').replace(' ', 'T')).getTime();
    var poner = function (id, n) { var el = document.getElementById(id); if (el) el.textContent = n < 10 && id !== 'days' ? '0' + n : String(n); };
    var tic = function () {
      var r = Math.max(0, fin - Date.now());
      poner('days', Math.floor(r / 864e5)); poner('hours', Math.floor(r / 36e5) % 24); poner('minutes', Math.floor(r / 6e4) % 60); poner('seconds', Math.floor(r / 1e3) % 60);
    };
    tic(); setInterval(tic, 1000);
  }

  // README (ronda 178): al terminar la cuenta regresiva (o si ya pasó al abrir la invitación), en todos los diseños se
  // esconde el contador y su título («Faltan», «Despegamos en»…) y va un mensaje en su lugar, con la letra y el color
  // del diseño, achicado hasta que entra en el lugar del contador
  if (INV.cuenta && INV.textos && INV.textos.final) {
    var finCuenta = new Date(INV.cuenta.replace(/\//g, '-').replace(' ', 'T')).getTime();
    var ajustarFin = function () {
      var m = document.querySelector('.ai-cuenta-fin');
      if (!m || !m.offsetWidth) return;
      var maxH = Math.max(+m.getAttribute('data-alto') || 0, 46), fs = Math.min(34, Math.max(22, maxH * 0.5));
      m.style.fontSize = fs + 'px';
      while ((m.scrollWidth > m.clientWidth + 1 || m.offsetHeight > maxH) && fs > 13) { fs *= 0.93; m.style.fontSize = fs + 'px'; }
    };
    var terminarCuenta = function () {
      if (document.querySelector('.ai-cuenta-fin')) return;
      var c = document.getElementById('clock-b') || document.querySelector('.flip-countdown');
      var d = document.getElementById('days'), s = document.getElementById('seconds') || document.getElementById('minutes');
      if (!c && d) { c = d; while (c.parentElement && s && !c.contains(s)) c = c.parentElement; }
      if (!c || !c.parentNode) return;
      var m = document.createElement('p');
      m.className = 'ai-cuenta-fin';
      m.textContent = INV.textos.final;
      m.setAttribute('data-alto', c.offsetHeight || 0);
      var marcados = [].slice.call(document.querySelectorAll('[data-ai-cuenta]'));
      var titulos = marcados.filter(function (x) { return !x.contains(c) && !c.contains(x) && x.textContent.trim().length <= 40; });
      // el color y la letra: los del título de la cuenta («Faltan»), que está sobre el mismo fondo; si no hay, los del contador
      var muestra = titulos.filter(function (x) { return x.offsetWidth && x.textContent.trim(); })[0] || c;
      var tw = document.createTreeWalker(muestra, NodeFilter.SHOW_TEXT, { acceptNode: function (n) { return n.nodeValue.trim() ? 1 : 3; } }), tn = tw.nextNode();
      var cs = getComputedStyle(tn && tn.parentElement ? tn.parentElement : muestra); // el del texto mismo (Travel: el título oscuro dentro de una caja blanca)
      if (c.offsetWidth >= 300) m.style.padding = '0 7%'; // a lo ancho de la pantalla (Rockabilly: la cinta es más angosta)
      m.style.color = cs.color; m.style.fontFamily = cs.fontFamily; m.style.textShadow = cs.textShadow;
      c.parentNode.insertBefore(m, c);
      c.style.display = 'none';
      titulos.forEach(function (x) { x.style.display = 'none'; });
      // el título suelto dentro de la caja de la cuenta (Minimal: «falta»)
      marcados.forEach(function (x) { if (x.contains(c)) [].forEach.call(x.childNodes, function (n) { if (n.nodeType === 3 && n.nodeValue.trim().length <= 40) n.nodeValue = ''; }); });
      if (!document.getElementById('ai-cuenta-fin-css')) document.head.insertAdjacentHTML('beforeend', '<style id="ai-cuenta-fin-css">.ai-cuenta-fin{display:block;width:100%;max-width:100%;margin:.35em auto;padding:0 .3em;box-sizing:border-box;color:inherit;font-weight:inherit;line-height:1.15;text-align:center;text-wrap:balance;overflow-wrap:normal;word-break:normal;hyphens:none}</style>');
      ajustarFin();
    };
    var faltaFin = finCuenta - Date.now();
    if (!(faltaFin > 0)) {
      if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', terminarCuenta); else terminarCuenta();
    } else if (faltaFin < 2147483000) setTimeout(terminarCuenta, faltaFin + 1200);
    addEventListener('load', ajustarFin);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarFin);
    addEventListener('resize', function () { clearTimeout(ajustarFin.t); ajustarFin.t = setTimeout(ajustarFin, 200); });
  }

  // Botones "Agendar": menú propio (Google, Apple, Outlook, .ics), sin librerías externas
  var tx2 = INV.textos || {};
  function isoGuiones(x) { return x.replace(/^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/, '$1-$2-$3T$4:$5:$6Z'); }
  // README (ronda 74): Apple / otros con el .ics que sirve el servidor (el iPhone abre «Agregar evento» de su app)
    var MOVIL = window.matchMedia && window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  function enlaces(c) {
    var q = encodeURIComponent, det = c.descripcion + '\n' + location.href.split('#')[0];
    var ics = '/api/agendar.ics?' + ['t=' + q(c.titulo), 'i=' + q(c.inicio), 'f=' + q(c.fin || c.inicio), 'l=' + q(c.lugar || ''), 'd=' + q(det)].join('&');
    var outlook = 'https://outlook.live.com/calendar/0/action/compose?subject=' + q(c.titulo) + (c.todoElDia ? '&allday=true&startdt=' + c.inicio.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') + '&enddt=' + c.fin.replace(/^(\d{4})(\d{2})(\d{2})$/, '$1-$2-$3') : '&startdt=' + isoGuiones(c.inicio) + '&enddt=' + isoGuiones(c.fin || c.inicio)) + '&location=' + q(c.lugar) + '&body=' + q(det);
    var google = 'https://calendar.google.com/calendar/render?action=TEMPLATE&text=' + q(c.titulo) + '&dates=' + c.inicio + '/' + (c.fin || c.inicio) + '&details=' + q(det) + '&location=' + q(c.lugar);
    // README (ronda 76): como el botón de la página vieja (add-to-calendar-button 1): Google con render?action=TEMPLATE,
    // abierto con window.open (Android lo pasa a la app de Google Calendar). README (ronda 77): las cuatro opciones siempre,
    // cada una con su ícono en negro
    return [
      [tx2.google, google, false, 'icon-google'],
      [tx2.apple, ics, true, 'icon-apple'],
      [tx2.outlook, outlook, false, 'icon-windows'],
      [tx2.otro, ics, true, 'icon-calendar-plus-o']
    ];
  }
  var estilo = document.createElement('style');
  estilo.textContent = '.agendar-menu{position:absolute;z-index:100001;min-width:220px;background:#fff;border-radius:12px;box-shadow:0 8px 30px rgba(0,0,0,.18);padding:6px;text-align:left;font-family:Jost,system-ui,sans-serif}' +
    '.agendar-menu a,.agendar-menu button{display:block;width:100%;box-sizing:border-box;padding:10px 14px;border:0;background:none;border-radius:8px;color:#212529;text-decoration:none;font-size:.95rem;text-align:left;font-family:inherit;cursor:pointer}' +
    '.agendar-menu a:hover,.agendar-menu a:focus,.agendar-menu button:hover{background:rgba(0,0,0,.06)}' +
    '.agendar-menu .agendar-cancelar{text-align:center;color:#6c757d;margin-top:4px;border-top:1px solid rgba(0,0,0,.08);border-radius:0 0 8px 8px}' +
    '.agendar-menu .agendar-cancelar::first-letter{text-transform:uppercase}' +
    '.agendar-menu a{display:flex;align-items:center;gap:12px}.agendar-menu .agendar-ico{flex:none;width:20px;font-size:18px;line-height:1;color:#000;text-align:center}' +
    '.agendar-menu.hoja a{justify-content:flex-start;padding-left:28px}' +
    // Celular: hoja desde abajo, siempre a la vista, con el fondo oscurecido
    '.agendar-fondo{position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.35)}' +
    '.agendar-menu.hoja{position:fixed;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom));top:auto;min-width:0;border-radius:16px;padding:8px}' +
    '.agendar-menu.hoja a,.agendar-menu.hoja button{padding:14px 16px;font-size:1.05rem;text-align:center}';
  document.head.appendChild(estilo);
  function cerrarMenu() { var m = document.querySelector('.agendar-menu'); if (m) m.remove(); var f = document.querySelector('.agendar-fondo'); if (f) f.remove(); }
  [].forEach.call(document.querySelectorAll('[data-agendar]'), function (b) {
    var cfg = INV.calendarios && INV.calendarios[b.getAttribute('data-agendar')];
    if (!cfg) { b.remove(); return; }
    b.setAttribute('aria-haspopup', 'menu');
    b.addEventListener('click', function (e) {
      e.stopPropagation(); e.preventDefault();
      if (document.querySelector('.agendar-menu')) { cerrarMenu(); return; }
      // README (ronda 121): si el botón está dentro de un modal (<dialog> de Civil, Party y otros), el menú se agrega dentro
      // del mismo <dialog>: el modal está en la capa superior del navegador y tapaba al menú, que se abría por detrás
      var caja = (b.closest && b.closest('dialog[open]')) || document.body;
      var m = document.createElement('div');
      m.className = 'agendar-menu' + (MOVIL ? ' hoja' : ''); m.setAttribute('role', 'menu');
      enlaces(cfg).forEach(function (x) {
        var a = document.createElement('a');
        var ico = document.createElement('i'); ico.className = 'agendar-ico ' + x[3]; ico.setAttribute('aria-hidden', 'true');
        a.appendChild(ico); a.appendChild(document.createTextNode(x[0])); a.href = x[1]; a.setAttribute('role', 'menuitem');
        // El .ics se abre en la misma pestaña (el sistema lo pasa a su app de calendario); Google y Outlook, en otra
        // Google y Outlook: con window.open, como el botón viejo (con el link en otra pestaña, Android cerraba el aviso de la app)
        if (x[2] === false) a.addEventListener('click', function (ev) { ev.preventDefault(); var w = window.open(x[1], '_blank'); if (w) w.focus(); else location.href = x[1]; setTimeout(cerrarMenu, 300); });
        else a.addEventListener('click', function () { setTimeout(cerrarMenu, 300); });
        m.appendChild(a);
      });
      if (MOVIL) {
        var c = document.createElement('button'); c.type = 'button'; c.className = 'agendar-cancelar'; c.textContent = tx2.cerrar || '✕'; c.addEventListener('click', cerrarMenu); m.appendChild(c);
        var fondo = document.createElement('div'); fondo.className = 'agendar-fondo'; fondo.addEventListener('click', cerrarMenu); caja.appendChild(fondo);
        caja.appendChild(m);
        return;
      }
      caja.appendChild(m);
      // Computadora: debajo del botón; si no entra abajo, arriba
      var r = b.getBoundingClientRect(), alto = m.offsetHeight, vh = window.innerHeight;
      var izq = Math.max(8, Math.min(r.left + r.width / 2 - m.offsetWidth / 2, document.documentElement.clientWidth - m.offsetWidth - 8));
      var arriba = r.bottom + 6 + alto > vh - 8 && r.top - 6 - alto > 8;
      // README (ronda 121): dentro de un modal el menú va fijo a la pantalla (si no, al deslizar el modal se despega)
      var fijo = caja !== document.body;
      if (fijo) m.style.position = 'fixed';
      m.style.left = (izq + (fijo ? 0 : window.scrollX)) + 'px';
      m.style.top = ((arriba ? r.top - 6 - alto : r.bottom + 6) + (fijo ? 0 : window.scrollY)) + 'px';
      m.querySelector('a').focus();
    });
  });
  document.addEventListener('click', function (e) { if (!e.target.closest || !e.target.closest('.agendar-menu')) cerrarMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape') cerrarMenu(); });

  // Mapas: el iframe se carga recién al abrir el modal
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fancybox][data-src^="#map"]');
    if (!b) return;
    var f = document.querySelector(b.getAttribute('data-src') + ' iframe[data-src]');
    if (f) { f.src = f.getAttribute('data-src'); f.removeAttribute('data-src'); }
  }, true);

  // Álbum de fotos: el modal va al final del body y el iframe se carga al abrir
  var qr = document.getElementById('qr');
  if (qr && qr.parentNode !== document.body) document.body.appendChild(qr);
  document.addEventListener('click', function (e) {
    if (!e.target.closest || !e.target.closest('[data-target="#qr"]')) return;
    var f = document.querySelector('#qr iframe[data-src]');
    if (f) { f.src = f.getAttribute('data-src'); f.removeAttribute('data-src'); }
  });

  // Música: arranca en el segundo que eligió el cliente
  var audio = document.getElementById('audio');
  var inicio = audio && parseFloat(audio.getAttribute('data-inicio'));
  if (inicio > 0) audio.addEventListener('loadedmetadata', function () { if (audio.currentTime < inicio) audio.currentTime = inicio; }, { once: true });

  // Nombres de portada (data-ajustar): ningún nombre se sale de su lugar.
  //   · El título se limita al ancho disponible (una fracción de la caja), así los
  //     nombres largos bajan a otra línea dentro del aro y no por fuera.
  //   · Si igual algo no entra (una palabra larga, el círculo del "&" al final de la
  //     línea) o quedan más de 2 líneas, se achica la letra de a poco…
  //   · …hasta un mínimo que se sigue leyendo bien en un celular (26px o el 45%).
  // data-ajustar-en: la caja de referencia (el aro de la Basic); si no, la sección.
  // Vale para todos los modelos: alcanza con poner data-ajustar en el título.
  function medidas(h) {
    var r = document.createRange(); r.selectNodeContents(h);
    var rs = r.getClientRects(), izq = Infinity, der = -Infinity, tops = [];
    for (var i = 0; i < rs.length; i++) {
      if (!rs[i].width) continue;
      izq = Math.min(izq, rs[i].left); der = Math.max(der, rs[i].right);
      var c = rs[i].top + rs[i].height / 2;
      if (!tops.some(function (t) { return Math.abs(t - c) < rs[i].height * 0.45; })) tops.push(c);
    }
    return { ancho: der > izq ? der - izq : 0, lineas: tops.length };
  }
  // El modelo de la página (por su hoja de estilos)
  var MODELO = ((document.querySelector('link[href*="/modelos/"][href$="estilo.css"]') || {}).getAttribute || function () { return ''; }).call(document.querySelector('link[href*="/modelos/"][href$="estilo.css"]'), 'href') || '';
  MODELO = (MODELO.match(/\/modelos\/([^/]+)\//) || [])[1] || '';
  // Para los ajustes de cada modelo en la hoja común (README ronda 29: Rouge con más interlineado)
  if (MODELO) document.documentElement.setAttribute('data-modelo', MODELO);
  // Modelos con los dos nombres en una línea: hasta qué fracción de la letra del diseño se puede achicar
  var UNA_LINEA = { 'std-classic': [0.5, 0.95, 1], rockabilly: [0.45, 0.86], rouge: [0.27, 0.92], oliva: [0.45, 0.86], garden: [0.4, 0.66], hojas: [0.4, 0.66], travel: [0.4, 0.9], aquarella: [0.5, 0.88], minimal: [0.5, 0.88], sky: [0.5, 0.74], lovestory: [0.42, 0.86], black: [0.3, 0.88, 0, 17, 1], white: [0.3, 0.88, 0, 17, 1] };
  // README (ronda 116): White y Black priorizan la línea única (cuarto valor: letra mínima en px, por defecto 22; quinto: si
  // igual van en varias líneas, usan el mismo ancho que la línea única y no la fracción del diseño)
  // Modelos donde el "&" ya va en su propia línea con su espacio (Elegance: el círculo entre los nombres)
  var SIN_TRES = { elegance: 1, style: 1 };
  function ajustarNombres() {
    document.querySelectorAll('[data-ajustar]').forEach(function (h) {
      h.style.fontSize = ''; h.style.maxWidth = ''; h.style.marginLeft = ''; h.style.marginRight = ''; h.classList.remove('ai-nombres-3', 'ai-nombres-2'); h.style.whiteSpace = '';
      h.querySelectorAll('br').forEach(function (b) { b.style.display = ''; });
      // Los espacios duros alrededor del "&" (Save The Date Classic) van en un span: en tres líneas se ocultan (si no,
      // cada uno ocupa un renglón vacío)
      [].slice.call(h.childNodes).forEach(function (n) {
        if (n.nodeType === 3 && /\u00a0/.test(n.textContent) && !n.textContent.replace(/[\s\u00a0]/g, '')) {
          var e = document.createElement('span'); e.className = 'ai-esp'; e.textContent = n.textContent; h.replaceChild(e, n);
        }
      });
      h.querySelectorAll('span').forEach(function (x) { x.style.letterSpacing = ''; });
      if (!h.offsetParent) return; // oculto (otra portada): se ajusta cuando se vea
      var propia = h.getAttribute('data-ajustar-en') && h.closest(h.getAttribute('data-ajustar-en'));
      var caja = propia || h.closest('.container, section') || h.parentElement;
      // Una caja propia (un círculo, un marco) cuenta por su lado más corto
      var base = propia ? Math.min(caja.clientWidth, caja.clientHeight || caja.clientWidth) : caja.clientWidth;
      // En la computadora, la fracción propia del diseño (data-ajustar-pc: el marco es más angosto que la sección)
      var fr = (innerWidth >= 768 && h.getAttribute('data-ajustar-pc')) || h.getAttribute('data-ajustar');
      var disponible = Math.floor(base * (parseFloat(fr) || 0.9));
      // README (ronda 179): nunca más ancho que la caja donde está (Estilo y Oro: el marco del cierre es más angosto que la sección)
      if (!propia && h.parentElement) { var ps = getComputedStyle(h.parentElement), interior = h.parentElement.clientWidth - parseFloat(ps.paddingLeft) - parseFloat(ps.paddingRight); if (interior > 60) disponible = Math.min(disponible, Math.floor(interior)); }
      h.style.maxWidth = disponible + 'px';
      // Respeta la alineación del diseño (Armonía y B&N a la izquierda, Beach a la derecha, el resto al centro).
      // Se mide dónde queda el texto en el diseño (la primera vez, antes de tocar nada): el text-align solo no
      // alcanza, en Aquarella o Amanecer el centrado viene de la caja
      // Se mide con un texto corto de prueba en lugar de los nombres: un nombre largo llena el ancho y parecía centrado
      // (Beach a la derecha, Armonía y B&N a la izquierda quedaban al centro)
      if (!h.dataset.alinear) {
        var mx = h.style.maxWidth; h.style.maxWidth = '';
        var antes = document.createDocumentFragment(); while (h.firstChild) antes.appendChild(h.firstChild);
        var prueba = document.createElement('span'); prueba.textContent = 'Ana'; h.appendChild(prueba);
        var t = prueba.getBoundingClientRect(), pr = h.getBoundingClientRect(), w = pr.width || 1;
        h.removeChild(prueba); h.appendChild(antes);
        var c = (t.left + t.right) / 2 - (pr.left + pr.right) / 2;
        h.dataset.alinear = Math.abs(c) < w * 0.1 ? 'centro' : (t.left - pr.left < w * 0.2 ? 'izq' : (pr.right - t.right < w * 0.2 ? 'der' : 'centro'));
        h.style.maxWidth = mx;
      }
      var al = h.dataset.alinear;
      // con prioridad: clases como .m-0 (Aquarella) traen !important
      h.style.setProperty('margin-left', al === 'izq' ? '0' : 'auto', 'important');
      h.style.setProperty('margin-right', al === 'der' ? '0' : 'auto', 'important');
      h.style.textAlign = al === 'izq' ? 'left' : al === 'der' ? 'right' : 'center';
      var fs0 = parseFloat(getComputedStyle(h).fontSize), fs = fs0, minimo = Math.min(fs0, Math.max(13, fs0 * 0.3));
      // README (ronda 27): en estos modelos los dos nombres van en una sola línea, con la letra más chica; si así
      // ya no se leería bien, recién ahí se parten (y con más aire entre las líneas)
      var dosNombres = h.querySelectorAll('.ai-n').length === 2;
      if (UNA_LINEA[MODELO] && dosNombres) {
        h.style.whiteSpace = 'nowrap';
        // los saltos del diseño (Save The Date Classic: un nombre por línea en el celular) no cuentan en una línea
        var saltos = h.querySelectorAll('br'); saltos.forEach(function (b) { b.style.display = 'none'; });
        // en una línea puede usar casi todo el ancho de su caja (no solo la fracción pensada para dos líneas)
        var ancho1 = Math.max(disponible, Math.floor(base * UNA_LINEA[MODELO][1]));
        // (tercer valor) sin pasarse de la columna del diseño (Save The Date Classic: la columna es más angosta)
        if (UNA_LINEA[MODELO][2] && h.parentElement) ancho1 = Math.min(ancho1, h.parentElement.clientWidth);
        h.style.maxWidth = ancho1 + 'px';
        var legible = Math.max(UNA_LINEA[MODELO][3] || 22, fs0 * UNA_LINEA[MODELO][0]);
        for (var j = 0; j < 40 && medidas(h).ancho > ancho1 + 1 && fs > legible; j++) { fs = Math.max(legible, fs * 0.96); h.style.fontSize = fs.toFixed(1) + 'px'; }
        if (medidas(h).ancho <= ancho1 + 1) return;
        if (UNA_LINEA[MODELO][4]) disponible = ancho1;
        h.style.whiteSpace = ''; h.style.fontSize = ''; h.style.maxWidth = disponible + 'px'; fs = fs0;
        saltos.forEach(function (b) { b.style.display = ''; });
        h.classList.add('ai-nombres-2');
      }
      for (var i = 0; i < 40; i++) {
        var m = medidas(h);
        if (m.ancho <= disponible + 1) break; // cada nombre va entero (nowrap): solo se achica si no entra a lo ancho
        fs = Math.max(minimo, fs * 0.95);
        h.style.fontSize = fs.toFixed(1) + 'px';
        if (fs === minimo) break;
      }
      // README (ronda 29): con la letra al mínimo y todavía sin entrar (Beach, con letras espaciadas), se achica el
      // espaciado entre letras para que el nombre no se salga de la pantalla
      if (medidas(h).ancho > disponible + 1) {
        var esp = h.querySelectorAll('span');
        for (var k = 0; k < 12 && medidas(h).ancho > disponible + 1; k++) {
          esp.forEach(function (x) { var ls = parseFloat(getComputedStyle(x).letterSpacing) || 0; if (ls > 0.5) x.style.letterSpacing = (ls * 0.8).toFixed(2) + 'px'; });
        }
      }
      // README (ronda 26): si quedan en tres líneas (nombre / & / nombre), el "&", el "+" o el corazón van en su línea
      // pegados a los nombres (sin el interlineado grande del diseño: Travel, Aquarella, Cinema…)
      var ns = h.querySelectorAll(':scope > .ai-n');
      if (ns.length === 2) {
        var r1 = ns[0].getBoundingClientRect(), r2 = ns[1].getBoundingClientRect();
        var sep = [].filter.call(h.children, function (x) { return !x.classList.contains('ai-n') && !x.classList.contains('ai-esp') && x.getBoundingClientRect().width; })[0];
        var rs = sep && sep.getBoundingClientRect(), cs = rs && rs.top + rs.height / 2;
        var solo = rs && cs > r1.bottom - r1.height * 0.25 && cs < r2.top + r2.height * 0.25;
        // Centrados y cada nombre en su línea ("Maximiliano / & Guadalupe"): también en tres, así queda parejo
        // (B&N, a la izquierda, lleva el "&" delante del segundo nombre a propósito)
        var partidos = r2.top > r1.bottom - r1.height * 0.3 && h.dataset.alinear === 'centro';
        if (!SIN_TRES[MODELO] && rs && r2.top > r1.bottom - r1.height * 0.3 && (solo || partidos)) h.classList.add('ai-nombres-3');
      }
    });
    // README (ronda 29): nombres que van en títulos separados (Passion) cambian de tamaño parejo: todos con el más chico
    var grupos = {};
    document.querySelectorAll('[data-ajustar-grupo]').forEach(function (h) { if (h.offsetParent) var k = h.getAttribute('data-ajustar-grupo'); (grupos[k] = grupos[k] || []).push(h); });
    Object.keys(grupos).forEach(function (g) {
      var min = Math.min.apply(null, grupos[g].map(function (h) { return parseFloat(getComputedStyle(h).fontSize); }));
      grupos[g].forEach(function (h) { h.style.fontSize = min.toFixed(1) + 'px'; });
    });
    // La frase de la portada va en una sola línea: si no entra, primero se sacan las rayitas de los costados
    // (date-line) y, si todavía no entra, se achica la letra (Hojas: "MI PRIMERA COMUNIÓN")
    document.querySelectorAll('.ai-frase').forEach(function (f) {
      f.classList.remove('ai-sin-linea'); f.style.fontSize = '';
      if (!f.offsetParent) return;
      // README (ronda 44): con más de 15 letras («WE'RE GETTING MARRIED!», «WIR HEIRATEN!»…) va siempre sin rayitas
      if (f.textContent.trim().length > 15) f.classList.add('ai-sin-linea');
      var dosLineas = function () { return medidas(f).lineas > 1; };
      if (!dosLineas()) return;
      f.classList.add('ai-sin-linea');
      var fs = parseFloat(getComputedStyle(f).fontSize);
      for (var i = 0; i < 25 && dosLineas() && fs > 10; i++) { fs *= 0.95; f.style.fontSize = fs.toFixed(1) + 'px'; }
    });
    // README (ronda 45): en todos los modelos, la frase de la portada con rayitas (date-line…) de más de 15 letras va sin rayitas
    document.querySelectorAll('[class*="date-line"]').forEach(function (f) {
      var tx = f.textContent.replace(/\s+/g, ' ').trim();
      f.classList.toggle('ai-sin-linea', tx.length > 15 && !/\d/.test(tx));
    });
    // La frase sobre la cinta (Cinema y Luxury): si no entra (una traducción más larga), se achica
    document.querySelectorAll('.ai-cinta-texto').forEach(function (t) {
      t.style.fontSize = '';
      if (!t.offsetParent) return;
      // La letra según el alto de la cinta (así no se sale por arriba ni por abajo), y más chica si no entra a lo ancho
      var img = t.parentNode.querySelector('img'), alto = img && img.getBoundingClientRect().height;
      var fs = alto ? Math.min(parseFloat(getComputedStyle(t).fontSize), alto * 0.5) : parseFloat(getComputedStyle(t).fontSize);
      t.style.fontSize = fs.toFixed(1) + 'px';
      for (var i = 0; i < 30 && t.scrollWidth > t.clientWidth + 1 && fs > 9; i++) { fs *= 0.94; t.style.fontSize = fs.toFixed(1) + 'px'; }
    });
  }
  ajustarNombres();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(ajustarNombres);
  var tAjuste; addEventListener('resize', function () { clearTimeout(tAjuste); tAjuste = setTimeout(ajustarNombres, 150); });
  // Al cambiar de tamaño (girar el celular, pasar a la compu) las galerías cambian de alto: las animaciones de entrada
  // se recalculan, si no las secciones de abajo quedan sin aparecer
  var tAos; function refrescarAos() { clearTimeout(tAos); tAos = setTimeout(function () { if (window.AOS) { try { AOS.refreshHard(); } catch (e) { AOS.refresh(); } } }, 300); }
  addEventListener('resize', refrescarAos);
  if (window.jQuery) jQuery(document).on('refreshed.owl.carousel initialized.owl.carousel', refrescarAos);
})();

/* README (ronda 67): zoom de la portada. La foto de fondo (o el <img> redondo) lleva --zoom (celular) y --zoom-pc
   (computadora): el tamaño es el de "cover" multiplicado por el zoom, calculado con la medida real de la caja y de la
   foto (se recalcula al cambiar el tamaño de la pantalla). El encuadre sigue siendo background-position / object-position. */
(function () {
  var cajas = [].slice.call(document.querySelectorAll('[style*="--zoom"]'));
  if (!cajas.length) return;
  var pc = window.matchMedia('(min-width: 768px)'), medidas = {};
  var VACIA = function (w, h) { return 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="' + w + '" height="' + h + '"/>'); };
  function urlDe(x) {
    if (x.tagName === 'IMG') return x.getAttribute('data-zoom-src') || x.currentSrc || x.src;
    var u = null; (x.getAttribute('style') || '').replace(/url\((['"]?)(.*?)\1\)/g, function (m, q, v) { u = v; return m; });
    return u;
  }
  function medir(u, listo) {
    var m = medidas[u];
    if (m && m.w) return listo(m);
    if (m) return m.esperan.push(listo);
    m = medidas[u] = { esperan: [listo] };
    var i = new Image();
    i.onload = function () { m.w = i.naturalWidth; m.h = i.naturalHeight; m.esperan.forEach(function (f) { f(m); }); };
    i.src = u;
  }
  function aplicar(x) {
    var u = urlDe(x);
    if (!u || /^data:/.test(u)) return;
    medir(u, function (m) {
      var z = parseFloat(x.style.getPropertyValue(pc.matches ? '--zoom-pc' : '--zoom')) || 1;
      var cs = getComputedStyle(x), img = x.tagName === 'IMG';
      if (img && !x.getAttribute('data-zoom-src')) {
        // El <img> pasa a mostrar la foto de fondo (así conserva su borde y su forma)
        x.setAttribute('data-zoom-src', u);
        x.style.backgroundImage = 'url("' + u + '")';
        x.style.backgroundRepeat = 'no-repeat';
        x.style.backgroundOrigin = 'content-box';
        x.style.backgroundClip = 'content-box';
        x.style.backgroundPosition = x.style.objectPosition || '50% 50%';
        x.removeAttribute('srcset');
        x.src = VACIA(m.w, m.h);
      }
      var W = x.clientWidth, H = x.clientHeight;
      if (img) { W -= parseFloat(cs.paddingLeft) + parseFloat(cs.paddingRight); H -= parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom); }
      if (!(W > 0 && H > 0)) return;
      var s = Math.max(W / m.w, H / m.h) * z, tam = Math.round(m.w * s) + 'px ' + Math.round(m.h * s) + 'px';
      // Las capas de degradado (oscurecen la foto) siguen cubriendo toda la caja
      var capas = ((x.style.backgroundImage || '').match(/gradient\(/g) || []).length;
      x.style.setProperty('background-size', new Array(capas + 1).join('100% 100%, ') + tam, 'important');
    });
  }
  function todas() { cajas.forEach(aplicar); }
  // Cada caja se recalcula cuando cambia de tamaño (también al aparecer, en los carruseles de portada)
  if (window.ResizeObserver) { var ro = new ResizeObserver(function (l) { l.forEach(function (e) { aplicar(e.target); }); }); cajas.forEach(function (x) { ro.observe(x); }); }
  else { var t; addEventListener('resize', function () { clearTimeout(t); t = setTimeout(todas, 120); }); }
  if (pc.addEventListener) pc.addEventListener('change', todas);
  if (document.readyState === 'complete') todas(); else addEventListener('load', todas);
  todas();
})();
