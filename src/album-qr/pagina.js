// README (ronda 186) · Panel del Álbum QR vendido en Amo Invitar! (con Albunear detrás): /album/panel/<id>.
// Barra verde de los paneles, «Resumen» (plan, contadores, nombres y fecha, activar) y el álbum completo
// (public/panel/album-qr.js, el mismo de las invitaciones Deluxe, sin nada que lleve a Albunear).
const esc = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const json = (o) => JSON.stringify(o).replace(/</g, '\\u003c');

export function paginaPanelAlbum({ id, k = '', clave = 'es' }) {
  return `<!DOCTYPE html>
<html lang="${esc(String(clave).slice(0, 2))}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="robots" content="noindex, nofollow"><title>Álbum QR · Amo Invitar!</title>
<link rel="icon" type="image/svg+xml" href="/favicon.svg">
<link rel="stylesheet" href="/comun/fonts/google/abril-fatface+great-vibes+jost.css"><link rel="stylesheet" href="/comun/fonts/catalogo/catalogo.css">
<link rel="stylesheet" href="/panel/panel.css?v=186">
<link rel="stylesheet" href="/comun/mesas/panel.css?v=186">
<link rel="stylesheet" href="/comun/album/panel.css?v=186b">
</head><body class="modo-admin mp ap">
<header class="barra">
  <a class="btn-volver" href="/mi-cuenta" aria-label="Volver a Mi cuenta" title="Volver a Mi cuenta"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M15 5l-7 7 7 7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg></a>
  <a class="marca" href="https://amoinvitar.com/"><img class="logo-largo" src="/comun/img/amoinvitar-blanco.svg" alt="Amo Invitar!" width="110"><img class="logo-corto" src="/comun/img/amoinvitar-isotipo-blanco.png" alt="Amo Invitar!" width="36" height="38"></a>
  <div class="titulo"><strong id="titulo-evento">Cargando…</strong><span id="estado-guardado" aria-live="polite">Álbum QR</span><a class="btn-link link-cuenta" href="/mi-cuenta">Mi cuenta</a></div>
  <div class="acciones">
    <div data-selector-pais></div>
    <a class="btn btn-sec btn-ayuda" id="btn-ayuda" target="_blank" rel="noopener" hidden></a>
    <button type="button" class="btn" id="btn-publicar" hidden>Activar</button>
  </div>
</header>

<div class="ap-scroll"><a class="btn btn-sec btn-chico mp-mi-cuenta" href="/mi-cuenta"><svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="8" r="4"/><path d="M4 21c1-4 4-6 8-6s7 2 8 6"/></svg>Mi cuenta</a><main class="ap-main" id="admin"><p class="ayuda" style="padding:20px">Cargando…</p></main></div>
<dialog class="modal" id="modal" aria-labelledby="modal-titulo"><div class="modal-cuerpo" id="modal-cuerpo"></div></dialog>
<div class="aviso" id="aviso" role="status" hidden></div>
<script type="application/json" id="album-datos">${json({ id, k })}</script>
<script src="/comun/js/paises-fact.js?v=176" defer></script>
<script src="/comun/js/regional.js" defer></script>
<script>document.addEventListener('DOMContentLoaded',function(){window.AI_REGIONAL&&window.AI_REGIONAL.activar(${JSON.stringify(clave)})});</script>
<script src="/comun/js/selector-pais.js?v=r89" defer></script>
<script src="/panel/qrcode.js"></script>
<script type="module" src="/comun/album/panel.js?v=186b"></script>
</body></html>`;
}
