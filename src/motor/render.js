// Toma el HTML del modelo (el mismo que se abre en Dreamweaver) y lo llena
// con la vista del evento siguiendo las marcas data-*. Ver la cabecera del
// modelo para el vocabulario completo.

import { parseHTML } from 'linkedom';
import { COMPONENTES } from '../componentes/bloques.js';

const valor = (obj, ruta) => ruta.split('.').reduce((o, k) => (o == null ? undefined : o[k]), obj);
const lleno = (x) => (Array.isArray(x) ? x.length > 0 : x != null && x !== '' && x !== false);
const todos = (raiz, sel) => [...raiz.querySelectorAll(sel)];
// El estilo que pone el motor (encuadre, proporción de una foto) se suma al del diseño (bordes, tamaños): solo pisa
// las propiedades que repite. Vacío, queda el del diseño.
function sumarEstilo(original, nuevo) {
  if (!nuevo) return original || '';
  const props = (st) => String(st || '').split(';').map((d) => d.trim()).filter(Boolean);
  const pisa = new Set(props(nuevo).map((d) => d.split(':')[0].trim().toLowerCase()));
  return [...props(original).filter((d) => !pisa.has(d.split(':')[0].trim().toLowerCase())), ...props(nuevo)].join('; ');
}
const ponerAttr = (el, a, val) => {
  if (a === 'style') { const st = sumarEstilo(el.getAttribute('style'), lleno(val) ? String(val) : ''); if (st) el.setAttribute('style', st); else el.removeAttribute('style'); return; }
  if (lleno(val)) el.setAttribute(a, val); else el.removeAttribute(a);
};

// Reemplaza la última url(...) de un style (la foto; el degradé queda igual)
function cambiarFondo(style, url) {
  const i = style.lastIndexOf('url(');
  if (i < 0) return `${style}; background-image: url(${url})`;
  const f = style.indexOf(')', i);
  return `${style.slice(0, i)}url(${url})${style.slice(f + 1)}`;
}
function cambiarPosicion(style, pos) {
  return /background-position\s*:/.test(style)
    ? style.replace(/background-position\s*:[^;]*/, `background-position: ${pos}`)
    : `${style}; background-position: ${pos}`;
}

// ── data-seccion: fuera lo que el paquete no trae o el cliente apagó ─────
function secciones(doc, v) {
  // README (ronda 149): las cajas que solo envuelven secciones (Música + Hashtag en Black…): si se apagan todas las de
  // adentro, la caja con su fondo quedaba vacía entre las secciones prendidas
  const cajas = todos(doc, 'section, .site-section').filter((c) => !c.hasAttribute('data-seccion') && c.querySelector('[data-seccion]'))
    .map((c) => ({ c, hijas: todos(c, '[data-seccion]') }));
  for (const el of todos(doc, '[data-seccion]')) {
    if (!el.parentNode) continue;
    if (v.secciones[el.getAttribute('data-seccion')]) { el.removeAttribute('data-seccion'); continue; }
    // Apagada, pero con una sección prendida adentro (la playlist dentro de Música):
    // queda la caja (su fondo) solo con el camino hasta la sección prendida.
    const dentro = todos(el, '[data-seccion]').filter((x) => v.secciones[x.getAttribute('data-seccion')]);
    if (!dentro.length) { el.remove(); continue; }
    const camino = new Set();
    for (let x of dentro) for (; x && x !== el; x = x.parentNode) camino.add(x);
    // data-mantener: lo que acompaña a la sección prendida (el encabezado "ENTRETENIMIENTO A BORDO" de Travel)
    const podar = (n) => { for (const h of [...n.children]) { if (!camino.has(h)) { if (!h.hasAttribute('data-mantener')) h.remove(); } else if (!dentro.includes(h)) podar(h); } };
    podar(el);
    el.removeAttribute('data-seccion');
  }
  for (const el of todos(doc, '[data-mantener]')) el.removeAttribute('data-mantener');
  for (const { c, hijas } of cajas) {
    if (!c.parentNode || hijas.some((h) => c.contains(h))) continue;
    if (!c.textContent.trim() && !c.querySelector('[data-componente], iframe, video, form, [data-campo], [data-t], [data-repetir]')) c.remove();
  }
}

