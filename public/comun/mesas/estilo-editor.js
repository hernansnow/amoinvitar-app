// README (ronda 185): editor del estilo de «Busca tu mesa» (foto con encuadre y zoom, colores y tipografía). Lo usan el
// organizador de mesas (Diseño y ajustes) y la pestaña Mesas → Estilo de las invitaciones.
export function editorEstilo(deps) {
  const { el, tr, icono, e, paletas: paletasDe, fuentes, titulo, guardar, subir: subirBlob, estado = () => {}, aviso = () => {} } = deps;
  // Estilo: primero la foto (con encuadre y zoom), después la paleta y la tipografía
  const fotoCaja = el('div', { class: 'mp-foto-caja' });
  const pintarFoto = () => {
    if (!e.foto) {
      const subir = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp', hidden: true });
      subir.addEventListener('change', async () => {
        const f = subir.files[0]; if (!f) return;
        estado('Subiendo…');
        try {
          const blob = await achicar(f, 1600);
          const url = await subirBlob(blob);
          Object.assign(e, { foto: url, fotoPos: '50% 50%', fotoZoom: 1 }); await guardar(); pintarFoto();
        } catch (er) { aviso(er.message || 'No se pudo subir la foto', true); estado(''); }
      });
      fotoCaja.replaceChildren(el('label', { class: 'mp-foto-vacia' }, subir, el('span', { html: icono('camara', 30) }), el('strong', {}, tr('＋ Subir foto')), el('small', {}, tr('Opcional: arriba de la página, redonda o a todo el ancho.'))));
      return;
    }
    fotoCaja.replaceChildren(encuadreFoto(deps, e, () => guardar(), () => { e.foto = ''; guardar(); pintarFoto(); }));
  };
  pintarFoto();
  const paletas = el('div', { class: 'mp-paletas' }, Object.entries(paletasDe).map(([k, p]) => {
    const b = el('button', { type: 'button', class: `mp-paleta${e.paleta === k ? ' activa' : ''}`, title: tr(p.nombre), onclick: () => { e.paleta = k; paletas.querySelectorAll('.mp-paleta').forEach((x) => x.classList.toggle('activa', x === b)); guardar(); } },
      el('span', { class: 'mp-paleta-muestra', style: `background:${p.fondo};border-color:${p.borde}` }, el('i', { style: `background:${p.texto}` }), el('i', { style: `background:${p.acento}` }), el('i', { style: `background:${p.boton}` })),
      el('small', {}, tr(p.nombre)));
    return b;
  }));
  // README (ronda 185): cada tipografía se ve con los nombres del evento (tarjetas, como los colores), no en una lista
  const fuente = el('div', { class: 'mp-fuentes', role: 'radiogroup', 'aria-label': tr('Tipografía del nombre') }, fuentes.map((f) => {
    const b = el('button', { type: 'button', role: 'radio', 'aria-checked': String(f.id === (e.fuente || fuentes[0].id)), class: `mp-fuente${f.id === (e.fuente || fuentes[0].id) ? ' activa' : ''}`,
      onclick: () => { e.fuente = f.id; fuente.querySelectorAll('.mp-fuente').forEach((x) => { x.classList.toggle('activa', x === b); x.setAttribute('aria-checked', String(x === b)); }); guardar(); } },
    el('span', { class: 'mp-fuente-texto', style: `font-family:'${f.id}'`, 'data-sin-regional': '' }, titulo), el('small', {}, f.nombre.replace(/\s*\(.*\)$/, '')));
    return b;
  }));
  return { fotoCaja, paletas, fuente };
}

