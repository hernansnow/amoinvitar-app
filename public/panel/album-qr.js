// README (ronda 108): Administración → Álbum QR con el álbum de Albunear ya activo (incluido en Deluxe).
// Todo se maneja desde acá: fotos y videos (filtros, orden, vista, favoritas, destacadas, ocultar, borrar, varias a la
// vez y vista grande), QR (lo dibuja Albunear en un iframe, con descarga e impresión), link para compartir, moderación,
// slideshow en vivo y descarga en ZIP. Cada pedido va a POST /api/panel/<id>/albumqr, que lo pasa a Albunear por el
// enlace interno (Socios.album) y lo ejecuta con las mismas reglas del panel de Albunear.

const SVG = (d, extra = '') => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"${extra}>${d}</svg>`;
const I = {
  fotos: SVG('<rect x="3" y="4" width="18" height="16" rx="2"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'),
  qr: SVG('<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 20h4v-3"/>'),
  link: SVG('<path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1"/><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1"/>'),
  moderar: SVG('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>'),
  pantalla: SVG('<rect x="2.5" y="4" width="19" height="13" rx="2"/><path d="M8 21h8M12 17v4"/>'),
  zip: SVG('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
  ojo: SVG('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  ajustes: SVG('<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>'),
  corazon: SVG('<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z"/>'),
  corazonLleno: SVG('<path d="M12 20s-7-4.4-9-9a5 5 0 0 1 9-3 5 5 0 0 1 9 3c-2 4.6-9 9-9 9z" fill="currentColor"/>'),
  pin: SVG('<path d="M15 3l6 6-3 1-4 4 1 5-2 2-4-4-5 5M9 15l-4-4 2-2 5 1 4-4 1-3"/>'),
  mas: SVG('<circle cx="5" cy="12" r="1.4" fill="currentColor"/><circle cx="12" cy="12" r="1.4" fill="currentColor"/><circle cx="19" cy="12" r="1.4" fill="currentColor"/>'),
  descargar: SVG('<path d="M12 4v11M7 10.5l5 5 5-5M5 20h14"/>'),
  ocultar: SVG('<path d="M3 3l18 18M10.6 6.1A9.8 9.8 0 0 1 12 6c6.5 0 10 6 10 6a17 17 0 0 1-3.1 3.8M6.6 6.6A17 17 0 0 0 2 12s3.5 6 10 6a9.7 9.7 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2"/>'),
  borrar: SVG('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>'),
  check: SVG('<path d="M5 12.5l4.5 4.5L19 7.5"/>'),
  seleccionar: SVG('<rect x="3" y="3" width="18" height="18" rx="3"/><path d="M8 12.5l3 3 5-6"/>'),
  cerrar: SVG('<path d="M6 6l12 12M18 6L6 18"/>'),
  izq: SVG('<path d="M15 5l-7 7 7 7"/>'),
  der: SVG('<path d="M9 5l7 7-7 7"/>'),
  copiar: SVG('<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>'),
  compartir: SVG('<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="M8.2 10.8l7.6-4.4M8.2 13.2l7.6 4.4"/>'),
  paleta: SVG('<path d="M12 3a9 9 0 1 0 0 18c1 0 1.6-.8 1.6-1.6 0-.5-.2-.8-.4-1.1-.3-.3-.4-.7-.4-1.1 0-.9.7-1.6 1.6-1.6H16a5 5 0 0 0 5-5C21 6.6 17 3 12 3z"/><circle cx="7.5" cy="11" r="1" fill="currentColor"/><circle cx="10" cy="7.5" r="1" fill="currentColor"/><circle cx="14.5" cy="7.5" r="1" fill="currentColor"/><circle cx="17" cy="11" r="1" fill="currentColor"/>'),
  whatsapp: '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path fill="currentColor" d="M12 2a10 10 0 0 0-8.6 15.1L2 22l5-1.3A10 10 0 1 0 12 2Zm0 18.2c-1.5 0-3-.4-4.3-1.2l-.3-.2-3 .8.8-2.9-.2-.3A8.2 8.2 0 1 1 12 20.2Zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 0 1-3.3-2.9c-.3-.4.3-.4.7-1.4.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5c-.2 0-.4.1-.6.3-.2.2-.8.8-.8 2s.8 2.3 1 2.5c.1.2 1.6 2.5 4 3.5 1.5.6 2 .7 2.8.6.4-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.1-1.2l-.3-.2Z"/></svg>',
  vistaChica: SVG('<rect x="3" y="3" width="5" height="5"/><rect x="9.5" y="3" width="5" height="5"/><rect x="16" y="3" width="5" height="5"/><rect x="3" y="9.5" width="5" height="5"/><rect x="9.5" y="9.5" width="5" height="5"/><rect x="16" y="9.5" width="5" height="5"/><rect x="3" y="16" width="5" height="5"/><rect x="9.5" y="16" width="5" height="5"/><rect x="16" y="16" width="5" height="5"/>'),
  vistaMedia: SVG('<rect x="3" y="3" width="8" height="8"/><rect x="13" y="3" width="8" height="8"/><rect x="3" y="13" width="8" height="8"/><rect x="13" y="13" width="8" height="8"/>'),
  video: SVG('<path d="M7 5l12 7-12 7z"/>'),
  estrella: SVG('<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>'),
  subir: SVG('<path d="M12 16V4M7 8.5l5-5 5 5M5 20h14"/>'),
  camara: SVG('<path d="M4 8h3l2-3h6l2 3h3v11H4z"/><circle cx="12" cy="13" r="3.5"/>'),
  candado: SVG('<rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>'),
  libro: SVG('<path d="M4 5a2 2 0 0 1 2-2h13v16H6a2 2 0 0 0-2 2z"/><path d="M4 19V5M8 7h7M8 11h5"/>'),
  texto: SVG('<path d="M4 6h16M4 12h10M4 18h13"/>'),
  vistaGrande: SVG('<rect x="3" y="3" width="18" height="18" rx="1"/>'),
  imprimir: SVG('<path d="M6 9V3h12v6M6 18H4a1 1 0 0 1-1-1v-6a1 1 0 0 1 1-1h16a1 1 0 0 1 1 1v6a1 1 0 0 1-1 1h-2M6 14h12v7H6z"/>'),
};

// README (ronda 110): en el celular, las filas que se deslizan (botones y filtros) llevan la flecha «>» del menú del panel:
// avisa que hay más y, al tocarla, corre la fila. Se esconde si todo entra o al llegar al final.
// README (ronda 186 b): la tarjeta QR de Albunear avisa su alto; el iframe se ajusta (sin espacio de más debajo)
addEventListener('message', (e) => {
  if (!e.data?.albumQr || !(e.data.alto > 50)) return;
  document.querySelectorAll('iframe.aq-qr').forEach((f) => { if (f.contentWindow === e.source) f.style.height = `${Math.min(1400, e.data.alto)}px`; });
});
const FLECHA = '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
function conFlecha(el, fila, fondo) {
  const mas = el('button', { type: 'button', class: 'ad-menu-mas aq-flecha', 'aria-label': 'Ver más opciones', html: FLECHA, onclick: () => fila.scrollBy({ left: fila.clientWidth * 0.6, behavior: 'smooth' }) });
  mas.style.setProperty('--fondo-flecha', fondo);
  const ver = () => { mas.hidden = fila.scrollLeft + fila.clientWidth >= fila.scrollWidth - 4; };
  fila.addEventListener('scroll', ver, { passive: true });
  addEventListener('resize', ver);
  requestAnimationFrame(ver); setTimeout(ver, 300);
  return el('div', { class: 'aq-desliza' }, fila, mas);
}

// README (ronda 122): opciones · empresa: evento de un profesional (Duo): nada lleva a Albunear (ni panel, ni pago, ni links)
//                              · mejora: Deluxe con el álbum Classic → banner para pasar a Platinum (diferencia −5 %)
export function vistaAlbumQr(ctx, { tr, album, inicial = 'qr', /* README (ronda 158): abre en QR y Link */ empresa = false, mejora = true, suelto = false /* README (ronda 186): Álbum QR vendido acá, sin invitación */, borrar = !suelto,
  // README (ronda 186 b): panel propio del Álbum QR. externo: sin la caja ni las pestañas internas (las pone el panel) y devuelve
  // una API (abrir una pestaña en un contenedor, tarjetas de Resumen…). irA: cambiar de pestaña desde adentro (p. ej. «Cambiar diseño»).
  // onMejorar(plan): los avisos con candado llevan «Mejorar plan». tarjetas: botón «Tarjetas para imprimir» (página de Albunear).
  // datosEvento: { tipos, editable, guardar(datos), pedirCambio } → Ajustes con los datos del evento (tipo, nombres y fecha).
  externo = false, irA = null, onMejorar = null, tarjetas = !empresa, datosEvento = null }) {
  const el = ctx.el;
  const boda = ctx.S.evento.tipo === 'boda';
  const pedir = (accion, extra = {}) => ctx.api('/albumqr', { method: 'POST', body: JSON.stringify({ accion, ...extra }) });
  const ico = (k) => el('span', { class: 'aq-ico', html: I[k] });
  const conIco = (k, texto) => [ico(k), el('span', {}, tr(texto))];
  const idioma = () => { const c = window.AI_REGIONAL?.clave?.() || 'es'; return c.slice(0, 2); };
  // Idioma del panel completo (es-mx, pt-br…): Albunear arma el detalle del plan en ese idioma
  const idiomaPanel = () => String(window.AI_REGIONAL?.clave?.() || 'es').toLowerCase();
  let info = null;           // { event, counts, plan } de Albunear
  let pestana = inicial;
  let zipMod = null;

  let cuerpo = el('div', { class: 'aq-cuerpo' }, el('p', { class: 'ayuda' }, tr('Cargando…')));
  // README (ronda 122): Diseño y Ajustes también se manejan desde acá (sin entrar a Albunear)
  // README (ronda 154): como en Albunear, «QR» y «Link» son una sola pestaña y el libro pasa a llamarse «Libro de visitas»
  // README (ronda 156): pestaña Momentos (como en Albunear; en Classic se ve con todo desactivado y el candado)
  // README (ronda 158): orden pedido: QR y Link · Fotos · Momentos · Libro de visitas · Diseño · Moderar · Ajustes
  const BOTONES = [['qr', 'QR y Link'], ['fotos', 'Fotos'], ['momentos', 'Momentos'], ['firmas', 'Libro de visitas'], ['diseno', 'Diseño'], ['moderar', 'Moderar'], ['ajustes', 'Ajustes']];
  if (pestana === 'link') pestana = 'qr';
  const ICONO_TAB = { diseno: 'paleta', firmas: 'libro', momentos: 'camara' };
  const botonesTab = BOTONES.map(([id, t]) => el('button', { type: 'button', class: 'aq-tab', 'data-id': id, onclick: () => abrir(id) }, ...conIco(ICONO_TAB[id] || id, t)));
  // El slideshow se abre en una página de Amo Invitar! (también en el dominio del profesional), con la pantalla del álbum adentro
  const claveCli = (() => { try { return sessionStorage.getItem(`clave_${ctx.S.evento.id}`) || ''; } catch { return ''; } })();
  const slideshow = el('a', { class: 'aq-tab aq-tab-verde', target: '_blank', rel: 'noopener', href: `/panel/slideshow.html?ev=${encodeURIComponent(ctx.S.evento.id)}${claveCli ? `&k=${encodeURIComponent(claveCli)}` : ''}` }, ...conIco('pantalla', 'Slideshow en vivo'));
  const zipBtn = el('button', { type: 'button', class: 'aq-tab aq-tab-verde', onclick: () => descargarZip() }, ...conIco('zip', 'Descargar todo'));
  // README (ronda 139): el título sigue al plan del álbum: «Álbum QR Classic» / «Álbum QR Platinum» (solo el título; las pestañas no cambian)
  const titulo = el('h3', {}, tr('Álbum QR'));
  const nombreTitulo = () => { const pl = info?.event?.planId; return `${tr('Álbum QR')}${pl === 'platinum' ? ' Platinum' : ['classic', 'esencial'].includes(pl) ? ' Classic' : ''}`; };
  const caja = el('section', { class: 'ad-tarjeta aq' },
    // README (ronda 154): sin «Ver álbum» en la línea del título (ya está en la pestaña Fotos)
    el('div', { class: 'aq-cabeza' },
      el('div', {}, titulo, suelto ? null : el('p', { class: 'aq-sub' }, tr('Activo reemplaza Instagram Wall.')))),
    // README (ronda 123): como en el panel de Albunear, primero Slideshow y ZIP (verdes, rellenos) y abajo las pestañas
    el('div', { class: 'aq-principales' }, slideshow, zipBtn),
    conFlecha(el, el('div', { class: 'aq-tabs' }, ...botonesTab), '#fff'),
    cuerpo);
  // README (ronda 122): Deluxe con el álbum Classic: banner chico para pasar a Platinum pagando la diferencia con 5 % menos.
  // El botón lleva a la página de pago del álbum con el cupón ya aplicado (se ve el precio tachado y el monto con descuento).
  const banner = el('div', { class: 'aq-mejora', hidden: true },
    el('span', { class: 'aq-mejora-ico', html: I.estrella }),
    el('div', {}, el('strong', {}, tr('Pasa tu álbum a Platinum')),
      el('small', {}, tr('Fotos originales, videos 4K, portada con foto y diseños exclusivos. Pagas solo la diferencia, con un 5 % de descuento.'))),
    el('button', { type: 'button', class: 'btn btn-chico aq-mejora-btn', onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true;
      const w = window.open('', '_blank');
      try { const r = await pedir('mejora', { lang: idioma() }); if (w) w.location = r.url; else location.href = r.url; } catch (x) { w?.close(); ctx.aviso(x.message, true); }
      b.disabled = false;
    } }, tr('Pasar a Platinum')));
  // README (ronda 154): el banner va al final, dentro del marco blanco (antes, debajo de Slideshow y Descargar)
  caja.append(banner);

  // ── Datos del álbum (contadores, ajustes, link del slideshow) ──
  const cargarInfo = async () => {
    info = await pedir('info', { lang: idiomaPanel() });
    titulo.textContent = nombreTitulo();
    const url = info.event?.screenUrl;
    slideshow.classList.toggle('apagado', !url);
    // README (ronda 186 b): como en Albunear, con 🔒 si el plan no los incluye
    slideshow.querySelector('span:last-child').textContent = `${tr('Slideshow en vivo')}${url ? '' : ' 🔒'}`;
    zipBtn.querySelector('span:last-child').textContent = `${tr('Descargar todo')}${info.event?.planFeatures?.zip === false ? ' 🔒' : ''}`;
    slideshow.onclick = url ? null : (e) => { e.preventDefault(); if (onMejorar) onMejorar('classic'); else ctx.aviso(tr('El slideshow en vivo no está incluido en el plan de este álbum.'), true); };
    banner.hidden = !(mejora && !empresa && ['classic', 'esencial'].includes(info.event?.planId) && info.event?.status === 'active');
    return info;
  };

  // README (ronda 154): links del álbum (los arma Albunear; con marca blanca, en el dominio de quien lo ofrece):
  // subir = página del invitado · ver = álbum de los invitados (todas las fotos) · momentos (Platinum) · clave del álbum
  const links = () => ({ subir: album.link, ver: info?.album?.album || album.link, momentos: info?.album?.momentos || null, clave: info?.event?.codeRequired ? info?.event?.accessCode || info?.album?.clave || '' : '' });
  const titulo1 = () => [ctx.datos.nombres?.a, ctx.datos.nombres?.b].filter(Boolean).join(' & ') || tr('Nuestro álbum');
  const copiarTexto = async (t, aviso) => { try { await navigator.clipboard.writeText(t); ctx.aviso(tr(aviso)); } catch { prompt(tr('Copiar:'), t); } };
  // Compartir: título + link en el texto (con { url } Windows mostraba una vista previa con el ícono pixelado)
  const compartirLink = async (link, titulo) => {
    const texto = `${titulo}\n${link}`;
    if (navigator.share) { try { await navigator.share({ title: titulo, text: texto }); } catch { /* cancelado */ } } else copiarTexto(link, 'Link copiado');
  };
  const esPlatinum = () => info?.event?.planId === 'platinum';

  // README (ronda 158): el libro de visitas en PDF y en HTML lo arma Albunear (mismo diseño que en su panel) en una página
  // oculta de este dominio (/panel/albunear/libro.html). Con los profesionales, sin la marca de Albunear.
  const idiomaAlbunear = () => { const c = String(window.AI_REGIONAL?.clave?.() || 'es').toLowerCase(); return c === 'es-ar' || c === 'es-py' || c === 'es-uy' ? 'es-ar' : c === 'pt-pt' ? 'pt-pt' : /^es-(mx|cl|co|pe|bz|cr|bo)/.test(c) ? 'es-419' : /^(en|pt|fr|it|de|nl)/.test(c) ? c.slice(0, 2) : 'es'; };
  let kit = null;
  const kitLibro = () => kit || (kit = new Promise((ok, mal) => {
    const f = el('iframe', { src: `/panel/albunear/libro.html?lang=${idiomaAlbunear()}`, title: '', 'aria-hidden': 'true', tabindex: '-1', style: 'position:fixed;left:-9999px;top:0;width:900px;height:600px;border:0;visibility:hidden' });
    const tope = setTimeout(() => { kit = null; f.remove(); mal(new Error(tr('No se pudo preparar el libro de visitas. Prueba de nuevo.'))); }, 20000);
    f.onload = () => { clearTimeout(tope); const w = f.contentWindow; if (w?.LIBRO_LISTO) ok(w.FW); else { kit = null; f.remove(); mal(new Error(tr('No se pudo preparar el libro de visitas. Prueba de nuevo.'))); } };
    document.body.append(f);
  }));
  const eventoLibro = () => ({ ...(info?.event || {}), ...(empresa ? { pro: { level: 'studio' } } : {}) });
  const conEstilo = () => !!(info?.event?.planFeatures?.themes ?? info?.event?.plan?.themes);
  const guardarBlob = (blob, nombre) => { const a = el('a', { href: URL.createObjectURL(blob), download: nombre }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 30000); };
  const limpio = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w ]+/g, '').trim().replace(/\s+/g, '-').slice(0, 40);
  // Mensajes de voz: los MP3 con el nombre de quien la dejó y una página «Escuchar» que funciona sin internet (como Albunear)
  const archivosVoz = (FW, msgs, carpeta) => {
    const lista = msgs.filter((m) => m.audio).slice().reverse();
    const files = lista.map((m, i) => { m._file = `${String(i + 1).padStart(3, '0')}-${limpio(m.name) || 'invitado'}.mp3`; return { url: m.audio, name: carpeta + m._file, size: 0 }; });
    const esc = FW.esc, titulo = FW.title(eventoLibro());
    const html = `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(FW.t('voice.listen'))} · ${esc(titulo)}</title>` +
      '<style>body{margin:0;background:#f6f3ee;color:#222;font:16px/1.5 system-ui,sans-serif}main{max-width:760px;margin:0 auto;padding:28px 18px}h1{font:500 28px Georgia,serif;margin:0 0 4px}article{background:#fff;border-radius:14px;padding:14px 16px;margin:12px 0;box-shadow:0 2px 10px rgba(0,0,0,.05)}b{display:block}small{color:#777}p{margin:6px 0;font-style:italic}audio{width:100%;margin-top:6px}</style></head><body><main>' +
      `<h1>${esc(titulo)}</h1><small>${esc(FW.t('voice.listenSub', { n: lista.length }))}</small>` +
      lista.map((m) => `<article><b>${esc(m.name || FW.t('common.guest'))}</b><small>${esc(FW.dateTime(m.t))}${m.secs ? ` · ${Math.round(m.secs)} s` : ''}</small>${m.body ? `<p>«${esc(m.body)}»</p>` : ''}<audio controls preload="none" src="${esc(m._file)}"></audio></article>`).join('') + '</main></body></html>';
    files.push({ blob: new Blob([html], { type: 'text/html' }), name: `${carpeta}${FW.t('voice.listenFile')}.html` });
    return files;
  };

  // README (ronda 186 b): aviso de función no incluida, con «Mejorar plan» (como en Albunear: link en línea)
  const candado = (texto, plan = 'platinum', vars) => {
    const link = onMejorar ? el('button', { type: 'button', class: 'btn-link aq-candado-link', onclick: () => onMejorar(plan) }, tr('Mejorar plan')) : null;
    return el('p', { class: 'aq-texto aq-candado' }, '🔒 ', tr(texto, vars), link ? ' · ' : null, link);
  };
  const irPestana = (id) => (irA ? irA(id) : abrir(id));
  function abrir(id, destino) {
    if (destino) cuerpo = destino;
    pestana = id;
    botonesTab.forEach((b) => b.classList.toggle('activo', b.dataset.id === id));
    clearInterval(caja._reloj);
    ({ fotos: tabFotos, momentos: tabMomentos, qr: tabQr, firmas: tabFirmas, moderar: tabModerar, diseno: tabDiseno, ajustes: tabAjustes })[id]();
  }

  // ── Fotos ──
  let filtro = 'all', orden = 'recent', vista = 'm', media = [], hayMas = false, seleccion = null;
  const fechaCorta = (t) => { try { return new Date(t * 1000).toLocaleDateString(idioma(), { day: 'numeric', month: 'short' }).replace('.', ''); } catch { return ''; } };
  const dur = (s) => (s ? (s >= 60 ? `${Math.floor(s / 60)}:${String(Math.round(s % 60)).padStart(2, '0')}` : `${Math.round(s)}s`) : '');
  async function lote(ids, que, msg) {
    if (que === 'delete' && !confirm(tr(ids.length > 1 ? '¿Borrar {n} fotos y videos? No se puede deshacer.' : '¿Borrar esta foto? No se puede deshacer.', { n: ids.length }))) return false;
    try {
      await pedir('lote', { ids, que });
      ctx.aviso(tr(msg));
      return true;
    } catch (e) {
      ctx.aviso(e.datos?.codigo === 'err.maxFeatured' ? tr('Se pueden destacar hasta 3 fotos.') : e.message, true);
      return false;
    }
  }
  async function bajar(m) {
    const nombre = `${(info?.event?.slug || 'album')}-${m.id}.${(String(m.original || m.src).split('?')[0].split('.').pop() || 'jpg').slice(0, 4)}`;
    try {
      const r = await fetch(m.original || m.src);
      if (!r.ok) throw new Error('descarga');
      const b = await r.blob();
      const a = el('a', { href: URL.createObjectURL(b), download: nombre });
      document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 30000);
    } catch { window.open(m.original || m.src, '_blank', 'noopener'); }
  }
  function tabFotos() {
    const c = info?.counts || {};
    // README (ronda 119): como en Albunear, en el celular los filtros van con ícono («Todas» queda en palabra) y la vista
    // de la grilla en la misma línea; debajo, el orden y «Seleccionar». En la compu siguen las palabras.
    const chips = [['all', 'Todas', c.total, ''], ['fav', 'Favoritas', c.fav, 'corazon'], ['featured', 'Destacadas', `${c.featured || 0}/3`, 'pin'], ['hidden', 'Ocultas', (c.hidden || 0) + (c.pending || 0), 'ocultar'], ['video', 'Videos', c.videos, 'video']];
    const filtros = el('div', { class: 'aq-filtros', role: 'tablist' }, chips.map(([k, t, n, ico]) => el('button', { type: 'button', class: `aq-filtro${filtro === k ? ' activo' : ''}`, title: tr(t), 'aria-label': tr(t), onclick: () => { filtro = k; tabFotos(); } },
      ...(ico ? [el('span', { class: 'aq-f-ico', html: I[ico] })] : []), el('span', { class: ico ? 'aq-f-nombre' : '' }, tr(t)), el('b', {}, String(n ?? 0)))));
    const ordenSel = el('select', { class: 'aq-orden', 'aria-label': tr('Ordenar') }, [['recent', 'Más recientes'], ['oldest', 'Más antiguas'], ['likes', 'Más gustadas']].map(([v, t]) => el('option', { value: v, selected: v === orden }, tr(t))));
    ordenSel.addEventListener('change', () => { orden = ordenSel.value; cargar(true); });
    const vistas = el('div', { class: 'aq-vistas' }, [['l', 'vistaGrande'], ['m', 'vistaMedia'], ['s', 'vistaChica']].map(([v, k]) => el('button', { type: 'button', class: vista === v ? 'activo' : '', 'aria-label': tr('Vista'), html: I[k],
      onclick: (e) => { vista = v; grid.className = `aq-grid v-${v}`; e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('activo', b === e.currentTarget)); } })));
    // README (ronda 119): «Seleccionar» → «Seleccionar todo» → «Desmarcar» (deja todo sin marcar); «Cancelar» sale
    const todas = () => !!seleccion && media.length > 0 && media.every((m) => seleccion.has(m.id));
    const selBtn = el('button', { type: 'button', class: 'aq-chip aq-sel', onclick: () => {
      if (!seleccion) seleccion = new Set();
      else seleccion = todas() ? new Set() : new Set(media.map((m) => m.id));
      pintarLote(); pintar();
    } });
    const barraLote = el('div', { class: 'aq-lote', hidden: true });
    const grid = el('div', { class: `aq-grid v-${vista}` });
    const masBtn = el('button', { type: 'button', class: 'btn btn-sec btn-chico aq-mas', hidden: true, onclick: () => cargar(false) }, tr('Cargar más'));
    const vacio = el('p', { class: 'aq-vacio', hidden: true }, tr('Todavía no hay fotos. Comparte tu QR y aparecerán aquí en tiempo real.'));
    // README (ronda 154): misma distribución que Albunear: título + contador · párrafo · Cargar fotos, Ver álbum y compartir
    const L = links();
    const total = c.total || 0;
    const cabeza = el('div', { class: 'aq-fcab' },
      el('div', { class: 'aq-fcab-t' }, el('h3', {}, tr('Álbum de los invitados')), el('span', { class: 'aq-pill' }, tr(total === 1 ? '1 foto' : '{n} fotos', { n: total }))),
      el('p', { class: 'aq-texto' }, tr('Aquí podrás ver y administrar todas las imágenes que suban los invitados.')),
      info?.event?.planId === 'free' && info?.event?.planFeatures?.maxMedia ? candado('Plan gratis, hasta {n} fotos. Pásate a Classic para tener fotos y videos ilimitados.', 'classic', { n: info.event.planFeatures.maxMedia }) : null,
      el('div', { class: 'aq-fbotones' },
        el('a', { class: 'btn btn-chico aq-fsubir', href: L.subir, target: '_blank', rel: 'noopener', title: tr('Cargar fotos') }, ico('subir'), el('span', {}, tr('Cargar fotos'))),
        el('a', { class: 'btn btn-sec btn-chico', href: L.ver, target: '_blank', rel: 'noopener' }, ico('ojo'), el('span', {}, tr('Ver álbum'))),
        el('button', { type: 'button', class: 'aq-ic', title: tr('Compartir'), 'aria-label': tr('Compartir'), html: I.compartir, onclick: () => compartirLink(L.ver, `${tr('Álbum de fotos')} · ${titulo1()}`) })));
    cuerpo.replaceChildren(cabeza, el('div', { class: 'aq-barra' }, filtros, el('div', { class: 'aq-barra-der' }, ordenSel, selBtn), vistas), barraLote, grid, vacio, masBtn);
    pintarLote();

    function pintarLote() {
      barraLote.hidden = !seleccion;
      selBtn.classList.toggle('activo', !!seleccion);
      selBtn.replaceChildren(...conIco('seleccionar', !seleccion ? 'Seleccionar' : todas() ? 'Desmarcar' : 'Seleccionar todo'));
      if (!seleccion) return;
      const ids = [...seleccion];
      const hacer = (que, msg) => async () => { if (!ids.length) return; if (await lote(ids, que, msg)) { seleccion = new Set(); await refrescar(); } };
      // README (ronda 119): arriba «N seleccionadas» (chico) y Cancelar; los botones, en la línea de abajo
      barraLote.replaceChildren(el('div', { class: 'aq-lote-cab' }, el('span', { class: 'aq-lote-n' }, tr('{n} seleccionadas', { n: ids.length })),
        el('button', { type: 'button', class: 'btn-link', onclick: () => { seleccion = null; pintarLote(); pintar(); } }, tr('Cancelar'))),
        el('button', { type: 'button', class: 'aq-chip', disabled: !ids.length, onclick: hacer('fav', 'Marcadas como favoritas') }, ...conIco('corazon', 'Favorita')),
        el('button', { type: 'button', class: 'aq-chip', disabled: !ids.length, onclick: hacer('feature', 'Destacadas') }, ...conIco('pin', 'Destacar')),
        el('button', { type: 'button', class: 'aq-chip', disabled: !ids.length, onclick: hacer('hide', 'Ocultas') }, ...conIco('ocultar', 'Ocultar')),
        el('button', { type: 'button', class: 'aq-chip', disabled: !ids.length, onclick: hacer('show', 'Visibles de nuevo') }, ...conIco('ojo', 'Mostrar')),
        el('button', { type: 'button', class: 'aq-chip', disabled: !ids.length, onclick: async () => { for (const m of media.filter((x) => seleccion.has(x.id))) await bajar(m); } }, ...conIco('descargar', 'Descargar')),
        el('button', { type: 'button', class: 'aq-chip peligro', disabled: !ids.length, onclick: hacer('delete', 'Borradas') }, ...conIco('borrar', 'Borrar')));
    }
    function pintar() {
      vacio.hidden = media.length > 0;
      if (!media.length && filtro !== 'all') vacio.textContent = tr('No hay fotos en este filtro.');
      masBtn.hidden = !hayMas;
      grid.replaceChildren(...media.map((m, i) => itemFoto(m, i)));
    }
    function itemFoto(m, i) {
      const marcado = seleccion?.has(m.id);
      const oculta = m.status === 'hidden' || m.status === 'pending';
      const accion = async (e, que, msg) => { e.stopPropagation(); if (await lote([m.id], que, msg)) await refrescar(); };
      const menu = el('div', { class: 'aq-menu', hidden: true },
        el('button', { type: 'button', onclick: (e) => { e.stopPropagation(); bajar(m); } }, ...conIco('descargar', 'Descargar')),
        el('button', { type: 'button', onclick: (e) => accion(e, oculta ? 'show' : 'hide', oculta ? 'Visible de nuevo' : 'Oculta') }, ...conIco(oculta ? 'ojo' : 'ocultar', oculta ? (m.status === 'pending' ? 'Aprobar' : 'Mostrar') : 'Ocultar')),
        el('button', { type: 'button', class: 'peligro', onclick: (e) => accion(e, 'delete', 'Borrada') }, ...conIco('borrar', 'Borrar')));
      return el('div', { class: `aq-item${marcado ? ' marcado' : ''}${oculta ? ' oculta' : ''}`, role: 'button', tabindex: '0',
        onclick: () => { if (seleccion) { marcado ? seleccion.delete(m.id) : seleccion.add(m.id); pintarLote(); pintar(); } else verGrande(i); },
        onkeydown: (e) => { if (e.key === 'Enter') e.currentTarget.click(); } },
        el('img', { src: m.thumb || m.src, alt: '', loading: 'lazy' }),
        m.kind === 'video' ? el('span', { class: 'aq-badge aq-video' }, '▶ ', dur(m.duration)) : null,
        oculta ? el('span', { class: 'aq-badge aq-oculta' }, tr(m.status === 'pending' ? 'Pendiente' : 'Oculta')) : null,
        el('span', { class: 'aq-fecha' }, fechaCorta(m.t)),
        m.likes ? el('span', { class: 'aq-likes' }, '♥ ', String(m.likes)) : null,
        seleccion ? el('span', { class: 'aq-check', html: marcado ? I.check : '' }) : el('div', { class: 'aq-acc' },
          el('button', { type: 'button', class: m.favorite ? 'activo' : '', title: tr('Favorita'), html: m.favorite ? I.corazonLleno : I.corazon, onclick: (e) => accion(e, m.favorite ? 'unfav' : 'fav', m.favorite ? 'Ya no es favorita' : 'Favorita') }),
          el('button', { type: 'button', class: m.featured ? 'activo' : '', title: tr('Destacar'), html: I.pin, onclick: (e) => accion(e, m.featured ? 'unfeature' : 'feature', m.featured ? 'Ya no está destacada' : 'Destacada') }),
          el('button', { type: 'button', title: tr('Más'), html: I.mas, onclick: (e) => { e.stopPropagation(); document.querySelectorAll('.aq-menu').forEach((x) => { if (x !== menu) x.hidden = true; }); menu.hidden = !menu.hidden; } }),
          menu));
    }
    async function cargar(desde0) {
      try {
        const r = await pedir('media', { filtro, orden, desde: desde0 ? 0 : media.length, cantidad: 120 });
        media = desde0 ? r.media || [] : media.concat(r.media || []);
        hayMas = !!r.more;
        pintar(); pintarLote();
      } catch (e) { cuerpo.replaceChildren(el('p', { class: 'aq-vacio' }, e.message)); }
    }
    async function refrescar() { await cargarInfo().catch(() => {}); const sel = seleccion; tabFotos(); seleccion = sel; }
    // Galería grande: flechas, descargar, favorita, destacar, ocultar y borrar
    function verGrande(i) {
      let k = i;
      const fondo = el('div', { class: 'aq-lightbox', role: 'dialog', 'aria-modal': 'true' });
      const cerrar = () => { fondo.remove(); removeEventListener('keydown', teclas); };
      const teclas = (e) => { if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); };
      const ir = (d) => { k = (k + d + media.length) % media.length; mostrar(); };
      const mostrar = () => {
        const m = media[k];
        if (!m) return cerrar();
        const oculta = m.status === 'hidden' || m.status === 'pending';
        const hacer = async (que, msg) => { if (await lote([m.id], que, msg)) { if (que === 'delete') { media.splice(k, 1); if (!media.length) return cerrar(); k = Math.min(k, media.length - 1); } else Object.assign(m, que === 'fav' ? { favorite: true } : que === 'unfav' ? { favorite: false } : que === 'feature' ? { featured: true } : que === 'unfeature' ? { featured: false } : que === 'hide' ? { status: 'hidden' } : { status: 'visible' }); mostrar(); pintar(); cargarInfo().catch(() => {}); } };
        fondo.replaceChildren(
          el('div', { class: 'aq-lb-barra' },
            el('span', { class: 'aq-lb-info' }, [m.name, fechaCorta(m.t)].filter(Boolean).join(' · '), ` · ${k + 1}/${media.length}`),
            el('div', { class: 'aq-lb-acc' },
              el('button', { type: 'button', title: tr('Descargar'), html: I.descargar, onclick: () => bajar(m) }),
              el('button', { type: 'button', class: m.favorite ? 'activo' : '', title: tr('Favorita'), html: m.favorite ? I.corazonLleno : I.corazon, onclick: () => hacer(m.favorite ? 'unfav' : 'fav', m.favorite ? 'Ya no es favorita' : 'Favorita') }),
              el('button', { type: 'button', class: m.featured ? 'activo' : '', title: tr('Destacar'), html: I.pin, onclick: () => hacer(m.featured ? 'unfeature' : 'feature', m.featured ? 'Ya no está destacada' : 'Destacada') }),
              el('button', { type: 'button', title: tr(oculta ? 'Mostrar' : 'Ocultar'), html: oculta ? I.ojo : I.ocultar, onclick: () => hacer(oculta ? 'show' : 'hide', oculta ? 'Visible de nuevo' : 'Oculta') }),
              el('button', { type: 'button', class: 'peligro', title: tr('Borrar'), html: I.borrar, onclick: () => hacer('delete', 'Borrada') }),
              el('button', { type: 'button', title: tr('Cerrar'), html: I.cerrar, onclick: cerrar }))),
          el('button', { type: 'button', class: 'aq-lb-flecha izq', 'aria-label': tr('Anterior'), html: I.izq, onclick: () => ir(-1) }),
          m.kind === 'video' ? el('video', { src: m.video || m.src, controls: true, autoplay: true, playsinline: true, poster: m.thumb || '' }) : el('img', { src: m.src, alt: '' }),
          el('button', { type: 'button', class: 'aq-lb-flecha der', 'aria-label': tr('Siguiente'), html: I.der, onclick: () => ir(1) }));
      };
      fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrar(); });
      addEventListener('keydown', teclas);
      document.body.append(fondo);
      mostrar();
    }
    pintarLote();
    cargar(true);
    // Fotos nuevas en tiempo real: cada 20 segundos se revisa si llegaron más (solo mirando «Todas», sin seleccionar)
    caja._reloj = setInterval(async () => {
      if (!cuerpo.isConnected) return clearInterval(caja._reloj);
      if (pestana !== 'fotos' || seleccion || filtro !== 'all' || document.hidden) return;
      const antes = info?.counts?.total;
      await cargarInfo().catch(() => {});
      if (info?.counts?.total !== antes) tabFotos();
    }, 20000);
  }

  // ── Momentos (ronda 156): el álbum oficial con las fotos que elige el cliente, ordenadas por momentos (solo Platinum).
  // Todo pasa por Socios.album { accion: 'momentos' }; las fotos se achican en el navegador (1600 px + miniatura de 480 px,
  // WebP o JPEG) y se suben por el Worker (/album-recursos/api/up), así no dependen del almacenamiento ni de su CORS.
  let moFiltro = 'all', moTam = 'm', mo = null;
  const SALIDA = (() => { try { return document.createElement('canvas').toDataURL('image/webp').startsWith('data:image/webp') ? 'image/webp' : 'image/jpeg'; } catch { return 'image/jpeg'; } })();
  const pedirMo = (que, extra = {}) => pedir('momentos', { que, ...extra });
  async function tabMomentos() {
    const puede = esPlatinum();
    const L = links();
    const verLink = L.momentos || String(L.subir || '').replace(/\/a\/([\w-]+)$/, '/momentos/$1');
    const pill = el('span', { class: 'aq-pill' }, tr('{n} de {max} fotos', { n: 0, max: 400 }));
    const subir = el('button', { type: 'button', class: 'btn btn-chico aq-fsubir', disabled: !puede, title: tr('Cargar fotos'), onclick: () => dialogoSubir(moFiltro !== 'all' ? moFiltro : '') }, ico('subir'), el('span', {}, tr('Cargar fotos')));
    const ver = el(puede ? 'a' : 'button', { class: 'btn btn-sec btn-chico', ...(puede ? { href: verLink, target: '_blank', rel: 'noopener' } : { type: 'button', disabled: true }) }, ico('ojo'), el('span', {}, tr('Ver álbum')));
    const compartir = el('button', { type: 'button', class: 'aq-ic', disabled: !puede, title: tr('Compartir'), 'aria-label': tr('Compartir'), html: I.compartir, onclick: () => compartirLink(verLink, `${tr('Álbum Momentos')} · ${titulo1()}`) });
    const ajustes = el('button', { type: 'button', class: 'btn btn-sec btn-chico', disabled: !puede, onclick: () => dialogoAjustesMo() }, ico('ajustes'), el('span', {}, tr('Ajustes del álbum')));
    const filtros = el('div', { class: 'aq-filtros', role: 'tablist' });
    const vistas = el('div', { class: 'aq-vistas' }, [['l', 'vistaGrande'], ['m', 'vistaMedia'], ['s', 'vistaChica']].map(([v, k]) => el('button', { type: 'button', class: moTam === v ? 'activo' : '', disabled: !puede, 'aria-label': tr('Vista'), html: I[k],
      onclick: (e) => { moTam = v; e.currentTarget.parentNode.querySelectorAll('button').forEach((b) => b.classList.toggle('activo', b === e.currentTarget)); pintarMo(); } })));
    const secs = el('div', { class: 'aq-mo-secs' });
    const mejoraLink = mejora && !empresa ? el('button', { type: 'button', class: 'btn-link aq-candado-link', onclick: async (e) => {
      const b = e.currentTarget; b.disabled = true; const w = window.open('', '_blank');
      try { const r = await pedir('mejora', { lang: idioma() }); if (w) w.location = r.url; else location.href = r.url; } catch (x) { w?.close(); ctx.aviso(x.message, true); }
      b.disabled = false;
    } }, tr('Pasar a Platinum')) : null;
    cuerpo.replaceChildren(...[
      el('div', { class: 'aq-fcab-t' }, el('h3', {}, tr('Álbum Momentos')), pill),
      el('p', { class: 'aq-texto' }, tr(boda ? 'El álbum oficial de su boda: las fotos que ustedes elijan (del fotógrafo, de la familia…), ordenadas por momentos. Sus invitados lo ven con un diseño especial y pueden darle «me gusta».' : 'El álbum oficial de tu evento: las fotos que elijas (del fotógrafo, de la familia…), ordenadas por momentos. Tus invitados lo ven con un diseño especial y pueden darle «me gusta».')),
      puede ? null : onMejorar ? candado('El álbum Momentos está incluido en el álbum Platinum.') : el('p', { class: 'aq-texto aq-candado' }, '🔒 ', tr('El álbum Momentos está incluido en el álbum Platinum.'), mejoraLink ? ' ' : null, mejoraLink),
      el('div', { class: 'aq-fbotones' }, subir, ver, compartir, ajustes),
      el('div', { class: 'aq-barra' }, filtros, vistas),
      secs].filter(Boolean));
    function pintarMo() {
      if (!mo) return;
      pill.textContent = tr('{n} de {max} fotos', { n: mo.count || 0, max: mo.max || 400 });
      if (moFiltro !== 'all' && !mo.moments.some((m) => m.id === moFiltro)) moFiltro = 'all';
      filtros.replaceChildren(...[{ id: 'all', title: tr('Todos') }, ...mo.moments].map((m) => el('button', { type: 'button', class: `aq-filtro${m.id === moFiltro ? ' activo' : ''}`, onclick: () => { moFiltro = m.id; pintarMo(); } }, m.title)));
      if (!mo.moments.length) {
        secs.replaceChildren(el('div', { class: 'aq-vacio' }, el('p', {}, tr('Todavía no hay momentos. Crea el primero al cargar las fotos: «Preparativos», «Ceremonia», «Fiesta»…')),
          el('button', { type: 'button', class: 'btn btn-chico', onclick: () => dialogoSubir('') }, ico('subir'), el('span', {}, tr('Cargar fotos')))));
        return;
      }
      const lista = mo.moments.filter((m) => moFiltro === 'all' || m.id === moFiltro);
      const liked = new Set(mo.liked || []);
      secs.replaceChildren(...lista.map((m, i) => {
        const fotos = mo.photos.filter((f) => f.moment === m.id);
        const acc = (html, titulo, fn, peligro) => el('button', { type: 'button', class: peligro ? 'peligro' : '', title: tr(titulo), 'aria-label': tr(titulo), html, onclick: fn });
        return el('section', { class: 'aq-mo-sec' },
          el('div', { class: 'aq-mo-cab' }, el('h4', {}, m.title), el('span', { class: 'aq-mo-n' }, String(fotos.length)),
            el('span', { class: 'aq-mo-acc' },
              acc(I.subir, 'Cargar fotos', () => dialogoSubir(m.id)),
              acc('✎', 'Cambiar el nombre', async () => { const n = prompt(tr('Cambiar el nombre'), m.title); if (n && n.trim() && n.trim() !== m.title) { await accionMo(() => pedirMo('editar', { id: m.id, title: n.trim() })); } }),
              moFiltro === 'all' && i > 0 ? acc('↑', 'Subir', () => accionMo(() => pedirMo('editar', { id: m.id, move: 'up' }))) : null,
              moFiltro === 'all' && i < lista.length - 1 ? acc('↓', 'Bajar', () => accionMo(() => pedirMo('editar', { id: m.id, move: 'down' }))) : null,
              acc(I.borrar, 'Borrar el momento', async () => { if (confirm(tr('¿Borrar este momento con todas sus fotos? No se puede deshacer.'))) await accionMo(() => pedirMo('borrarMomento', { id: m.id }), 'Borrado'); }, true))),
          fotos.length ? el('div', { class: `aq-grid v-${moTam}` }, ...fotos.map((f, k) => el('div', { class: 'aq-item', role: 'button', tabindex: '0', onclick: () => verMo(fotos, k) },
            el('img', { src: f.thumb, alt: '', loading: 'lazy' }),
            f.likes ? el('span', { class: 'aq-likes' }, '♥ ', String(f.likes)) : null,
            f.pinned ? el('span', { class: 'aq-badge' }, '📌') : null,
            el('div', { class: 'aq-acc' },
              el('button', { type: 'button', class: liked.has(f.id) ? 'activo' : '', title: tr('Me gusta'), html: liked.has(f.id) ? I.corazonLleno : I.corazon, onclick: (e) => { e.stopPropagation(); accionMo(() => pedirMo('fotos', { ids: [f.id], action: liked.has(f.id) ? 'unlike' : 'like' })); } }),
              el('button', { type: 'button', class: f.pinned ? 'activo' : '', title: tr('Fijar arriba'), html: I.pin, onclick: (e) => { e.stopPropagation(); accionMo(() => pedirMo('fotos', { ids: [f.id], action: f.pinned ? 'unpin' : 'pin' })); } }),
              el('button', { type: 'button', class: 'peligro', title: tr('Borrar'), html: I.borrar, onclick: (e) => { e.stopPropagation(); if (confirm(tr('¿Borrar esta foto? No se puede deshacer.'))) accionMo(() => pedirMo('fotos', { ids: [f.id], action: 'delete' }), 'Borrada'); } })))))
            : el('p', { class: 'aq-texto' }, tr('Este momento todavía no tiene fotos.')));
      }));
    }
    async function cargarMo() {
      try { mo = await pedirMo('lista'); pintarMo(); } catch (e) { secs.replaceChildren(el('p', { class: 'aq-vacio' }, e.message)); }
    }
    async function accionMo(fn, aviso) {
      try { await fn(); if (aviso) ctx.aviso(tr(aviso)); await cargarMo(); } catch (e) { ctx.aviso(e.message, true); }
    }
    // Vista grande: flechas y cerrar
    function verMo(lista, i) {
      let k = i;
      const fondo = el('div', { class: 'aq-lightbox', role: 'dialog', 'aria-modal': 'true' });
      const cerrar = () => { fondo.remove(); removeEventListener('keydown', teclas); };
      const ir = (d) => { k = (k + d + lista.length) % lista.length; mostrar(); };
      const teclas = (e) => { if (e.key === 'Escape') cerrar(); if (e.key === 'ArrowRight') ir(1); if (e.key === 'ArrowLeft') ir(-1); };
      const mostrar = () => fondo.replaceChildren(
        el('div', { class: 'aq-lb-barra' }, el('span', { class: 'aq-lb-info' }, `${k + 1}/${lista.length}`), el('div', { class: 'aq-lb-acc' }, el('button', { type: 'button', title: tr('Cerrar'), html: I.cerrar, onclick: cerrar }))),
        el('button', { type: 'button', class: 'aq-lb-flecha izq', 'aria-label': tr('Anterior'), html: I.izq, onclick: () => ir(-1) }),
        el('img', { src: lista[k].src, alt: '' }),
        el('button', { type: 'button', class: 'aq-lb-flecha der', 'aria-label': tr('Siguiente'), html: I.der, onclick: () => ir(1) }));
      fondo.addEventListener('click', (e) => { if (e.target === fondo) cerrar(); });
      addEventListener('keydown', teclas); document.body.append(fondo); mostrar();
    }
    // Ventana: cargar fotos en un momento (o en uno nuevo)
    function dialogoSubir(mid) {
      if (!mo) return;
      const fondo = el('div', { class: 'aq-dlg-fondo' });
      const radios = [...mo.moments.map((m) => [m.id, m.title]), ['__nuevo', `+ ${tr('Nuevo momento')}`]].map(([v, t]) =>
        el('label', { class: 'aq-mo-opt' }, el('input', { type: 'radio', name: 'aq-mo-pick', value: v, checked: v === (mid || '__nuevo') }), el('span', {}, t)));
      const nombre = el('input', { class: 'aq-input', maxlength: 60, placeholder: tr('Preparativos, Ceremonia, Fiesta…') });
      const cajaNombre = el('label', { class: 'aq-campo' }, el('span', { class: 'aq-etiqueta' }, tr('Nombre del nuevo momento')), nombre);
      const archivos = el('input', { type: 'file', accept: 'image/jpeg,image/png,image/webp,image/heic,image/heif,image/gif,image/avif', multiple: true, hidden: true });
      const elegidas = el('small', { class: 'aq-ayuda' });
      const barra = el('div', { class: 'aq-mo-prog', hidden: true }, el('i'));
      const ir = el('button', { type: 'button', class: 'btn btn-chico' }, tr('Subir fotos'));
      const cancelar = el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => { if (!ocupado) fondo.remove(); } }, tr('Cancelar'));
      const elegido = () => fondo.querySelector('input[name="aq-mo-pick"]:checked')?.value || '__nuevo';
      const verNombre = () => { cajaNombre.hidden = elegido() !== '__nuevo'; };
      fondo.addEventListener('change', (e) => { if (e.target.name === 'aq-mo-pick') verNombre(); });
      archivos.onchange = () => { elegidas.textContent = archivos.files.length ? tr('{n} fotos elegidas', { n: archivos.files.length }) : ''; };
      let ocupado = false;
      ir.onclick = async () => {
        const fs = [...archivos.files].filter((f) => /^image\//.test(f.type) && !/svg/.test(f.type));
        if (!fs.length) { ctx.aviso(tr('Elige las fotos.'), true); return; }
        const libres = (mo.max || 400) - (mo.count || 0);
        if (fs.length > libres) { ctx.aviso(tr('El álbum Momentos admite hasta {max} fotos: quedan {n}.', { max: mo.max || 400, n: Math.max(0, libres) }), true); return; }
        let destino = elegido();
        if (destino === '__nuevo' && !nombre.value.trim()) { ctx.aviso(tr('Escribe el nombre del momento.'), true); nombre.focus(); return; }
        ocupado = true; ir.disabled = cancelar.disabled = true; barra.hidden = false;
        let hechas = 0, fallas = 0;
        const avance = () => { barra.firstChild.style.width = `${Math.round(hechas / fs.length * 100)}%`; };
        try {
          if (destino === '__nuevo') destino = (await pedirMo('crear', { title: nombre.value.trim() })).moment.id;
          for (let i = 0; i < fs.length; i += 6) {
            const grupo = fs.slice(i, i + 6);
            const listas = (await Promise.all(grupo.map((f) => prepararMo(f).catch(() => null)))).filter(Boolean);
            fallas += grupo.length - listas.length;
            if (listas.length) {
              const r = await pedirMo('subidas', { moment: destino, items: listas.map((x, j) => ({ ref: j, w: x.w, h: x.h, parts: { disp: { mime: x.disp.type, size: x.disp.size }, thumb: { mime: x.thumb.type, size: x.thumb.size } } })) });
              await Promise.all((r.items || []).map(async (it) => {
                const x = listas[it.ref];
                try { await subirPorWorker(it.targets.disp, x.disp); await subirPorWorker(it.targets.thumb, x.thumb); await pedirMo('completar', { id: it.id }); } catch { fallas++; }
                hechas++; avance();
              }));
            }
            hechas += grupo.length - listas.length; avance();
          }
          moFiltro = destino;
          ctx.aviso(fallas ? tr('Se subieron {n} fotos; {f} no se pudieron subir.', { n: fs.length - fallas, f: fallas }) : tr('{n} fotos subidas', { n: fs.length }), !!fallas);
          fondo.remove();
        } catch (e) { ctx.aviso(e.message, true); ir.disabled = cancelar.disabled = false; }
        ocupado = false;
        cargarMo();
      };
      fondo.append(el('div', { class: 'aq-dlg' }, el('h3', {}, tr('Cargar fotos')),
        el('p', { class: 'aq-texto' }, tr('Elige el momento (o crea uno nuevo) y las fotos. Se guardan en resolución web, solo fotos.')),
        el('div', { class: 'aq-mo-pick' }, ...radios), cajaNombre,
        el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => archivos.click() }, ico('fotos'), el('span', {}, tr('Elegir fotos'))), archivos, elegidas, barra,
        el('div', { class: 'aq-fila aq-dlg-pie' }, cancelar, ir)));
      document.body.append(fondo); verNombre();
    }
    // Ventana: ajustes del álbum Momentos
    function dialogoAjustesMo() {
      const st = mo?.settings || {};
      const fondo = el('div', { class: 'aq-dlg-fondo' });
      const interruptor = (clave, titulo, ayuda) => {
        const i = el('input', { type: 'checkbox', checked: clave === 'public' ? st.public !== false : !!st[clave] });
        i.addEventListener('change', async () => {
          i.disabled = true;
          try { const r = await pedirMo('ajustes', { [clave]: i.checked }); mo.settings = r.settings || { ...st, [clave]: i.checked }; ctx.aviso(tr('Guardado')); }
          catch (x) { i.checked = !i.checked; ctx.aviso(x.message, true); }
          i.disabled = false;
        });
        return el('div', { class: 'aq-ajuste' }, el('div', {}, el('strong', {}, tr(titulo)), el('small', {}, tr(ayuda))), el('label', { class: 'ad-alb-switch' }, i, el('span', { class: 'ad-alb-pista' })));
      };
      fondo.addEventListener('click', (e) => { if (e.target === fondo) fondo.remove(); });
      fondo.append(el('div', { class: 'aq-dlg' }, el('h3', {}, tr('Ajustes del álbum Momentos')),
        interruptor('public', 'Los invitados pueden ver el álbum', 'Aparece el botón Momentos en la página de los invitados y el link se puede compartir.'),
        interruptor('download', 'Las visitas pueden descargar las fotos', 'Una a una, desde el visor.'),
        interruptor('slideshow', 'Proyectarlas en el slideshow', 'Se suman a las fotos de los invitados en el slideshow en vivo.'),
        interruptor('guests', 'Sumar las fotos de los invitados', 'Aparecen en Momentos como un momento más, siempre al final.'),
        el('div', { class: 'aq-fila aq-dlg-pie' }, el('button', { type: 'button', class: 'btn btn-chico', onclick: () => fondo.remove() }, tr('Cerrar')))));
      document.body.append(fondo);
    }
    if (!puede) {
      filtros.replaceChildren(el('button', { type: 'button', class: 'aq-filtro activo', disabled: true }, tr('Todos')));
      secs.replaceChildren(el('p', { class: 'aq-vacio' }, tr('Con el álbum Platinum, arma aquí el álbum oficial con las mejores fotos, ordenadas por momentos.')));
      return;
    }
    secs.replaceChildren(el('p', { class: 'ayuda' }, tr('Cargando…')));
    await cargarMo();
  }
  // Foto → versión web (1600 px) y miniatura (480 px), en WebP si el navegador puede (si no, JPEG)
  async function prepararMo(f) {
    const src = await createImageBitmap(f, { imageOrientation: 'from-image' }).catch(() => createImageBitmap(f));
    const w = src.width, h = src.height;
    const dibujar = (img, max) => { const k = Math.min(1, max / Math.max(img.width, img.height)); const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(img.width * k)); c.height = Math.max(1, Math.round(img.height * k)); const x = c.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, 0, 0, c.width, c.height); return c; };
    const d = dibujar(src, 1600), t = dibujar(d, 480);
    src.close?.();
    const blob = (c, q) => new Promise((ok, mal) => c.toBlob((b) => (b ? ok(b) : mal(new Error('blob'))), SALIDA, q));
    const [disp, thumb] = await Promise.all([blob(d, 0.82), blob(t, 0.72)]);
    return { w, h, disp, thumb };
  }
  // Subida por el Worker de Albunear a través de este dominio (el destino «via» es relativo a Albunear)
  async function subirPorWorker(destino, blob) {
    const url = destino.via ? `/album-recursos${destino.via}` : destino.url;
    const r = await fetch(url, { method: 'PUT', headers: destino.headers || { 'content-type': blob.type }, body: blob });
    if (!r.ok) throw new Error(tr('No se pudo subir la foto.'));
  }

  // ── QR y Link (ronda 154): una sola pestaña, como en Albunear. El QR (lo dibuja Albunear en un iframe con permiso temporal)
  // y al lado el link para compartir con el mensaje para WhatsApp (con la clave del álbum, si tiene)
  // README (ronda 186 b): como en Albunear. Columna del QR (la tarjeta la dibuja Albunear en un iframe que avisa su alto; abajo
  // «Tarjetas para imprimir» y «Cambiar diseño») y al lado «Comparte el álbum» (ver la web de los invitados, su álbum y Momentos,
  // el link y el mensaje para WhatsApp) y «Slideshow en vivo» (link, abrir y compartir). Las mismas tarjetas van en Resumen.
  const icoTit = (k, texto) => el('h3', { class: 'aq-tit-ico' }, el('span', { class: 'aq-tit-c', html: I[k] }), el('span', {}, tr(texto)));
  function mensajeWa() {
    const L = links();
    const f = ctx.datos.celebracion?.fecha || ctx.datos.ceremonia?.fecha || '';
    let fecha = '';
    try { if (f) fecha = new Date(`${f}T12:00:00`).toLocaleDateString(idioma(), { day: 'numeric', month: 'long', year: 'numeric' }); } catch { /* sin fecha */ }
    const nombres = [ctx.datos.nombres?.a, ctx.datos.nombres?.b].filter(Boolean).join(' & ');
    const base = fecha ? '¡Hola! 📷 Este es el álbum de {nombres}. Sube ahí todas tus fotos y videos del {fecha} y mira las de los demás, sin descargar ninguna app:' : '¡Hola! 📷 Este es el álbum de {nombres}. Sube ahí todas tus fotos y videos y mira las de los demás, sin descargar ninguna app:';
    return `${tr(base, { nombres, fecha })}\n${L.subir}${L.clave ? `\n${tr('Clave del álbum')}: ${L.clave}` : ''}`;
  }
  function tarjetaCompartir() {
    const L = links();
    const msg = el('textarea', { class: 'aq-msg', rows: 5 });
    msg.value = mensajeWa();
    const verBtn = (href, k, texto) => el('a', { class: 'btn btn-sec btn-chico', href, target: '_blank', rel: 'noopener' }, ...conIco(k, texto));
    return el('div', { class: 'aq-col aq-tarjeta' }, icoTit('compartir', 'Comparte el álbum'),
      el('p', { class: 'aq-texto' }, tr(suelto ? 'Envía el link a tus invitados antes o durante el evento.' : 'Envía el link a tus invitados antes o durante el evento (ya está incluido en la invitación).')),
      el('div', { class: 'aq-fila' }, verBtn(L.subir, 'ojo', 'Ver web de invitados'), verBtn(L.ver, 'fotos', 'Ver álbum de los invitados'),
        L.momentos ? verBtn(L.momentos, 'camara', 'Ver álbum Momentos') : null),
      el('div', { class: 'aq-linkbox' }, el('code', {}, L.subir), el('button', { type: 'button', class: 'aq-chip', onclick: () => copiarTexto(L.subir, 'Link copiado') }, ...conIco('copiar', 'Copiar'))),
      L.clave ? el('p', { class: 'aq-clave' }, ico('candado'), el('span', {}, `${tr('Clave del álbum')}: `), el('b', {}, L.clave)) : null,
      el('label', { class: 'aq-etiqueta' }, tr('Mensaje para WhatsApp')), msg,
      el('div', { class: 'aq-fila' },
        el('button', { type: 'button', class: 'btn btn-wa btn-chico', onclick: () => window.open(`https://wa.me/?text=${encodeURIComponent(msg.value)}`, '_blank', 'noopener') }, ...conIco('whatsapp', 'Enviar por WhatsApp')),
        el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => copiarTexto(msg.value, 'Mensaje copiado') }, ...conIco('copiar', 'Copiar mensaje')),
        el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: async () => { if (navigator.share) { try { await navigator.share({ text: msg.value }); } catch { /* cancelado */ } } else copiarTexto(msg.value, 'Mensaje copiado'); } }, ...conIco('compartir', 'Compartir…'))));
  }
  function tarjetaSlideshow(full = true) {
    const url = info?.event?.screenUrl ? new URL(slideshow.getAttribute('href'), location.href).href : '';
    if (!url) return el('div', { class: 'aq-col aq-tarjeta' }, icoTit('pantalla', 'Slideshow en vivo'),
      el('p', { class: 'aq-texto' }, tr('Proyecta las fotos en una pantalla mientras tus invitados las suben.')),
      candado('El slideshow en vivo está incluido en los álbumes Classic y Platinum.', 'classic'));
    return el('div', { class: 'aq-col aq-tarjeta' }, icoTit('pantalla', 'Slideshow en vivo'),
      el('p', { class: 'aq-texto' }, tr('Abre este link en la computadora o Smart TV conectada al proyector. Las fotos aparecen solas, con transiciones, a medida que llegan.')),
      el('div', { class: 'aq-linkbox' }, el('code', {}, url), el('button', { type: 'button', class: 'aq-chip', onclick: () => copiarTexto(url, 'Link copiado') }, ...conIco('copiar', 'Copiar'))),
      el('div', { class: 'aq-fila' },
        el('a', { class: 'btn btn-chico', href: url, target: '_blank', rel: 'noopener' }, ...conIco('pantalla', 'Abrir slideshow')),
        el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: async () => { const t = `${tr('Slideshow en vivo')} · ${titulo1()}`; if (navigator.share) { try { await navigator.share({ title: t, text: `${t}\n${url}` }); } catch { /* cancelado */ } } else copiarTexto(url, 'Link copiado'); } }, ...conIco('compartir', 'Compartir…'))),
      full ? el('ul', { class: 'aq-tips' }, el('li', {}, tr('Pulsa F o haz doble clic para pantalla completa.')), el('li', {}, tr('Mueve el mouse para ver los controles (velocidad, orden, QR).')), el('li', {}, tr('No compartas este link con los invitados.'))) : null);
  }
  // La tarjeta QR (iframe de Albunear, sin sus links) con «Tarjetas para imprimir» y «Cambiar diseño»
  function bloqueQr({ chico = false } = {}) {
    const caja0 = el('div', { class: `aq-qrcaja${chico ? ' chico' : ''}` }, el('p', { class: 'ayuda' }, tr('Cargando…')));
    pedir('qr', { lang: idioma() }).then((r) => {
      const libre = info?.event?.planId === 'free';
      caja0.replaceChildren(
        el('iframe', { class: 'aq-qr', src: `${r.tarjeta}&sinlinks=1`, title: tr('Código QR del álbum'), loading: 'lazy' }),
        el('div', { class: 'aq-fila' },
          tarjetas && r.imprimir ? el('a', { class: 'btn btn-sec btn-chico', href: r.imprimir, target: '_blank', rel: 'noopener' }, ...conIco('imprimir', 'Tarjetas para imprimir')) : null,
          el('button', { type: 'button', class: 'aq-chip aq-cambiar', onclick: () => irPestana('diseno') }, ...conIco('paleta', 'Cambiar diseño'))),
        ...(libre ? [candado('En el plan gratis, la tarjeta QR sale con la plantilla blanca.', 'classic')] : []));
    }).catch((e) => caja0.replaceChildren(el('p', { class: 'aq-vacio' }, e.message)));
    return caja0;
  }
  async function tabQr() {
    const qrCol = el('div', { class: 'aq-col aq-tarjeta' }, icoTit('qr', 'Tu código QR'),
      el('p', { class: 'aq-texto' }, tr('Imprímelo en las mesas, la entrada o la barra. Al escanearlo se abre tu álbum.')), bloqueQr());
    cuerpo.replaceChildren(el('div', { class: 'aq-cols' }, qrCol, el('div', { class: 'aq-pila' }, tarjetaCompartir(), tarjetaSlideshow(true))));
  }

  // ── Diseño (ronda 125): estilos del álbum y foto de portada, dentro del panel (sin iframe) ──
  // Los estilos, fondos y fuentes de Albunear se sirven desde este mismo dominio (/album-recursos/…, ver src/index.js).
  const R = '/album-recursos/';
  const cargarCss = (href) => { if (!document.querySelector(`link[href="${href}"]`)) document.head.append(el('link', { rel: 'stylesheet', href })); };
  const slug = (f) => String(f || '').split(',')[0].replace(/["']/g, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const NOMBRE_TEMA = { generico: 'Genérico', armonia: 'Armonía', byn: 'ByN', lovestory: 'Love Story', savethedate: 'Save The Date', 'noche-verde': 'Noche verde',
    te: 'Té', oceano: 'Océano', geometrico: 'Geométrico', citrico: 'Cítrico' };
  const nombreTema = (t) => NOMBRE_TEMA[t] || t.charAt(0).toUpperCase() + t.slice(1);
  const QR_MINI = '<svg viewBox="0 0 11 11" aria-hidden="true"><path fill-rule="evenodd" d="M0 0h5v5h-5zM1 1v3h3v-3zM2 2h1v1h-1zM6 0h5v5h-5zM7 1v3h3v-3zM8 2h1v1h-1zM0 6h5v5h-5zM1 7v3h3v-3zM2 8h1v1h-1zM6 6h2v3h-2zM8 6h3v2h-3zM9 9h2v2h-2zM6 10h2v1h-2z"/></svg>';
  const tituloAlbum = (ev) => [ev.name1, ev.name2].filter(Boolean).join(' & ') || tr('Nuestro álbum');
  const miniatura = (tema, ev) => {
    const prev = el('span', { class: 'theme-prev', 'data-theme': tema });
    prev.innerHTML = `<span class="tp-card"><span class="tp-k"></span><span class="tp-t"></span><span class="tp-l"><i></i><i></i><i></i></span><span class="tp-q">${QR_MINI}</span><span class="tp-b"></span></span>`;
    prev.querySelector('.tp-k').textContent = tr('¡Comparte tus fotos!');
    prev.querySelector('.tp-t').textContent = tituloAlbum(ev);
    prev.querySelector('.tp-b').textContent = tr('Subir fotos');
    return prev;
  };
  // Fuentes de cada diseño: se leen de su hoja de estilos (variables --t-name y --t-body) y se cargan una sola vez
  const cargarFuentes = (raiz) => {
    const vistas = new Set();
    raiz.querySelectorAll('.theme-prev').forEach((x) => {
      const cs = getComputedStyle(x);
      [cs.getPropertyValue('--t-name'), cs.getPropertyValue('--t-body')].map(slug).filter((f) => f && !['jost', 'serif', 'sans-serif', 'cursive'].includes(f)).forEach((f) => vistas.add(f));
    });
    vistas.forEach((f) => cargarCss(`${R}fonts/${f}.css`));
  };
  // Foto elegida → JPEG de hasta 2400 px, en base64 (se manda por el enlace interno; nada se sube a otro dominio)
  const prepararFoto = async (archivo) => {
    if (!/^image\//.test(archivo.type)) throw new Error(tr('Elige una foto (JPG, PNG o WEBP).'));
    const bmp = await createImageBitmap(archivo);
    const escala = Math.min(1, 2400 / Math.max(bmp.width, bmp.height));
    const c = document.createElement('canvas');
    c.width = Math.round(bmp.width * escala); c.height = Math.round(bmp.height * escala);
    c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
    const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.86));
    const buf = new Uint8Array(await blob.arrayBuffer());
    let bin = '';
    for (let i = 0; i < buf.length; i += 0x8000) bin += String.fromCharCode.apply(null, buf.subarray(i, i + 0x8000));
    return btoa(bin);
  };

  // README (ronda 154): encuadre por dispositivo, como en Albunear y en la portada de la invitación: la foto entera con los
  // recortes de computadora (horizontal) y celular (vertical). El punto mueve los dos; cada marco, solo el suyo.
  // Las posiciones son «x% y%» como background-position con cover.
  const leer = (v, d = [50, 50]) => { const m = /^\s*([\d.]+)%\s+([\d.]+)%/.exec(String(v || '')); return m ? [+m[1], +m[2]] : d; };
  function encuadrar({ url, posD, posM, alCambiar }) {
    const p = { d: leer(posD), m: leer(posM, leer(posD)) };
    const asp = { d: 16 / 9, m: 9 / 19.5 };
    const img = el('img', { src: url, alt: '', draggable: 'false' });
    const marco = { d: el('div', { class: 'aq-fr-crop d' }, el('span', {}, tr('Computadora'))), m: el('div', { class: 'aq-fr-crop m' }, el('span', {}, tr('Celular'))) };
    const punto = el('i', { class: 'aq-fr-dot' });
    const lienzo = el('div', { class: 'aq-fr-canvas', role: 'application' }, img, marco.d, marco.m, punto);
    let W = 0, H = 0;
    const tam = (k) => (W / H > asp[k] ? { w: H * asp[k], h: H } : { w: W, h: W / asp[k] });
    const pintar = () => {
      W = img.clientWidth; H = img.clientHeight;
      if (!W || !H) return;
      const c = [];
      for (const k of ['d', 'm']) {
        const t = tam(k), x = p[k][0] / 100 * (W - t.w), y = p[k][1] / 100 * (H - t.h);
        Object.assign(marco[k].style, { left: `${x}px`, top: `${y}px`, width: `${t.w}px`, height: `${t.h}px` });
        c.push([x + t.w / 2, y + t.h / 2]);
      }
      Object.assign(punto.style, { left: `${(c[0][0] + c[1][0]) / 2}px`, top: `${(c[0][1] + c[1][1]) / 2}px` });
    };
    const centrarEn = (k, cx, cy) => {
      const t = tam(k), x = Math.max(0, Math.min(W - t.w, cx - t.w / 2)), y = Math.max(0, Math.min(H - t.h, cy - t.h / 2));
      p[k] = [W - t.w > 1 ? x / (W - t.w) * 100 : 50, H - t.h > 1 ? y / (H - t.h) * 100 : 50];
    };
    const fmt = (a) => `${a[0].toFixed(1)}% ${a[1].toFixed(1)}%`;
    const emitir = () => alCambiar({ posD: fmt(p.d), posM: fmt(p.m) });
    let modo = null, ini = null;
    const local = (e) => { const r = img.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    lienzo.addEventListener('pointerdown', (e) => {
      const sobre = e.target.closest('.aq-fr-crop');
      modo = e.target === punto || !sobre ? 'ambos' : sobre.classList.contains('m') ? 'm' : 'd';
      const l = local(e);
      ini = { x: l[0], y: l[1], d: [...p.d], m: [...p.m] };
      lienzo.classList.add('moviendo'); lienzo.setPointerCapture(e.pointerId);
      if (modo === 'ambos' && e.target !== punto) { centrarEn('d', l[0], l[1]); centrarEn('m', l[0], l[1]); pintar(); }
      e.preventDefault();
    });
    lienzo.addEventListener('pointermove', (e) => {
      if (!modo) return;
      const l = local(e);
      if (modo === 'ambos') { centrarEn('d', l[0], l[1]); centrarEn('m', l[0], l[1]); } else {
        const t = tam(modo), x0 = ini[modo][0] / 100 * (W - t.w), y0 = ini[modo][1] / 100 * (H - t.h);
        centrarEn(modo, x0 + t.w / 2 + l[0] - ini.x, y0 + t.h / 2 + l[1] - ini.y);
      }
      pintar();
    });
    const fin = () => { if (!modo) return; modo = null; lienzo.classList.remove('moviendo'); emitir(); };
    lienzo.addEventListener('pointerup', fin); lienzo.addEventListener('pointercancel', fin);
    img.addEventListener('load', pintar);
    if (window.ResizeObserver) new ResizeObserver(pintar).observe(lienzo);
    const centrar = el('button', { type: 'button', class: 'aq-chip', onclick: () => { p.d = [50, 50]; p.m = [50, 50]; pintar(); emitir(); } }, tr('Centrar'));
    return el('div', { class: 'aq-fr' }, lienzo,
      el('div', { class: 'aq-fr-pie' }, el('small', {}, tr(matchMedia('(hover: none)').matches ? 'Toca y arrastra el punto para mover los dos recortes a la vez, o cada marco por separado.' : 'Arrastra el punto para mover los dos recortes a la vez, o cada marco por separado.')), centrar));
  }

  // Bloque de una foto de portada: vista previa o encuadre, Subir foto y Borrar (desactivados si el plan no la incluye)
  function bloquePortada({ titulo: t, texto, puede, foto, vacia, posD, posM, subir: alSubir, quitar: alQuitar, encuadre: alEncuadre }) {
    const archivo = el('input', { type: 'file', accept: 'image/*', hidden: true });
    const subir = el('button', { type: 'button', class: 'aq-tab aq-tab-verde', disabled: !puede }, ...conIco('subir', 'Subir foto'));
    const quitar = el('button', { type: 'button', class: 'aq-tab', hidden: !foto || !puede }, ...conIco('borrar', 'Borrar'));
    const vista = foto && puede ? encuadrar({ url: foto, posD, posM, alCambiar: alEncuadre })
      : el('div', { class: 'aq-portada-prev', style: vacia ? `background-image:url("${vacia}")` : '' }, vacia ? null : el('span', { class: 'cp-vacia' }, tr('Sin foto de portada')));
    subir.onclick = () => archivo.click();
    archivo.onchange = async () => {
      const f = archivo.files[0]; archivo.value = '';
      if (!f) return;
      subir.disabled = true; const txt = subir.querySelector('span:last-child'); const orig = txt.textContent; txt.textContent = tr('Subiendo…');
      try { await alSubir(await prepararFoto(f)); ctx.aviso(tr('Foto de portada guardada')); }
      catch (e) { ctx.aviso(e.message, true); subir.disabled = false; txt.textContent = orig; }
    };
    quitar.onclick = async () => { quitar.disabled = true; try { await alQuitar(); } catch (e) { ctx.aviso(e.message, true); quitar.disabled = false; } };
    return el('div', { class: 'aq-portada' }, el('h3', {}, tr(t)), el('p', { class: 'aq-texto' }, tr(texto)), vista,
      el('div', { class: 'aq-fila' }, subir, quitar, archivo),
      puede ? null : candado('La foto de portada está incluida en el álbum Platinum.'));
  }

  async function tabDiseno() {
    cuerpo.replaceChildren(el('p', { class: 'ayuda' }, tr('Cargando…')));
    cargarCss(`${R}css/themes.css`);
    let d;
    try { d = await pedir('estilos'); } catch (e) { cuerpo.replaceChildren(el('p', { class: 'aq-vacio' }, e.message)); return; }
    let ev = d.event || {};
    const puede = (t) => d.tier === 'all' || (d.tier === 'classic' && d.classicThemes.includes(t));
    const lista = d.tier === 'classic' ? d.classicThemes.concat(d.premiumThemes) : d.premiumThemes.concat(d.classicThemes);
    const actual = () => ev.chosenTheme || ev.theme;
    const grilla = el('div', { class: 'aq-temas' }, ...lista.map((t) => {
      const b = el('button', { type: 'button', class: `aq-tema${t === actual() ? ' on' : ''}${puede(t) ? '' : ' off'}`, 'data-tema': t, 'aria-pressed': String(t === actual()) },
        el('span', { class: 'aq-tema-caja' }, miniatura(t, ev), el('span', { class: 'aq-tema-check', 'aria-hidden': 'true' }, '✓')), el('span', { class: 'aq-tema-nombre' }, nombreTema(t)));
      b.onclick = async () => {
        if (!puede(t)) { ctx.aviso(tr('Incluido en el álbum Platinum'), true); return; }
        if (t === actual()) return;
        grilla.querySelectorAll('.aq-tema').forEach((x) => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', String(x === b)); });
        try { const r = await pedir('estilo', { theme: t }); ev = r.event || { ...ev, theme: t, chosenTheme: t }; ctx.aviso(tr('Diseño aplicado al álbum y al QR')); }
        catch (e) { ctx.aviso(e.message, true); tabDiseno(); }
      };
      return b;
    }));
    // README (ronda 154): como en Albunear, los estilos de 4 filas en 4 filas («Ver más estilos»)
    let filas = 4;
    const masFila = el('div', { class: 'aq-mas-estilos' }, el('button', { type: 'button', class: 'btn btn-sec btn-chico', onclick: () => { filas += 4; paginar(); } }, tr('Ver más estilos')));
    const paginar = () => {
      if (!grilla.isConnected) return;
      const cols = Math.max(1, (getComputedStyle(grilla).gridTemplateColumns || '').split(' ').filter(Boolean).length);
      const items = [...grilla.children], n = filas * cols;
      items.forEach((x, i) => { x.hidden = i >= n; });
      masFila.hidden = items.length <= n;
    };
    addEventListener('resize', paginar);

    // Portada del álbum (solo Platinum): la página de los invitados y la portada del álbum de los invitados
    const pinta = () => tabDiseno();
    const portadaAlbum = bloquePortada({ titulo: 'Foto de portada del álbum', texto: 'Aparece arriba en la página de tus invitados y en la portada del álbum.',
      puede: !!d.cover, foto: d.cover ? ev.cover : null, posD: ev.coverPos || '50% 22%', posM: ev.coverPosM || ev.coverPos || '50% 22%',
      subir: async (datos) => { await pedir('portada', { datos, tipo: 'image/jpeg' }); pinta(); },
      quitar: async () => { await pedir('portada', { quitar: true }); pinta(); },
      encuadre: async ({ posD, posM }) => { try { await pedir('encuadre', { pos: posD, posM }); ev.coverPos = posD; ev.coverPosM = posM; ctx.aviso(tr('Encuadre guardado')); } catch (e) { ctx.aviso(e.message, true); } } });
    // Portada de Momentos (Platinum). Sin foto elegida, la primera del álbum Momentos
    const momentosPuede = esPlatinum();
    let mo = null;
    if (momentosPuede) { try { mo = await pedir('momentos', { que: 'info' }); } catch { mo = null; } }
    const portadaMomentos = bloquePortada({ titulo: 'Foto de portada de Momentos', texto: 'Aparece arriba en la página del álbum Momentos.',
      puede: momentosPuede && !!mo, foto: mo?.cover || null, vacia: mo && !mo.cover ? mo.firstPhoto : null, posD: mo?.coverPos, posM: mo?.coverPosM,
      subir: async (datos) => { await pedir('momentos', { que: 'portada', datos, tipo: 'image/jpeg' }); pinta(); },
      quitar: async () => { await pedir('momentos', { que: 'quitar' }); pinta(); },
      encuadre: async ({ posD, posM }) => { try { await pedir('momentos', { que: 'encuadre', pos: posD, posM }); ctx.aviso(tr('Encuadre guardado')); } catch (e) { ctx.aviso(e.message, true); } } });
    if (mo && !mo.cover) portadaMomentos.querySelector('.aq-fila').before(el('p', { class: 'aq-texto aq-pista' }, tr(mo.firstPhoto ? 'Sin foto elegida, se usa la primera foto del álbum Momentos.' : 'Sin foto elegida ni fotos en Momentos, se usa el color del estilo.')));
    cuerpo.replaceChildren(
      el('h3', {}, tr('Estilo del álbum y plantilla QR')),
      el('p', { class: 'aq-texto' }, tr('El estilo se aplica a la página de tus invitados, al slideshow y a tus tarjetas QR.')),
      grilla, masFila,
      el('div', { class: 'aq-portadas' }, portadaAlbum, portadaMomentos));
    requestAnimationFrame(() => { paginar(); cargarFuentes(grilla); });
  }

  // README (ronda 154): clave del álbum (opcional, Classic y Platinum). Los invitados la escriben una sola vez; va en el
  // mensaje para WhatsApp y en la invitación, junto al álbum. Quien ya entró no la necesita.
  // README (ronda 186 b): está en Moderar, como una opción más de seguridad y privacidad (igual que en Albunear)
  function bloqueClave() {
    const e = info?.event || {};
    const conClave = e.planId && e.planId !== 'free';
    const claveOn = el('input', { type: 'checkbox', checked: !!e.accessCode, disabled: !conClave });
    const claveVal = el('input', { class: 'aq-input', maxlength: 20, autocomplete: 'off', placeholder: tr('Ej.: 2026 o boda') });
    claveVal.value = e.accessCode || '';
    const guardarClave = async (valor) => {
      const r = await pedir('ajustes', { accessCode: valor });
      info = { ...info, event: r.event, counts: r.counts || info.counts };
      ctx.aviso(tr(valor ? 'Clave guardada' : 'El álbum ya no pide clave'));
    };
    const claveFila = el('div', { class: 'aq-fila', hidden: !e.accessCode },
      claveVal, el('button', { type: 'button', class: 'btn btn-chico', onclick: async (ev) => {
        const btn = ev.currentTarget;
        const v = claveVal.value.trim().replace(/\s+/g, '');
        if (!/^[\p{L}\p{N}]{4,20}$/u.test(v)) { ctx.aviso(tr('De 4 a 20 letras o números. Si la cambias, hay que volver a escribirla.'), true); return; }
        btn.disabled = true;
        try { await guardarClave(v); } catch (x) { ctx.aviso(x.message, true); }
        btn.disabled = false;
      } }, tr('Guardar')));
    claveOn.addEventListener('change', async () => {
      claveFila.hidden = !claveOn.checked;
      if (claveOn.checked) { claveVal.focus(); return; }
      if (!info?.event?.accessCode) return;
      claveOn.disabled = true;
      try { await guardarClave(''); claveVal.value = ''; } catch (x) { claveOn.checked = true; claveFila.hidden = false; ctx.aviso(x.message, true); }
      claveOn.disabled = false;
    });
    return el('div', { class: 'aq-bloque' }, el('h3', {}, tr('Clave del álbum')),
      conClave ? null : candado('La clave del álbum está incluida en los álbumes Classic y Platinum.', 'classic'),
      el('div', { class: 'aq-ajuste' }, el('div', {}, el('strong', {}, tr('Pedir una clave para entrar')),
        el('small', {}, tr('Tus invitados la escriben una sola vez en su teléfono. Va en el mensaje para WhatsApp y en la invitación. Quien ya entró al álbum no la necesita.'))),
        el('label', { class: 'ad-alb-switch' }, claveOn, el('span', { class: 'ad-alb-pista' }))),
      claveFila,
      el('small', { class: 'aq-ayuda' }, tr('De 4 a 20 letras o números. Si la cambias, hay que volver a escribirla.')));
  }

  // ── Ajustes (ronda 186 b): como en Albunear, los datos del evento y los textos del álbum en un solo formulario, con los
  // textos automáticos ya escritos en los campos (si se dejan igual, siguen siendo automáticos) ──
  function tabAjustes() {
    const e = info?.event || {};
    const tx = info?.textos || {};
    const campo = (etiqueta, ayuda, valor, max, multi, extra = {}) => {
      const i = el(multi ? 'textarea' : 'input', { class: 'aq-input', maxlength: max, ...(multi ? { rows: 3 } : { type: 'text' }), ...extra });
      i.value = valor || '';
      return [i, el('label', { class: 'aq-campo' }, el('span', { class: 'aq-etiqueta' }, tr(etiqueta)), i, ayuda ? el('small', {}, tr(ayuda)) : null)];
    };
    const partes = [];
    // Datos del evento (Álbum QR vendido acá): tipo, nombres y fecha. Sin pagar se editan; pagado, se pide el cambio
    let datos = null;
    if (datosEvento) {
      const ed = datosEvento.editable;
      const tipo = el('select', { class: 'aq-input', disabled: !ed }, datosEvento.tipos.map((t) => el('option', { value: t.id, selected: t.id === datosEvento.tipo }, tr(t.nombre))));
      const [n1, c1] = campo('Nombre', '', ctx.datos.nombres?.a, 30, false, { disabled: !ed });
      const [n2, c2] = campo('Nombre 2', '', ctx.datos.nombres?.b, 30, false, { disabled: !ed });
      const [fecha, cF] = campo('Fecha del evento', '', ctx.datos.celebracion?.fecha, 10, false, { type: 'date', disabled: !ed });
      const ver2 = () => { c2.hidden = tipo.value !== 'boda'; };
      tipo.addEventListener('change', ver2); ver2();
      datos = { tipo, n1, n2, fecha };
      partes.push(el('h3', {}, tr('Datos del evento')),
        el('label', { class: 'aq-campo' }, el('span', { class: 'aq-etiqueta' }, tr('Tipo de evento')), tipo),
        el('div', { class: 'aq-grid2' }, c1, c2), cF,
        ed ? el('p', { class: 'aq-texto aq-pista' }, tr('Al activarlo, los nombres y la fecha quedan fijos.'))
          : el('p', { class: 'aq-texto aq-candado' }, '🔒 ', tr('Los nombres y la fecha quedaron fijos al activarlo. Si hay un error,'), ' ',
            el('button', { type: 'button', class: 'btn-link aq-candado-link', onclick: () => datosEvento.pedirCambio?.() }, tr('solicítanos el cambio aquí')), '.'));
    }
    const autoTitulo = tx.coverTitle || '', autoSub = tx.qrSub || '';
    const [titulo, cTitulo] = campo('Título de la portada', 'Va sobre los nombres en la página del álbum y en la vista previa al compartir el link.', e.coverTitle || autoTitulo, 80);
    const [sub, cSub] = campo('Subtítulo de la tarjeta QR', 'Va debajo de los nombres, antes de la fecha. Déjalo vacío si no quieres subtítulo.', e.qrSub != null ? e.qrSub : autoSub, 60);
    const [bienvenida, cBienvenida] = campo('Mensaje de bienvenida', 'Lo ven los invitados al entrar al álbum.', e.welcome, 600, true, tx.welcomePh ? { placeholder: tx.welcomePh } : {});
    let ciudad = null, pais = null, slugIn = null;
    if (datosEvento) {
      const [c, cc] = campo('Ciudad', '', e.city, 80);
      pais = el('select', { class: 'aq-input' });
      if (window.AI_PAISES_FACT) window.AI_PAISES_FACT(pais, e.country || 'XX'); else pais.append(el('option', { value: e.country || '' }, e.country || '—'));
      if (e.country) pais.value = e.country;
      ciudad = c;
      const [sl, cSl] = campo('Link del álbum', 'Si ya compartiste el álbum y lo cambias, el QR y el link anteriores dejan de funcionar.', e.slug, 50);
      slugIn = sl;
      partes.push(cTitulo, cSub, el('div', { class: 'aq-grid2' }, cc, el('label', { class: 'aq-campo' }, el('span', { class: 'aq-etiqueta' }, tr('País')), pais)), cBienvenida, cSl);
    } else partes.push(el('h3', {}, tr('Ajustes del álbum')), el('p', { class: 'aq-texto' }, tr('El nombre, la fecha, el tipo de evento y el link se toman de la invitación.')), cTitulo, cSub, cBienvenida);
    const guardarBtn = el('button', { type: 'button', class: 'btn btn-chico', onclick: async () => {
      guardarBtn.disabled = true;
      try {
        if (datos && datosEvento.editable) {
          if (!datos.n1.value.trim()) throw new Error(tr('Falta el nombre'));
          await datosEvento.guardar({ tipo: datos.tipo.value, nombres: { a: datos.n1.value.trim(), b: datos.n2.value.trim() }, fecha: datos.fecha.value });
        }
        const ct = titulo.value.trim(), qs = sub.value.trim();
        const b = { coverTitle: !ct || ct === autoTitulo ? null : ct, qrSub: qs === autoSub ? null : qs, welcome: bienvenida.value.trim() || null };
        if (ciudad) b.city = ciudad.value.trim();
        if (pais && pais.value) b.country = pais.value;
        if (slugIn && slugIn.value.trim() && slugIn.value.trim() !== e.slug) b.slug = slugIn.value.trim().toLowerCase().replace(/[^a-z0-9-]/g, '');
        const r = await pedir('ajustes', b);
        info = { ...info, event: r.event, counts: r.counts || info.counts };
        if (b.slug) await cargarInfo().catch(() => {});
        ctx.aviso(tr('Guardado'));
      } catch (x) { ctx.aviso(x.message, true); }
      guardarBtn.disabled = false;
    } }, tr('Guardar cambios'));
    const borrarBtn = el('button', { type: 'button', class: 'btn btn-chico btn-peligro', onclick: async () => {
      if (!confirm(tr('¿Borrar el álbum con todas sus fotos y videos? No se puede deshacer.'))) return;
      if (prompt(tr('Para confirmar, escribe BORRAR')) !== 'BORRAR') return;
      borrarBtn.disabled = true;
      try {
        await pedir('borrar');
        ctx.datos.secciones = { ...(ctx.datos.secciones || {}), album: false };
        if (ctx.datos.album) delete ctx.datos.album.albunear;
        ctx.aviso(tr('Álbum borrado'));
        ctx.redibujarAdmin?.();
      } catch (x) { ctx.aviso(x.message, true); borrarBtn.disabled = false; }
    } }, ...conIco('borrar', 'Borrar el álbum'));
    // README (ronda 139): detalle del plan del álbum (lo arma Albunear ya traducido; si suma características, se ven acá solas)
    const pl = info?.plan;
    const planBloque = !externo && pl?.title ? el('div', { class: 'aq-plan' },
      el('p', { class: 'aq-plan-k' }, pl.kicker), el('h3', {}, pl.title),
      pl.lines?.length ? el('ul', {}, ...pl.lines.map((l) => el('li', {}, l))) : null) : null;
    cuerpo.replaceChildren(...[planBloque, ...partes, el('div', { class: 'aq-fila' }, guardarBtn),
      ...(borrar ? [el('h4', {}, tr('Borrar el álbum')),
        el('p', { class: 'aq-texto' }, tr('Se borran todas las fotos, videos y mensajes del álbum. Descárgalas antes en ZIP.')),
        el('div', { class: 'aq-fila' }, borrarBtn)] : [])].filter(Boolean));
  }

  // ── Libro de visitas (ronda 154, antes «Libro de firmas»): las dedicatorias y, en Platinum, los mensajes de voz ──
  async function tabFirmas() {
    if (info?.plan && info.plan.guestbook === false) {
      cuerpo.replaceChildren(el('h3', {}, tr('Libro de visitas')), onMejorar ? candado('El libro de visitas está incluido en los álbumes Classic y Platinum.', 'classic') : el('p', { class: 'aq-texto' }, tr('El libro de visitas está incluido en los álbumes Classic y Platinum.')));
      return;
    }
    const e = info?.event || {};
    const conVoz = esPlatinum() || !!(e.plan?.voice || e.planFeatures?.voice);
    const lista = el('div', { class: 'aq-firmas' }, el('p', { class: 'aq-texto' }, tr('Cargando…')));
    // Abrir o cerrar el libro para los invitados (los mensajes que ya dejaron se conservan)
    const abierto = el('input', { type: 'checkbox', checked: e.guestbookOpen !== false });
    abierto.addEventListener('change', async () => {
      abierto.disabled = true;
      try { const r = await pedir('ajustes', { guestbookOpen: abierto.checked }); info = { ...info, event: r.event, counts: r.counts || info.counts }; ctx.aviso(tr('Guardado')); }
      catch (x) { abierto.checked = !abierto.checked; ctx.aviso(x.message, true); }
      abierto.disabled = false;
    });
    let msgs = [];
    const vozBtn = el('button', { type: 'button', class: 'btn btn-sec btn-chico', disabled: !conVoz, onclick: () => bajarVoces() }, ...conIco('descargar', 'Mensajes de voz (ZIP)'));
    // README (ronda 158): el libro en PDF (con el diseño del álbum) y en HTML interactivo (textos y mensajes de voz), como en Albunear
    const libroBtn = (tipo, ico0, texto) => el('button', { type: 'button', class: tipo === 'pdf' ? 'btn btn-chico' : 'btn btn-sec btn-chico', onclick: async (e) => {
      const b = e.currentTarget, txt = b.querySelector('span:last-child'), orig = txt.textContent;
      const visibles = msgs.filter((m) => !m.hidden && (tipo === 'pdf' ? m.body : m.body || m.audio));
      if (!visibles.length) { ctx.aviso(tr('Todavía no hay dedicatorias.')); return; }
      b.disabled = true; txt.textContent = tr('Preparando…');
      try {
        const FW = await kitLibro();
        const blob = await (tipo === 'pdf' ? FW.guestbookPdf : FW.guestbookHtml)(eventoLibro(), msgs, { themed: conEstilo() });
        guardarBlob(blob, `${limpio(FW.title(eventoLibro())) || 'album'}-${limpio(FW.t('zip.guestbook')) || 'libro'}.${tipo}`);
      } catch (x) { ctx.aviso(x.message, true); }
      b.disabled = false; txt.textContent = orig;
    } }, ...conIco(ico0, texto));
    const pdfBtn = libroBtn('pdf', 'libro', 'Libro de mensajes (PDF)');
    const htmlBtn = libroBtn('html', 'video', 'Libro interactivo (HTML)');
    async function bajarVoces() {
      const con = msgs.filter((m) => m.audio);
      if (!con.length) { ctx.aviso(tr('Todavía no hay mensajes de voz.')); return; }
      try {
        zipMod = zipMod || await import('/panel/albunear/zip.js').then(() => window.FWZip);
        const nombre = `${(info?.event?.slug || 'album').replace(/[^a-z0-9-]/gi, '')}-voz`;
        const destino = zipMod.pick(nombre);
        const FW = await kitLibro();
        const est = await zipMod.save(destino, archivosVoz(FW, msgs, ''), nombre, () => {});
        ctx.aviso(est.failed ? tr('Descarga lista. {n} archivos no se pudieron bajar: prueba de nuevo.', { n: est.failed }) : tr('¡Descarga lista!'), !!est.failed);
      } catch (x) { if (x?.name !== 'AbortError') ctx.aviso(x.message, true); }
    }
    cuerpo.replaceChildren(...[el('h3', {}, tr('Libro de visitas')),
      el('p', { class: 'aq-texto' }, tr(conVoz ? 'Las dedicatorias y los mensajes de voz que dejan tus invitados en el álbum. Puedes escucharlos, ocultarlos o borrarlos.' : 'Las dedicatorias que dejan tus invitados en el álbum. Puedes ocultarlas o borrarlas.')),
      el('div', { class: 'aq-ajuste' }, el('div', {}, el('strong', {}, tr('Permitir a los invitados enviar mensajes')),
        el('small', {}, tr('Si lo desactivas, el libro de visitas desaparece de la página de tus invitados. Los mensajes que ya dejaron se conservan.'))),
        el('label', { class: 'ad-alb-switch' }, abierto, el('span', { class: 'ad-alb-pista' }))),
      el('div', { class: 'aq-fila' }, pdfBtn, htmlBtn, vozBtn),
      conVoz ? null : candado('Los mensajes de voz están incluidos en el álbum Platinum.'),
      el('h4', {}, tr('Mensajes')), lista].filter(Boolean));
    const accion = async (m, que) => {
      if (que === 'delete' && !confirm(tr('¿Borrar esta dedicatoria? No se puede deshacer.'))) return;
      try { await pedir('firma', { ids: [m.id], que }); ctx.aviso(tr(que === 'delete' ? 'Borrada' : que === 'hide' ? 'Oculta' : 'Visible de nuevo')); tabFirmas(); } catch (x) { ctx.aviso(x.message, true); }
    };
    try {
      const r = await pedir('firmas');
      msgs = r.messages || [];
      if (!msgs.length) { lista.replaceChildren(el('p', { class: 'aq-vacio' }, tr('Todavía no hay dedicatorias.'))); return; }
      lista.replaceChildren(...msgs.map((m) => el('article', { class: `aq-firma${m.hidden ? ' oculta' : ''}` },
        el('span', { class: 'aq-firma-av' }, (m.name || '·').trim().charAt(0).toUpperCase() || '·'),
        el('div', { class: 'aq-firma-txt' },
          el('b', {}, m.name || tr('Invitado')), ' ', el('small', {}, `${fechaCorta(m.t)}${m.hidden ? ` · ${tr('Oculta')}` : ''}`),
          m.body ? el('p', {}, `«${m.body}»`) : null,
          m.audio ? el('audio', { class: 'aq-voz', src: m.audio, controls: true, preload: 'none' }) : null),
        el('span', { class: 'aq-firma-acc' },
          el('button', { type: 'button', title: tr(m.hidden ? 'Mostrar' : 'Ocultar'), html: m.hidden ? I.ojo : I.ocultar, onclick: () => accion(m, m.hidden ? 'show' : 'hide') }),
          el('button', { type: 'button', class: 'peligro', title: tr('Borrar'), html: I.borrar, onclick: () => accion(m, 'delete') })))));
    } catch (x) { lista.replaceChildren(el('p', { class: 'aq-texto' }, x.message)); }
  }

  // ── Moderar: quién ve las fotos, aprobar antes de mostrar y las ocultas o pendientes ──
  function tabModerar() {
    const e = info?.event || {};
    const avanzada = e.planFeatures?.moderation === 'advanced';
    const interruptor = (titulo, ayuda, activo, alCambiar, deshabilitado) => {
      const i = el('input', { type: 'checkbox', checked: !!activo, disabled: !!deshabilitado });
      i.addEventListener('change', async () => { i.disabled = true; try { await alCambiar(i.checked); ctx.aviso(tr('Guardado')); } catch (x) { i.checked = !i.checked; ctx.aviso(x.message, true); } i.disabled = !!deshabilitado; });
      return el('div', { class: 'aq-ajuste' }, el('div', {}, el('strong', {}, tr(titulo)), el('small', {}, tr(ayuda))), el('label', { class: 'ad-alb-switch' }, i, el('span', { class: 'ad-alb-pista' })));
    };
    const guardar = async (b) => { const r = await pedir('ajustes', b); info = { ...info, event: r.event, counts: r.counts || info.counts }; };
    const grid = el('div', { class: 'aq-grid v-m' });
    const vacio = el('p', { class: 'aq-vacio', hidden: true }, tr('No hay fotos pendientes ni ocultas.'));
    cuerpo.replaceChildren(...[el('h3', {}, tr('Privacidad y moderación')),
      el('p', { class: 'aq-texto' }, tr('Decide quién ve las fotos del álbum y cuáles se muestran.')),
      interruptor('Los invitados ven las fotos de todos', boda ? 'Si lo desactivan, solo ustedes ven el álbum desde este panel.' : 'Si lo desactivas, solo tú ves el álbum desde este panel.', e.guestsCanView, (v) => guardar({ guestsCanView: v })),
      interruptor('Aprobar cada foto antes de mostrarla', 'Las fotos nuevas quedan pendientes hasta que las apruebes.', e.moderation === 'pre', (v) => guardar({ moderation: v ? 'pre' : 'off' }), !avanzada),
      avanzada ? null : candado('La aprobación previa está incluida en los álbumes Classic y Platinum.', 'classic'),
      bloqueClave(),
      el('div', { class: 'aq-nota' },
        el('p', {}, tr('Pasa el cursor (o toca) sobre una foto para ocultarla o borrarla. Las ocultas no aparecen en el álbum ni en el slideshow, pero siguen en este panel y en la descarga.')),
        el('p', {}, tr('Usa «Seleccionar» en la pestaña Fotos para moderar varias a la vez.'))),
      el('h4', {}, tr('Pendientes y ocultas')), grid, vacio].filter(Boolean));
    pedir('media', { filtro: 'hidden', cantidad: 200 }).then((r) => {
      const lista = r.media || [];
      vacio.hidden = lista.length > 0;
      grid.replaceChildren(...lista.map((m) => el('div', { class: 'aq-item oculta' },
        el('img', { src: m.thumb || m.src, alt: '', loading: 'lazy' }),
        el('span', { class: 'aq-badge aq-oculta' }, tr(m.status === 'pending' ? 'Pendiente' : 'Oculta')),
        el('div', { class: 'aq-acc visible' },
          el('button', { type: 'button', title: tr(m.status === 'pending' ? 'Aprobar' : 'Mostrar'), html: m.status === 'pending' ? I.check : I.ojo, onclick: async () => { if (await lote([m.id], 'show', m.status === 'pending' ? 'Aprobada' : 'Visible de nuevo')) { await cargarInfo().catch(() => {}); tabModerar(); } } }),
          el('button', { type: 'button', class: 'peligro', title: tr('Borrar'), html: I.borrar, onclick: async () => { if (await lote([m.id], 'delete', 'Borrada')) { await cargarInfo().catch(() => {}); tabModerar(); } } })))));
    }).catch((x) => { vacio.hidden = false; vacio.textContent = x.message; });
  }

  // ── Descargar todo en ZIP (se arma en el navegador, directo desde el almacenamiento de Albunear) ──
  async function descargarZip() {
    if (info?.event?.planFeatures?.zip === false && onMejorar) { onMejorar('classic'); return; } // README (ronda 186 b)
    // README (ronda 187): sin fotos, videos ni mensajes, solo el aviso (antes se abría «Guardar como» igual)
    const cu = info?.counts || {};
    if (info && !cu.total && !cu.messages) { ctx.aviso(tr('Nada para descargar aún')); return; }
    const nombre = (info?.event?.slug || 'album').replace(/[^a-z0-9-]/gi, '');
    const textoBtn = zipBtn.querySelector('span:last-child');
    const original = textoBtn.textContent;
    let destino = null;
    try {
      zipMod = zipMod || await import('/panel/albunear/zip.js').then(() => window.FWZip);
      destino = zipMod.pick(nombre); // dentro del clic: el navegador pide dónde guardarlo (si puede)
      zipBtn.disabled = true; textoBtn.textContent = tr('Preparando…');
      const r = await pedir('zip');
      // README (ronda 158): ZIP maestro como en Albunear: carpetas Fotos y Videos (sin las de Momentos), Libro de visitas
      // (PDF + HTML) y Mensajes de voz (MP3 + página para escucharlos). Si el libro no se puede armar, igual bajan las fotos.
      let files = r.files || [];
      try {
        const FW = await kitLibro();
        const dir = (k) => `${FW.t(k)}/`;
        files = files.map((f) => ({ ...f, name: f.name.replace(/^fotos\//, dir('zip.photos')).replace(/^videos\//, dir('zip.videos')) }));
        const con = info?.plan?.guestbook !== false ? await pedir('firmas').then((x) => x.messages || []).catch(() => []) : [];
        const gb = dir('zip.guestbook');
        // Los archivos que arma la página oculta son de otra ventana: se copian a esta (si no, el ZIP no los reconoce)
        const aqui = async (b) => new Blob([await b.arrayBuffer()], { type: b.type });
        if (con.some((m) => !m.hidden && m.body)) files.push({ blob: await aqui(await FW.guestbookPdf(eventoLibro(), con, { themed: conEstilo() })), name: `${gb}${FW.t('zip.guestbook')}.pdf` });
        if (con.some((m) => !m.hidden && (m.body || m.audio))) files.push({ blob: await aqui(await FW.guestbookHtml(eventoLibro(), con, { themed: conEstilo() })), name: `${gb}${FW.t('zip.guestbook')}.html` });
        if (con.some((m) => m.audio)) files = files.concat(archivosVoz(FW, con, dir('zip.voice')));
      } catch (x) { console.warn('libro en el ZIP', x); }
      if (!files.length) { ctx.aviso(tr('Todavía no hay fotos para descargar.')); return; }
      const est = await zipMod.save(destino, files, nombre, (hechas, total) => { textoBtn.textContent = tr('Descargando {n} de {total}…', { n: hechas, total }); });
      ctx.aviso(est.failed ? tr('Descarga lista. {n} archivos no se pudieron bajar: prueba de nuevo.', { n: est.failed }) : tr('¡Descarga lista!'), !!est.failed);
    } catch (e) {
      if (e?.name !== 'AbortError') ctx.aviso(e.datos?.codigo === 'err.upgradeZip' ? tr('La descarga en ZIP no está incluida en el plan de este álbum.') : e.message, true);
    } finally { zipBtn.disabled = false; textoBtn.textContent = original; }
  }

  // El módulo del ZIP se carga antes: «Guardar como» tiene que abrirse dentro del mismo clic
  import('/panel/albunear/zip.js').then(() => { zipMod = window.FWZip; }).catch(() => {});
  // Si Albunear todavía no tiene la puerta nueva (o no responde), quedan los botones de siempre: ver el álbum y abrir su panel
  const deRespaldo = (e) => {
    caja.querySelector('.aq-desliza').hidden = true;
    // Con los profesionales, sin nada que lleve a Albunear: solo ver el álbum y reintentar
    cuerpo.replaceChildren(el('p', { class: 'aq-texto' }, tr(empresa ? 'El álbum no responde en este momento. Prueba en un rato.' : 'Las fotos y videos que suben los invitados se ven y se descargan desde el panel de Albunear.')),
      el('div', { class: 'aq-fila' },
        empresa ? null : el('button', { type: 'button', class: 'btn btn-albunear btn-chico', onclick: async () => { const w = window.open('', '_blank'); try { const x = await ctx.api('/albunear', { method: 'POST', body: '{}' }); if (w) w.location = x.entrar; } catch (x) { w?.close(); ctx.aviso(x.message, true); } } }, tr('Abrir el panel de Albunear')),
        el('a', { class: 'btn btn-sec btn-chico', href: album.link, target: '_blank', rel: 'noopener' }, tr('Ver el álbum'))));
    if (e?.datos && !e.datos.sinPuerta) console.warn('albumqr', e.message);
  };
  // README (ronda 186 b): panel propio del Álbum QR: el panel arma el menú, los botones de arriba y Resumen con estas piezas
  if (externo) {
    return { listo: cargarInfo(), cargarInfo, info: () => info, links, mensajeWa, abrir, slideshow, zipBtn, tarjetaCompartir, tarjetaSlideshow, bloqueQr, candado, I,
      plataforma: () => ({ esPlatinum: esPlatinum() }) };
  }
  cargarInfo().then(() => abrir(pestana)).catch(deRespaldo);
  return caja;
}