// ── data-repetir: un ítem por elemento de la lista ───────────────────────
// Los ítems de muestra seguidos forman la plantilla; se usan en rueda para
// mantener alternancias (izquierda/derecha del itinerario, etc.).
function llenarItem(el, item, n) {
  const nodos = [el, ...todos(el, '*')];
  // data-si / data-no relativos al ítem
  for (const x of nodos) {
    for (const [attr, quiere] of [['data-si', true], ['data-no', false]]) {
      if (!x.hasAttribute(attr) || (x !== el && !el.contains(x))) continue;
      const ruta = x.getAttribute(attr);
      if (ruta in Object(item)) {
        x.removeAttribute(attr);
        if (lleno(item[ruta]) !== quiere) x.remove();
      }
    }
  }
  for (const x of [el, ...todos(el, '*')]) {
    if (x.hasAttribute('data-i')) {
      const campo = x.getAttribute('data-i'), texto = String(item[campo] ?? '');
      x.textContent = texto; x.removeAttribute('data-i');
      // README (ronda 138): subtítulo vacío (testigos) → sin el renglón (y sin la caja que solo lo envolvía)
      if (campo === 'rol' && !texto.trim() && x !== el) {
        const padre = x.parentElement; x.remove();
        if (padre && padre !== el && !padre.textContent.trim() && !padre.children.length) padre.remove();
      }
    }
    if (x.hasAttribute('data-i-attr')) {
      for (const par of x.getAttribute('data-i-attr').split(';')) {
        const [a, campo] = par.split(':').map((s) => s.trim());
        if (a === 'style') {
          const disenio = x.getAttribute('style') || '', val = String(item[campo] ?? '');
          ponerAttr(x, a, val);
          // README (ronda 136): foto redonda con borde o marco (Celeste, Rosa…) y zoom: el recorte con clip-path se comía el
          // borde. Va dentro de un marco con el borde del diseño y un círculo que recorta la foto agrandada.
          const cls = x.getAttribute('class') || '';
          if (x.tagName === 'IMG' && /clip-path:\s*circle/.test(val) && (/border/.test(disenio) || /\b(p-\d|img-thumbnail|border)\b/.test(cls))) {
            const doc = x.ownerDocument;
            const marco = doc.createElement('span'), dentro = doc.createElement('span');
            marco.setAttribute('class', cls.replace(/\bimg-fluid\b/, '').trim());
            marco.setAttribute('style', `${disenio}; display:inline-block; max-width:100%; line-height:0`);
            dentro.setAttribute('style', 'display:block; overflow:hidden; border-radius:50%');
            x.setAttribute('class', 'img-fluid rounded-circle');
            x.setAttribute('style', val.replace(/;?\s*clip-path:[^;]*/, ''));
            x.before(marco); marco.append(dentro); dentro.append(x);
          }
        } else if (a) x.setAttribute(a, item[campo] ?? '');
      }
      x.removeAttribute('data-i-attr');
    }
    if (x.hasAttribute('data-i-bg')) {
      x.setAttribute('style', cambiarFondo(x.getAttribute('style') || '', item[x.getAttribute('data-i-bg')] ?? ''));
      x.removeAttribute('data-i-bg');
    }
    if (x.hasAttribute('data-i-pos')) {
      const pos = item[x.getAttribute('data-i-pos')];
      if (pos) x.setAttribute('style', cambiarPosicion(x.getAttribute('style') || '', pos));
      x.removeAttribute('data-i-pos');
    }
    if (x.hasAttribute('data-i-estilo')) {
      // Estilo extra del ítem (por ejemplo el encuadre de la portada en la computadora)
      const extra = String(item[x.getAttribute('data-i-estilo')] ?? '').replace(/[<>"]/g, '');
      if (extra) x.setAttribute('style', `${x.getAttribute('style') || ''}; ${extra}`);
      x.removeAttribute('data-i-estilo');
    }
    for (const { name, value } of [...x.attributes]) {
      if (value.includes('{n}')) x.setAttribute(name, value.replaceAll('{n}', n));
    }
  }
}

let contador = 0;
function repetir(doc, v) {
  let el;
  while ((el = doc.querySelector('[data-repetir]'))) {
    const ruta = el.getAttribute('data-repetir');
    const muestras = [el];
    let sig = el.nextElementSibling;
    while (sig && sig.getAttribute('data-repetir') === ruta) { muestras.push(sig); sig = sig.nextElementSibling; }
    const lista = valor(v, ruta) || [];
    const activa = muestras.some((m) => m.classList.contains('active'));
    lista.forEach((item, i) => {
      const copia = muestras[i % muestras.length].cloneNode(true);
      copia.removeAttribute('data-repetir');
      // README (ronda 44): marca del itinerario (sus paradas van con solo la primera letra en mayúscula, en todos los modelos)
      if (ruta === 'itinerario.items') copia.classList.add('ai-it');
      if (activa) copia.classList.toggle('active', i === 0);
      llenarItem(copia, item, ++contador);
      muestras[0].before(copia);
    });
    muestras.forEach((m) => m.remove());
  }
}

// ── Separadores entre columnas (Dress code / Hospedaje / Traslado): si la columna quedó primera, su línea no va ──
function separadores(doc) {
  for (const sep of todos(doc, '.ai-sep')) {
    const col = sep.parentElement;
    let ant = col && col.previousElementSibling;
    while (ant && (/^(SCRIPT|STYLE|LINK)$/.test(ant.tagName) || ant.classList.contains('animated-modal'))) ant = ant.previousElementSibling;
    if (!ant) sep.remove();
  }
  // Una línea entre dos bloques va solo si hay algo antes y algo después (y no otra línea)
  const visible = (x) => x && !/^(SCRIPT|STYLE|LINK)$/.test(x.tagName) && !x.classList.contains('animated-modal') && !(x.getAttribute('style') || '').includes('display: none');
  const vecino = (x, dir) => { let y = x[dir]; while (y && !visible(y)) y = y[dir]; return y; };
  // data-sep: lo que la línea tenía al lado en el diseño ("ant", "sig"); si falta eso, se va con la sección
  for (const sep of todos(doc, '.ai-sep-entre')) {
    const ant = vecino(sep, 'previousElementSibling'), sig = vecino(sep, 'nextElementSibling');
    const tenia = (sep.getAttribute('data-sep') ?? 'ant sig').split(' ');
    const falta = (tenia.includes('ant') && !ant) || (tenia.includes('sig') && !sig);
    // Tampoco dos líneas juntas: si lo que sigue ya empieza con su propia línea (.ai-sep), esta sobra
    const sigEmpiezaConLinea = sig && (sig.classList.contains('ai-sep') || sig.firstElementChild?.classList.contains('ai-sep'));
    if (falta || sig?.classList.contains('ai-sep-entre') || sigEmpiezaConLinea) sep.remove();
    else sep.removeAttribute('data-sep');
  }
}

// ── README (ronda 141): lugar extra (previo) ──────────────────────────────
// Cada tarjeta de lugar es la columna (.col-…) de una .row que tiene su título, lugar o fecha. El lugar extra es una copia
// de la tarjeta de la celebración (mismo estilo) que va antes de la ceremonia (o de la celebración si no hay ceremonia
// aparte); los diseños que ya traen la suya (Travel) la usan. Con el lugar extra ninguna tarjeta lleva ícono, y en la
// computadora van de a dos: las dos primeras arriba y la tercera abajo, centrada.
const ICONO_LUGAR = /icon|party|anillo|rings|church|iglesia|ornamental|fiesta|bonete|globo|travel-icono/i;
function tarjetasLugar(doc, k) {
  const vistas = new Set();
  for (const x of doc.querySelectorAll(['titulo', 'lugarTexto', 'fechaLarga', 'fechaHora'].map((c) => `[data-campo="${k}.${c}"]`).join(','))) {
    for (let n = x; n && n.parentElement; n = n.parentElement) {
      if (/(^|\s)col(-[\w-]+)?(\s|$)/.test(n.getAttribute('class') || '') && n.parentElement.classList.contains('row')) { vistas.add(n); break; }
    }
  }
  return [...vistas];
}
function lugarPrevio(doc, v) {
  const propias = tarjetasLugar(doc, 'previo');
  if (!v.previo?.activo) { propias.forEach((x) => x.remove()); return; }
  let estilo = false;
  // Cada tarjeta de la celebración (algunos diseños traen dos versiones de la sección, según la portada)
  for (const cel of tarjetasLugar(doc, 'celebracion')) {
    const fila = cel.parentNode;
    const cer = v.ceremonia?.separada ? tarjetasLugar(doc, 'ceremonia').find((x) => x.parentNode === fila) : null;
    let p = propias.find((x) => x.parentNode === fila);
    if (!p) {
      p = cel.cloneNode(true);
      const ids = new Set();
      for (const n of [p, ...p.querySelectorAll('[id]')]) if (n.id) { ids.add(n.id); n.id = `${n.id}-previo`; }
      for (const n of [p, ...p.querySelectorAll('*')]) {
        for (const a of [...n.attributes]) {
          if (a.name.startsWith('data-') && /\bcelebracion\b/.test(a.value)) n.setAttribute(a.name, a.value.replace(/\bcelebracion\b/g, 'previo'));
          if (['data-src', 'href'].includes(a.name) && a.value.startsWith('#') && ids.has(a.value.slice(1))) n.setAttribute(a.name, `${a.value}-previo`);
        }
      }
      fila.insertBefore(p, cer || cel);
    }
    for (const tj of [p, cer, cel].filter(Boolean)) {
      for (const img of tj.querySelectorAll('img')) if (!img.hasAttribute('data-attr') && ICONO_LUGAR.test(img.getAttribute('src') || '')) img.remove();
    }
    // Juntas al centro (sin los márgenes automáticos que las separan) y, con tres, la tercera abajo
    fila.classList.add('ai-lugares-extra');
    if (cer) {
      const salto = doc.createElement('div'); salto.setAttribute('class', 'ai-lugares-salto'); salto.setAttribute('style', 'flex-basis:100%;width:100%;height:0');
      fila.insertBefore(salto, cel);
    }
    estilo = true;
  }
  if (estilo) doc.head?.insertAdjacentHTML('beforeend', '<style>.ai-lugares-extra{justify-content:center}@media (min-width:768px){.ai-lugares-extra>[class*="col-"]{margin-left:0!important;margin-right:0!important}}</style>');
}

// ── data-si / data-no globales ───────────────────────────────────────────
function condiciones(doc, v) {
  // README (ronda 107): historia sin título (el cliente borró el título): se quita el encabezado entero, en todos los diseños
  if (v.historia?.activa && !v.historia.conTitulo) for (const el of todos(doc, '[data-t="historia.titulo"]')) (el.closest('h1,h2,h3,h4,h5,h6') || el).remove();
  for (const el of todos(doc, '[data-si],[data-no]')) {
    if (!el.isConnected) continue;
    const si = el.getAttribute('data-si'), no = el.getAttribute('data-no');
    const ok = (si == null || lleno(valor(v, si))) && (no == null || !lleno(valor(v, no)));
    if (!ok) el.remove();
    else { el.removeAttribute('data-si'); el.removeAttribute('data-no'); }
  }
}

// ── datos y textos ───────────────────────────────────────────────────────
// README (ronda 107): los saltos de línea que deja el cliente (también los renglones en blanco) se respetan
function conSaltos(el, texto) {
  const s = String(texto ?? '');
  if (!s.includes('\n') || el.hasAttribute('data-caso')) { el.textContent = s; return; }
  el.textContent = '';
  s.split('\n').forEach((linea, i) => { if (i) el.append(el.ownerDocument.createElement('br')); el.append(linea); });
}
function textos(doc, v, t) {
  // README (ronda 141): los títulos de los lugares y sus 3 letras ya vienen en el idioma de la invitación (o los escribió el
  // cliente): translate="no" para que los textos fijos (traducirEstaticos) no los cambien (un título «Fiesta» quedaba «Party» con FIE)
  for (const el of todos(doc, '[data-campo]')) {
    const ruta = el.getAttribute('data-campo');
    conSaltos(el, valor(v, ruta)); el.removeAttribute('data-campo');
    if (/^(ceremonia|celebracion|previo)\.(titulo|codigo|anteriorTitulo|anteriorCodigo)$/.test(ruta)) el.setAttribute('translate', 'no');
  }
  for (const el of todos(doc, '[data-campo-html]')) { el.innerHTML = String(valor(v, el.getAttribute('data-campo-html')) ?? '').replace(/\r?\n/g, '<br>'); el.removeAttribute('data-campo-html'); }
  for (const el of todos(doc, '[data-t]')) { conSaltos(el, t(el.getAttribute('data-t'))); el.removeAttribute('data-t'); }
  // data-caso: el texto como lo escribe el diseño ("titulo": ¡Nos Casamos! · "oracion": ¡Nos casamos!)
  for (const el of todos(doc, '[data-caso]')) {
    const caso = el.getAttribute('data-caso'), x = el.textContent.toLocaleLowerCase();
    el.textContent = caso === 'minus' ? x : caso === 'titulo' ? x.replace(/(^|[\s¡¿"(])(\p{L})/gu, (m, a, b) => a + b.toLocaleUpperCase())
      : x.replace(/^([¡¿"(\s]*)(\p{L})/u, (m, a, b) => a + b.toLocaleUpperCase());
    el.removeAttribute('data-caso');
  }
  for (const el of todos(doc, '[data-t-html]')) { el.innerHTML = t(el.getAttribute('data-t-html')); el.removeAttribute('data-t-html'); }
  // (antes de data-attr) data-fecha="principal|ceremonia|celebracion" + data-fecha-formato="{dd} • {mm} • {a}": la fecha como la escribe el diseño
  for (const el of todos(doc, '[data-fecha]')) {
    if (!/^(principal|ceremonia|celebracion|previo)$/.test(el.getAttribute('data-fecha'))) continue; // el botón de confirmar usa data-fecha para la fecha límite
    const f = v.fechas?.[el.getAttribute('data-fecha')];
    const formato = el.getAttribute('data-fecha-formato') || '{dd} • {mm} • {a}';
    // README (ronda 40): fecha con el mes primero (Estados Unidos, Puerto Rico) y reloj en 12 horas: se cambia el orden del diseño
    let fmt = formato;
    if (f?.mdy && /\{dd?\}/.test(fmt) && /\{mm?\}/.test(fmt) && !/\{(mes|MES|Mes)/.test(fmt)) fmt = fmt.replace(/\{dd\}/, '\u0001').replace(/\{mm\}/, '{dd}').replace('\u0001', '{mm}');
    if (f?.h12 && /^\s*\{hh\}:\{mi\}\s*$/.test(fmt)) fmt = '{hora}';
    el.textContent = f ? fmt.replace(/\{(\w+)\}/g, (m, k) => f[k] ?? '') : '';
    el.removeAttribute('data-fecha'); el.removeAttribute('data-fecha-formato');
  }
  for (const el of todos(doc, '[data-attr]')) {
    for (const par of el.getAttribute('data-attr').split(';')) {
      const [a, tipo, ...resto] = par.split(':').map((s) => s.trim());
      if (!a) continue;
      const ruta = resto.join(':');
      const val = tipo === 't' ? t(ruta) : valor(v, ruta);
      ponerAttr(el, a, val);
    }
    el.removeAttribute('data-attr');
  }
  // data-estilo: estilo que se suma al del diseño (proporción y encuadre de una foto)
  for (const el of todos(doc, '[data-estilo]')) {
    const x = valor(v, el.getAttribute('data-estilo'));
    if (x) el.setAttribute('style', `${el.getAttribute('style') || ''};${x}`);
    el.removeAttribute('data-estilo');
  }
  for (const el of todos(doc, '[data-bg]')) {
    const url = valor(v, el.getAttribute('data-bg'));
    if (url) el.setAttribute('style', cambiarFondo(el.getAttribute('style') || '', url));
    el.removeAttribute('data-bg');
  }
}

// ── bloques comunes ──────────────────────────────────────────────────────
function componentes(doc, v, t) {
  for (const el of todos(doc, '[data-componente]')) {
    const fn = COMPONENTES[el.getAttribute('data-componente')];
    const html = fn ? fn({ t, v, el }) : '';
    if (html) el.insertAdjacentHTML('beforebegin', html);
    el.remove();
  }
}

// ── rutas: el HTML usa rutas relativas a su carpeta (para Dreamweaver) ───
const ABSOLUTA = /^(?:[a-z][a-z0-9+.-]*:|\/|#|\{|$)/i;
function rutas(doc, base) {
  const resolver = (u) => (ABSOLUTA.test(u) ? u : new URL(u, `https://x${base}/`).pathname);
  for (const a of ['src', 'href', 'data', 'data-src', 'poster']) {
    for (const el of todos(doc, `[${a}]`)) el.setAttribute(a, resolver(el.getAttribute(a)));
  }
  for (const el of todos(doc, '[style*="url("]')) {
    el.setAttribute('style', el.getAttribute('style').replace(/url\((['"]?)([^'")]+)\1\)/g, (m, q, u) => `url(${q}${resolver(u)}${q})`));
  }
}

// ── cabecera: título, descripción, idioma, datos para el navegador ───────
function cabecera(doc, v, origen) {
  doc.documentElement.setAttribute('lang', v.idioma.html);
  doc.title = v.meta.titulo;
  const meta = (sel, val) => { const m = doc.querySelector(sel); if (m) m.setAttribute('content', val); };
  meta('meta[name="description"]', v.meta.descripcion);
  meta('meta[property="og:title"]', v.meta.titulo);
  meta('meta[property="og:description"]', v.meta.descripcion);
  const img = new URL(v.meta.imagen, origen).href;
  meta('meta[property="og:image"]', img);
  doc.querySelector('link[rel="image_src"]')?.setAttribute('href', img);
  const inv = {
    // Video de portada de los modelos sin video propio en el diseño (lo pone comun/js/video-portada.js)
    videoPortada: v.portada?.video && !doc.querySelector('.ai-video-portada') && doc.querySelector('[data-video-portada]') ? { url: v.portada.video, poster: v.portada.poster || '' } : null,
    cuenta: v.cuenta.activa ? v.cuenta.fecha : '',
    calendarios: v.calendarios,
    textos: {
      dia: v.t('cuenta.dia'), dias: v.t('cuenta.dias'), horas: v.t('cuenta.horas'), min: v.t('cuenta.min'), seg: v.t('cuenta.seg'),
      google: v.t('agendar.google'), apple: v.t('agendar.apple'), outlook: v.t('agendar.outlook'), otro: v.t('agendar.otro'), cerrar: v.t('boton.cerrar'),
    },
  };
  // README (ronda 97): la cuenta regresiva usa la zona horaria del cliente: el instante exacto (cuentaFin) se pasa a la hora
  // del celular de quien mira, así todos los diseños (que leen INV.cuenta como hora local) cuentan hasta el mismo momento
  if (inv.cuenta && v.cuenta.fin) inv.cuentaFin = v.cuenta.fin;
  const local = 'if(INV.cuentaFin){var d=new Date(INV.cuentaFin),z=function(n){return(n<10?"0":"")+n};INV.cuenta=d.getFullYear()+"/"+z(d.getMonth()+1)+"/"+z(d.getDate())+" "+z(d.getHours())+":"+z(d.getMinutes())+":"+z(d.getSeconds())}';
  doc.head.insertAdjacentHTML('beforeend', `<script>window.INV = ${JSON.stringify(inv).replace(/</g, '\\u003c')};${local}</script>`);
  if (inv.videoPortada) doc.body.insertAdjacentHTML('beforeend', `<script src="${v.rutas.comun}/js/video-portada.js" defer></script>`);
  // Byn / Romantic: "mostrar en color" vale para todas las fotos de la invitación
  if (v.galeria?.color) doc.body.classList.add('ai-fotos-color');
  // Minimal: la portada en color (sin el sepia del diseño)
  if (v.portada?.color) doc.body.classList.add('ai-portada-color');
}

// Comentarios del modelo (guías para quien edita) fuera del HTML final
function sinComentarios(doc) {
  const w = doc.createTreeWalker(doc, 128 /* NodeFilter.SHOW_COMMENT */);
  const c = []; let n;
  while ((n = w.nextNode())) c.push(n);
  c.forEach((x) => x.remove());
}

// ── README (ronda 165): lista de regalos simbólica (Deluxe) ──────────
// El botón «Lista de regalos» del diseño abre la lista dentro de la invitación (sin salir de ella): una ventana a pantalla
// completa con los regalos (foto redonda, nombre, precio y «Regalar»). «Regalar» muestra el valor y los datos bancarios
// para copiarlos (public/comun/js/regalos.js). Toma la tipografía del título y el estilo de los botones del diseño.
const escR = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const ICONO_REGALO = '<svg viewBox="0 0 24 24" width="38" height="38" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true"><path d="M20 12v9H4v-9M2 7h20v5H2zM12 21V7M12 7H7.5a2.5 2.5 0 1 1 0-5C11 2 12 7 12 7zM12 7h4.5a2.5 2.5 0 1 0 0-5C13 2 12 7 12 7z"/></svg>';
function listaSimbolica(doc, v, t) {
  const ls = v.regalos?.simbolica;
  if (!ls) return;
  // La marca de la sección ya no está a esta altura (secciones() la saca): se ubica por sus textos. Sección apagada = sin ellos.
  const texto = doc.querySelector('[data-campo-html="regalos.texto"]'), tituloSec = doc.querySelector('[data-t="regalos.titulo"]');
  if (!texto && !tituloSec) return;
  const sec = doc;
  let boton = sec.querySelector('[data-t="regalos.botonLista"]');
  if (boton) {
    // La ventana de la lista de la tienda (la del diseño) no hace falta
    const destino = boton.getAttribute('data-src') || boton.getAttribute('data-target') || '';
    if (/^#[\w-]+$/.test(destino)) doc.querySelector(destino)?.remove();
    for (const a of ['data-fancybox', 'data-src', 'data-animation-duration', 'data-toggle', 'data-target', 'onclick']) boton.removeAttribute(a);
  } else {
    // Diseños sin ese botón: uno igual al de los datos bancarios (o uno simple), después del texto de la sección
    const ref = sec.querySelector('[data-t="regalos.botonCuenta"]');
    // Sin el de los datos bancarios: el estilo de otro botón principal del diseño (dress code, hospedaje, bus, confirmación…)
    const modelo = ref || [...sec.querySelectorAll('button[data-t$=".boton"], a[data-t$=".boton"], button[class*="button-"], a[class*="button-"]')].find((x) => /button-/.test(x.getAttribute('class') || '') && !/btn-block|btn-small|outline-dark/.test(x.getAttribute('class') || ''));
    boton = doc.createElement('button');
    boton.setAttribute('data-t', 'regalos.botonLista');
    boton.setAttribute('class', (modelo?.getAttribute('class') || 'btn btn-outline-light text-uppercase rounded-pill') + (ref ? '' : ' mt-3'));
    boton.textContent = 'LISTA DE REGALOS';
    const despues = ref || texto || tituloSec;
    despues.after(boton);
  }
  if (boton.tagName === 'A') boton.setAttribute('href', '#ai-regalos'); else boton.setAttribute('type', 'button');
  boton.setAttribute('data-ai-regalos', '');
  const claseTitulo = tituloSec?.getAttribute('class') || '';
  const claseBoton = (boton.getAttribute('class') || '').replace(/\b(mb|mt|my|ml|mr|mx|m)-\d\b/g, '').trim();
  const items = ls.productos.map((x, i) => `<li class="ai-rg-item">
      ${x.foto ? `<img class="ai-rg-foto" src="${escR(x.foto)}" alt="" loading="lazy">` : `<span class="ai-rg-foto ai-rg-sinfoto">${ICONO_REGALO}</span>`}
      <h3 class="ai-rg-nombre">${escR(x.nombre)}</h3>${x.precio ? `<p class="ai-rg-precio">${escR(x.precio)}</p>` : ''}
      <button type="button" class="ai-rg-regalar ${escR(claseBoton)}" data-ai-rg="${i}">${escR(t('regalos.regalar'))}</button></li>`).join('');
  const datos = {
    productos: ls.productos, cuentas: (v.regalos.cuentas || []).map((c) => ({ etiqueta: c.etiqueta || '', dato: c.dato || '' })),
    t: Object.fromEntries(['valor', 'copiar', 'copiado', 'transferencia', 'concepto', 'volverLista'].map((k) => [k, t(`regalos.${k}`)])),
    claseTitulo, claseBoton,
  };
  doc.head.insertAdjacentHTML('beforeend', `<link rel="stylesheet" href="${v.rutas.comun}/css/regalos.css">`);
  doc.body.insertAdjacentHTML('beforeend', `<div id="ai-regalos" class="ai-regalos" hidden role="dialog" aria-modal="true" aria-labelledby="ai-rg-titulo">
  <div class="ai-rg-hoja">
    <button type="button" class="ai-rg-x" data-ai-rg-cerrar aria-label="${escR(t('boton.cerrar'))}">&times;</button>
    <header class="ai-rg-cab"><div class="ai-rg-icono">${ICONO_REGALO}</div>
      <h2 id="ai-rg-titulo" class="ai-rg-titulo ${escR(claseTitulo)}">${escR(t('regalos.modalLista'))}</h2>
      ${ls.texto ? `<p class="ai-rg-texto">${escR(ls.texto).replace(/\n/g, '<br>')}</p>` : ''}</header>
    <ul class="ai-rg-grilla">${items}</ul>
    <footer class="ai-rg-pie"><p class="ai-rg-gracias">${escR(t('regalos.gracias'))}</p>
      <button type="button" class="ai-rg-boton ${escR(claseBoton)}" data-ai-rg-cerrar>${escR(t('regalos.volverInvitacion'))}</button></footer>
  </div>
  <div class="ai-rg-detalle" hidden></div>
</div>
<script type="application/json" id="ai-regalos-datos">${JSON.stringify(datos).replace(/</g, '\\u003c')}</script>
<script src="${v.rutas.comun}/js/regalos.js" defer></script>`);
}

export function renderizar(html, v, t, { origen = 'https://amoinvitar.com' } = {}) {
  const { document: doc } = parseHTML(html);
  v.t = t;
  secciones(doc, v);
  lugarPrevio(doc, v); // README (ronda 141)
  repetir(doc, v);
  condiciones(doc, v);
  listaSimbolica(doc, v, t); // README (ronda 165): antes de textos (el botón toma su texto con data-t)
  separadores(doc);
  textos(doc, v, t);
  rutas(doc, v.rutas.modelo);
  componentes(doc, v, t); // después de rutas: los bloques ya traen rutas absolutas
  cabecera(doc, v, origen);
  sinComentarios(doc);
  return '<!DOCTYPE html>\n' + doc.documentElement.outerHTML;
}