// Achicar la foto en el navegador antes de subirla (como el panel de las invitaciones)
function achicar(archivo, max) {
  return new Promise((res, rej) => {
    const img = new Image();
    img.onload = () => {
      const k = Math.min(1, max / Math.max(img.width, img.height));
      const cv = Object.assign(document.createElement('canvas'), { width: Math.round(img.width * k), height: Math.round(img.height * k) });
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      cv.toBlob((b) => (b ? res(b) : rej(new Error('No se pudo leer la foto'))), 'image/jpeg', 0.86);
    };
    img.onerror = () => rej(new Error('No se pudo leer la foto'));
    img.src = URL.createObjectURL(archivo);
  });
}
// Encuadre: se arrastra la foto dentro del marco (redondo o ancho) y se acerca con el zoom
// Arrastrar con el mouse al instante; con el dedo, después de mantener apretado (copia de arrastrable() de /panel/panel.js)
function arrastrar(elemento, { alEmpezar, alMover, alSoltar }) {
  const punto = (e) => ({ x: e.clientX, y: e.clientY, objetivo: e.target });
  elemento.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch' || e.button > 0) return;
    e.preventDefault();
    elemento.setPointerCapture(e.pointerId);
    alEmpezar(punto(e));
    const mover = (ev) => alMover(punto(ev));
    const soltar = () => { elemento.removeEventListener('pointermove', mover); elemento.removeEventListener('pointerup', soltar); elemento.removeEventListener('pointercancel', soltar); alSoltar(); };
    elemento.addEventListener('pointermove', mover); elemento.addEventListener('pointerup', soltar); elemento.addEventListener('pointercancel', soltar);
  });
  let toque = null;
  elemento.addEventListener('touchstart', (e) => {
    if (e.touches.length > 1) { toque = null; return; }
    const t = e.touches[0];
    toque = { x: t.clientX, y: t.clientY, activo: false };
    toque.timer = setTimeout(() => { if (!toque) return; toque.activo = true; elemento.classList.add('activo'); navigator.vibrate?.(12); alEmpezar({ x: toque.x, y: toque.y }); }, 230);
  }, { passive: true });
  elemento.addEventListener('touchmove', (e) => {
    if (!toque) return;
    const t = e.touches[0];
    if (!toque.activo) { if (Math.hypot(t.clientX - toque.x, t.clientY - toque.y) > 10) { clearTimeout(toque.timer); toque = null; } return; }
    e.preventDefault();
    alMover({ x: t.clientX, y: t.clientY });
  }, { passive: false });
  const fin = () => { if (!toque) return; clearTimeout(toque.timer); if (toque.activo) { elemento.classList.remove('activo'); alSoltar(); } toque = null; };
  elemento.addEventListener('touchend', fin); elemento.addEventListener('touchcancel', fin);
}
function encuadreFoto(deps, e, alCambiar, alQuitar) {
  const { el, tr, icono } = deps;
  const boton = (t, fn, clase, icn) => el('button', { type: 'button', class: clase, onclick: (ev) => fn(ev.currentTarget) }, icn ? el('span', { class: 'ad-ico', html: icono(icn, 16) }) : null, tr(t));
  const forma = e.forma === 'banner' ? 'banner' : 'circulo';
  const img = el('img', { src: e.foto, alt: '', draggable: 'false' });
  const marco = el('div', { class: `mp-encuadre ${forma}` }, img);
  const leer = () => (e.fotoPos || '50% 50%').split(' ').map((x) => parseFloat(x) || 50);
  const pintar = () => { const z = Number(e.fotoZoom) || 1; img.style.objectPosition = e.fotoPos || '50% 50%'; img.style.transform = z > 1 ? `scale(${z})` : ''; img.style.transformOrigin = e.fotoPos || '50% 50%'; };
  pintar();
  // README (ronda 185): el mismo sistema que las fotos del panel de las invitaciones: con el mouse se arrastra directo; en el
  // celular, se mantiene apretado un instante para mover la foto (deslizar de una mueve la página, no la foto)
  let ini = null;
  arrastrar(marco, {
    alEmpezar: (pt) => { ini = { x: pt.x, y: pt.y, p: leer() }; marco.classList.add('moviendo'); },
    alMover: (pt) => {
      if (!ini) return;
      const r = marco.getBoundingClientRect(), z = Number(e.fotoZoom) || 1;
      const px = Math.max(0, Math.min(100, ini.p[0] - ((pt.x - ini.x) / r.width) * 100 / z)), py = Math.max(0, Math.min(100, ini.p[1] - ((pt.y - ini.y) / r.height) * 100 / z));
      e.fotoPos = `${px.toFixed(1)}% ${py.toFixed(1)}%`; pintar();
    },
    alSoltar: () => { if (!ini) return; ini = null; marco.classList.remove('moviendo'); alCambiar(); },
  });
  const zoom = el('input', { type: 'range', min: 1, max: 3, step: 0.05, value: Number(e.fotoZoom) || 1, 'aria-label': tr('Zoom') });
  zoom.addEventListener('input', () => { e.fotoZoom = Number(zoom.value); pintar(); });
  zoom.addEventListener('change', alCambiar);
  const formas = el('div', { class: 'mp-formas' }, [['circulo', 'Redonda'], ['banner', 'A todo el ancho']].map(([v, t]) => el('button', { type: 'button', 'aria-pressed': String(forma === v), onclick: () => { e.forma = v; alCambiar(); marco.replaceWith(encuadreFoto(deps, e, alCambiar, alQuitar)); } }, tr(t))));
  return el('div', { class: 'mp-encuadre-caja' }, marco,
    el('div', { class: 'mp-encuadre-controles' }, el('p', { class: 'ayuda' }, tr(matchMedia('(pointer: coarse)').matches ? 'Mantén apretada la foto y muévela para elegir qué parte se ve.' : 'Arrastra la foto para elegir qué parte se ve.')),
      el('label', { class: 'mp-zoom' }, el('span', { html: icono('menos', 14) }), zoom, el('span', { html: icono('mas', 14) })),
      formas, el('div', { class: 'ad-botones' }, boton('Centrar', () => { e.fotoPos = '50% 50%'; e.fotoZoom = 1; zoom.value = 1; pintar(); alCambiar(); }, 'btn btn-sec btn-chico'), boton('Quitar foto', alQuitar, 'btn btn-sec btn-chico', 'quitar'))));
}
