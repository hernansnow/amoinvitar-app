// README (ronda 32) · Arma las páginas de la web nueva (public/sitio/*.html) con las mismas piezas en todas.
//   npm run sitio        → vuelve a generar las páginas (los textos están en scripts/sitio/contenido.mjs)
// Las páginas generadas se suben al repositorio (el Worker sirve archivos, no genera nada).
import { writeFileSync, readFileSync, mkdirSync, existsSync, readdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import * as C from './contenido.mjs';
import { PROFESIONALES as PRO, ALBUM_PRO, PVP_PRO } from '../../src/catalogo.js';
import { MODELOS } from '../../src/modelos.js';
import { IDEAS } from './ideas.mjs';
import { PAISES, CLAVES, SEDES } from '../../src/sitio/variantes.js';
import { convertir } from './variantes.mjs';
import { LANG } from '../../src/sitio/variantes.js';
import { IDIOMAS, ARCHIVO, cargaMapa, traducir, aPortugal, aBritanico } from './i18n.mjs';
import { aPluralEs, aPluralOtro, pluralizarHtml } from './plural.mjs';
// README (ronda 41): clave PÚBLICA de Cloudflare Turnstile para el formulario de contacto (se escribe en scripts/sitio/turnstile-sitekey.txt)
const TS_ARCHIVO = join(dirname(fileURLToPath(import.meta.url)), 'turnstile-sitekey.txt');
const TS_CLAVE = (existsSync(TS_ARCHIVO) ? readFileSync(TS_ARCHIVO, 'utf8') : '').trim();
const MAPAS = Object.fromEntries(IDIOMAS.map((l) => [l, cargaMapa(l)]));
import { rmSync } from 'node:fs';
import { slugDe } from '../../src/sitio/slugs.js';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '../../public/sitio');
const opiniones = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'opiniones.json'), 'utf8'));
// README (ronda 46): debajo de cada foto, su color y una copia diminuta (scripts/sitio/hero-mini.json) mientras carga
const HERO_MINI = existsSync(join(dirname(fileURLToPath(import.meta.url)), 'hero-mini.json')) ? JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'hero-mini.json'), 'utf8')) : {};
const miniDe = (img) => HERO_MINI[(/url\(([^)]+)\)/.exec(img) || [])[1]] || null;
const fondoDe = (img, g, { m = img, gm = g, pm = '' } = {}) => { const a = miniDe(img), b = miniDe(m);
  return `--hero-d:${img};--hero-m:${m};--hero-gd:${g};--hero-g:${gm}${pm ? `;--hero-pm:${pm}` : ''}${a ? `;--hero-dt:url(${a.d});--hero-cd:${a.c}` : ''}${b ? `;--hero-mt:url(${b.d});--hero-c:${b.c}` : ''}`; };
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const ic = (n, extra = '') => `<svg class="icono${extra ? ' ' + extra : ''}" aria-hidden="true"><use href="#i-${n}"/></svg>`;

// ── Piezas ──────────────────────────────────────────────────────────────
const sprite = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(C.ICONOS).map(([k, v]) => `<symbol id="i-${k}" viewBox="0 0 24 24">${v}</symbol>`).join('')}<symbol id="i-wa" viewBox="0 0 24 24"><path d="${C.WA_PATH}"/></symbol></defs></svg>`;

function head(P) {
  // README (ronda 42): la URL, el país del título, el canonical y los hreflang los completa el Worker (src/sitio/nuevo.js)
  // en cada carpeta de país: {{URL}}, {{LANG}}, {{OGL}}, <!--alternos--> y el final del <title>
  const url = '{{URL}}';
  const faq = P.faq ? `,{"@type":"FAQPage","mainEntity":[${P.faq.map(([q, a]) => `{"@type":"Question","name":${JSON.stringify(q)},"acceptedAnswer":{"@type":"Answer","text":${JSON.stringify(a.replace(/<[^>]+>/g, ''))}}}`).join(',')}]}` : '';
  return `<!DOCTYPE html>
<html lang="es" class="sin-js"${P.cabFija ? ' data-cab-fija' : ''} data-clave="es" data-raiz="{{R}}/" data-carpeta="{{R}}" data-mon="{{MON}}">
<head>
<!-- README (ronda 32): página generada con scripts/sitio/construir.mjs. No editar a mano: cambiar los textos en scripts/sitio/ y correr npm run sitio -->
<script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}
window.aiConsent=(function(){try{var c=JSON.parse(localStorage.getItem('ai_cookie_consent'));if(c&&c.v===1&&Date.now()-c.t<31536e6&&c.c)return c.c}catch(e){}return{}})();
gtag('consent','default',{analytics_storage:aiConsent.analitica?'granted':'denied',ad_storage:aiConsent.marketing?'granted':'denied',ad_user_data:aiConsent.marketing?'granted':'denied',ad_personalization:aiConsent.marketing?'granted':'denied',functionality_storage:'granted',security_storage:'granted',wait_for_update:500});</script>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(P.titulo)}</title>
<meta name="description" content="${esc(P.descripcion)}">
<meta name="robots" content="${P.noindex ? 'noindex, follow' : 'index, follow, max-snippet:-1, max-image-preview:large'}">
<meta name="theme-color" content="#0c463a">
<!--alternos-->
<link rel="icon" type="image/svg+xml" href="https://amoinvitar.com/favicon.svg">
<link rel="icon" type="image/png" sizes="32x32" href="https://amoinvitar.com/favicon-32x32.png">
<link rel="apple-touch-icon" sizes="180x180" href="https://amoinvitar.com/apple-touch-icon.png">
<link rel="manifest" href="https://amoinvitar.com/site.webmanifest">
<meta property="og:type" content="website"><meta property="og:locale" content="{{OGL}}"><meta property="og:site_name" content="Amo Invitar!">
<meta property="og:title" content="${esc(P.titulo)}"><meta property="og:description" content="${esc(P.descripcion)}"><meta property="og:url" content="${url}">
<meta property="og:image" content="${ogDe(P.slug)}"><meta name="twitter:card" content="summary_large_image">
<script type="application/ld+json">{"@context":"https://schema.org","@graph":[{"@type":"Organization","@id":"${C.SITIO}/#organization","name":"Amo Invitar!","url":"${C.SITIO}/","logo":"${C.SITIO}/logo.png","sameAs":["https://www.facebook.com/AmoInvitar","https://www.instagram.com/AmoInvitar/","https://www.youtube.com/@AmoInvitar"]},{"@type":"WebPage","@id":"${url}#webpage","url":"${url}","name":${JSON.stringify(P.titulo)},"description":${JSON.stringify(P.descripcion)},"inLanguage":"{{LANG}}","isPartOf":{"@id":"${C.SITIO}/#website"}},{"@type":"WebSite","@id":"${C.SITIO}/#website","url":"${C.SITIO}/","name":"Amo Invitar!","publisher":{"@id":"${C.SITIO}/#organization"}}${faq}]}</script>
<link rel="preload" href="/web/fonts/jost-35841fe7.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="/web/css/sitio.css">
${P.widget ? '<link rel="stylesheet" href="/web/css/crear-invitacion.css">\n' : ''}<link rel="stylesheet" href="/web/css/cookies.css">
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src='https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);})(window,document,'script','dataLayer','GTM-NPWGMNPG');</script>
<script>!function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,document,'script','https://connect.facebook.net/en_US/fbevents.js');
fbq('consent', window.aiConsent && aiConsent.marketing ? 'grant' : 'revoke');fbq('init','244989438542992');fbq('track','PageView');</script>
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XX8CM32S35"></script>
<script>gtag('js',new Date());gtag('config','G-XX8CM32S35');</script>
</head>`;
}

function cabecera(P) {
  const actual = (slug) => (P.slug === slug ? ' aria-current="page"' : '');
  const evs = C.EVENTOS.map((e) => ({ ...e, href: `/${e.pagina}` }));
  // Orden del menú (como en el diseño de guía; Baby shower se suma y Infantiles desaparece)
  const orden = ['boda', '15', 'cumple', 'bautismo', 'comunion', 'babyshower', 'graduacion', 'empresarial', 'otros'];
  const lista = orden.map((id) => evs.find((e) => e.id === id));
  // README (ronda 185): cada evento con su ícono; «Ideas y frases» pasa al menú «Recursos»
  const ICONO_EV = { boda: 'rings', 15: 'crown', cumple: 'cake', bautismo: 'drop', comunion: 'chalice', babyshower: 'stroller', graduacion: 'cap', empresarial: 'briefcase', otros: 'sparkles' };
  const items = lista.map((e) => `<a href="${e.href}"${actual(e.pagina)}>${ic(ICONO_EV[e.id] || 'sparkles', 'mi')}<span>${esc(e.id === 'boda' ? 'Bodas' : e.menu)}</span></a>`).join('');
  const enEvento = lista.some((e) => e.pagina === P.slug) || ['diseno-a-medida'].includes(P.slug);
  // README (ronda 89): «Diseño a medida» con los eventos y, después de una línea, profesionales
  const itemsMas = `<a href="/diseno-a-medida"${actual('diseno-a-medida')}>${ic('edit', 'mi')}<span>Diseño a medida</span></a>`;
  const itemsExtra = `<hr class="menu-sep"><a class="menu-extra" href="/profesionales"${actual('profesionales')}>${ic('user-check', 'mi')}<span>Para profesionales</span></a>`;
  // README (ronda 185): menú «Recursos» (antes el link «Álbum QR»): cada recurso con su ícono y una línea de detalle
  const RECURSOS = [['/album', 'album', 'camera', 'Álbum QR', 'Los invitados suben sus fotos'], ['/control-de-acceso', 'control-de-acceso', 'qr', 'Control de acceso', 'Check-in con QR en la puerta'],
    ['/organizador-de-mesas', 'organizador-de-mesas', 'mesa', 'Organizador de mesas', 'Con plano y lista de invitados'], ['/ideas', 'ideas', 'bulb', 'Ideas y frases', 'Tus recursos para inspirarte'],
    ['/profesionales', 'profesionales', 'briefcase', 'Recursos para profesionales', 'Administra los eventos de tus clientes']];
  const enRecursos = RECURSOS.some(([, slug]) => slug === P.slug);
  const itemsRec = RECURSOS.map(([h, slug, i, t, d]) => `<a class="menu-rec" href="${h}"${actual(slug)}><span class="menu-rec-ic">${ic(i)}</span><span class="menu-rec-txt"><strong>${t}</strong><small>${d}</small></span></a>`).join('');
  return `<a class="skip" href="#principal">Saltar al contenido</a>
<header class="cab">
  <div class="caja cab-fila">
    <a class="logo" href="/" aria-label="Amo Invitar! · Inicio"><img class="l-b" src="/web/img/logo-linea-blanco.svg" alt="Amo Invitar!" width="174" height="37"><img class="l-v" src="/web/img/logo-linea-verde.svg" alt="" width="174" height="37"></a>
    <nav class="nav-principal" aria-label="Principal">
      <div class="menu-ev${enEvento ? ' en' : ''}"><button type="button" aria-expanded="false" aria-haspopup="true">Invitaciones ${ic('chevron')}</button><div class="menu-ev-lista">${items}${itemsMas}${itemsExtra}</div></div>
      <div class="menu-ev menu-rec-caja${enRecursos ? ' en' : ''}"><button type="button" aria-expanded="false" aria-haspopup="true">Recursos ${ic('chevron')}</button><div class="menu-ev-lista menu-rec-lista">${itemsRec}</div></div>
      <a href="/#como-funciona">Cómo funciona</a>
      <a href="/precios"${actual('precios')}>Precios</a>
      <a href="/#faq">FAQ</a>
      <a href="/contacto" aria-label="Contacto"${actual('contacto')}>${ic('mail')}</a>
    </nav>
    <div class="cab-acciones">
      <div class="moneda" data-moneda><button class="moneda-boton" type="button" aria-haspopup="menu" aria-expanded="false" aria-label="Elegir tu país (moneda e idioma)"><img data-bandera src="/web/img/flags/{{BANDERA}}.svg" alt="" width="22" height="15"><span>{{MONEDA}}</span>${ic('chevron')}</button><div class="moneda-lista" role="menu" aria-label="País"></div></div>
      <a class="mi-panel" href="/mi-cuenta">${ic('user-check')} Mi cuenta</a>
      <a class="btn btn-claro btn-crear" href="/crear-invitacion">Crear invitación</a>
      <button class="hamb" type="button" data-abrir-menu aria-label="Abrir el menú" aria-expanded="false" aria-controls="cajon">${ic('menu')}</button>
    </div>
  </div>
</header>
<div class="cajon" id="cajon" role="dialog" aria-label="Menú">
  <div class="cajon-cuerpo">
    <button type="button" class="cajon-titulo" data-plegar aria-expanded="true" aria-controls="cajon-ev">Invitaciones ${ic('chevron')}</button>
    <div class="cajon-eventos" id="cajon-ev">${items}${itemsMas}<div class="cajon-extra">${itemsExtra}</div></div>
    <button type="button" class="cajon-titulo" data-plegar aria-expanded="false" aria-controls="cajon-rec">Recursos ${ic('chevron')}</button>
    <div class="cajon-eventos cajon-rec" id="cajon-rec" hidden>${itemsRec}</div>
    <nav class="cajon-lista" aria-label="Secciones"><a href="/#como-funciona" data-cerrar-menu>Cómo funciona</a><a href="/precios">Precios</a><a href="/#faq" data-cerrar-menu>FAQ</a><a href="/contacto">Contacto</a></nav>
    <div class="cajon-botones">
      <a class="btn btn-panel" href="/mi-cuenta">${ic('user-check')} Mi cuenta</a>
      <a class="btn btn-verde" href="/crear-invitacion">Crear mi invitación</a>
      <a class="btn btn-ayuda" href="${C.WHATSAPP}" target="_blank" rel="noopener">Soporte ${ic('wa')}</a>
    </div>
  </div>
</div>`;
}

const checks = (arr) => `<ul class="checks">${arr.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>`;

// Invitación real que flota en la portada de cada página (modelo y tipo de evento)
const DEMOS = {
  boda: ['lovestory', 'boda'], 15: ['disco', '15'], bautismo: ['garden', 'bautismo'], comunion: ['amanecer', 'comunion'],
  cumple: ['minimal', 'cumple'], babyshower: ['revelacion', 'revelacion'], graduacion: ['estilo', 'graduacion'],
  empresarial: ['black', 'cumple'], otros: ['navidad', 'navidad'], index: ['garden', 'boda'],
};
const demoDe = (id) => { const [m, t] = DEMOS[id] || DEMOS.index; return `/demo/${m}?evento=${t}&paquete=deluxe&limpia=1`; };
function portada(o) {
  const ticks = o.ticks || ['Plan gratis y desde <span data-precio="basic">29 €</span>', 'De catálogo o 100% a medida'];
  return `<section class="portada${o.evento ? ' evento' : ''}" id="inicio"${o.fondo ? ` style="${o.fondo}"` : ''}>
  <div class="caja portada-grid">
    <div class="portada-texto">
      ${o.etiqueta ? `<span class="etiqueta">${o.etiqueta}</span>` : ''}
      <h1>${o.h1}</h1>
      <p class="lead">${o.lead}</p>
      <div class="fila-btn"><a class="btn btn-claro" href="/crear-invitacion">Crear mi invitación</a>${o.sinGratis ? '' : '<a class="btn btn-borde-claro" href="/crear-invitacion?paquete=gratis">Prueba gratis</a>'}<a class="btn btn-borde-claro" href="${o.demoVer || o.demo.replace('&limpia=1', '')}" data-video="${o.demoVer || o.demo.replace('&limpia=1', '')}" aria-label="Ver una invitación de ejemplo">${ic('play')} Ver demo</a></div>
      <ul class="puntos">${ticks.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>
    </div>
    <div class="escena" aria-hidden="true">
      ${o.panelImg ? `<div class="esc-tablet"><img src="${o.panelImg}" alt="" width="1200" height="860"></div><div class="esc-cel"><iframe src="${o.demo}" data-w="390" data-h="822" loading="eager" tabindex="-1" title="" referrerpolicy="no-referrer"></iframe></div>` : o.imgs ? `<div class="esc-tablet"><img src="${o.imgs[0]}" alt="" width="1000" height="667"></div><div class="esc-cel"><img src="${o.imgs[1]}" alt="" width="300" height="624"></div>` : `<div class="esc-tablet"><iframe src="${o.demo}" data-w="960" data-h="716" loading="eager" tabindex="-1" title="" referrerpolicy="no-referrer"></iframe></div>
      <div class="esc-cel"><iframe src="${o.demo}" data-w="390" data-h="822" loading="eager" tabindex="-1" title="" referrerpolicy="no-referrer"></iframe></div>`}
      <div class="ficha f1">${ic('user-check')}<span>38 confirmaron<small>Sofi &amp; Ale</small></span></div>
      <div class="ficha f2">${ic('qr')}<span>Álbum QR<small>Fotos de todos</small></span></div>
      <div class="ficha f3">${ic('mesa')}<span>Mesa 5<small>Busca tu mesa</small></span></div>
    </div>
  </div>
</section>`;
}

// README (ronda 36): el texto en fuente de énfasis (Gwendolyn) siempre empieza en mayúscula; un título de una sola palabra va entero en Gwendolyn
const mayus = (h) => h.replace(/<em>(\s*)(\S)/g, (m, a, c) => `<em>${a}${c.toUpperCase()}`);
const titulo = (sobre, h, p, extra = '') => `<div class="titulo rev${extra}">${sobre ? `<span class="sobre">${sobre}</span>` : ''}<h2>${mayus(h)}</h2>${p ? `<p>${p}</p>` : ''}</div>`;

function pasos(E) {
  const t = E.tuEvento;
  const minis = (a, b) => `<i class="sel" style="background-image:url(/web/img/${a}.jpg)"></i><i style="background-image:url(/web/img/${b}.jpg)"></i>`;
  const uis = [
    `<div class="campo"><span>${ic('calendar')} ${esc(E.id === 'index' ? 'Boda' : E.nombre === 'Corporativo' ? 'Evento corporativo' : E.nombre)}</span>${ic('chevron')}</div><div class="dos"><div class="campo">Marcela</div><div class="campo">Andrés</div></div><div class="campo"><span>15/03/2027</span>${ic('calendar')}</div>`,
    `<div class="minis">${minis('p_garden', 'p_cinema')}</div>`,
    `<div class="interr"><span>Nuestra historia</span><i class="sw on"></i></div><div class="interr"><span>Música de fondo</span><i class="sw on"></i></div><div class="interr"><span>Dress code</span><i class="sw"></i></div><div class="interr"><span>Galería</span><i class="sw"></i></div>`,
    `<div class="plan-l"><span>Plan Deluxe</span><span data-precio="deluxe">70 €</span></div><div class="pill">${ic('check')} Pago confirmado</div><div class="pill wa">${ic('wa')} Enviar a todos</div>`,
    `<div class="estado"><span>Activa</span><span>Deluxe</span></div><div class="cifras3"><div>Respuestas<b>12</b></div><div class="v">Asisten<b>18</b></div><div class="r">No asisten<b>2</b></div></div><div class="botones2"><span>Excel</span><span>Editar</span></div>`,
  ];
  const textos = [
    ['Completa tus datos', 'Ingresa el tipo de evento, los nombres y la fecha para comenzar.'],
    ['Elige tu diseño', 'Selecciona el modelo que más te guste de nuestro catálogo, o pide una invitación con diseño 100% a medida.'],
    ['Personaliza', 'Activa las secciones que quieras, completa los textos y datos de cada rincón y míralo terminado antes de pagar.'],
    ['Paga y comparte', 'Elige tu plan, paga solo al publicar y recibe el link para compartir. Con los modelos gratis no pagas nada, nunca.'],
    ['Gestiona todo', 'Desde tu panel privado administras confirmaciones, editas tu invitación, organizas mesas y pases, y descargas la lista final.'],
  ];
  if (E.corp) {
    textos.splice(0, 5,
      ['Completa tus datos', 'Ingresa el nombre de tu evento o empresa y la fecha para comenzar.'],
      ['Personaliza', 'Activa las secciones que quieras, completa los textos y las directivas de tu diseño, junto con los logos e imágenes.'],
      ['Nos envías tu idea', 'Revisamos todo lo que enviaste y te contactamos con la aprobación de tu diseño.'],
      ['Realizas el pago', 'Comenzamos a diseñar tu invitación y, una vez lista, la revisas y apruebas o nos pides los cambios que quieras.'],
      ['Gestiona todo', 'Desde tu panel privado administras confirmaciones, editas tu invitación, organizas mesas y pases, y descargas la lista final.']);
    uis.splice(0, 5,
      `<div class="campo"><span>${ic('calendar')} Evento empresarial</span></div><div class="campo">Lanzamiento 2027</div><div class="campo"><span>15/03/2027</span>${ic('calendar')}</div>`,
      uis[2].replace('Nuestra historia', 'Relato del evento').replace('Dress code', 'Logos e imágenes'),
      `<div class="interr"><span>Paleta y tipografías</span><i class="sw on"></i></div><div class="interr"><span>Logos e imágenes</span><i class="sw on"></i></div><div class="pill">${ic('send')} Enviar al equipo de diseño</div>`,
      `<div class="plan-l"><span>Diseño corporativo</span><span data-precio="medida">140 €</span></div><div class="pill">${ic('check')} Diseño aprobado</div>`,
      uis[4]);
  }
  // README (ronda 89): diseño a medida para cualquier evento (como el corporativo, con los datos de un evento personal)
  if (E.medida) {
    textos.splice(0, 5,
      ['Completa tus datos', 'Ingresa el tipo de evento, los nombres y la fecha para comenzar.'],
      ['Personaliza', 'Activa las secciones que quieras, completa los textos y cuéntanos tu idea: estilo, colores, tipografías e imágenes.'],
      ['Nos envías tu idea', 'Revisamos todo lo que enviaste y te contactamos con la aprobación de tu diseño.'],
      ['Realizas el pago', 'Comenzamos a diseñar tu invitación y, una vez lista, la revisas y apruebas o nos pides los cambios que quieras.'],
      ['Gestiona todo', 'Desde tu panel privado administras confirmaciones, editas tu invitación, organizas mesas y pases, y descargas la lista final.']);
    uis.splice(1, 3,
      uis[2].replace('Dress code', 'Ideas para el diseño'),
      `<div class="interr"><span>Paleta y tipografías</span><i class="sw on"></i></div><div class="interr"><span>Fotos e inspiración</span><i class="sw on"></i></div><div class="pill">${ic('send')} Enviar al equipo de diseño</div>`,
      `<div class="plan-l"><span>Diseño a medida</span><span data-precio="medida">140 €</span></div><div class="pill">${ic('check')} Diseño aprobado</div>`);
  }
  return `<ol class="pasos">${textos.map(([h, p], i) => `<li class="paso rev"><span class="paso-num">${i + 1}</span><h3>${h}</h3><p>${p}</p><div class="paso-ui" aria-hidden="true">${uis[i]}</div></li>`).join('')}</ol>`;
}

// README (ronda 37): franja de confianza justo debajo de la portada (respuestas a las 4 dudas de quien llega)
function confianza(medida) {
  // README (ronda 90): en diseño a medida se paga al enviar el proyecto a producción
  const it = [medida ? ['shield', 'Pagas al enviar a producción', 'Cuéntanos tu idea y prepara todo sin pagar.'] : ['shield', 'Pagas solo al publicar', 'Diséñala y mírala terminada sin pagar.'], ['phone', 'Sin apps ni registros', 'Tus invitados abren el link y listo.'], medida ? ['edit', 'Tu diseñador personal', 'Convierte tu idea en una invitación única.'] : ['wa', 'Soporte humano', 'Te ayudamos por WhatsApp, en el día.'], ['award', 'Acompañándote desde 2005', 'en bodas y eventos.']];
  return `<section class="confianza" id="ventajas"><div class="caja"><ul>${it.map(([i, t, p]) => `<li class="rev">${ic(i)}<div><b>${t}</b><span>${p}</span></div></li>`).join('')}</ul></div></section>`;
}

function comoFunciona(E, esIndex) {
  const t = E.tuEvento;
  const texto = `<div class="bloque-dos">
      <div class="rev">
        <p>No es solo una invitación digital: es <strong>un sitio web de ${esIndex ? 'tu boda o evento' : t}</strong>, personalizado ${E.corp ? 'con la identidad de tu marca y ' : ''}con un atractivo diseño, que envías por WhatsApp${E.corp ? ' o email' : ''} fácilmente. Los invitados hacen clic y tienen toda la información del evento, confirman asistencia y participan activamente.</p>
        <p>Y lo más importante: desde el <strong>panel privado</strong> vas a administrar las respuestas, exportarlas, organizar las mesas, la llegada de los invitados el día del evento y mucho más.</p>
        ${E.medida ? checks(['Diseño 100% a medida, creado desde cero para tu evento.', '3 cambios de diseño hasta que lo apruebes.', 'Un link para todos o uno por invitado, con su nombre y pases.', 'Las confirmaciones te llegan al panel privado y al email.']) : E.corp ? checks(['Diseño 100% a medida con tu identidad.', '3 cambios de diseño hasta que lo apruebes.', 'Un link para todos o uno por invitado, con su nombre y pases.', 'Las confirmaciones te llegan al panel privado y al email.']) : checks(['Diseño de catálogo o estilo 100% a medida.', 'Puedes hacer cambios siempre, incluso publicada.', 'Un link para todos o uno por invitado, con su nombre y pases.', 'Las confirmaciones te llegan al panel privado y al email.'])}
        <div class="fila-btn"><a class="btn btn-verde btn-grande" href="/crear-invitacion">Crear invitación ${ic('flecha')}</a><a class="enlace-video" href="${C.VIDEO}" data-video="${C.VIDEO}" target="_blank" rel="noopener">${ic('play')} Ver video</a></div>
        ${E.corp || E.medida ? '' : `<p class="nota-pago">${ic('shield')}<span><strong>Solo pagas al publicar.</strong> Si el modelo es gratis, tienes tu link y no pagas nada.</span></p>`}
      </div>
      <a class="video-mini rev" href="${C.VIDEO}" data-video="${C.VIDEO}" target="_blank" rel="noopener" aria-label="Ver el video de Amo Invitar"><picture><source media="(max-width: 899px)" srcset="/web/img/video-ancho.webp" width="1300" height="721"><img src="/web/img/video-cuadrado.webp" alt="" loading="lazy" width="900" height="900"></picture><span><i>${ic('play')}</i></span></a>
    </div>`;
  const tPasos = titulo('', E.corp || E.medida ? 'Tu <em>invitación</em> en 5 simples pasos' : 'Tu <em>invitación</em> hoy, en 5 simples pasos', '');
  return `<section class="seccion" id="como-funciona">
  <div class="caja">
    ${E.corp || E.medida ? `${tPasos}${pasos(E)}<div style="margin-top:clamp(40px,6vw,64px)">${texto}</div>` : esIndex ? `${titulo('¿Cómo funciona?', '<em>Invitar</em> nunca fue tan fácil', '')}${texto}<div style="margin-top:clamp(44px,6vw,72px)">${tPasos}${pasos(E)}</div>`
      : `${tPasos}${pasos(E)}<div style="margin-top:clamp(40px,6vw,64px)">${texto}</div>`}
  </div>
</section>`;
}

function eventos() {
  const orden = ['boda', '15', 'bautismo', 'comunion', 'cumple', 'babyshower', 'graduacion', 'empresarial', 'otros'];
  const cards = orden.map((id) => C.EVENTOS.find((e) => e.id === id)).map((e) => `<a class="evento-card rev" href="/${e.pagina}"><img src="/web/img/eventos/${e.img}" alt="Invitaciones digitales de ${esc(e.nombre.toLowerCase())}" loading="lazy" width="560" height="420"><div><h3>${esc(e.nombre)}</h3><p>${esc(e.corto)} ${ic('flecha')}</p></div></a>`).join('');
  return `<section class="seccion alt" id="eventos"><div class="caja">${titulo('Para cada ocasión', '¿Qué <em>celebramos</em>?', 'Elige tu evento y mira diseños pensados para él. Los personalizas en minutos y los ves terminados antes de pagar.')}<div class="eventos">${cards}</div></div></section>`;
}

// README (ronda 122): en /profesionales (pro: true) sin las insignias de los planes (todo va en la Deluxe Pro), sin lo que se
// contrata aparte (idiomas) y con lo propio de los profesionales (tablero, equipo, marca y el álbum con Duo)
const FUNCIONES_PRO_EXTRA = [
  { g: 'panel', i: 'timeline', t: 'Tablero con todos tus eventos', p: 'Creas, abres y sigues cada evento desde un solo lugar, con sus confirmaciones y su estado.' },
  { g: 'panel', i: 'users', t: 'Tu equipo y tus clientes', p: 'Suma administradores a tu cuenta y da acceso a cada cliente a su propio panel, sin que vea nada de tu empresa.' },
  { g: 'panel', i: 'sparkles', t: 'Tu marca', p: 'Tu logo en el pie de las invitaciones y en el panel de tus clientes; con Studio, marca blanca y dominio propio.' },
];
const DESCR_PRO = { 'Álbum colaborativo QR': 'Con Duo: todos suben sus fotos y videos del evento a un álbum privado, sin descargar apps, y se proyectan en vivo.', 'Video de portada': 'Abre la invitación con el video de tus clientes, en cualquier modelo y sin costo extra.' };
function funciones(E, { pro = false } = {}) {
  const base = pro ? [...C.FUNCIONES.filter((f) => f.i !== 'globe').map((f) => ({ ...f, p: DESCR_PRO[f.t] || f.p })), ...FUNCIONES_PRO_EXTRA] : C.FUNCIONES;
  const lista = base.map((f) => `<article class="funcion rev" data-g="${f.g}"><div class="ic">${ic(f.i)}</div>${pro ? '' : `<span class="planes-ins">${[].concat(f.plan).map((n) => `<span class="plan n-${n.toLowerCase()}">${n}</span>`).join('')}</span>`}<h3>${esc(f.t)}</h3><p>${esc(f.p)}</p></article>`).join('');
  return `<section class="seccion" id="funciones"><div class="caja">${titulo('Todo en un solo lugar', '<em>Funciones</em>', pro ? 'Todo lo que incluye la invitación Deluxe Pro, en cada evento de tus clientes.' : `Prácticas y modernas: lo que hace que ${E.tuEvento} se organice solo.`)}
<div class="filtros" role="group" aria-label="Filtrar funciones">${C.GRUPOS.map(([k, n], i) => `<button type="button" data-g="${k}" aria-pressed="${i === 0}">${n}</button>`).join('')}</div>
<div class="funciones">${lista}</div>
${E.corp || pro ? '' : '<p class="centro" style="margin-top:28px"><a class="btn btn-verde" href="/precios">Ver qué incluye cada plan</a></p>'}</div></section>`;
}

// README (ronda 171): ejemplos de invitaciones a medida (cuadrados, con el celular): los 16 que pasó el dueño
const MEDIDA_SLIDES = Array.from({ length: 16 }, (_, i) => i + 1);
const celda = (v) => (v === true ? `<span class="si">${ic('check')}<span class="sr">Incluido</span></span>` : v === false ? '<span class="no" aria-label="No incluido">—</span>' : `<small>${/data-(eur|precio)/.test(String(v)) ? v : esc(v)}</small>`);
function planes(E) {
  // README (ronda 87): insignia «Regalo» en lo que viene de regalo con el plan
  const REGALO = ['Tarjeta Save The Date (*)', 'Álbum colaborativo QR'];
  const cards = C.PLANES.map((p) => `<article class="plan-card rev${p.destacado ? ' destacado' : ''}">${p.destacado ? '<span class="cinta">Más elegido</span>' : ''}<h3>${p.nombre}</h3>${p.id === 'gratis' ? '' : `<span class="promo-cinta" data-promo-de="${p.id}" hidden></span>`}<p class="precio" data-precio="${p.id}">${p.id === 'gratis' ? '0 €' : '&nbsp;'}</p><p class="precio-s">${p.id === 'gratis' ? 'Sin tarjeta, sin pagar nada' : `Pago único<span data-iva> · IVA incluido</span>`}</p><ul>${p.items.map((t, i) => `<li${i === 0 && t.startsWith('Todo') ? ' class="todo"' : ''}>${ic('check')}<span>${esc(t)}${REGALO.includes(t) ? ' <span class="regalo">Regalo</span>' : ''}</span></li>`).join('')}</ul><a class="btn ${p.destacado ? 'btn-verde' : 'btn-borde'}" href="/crear-invitacion?paquete=${p.id}">${p.boton}</a></article>`).join('');
  const filas = C.TABLA.map((r) => `<tr><th scope="row">${esc(r[0])}</th>${r.slice(1).map((v) => `<td>${celda(v)}</td>`).join('')}</tr>`).join('');
  const sec = (id, clase, cuerpo) => `<section class="seccion${clase ? ' ' + clase : ''}" id="${id}"><div class="caja">${cuerpo}</div></section>`;
  const slugMedida = (typeof SLUG_CREAR !== 'undefined' && SLUG_CREAR[E.id]) || '';
  const medida = `<div class="medida rev" id="a-medida"><div class="med-slider" data-slider aria-label="Ejemplos de invitaciones a medida">${MEDIDA_SLIDES.map((n) => `<img src="/web/img/medida/banner-a-medida-${n}.webp" alt="Invitación a medida, ejemplo ${n}" ${n === 1 ? '' : 'loading="lazy" '}width="1000" height="1000">`).join('')}</div><div><span class="desde">Invitación a medida</span><h3>Una invitación única, creada desde cero</h3><p class="precio-m"><span data-precio="medida">140 €</span></p>${checks(['Diseño 100% a medida, con tu estilo, tus colores y tu historia.', 'Incluye todo lo del plan Deluxe.', 'Te acompañamos en cada detalle, de la idea a la publicación.'])}<div class="fila-btn"><button type="button" class="btn btn-claro" data-medida="${slugMedida}">Comenzar diseño a medida</button></div></div></div>`;
  // README (ronda 41): orden pedido (precios.png): título y aviso → planes → invitación a medida → precios en euros y pago seguro (todo en una sección) → comparar → profesionales
  return [
    sec('planes', 'alt', `<span id="precios"></span>${E.sinTitulo ? '' : titulo('Planes y precios', 'Un pago, <em>cero</em> complicaciones', 'Pruébala gratis, mírala terminada y paga solo cuando decidas publicarla. Sin suscripciones ni sorpresas.')}
  <div class="aviso-pago rev">${ic('eye')}<span>Diséñala y mírala terminada — <strong>pagas solo al publicar</strong></span></div>
  <div class="planes">${cards}</div>
  <div class="bloque-medida">${medida}</div>
  <p class="planes-nota" data-nota-precios>Precios en euros. Puedes pagar con tarjeta de crédito o débito, Apple Pay, Google Pay y PayPal.<br><small>(*) Solo disponible en algunos modelos.</small></p>
  <div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div>`),
    sec('comparar-planes', '', `<h3 class="comparar-tit">Compara todos los planes</h3>
  <div class="comparar-caja"><table class="comparar comparar-precios" style="--cols:4" data-paso="8"><thead><tr><th scope="col"><span class="sr">Función</span></th>${C.PLANES.map((p) => `<th scope="col">${p.nombre}<br><small data-precio="${p.id}">${p.id === 'gratis' ? '0 €' : ''}</small></th>`).join('')}</tr></thead><tbody>${filas}</tbody></table></div>`),
    sec('para-profesionales', 'alt', empresas().replace('margin-top:34px', '')),
  ].join('\n');
}

// README (ronda 41): cada importe lleva data-eur: la web lo pasa a la moneda del visitante (sitio.js)
const eur = (n) => `<span data-eur="${n}">${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')} €</span>`;
// README (ronda 123): precio tachado con el símbolo de moneda sin tachar (solo el número, en .tn); sitio.js lo respeta al convertir la moneda
const eurTachado = (n) => `<span data-eur="${n}" data-tachar><span class="tn">${String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.')}</span> €</span>`;
const dto = (precio, creditos) => Math.round((1 - precio / creditos / PRO.credito) * 100);
const menorPack = (n) => Math.min(...PRO[n].packs.map((k) => k.precio / k.creditos));

// README (ronda 125): recuadro «¿Organizas eventos todas las semanas?» con Duo (invitación + álbum QR) y el mayor descuento
// vigente entre los packs Studio (contra el crédito suelto) y Event Studio Duo (contra invitación + álbum sueltos)
function empresas() {
  const sueltoDuo = PRO.credito + ALBUM_PRO[1];
  const dtoMax = Math.max(...PRO.studio.packs.map((k) => dto(k.precio, k.creditos)), ...PRO.studioDuo.packs.map((k) => Math.round((1 - k.precio / k.creditos / sueltoDuo) * 100)));
  return `<div class="pros rev" id="profesionales"><div class="pros-txt"><span class="sobre">Para profesionales</span><h3>¿Organizas eventos todas las semanas?</h3><p>Para wedding planners, fotógrafos, salones y agencias: un panel para administrar todos tus eventos, usuarios administradores para tu equipo y créditos a precio mayorista. Con <strong>Studio</strong>, además, marca blanca y dominio propio. Y con <strong>Duo</strong>, cada evento suma su álbum QR con las fotos y videos de los invitados, en el mismo panel.</p>${checks([`<strong>Pro:</strong> sin costo fijo, ${PRO.pro.administradores} administradores, créditos desde ${eur(menorPack('pro'))} c/u. Con Pro Duo, invitación + álbum QR desde ${eur(menorPack('duo'))} c/u.`, `<strong>Studio:</strong> ${eur(PRO.studio.pase)} al año, ${PRO.studio.administradores} administradores, marca blanca, dominio propio y créditos desde ${eur(menorPack('studio'))} c/u.`, `<strong>Event Studio Duo:</strong> ${eur(PRO.studioDuo.pase)} al año, todo lo de Studio más el álbum QR en cada evento, con créditos Duo desde ${eur(menorPack('studioDuo'))} c/u.`])}</div>
  <div class="pro-mini"><div><b>Marca blanca</b><span>con el logo de tu empresa</span></div><div><b>hasta ${dtoMax} %</b><span>de descuento en los packs Studio y Duo</span></div><div class="fila-btn"><a class="btn btn-verde" href="/profesionales">Ver planes para profesionales</a></div></div></div>`;
}

function juntos(enAlbum = false, venta = false) {
  return `<section class="seccion juntos" id="mejor-juntos"><div class="caja">
  <div class="titulo rev"><h2>Mejor <em>Juntos</em></h2>${venta ? '' : '<div class="juntos-logos"><img class="l-ai" src="/web/img/amoinvitar-line.svg" alt="Amo Invitar!" width="3682" height="792"><span aria-hidden="true">+</span><img class="l-alb" src="/web/img/albunear-dark.svg" alt="Albunear" width="3246" height="1016"></div>'}<span class="sobre">Invitación + álbum colaborativo QR</span><p>Nuestras invitaciones web se integran con el álbum digital QR${venta ? '' : ' de Albunear'}: un mismo estilo y diseño para la web e invitación del evento, el álbum digital QR y el paquete de recursos gráficos: invitación en papel, número de mesa, menú, recuerdos, mural y mucho más.</p><p class="promo">Por tiempo limitado, con nuestro paquete <strong>Deluxe</strong> te regalamos el <strong>Álbum colaborativo QR Classic</strong>${venta ? '' : ' de Albunear'}.</p></div>
  <div class="juntos-escena">
    <div class="juntos-cels">
      <figure><div class="pantalla poster"><iframe src="/demo/lovestory?evento=boda&paquete=deluxe&limpia=1" loading="lazy" title="Amo Invitar! · Love Story" referrerpolicy="no-referrer"></iframe></div><figcaption>Invitación digital interactiva</figcaption></figure>
      <figure><div class="pantalla alb"><iframe src="https://albunear.com/demo?tema=lovestory&amp;embed=1" loading="lazy" title="Albunear · Love Story"></iframe></div><figcaption>Álbum colaborativo QR</figcaption></figure>
    </div>
    <div class="impresos" aria-hidden="true">
      <div class="imp imp-std"><img src="/web/img/juntos/savethedate.webp" alt="" width="600" height="831" loading="lazy"><p class="t1">¡Nos casamos!</p><p class="dw">Sábado</p><p class="dd">12</p><p class="dm">Septiembre</p><p class="dy">2027</p></div>
      <div class="imp imp-menu"><img src="/web/img/juntos/menu.webp" alt="" width="400" height="786" loading="lazy"><p class="t1">Menú</p><i></i><i></i><i></i><i></i><i></i><i></i></div>
      <div class="imp imp-qr"><img src="/web/img/juntos/qr.webp" alt="" width="540" height="748" loading="lazy"><p class="t1">¡Comparte tus fotos!</p><img class="code" src="/web/img/qr-demo.svg" alt="" width="33" height="33"><p class="t2">Escanea el código y sube tus fotos</p></div>
      <div class="imp imp-mesa"><img src="/web/img/juntos/mesa.webp" alt="" width="460" height="742" loading="lazy"><p class="t1">Mesa</p><p class="num">5</p></div>
      <div class="imp imp-sou"><img src="/web/img/juntos/suvenir.webp" alt="" width="420" height="419" loading="lazy"><p class="t1">¡Gracias por venir!</p></div>
    </div>
  </div>
  <div class="fila-btn" style="justify-content:center;margin-top:36px"><a class="btn btn-verde" href="/precios">Ver paquetes</a>${venta ? '' : enAlbum ? '<a class="btn btn-borde" href="https://albunear.com/invitaciones" target="_blank" rel="noopener">Ver en Albunear</a>' : '<a class="btn btn-borde" href="/album">Conocer el álbum QR</a>'}</div>
</div></section>`;
}

function opinionCard(r) {
  return `<figure class="opinion"><span class="estrellas" role="img" aria-label="${r.r} de 5"><span style="width:${Math.round(r.r / 5 * 100)}%"></span></span>${r.t ? `<p class="tit">${esc(r.t)}</p>` : ''}<blockquote>${esc(r.x)}</blockquote><figcaption><span class="av" aria-hidden="true">${esc(r.n[0])}</span>${esc(r.n)}</figcaption></figure>`;
}
function testimonios() {
  const filas = [[], []]; opiniones.forEach((r, i) => filas[Math.floor(i / 2) % 2].push(r));
  return `<section class="seccion" id="opiniones"><div class="caja">
  <div class="trayectoria rev"><div><span class="sobre">Nuestra trayectoria</span><h2>Más de 20 años <em>en bodas y eventos</em></h2><p>${C.TRAYECTORIA.p1}</p><p>${C.TRAYECTORIA.p2}</p></div>
  <div class="t-lado"><p class="t-desde"><span>Desde</span><b>2005</b></p><p class="t-k">El mismo equipo detrás de</p><ul class="t-marcas"><li><a href="https://albunear.com" target="_blank" rel="noopener"><img src="/web/img/albunear-white.svg" alt="Albunear" width="3246" height="1016" loading="lazy"></a><span>Álbum colaborativo QR</span></li><li><a href="https://amofotear.com" target="_blank" rel="noopener"><img src="/web/img/amofotear.svg" alt="Amo Fotear" width="7000" height="3944" loading="lazy"></a><span>Foto y video</span></li><li><a href="https://snowproducciones.com.ar" target="_blank" rel="noopener"><img src="/web/img/snow-tight.svg" alt="Snow Producciones" width="1945" height="772" loading="lazy"></a><span>Servicios audiovisuales</span></li></ul></div>
  <div class="t-premio">${ic('award')}<p><strong>Ganadores de los Wedding Awards</strong>Cinco años seguidos, gracias a las opiniones de las parejas en <img src="/web/img/casamientos-white.svg" alt="casamientos.com.ar" loading="lazy"></p></div></div>
  ${titulo('Opiniones', 'Algunos <em>testimonios</em>', 'Lo que dicen nuestros clientes.')}</div>
  <!--op--><div class="opiniones">${filas.map((f) => `<div class="op-fila"><div class="op-pista"><div class="op-set">${f.map(opinionCard).join('')}</div></div></div>`).join('')}</div><!--/op-->
</section>`;
}
// README (ronda 44): en los otros idiomas, una selección de testimonios traducidos (en español van todos, tal cual los escribieron)
const OP_TR = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'opiniones-traducidas.json'), 'utf8'));
function opinionesEn(l) {
  const lista = Object.keys(OP_TR).filter((k) => /^\d+$/.test(k)).map((k) => ({ ...opiniones[k], t: OP_TR[k].t[l] || '', x: OP_TR[k].x[l] })).filter((r) => r.x);
  const filas = [[], []]; lista.forEach((r, i) => filas[Math.floor(i / 2) % 2].push(r));
  return `<div class="opiniones">${filas.map((f) => `<div class="op-fila"><div class="op-pista"><div class="op-set">${f.map(opinionCard).join('')}</div></div></div>`).join('')}</div>`;
}

function faq(E, P, lista) {
  P.faq = lista || C.preguntas(E);
  return `<section class="seccion alt" id="faq"><div class="caja">${titulo('Dudas', '<em>Preguntas</em> frecuentes', 'Todo lo que necesitas saber antes de empezar.')}
<div class="faq" data-faq>${P.faq.map(([q, a, o], i) => `<details id="p${i + 1}"${o?.ue ? ' data-solo-ue' : ''}><summary>${esc(q)}</summary><div>${a}</div></details>`).join('')}</div>
<button type="button" class="btn btn-borde faq-mas" hidden>Más preguntas</button></div></section>`;
}

function nosotros() {
  return `<section class="seccion crema" id="nosotros"><div class="caja nosotros">
  <div class="nosotros-foto rev"><img src="/web/img/nosotros.webp" alt="Snow Producciones, fotografía y video de bodas y eventos" loading="lazy" width="1200" height="800"><p class="nos-sello"><b>+ de 20 años</b> en bodas y eventos</p></div>
  <div class="rev"><span class="sobre" style="font:600 13px/1 var(--sans);letter-spacing:.28em;text-transform:uppercase;color:var(--verde);display:block;margin-bottom:12px">Nosotros</span><h2 style="font-size:clamp(28px,4vw,42px)">Lo hacemos con el <em class="h-script">Corazón</em></h2>
  <p>Somos <strong>Snow Producciones®</strong> y desde 2005 hacemos fotografía y video para bodas y eventos. Nos impulsan los sueños, nos mueve lo hermoso de las pequeñas cosas y nos estremece el amor: es un privilegio conocer un poco de la historia de cada pareja y de cada familia que nos elige.</p>
  <p>Escuchando lo que necesitaba cada evento, nació <strong>Amo Invitar!</strong>: invitaciones digitales, sostenibles e interactivas, que reducen los costos y cuidan el ambiente, con el diseño y el impacto visual de quien lleva años detrás de una cámara.</p>
  <p>Creemos que una invitación no solo informa: emociona y sorprende a cada invitado.</p>
  </div>
</div></section>`;
}

function llamada(E) {
  return `<section class="seccion" id="empezar" style="padding-block:clamp(40px,6vw,80px)"><div class="caja"><div class="llamada rev"><h2>¿Listo para que ${E.id === 'otros' || E.id === 'index' ? 'tu evento' : E.tuEvento} sea el comentario de todos?</h2>
<p>Elige un diseño, personalízalo en minutos y míralo terminado antes de pagar. ¿Quieres algo único? Lo creamos a medida, desde cero.</p>
<div class="fila-btn"><a class="btn btn-claro btn-grande" href="/crear-invitacion">Crear invitación ${ic('flecha')}</a></div>
<p class="mini"><span>${ic('leaf')} Sin papel ni imprenta. Más sostenible.</span><span>${ic('shield')} Solo pagas al publicar. Si el modelo es gratis, tienes tu link y no pagas nada.</span></p></div></div></section>`;
}

function contacto(E) {
  const sel = E.contactoEvento || '';
  const opts = C.OPCIONES_EVENTO.map((o) => `<option${o === sel ? ' selected' : ''}>${o}</option>`).join('');
  return `<section class="seccion alt" id="contacto"><div class="caja contacto">
  <div class="rev">${E.sinTitulo ? '' : `<span class="sobre" style="font:600 13px/1 var(--sans);letter-spacing:.28em;text-transform:uppercase;color:var(--verde);display:block;margin-bottom:12px">Contacto</span><h2 style="font-size:clamp(28px,4vw,42px)">¿Hablamos de ${E.id === 'index' || E.id === 'otros' ? 'tu evento' : E.tuEvento}?</h2><p>Cuéntanos qué necesitas y te respondemos en el día. También puedes escribirnos por WhatsApp.</p>`}
  <div class="contacto-datos"><a href="${C.WHATSAPP}" target="_blank" rel="noopener"><span class="ic">${ic('wa')}</span>WhatsApp</a><a href="mailto:${C.EMAIL}?subject=${encodeURIComponent('Consulta desde la web de Amo Invitar!')}"><span class="ic">${ic('mail')}</span>${C.EMAIL}</a></div></div>
  <form class="tarjeta formu rev" data-contacto${TS_CLAVE ? ` data-turnstile="${TS_CLAVE}"` : ''}>
    <div class="dos"><label>Nombre<input name="nombre" required minlength="2" autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label></div>
    <div class="dos"><label>WhatsApp<input name="telefono" type="tel" autocomplete="tel" placeholder="Con código de país"></label><label>Evento<select name="evento" required>${opts}</select></label></div>
    <label>Mensaje<textarea name="mensaje" rows="4" required placeholder="Fecha, lugar, cantidad de invitados, ¿ya tienes un diseño en mente?"></textarea></label>
    <label class="acepto"><input type="checkbox" name="privacidad" value="si" required><span>Acepto la <a href="/info/politica-de-privacidad">política de privacidad</a>.</span></label>
    <button class="btn btn-verde btn-grande" type="submit">Enviar mensaje</button><p class="contacto-estado" data-contacto-estado></p>
  </form></div></section>`;
}

function disenos(E) {
  const attr = E.grid ? `data-grid='${JSON.stringify(E.grid).replace(/'/g, '&#39;')}'` : !E.widget ? '' : E.widget.includes(',') ? `data-eventos="${E.widget}"` : `data-evento="${E.widget}"`;
  return `<section class="seccion disenos" id="disenos"><span id="modelos"></span><div class="caja">${titulo(E.grid ? '' : 'Modelos', E.tituloDisenos || `<em>Diseños</em> para ${E.tuEvento}`, E.grid ? 'Toca el tipo de evento y verás sus diseños para verlos, personalizarlos y empezar.' : 'Tenemos estilos para todos los gustos, ¡encuentra el tuyo! Elige, personaliza y mira tu invitación lista antes de pagar.')}
<div class="ci-widget" ${attr}></div></div></section>`;
}

function pie() {
  const ev = ['boda', '15', 'cumple', 'bautismo', 'comunion', 'babyshower', 'graduacion', 'empresarial', 'otros'].map((id) => C.EVENTOS.find((e) => e.id === id));
  const redes = `<div class="pie-redes"><a href="https://www.instagram.com/AmoInvitar/" target="_blank" rel="noopener" aria-label="Instagram">${ic('instagram')}</a><a href="https://www.facebook.com/AmoInvitar" target="_blank" rel="noopener" aria-label="Facebook">${ic('facebook')}</a><a href="https://www.youtube.com/@AmoInvitar" target="_blank" rel="noopener" aria-label="YouTube">${ic('youtube')}</a><a href="${C.WHATSAPP}" target="_blank" rel="noopener" aria-label="WhatsApp">${ic('wa')}</a></div>`;
  const lista = (t, arr) => `<div class="pie-col pc-${t.toLowerCase().replace(/\s+/g, '')}"><h2>${t}</h2><ul>${arr.map(([h, x, ext, soloEs]) => `<li${soloEs ? ' data-solo-es' : ''}><a href="${h}"${ext ? ' target="_blank" rel="noopener"' : ''}>${x}</a></li>`).join('')}</ul></div>`;
  return `<footer class="pie"><div class="caja">
  <div class="pie-grid">
    <div class="pie-marca"><a class="logo" href="/" aria-label="Amo Invitar!"><img src="/web/img/logo-pie.svg" alt="Amo Invitar!" width="170" height="37" loading="lazy"></a><p>Invitaciones digitales interactivas y originales para bodas y eventos.</p>${redes}</div>
    <div class="pie-links pie-v185">
      <!-- README (ronda 185): pie reordenado: Invitaciones · Herramientas · Recursos · Tu cuenta y nuestras marcas -->
      <div class="pie-bloque">${lista('Invitaciones', [...ev.map((e) => [`/${e.pagina}`, esc(e.id === 'boda' ? 'Bodas' : e.nombre)]), ['/diseno-a-medida', 'Diseño a medida']] /* README (ronda 99): acceso a Diseño a medida también en el pie */)}${lista('Herramientas', [['/crear-invitacion', 'Crear invitación'], ['/disenos', 'Modelos'], ['/precios', 'Planes y precios'], ['/album', 'Álbum QR'], ['/organizador-de-mesas', 'Organizador de mesas'], ['/control-de-acceso', 'Control de acceso']])}</div>
      <div class="pie-bloque">${lista('Recursos', [['/#como-funciona', 'Cómo funciona'], ['/#funciones', 'Funciones'], ['/ideas', 'Ideas y frases'], ['/profesionales', 'Para profesionales'], ['/#faq', 'Preguntas frecuentes'], ['/#nosotros', 'Nosotros'], ['/contacto', 'Contacto']])}<div class="pie-pila">${lista('Tu cuenta', [['/mi-cuenta', 'Mi cuenta'], ['/entrar', 'Entrar']])}${lista('Productos', [['https://amofotear.com', 'Amo Fotear', 1], ['https://albunear.com', 'Albunear', 1], ['https://snowproducciones.com.ar', 'Snow Producciones', 1]])}</div></div>
    </div>
  </div>
  <div class="pie-legal">
    <div class="pie-legal-txt"><p class="pie-zona">{{ZONA}}</p><p class="pl1"><a href="/info/aviso-legal">Aviso legal</a> · <a href="/info/politica-de-privacidad">Privacidad</a> · <a href="/info/politica-de-cookies">Cookies</a> · <a href="/info/politica-de-cookies#configurar-cookies" data-cookie-settings>Configurar cookies</a> · <a href="/info/terminos-y-condiciones">Términos</a> · <a href="/info/politica-de-devoluciones">Devoluciones</a> · <a href="/info/rgpd">RGPD</a></p><p class="pl2">© 2020-<span id="anio">2026</span> Amo Invitar!® · Todos los derechos reservados · Hecho con ${ic('heart')} por Snow Producciones®</p></div>
    <a class="pie-snow" href="https://snowproducciones.com.ar/" target="_blank" rel="noopener"><span>Powered by</span><img src="/web/img/snow-tight.svg" alt="Snow Producciones" width="78" height="31" loading="lazy"></a>
  </div>
</div></footer>
<a class="wa-flota" href="${C.WHATSAPP}" target="_blank" rel="noopener" aria-label="Escríbenos por WhatsApp"></a>
<div class="barra-movil"><a class="btn btn-verde" href="/crear-invitacion">Crear mi invitación</a></div>`;
}

function pagina(P, cuerpo) {
  return `${head(P)}
<body${P.evento ? ` data-evento="${P.evento}"` : ''}>
${sprite()}
${cabecera(P)}
<main id="principal">
${cuerpo}
</main>
${pie()}
<script src="/comun/js/regional.js" defer></script>
<script src="/web/js/sitio.js" defer></script>
<script src="/comun/js/contacto.js" defer></script>
${(P.scripts || []).map((x) => `<script src="${x}" defer></script>`).join('\n')}
${P.widget ? '<script src="/web/js/crear-invitacion.js" data-app="" data-img="/web/img/ci/" data-raiz="{{R}}/" defer></script>\n' : ''}<script src="/web/js/cookies.js" defer></script>
<script>document.getElementById('anio').textContent=new Date().getFullYear();</script>
</body>
</html>
`;
}

// ── Páginas ─────────────────────────────────────────────────────────────
const KEY = 'invitaciones digitales, invitación web, RSVP online, confirmar asistencia, save the date, álbum QR, invitación por WhatsApp';
const GENERICO = { id: 'index', nombre: 'tu evento', tuEvento: 'tu evento', widget: '' };
const PAGINAS = [];
// README (ronda 37): en la página de un evento, «Crear invitación» va directo a /crear-invitacion-para-<evento> (ya con los modelos);
// en el resto, a /crear-invitacion (donde se elige el evento).
const SLUG_CREAR = { boda: 'boda', 15: '15-anos', bautismo: 'bautismo', comunion: 'comunion', cumple: 'cumpleanos', babyshower: 'baby-shower', graduacion: 'graduacion', empresarial: 'empresarial', otros: 'navidad' };
const CABECERA_SIMPLE = new Set(['crear-invitacion', 'precios', 'contacto', 'ejemplos-a-medida']);
// README (ronda 42): links internos de la web con la carpeta del país ({{R}} → '' en la raíz, '/ar', '/us/en'…). Las páginas
// legales (/info/…), el panel, la cuenta y las demos son las mismas para todos y no llevan carpeta.
const SLUGS_WEB = ['disenos', 'invitacion', 'ideas', 'bodas', 'mis15', 'bautismo', 'comunion', 'cumple', 'baby-shower', 'graduacion', 'empresarial', 'eventos', 'album', 'precios', 'contacto', 'crear-invitacion', 'ejemplos-a-medida', 'diseno-a-medida', 'profesionales', 'organizador-de-mesas', 'control-de-acceso' /* README (ronda 185) */];
const RE_LINK = new RegExp(`href="/(?=(?:${SLUGS_WEB.join('|')})(?:[-?#"/]|$)|#|")`, 'g');
const prefijar = (h) => h.replace(RE_LINK, 'href="{{R}}/');
// FAQ de los datos estructurados con las preguntas ya traducidas (se leen de la página)
function faqDeLaPagina(h) {
  // README (ronda 180): las preguntas solo para la UE (data-solo-ue) no van en los datos estructurados (el Worker las quita fuera de la UE)
  const items = [...h.matchAll(/<details id="p\d+"><summary>([\s\S]*?)<\/summary><div>([\s\S]*?)<\/div><\/details>/g)];
  if (!items.length) return h;
  const txt = (x) => x.replace(/<[^>]+>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
  const lista = items.map(([, q, a]) => `{"@type":"Question","name":${JSON.stringify(txt(q))},"acceptedAnswer":{"@type":"Answer","text":${JSON.stringify(txt(a))}}}`).join(',');
  return h.replace(/\{"@type":"FAQPage","mainEntity":\[[\s\S]*?\]\}(?=\]\}<\/script>)/, () => `{"@type":"FAQPage","mainEntity":[${lista}]}`);
}
const TRADUCIDAS = new Set(IDIOMAS);
const DIR_LEG_ = join(dirname(fileURLToPath(import.meta.url)), 'legales');
// README (ronda 45): mensaje de WhatsApp ya escrito, por idioma (en español sigue el link corto de WhatsApp Business)
const WA_MSJ = { en: 'Hi! I’d like some information about Amo Invitar! digital invitations.', pt: 'Olá! Gostaria de saber mais sobre os convites digitais da Amo Invitar!',
  fr: 'Bonjour ! J’aimerais avoir des informations sur les invitations numériques d’Amo Invitar!', it: 'Ciao! Vorrei informazioni sugli inviti digitali di Amo Invitar!',
  de: 'Hallo! Ich hätte gern Infos zu den digitalen Einladungen von Amo Invitar!', nl: 'Hallo! Ik wil graag meer weten over de digitale uitnodigingen van Amo Invitar!' };
// Cada página se escribe una vez por clave de texto (public/sitio/t/<clave>/<página>.html); el Worker la sirve en cada
// carpeta de país que usa esa clave. Las legales, solo en español neutro (se ven en /info/… para todos).
// README (ronda 50): miniatura al compartir el link, una por página (como en la web vieja). Están en public/sitio/web/img/og/.
// Sin una propia (precios, contacto, legales, diseños…), la general.
const OG_PROPIA = { profesionales: 'pro', 'ejemplos-a-medida': 'a-medida', ideas: 'ideas' };
function ogDe(slug = '') {
  const base = slug.startsWith('ideas/') ? 'ideas' : slug.startsWith('invitacion-') ? 'modelo-' + slug.slice(11) : OG_PROPIA[slug] || slug;
  return `${C.SITIO}/web/img/og/${existsSync(join(RAIZ, 'web/img/og', base + '.jpg')) ? base : 'general'}.jpg`;
}
const escribe = (slug, P, cuerpo) => {
  P.slug = slug;
  // README (ronda 44): las fichas de modelo (/invitacion-*) llevan la misma cabecera que /precios (sin foto detrás, se lee el menú)
  if (CABECERA_SIMPLE.has(slug) || slug.startsWith('info/') || slug.startsWith('invitacion-')) P.cabFija = true;
  let h = pagina(P, cuerpo);
  if (P.evento === 'medida') h = h.replace(/href="\/crear-invitacion(\?[^"]*)?"/g, 'href="#crear" data-medida="" data-titulo="Diseño a medida"'); // README (ronda 89)
  else if (P.evento === 'empresarial') h = h.replace(/href="\/crear-invitacion(\?[^"]*)?"/g, 'href="#crear" data-medida="empresarial" data-titulo="Diseño corporativo a medida"');
  else if (P.evento && SLUG_CREAR[P.evento]) h = h.replace(/href="\/crear-invitacion(\?[^"]*)?"/g, (m, q) => `href="/crear-invitacion-para-${SLUG_CREAR[P.evento]}${q || ''}"`);
  h = h.replace(/(?<![\p{L}])([Dd])e el (?=[a-záéíóúñ])/gu, '$1el '); // «de el bautismo» → «del bautismo»
  for (const [a, b] of P.reemplazos || []) h = h.split(a).join(b); // README (ronda 186 b)
  h = prefijar(h);
  PAGINAS.push(slug);
  const claves = slug.startsWith('info/') ? ['es'] : P.soloEspanol ? CLAVES.filter((c) => c.startsWith('es')) : CLAVES;
  if (P.soloEspanol) SOLO_ES.add(slug);
  for (const c of claves) {
    let x = c === 'es' ? h : TRADUCIDAS.has(c) ? faqDeLaPagina(traducir(h, MAPAS[c], LANG[c] || c)) : convertir(h, c);
    // README (ronda 44): /bodas le habla a la pareja (ustedes; en España, vosotros; en los otros idiomas, el plural)
    if (P.plural) {
      if (c.startsWith('es')) {
        const hp = pluralizarHtml(h, (t) => aPluralEs(t, c === 'es-es' ? 'vosotros' : 'ustedes')); x = c === 'es' ? hp : convertir(hp, c);
        // README (ronda 48): «de el casamiento» → «del casamiento»; «el casamiento se organice solo»; con «vos», «¿Están listos…?»
        x = x.replace(/(?<![\p{L}])([Dd])e el (?=[a-záéíóúñ])/gu, '$1el ').replace(/(casamiento|matrimonio) se organice sola/g, '$1 se organice solo');
        if (['es-ar', 'es-py', 'es-cr'].includes(c)) x = x.replace(/¿Listos para que/g, '¿Están listos para que');
      }
      else x = pluralizarHtml(x, (t) => aPluralOtro(t, c.split('-')[0]));
    }
    if (!c.startsWith('es')) x = x.replace(/<li data-solo-es>[\s\S]*?<\/li>/g, '').replace(/<a [^>]*data-solo-es[^>]*>[\s\S]*?<\/a>/g, '');
    // README (ronda 46/47): los links a las legales van a la carpeta del país (el Worker elige el idioma según el país)
    x = x.replace(/href="\/info\//g, 'href="{{R}}/info/');
    // README (ronda 43): título armado por partes (ficha de modelo): cada parte se traduce por separado
    if (P.tituloPartes && TRADUCIDAS.has(c)) {
      const tr = (t) => MAPAS[c].get(t) || t;
      const t2 = esc(`${tr(P.tituloPartes[0])} ${P.tituloPartes[1]} · ${tr(P.tituloPartes[2])}`);
      x = x.replace(/<title>[^<]*<\/title>/, `<title>${t2}</title>`).replace(/(<meta property="og:title" content=")[^"]*"/, `$1${t2}"`);
    }
    // README (ronda 44): en los títulos, la palabra en Dantina (<em>) empieza en mayúscula también después de traducir
    x = x.replace(/<(h[1-3])\b[^>]*>[\s\S]*?<\/\1>/g, (m) => m.replace(/<em>(\s*)(\p{Ll})/gu, (z, a, l) => `<em>${a}${l.toUpperCase()}`));
    // README (ronda 44): testimonios traducidos (con el aviso de que algunos se tradujeron del español)
    if (TRADUCIDAS.has(c)) {
      const l = ARCHIVO[c];
      x = x.replace(/<!--op-->[\s\S]*?<!--\/op-->/, () => opinionesEn(l));
      const sub = MAPAS[c].get('Lo que dicen nuestros clientes.');
      if (sub && OP_TR.subtitulo[l]) x = x.split(`<p>${sub}</p>`).join(`<p>${OP_TR.subtitulo[l]}</p>`);
    } else x = x.replace(/<!--\/?op-->/g, '');
    // README (ronda 44): en inglés (Estados Unidos, Canadá, internacional), el pie también enlaza a Sweet 16
    // README (ronda 46): Sweet 16 en inglés, antes de 15 años: en el menú, el pie, las tarjetas de eventos, el selector de crear
    // invitación y, en cada modelo con 15 años, como una tarjeta aparte
    if (c === 'en') {
      x = x.replace(/<div class="menu-ev-lista">[\s\S]*?<\/div>/g, (b) => b.replace(/<a href="\{\{R\}\}\/mis15"( aria-current="page")?>/, (m) => `<a href="{{R}}/sweet16">Sweet 16</a>${m}`));
      x = x.replace(/<li><a href="\{\{R\}\}\/mis15">([^<]*)<\/a><\/li>/g, (m) => `<li><a href="{{R}}/sweet16">Sweet 16</a></li>${m}`);
      x = x.replace(/<a class="evento-card rev" href="\{\{R\}\}\/mis15">[\s\S]*?<\/a>/g, (m) => m.replace('/mis15', '/sweet16').replace(/boton-15\.jpg/, 'boton-sweet16.jpg').replace(/alt="[^"]*"/, 'alt="Digital Sweet 16 invitations"').replace(/<h3>[^<]*<\/h3>/, '<h3>Sweet 16</h3>') + m);
      x = x.replace(/data-grid='([^']*)'/, (m, j) => { try { const g = JSON.parse(j.replace(/&#39;/g, "'")); const i = g.findIndex((e) => e.slug === '15-anos'); if (i >= 0) g.splice(i, 0, { slug: 'sweet16', nombre: 'Sweet 16', img: '/web/img/eventos/boton-sweet16.jpg' }); return `data-grid='${JSON.stringify(g).replace(/'/g, '&#39;')}'`; } catch (e) { return m; } });
      x = x.replace(/<article class="mf-card rev">(?:(?!<\/article>)[\s\S])*?href="\{\{R\}\}\/mis15"[\s\S]*?<\/article>/g, (m) => m.replace(/<h3><a href="\{\{R\}\}\/mis15">[^<]*<\/a>/, '<h3><a href="{{R}}/sweet16">Sweet 16</a>')
        .replace(/(\/demo\/[a-z0-9-]+\?evento=15)(&amp;)/g, '$1$2sweet16=1$2').replace(/crear-invitacion-para-15-anos\?/g, 'crear-invitacion-para-sweet16?').replace(/alt="([^"·]*)·[^"]*"/, 'alt="$1· Sweet 16"') + m);
    }
    // README (ronda 45): WhatsApp en los otros idiomas: al número, con el mensaje ya escrito en el idioma de la página
    if (TRADUCIDAS.has(c)) x = x.split('https://wa.me/message/57HQCKAMGELDG1').join(`https://wa.me/34621326549?text=${encodeURIComponent(WA_MSJ[ARCHIVO[c]] || WA_MSJ.en)}`);
    // README (ronda 44): el álbum de muestra de Albunear («Mejor juntos») en el idioma de la página
    x = x.replace(/(src="https:\/\/albunear\.com\/demo\?[^"]*?)"/g, `$1&amp;lang=${c.slice(0, 2)}"`);
    x = x.replace('data-clave="es"', `data-clave="${c}"`);
    const dest = join(RAIZ, 't', c, slug + '.html');
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, x);
    if (c === 'es') BASE[slug] = h;
  }
};
const BASE = {};
const SOLO_ES = new Set();
// Se borran las páginas de la corrida anterior (y las del sistema de variantes por cookie, ronda 40) para que no queden viejas
for (const x of ['v', 't', 'info']) rmSync(join(RAIZ, x), { recursive: true, force: true });
for (const f of readdirSync(RAIZ)) if (f.endsWith('.html')) rmSync(join(RAIZ, f));

// Portada principal
{
  const P = { titulo: 'Invitaciones digitales para bodas y eventos', descripcion: 'Invitaciones digitales con RSVP para bodas, 15 años, bautismos y eventos: se envían por WhatsApp, confirman con un clic y tú ves la lista. Prueba gratis.' };
  const E = { ...GENERICO };
  escribe('index', P, [
    portada({ fondo: `${fondoDe('url(/web/img/hero-desktop.jpg)', '', { m: 'url(/web/img/hero-movil.jpg)' }).replace(/--hero-(gd|g):;/g, '')};--hero-d:url(/web/img/hero-desktop.jpg);--hero-m:url(/web/img/hero-movil.jpg);--hero-gd:linear-gradient(rgba(24,58,50,.42),rgba(52,46,36,.55) 55%,rgba(66,56,40,.82));--hero-g:linear-gradient(rgba(34,82,70,.5),rgba(20,30,26,.5) 55%,rgba(0,0,0,.6))`, etiqueta: '', h1: 'Invitaciones digitales<span class="h1-pais">{{EN_PAIS}}</span>', panelImg: '/web/img/hero-panel-captura.webp', lead: 'La web de tu evento. Tus invitados abren, disfrutan y responden con un clic. Tú ves quién viene, organizas mesas y descargas la lista final desde un solo panel: es como tener un <strong>planner digital</strong>. Lista en minutos y sin pagar hasta que te encante.', demo: '/demo/garden?evento=boda&paquete=deluxe&limpia=1' }),
    confianza(), comoFunciona(E, true), eventos(), funciones(E), planes(E), faq(E, P), testimonios(), nosotros(), llamada(E), contacto(E),
  ].join('\n'));
}

// Páginas de cada evento
// Imagen de portada de cada página y su degradado, como en la web original
const IMG_EV = (f) => `url(/web/img/eventos/${f})`;
// README (ronda 45): pm = encuadre en el celular (por defecto, centrado)

const G3 = (a, b, c) => `linear-gradient(rgba(${a}),rgba(${b}) 55%,rgba(${c}))`;
const G = (a, b) => `linear-gradient(rgba(${a}),rgba(${b}))`;
const HEROES = {
  // README (ronda 45): fotos nuevas (escritorio y celular, centradas) y degradados con colores de cada foto para que el texto se lea
  boda: fondoDe(IMG_EV('hero-boda-desk.webp'), G3('38,26,18,.38', '38,26,18,.5', '28,19,13,.82'), { m: IMG_EV('hero-boda-movil.webp') }),
  15: fondoDe(IMG_EV('hero-mis15-desk.webp'), G3('30,8,42,.3', '30,8,42,.45', '22,6,30,.8'), { m: IMG_EV('hero-mis15-movil.webp') }),
  sweet16: fondoDe(IMG_EV('hero-sweet16-desk.webp'), G3('12,12,46,.3', '12,12,46,.45', '8,8,32,.8'), { m: IMG_EV('hero-sweet16-movil.webp') }),
  bautismo: fondoDe(IMG_EV('hero-bautismo-desk.webp'), G3('70,34,22,.4', '70,34,22,.5', '52,24,15,.82'), { m: IMG_EV('hero-bautismo-movil.webp') }),
  comunion: fondoDe(IMG_EV('hero-comunion.jpg'), G('0,0,0,.4', '187,143,107,.6')),
  cumple: fondoDe(IMG_EV('hero-cumple.jpg'), G3('14,62,72,.5', '14,62,72,.5', '10,45,54,.82'), { pm: '42% 50%' }), // en el celular, los globos al centro
  babyshower: fondoDe(IMG_EV('hero-baby-shower-desk.webp'), G3('16,36,66,.3', '40,40,80,.4', '60,26,62,.72'), { m: IMG_EV('hero-baby-shower-movil.webp') }),
  graduacion: fondoDe(IMG_EV('hero-graduacion.jpg'), G('0,0,0,.4', '154,121,53,.6')),
  empresarial: fondoDe(IMG_EV('hero-empresarial.jpg'), G3('26,20,15,.62', '40,30,22,.66', '74,54,38,.86')),
  otros: fondoDe(IMG_EV('hero-eventos.jpg'), G3('30,26,20,.55', '40,35,27,.6', '62,54,41,.85')),
  profesionales: fondoDe(IMG_EV('hero-profesionales-desk.webp'), G3('16,36,31,.45', '16,36,31,.55', '10,26,22,.82'), { m: IMG_EV('hero-profesionales-movil.webp') }),
};
const PORTADAS = {
  boda: { etiqueta: 'Invitación + web', h1: 'Toda tu boda en un link', lead: 'Compartes por WhatsApp, tus invitados confirman asistencia con un clic, tú gestionas y descargas la lista. Además, van a agendar la fecha, ver el mapa, elegir menú, conocer el código de vestimenta, regalos, mesa asignada, sugerir canciones, álbum QR y mucho más.', t: 'Invitaciones de boda digitales con RSVP', d: 'Invitación de boda digital con web: confirman asistencia con un clic, ven mapa, menú y dress code, y tú organizas mesas y lista. Prueba gratis.' },
  15: { etiqueta: 'Invitación + web', h1: 'Tus 15, en un solo link', lead: 'Compartes por WhatsApp, tus invitados confirman asistencia con un clic, tú gestionas y descargas la lista. Además, van a agendar la fecha, ver el mapa, elegir menú, conocer el código de vestimenta, regalos, mesa asignada, sugerir canciones, álbum QR y mucho más.', t: 'Invitaciones de 15 años digitales con RSVP', d: 'Invitación digital de 15 años: confirmación con un clic, cuenta regresiva, canciones, mesas y álbum QR. De catálogo o a medida. Prueba gratis.' },
  bautismo: { etiqueta: 'Invitación + web', h1: 'Todo el bautismo en un link', lead: 'Compartes por WhatsApp, toda la familia y amigos confirman con un clic y tú sabes exactamente quién viene: fecha, iglesia, lugar de la celebración, mapa para llegar, menú, regalos, canciones, álbum QR y mucho más.', t: 'Invitaciones de bautismo digitales con RSVP', d: 'Invitación digital de bautismo: la familia confirma con un clic y ve la iglesia, el lugar y el mapa. De catálogo o a medida. Prueba gratis.' },
  comunion: { etiqueta: 'Invitación + web', h1: 'Toda la comunión en un link', lead: 'Compartes por WhatsApp y tus invitados confirman asistencia con un clic. Ceremonia, celebración, mapa para llegar, menú, regalos, canciones, álbum QR y mucho más. Todo en un solo lugar.', t: 'Invitaciones de comunión digitales con RSVP', d: 'Invitación digital de primera comunión: confirmación con un clic, misa, celebración, mapa y menú. De catálogo o a medida. Prueba gratis.' },
  cumple: { etiqueta: 'Invitación + web', h1: 'Tu cumpleaños, en un solo link', lead: 'Para adultos y niños: compartes por WhatsApp, tus invitados confirman con un clic y tú sabes exactamente quién viene. Con ubicación, temática, dress code, menú, regalos, canciones, álbum QR y mucho más.', t: 'Invitaciones de cumpleaños digitales con RSVP', d: 'Invitación digital de cumpleaños, para adultos e infantiles: confirmación con un clic, mapa, temática, regalos y álbum QR. Prueba gratis.' },
  babyshower: { etiqueta: 'Invitación + web', h1: 'Tu baby shower en un solo link', lead: 'Para celebrar la llegada de tu bebé: compartes por WhatsApp, tus invitados confirman con un clic, y suman lista de regalos, ubicación, álbum QR y mucho más. También para fiestas de revelación de género.', t: 'Invitaciones de baby shower digitales con RSVP', d: 'Invitación digital de baby shower y revelación de género: confirmación con un clic, lista de regalos, mapa y álbum QR. Prueba gratis.' },
  // README (ronda 160): graduación y egreso (graduados de la universidad, egresados de la secundaria, la promo)
  graduacion: { etiqueta: 'Invitación + web', h1: 'Tu graduación, en un solo link', lead: 'Para graduados de la universidad, egresados de la secundaria o toda la promoción: compartes por WhatsApp, tus invitados confirman con un clic y tú los recibes con todo organizado: acto, fiesta de egreso, mapa, dress code, canciones y álbum QR para no perderte ninguna foto de la promo.', t: 'Invitaciones de graduación y egreso digitales con RSVP', d: 'Invitación digital de graduación y egreso, para graduados, egresados y toda la promo: confirmación con un clic, mapa, dress code, canciones y álbum QR. Prueba gratis.' },
  empresarial: { etiqueta: 'Eventos empresariales', h1: 'Tu evento corporativo en un solo link', lead: 'Lanzamientos, cenas de fin de año, congresos y capacitaciones: envías por WhatsApp o email, tus invitados confirman con un clic y tú controlas la lista, las mesas y la entrada con QR. Con la imagen de tu marca y diseño 100% a medida.', t: 'Invitaciones corporativas digitales a medida', d: 'Invitaciones digitales para eventos de empresa: confirmación con un clic, acceso con QR, mesas y lista exportable. Diseño a medida con tu marca.' },
  otros: { etiqueta: 'Más eventos', h1: 'Cualquier evento, en un solo link', lead: 'Navidad, aniversarios, despedidas, reuniones, inauguraciones… Si lo vas a celebrar, lo invitamos. Elige un diseño de catálogo, o pide una invitación a medida 100% personalizada.', t: 'Invitaciones digitales para Navidad y eventos', d: 'Invitaciones digitales para Navidad, aniversarios, despedidas y cualquier evento: confirmación con un clic, mapa y lista exportable. Prueba gratis.' },
};
const OTRAS_ES = { boda: 'Boda', 15: '15 años', bautismo: 'Bautismo', comunion: 'Comunión', cumple: 'Cumpleaños', babyshower: 'Baby shower', graduacion: 'Graduación', empresarial: 'Corporativo', otros: 'Navidad' };
for (const E0 of C.EVENTOS) {
  if (E0.id === 'empresarial') continue; // README (ronda 39): el corporativo tiene su propia página (más abajo)
  const E = { ...E0, contactoEvento: OTRAS_ES[E0.id] };
  const pt = PORTADAS[E.id];
  const P = { titulo: pt.t, descripcion: pt.d, widget: true, evento: E.id, plural: E.id === 'boda' }; // README (ronda 44): /bodas, a la pareja
  escribe(E.pagina, P, [
    portada({ etiqueta: pt.etiqueta, h1: pt.h1, lead: pt.lead, evento: true, fondo: HEROES[E.id], demo: demoDe(E.id) }),
    confianza(), disenos(E), funciones(E), comoFunciona(E, false), planes(E), juntos(), faq(E, P), testimonios(), llamada(E), contacto(E),
  ].join('\n'));
}

// README (ronda 37): encabezado sin foto para las páginas de trabajo (crear invitación, precios, contacto)
// README (ronda 41): cabecera de «Crear invitación» (y de /crear-invitacion-para-…): pasos 1 Diseño · 2 Personalizar · 3 Enviar y la frase de abajo
const cabeceraCrear = () => `<section class="cabecera-crear"><div class="caja"><h1 class="sr">Crear invitación digital</h1><span class="etiqueta">Crear invitación</span>
  <ol class="pasos-crear" aria-label="Pasos"><li class="activo"><b>1</b><span>Diseño</span></li><li><b>2</b><span>Personalizar</span></li><li><b>3</b><span>Enviar</span></li></ol>
  <p class="crear-nota">Pruébala antes de pagar · Plan gratis y desde <span data-precio="basic">29 €</span> · De catálogo o 100% a medida</p></div></section>`;
const cabeceraSimple = (etiqueta, h1, lead) => `<section class="cabecera-simple"><div class="caja"><span class="etiqueta">${etiqueta}</span><h1>${h1}</h1><p class="lead">${lead}</p></div></section>`;

// Crear invitación (elige el tipo de evento y el diseño; el widget abre el panel con «Personalizar»)
{
  const E = { ...GENERICO, widget: '', tituloDisenos: '¿Qué <em>Celebramos</em>?', grid: C.EVENTOS.map((e) => ({ slug: SLUG_CREAR[e.id], nombre: e.id === 'boda' ? 'Bodas' : e.nombre, img: `/web/img/eventos/${e.img}` })) };
  const P = { titulo: 'Crear invitación digital online', descripcion: 'Crea tu invitación digital: elige el modelo, personalízala gratis y obtén tu link. Pago único solo al publicar, para bodas, 15 años y todo evento.', widget: true };
  escribe('crear-invitacion', P, [
    cabeceraCrear(),
    disenos(E), comoFunciona(E, false), planes(E), faq(E, P), llamada(E), contacto(E),
  ].join('\n'));
}

// Precios
{
  const E = { ...GENERICO, sinTitulo: true };
  const P = { titulo: 'Precios de invitaciones digitales', descripcion: 'Planes Gratis, Basic, Premium y Deluxe para tu invitación digital, con pago único y sin suscripciones. Diséñala, mírala terminada y paga al publicar.' };
  escribe('precios', P, [
    cabeceraSimple('Planes y precios', 'Un pago único. Sin suscripciones.', 'Empieza gratis, diseña tu invitación y mírala terminada antes de pagar. Eliges el plan solo cuando decides publicarla.'),
    planes(E), faq(E, P), testimonios(), llamada(E), contacto({ ...E, sinTitulo: false }),
  ].join('\n'));
}

// Contacto
{
  const E = { ...GENERICO, sinTitulo: true };
  const P = { titulo: 'Contacto y soporte por WhatsApp', descripcion: 'Escríbenos por WhatsApp o desde el formulario: te ayudamos a elegir el diseño, pedir una invitación a medida o resolver cualquier duda.' };
  escribe('contacto', P, [
    cabeceraSimple('Contacto', '¿Hablamos?', 'Cuéntanos qué necesitas y te respondemos en el día. También por WhatsApp.'),
    contacto(E), faq(E, P),
  ].join('\n'));
}

// ── Corporativo / empresarial (README ronda 39): 100% a medida, 5 muestras propias, un solo plan ──
{
  const E = { ...C.EVENTOS.find((e) => e.id === 'empresarial'), contactoEvento: 'Corporativo', corp: true };
  const pt = PORTADAS.empresarial;
  const P = { titulo: pt.t, descripcion: pt.d, widget: false, evento: 'empresarial' };
  const MUESTRAS = [['snow', 1], ['prave', 5], ['aquasalud', 2], ['liseth', 3], ['aitravel', 4]]; // [demo, miniatura p_empresarial-N]
  const urlDemo = (d) => `/empresa-demos/demo/empresarial/${d}`;
  const identidad = `<section class="seccion" id="identidad"><div class="caja">${titulo('Para tu marca', '<em>Invitar</em> con identidad propia', '')}
  <div class="medida identidad rev"><div class="med-slider" data-slider aria-label="Ejemplos de invitaciones empresariales">${['store', '1', '2', '3', '4', '5', '6', '7'].map((n, i) => `<img src="/web/img/corp/banner-empresarial-${n}.webp" alt="Invitación web empresarial, ejemplo ${i + 1}" ${i ? 'loading="lazy" ' : ''}width="1000" height="667">`).join('')}</div>
  <div><p>Con nuestra invitación web interactiva, tendrás un sitio web personalizado a la medida de tu evento, marca, congreso, producto, o lo que te imagines. Con un atractivo diseño que compartes por WhatsApp o email, tus invitados confirman con un clic y tú sabes exactamente quién viene. Con ubicación para llegar, temática, dress code, menú, organizador de mesas y entrada, álbum QR y mucho más.</p>
  <p>Cada invitación se personaliza con la identidad de tu marca o evento, con paleta de colores, tipografía, diseños, secciones y funciones que mejor se adapten al evento.</p>
  <div class="fila-btn"><a class="btn btn-claro" href="#precio">Ver precio</a><a class="btn btn-borde-claro" href="#funciones">Funciones</a><a class="btn btn-borde-claro" href="#modelos">Modelos de muestra</a></div></div></div></div></section>`;
  const muestras = `<section class="seccion alt" id="modelos"><div class="caja">${titulo('Algunos ejemplos', '<em>Modelos</em> de muestra', 'Algunos ejemplos de invitaciones web para que puedas probar las funciones y ver variaciones de estilos.')}
  <div class="mu-grilla">${MUESTRAS.map(([d, n], i) => `<article class="mu-item rev"><a class="mu-mini" href="${urlDemo(d)}" data-video="${urlDemo(d)}" target="_blank" rel="noopener" aria-label="Ver la muestra ${i + 1}"><img src="/web/img/ci/p_empresarial-${n}.jpg" alt="Corporativa muestra ${i + 1}" loading="lazy" width="300" height="624"></a><h3>Corporativa muestra ${i + 1}</h3><a class="btn btn-verde" href="${urlDemo(d)}" data-video="${urlDemo(d)}" target="_blank" rel="noopener">Ver Ejemplo</a></article>`).join('')}</div></div></section>`;
  // README (ronda 41): tres tarjetas (invitación Deluxe corporativa y las dos Save The Date a medida), con listas cortas y modales de ejemplos
  const gal = (lista) => esc(JSON.stringify(lista));
  const GAL_WEB = [{ img: '/web/img/ejemplos/stdw-point-marco.webp', t: 'Point', marco: 1 }, { img: '/web/img/ejemplos/stdw-rama-marco.webp', t: 'Rama', marco: 1 }];
  const GAL_TAR = [{ img: '/web/img/ejemplos/stdt-degasa.webp', t: 'Degasa' }, { img: '/web/img/ejemplos/stdt-rama.webp', t: 'Rama' }];
  const tarjetaPlan = (nombre, precio, items, botones, destacado) => `<article class="plan-card${destacado ? ' destacado' : ''} rev"><h3>${nombre}</h3><p class="precio" ${precio}></p><p class="precio-s">Pago único<span data-iva> · IVA incluido</span></p><ul>${items.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul><div class="plan-botones">${botones}</div></article>`;
  const precio = `<section class="seccion" id="precio"><span id="precios"></span><div class="caja">${titulo('Planes y precios', 'Un pago, <em>cero</em> complicaciones', 'Sin suscripciones ni sorpresas.')}
  <div class="planes tres">
  ${tarjetaPlan('Invitación Web Deluxe · Corporativo', 'data-precio="medida">140 €', ['Diseño 100% a medida con la identidad de tu marca', 'Acceso VIP restringido', 'Todas las secciones y funciones', 'Lista de invitados con nombre y link personalizado', 'Confirmación de asistencia (RSVP)', 'Panel privado con organizador'],
    `<a class="btn btn-verde" href="/crear-invitacion">Crear invitación</a><a class="btn btn-borde" href="${urlDemo('snow')}" data-video="${urlDemo('snow')}" target="_blank" rel="noopener">Ver ejemplo</a>`, true)}
  ${tarjetaPlan('Save The Date Web · Diseño a medida', 'data-prod="std-web-medida">70 €', ['Diseño 100% a medida con la identidad de tu marca', 'Agenda multiplataforma', 'Ubicación con mapa'],
    `<a class="btn btn-verde" href="#crear" data-medida="empresarial" data-producto="std-web-medida" data-titulo="Save The Date web a medida">Crear Save The Date</a><button type="button" class="btn btn-borde" data-galeria="${gal(GAL_WEB)}" data-titulo="Save The Date web a medida">Ver ejemplos</button>`)}
  ${tarjetaPlan('Save The Date Tarjeta · Diseño a medida', 'data-prod="std-tarjeta-medida">50 €', ['Diseño 100% a medida con la identidad de tu marca'],
    `<a class="btn btn-verde" href="#crear" data-medida="empresarial" data-producto="std-tarjeta-medida" data-titulo="Save The Date tarjeta a medida">Crear Save The Date</a><button type="button" class="btn btn-borde" data-galeria="${gal(GAL_TAR)}" data-titulo="Save The Date tarjeta a medida">Ver ejemplos</button>`)}
  </div>
  <p class="planes-nota" data-nota-precios data-sin-nota>Precios en euros.</p><div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div></div></section>`;
  const preg = [
    ['¿Qué es una invitación web empresarial?', '<p>Es un sitio web de una pantalla (para verlo desde el celular o la computadora) creado a medida para tu evento, marca, congreso o lanzamiento. Tus invitados lo abren con un link, confirman asistencia con un clic y tú gestionas todo desde un panel privado.</p>'],
    ['¿Cuánto cuesta y cuándo pago?', '<p>El diseño a medida tiene un <strong>pago único</strong> (el precio figura en esta página, IVA incluido). Primero cuentas tu idea desde el panel, la revisamos y te contactamos con la aprobación. <strong>Pagas al enviar tu proyecto a producción</strong>.</p>'],
    ['¿Cuánto tarda en estar lista?', '<p>Una vez que enviaste todo, el diseño fue aprobado y realizaste el pago, el diseño toma de <strong>5 a 10 días hábiles</strong>. Después la revisas y nos pides los cambios que quieras antes de publicarla.</p>'],
    ['¿Qué puedo personalizar?', '<p>Todo: paleta de colores, tipografías, logos, imágenes, textos, secciones y funciones. Cada invitación toma la identidad de tu marca o de tu evento.</p>'],
    ['¿Qué funciones incluye?', '<p>Incluye todo lo del plan Deluxe: confirmación de asistencia, ubicación y mapa, agenda, itinerario, dress code, menú, organizador de mesas y «Busca tu mesa», entradas con control de llegada, álbum QR, lista descargable y mucho más. Mira la sección <a href="#funciones">Funciones</a>.</p>'],
    ['¿Cuánto tiempo queda online?', '<p>Online desde hoy y hasta 12 meses posteriores al evento. Antes de que termine te avisamos y puedes conservarla: descargarla para siempre o dejarla online sin vencimiento.</p>'],
    ['¿Mis invitados tienen que instalar algo?', '<p>No. Abren el link desde cualquier celular o computadora, sin apps ni registros.</p>'],
    ['¿Puedo hacer cambios después de publicarla?', '<p>Sí. Desde el panel puedes corregir datos y textos las veces que necesites, incluso ya publicada. Los cambios de diseño se cotizan aparte.</p>'],
    ['¿Y si organizo muchos eventos al año?', '<p>Mira las <a href="/profesionales">cuentas profesionales</a>: un panel con todos tus eventos, equipo y créditos con precio mayorista.</p>'],
  ];
  escribe('empresarial', P, [
    portada({ etiqueta: pt.etiqueta, h1: pt.h1, lead: pt.lead, evento: true, fondo: HEROES.empresarial, panelImg: '/web/img/hero-panel-captura.webp', demo: urlDemo('aquasalud') + '.html', sinGratis: true, ticks: ['100% a medida', 'Con la identidad de tu marca'], demoVer: urlDemo('aquasalud') }),
    confianza(), identidad, comoFunciona(E, false), muestras, funciones(E), precio, faq(E, P, preg), testimonios(), llamada(E), contacto(E),
  ].join('\n'));
}

// ── Diseño a medida para cualquier evento (README ronda 89): como el corporativo, para bodas, 15, bautismos, cumpleaños… ──
{
  const E = { ...GENERICO, contactoEvento: 'Otro evento', medida: true, tuEvento: 'tu evento' };
  const P = { titulo: 'Invitaciones digitales con diseño a medida', descripcion: 'Invitación web única, creada desde cero para tu boda, 15 años, bautismo, cumpleaños o cualquier evento: con todas las funciones Deluxe y tu estilo.', widget: false, evento: 'medida' };
  const hero = `<section class="portada portada-medida" id="inicio" style="${fondoDe('url(/comun/img/modelo-a-medida.webp)', G3('20,24,22,.55', '20,24,22,.62', '12,16,14,.86'))}"><div class="caja portada-centro"><span class="etiqueta">Diseño a medida</span><h1>Una invitación única, creada desde cero</h1><p class="lead" style="margin-inline:auto">Para bodas, 15 años, bautismos, comuniones, cumpleaños, baby showers, graduaciones y cualquier celebración: un diseño exclusivo con tu estilo, tus colores y tus ideas, con todas las funciones de nuestras invitaciones.</p><div class="fila-btn" style="justify-content:center"><a class="btn btn-claro" href="/crear-invitacion">Comenzar mi diseño</a><a class="btn btn-borde-claro" href="#precio">Ver precio</a></div></div></section>`;
  const identidad = `<section class="seccion" id="identidad"><div class="caja">${titulo('Para tu evento', '<em>Invitar</em> con un diseño único', '')}
  <div class="medida identidad rev"><div class="med-slider" data-slider aria-label="Ejemplos de invitaciones a medida">${MEDIDA_SLIDES.map((n) => `<img src="/web/img/medida/banner-a-medida-${n}.webp" alt="Invitación a medida, ejemplo ${n}" ${n === 1 ? '' : 'loading="lazy" '}width="1000" height="1000">`).join('')}</div>
  <div><p>Una invitación web interactiva hecha especialmente para tu celebración: tu boda, tus 15, el bautismo, la comunión, tu cumpleaños o el evento que imagines. Con un diseño que nadie más tiene, que compartes por WhatsApp; tus invitados confirman con un clic y tú sabes exactamente quién viene.</p>
  <p>Cada invitación se crea desde cero con tu estilo: paleta de colores, tipografías, ilustraciones, fotos, secciones y funciones que mejor se adapten a tu evento. Incluye todo lo del plan Deluxe: ubicación, agenda, dress code, menú, organizador de mesas, entradas, álbum QR y mucho más.</p>
  <div class="fila-btn"><a class="btn btn-claro" href="#precio">Ver precio</a><a class="btn btn-borde-claro" href="#funciones">Funciones</a><a class="btn btn-borde-claro" href="#catalogo-o-medida">A medida o de catálogo</a></div></div></div></div></section>`;
  // Modelos a medida y de catálogo (en lugar de los modelos de muestra, por ahora)
  const comparacion = `<section class="seccion verde verde-liso catalogo-pro" id="catalogo-o-medida"><div class="caja">
  <div class="titulo rev"><span class="sobre">A medida o de catálogo</span><h2><em>Modelos</em> a medida y de catálogo</h2></div>
  <div class="catalogo-texto rev"><p>Los <strong>modelos de catálogo</strong> están listos para usar: los eliges, cargas tus datos y en minutos tienes tu invitación. No son plantillas genéricas: cada uno fue creado por nuestro equipo de diseño, y además se les puede <strong>cambiar la paleta de colores y la tipografía</strong> para ajustarlos a tu estilo.</p>
  <p>El <strong>diseño a medida</strong> es para cuando quieres algo totalmente tuyo: un concepto nuevo, creado desde cero con tus ideas, tus colores y tu impronta. Lo diseña una persona del equipo, te acompaña en cada detalle y lo ajustas hasta que te encante.</p>
  <ul class="ck-blanco"><li>Catálogo: listo en minutos, con cambios de color y tipografía.</li><li>A medida: diseño exclusivo, creado desde cero.</li><li>En los dos: todas las funciones y el mismo panel privado.</li></ul>
  <p class="centro"><a class="btn btn-claro" href="/disenos">Ver modelos de catálogo</a></p></div></div>
  <img class="catalogo-celulares" src="/web/img/profesionales-celulares.png" alt="Invitaciones de distintos estilos vistas en el celular" width="1302" height="543" loading="lazy"></section>`;
  const gal = (lista) => esc(JSON.stringify(lista));
  const GAL_WEB = [{ img: '/web/img/ejemplos/stdw-point-marco.webp', t: 'Point', marco: 1 }, { img: '/web/img/ejemplos/stdw-rama-marco.webp', t: 'Rama', marco: 1 }];
  const GAL_TAR = [{ img: '/web/img/ejemplos/stdt-rama.webp', t: 'Rama' }, { img: '/web/img/ejemplos/stdt-natalia-daniel.webp', t: 'Natalia y Daniel' }];
  const tarjetaPlan = (nombre, precio, items, botones, destacado) => `<article class="plan-card${destacado ? ' destacado' : ''} rev"><h3>${nombre}</h3><p class="precio" ${precio}></p><p class="precio-s">Pago único<span data-iva> · IVA incluido</span></p><ul>${items.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul><div class="plan-botones">${botones}</div></article>`;
  const precio = `<section class="seccion" id="precio"><span id="precios"></span><div class="caja">${titulo('Planes y precios', 'Un pago, <em>cero</em> complicaciones', 'Sin suscripciones ni sorpresas: pagas al enviar tu proyecto a producción.')}
  <div class="planes tres">
  ${tarjetaPlan('Invitación Web Deluxe · Diseño a medida', 'data-precio="medida">140 €', ['Diseño 100% a medida, creado desde cero', 'Acceso VIP restringido', 'Todas las secciones y funciones', 'Lista de invitados con nombre y link personalizado', 'Confirmación de asistencia (RSVP)', 'Panel privado con organizador'],
    `<a class="btn btn-verde" href="/crear-invitacion">Crear invitación</a><a class="btn btn-borde" href="/ejemplos-a-medida">Ver ejemplos</a>`, true)}
  ${tarjetaPlan('Save The Date Web · Diseño a medida', 'data-prod="std-web-medida">70 €', ['Diseño 100% a medida', 'Agenda multiplataforma', 'Ubicación con mapa'],
    `<a class="btn btn-verde" href="#crear" data-medida="" data-producto="std-web-medida" data-titulo="Save The Date web a medida">Crear Save The Date</a><button type="button" class="btn btn-borde" data-galeria="${gal(GAL_WEB)}" data-titulo="Save The Date web a medida">Ver ejemplos</button>`)}
  ${tarjetaPlan('Save The Date Tarjeta · Diseño a medida', 'data-prod="std-tarjeta-medida">50 €', ['Diseño 100% a medida', 'Para compartir por WhatsApp o redes'],
    `<a class="btn btn-verde" href="#crear" data-medida="" data-producto="std-tarjeta-medida" data-titulo="Save The Date tarjeta a medida">Crear Save The Date</a><button type="button" class="btn btn-borde" data-galeria="${gal(GAL_TAR)}" data-titulo="Save The Date tarjeta a medida">Ver ejemplos</button>`)}
  </div>
  <p class="planes-nota" data-nota-precios data-sin-nota>Precios en euros.</p><div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div></div></section>`;
  const preg = [
    ['¿Qué es una invitación con diseño a medida?', '<p>Es una invitación web (para verla desde el celular o la computadora) creada desde cero para tu evento: tu boda, tus 15, un bautismo, una comunión, un cumpleaños o cualquier celebración. Tus invitados la abren con un link, confirman asistencia con un clic y tú gestionas todo desde un panel privado.</p>'],
    ['¿En qué se diferencia de un modelo de catálogo?', '<p>Los modelos de catálogo ya están diseñados: los eliges y cargas tus datos, y se les puede cambiar la paleta de colores y la tipografía. El diseño a medida se crea desde cero con tus ideas: es exclusivo, nadie más lo tiene.</p>'],
    ['¿Cuánto cuesta y cuándo pago?', '<p>El diseño a medida tiene un <strong>pago único</strong> (el precio figura en esta página). Primero cuentas tu idea desde el panel, la revisamos y te contactamos con la aprobación. <strong>Pagas al enviar tu proyecto a producción</strong>.</p>'],
    ['¿Cuánto tarda en estar lista?', '<p>Una vez que enviaste todo, el diseño fue aprobado y realizaste el pago, el diseño toma de <strong>5 a 10 días hábiles</strong>. Después la revisas y nos pides los cambios que quieras antes de publicarla.</p>'],
    ['¿Qué puedo personalizar?', '<p>Todo: paleta de colores, tipografías, ilustraciones, fotos, textos, secciones y funciones. Puedes enviarnos inspiración (imágenes, ideas, el estilo de tu evento) y lo diseñamos para ti.</p>'],
    ['¿Qué funciones incluye?', '<p>Incluye todo lo del plan Deluxe: confirmación de asistencia, ubicación y mapa, agenda, itinerario, dress code, menú, regalos, organizador de mesas y «Busca tu mesa», entradas con control de llegada, álbum QR, lista descargable y mucho más. Mira la sección <a href="#funciones">Funciones</a>.</p>'],
    ['¿Cuánto tiempo queda online?', '<p>Online desde hoy y hasta 12 meses posteriores al evento. Antes de que termine te avisamos y puedes conservarla: descargarla para siempre o dejarla online sin vencimiento.</p>'],
    ['¿Mis invitados tienen que instalar algo?', '<p>No. Abren el link desde cualquier celular o computadora, sin apps ni registros.</p>'],
    ['¿Puedo hacer cambios después de publicarla?', '<p>Sí. Desde el panel puedes corregir datos y textos las veces que necesites, incluso ya publicada. Los cambios de diseño se cotizan aparte.</p>'],
    ['¿Y si es un evento de empresa?', '<p>Para lanzamientos, congresos y eventos corporativos tenemos una página con ejemplos para marcas: mira <a href="/empresarial">invitaciones corporativas</a>.</p>'],
  ];
  escribe('diseno-a-medida', P, [hero, confianza(true), identidad, comoFunciona(E, false), comparacion, funciones(E), precio, faq(E, P, preg), testimonios(), llamada(E), contacto(E)].join('\n'));
}

// ── Ejemplos de diseños a medida (README ronda 39): la lista de ejemplos está en scripts/sitio/ejemplos-a-medida.json ──
{
  const J = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'ejemplos-a-medida.json'), 'utf8'));
  const E = { ...GENERICO };
  const P = { titulo: 'Invitaciones a medida: ejemplos de diseños', descripcion: 'Mira ejemplos de invitaciones web, Save The Date y tarjetas a medida, creados desde cero para cada evento.', widget: false };
  const grupo = (id) => {
    const g = J[id];
    const lista = g.ejemplos.length ? `<div class="ej-grilla">${g.ejemplos.map((x) => `<figure class="ej-item rev"><div class="ej-marco${/-marco\./.test(x.img) ? ' ej-phone' : ''}"><img src="${esc(x.img)}" alt="${esc(x.nombre)}" loading="lazy"></div><figcaption>${esc(x.nombre)}</figcaption>${x.link ? `<a class="btn btn-borde" href="${esc(x.link)}" target="_blank" rel="noopener">Ver ejemplo</a>` : ''}</figure>`).join('')}</div>` : `<p class="ej-pronto rev">Estamos preparando los ejemplos. Mientras tanto, cuéntanos tu idea y te mostramos propuestas.</p>`;
    return `<section class="seccion${id === 'std-web' ? ' alt' : ''}" id="${id}"><div class="caja">${titulo('Diseño a medida', esc(g.titulo), esc(g.texto))}${lista}<p class="centro" style="margin-top:26px"><button type="button" class="btn btn-verde" data-medida="">Comenzar diseño a medida</button></p></div></section>`;
  };
  escribe('ejemplos-a-medida', P, [cabeceraSimple('Diseño a medida', 'Ejemplos de diseños a medida', 'Invitaciones, Save The Date y tarjetas creados desde cero. Elige el tipo y mira algunos ejemplos.'), grupo('invitacion'), grupo('std-web'), grupo('std-tarjeta'), llamada(E), contacto(E)].join('\n'));
}

// ── Álbum QR (Albunear) ─────────────────────────────────────────────────
const ALB_FUNC = [
  ['phone', 'Sin app, sin descargas', 'Tus invitados escanean el QR con la cámara del celular y suben desde el navegador. Cero instalaciones, cero registros.'],
  ['globe', 'Funciona en cualquier dispositivo', 'Android, iPhone, Windows, tableta… cualquier dispositivo con cámara y navegador alcanza.'],
  ['lock', 'Álbum privado', 'Solo entran quienes tienen el QR. No aparece en buscadores ni hay links públicos. Tú entras con un enlace seguro a tu email, sin contraseñas.'],
  ['image', 'Calidad HD original', 'El plan Platinum guarda las fotos sin comprimir, con sus metadatos, y descargas todo en un ZIP listo para archivar.'],
  ['video', 'Videos cortos', 'Los invitados también pueden subir los videos que graben durante el evento: en Full HD con Classic y en 4K con Platinum.'],
  ['shield', 'Moderación con un clic', 'Si alguna foto no debe estar en el álbum, la borras desde el panel. Tú decides qué queda.'],
  ['users', 'Co-administración', 'En una boda, los dos tienen acceso al panel, y también pueden invitar a organizadores o wedding planners.'],
  // README (ronda 156): lo nuevo de Albunear (libro de visitas con voz, álbum de los invitados, Momentos, invitación de regalo y clave)
  ['mensaje', 'Libro de visitas digital', 'Cada invitado puede dejar un mensaje escrito y, en Platinum, también un mensaje de voz. Todos se guardan juntos en tu panel.'],
  ['play', 'Slideshow en vivo', 'Proyecta las fotos en tiempo real en una pantalla durante la fiesta: así todos pueden verse.'],
  ['eye', 'Álbum de los invitados', 'Todas las fotos y videos de tus invitados en un álbum con el estilo del evento, con «me gusta» y, en Platinum, tu foto de portada.'],
  ['heart', 'Álbum Momentos', 'El álbum oficial del evento con tus propias fotos, ordenadas por momentos, para compartir antes y después. Incluido en Platinum.'],
  ['mail', 'Invitación web de regalo', 'Con Platinum, una invitación web de Amo Invitar! de regalo, con el estilo de tu álbum y el link para subir fotos ya incluido.'],
];
const ALB_ICONOS = [`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h3v4h-3"/></svg>`, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7 9l5-5 5 5"/><path d="M4 16v3a2 2 0 002 2h12a2 2 0 002-2v-3"/></svg>`, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2" y="4" width="20" height="13" rx="2"/><path d="M8 21h8M12 17v4"/></svg>`, `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 4v12M7 11l5 5 5-5M4 20h16"/></svg>`];
// README (ronda 186): venta del Álbum QR en Amo Invitar!. Mientras se prueba (false), la página /album lleva a Albunear como antes;
// en la web, la tarjeta «Álbum QR» de «Adicional» solo aparece con ?albumventa=1 (crear-invitacion.js). Para abrirla al público: true acá y allá.
const ALBUM_VENTA = true; // README (ronda 186 c): abierta al público
const ALB_PASOS = [
  ['Crea tu álbum', 'Elige el estilo, pon los nombres y la fecha. Al instante tienes tu link, tu QR y las tarjetas para imprimir.'],
  ['Tus invitados suben', 'Escanean el QR de la mesa o tocan el botón de tu invitación, y suben fotos y videos desde el celular.'],
  ['Slideshow en vivo', 'Proyecta las fotos en una pantalla o TV mientras llegan, con transiciones elegantes.'],
  ['Descarga todo', 'Desde tu panel privado ves las fotos en tiempo real y te llevas todo en un ZIP.'],
];
const ALB_COMP = [
  ['Todas las fotos en un solo lugar', 'y', 'y', 'n', 'y', 'n'],
  ['Sin app para invitados', 'y', 'p', 'n', 'n', 'y'],
  ['Fotos en resolución original 4K', 'y', 'p', 'n', 'y', 'y'],
  ['Videos', 'y', 'p', 'n', 'y', 'n'],
  ['Pago único (sin suscripción)', 'y', 'n', 'y', 'n', 'y'],
  ['Plantillas QR', 'y', 'p', 'n', 'n', 'p'],
  ['Co-administración', 'y', 'n', 'n', 'n', 'n'],
  ['Libro de visitas digital', 'y', 'n', 'n', 'n', 'n'],
  ['Mensajes de voz', 'y', 'n', 'p', 'n', 'n'],
  ['Álbum de momentos ordenado', 'y', 'n', 'n', 'p', 'n'],
];
const MARCA = { y: `<span class="si">${ic('check')}<span class="sr">Incluido</span></span>`, n: '<span class="no" aria-label="No disponible">—</span>', p: '<span class="parcial" aria-label="Parcial o limitado">parcial</span>' };

function paginaAlbum(venta = false) {
  const E = { ...GENERICO, id: 'otros', tuEvento: 'tu evento' };
  const P = { titulo: 'Álbum QR colaborativo para bodas y eventos', descripcion: 'Álbum de fotos por QR para bodas y eventos: tus invitados escanean y suben fotos y videos sin apps. Slideshow en vivo y descarga en alta calidad.' };
  // README (ronda 186): el Álbum QR se compra acá (cuadro de crear: tipo, nombres y fecha → /album/panel/<id>)
  const ticks = ['Sin apps', 'Listo en 60 segundos', 'Pago único'];
  const fd = (n) => `<i style="background-image:url(/web/img/fiestas/fiesta${n}.webp)"></i>`;
  const hero = `<section class="portada alb-hero" id="inicio" style="--hero-g:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-gd:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-m:none;--hero-d:none"><div class="caja portada-grid">
    <div class="portada-texto">${venta ? '' : '<img class="alb-logo" src="/web/img/albunear-dark.svg" alt="Albunear" width="3246" height="1016">'}<span class="etiqueta">Álbum colaborativo QR</span><h1>Todas las fotos de tu evento, <em>en un solo lugar.</em></h1>
      <p class="lead">Tus invitados escanean un QR o tocan el botón de tu invitación y suben sus fotos y videos al instante, sin descargar ninguna app. Proyéctalas en vivo durante la fiesta y descárgalas todas al final.</p>
      <div class="fila-btn"><a class="btn btn-verde" ${venta ? 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"' : 'href="https://albunear.com/#precios" target="_blank" rel="noopener"'}>Crear mi álbum</a><a class="btn btn-borde" ${venta ? 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"' : 'href="https://albunear.com/empezar?plan=free" target="_blank" rel="noopener"'}>Probar gratis</a>${venta ? '<a class="btn btn-negro" href="/album/panel/demo" data-demo-album>Ver demo</a>' : '<a class="btn btn-negro" href="https://albunear.com/demo" target="_blank" rel="noopener">Ver demo</a>'}</div>
      <ul class="puntos">${ticks.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="alb-mock" aria-hidden="true">
      <div class="alb-mock-qr"><p class="q0">¡Comparte tus fotos!</p><p class="q1">Sofi &amp; Ale</p><img src="/web/img/qr-demo.svg" alt="" width="33" height="33"><p class="q2">Escanea el código y sube tus fotos</p></div>
      <div class="alb-mock-tv">${[2, 8, 4, 10, 6, 11].map(fd).join('')}<span class="alb-mock-toast">📷 Nueva foto de Lucía</span></div>
      <div class="alb-mock-phone"><div class="card-in"><p class="t0">Boda de</p><p class="t1">Sofi &amp; Ale</p><p class="t2">¡Comparte tus fotos!</p><div class="b">Subir fotos</div><div class="g">${[1, 4, 5, 2, 7, 6].map((n) => `<i style="background-image:url(/web/img/fiestas/fiesta${n}.webp)"></i>`).join('')}</div></div></div>
    </div></div></section>`;
  const pasos = `<section class="seccion" id="como-funciona"><div class="caja">${titulo('Así de simple', '¿Cómo <em>funciona</em>?', 'Para bodas, 15 años, cumpleaños, bautismos, comuniones, graduaciones y eventos corporativos.')}<div class="alb-cards">${ALB_PASOS.map(([h, p], i) => `<article class="alb-card rev"><span class="alb-icon">${ALB_ICONOS[i]}</span><span class="alb-num">${i + 1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;
  const comp = `<section class="seccion alt" id="comparativa"><div class="caja">${titulo('Compara', venta ? 'Amo Invitar <em>vs</em> otras opciones' : 'Albunear <em>vs</em> otras opciones', '')}<div class="comparar-caja"><table class="comparar" style="--cols:5"><thead><tr><th scope="col"><span class="sr">Función</span></th><th scope="col" class="col-d">${venta ? 'Amo Invitar' : 'Albunear'}</th><th scope="col">Otros servicios QR</th><th scope="col">WhatsApp</th><th scope="col">Google Fotos</th><th scope="col">Cabina clásica</th></tr></thead><tbody>${ALB_COMP.map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((v, i) => `<td${i === 0 ? ' class="col-d"' : ''}>${MARCA[v]}</td>`).join('')}</tr>`).join('')}</tbody></table></div><p class="planes-nota" style="margin-top:14px"><small>Parcial: depende del servicio o está limitado.</small></p></div></section>`;
  const func = `<section class="seccion" id="funciones-album"><div class="caja">${titulo('Todo incluido', 'Funciones <em>destacadas</em>', '')}<div class="funciones tres">${ALB_FUNC.map(([i, t, p]) => `<article class="funcion rev"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;
  // README (ronda 156): Álbum Momentos (Platinum), como en la portada de Albunear
  const momentos = `<section class="seccion alt" id="momentos"><div class="caja mom-caja"><div class="mom-texto rev"><span class="sobre">Nuevo · Platinum</span><h2>Álbum <em>Momentos</em></h2>
    <p>El álbum oficial de tu evento, aparte del de tus invitados: tus propias fotos ordenadas en momentos con el nombre que quieras (fotos históricas, sesión preboda, backstage, ceremonia, fiesta…). Lo compartes antes y después del evento, y se combina con el álbum de las fotos de los invitados.</p>
    <ul class="mom-lista">${['Hasta 400 fotos, en momentos ilimitados', 'Portada con tu foto y los nombres con el estilo del álbum', '«Me gusta», descarga opcional y menú para saltar entre momentos', 'Tú decides si lo ven tus invitados y si aparece en el slideshow'].map((t) => `<li>${ic('heart')}<span>${t}</span></li>`).join('')}</ul>
    <a class="btn btn-verde" ${venta ? 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"' : 'href="https://albunear.com/#precios" target="_blank" rel="noopener"'}>Ver el plan Platinum</a></div>
    <div class="mom-mock rev" aria-hidden="true"><div class="mom-barra">${venta ? '<img src="/web/img/amoinvitar-line.svg" alt="" width="110" height="24">' : '<img src="/web/img/albunear-dark.svg" alt="" width="90" height="28">'}<span>Preboda</span><span class="on">Ceremonia</span><span>Fiesta</span></div>
    <div class="mom-grilla">${[1, 2, 3, 5, 4, 6, 7, 8].map((n) => `<figure><img src="/web/img/momentos/m${n}.webp" alt="" loading="lazy"><i>♡</i></figure>`).join('')}</div></div></div></section>`;
  const cta = `<section class="seccion" id="empezar" style="padding-block:clamp(40px,6vw,80px)"><div class="caja"><div class="llamada rev"><h2>¡Deja de perseguir a los invitados para que te envíen las fotos!</h2><p>Si quieres tener las fotos de tus invitados sin apps que solo complican las cosas a quien no se lleva bien con la tecnología, ni tener que crear grupos de WhatsApp, ${venta ? 'tu mejor opción es nuestro álbum privado.' : 'tu mejor opción es el álbum privado de Albunear.'}</p><div class="fila-btn"><a class="btn btn-claro btn-grande" ${venta ? 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"' : 'href="https://albunear.com/#precios" target="_blank" rel="noopener"'}>Crear mi álbum</a><a class="btn btn-borde-claro btn-grande" ${venta ? 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"' : 'href="https://albunear.com/empezar?plan=free" target="_blank" rel="noopener"'}>Probar gratis</a>${venta ? '<a class="btn btn-borde-claro btn-grande" href="/album/panel/demo" data-demo-album>Ver demo</a>' : '<a class="btn btn-borde-claro btn-grande" href="https://albunear.com/demo" target="_blank" rel="noopener">Ver demo</a>'}</div></div></div></section>`;
  // README (ronda 186 b): venta en Amo Invitar!: los tres planes con sus precios (en la moneda del visitante) y el aviso para
  // profesionales (ese botón sí va a Albunear)
  const CREAR = 'href="#crear" data-medida="" data-producto="album" data-titulo="Álbum QR"';
  const PLANES_ALB = [
    ['gratis', 'Gratis', '<span data-precio="gratis">0 €</span>', 'Sin tarjeta, sin pagar nada', ['Hasta 30 fotos de resolución web estándar', 'Con marca de agua', 'Subida desde el día del evento durante 48 horas', 'QR y link para compartir', 'Moderación básica', 'Online hasta 15 días después del evento'], 'Probar gratis'],
    ['album-classic', 'Classic', '<span data-prod="album-classic">28 €</span>', 'Pago único', ['Fotos ilimitadas en alta calidad', 'Videos Full HD de hasta 30 segundos', 'Sin marca de agua', '10 días para subir desde el evento', 'Slideshow en vivo para proyectar', 'Libro de visitas digital', 'Descarga de todo en un ZIP', 'Álbum online durante 90 días'], 'Elegir Classic'],
    ['album-platinum', 'Platinum', '<span data-prod="album-platinum">67 €</span>', 'Pago único', ['Todo lo de Classic', 'Fotos ilimitadas en calidad original', 'Videos 4K de hasta 60 segundos', 'Foto de portada y diseños exclusivos', '30 días para subir desde el evento', 'Mensajes de voz en el libro de visitas', 'Álbum Momentos', 'Álbum online durante 2 años'], 'Elegir Platinum'],
  ];
  const precios = venta ? `<section class="seccion alt" id="precios"><div class="caja">${titulo('Planes y precios', 'Pruébalo <em>gratis</em>, paga una sola vez', 'Crea tu álbum gratis y pruébalo con tus invitados. Cuando quieras quitar los límites, lo activas en Classic o Platinum: todo lo que ya subieron se conserva.')}
    <div class="planes">${PLANES_ALB.map(([id, n, pr, sub, items, b], k) => `<article class="plan-card rev${k === 2 ? ' destacado' : ''}">${k === 2 ? '<span class="cinta">Más elegido</span>' : ''}<h3>${n}</h3><p class="precio">${pr}</p><p class="precio-s">${sub}${id === 'gratis' ? '' : '<span data-iva> · IVA incluido</span>'}</p><ul>${items.map((t, i) => `<li${i === 0 && t.startsWith('Todo') ? ' class="todo"' : ''}>${ic('check')}<span>${esc(t)}</span></li>`).join('')}</ul><a class="btn ${k === 2 ? 'btn-verde' : 'btn-borde'}" ${CREAR}>${b}</a></article>`).join('')}</div>
    <div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div>
    <!-- README (ronda 187): debajo del botón, «Se gestiona desde» + logo de Albunear (el botón sale de Amo Invitar!) -->
    <div class="pros rev" id="profesionales" style="margin-top:34px"><div class="pros-txt"><span class="sobre">Para profesionales</span><h3>¿Organizas eventos todas las semanas?</h3><p>Para wedding planners, fotógrafos, salones y agencias: un panel para administrar los álbumes de todos tus eventos, con tu marca y créditos a precio mayorista.</p></div>
    <div class="pro-mini"><div><b>Marca blanca</b><span>con el logo de tu empresa</span></div><div class="fila-btn"><a class="btn btn-verde" href="https://albunear.com/profesionales" target="_blank" rel="noopener">Ver planes para profesionales</a></div><p class="se-gestiona"><span>Se gestiona desde</span> <img src="/web/img/albunear-dark.svg" alt="Albunear" width="92" height="29" loading="lazy"></p></div></div>
  </div></section>` : '';
  const albumFaq = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'album-faq.json'), 'utf8'));
  P.cabFija = true;
  if (venta) {
    // README (ronda 186 b): el botón de la cabecera (el que queda fijo abajo en el celular) crea el álbum
    P.reemplazos = [['<a class="btn btn-claro btn-crear" href="/crear-invitacion">Crear invitación</a>', `<a class="btn btn-claro btn-crear" ${CREAR}>Crear mi álbum</a>`],
      ['<div class="barra-movil"><a class="btn btn-verde" href="/crear-invitacion">Crear mi invitación</a></div>', `<div class="barra-movil"><a class="btn btn-verde" ${CREAR}>Crear mi álbum</a></div>`]];
    escribe('album', P, [hero, pasos, precios, juntos(true, true), comp, func, momentos, faq(E, P, albumFaq), cta, contacto({ ...E, id: 'index' }), '<script src="/comun/album/demo.js?v=186" defer></script>'].join('\n'));
    return;
  }
  escribe('album', P, [hero, pasos, juntos(true), comp, func, momentos, faq(E, P, albumFaq), cta, contacto({ ...E, id: 'index' })].join('\n'));
}
paginaAlbum(true); // README (ronda 186 c): la venta del Álbum QR en Amo Invitar!, abierta al público

// ── README (ronda 185): «Organizador de mesas y control de acceso con QR» (producto independiente, también en «Adicional» de
// cada evento e incluido en las invitaciones Deluxe). Dos páginas: /organizador-de-mesas (las mesas primero) y
// /control-de-acceso (la entrada primero), cada una con un botón «Ver más detalles» a la otra.
const NOMBRE_MESAS = 'Organizador de mesas y control de acceso con QR';
const probarMesas = (clase, texto = 'Probar gratis') => `<a class="btn ${clase}" href="#crear" data-medida="" data-producto="mesas" data-titulo="${NOMBRE_MESAS}">${texto}</a>`;
const imgMesa = (x, alt, w, h, extra = '') => `<img src="/web/img/mesas/${x}.webp" alt="${alt}" loading="lazy" width="${w}" height="${h}"${extra}>`;
const filaMesas = (id, sobre, h, p, puntos, imgs, { alt2 = false, celu = false, boton = '' } = {}) => `<section class="seccion${alt2 ? ' alt' : ''}" id="${id}"><div class="caja mes-fila${alt2 ? ' invertida' : ''}">
    <div class="mes-fila-txt rev"><span class="sobre">${sobre}</span><h2>${h}</h2><p>${p}</p><ul class="mom-lista">${puntos.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>${boton}</div>
    <div class="mes-fila-img rev${celu ? ' celu' : ''}">${imgs}</div></div></section>`;
// El plan (el mismo en las dos páginas): con la lista de invitados
function precioMesas() {
  return `<section class="seccion" id="precio"><span id="precios"></span><div class="caja">${titulo('Precio', 'Un pago, <em>cero</em> complicaciones', 'Arma todo y pruébalo gratis. Pagas solo para activarlo y compartirlo con tus invitados.')}
  <div class="planes mes-planes"><article class="plan-card destacado rev"><h3>${NOMBRE_MESAS}</h3><span class="promo-cinta" data-promo-de="mesas" hidden></span><p class="precio" data-prod="mesas">29 €</p><p class="precio-s">Pago único<span data-iva> · IVA incluido</span></p>
  <ul>${['Lista de invitados con familias, acompañantes y teléfonos', 'Plano del salón con todas las formas de mesa', '«Busca tu mesa» con QR y tarjeta para imprimir', 'Pases de entrada con QR por WhatsApp o impresos', 'Control de acceso en vivo desde el celular, sin instalar apps', 'Impresiones y Excel', 'Pareja y hasta 3 administradores'].map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>
  <div class="plan-botones">${probarMesas('btn-verde', 'Probar gratis')}</div></article>
  <div class="mes-deluxe rev"><h3>¿Ya tienes tu invitación Deluxe?</h3><p>El plano de mesas, «Busca tu mesa», los pases y el control de acceso ya están incluidos en la administración de las invitaciones <a href="/precios">Deluxe</a>, conectados con las confirmaciones de tus invitados.</p><a class="btn btn-borde" href="/crear-invitacion">Ver invitaciones</a></div></div>
  <p class="planes-nota" data-nota-precios data-sin-nota>Precios en euros.</p><div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div></div></section>`;
}
// Galería de estilos: la misma página y la misma tarjeta con distintas paletas y tipografías
function estilosMesas() {
  const E = [['noche', 'Azul noche', 'Great Vibes'], ['salvia', 'Verde salvia', 'Abril Fatface'], ['lavanda', 'Lavanda', 'Parisienne'], ['marfil', 'Marfil y dorado', 'Cinzel Decorative']];
  return `<section class="seccion alt" id="estilos"><div class="caja">${titulo('Con tu estilo', 'Tu foto, tus colores, <em>tu tipografía</em>', '«Busca tu mesa», la tarjeta con el QR y los pases llevan el mismo diseño. Elige entre 8 paletas y 10 tipografías, y suma tu foto si quieres.')}
  <div class="mes-galeria">${E.map(([id, pal, f]) => `<figure class="mes-estilo rev"><div class="mes-estilo-par">${imgMesa(`busca-${id}`, `«Busca tu mesa» con la paleta ${pal}`, 480, 985, ' class="cel"')}${imgMesa(`tarjeta-${id}`, `Tarjeta con QR en ${pal}`, 600, 900, ' class="tarj"')}</div><figcaption><strong>${pal}</strong><span>${f}</span></figcaption></figure>`).join('')}</div></div></section>`;
}
function paginaMesas() {
  const E = { ...GENERICO, id: 'otros', tuEvento: 'tu evento' };
  const P = { titulo: 'Organizador de mesas online para bodas y eventos, con «Busca tu mesa» y QR', descripcion: 'Arma el plano de mesas de tu boda o evento con tu lista de invitados, comparte «Busca tu mesa» con un QR y controla el acceso desde el celular. Pruébalo gratis.' };
  const hero = `<section class="portada alb-hero mes-hero" id="inicio" style="--hero-g:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-gd:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-m:none;--hero-d:none"><div class="caja portada-grid">
    <div class="portada-texto"><span class="etiqueta">Organizador de mesas</span><h1>Cada invitado en su mesa, <em>sin filas ni carteles.</em></h1>
      <p class="lead">Carga tu lista de invitados, dibuja el salón y arrastra a cada uno a su lugar. Después, un QR en la entrada para que todos encuentren su mesa y, si quieres, el control de acceso el día del evento.</p>
      <div class="fila-btn">${probarMesas('btn-verde')}<a class="btn btn-borde" href="#como-funciona">Cómo funciona</a></div>
      <ul class="puntos">${['Sin apps', 'Pruébalo antes de pagar', 'Pago único: <span data-prod="mesas">29 €</span>'].map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="mes-trio" aria-hidden="true">${imgMesa('panel-plano', '', 1400, 880, ' class="mes-trio-panel" loading="eager"')}${imgMesa('tarjeta-noche', '', 600, 900, ' class="mes-trio-tarjeta" loading="eager"')}${imgMesa('busca-salvia', '', 480, 985, ' class="mes-trio-cel" loading="eager"')}</div></div></section>`;
  const PASOS = [
    ['users', 'Carga tus invitados', 'Desde Excel, tus contactos o uno por uno. Familias, acompañantes y teléfonos, como en las invitaciones.'],
    ['mesa', 'Arma el plano', 'Mesas redondas, largas, imperiales o la principal, la pista y el DJ. Arrastras a cada invitado a su lugar.'],
    ['qr', 'Comparte el QR', '«Busca tu mesa» con tu diseño: lo imprimes para la entrada y cada invitado escribe su nombre y ve su mesa.'],
    ['ticket', 'Controla el acceso', 'Envías los pases por WhatsApp. En la puerta se escanean desde el celular y ves en vivo quién llegó.'],
  ];
  const pasos = `<section class="seccion" id="como-funciona"><div class="caja">${titulo('Así de simple', '¿Cómo <em>funciona</em>?', 'Para bodas, 15 años, cumpleaños, bautismos, comuniones, graduaciones y eventos corporativos.')}<div class="alb-cards">${PASOS.map(([i, h, p], n) => `<article class="alb-card rev"><span class="alb-icon">${ic(i)}</span><span class="alb-num">${n + 1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;
  const plano = filaMesas('plano', 'El plano', 'Tu salón, <em>mesa por mesa</em>', 'Dibuja el salón como es: mesas de todas las formas, la principal, la pista, la barra, el DJ y la torta. Mueve, gira, copia y ponle nombre a cada mesa.',
    ['Arrastras a los invitados a cada mesa (en el celular, tocas y eliges la mesa)', 'Los asientos ocupados se pintan: ves al instante cuántos lugares quedan', 'Los novios o el agasajado también tienen su lugar', 'Vista de plano o de lista, e impresión del plano, por mesa o alfabética', 'En el celular, el plano se fija para recorrer la página sin mover las mesas'],
    imgMesa('plano', 'Plano de mesas con mesas redondas, largas y la principal', 1400, 983));
  const lista = filaMesas('lista', 'La lista de invitados', 'Tus invitados, <em>ordenados</em>', 'La lista es la base de todo: de ahí salen las mesas, «Busca tu mesa», los pases y el control de acceso.',
    ['Importas desde Excel o desde los contactos del celular', 'Familias en un solo pase, acompañantes y teléfonos', 'Si la planilla trae el número de mesa, las mesas se arman solas', 'Descargas la lista actualizada en Excel cuando quieras'],
    imgMesa('panel-resumen', 'Resumen del organizador con invitados, mesas y llegadas', 1400, 880), { alt2: true });
  const busca = filaMesas('busca-tu-mesa', 'Busca tu mesa', 'Un QR en la entrada, <em>cero filas</em>', 'Tus invitados escanean el QR, escriben su nombre y ven su mesa. La página lleva tu foto, tus colores y tu tipografía.',
    ['Tarjeta con el QR lista para imprimir en distintos tamaños o compartir', 'Encuentra también a quien va acompañado', 'Nunca muestra la lista completa: solo lo que cada uno busca', 'En 12 idiomas, para eventos con invitados de todo el mundo'],
    imgMesa('busca-lavanda', 'Página «Busca tu mesa» en el celular', 480, 985) + imgMesa('tarjeta-lavanda', 'Tarjeta con el QR de «Busca tu mesa»', 600, 900), { celu: true });
  const control = filaMesas('control-de-acceso', 'Y en la puerta', 'Pases con QR y <em>control de acceso</em>', 'Cada invitado recibe su pase con su nombre, su mesa y un QR. El día del evento, quien recibe a los invitados escanea los pases desde su celular y tú ves en vivo quién llegó.',
    ['Pases por WhatsApp, uno tras otro, o impresos varios por hoja', 'Escáner de QR en el navegador del celular, sin instalar apps', 'Varias personas pueden controlar la entrada a la vez', 'Llegaron, se esperan y faltan, siempre a la vista'],
    imgMesa('escaner', 'Control de acceso en el celular con el escáner de QR', 480, 985) + imgMesa('pase-noche', 'Pase de entrada con QR y número de mesa', 480, 985),
    { alt2: true, celu: true, boton: `<p class="mes-mas"><a class="btn btn-borde" href="/control-de-acceso">Ver más detalles</a></p>` });
  const FUNC = [
    ['phone', 'Todo desde el celular', 'El panel funciona en la computadora y en el celular, con barras de íconos fáciles de usar.'],
    ['users', 'Lista de invitados completa', 'Familias, acompañantes, pases y teléfonos. Importas desde Excel o tus contactos.'],
    ['sparkles', 'Con tu estilo', 'Foto con encuadre, paletas de colores y tipografías para «Busca tu mesa», la tarjeta y los pases.'],
    ['download', 'Imprime lo que necesites', 'El plano, la lista por mesa, la alfabética, los carteles de número de mesa y los pases.'],
    ['lock', 'Privado', 'Los links no aparecen en buscadores y nadie ve la lista entera. Tú decides quién administra.'],
    ['user-check', 'Permisos', 'Suma a tu pareja y hasta 3 administradores (wedding planner, organizador, un familiar).'],
  ];
  const func = `<section class="seccion" id="funciones-mesas"><div class="caja">${titulo('Todo incluido', 'Funciones <em>destacadas</em>', '')}<div class="funciones tres">${FUNC.map(([i, t, p]) => `<article class="funcion rev"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;
  const preg = [
    ['¿Qué es el organizador de mesas?', '<p>Es una herramienta online para armar la distribución de mesas de tu evento a partir de tu lista de invitados, compartir con un QR la página «Busca tu mesa», enviar a cada invitado su pase de entrada y controlar las llegadas el día del evento. No necesitas tener una invitación de Amo Invitar!: funciona solo.</p>'],
    ['¿Puedo probarlo antes de pagar?', '<p>Sí. Cargas tus invitados, armas el plano, eliges el diseño y lo ves todo funcionando. Mientras no lo actives, solo tú puedes ver los links y no se pueden compartir, enviar, descargar ni imprimir.</p>'],
    ['¿Cuánto cuesta?', '<p>Tiene un <strong>pago único</strong> (el precio figura en esta página), sin suscripciones. Se paga al activarlo e incluye el control de acceso.</p>'],
    ['¿Mis invitados tienen que instalar algo?', '<p>No. «Busca tu mesa», los pases y el control de acceso se abren desde el navegador de cualquier celular, sin apps ni registros.</p>'],
    ['¿Cómo cargo la lista de invitados?', '<p>Desde una planilla de Excel (tenemos un modelo para descargar), desde los contactos del celular o uno por uno. Si cargas el número de mesa en la planilla, las mesas se arman solas en el plano.</p>'],
    ['¿Puedo cambiar los nombres o la fecha después de pagar?', '<p>Una vez activo, los nombres y la fecha quedan fijos. Si hay un error, lo pides desde el panel con «Solicitar cambio» y lo revisamos.</p>'],
    ['¿Mi wedding planner puede armar las mesas?', '<p>Sí. Desde «Permisos» sumas a tu pareja y hasta 3 administradores: tu wedding planner, el organizador o un familiar pueden trabajar en el plano contigo.</p>'],
    ['¿Sirve para eventos de empresa?', '<p>Sí: congresos, cenas de fin de año, lanzamientos o cualquier evento con mesas asignadas o una lista cerrada en la entrada.</p>'],
    ['¿Y si ya tengo una invitación Deluxe?', '<p>Las invitaciones Deluxe ya traen el plano de mesas, «Busca tu mesa», los pases y el control de acceso en su administración, conectados con las confirmaciones. No necesitas comprarlo aparte.</p>'],
  ];
  const cta = `<section class="seccion" id="empezar" style="padding-block:clamp(40px,6vw,80px)"><div class="caja"><div class="llamada rev"><h2>Que cada invitado encuentre su lugar</h2><p>Arma tus mesas en minutos y pruébalo todo gratis antes de pagar.</p><div class="fila-btn">${probarMesas('btn-claro btn-grande', 'Empezar ahora')}</div></div></div></section>`;
  P.cabFija = true;
  escribe('organizador-de-mesas', P, [hero, pasos, plano, lista, estilosMesas(), busca, control, func, precioMesas(), faq(E, P, preg), cta, contacto({ ...E, id: 'index' })].join('\n'));
}
paginaMesas();

// README (ronda 185): /control-de-acceso: el control de acceso con QR primero (check-in, acreditación, validación de pases),
// para el equipo del evento, con el organizador de mesas como complemento
function paginaAcceso() {
  const E = { ...GENERICO, id: 'otros', tuEvento: 'tu evento' };
  const P = { titulo: 'Control de acceso con QR para eventos y bodas: check-in de invitados desde el celular', descripcion: 'Pases de entrada con QR, escáner en el celular del staff y registro de asistentes en vivo. Control de acceso y acreditación para bodas y eventos, sin apps. Pruébalo gratis.' };
  const hero = `<section class="portada alb-hero mes-hero" id="inicio" style="--hero-g:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-gd:linear-gradient(160deg,#fff 0%,#E5F3EC 55%,#cfe8dc 100%);--hero-m:none;--hero-d:none"><div class="caja portada-grid">
    <div class="portada-texto"><span class="etiqueta">Control de acceso con QR</span><h1>De la invitación a la entrada, <em>en un solo lugar.</em></h1>
      <p class="lead">Cada invitado recibe su pase con QR. En la puerta, tu equipo lo escanea con su celular y tú ves en vivo quién llegó y quién falta. Sin apps, sin equipos caros, sin listas en papel.</p>
      <div class="fila-btn">${probarMesas('btn-verde')}<a class="btn btn-borde" href="#como-funciona">Cómo funciona</a></div>
      <ul class="puntos">${['Sin apps ni lectores', 'Varias personas a la vez', 'Pago único: <span data-prod="mesas">29 €</span>'].map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul></div>
    <div class="acc-duo" aria-hidden="true">${imgMesa('escaner', '', 480, 985, ' class="acc-cel acc-cel-1" loading="eager"')}${imgMesa('pase-noche', '', 480, 985, ' class="acc-cel acc-cel-2" loading="eager"')}</div></div></section>`;
  const PASOS = [
    ['users', 'Tu lista de invitados', 'La cargas desde Excel o tus contactos, o llega sola con las confirmaciones de tu invitación. Familias y acompañantes incluidos.'],
    ['send', 'Cada uno recibe su pase', 'Un pase personal con nombre, mesa y QR: por WhatsApp, impreso o en la misma invitación, con el botón «Mi pase de entrada».'],
    ['qr', 'Tu equipo escanea en la puerta', 'Quien recibe a los invitados abre un link en su celular: escanea el QR o busca por nombre y marca la llegada.'],
    ['eye', 'Tú lo sigues en vivo', 'Desde tu panel ves llegaron, se esperan y faltan, aunque no estés en la puerta. Al final, el Excel de llegadas.'],
  ];
  const pasos = `<section class="seccion" id="como-funciona"><div class="caja">${titulo('Paso a paso', '¿Cómo funciona el <em>control de acceso</em>?', 'El check-in de invitados más simple: sin registro, sin descargas y sin hardware.')}<div class="alb-cards">${PASOS.map(([i, h, p], n) => `<article class="alb-card rev"><span class="alb-icon">${ic(i)}</span><span class="alb-num">${n + 1}</span><h3>${h}</h3><p>${p}</p></article>`).join('')}</div></div></section>`;
  const caro = `<section class="seccion alt" id="por-que"><div class="caja">${titulo('Sin gastar de más', 'El control de acceso <em>no tiene por qué ser caro</em>', '')}
  <div class="acc-compara rev"><div class="acc-col acc-antes"><h3>Lo de siempre</h3><ul>${['Sistemas de acreditación con licencias por evento', 'Lectores, tablets o equipos para alquilar', 'Listas en papel y filas en la entrada', 'Una herramienta para las mesas y otra para la puerta'].map((t) => `<li>${ic('x')}<span>${t}</span></li>`).join('')}</ul></div>
  <div class="acc-col acc-ahora"><h3>Con Amo Invitar!</h3><ul>${['El celular de tu equipo es el escáner', 'Pases con QR para todos tus invitados', 'Llegadas en vivo y Excel al terminar', 'Mesas, «Busca tu mesa» y acceso en un solo pago'].map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul></div></div></div></section>`;
  const puerta = filaMesas('en-la-puerta', 'En la puerta', 'Un escáner en <em>cualquier celular</em>', 'Compartes un link con tu equipo y listo: se abre en el navegador, lee los QR con la cámara y marca cada llegada. Es una app web: no hay nada que instalar ni cuentas que crear.',
    ['Escanea el pase o busca por nombre, también a quien va acompañado', 'Llegadas parciales: si una familia llega en partes, se suma de a uno', 'Avisa si un pase ya se usó o si el invitado había dicho que no iba', 'Varias personas controlan la entrada a la vez, todo sincronizado', 'El link solo deja ver la lista y marcar llegadas: no cambia nada más'],
    imgMesa('escaner', 'Escáner de QR y lista de llegadas en el celular', 480, 985), { celu: true });
  const pases = filaMesas('pases', 'Los pases', 'Un pase con QR <em>para cada invitado</em>', 'El pase lleva el nombre del invitado, su familia o acompañantes, su mesa y el QR. Con tus colores y tu tipografía.',
    ['Envíos por WhatsApp uno tras otro con «Enviar a todos»', 'Ves quién lo recibió y quién lo abrió', 'También se imprimen, varios por hoja, para entregar en mano', 'Con las invitaciones Deluxe, el pase aparece en la invitación al confirmar'],
    imgMesa('pase-salvia', 'Pase de entrada con QR en verde salvia', 480, 985) + imgMesa('pase-lavanda', 'Pase de entrada con QR en lavanda', 480, 985), { alt2: true, celu: true });
  const vivo = filaMesas('en-vivo', 'Tu panel', 'Todo bajo control, <em>en vivo</em>', 'Dale el link de la puerta al personal del salón o a tu organizador, y tú sigue las llegadas desde tu panel, en la computadora o en el celular.',
    ['Llegaron, se esperan, faltan y sin responder', 'Filtros y buscador por nombre o mesa', 'Excel de llegadas con la hora de cada una', 'Se actualiza solo, sin recargar'],
    imgMesa('panel-control', 'Panel con las llegadas del control de acceso en vivo', 1400, 880));
  const quienes = `<section class="seccion alt" id="para-quien"><div class="caja">${titulo('Para quién', 'Pensado para <em>todo el equipo</em>', '')}
  <div class="funciones tres">${[
    ['heart', 'Para los novios y anfitriones', 'Tú armas la lista y los pases; el día del evento te olvidas de la puerta y lo sigues desde el celular.'],
    ['user-check', 'Para wedding planners y organizadores', 'Te suman como administrador y manejas la lista, las mesas y el acceso de tus clientes desde el mismo panel.'],
    ['shield', 'Para el staff del salón', 'Recepcionistas, seguridad o promotores reciben un link: escanean y marcan llegadas sin ver nada más.'],
  ].map(([i, t, p]) => `<article class="funcion rev"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${p}</p></article>`).join('')}</div>
  <p class="centro" style="margin-top:28px"><a class="btn btn-borde" href="/profesionales">Soy profesional de eventos</a></p></div></section>`;
  const unico = `<section class="seccion" id="en-un-lugar"><div class="caja">${titulo('Todo conectado', 'De la invitación a la entrada, <em>en un solo lugar</em>', '')}
  <div class="acc-flujo rev">${[['mail', 'Invitación', 'Tus invitados reciben la invitación digital.'], ['check', 'Confirmación', 'Confirman su asistencia y sus acompañantes.'], ['mesa', 'Mesas', 'Los sientas en el plano del salón.'], ['ticket', 'Pase', 'Cada uno recibe su pase con QR.'], ['qr', 'Entrada', 'Tu equipo escanea y tú lo ves en vivo.']].map(([i, t, p], n) => `<div class="acc-paso"><span class="alb-icon">${ic(i)}</span><strong>${t}</strong><small>${p}</small></div>${n < 4 ? '<span class="acc-flecha" aria-hidden="true">→</span>' : ''}`).join('')}</div>
  <p class="centro sub-centro">Las invitaciones <a href="/precios">Deluxe</a> ya incluyen el control de acceso y el organizador de mesas, conectados con las confirmaciones. Si ya tienes tu invitación en otro lado, el organizador funciona solo.</p></div></section>`;
  const mesas = filaMesas('organizador-de-mesas', 'Incluido', 'Y el <em>organizador de mesas</em>', 'Con el mismo pago tienes el plano del salón con tu lista de invitados y «Busca tu mesa»: un QR en la entrada para que cada invitado encuentre su mesa.',
    ['Plano con mesas de todas las formas y elementos del salón', 'Arrastras a los invitados a su mesa', '«Busca tu mesa» con tu foto, tus colores y tu tipografía', 'Impresiones del plano y de las listas por mesa'],
    imgMesa('plano', 'Plano de mesas del salón', 1400, 983), { alt2: true, boton: `<p class="mes-mas"><a class="btn btn-borde" href="/organizador-de-mesas">Ver más detalles</a></p>` });
  const preg = [
    ['¿Qué es el control de acceso con QR?', '<p>Es el registro de llegada de tus invitados (check-in) con un pase digital: cada invitado tiene su QR y, en la entrada, tu equipo lo escanea con el celular para validar el pase y marcar la llegada. Tú ves en vivo quién llegó y quién falta.</p>'],
    ['¿Necesito comprar lectores o instalar una app?', '<p>No. El escáner funciona en el navegador de cualquier celular con cámara. Compartes un link con quien recibe a los invitados y listo.</p>'],
    ['¿Cuántas personas pueden controlar la entrada?', '<p>Las que necesites: el mismo link se puede abrir en varios celulares a la vez y las llegadas se sincronizan.</p>'],
    ['¿Qué pasa si un invitado no tiene su pase?', '<p>Se lo busca por nombre (también a sus acompañantes) y se marca la llegada igual. Si una familia llega en partes, se suman las llegadas de a una.</p>'],
    ['¿Y si alguien intenta entrar dos veces con el mismo pase?', '<p>El control avisa que ese pase ya se usó y muestra cuántas personas del grupo ya llegaron.</p>'],
    ['¿Sirve para acreditaciones de congresos o eventos de empresa?', '<p>Sí. Sirve como sistema de acreditación y registro de asistentes para congresos, lanzamientos, cenas corporativas y cualquier evento con lista cerrada.</p>'],
    ['¿Mi organizador o el salón pueden usarlo?', '<p>Sí. Puedes sumar hasta 3 administradores (wedding planner, organizador) desde «Permisos», y el staff del salón usa el link de la puerta, que solo deja ver la lista y marcar llegadas.</p>'],
    ['¿Cuánto cuesta?', '<p>Un <strong>pago único</strong> que incluye el control de acceso, los pases y el organizador de mesas. Lo armas y lo pruebas gratis, y pagas solo para activarlo.</p>'],
    ['¿Está incluido en las invitaciones?', '<p>Sí, en las invitaciones <strong>Deluxe</strong>: el pase aparece en la invitación cuando el invitado confirma y el control de acceso está en la administración.</p>'],
  ];
  const cta = `<section class="seccion" id="empezar" style="padding-block:clamp(40px,6vw,80px)"><div class="caja"><div class="llamada rev"><h2>Una entrada ordenada, sin filas</h2><p>Arma tu lista y tus pases en minutos y pruébalo todo gratis antes de pagar.</p><div class="fila-btn">${probarMesas('btn-claro btn-grande', 'Empezar ahora')}</div></div></div></section>`;
  P.cabFija = true;
  escribe('control-de-acceso', P, [hero, pasos, caro, puerta, pases, vivo, quienes, unico, mesas, precioMesas(), faq(E, P, preg), cta, contacto({ ...E, id: 'index' })].join('\n'));
}
paginaAcceso();

// ── Profesionales ───────────────────────────────────────────────────────
function paginaProfesionales() {
  const E = { ...GENERICO, id: 'index' };
  const P = { scripts: ['/web/js/profesionales.js'], titulo: 'Invitaciones digitales para profesionales', descripcion: 'Para wedding planners, fotógrafos y salones: panel con todos tus eventos, equipo, créditos a precio mayorista, marca blanca y dominio propio.' };
  const hero = `<section class="portada" id="inicio" style="${HEROES.profesionales}"><div class="caja portada-centro"><span class="etiqueta">Para profesionales</span><h1>Invitaciones digitales para tus clientes, con tu marca</h1><p class="lead" style="margin-inline:auto">Wedding planners, fotógrafos, salones y agencias: administra todos tus eventos en un solo panel, suma a tu equipo y entrega invitaciones que se sienten tuyas.</p><div class="fila-btn" style="justify-content:center"><a class="btn btn-claro btn-grande" href="#contacto">Quiero mi cuenta</a><a class="btn btn-borde-claro btn-grande" href="#contacto" data-nivel="Event Studio Duo">Prueba gratis</a>${/* README (ronda 145): la prueba es de Event Studio Duo */''}<a class="btn btn-borde-claro btn-grande" href="#niveles">Ver los niveles</a></div></div></section>`;
  // README (ronda 122): tres niveles (Pro, Studio y Event Studio Duo), «invitación web Deluxe Pro», Duo = invitación + álbum QR
  // (sin nombrar a Albunear), valor de reventa, funciones de Deluxe Pro y medios de pago del país en las preguntas.
  const nivel = (n, o) => `<article class="plan-card rev${o.destacado ? ' destacado' : ''}">${o.cinta ? `<span class="cinta">${o.cinta}</span>` : ''}<h3>${o.nombre || PRO[n].nombre}</h3><p class="precio">${o.tachado ? `<s class="precio-tachado">${eurTachado(o.tachado)}</s> ` : ''}${PRO[n].pase ? `${eur(PRO[n].pase)} <small style="font-size:.4em;color:var(--suave)">/ año</small>` : '<span data-precio="gratis">0 €</span>' /* README (ronda 99): en la moneda del visitante */}</p><p class="precio-s">${o.ideal}</p><ul>${o.items.map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul><a class="btn ${o.destacado ? 'btn-verde' : 'btn-borde'}" href="#contacto" data-nivel="${o.nivel || PRO[n].nombre}">${o.boton}</a></article>`;
  const duoDto = (k, suelto) => Math.round((1 - k.precio / k.creditos / suelto) * 100);
  const SUELTO_DUO = PRO.credito + ALBUM_PRO[1];
  const mejorDuo = Math.max(...PRO.studioDuo.packs.map((k) => duoDto(k, SUELTO_DUO)));
  const mejorStudio = Math.max(...PRO.studio.packs.map((k) => dto(k.precio, k.creditos)));
  const mejorPro = Math.max(...PRO.pro.packs.map((k) => dto(k.precio, k.creditos)));
  const COMUN = ['Invitación web Deluxe Pro', 'Organizador de mesas', 'Control de acceso con QR'];
  const ALBUM = ['Álbum QR Platinum Pro', 'Slideshow en vivo', 'Fotos originales y videos 4K', 'Libro de visitas'];
  const STUDIO = [`Hasta ${PRO.studio.administradores} usuarios administradores`, '<strong>Marca blanca:</strong> sin el pie de Amo Invitar; tu logo, tu texto o sin pie', 'Panel sin la marca de Amo Invitar ni links a otros productos', 'Dominio propio: invitaciones.tusalon.com (*)'];
  const niveles = `<section class="seccion" id="niveles"><div class="caja">${titulo('Niveles', 'Elige cómo <em>trabajar</em>', 'Una cuenta profesional. Dos plataformas. Tu marca. Empieza sin costo fijo y crece cuando tu volumen lo pida.')}
  <div class="planes tres">${nivel('pro', { ideal: 'Ideal para fotógrafos y organizadores independientes. Sin costo fijo.', boton: 'Empezar gratis' /* README (ronda 145) */, items: [...COMUN, `Hasta ${PRO.pro.administradores} usuarios administradores`, 'Panel con todos tus eventos', `Créditos sueltos (${eur(PRO.credito)}) o packs chicos`, 'Tu logo junto al pie de Amo Invitar', 'Tus invitaciones en amoinvitar.com/…', 'Tus clientes pueden publicar si les das acceso de administrador', '<strong>Pro Duo:</strong> suma el álbum QR con packs de 5 y 10 créditos'] })}${nivel('studio', { cinta: 'Marca blanca', ideal: 'Ideal para salones de eventos medianos y agencias.', boton: 'Prueba gratis' /* README (ronda 128) */, items: [...COMUN, ...STUDIO, `Packs exclusivos: hasta ${mejorStudio} % de descuento`, 'Tus clientes pueden publicar si les das acceso de administrador'] })}${nivel('studioDuo', { destacado: true, cinta: 'Todo en uno', nivel: 'Event Studio Duo', tachado: PRO.studioDuo.paseSinDescuento, ideal: 'Todo lo que necesitas para gestionar un evento, antes y después.', boton: 'Prueba gratis', items: [COMUN[0], ...ALBUM, COMUN[1], COMUN[2], ...STUDIO, `Packs Duo exclusivos: hasta ${mejorDuo} % de descuento`, 'Tus clientes pueden publicar si les das acceso de administrador'] })}</div>
  <p class="planes-nota" data-nota-pro><span>La prueba gratis incluye el plan Event Studio Duo, no requiere tarjeta y dura 7 días.</span> (*) Configuración del dominio sin cargo con los packs de ${PRO.studio.dominioSinCargoDesdePack} y 100 créditos, o una única vez por ${eur(PRO.studio.configuracionDominio)}. <span data-nota-pro-moneda></span> Los pases son anuales y se renuevan cada año: el de Event Studio Duo incluye Studio y el álbum QR. <span data-nota-pro-iva hidden>Precios sin IVA.</span> <span data-nota-pro-medios></span></p>
  <div class="pago-seguro"><span>${ic('lock')} Pago seguro</span><span class="pago-iconos" data-pago-iconos></span></div></div></section>`;
  // README (ronda 87): catálogo y diseño a medida para profesionales
  const catalogo = `<section class="seccion verde verde-liso catalogo-pro" id="catalogo"><div class="caja">
  <div class="titulo rev"><span class="sobre">Catálogo y diseños</span><h2><em>Diseños</em> de catálogo</h2></div>
  <div class="catalogo-texto rev"><p>No son plantillas genéricas ni hechas por IA. Cada modelo es creado por un equipo de diseñadores, cuidando cada detalle, abarcando distintos estilos y entendiendo siempre lo que los clientes más piden.</p>
  <p>Además, ofrecemos el cambio de diseños, modificando la paleta de colores y la tipografía de manera libre, para ajustar aún más cada diseño al estilo del cliente. Al no ser plantillas genéricas y poder usar una paleta y una tipografía libres, cada cambio es realizado por un diseñador de manera manual, para lograr un resultado óptimo y que refleje la identidad del nuevo diseño.</p>
  <p class="centro"><a class="btn btn-claro" href="/crear-invitacion">Ver modelos</a></p></div>
  <div class="titulo rev" style="margin-top:clamp(48px,7vw,80px)"><h2><em>Invitación</em> a medida</h2></div>
  <div class="catalogo-texto rev"><p>Cuando modificar un diseño no es suficiente o la idea requiere un concepto de diseño totalmente nuevo, podemos hacer una invitación única, creada desde cero, con el diseño personalizado que mejor se ajuste al estilo o a las ideas de tu cliente.</p>
  <ul class="ck-blanco"><li>Diseño 100 % a medida, con el estilo, los colores y la impronta de tu cliente.</li><li>Incluye todo lo del plan Deluxe.</li><li>Acompañamiento en cada detalle, de la idea a la publicación.</li></ul>
  <p class="centro"><a class="btn btn-claro" href="#contacto">Consultar el diseño a medida</a></p></div></div>
  <img class="catalogo-celulares" src="/web/img/profesionales-celulares.png" alt="Invitaciones de distintos estilos vistas en el celular" width="1302" height="543" loading="lazy"></section>`;
  const filaPack = (k, suelto, n) => `<tr><th scope="row">Pack ${k.creditos} créditos</th><td>${eur(k.precio)}</td><td>${eur(k.precio / k.creditos)}</td><td>${duoDto(k, suelto)} %</td></tr>`;
  const tabla = (n, tit, nota, suelto = PRO.credito, conSuelto = false) => `<div class="rev"><h3 class="comparar-tit" style="margin-top:0">${tit[0]}<span class="comparar-sub">${tit[1]}</span></h3><div class="comparar-caja"><table class="comparar" style="min-width:0"><thead><tr><th scope="col"><span class="sr">Pack</span></th><th scope="col">Precio</th><th scope="col">Por crédito</th><th scope="col">Descuento</th></tr></thead><tbody>${conSuelto ? `<tr><th scope="row">Crédito suelto</th><td>${eur(suelto)}</td><td>${eur(suelto)}</td><td>—</td></tr>` : ''}${PRO[n].packs.map((k) => filaPack(k, suelto, n)).join('')}</tbody></table></div>${nota ? `<p class="planes-nota" style="margin-top:12px"><small>${nota}</small></p>` : ''}</div>`;
  // README (ronda 123): una sola sección de créditos (invitación y Duo) con las cuatro tablas seguidas
  const creditos = `<section class="seccion alt" id="creditos"><div class="caja">${titulo('Créditos', 'Un crédito, una <em>Invitación</em>', `<strong class="titulo-o">O un crédito, una invitación + un álbum QR.</strong></p><p>Cada crédito publica nuestra invitación más completa, la Deluxe Pro de cualquier modelo y tipo de evento, o si eliges Duo, cada crédito publica la invitación Deluxe Pro y el álbum QR Platinum Pro, con un solo panel de administración. <span data-nota-pro-iva hidden>Precios sin IVA.</span>`)}
  <div class="packs-dos">${tabla('pro', ['Pro', 'No requiere pase anual'], '', PRO.credito, true)}${tabla('studio', ['Studio', 'Requiere pase anual activo'], `Packs exclusivos para cuentas Studio con el pase al día (${eur(PRO.studio.pase)} al año). Los packs de ${PRO.studio.dominioSinCargoDesdePack} y 100 créditos incluyen la configuración del dominio propio sin cargo.`)}</div>
  <div class="packs-dos packs-sigue">${tabla('duo', ['Pro Duo', 'No requiere pase anual'], `Packs de 5 y 10 créditos Duo, sin costo fijo. Descuento calculado sobre ${eur(SUELTO_DUO)} (invitación + álbum por separado).`, SUELTO_DUO)}${tabla('studioDuo', ['Event Studio Duo', 'Requiere pase anual activo'], `Packs exclusivos con el pase Event Studio Duo al día (${eur(PRO.studioDuo.pase)} al año en lugar de ${eur(PRO.studioDuo.paseSinDescuento)}: los dos pases anuales con descuento). Los packs de ${PRO.studio.dominioSinCargoDesdePack} y 100 créditos incluyen la configuración del dominio propio sin cargo.`, SUELTO_DUO)}</div>
  <div class="aparte rev">${ic('clock')}<div><h3>Vencimiento de los créditos</h3><p>Los créditos <strong>vencen a los 12 meses</strong> de la compra si no se usan. Si renuevas tu pase anual <strong>Studio</strong> o <strong>Event Studio Duo</strong> antes de que venzan, los que no usaste se acumulan para el año siguiente.</p></div></div>
  <div class="aparte rev">${ic('tag')}<div><h3>Lo que se contrata aparte</h3><p>El crédito no incluye el <strong>diseño a medida</strong> (en ninguna de sus variantes), el <strong>cambio de diseño</strong>, los <strong>idiomas adicionales</strong> ni los <strong>complementos pagos</strong> de la invitación. Si tus clientes los necesitan, escríbenos y los contratamos juntos.</p><a class="btn btn-borde" href="#contacto" data-nivel="Consulta">Consultar un diseño o un complemento</a></div></div></div></section>`;
  // Valor de reventa: lo que paga el profesional por crédito frente al precio de venta al público (sin IVA)
  const margen = (costo, pvp) => Math.round((pvp / costo - 1) * 100);
  const mejorPorCredito = (n) => Math.min(...PRO[n].packs.map((k) => k.precio / k.creditos));
  const reventa = `<section class="seccion" id="reventa"><div class="caja">${titulo('Valor de reventa', 'Cada crédito se paga <em>Solo</em>', 'Sumas la invitación (y el álbum) a tu paquete y lo facturas a tu cliente como parte de tu servicio.')}
  <div class="reventa rev">${[
    ['Invitación', 'Pro', mejorPorCredito('pro'), PVP_PRO.invitacion],
    ['Invitación', 'Studio', mejorPorCredito('studio'), PVP_PRO.invitacion],
    ['Invitación + álbum QR', 'Pro Duo', mejorPorCredito('duo'), PVP_PRO.invitacion + PVP_PRO.album],
    ['Invitación + álbum QR', 'Event Studio Duo', mejorPorCredito('studioDuo'), PVP_PRO.invitacion + PVP_PRO.album],
  ].map(([q, n, costo, pvp]) => `<article class="reventa-card"><span class="sobre">${q} · ${n}</span><p class="reventa-num">+${margen(costo, pvp)} %</p><p>Te cuesta desde <strong>${eur(costo)}</strong> por crédito y su precio de venta al público es de <strong>${eur(pvp)}</strong>.</p></article>`).join('')}</div>
  <p class="planes-nota" style="margin-top:14px"><small>Margen calculado con el mejor precio por crédito de cada nivel y el precio de venta al público sin IVA. <span data-nota-pro-iva hidden>Precios sin IVA.</span></small></p></div></section>`;
  // El álbum QR (Duo), sin nombrar la plataforma
  const album = `<section class="seccion verde verde-liso" id="album-qr"><div class="caja">${titulo('Álbum QR', 'Las <em>Fotos</em> que nadie más puede tomar', 'Con Duo, cada evento suma un álbum colaborativo: los invitados escanean un QR y suben sus fotos y videos al instante, sin descargar ninguna app.')}
  <div class="funciones tres">${[
    ['qr', 'QR listo para imprimir', 'Tarjetas con el diseño del evento para las mesas, la entrada o la barra.'],
    ['image', 'Fotos originales y videos 4K', 'Cada foto en su calidad original y videos de hasta 4K, sin límite de cantidad.'],
    ['sparkles', 'Slideshow en vivo', 'Las fotos de los invitados se proyectan en vivo en las pantallas del salón.'],
    ['mensaje', 'Libro de visitas', 'Los invitados dejan sus mensajes junto a las fotos (y, en Platinum, también de voz).'],
    ['shield', 'Moderación', 'Aprueba, oculta o destaca cada foto antes de que se vea.'],
    ['send', 'Descarga en ZIP', 'Todas las fotos y videos del evento en un solo archivo.'],
  ].map(([i, t, p]) => `<article class="funcion rev"><div class="ic">${ic(i)}</div><h3>${t}</h3><p>${p}</p></article>`).join('')}</div>
  <div class="ganchos-pro rev"><p><strong>Fotógrafos:</strong> entrega las fotos oficiales de los novios junto con el álbum colaborativo donde todos los invitados subieron sus selfies y los bloopers de la fiesta.</p><p><strong>Salones:</strong> proyecta en vivo todas las fotos de los invitados en las pantallas del salón.</p><p><strong>Wedding planners:</strong> ideal para ampliar tu paquete de propuestas y dar una imagen impecable y muy profesional frente a tus clientes.</p></div>
  <p class="centro" style="margin-top:22px"><small>Todo se administra desde el mismo panel de la invitación, con tu marca: tu cliente no sale de su panel.</small></p></div></section>`;
  const SI = true, NO = false;
  const comparar = `<section class="seccion" id="comparar"><div class="caja">${titulo('Comparativa', 'Pro, Studio <em>y</em> Event Studio Duo', '')}<div class="comparar-caja rev"><table class="comparar" style="--cols:3"><thead><tr><th scope="col"><span class="sr">Función</span></th><th scope="col">Pro</th><th scope="col">Studio</th><th scope="col" class="col-d">Event Studio Duo</th></tr></thead><tbody>
  ${[['Pase anual', '<span data-precio="gratis">0 €</span>', `${eur(PRO.studio.pase)} / año`, `${eur(PRO.studioDuo.pase)} / año`], ['Invitación web Deluxe Pro', SI, SI, SI], ['Álbum QR Platinum Pro', 'Con Pro Duo', NO, SI], ['Slideshow en vivo', 'Con Pro Duo', NO, SI], ['Usuarios administradores', `Hasta ${PRO.pro.administradores}`, `Hasta ${PRO.studio.administradores}`, `Hasta ${PRO.studioDuo.administradores}`], ['Panel con todos tus eventos', SI, SI, SI], ['Valor del crédito suelto', eur(PRO.credito), eur(PRO.credito), eur(SUELTO_DUO)], ['Packs de créditos', 'De 5 y de 10', 'De 10, 25, 50 y 100', 'De 10, 25, 50 y 100'], ['Mejor descuento por crédito', `${mejorPro} %`, `${mejorStudio} %`, `${mejorDuo} %`], ['Mejor precio por crédito', eur(mejorPorCredito('pro')), eur(mejorPorCredito('studio')), eur(mejorPorCredito('studioDuo'))], ['Pie de la invitación', 'Amo Invitar + tu logo', 'Tu logo, tu texto o sin pie', 'Tu logo, tu texto o sin pie'], ['Marca blanca', NO, SI, SI], ['Panel de tu cliente sin marca ni contacto de Amo Invitar', 'Parcial', SI, SI], ['Dominio propio (invitaciones.tusalon.com)', NO, SI, SI], ['Créditos sin usar al renovar el pase', NO, 'Pasan al año siguiente', 'Pasan al año siguiente'], ['Tus clientes publican con acceso de administrador', SI, SI, SI]].map((r) => `<tr><th scope="row">${r[0]}</th>${r.slice(1).map((v, i) => `<td${i === 2 ? ' class="col-d"' : ''}>${celda(v)}</td>`).join('')}</tr>`).join('')}
  </tbody></table></div>
  <div class="pasar-studio rev">${ic('sparkles')}<p><strong>¿Empezaste con Pro y creciste?</strong> Pasar a Studio o a Event Studio Duo es posible en cualquier momento: en tu panel vas a ver siempre lo que ganas y un botón para hacerlo.</p></div></div></section>`;
  const como = `<section class="seccion alt" id="como-trabajan"><div class="caja">${titulo('Cómo funciona', 'Tu equipo, tus <em>Clientes</em>', '')}<ol class="alb-pasos">${[['Pide tu cuenta', 'Cuéntanos sobre tu empresa o estudio y activamos tu cuenta profesional.'], ['Suma créditos', `Compra créditos sueltos o un pack, según tu nivel.`], ['Crea los eventos', 'Cada evento lo armas tú, tu equipo o tu cliente con el acceso que le des.'], ['Publica y comparte', 'Cada invitación sale con tu pie de marca, y tú sigues todos los eventos desde un tablero.']].map(([h, p], i) => `<li class="rev"><span class="paso-num">${i + 1}</span><h3>${h}</h3><p>${p}</p></li>`).join('')}</ol>
  <div class="aparte rev" style="margin-top:34px">${ic('lock')}<div><h3>Qué ve y qué no ve tu cliente</h3><p>Si le das acceso de administrador, tu cliente puede cargar su invitación y <strong>publicarla</strong>. No puede cambiar la configuración de tu cuenta ni comprar, y no ve nada de tu empresa. Su panel no muestra ninguna marca, link ni botón de contacto de Amo Invitar.</p></div></div></div></section>`;
  const preg = [
    ['¿Qué diferencia hay entre Pro y Studio?', `<p><strong>Pro</strong> no tiene costo fijo: compras créditos sueltos o packs de 5 y 10, y puedes sumar tu logo junto al pie de Amo Invitar. <strong>Studio</strong> cuesta ${eur(PRO.studio.pase)} al año e incluye marca blanca (sin el pie de Amo Invitar y con tu logo), panel con tu logo sin nuestra marca, hasta ${PRO.studio.administradores} administradores, dominio propio y packs con más descuento.</p>`],
    ['¿Qué es Duo?', `<p>Duo suma a cada evento un <strong>álbum QR Platinum Pro</strong>, conectado a la invitación y al mismo panel: los invitados suben sus fotos y videos escaneando un QR. Con <strong>Pro Duo</strong> compras packs de 5 y 10 créditos Duo sin costo fijo; con <strong>Event Studio Duo</strong> (${eur(PRO.studioDuo.pase)} al año) tienes todo lo de Studio y packs Duo de 10 a 100 créditos con más descuento.</p>`],
    ['¿Qué incluye un crédito?', `<p>Un crédito (${eur(PRO.credito)}) publica una invitación <strong>Deluxe Pro</strong> con todas las secciones y funciones que quieras, y de cualquier modelo y tipo de evento. Un crédito Duo publica además el álbum QR de ese evento.</p>`],
    ['¿Qué no incluye un crédito?', '<p>No cubre el diseño a medida (de ningún tipo), el cambio de diseño, los idiomas adicionales ni los complementos pagos de la invitación. Eso se contrata aparte: escríbenos y lo cotizamos.</p>'],
    ['¿Mi cliente puede publicar su invitación?', '<p>Sí, si le das acceso de administrador. No puede comprar ni cambiar la configuración de tu cuenta, y no ve nada de tu empresa ni de Amo Invitar.</p>'],
    ['¿Cómo funciona la marca blanca?', '<p>En Studio, el pie de la invitación no lleva la marca de Amo Invitar ni links: puedes poner tu logo y color identificativo, un texto con tu nombre, o no mostrar ningún pie. El panel para el cliente incluye tu logo y se puede personalizar el color, sin nuestra marca, contacto o acceso a nuestro sitio. Se carga una sola vez y se aplica a todos tus eventos.</p>'],
    ['¿Puedo usar mi propio dominio?', `<p>Con Studio y Event Studio Duo, sí: tus invitaciones salen desde un dominio o subdominio tuyo (por ejemplo invitaciones.tusalon.com). La configuración es sin cargo con los packs de ${PRO.studio.dominioSinCargoDesdePack} y 100 créditos, o de ${eur(PRO.studio.configuracionDominio)} por única vez.</p>`],
    ['¿Puedo pasar de Pro a Studio más adelante?', '<p>Siempre. Desde tu panel Pro verás los beneficios de Studio y de Event Studio Duo, y un botón para pasarte cuando quieras.</p>'],
    ['¿Cómo se aprueba una cuenta profesional?', '<p>Cada cuenta se revisa a mano. Se completa el formulario de esta página con el link de tu web o red social, tu rubro y una descripción de tu trabajo, y el equipo responde por email. Es parte del cuidado de los precios mayoristas.</p>'],
    ['¿Vencen los créditos?', '<p>Sí: a los 12 meses de la compra, si no se usaron. Con Studio o Event Studio Duo, si renuevas el pase anual antes de que venzan, los créditos que sobran se acumulan para el año siguiente.</p>'],
    // README (ronda 122): los medios de pago del país (los mismos de la nota de los paquetes, los pone sitio.js)
    ['¿Cómo pago?', '<p><span data-medios-faq>Con los medios de pago de tu país.</span> Si necesitas algo especial, escríbenos desde el formulario.</p>'],
    // README (ronda 180): solo en las carpetas de países de la Unión Europea (el Worker la quita en las demás: componer, src/sitio/nuevo.js)
    ['¿Los precios incluyen IVA?', '<p>No. Los precios de esta página no incluyen IVA. Si tu empresa está en España, se suma el 21 % de IVA. Si está en otro país de la Unión Europea y tiene un número de IVA intracomunitario válido (VIES), la factura va sin IVA, por inversión del sujeto pasivo; si no lo tiene, se suma el IVA de tu país.</p>', { ue: true }],
  ];
  const rubros = [['planner', 'Wedding planner / organizador de eventos'], ['fotografia', 'Fotografía o video'], ['salon', 'Salón o espacio de eventos'], ['agencia', 'Agencia'], ['otro', 'Otro']];
  const form = `<section class="seccion" id="contacto"><div class="caja contacto"><div class="rev"><span class="sobre" style="font:600 13px/1 var(--sans);letter-spacing:.28em;text-transform:uppercase;color:var(--verde);display:block;margin-bottom:12px">Pedir mi cuenta</span><h2 style="font-size:clamp(28px,4vw,42px)">Cuéntanos cómo trabajas</h2><p>Las cuentas profesionales se aprueban una por una. Con estos datos revisamos tu trabajo y te respondemos por email con los pasos para activarla.</p><div class="contacto-datos"><a href="${C.WHATSAPP}" target="_blank" rel="noopener"><span class="ic">${ic('wa')}</span>WhatsApp</a><a href="mailto:${C.EMAIL}?subject=${encodeURIComponent('Profesionales · Amo Invitar!')}"><span class="ic">${ic('mail')}</span>${C.EMAIL}</a></div></div>
  <form class="tarjeta formu rev" id="form-pro"><div class="dos"><label>Nombre y apellido<input name="nombre" required minlength="2" autocomplete="name"></label><label>Email<input name="email" type="email" required autocomplete="email"></label></div><div class="dos"><label>WhatsApp<input name="telefono" type="tel" autocomplete="tel" placeholder="Con código de país"></label><label>País<input name="pais" autocomplete="country-name"></label></div><div class="dos"><label>Empresa o estudio<input name="empresa" autocomplete="organization"></label><label>Tu rol o profesión<input name="profesion" placeholder="Ej.: fotógrafa de bodas"></label></div><label>Link de tu página web o red social<input name="web" required placeholder="https://… o @tuusuario"></label><div class="dos"><label>Rubro<select name="rubro" required><option value="">Elegir…</option>${rubros.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select></label><label>Nivel que te interesa<select name="nivel"><option value="pro">Pro · sin costo fijo</option><option value="studio">Studio · pase anual</option><option value="pro-duo">Pro Duo · invitación + álbum QR, sin costo fijo</option><option value="studio-duo">Event Studio Duo · pase anual</option></select></label></div><label>Describe tu trabajo y cuántos eventos haces al año<textarea name="descripcion" rows="5" required minlength="30" placeholder="A qué te dedicas, qué tipo de eventos organizas o fotografías, cómo trabajas con tus clientes…"></textarea></label><label class="acepto"><input type="checkbox" name="privacidad" value="si" required><span>Acepto la <a href="/info/politica-de-privacidad">política de privacidad</a>.</span></label><button class="btn btn-verde btn-grande" type="submit">Enviar solicitud</button><p class="contacto-estado" data-contacto-estado></p></form></div></section>`;
  // README (ronda 185): el evento entero en un solo lugar: invitación, confirmaciones, mesas, «Busca tu mesa», pases y control de acceso
  const etapas = `<section class="seccion alt" id="todo-el-evento"><div class="caja">${titulo('Organizador de mesas y control de acceso', 'Todo el evento, en un solo <em>lugar</em>', 'Cada invitación Deluxe Pro trae el organizador de mesas y el control de acceso con QR, conectados con las confirmaciones. Tus clientes y tu equipo trabajan sobre la misma lista, de la invitación a la puerta.')}
  <div class="acc-flujo rev">${[['mail', 'Invitación', 'Diseñada a medida o de catálogo, con tu marca.'], ['check', 'Confirmaciones', 'Llegan solas a la lista de invitados.'], ['mesa', 'Mesas', 'El plano del salón, con cada invitado en su lugar.'], ['qr', 'Busca tu mesa', 'Un QR en la entrada para que cada uno encuentre su mesa.'], ['ticket', 'Pases', 'Un pase con QR para cada invitado.'], ['shield', 'Control de acceso', 'Tu staff escanea en la puerta; tú lo ves en vivo.']].map(([i, t, p], n, a) => `<div class="acc-paso"><span class="alb-icon">${ic(i)}</span><strong>${t}</strong><small>${p}</small></div>${n < a.length - 1 ? '<span class="acc-flecha" aria-hidden="true">→</span>' : ''}`).join('')}</div>
  <div class="mes-fila" style="margin-top:clamp(30px,5vw,56px)"><div class="mes-fila-txt rev"><ul class="mom-lista">${['Sin sistemas de acreditación caros ni equipos para alquilar: el celular de tu staff es el escáner', 'Tú y tu equipo como administradores de cada evento, con los permisos que elijas', 'El salón recibe solo el link de la puerta: ve la lista y marca llegadas, nada más', 'Impresiones del plano, listas por mesa, carteles y pases para entregar en mano', 'También se vende solo, para eventos sin invitación digital'].map((t) => `<li>${ic('check')}<span>${t}</span></li>`).join('')}</ul>
  <p class="fila-btn" style="margin-top:20px"><a class="btn btn-borde" href="/organizador-de-mesas">Organizador de mesas</a><a class="btn btn-borde" href="/control-de-acceso">Control de acceso</a></p></div>
  <div class="mes-fila-img rev celu"><img src="/web/img/mesas/escaner.webp" alt="Control de acceso con escáner de QR en el celular" loading="lazy" width="480" height="985"><img src="/web/img/mesas/busca-noche.webp" alt="Busca tu mesa en azul noche" loading="lazy" width="480" height="985"></div></div></div></section>`;
  escribe('profesionales', P, [hero, niveles, creditos, reventa, album, etapas, funciones({ ...E, tuEvento: 'cada evento' }, { pro: true }), catalogo, comparar, como, faq(E, P, preg), form].join('\n'));
}
paginaProfesionales();

// ── README (ronda 43): ficha de cada modelo (/invitacion-<modelo>) y catálogo (/disenos) ──
// El texto propio de cada modelo está en scripts/sitio/modelos-fichas.json. La demo de cada evento se ve en el idioma y
// con los lugares del país de quien la mira.
{
  const FICHAS = JSON.parse(readFileSync(join(dirname(fileURLToPath(import.meta.url)), 'modelos-fichas.json'), 'utf8'));
  const PUB = join(RAIZ, '..');
  const NOMBRE_EV = { boda: 'Boda', 15: '15 años', bautismo: 'Bautismo', comunion: 'Comunión', cumple: 'Cumpleaños', infantil: 'Cumpleaños infantil', graduacion: 'Graduación', babyshower: 'Baby shower', revelacion: 'Revelación de género', navidad: 'Navidad' };
  // README (ronda 46): «Personalizar» va a crear invitación con el modelo ya elegido (abre el cuadro de nombres y fecha)
  const SLUG_EV_CREAR = { boda: 'boda', 15: '15-anos', bautismo: 'bautismo', comunion: 'comunion', cumple: 'cumpleanos', infantil: 'infantil', graduacion: 'graduacion', babyshower: 'baby-shower', revelacion: 'baby-shower', navidad: 'navidad' };
  const PAGINA_EV = { boda: 'bodas', 15: 'mis15', bautismo: 'bautismo', comunion: 'comunion', cumple: 'cumple', infantil: 'cumple', graduacion: 'graduacion', babyshower: 'baby-shower', revelacion: 'baby-shower', navidad: 'eventos' };
  const lista = MODELOS.filter((m) => FICHAS[m.id] && !m.simple && !m.std);
  const imgDe = (m, ev) => [`modelos/${m.id}/tienda-${ev}.jpg`, `modelos/${m.id}/miniatura.jpg`].find((f) => existsSync(join(PUB, f)));
  const miniatura = (m) => imgDe(m, 'boda') || imgDe(m, m.eventos[0]) || m.eventos.map((e) => imgDe(m, e)).find(Boolean);
  const tarjetaModelo = (m) => `<a class="evento-card rev" href="/invitacion-${m.id}"><img src="/${miniatura(m)}" alt="${esc(m.nombre)}" loading="lazy" width="560" height="420"><div><h3>${esc(m.nombre)}</h3><p>${esc(FICHAS[m.id].estilo)} ${ic('flecha')}</p></div></a>`;
  const GEN = { ...GENERICO, id: 'otros' };
  for (const m of lista) {
    const f = FICHAS[m.id];
    const P = { titulo: `Invitación digital ${m.nombre} · ${f.estilo}`, tituloPartes: ['Invitación digital', m.nombre, f.estilo], descripcion: f.texto, evento: null };
    const cards = m.eventos.map((ev) => {
      const nom = m.nombres?.[ev] && m.nombres[ev] !== m.nombre ? ` · ${esc(m.nombres[ev])}` : '';
      const demo = `/demo/${m.id}?evento=${ev}&paquete=deluxe`;
      const img = imgDe(m, ev) || miniatura(m);
      return `<article class="mf-card rev"><img src="/${img}" alt="${esc(m.nombre)}" loading="lazy" width="560" height="420"><div class="mf-txt"><h3><a href="/${PAGINA_EV[ev] || 'eventos'}">${esc(NOMBRE_EV[ev] || ev)}</a>${nom}</h3><div class="fila-btn"><a class="btn btn-borde" href="${demo}" data-video="${demo}">${ic('play')} Ver demo</a><a class="btn btn-verde" href="/crear-invitacion-para-${SLUG_EV_CREAR[ev] || ev}?modelo=${m.id}">Personalizar</a></div></div></article>`;
    }).join('');
    const otros = lista.filter((x) => x !== m && x.eventos.some((e) => m.eventos.includes(e))).slice(0, 6);
    escribe(`invitacion-${m.id}`, P, [
      cabeceraSimple('Modelo de invitación', `Invitación digital <em>${esc(m.nombre)}</em>`, esc(f.texto)),
      `<section class="seccion" id="eventos-del-modelo"><div class="caja">${titulo('', 'Elige tu <em>evento</em>', 'Mira la demo con los textos y lugares de tu país, y personalízala en minutos. Pagas solo al publicar.')}<div class="mf-grid">${cards}</div></div></section>`,
      confianza(), funciones(GEN), comoFunciona(GEN, false),
      `<section class="seccion alt" id="otros-modelos"><div class="caja">${titulo('Más diseños', 'Otros <em>modelos</em>', '')}<div class="eventos">${otros.map(tarjetaModelo).join('')}</div><p class="centro" style="margin-top:28px"><a class="btn btn-verde" href="/disenos">Ver todos los modelos</a></p></div></section>`,
      llamada(GEN), contacto(GEN),
    ].join('\n'));
  }
  const P = { titulo: 'Modelos de invitaciones digitales', descripcion: 'Todos los modelos de invitaciones digitales para bodas, 15 años, bautismos, comuniones, cumpleaños y más. Mira cada demo y personalízala.', cabFija: true };
  escribe('disenos', P, [
    cabeceraSimple('Catálogo', 'Modelos de <em>invitaciones</em>', 'Cada modelo se adapta a distintos eventos. Entra en el que te guste para ver sus demos y personalizarlo.'),
    `<section class="seccion" id="modelos"><div class="caja"><div class="eventos">${lista.map(tarjetaModelo).join('')}</div></div></section>`,
    llamada(GEN), contacto(GEN),
  ].join('\n'));
}

// ── README (ronda 43): artículos «Ideas» (solo en español: scripts/sitio/ideas.mjs) ──
{
  const GEN = { ...GENERICO, id: 'otros' };
  const SLUG_EV = { boda: 'bodas', 15: 'mis15', bautismo: 'bautismo' };
  for (const a of IDEAS) {
    const P = { titulo: a.titulo, descripcion: a.descripcion, cabFija: true }; // README (ronda 100): ya en todos los idiomas
    const otras = IDEAS.filter((x) => x !== a).map((x) => `<li><a href="/ideas/${x.slug}">${esc(x.h1)}</a></li>`).join('');
    escribe(`ideas/${a.slug}`, P, [
      cabeceraSimple('Ideas', esc(a.h1), esc(a.lead)),
      `<section class="seccion"><div class="caja"><article class="legal-txt ideas-txt">${a.cuerpo}
<p class="fila-btn">${a.botones || `<a class="btn btn-verde" href="/crear-invitacion">Crear mi invitación</a><a class="btn btn-borde" href="/${SLUG_EV[a.evento] || ''}">Ver modelos</a>`}</p>
<h2>Más ideas</h2><ul>${otras}</ul></article></div></section>`,
      llamada(GEN),
    ].join('\n'));
  }
  const P = { titulo: 'Ideas y frases para invitaciones', descripcion: 'Frases para invitaciones de boda, 15 años y bautismo, qué poner en una invitación, Save The Date, álbum QR, mesas y control de acceso.', cabFija: true };
  escribe('ideas', P, [
    cabeceraSimple('Ideas', 'Ideas y frases para tu <em>invitación</em>', 'Textos, consejos y tiempos para armar una invitación que todos quieran abrir.'),
    `<section class="seccion"><div class="caja"><div class="ideas-lista">${IDEAS.map((a) => `<a class="ideas-item rev" href="/ideas/${a.slug}"><h2>${esc(a.h1)}</h2><p>${esc(a.lead)}</p><span>Leer ${ic('flecha')}</span></a>`).join('')}</div></div></section>`,
    llamada(GEN),
  ].join('\n'));
}

// README (ronda 36): «Entrar» y «Mis invitaciones» llevan la misma barra superior que la web (entre marcadores)
for (const f of ['public/entrar/index.html', 'public/mi-cuenta/index.html']) {
  const ruta = join(RAIZ, '..', '..', f);
  let h = readFileSync(ruta, 'utf8');
  // README (ronda 43): en la cuenta, el botón del país arranca con el globo; sitio.js pone el país elegido
  const bloque = `<!--cab-->${sprite()}${cabecera({ slug: 'cuenta' }).replace('{{BANDERA}}', 'globo').replace('{{MONEDA}}', '')}<!--/cab-->`;
  h = h.replace(/<!--cab-->[\s\S]*?<!--\/cab-->/, bloque);
  writeFileSync(ruta, h);
}

// ── Páginas legales (README ronda 37): el texto vive en scripts/sitio/legales/*.html ──
const LEGALES = [
  ['aviso-legal', 'Aviso legal', 'Quién está detrás de Amo Invitar! y las condiciones para usar la web.'],
  ['politica-de-privacidad', 'Política de privacidad', 'Qué datos tratamos, para qué, con quién los compartimos y cuáles son tus derechos.'],
  ['politica-de-cookies', 'Política de cookies', 'Qué cookies usamos y cómo puedes decidir sobre ellas.'],
  ['terminos-y-condiciones', 'Términos y condiciones', 'Las condiciones de contratación de nuestros servicios.'],
  ['politica-de-devoluciones', 'Política de devoluciones y reembolsos', 'Cuándo puedes cancelar un pedido y recuperar tu dinero.'],
  ['rgpd', 'Tus derechos (RGPD)', 'Cómo ejercer tus derechos sobre tus datos personales.'],
  // README (ronda 181): anexo de los Términos para las cuentas profesionales con marca propia (art. 28 RGPD)
  ['encargo-de-tratamiento', 'Acuerdo de encargo de tratamiento (anexo)', 'El acuerdo para las cuentas profesionales sobre cómo tratamos los datos de sus clientes e invitados (art. 28 RGPD).'],
];
// README (ronda 46): también en los otros idiomas, si existe scripts/sitio/legales/<idioma>/<página>.html (títulos y textos
// fijos en legales/<idioma>/textos.json). Llevan el aviso de que, ante cualquier diferencia, vale la versión en español.
const DIR_LEG = join(dirname(fileURLToPath(import.meta.url)), 'legales');
const legalHtml = (slug, titulo, sub, cuerpo, T) => `<section class="cabecera-simple"><div class="caja"><span class="etiqueta">${T.etiqueta}</span><h1>${titulo}</h1><p class="lead">${sub}</p></div></section>
<section class="seccion"><div class="caja"><article class="legal-txt"><p class="legal-fecha">${T.actualizado} ${slug === 'terminos-y-condiciones' ? T.fecha6 : slug === 'politica-de-privacidad' ? (T.fechaPriv || T.fecha10) : slug === 'rgpd' || slug === 'encargo-de-tratamiento' ? (T.fechaRgpd || T.fecha10) : T.fecha10}</p>${T.prevalece ? `\n<p class="legal-aviso"><em>${T.prevalece}</em></p>` : ''}
${cuerpo}
<p class="legal-otros">${T.otros} ${LEGALES.map(([s2]) => `<a href="/info/${s2}">${T.corto[s2]}</a>`).join(' · ')}</p></article></div></section>`;
const T_ES = { etiqueta: 'Información legal', actualizado: 'Última actualización:', fecha6: '16 de diciembre de 2026', fecha10: '10 de noviembre de 2026', fechaPriv: '16 de diciembre de 2026', fechaRgpd: '16 de diciembre de 2026', otros: 'Otros textos legales:',
  corto: { 'aviso-legal': 'Aviso legal', 'politica-de-privacidad': 'Privacidad', 'politica-de-cookies': 'Cookies', 'terminos-y-condiciones': 'Términos', 'politica-de-devoluciones': 'Devoluciones', rgpd: 'RGPD', 'encargo-de-tratamiento': 'Encargo de tratamiento' } };
for (const [slug, titulo, sub] of LEGALES) {
  const cuerpo = readFileSync(join(DIR_LEG, slug + '.html'), 'utf8');
  const P = { titulo, descripcion: sub, noindex: true };
  escribe('info/' + slug, P, legalHtml(slug, titulo, sub, cuerpo, T_ES));
  for (const c of IDIOMAS) {
    const l = ARCHIVO[c], f = join(DIR_LEG, l, slug + '.html'), ft = join(DIR_LEG, l, 'textos.json');
    if (!existsSync(f) || !existsSync(ft)) continue;
    const T = JSON.parse(readFileSync(ft, 'utf8'));
    const [ti, su] = T.paginas[slug];
    const conv = (t) => (c === 'pt-pt' ? aPortugal(t) : c === 'en-gb' ? aBritanico(t) : t);
    const P2 = { titulo: conv(ti), descripcion: conv(su), noindex: true, slug: 'info/' + slug, cabFija: true };
    let x = traducir(prefijar(pagina(P2, conv(legalHtml(slug, ti, su, readFileSync(f, 'utf8'), T)))), MAPAS[c], LANG[c] || c);
    x = x.split('https://wa.me/message/57HQCKAMGELDG1').join(`https://wa.me/34621326549?text=${encodeURIComponent(WA_MSJ[l] || WA_MSJ.en)}`);
    x = x.replace(/<li data-solo-es>[\s\S]*?<\/li>/g, '').replace(/<a [^>]*data-solo-es[^>]*>[\s\S]*?<\/a>/g, '').replace('data-clave="es"', `data-clave="${c}"`).replace(/href="\/info\//g, 'href="{{R}}/info/');
    const dest = join(RAIZ, 't', c, 'info', slug + '.html');
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, x);
  }
}
// README (ronda 47): en las legales, en lugar del país y la moneda, solo el idioma (cada uno lleva a la misma página en ese idioma)
{
  const IDI = [['es', 'Español', ''], ['en', 'English', '/en'], ['pt', 'Português', '/br'], ['fr', 'Français', '/fr'], ['it', 'Italiano', '/it'], ['de', 'Deutsch', '/de'], ['nl', 'Nederlands', '/nl']];
  for (const c of ['es', ...IDIOMAS]) {
    const dir = join(RAIZ, 't', c, 'info');
    if (!existsSync(dir)) continue;
    const l = c === 'es' ? 'es' : ARCHIVO[c];
    for (const f of readdirSync(dir).filter((x) => x.endsWith('.html'))) {
      const slug = f.replace(/\.html$/, '');
      const actual = IDI.find((x) => x[0] === l) || IDI[0];
      const menu = `<details class="moneda idioma-legal"><summary class="moneda-boton" aria-label="Idioma · Language">${ic('globe')}<span>${actual[1]}</span>${ic('chevron')}</summary><div class="moneda-lista" role="menu">${
        IDI.filter((x) => x[0] === 'es' || existsSync(join(DIR_LEG, x[0], slug + '.html'))).map((x) => `<a role="menuitemradio" aria-checked="${x[0] === l}" href="${x[2]}/info/${slug}" lang="${x[0]}">${x[1]}</a>`).join('')}</div></details>`;
      const h = readFileSync(join(dir, f), 'utf8');
      const n = h.replace(/<div class="moneda" data-moneda>[\s\S]*?<div class="moneda-lista"[^>]*><\/div><\/div>/, () => menu);
      if (n !== h) writeFileSync(join(dir, f), n);
    }
  }
}

// ── README (ronda 44): Sweet 16 (Estados Unidos y Canadá, en inglés): la página de 15 años dicha como allá ──
// Sale de la de 15 años en inglés; la de 15 años sigue igual en todos lados. Solo existe en las versiones en inglés (en).
const SOLO_EN = new Set(['sweet16']);
{
  const f = join(RAIZ, 't', 'en', 'mis15.html');
  const h = readFileSync(f, 'utf8');
  const i0 = h.indexOf('<main'), i1 = h.indexOf('</main>');
  const S16 = (t) => t.replace(/quinceañera (invitations?|invitation)/gi, (m, x) => `Sweet 16 ${x}`).replace(/\b([Yy])our quince\b/g, '$1our Sweet 16')
    .replace(/(>|")Quinceañera(<|")/g, '$1Sweet 16$2').replace(/\b15th birthday\b/g, '16th birthday').replace(/\bquince\b/g, 'Sweet 16');
  let cab = h.slice(0, i0).replace(/(<title>|content="|"name":"|"description":")([^<"]*)/g, (m, a, t) => a + S16(t));
  let main = S16(h.slice(i0, i1)).replace(/evento=15(&amp;|&)/g, 'evento=15$1sweet16=1$1').replace(/data-evento="15"/g, 'data-evento="15" data-sweet16="1"');
  cab = cab.replace(/data-evento="15"/, 'data-evento="15" data-sweet16="1"');
  main = main.split(HEROES[15]).join(HEROES.sweet16); // README (ronda 45): su propia portada
  cab = cab.replace(/<a href="\{\{R\}\}\/sweet16">/g, '<a href="{{R}}/sweet16" aria-current="page">').replace(/(\/mis15") aria-current="page"/g, '$1'); cab = cab.replace('/web/img/og/mis15.jpg', '/web/img/og/sweet16.jpg'); // README (ronda 50)
  writeFileSync(join(RAIZ, 't', 'en', 'sweet16.html'), cab + main + h.slice(i1));
  PAGINAS.push('sweet16');
}

console.log('Páginas generadas:', PAGINAS.join(', '), `· ${CLAVES.length} versiones de texto (${CLAVES.join(', ')}) · ${SEDES.length} carpetas`);

// README (ronda 42) · Sitemap y robots: todas las páginas de cada carpeta de país (los hreflang van en cada página, los pone el Worker).
// Las legales (/info/…) no van: son las mismas para todos y quedan con noindex.
{
  const hoy = new Date().toISOString().slice(0, 10);
  const indexables = PAGINAS.filter((x) => !x.startsWith('info/'));
  const urls = SEDES.flatMap((sd) => indexables.filter((x) => (!SOLO_ES.has(x) || sd.clave.startsWith('es')) && (!SOLO_EN.has(x) || sd.clave === 'en')).map((x) => `${C.SITIO}${sd.carpeta}/${x === 'index' ? '' : slugDe(sd, x)}`)); // README (ronda 160): nombre en el idioma de la carpeta
  writeFileSync(join(RAIZ, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map((u) => `  <url><loc>${u}</loc><lastmod>${hoy}</lastmod></url>`).join('\n')}\n</urlset>\n`);
  // Lo que no tiene que salir en Google: la app (panel, cuenta, tienda, api), las invitaciones de los clientes y las legales.
  // Las demos sí se pueden rastrear (se ven en las páginas), pero no se listan.
  const fuera = ['/api/', '/panel/', '/mi-cuenta', '/entrar', '/tienda', '/empresa/', '/admin', '/acceso/', '/vista/', '/mesa/', '/puerta/', '/factura/', '/recuerdo/',
    '/boda/', '/15/', '/evento/', '/info/', '/email/', '/sitio/', ...SEDES.filter((x) => x.carpeta).flatMap((x) => [`${x.carpeta}/email/`, `${x.carpeta}/info/`])];
  writeFileSync(join(RAIZ, 'robots.txt'), `# Generado por scripts/sitio/construir.mjs (README ronda 42)\nUser-agent: *\n${fuera.map((x) => `Disallow: ${x}`).join('\n')}\n\nUser-agent: facebookexternalhit\nAllow: /\n\nUser-agent: Twitterbot\nAllow: /\n\nSitemap: ${C.SITIO}/sitemap.xml\n`);
  console.log('Sitemap:', urls.length, 'direcciones');
}

// README (ronda 42/43): la lista del selector de país (alfabética) sale de src/sitio/variantes.js: [código, nombre, moneda, carpeta, clave de texto]
{
  const f = join(dirname(fileURLToPath(import.meta.url)), '../../public/sitio/web/js/sitio.js');
  const js = readFileSync(f, 'utf8');
  // README (ronda 44): [código, nombre, moneda, carpeta, clave, idioma, principal]. Internacional al final; cada país una vez
  // en la lista (su idioma principal) y sus otros idiomas como botones debajo
  const IDIOMA = { es: 'Español', en: 'English', fr: 'Français', de: 'Deutsch', it: 'Italiano', nl: 'Nederlands', pt: 'Português' };
  const filas = SEDES.map((x) => [x.pais, x.pais ? PAISES.find((p) => p[0] === x.pais)[1] : 'Internacional', x.moneda, x.carpeta, x.clave, IDIOMA[x.clave.split('-')[0]], x.carpeta.split('/').length > 2 || x.carpeta === '/en' ? 0 : 1])
    .sort((a, b) => (!a[0] !== !b[0] ? (!a[0] ? 1 : -1) : a[1].localeCompare(b[1], 'es') || b[6] - a[6]));
  const lista = '  var LISTA_PAISES = ' + JSON.stringify(filas).replace(/\],\[/g, '], [').replace(/"/g, "'") + ';';
  const n = js.replace(/  var LISTA_PAISES = \[[\s\S]*?\]\];/, () => lista);
  if (n !== js) writeFileSync(f, n);
  // README (ronda 46): la misma lista para el selector del panel
  const sel = join(dirname(fileURLToPath(import.meta.url)), '../../public/comun/js/selector-pais.js');
  writeFileSync(sel, readFileSync(sel, 'utf8').replace(/var LISTA = \[[\s\S]*?\];/, () => `var LISTA = ${JSON.stringify(filas)};`));
}

// README (ronda 40/42): el mismo conversor, para el navegador (public/comun/js/regional.js): textos que arma el JavaScript,
// el panel y la cuenta. En la web convierte también boda → casamiento/matrimonio; en el panel, no.
{
  const aqui = dirname(fileURLToPath(import.meta.url));
  const fuente = readFileSync(join(aqui, 'variantes.mjs'), 'utf8').replace(/^import .*\n/m, '').replace(/export (const|function)/g, '$1');
  const jsFuente = JSON.parse(readFileSync(join(aqui, 'i18n/js-fuente.json'), 'utf8'));
  const DICT = {};
  for (const l of IDIOMAS) {
    const archivo = join(aqui, `i18n/js-${ARCHIVO[l]}.json`);
    if (!existsSync(archivo)) continue;
    const tr = JSON.parse(readFileSync(archivo, 'utf8'));
    DICT[l] = {}; for (const [i, v] of Object.entries(tr)) if (jsFuente[i] && v) DICT[l][jsFuente[i].trim()] = (l === 'pt-pt' ? aPortugal(v) : l === 'en-gb' ? aBritanico(v) : v).replace(/^\s+|\s+$/g, '');
  }
  // Comienzos de frase que el JavaScript completa (desde 29 €, Ver ejemplos de bodas…): [es, en, pt, fr, it, de, nl]
  const PREF = [['desde ', 'from ', 'a partir de ', 'à partir de ', 'da ', 'ab ', 'vanaf '],
    ['Ver ejemplos de ', 'See examples of ', 'Ver exemplos de ', 'Voir des exemples : ', 'Vedi esempi: ', 'Beispiele: ', 'Voorbeelden: '],
    ['Ver diseño ', 'See design ', 'Ver design ', 'Voir le design ', 'Vedi il design ', 'Design ansehen: ', 'Bekijk ontwerp '],
    ['Personalizar ', 'Customize ', 'Personalizar ', 'Personnaliser ', 'Personalizza ', 'Anpassen: ', 'Personaliseer '],
    ['Ver más funciones (', 'Show more features (', 'Ver mais funções (', 'Voir plus de fonctions (', 'Mostra altre funzioni (', 'Weitere Funktionen (', 'Meer functies ('],
    ['Puedes pagar con ', 'You can pay with ', 'Você pode pagar com ', 'Vous pouvez payer par ', 'Puoi pagare con ', 'Sie können bezahlen mit ', 'Je kunt betalen met '],
    ['Podés pagar con ', 'You can pay with ', 'Você pode pagar com ', 'Vous pouvez payer par ', 'Puoi pagare con ', 'Sie können bezahlen mit ', 'Je kunt betalen met ']];
  const COL = { en: 1, 'en-gb': 1, 'pt-br': 2, 'pt-pt': 2, fr: 3, it: 4, de: 5, nl: 6 };
  // README (ronda 45): reglas para frases con una parte variable (ver porRegla en regional.js)
  const REGLAS = [["^Prender (.+)$", {"en": "Turn on {1}", "pt": "Ligar {1}", "fr": "Activer {1}", "it": "Attiva {1}", "de": "{1} einschalten", "nl": "{1} aanzetten", "en-gb": "Turn on {1}", "pt-br": "Ligar {1}", "pt-pt": "Ligar {1}"}], ["^Apagar (.+)$", {"en": "Turn off {1}", "pt": "Desligar {1}", "fr": "Désactiver {1}", "it": "Disattiva {1}", "de": "{1} ausschalten", "nl": "{1} uitzetten", "en-gb": "Turn off {1}", "pt-br": "Desligar {1}", "pt-pt": "Desligar {1}"}], ["^Paso (\\d+) de (\\d+)$", {"en": "Step {1} of {2}", "pt": "Passo {1} de {2}", "fr": "Étape {1} sur {2}", "it": "Passo {1} di {2}", "de": "Schritt {1} von {2}", "nl": "Stap {1} van {2}", "en-gb": "Step {1} of {2}", "pt-br": "Passo {1} de {2}", "pt-pt": "Passo {1} de {2}"}], ["^Paso (\\d+)$", {"en": "Step {1}", "pt": "Passo {1}", "fr": "Étape {1}", "it": "Passo {1}", "de": "Schritt {1}", "nl": "Stap {1}", "en-gb": "Step {1}", "pt-br": "Passo {1}", "pt-pt": "Passo {1}"}], ["^Agregar \\((\\d+\\/\\d+)\\)$", {"en": "Add ({1})", "pt": "Adicionar ({1})", "fr": "Ajouter ({1})", "it": "Aggiungi ({1})", "de": "Hinzufügen ({1})", "nl": "Toevoegen ({1})", "en-gb": "Add ({1})", "pt-br": "Adicionar ({1})", "pt-pt": "Adicionar ({1})"}], ["^＋ Agregar (.+)$", {"en": "＋ Add {1}", "pt": "＋ Adicionar {1}", "fr": "＋ Ajouter {1}", "it": "＋ Aggiungi {1}", "de": "＋ {1} hinzufügen", "nl": "＋ {1} toevoegen", "en-gb": "＋ Add {1}", "pt-br": "＋ Adicionar {1}", "pt-pt": "＋ Adicionar {1}"}], ["^Cargar foto (\\d+)$", {"en": "Upload photo {1}", "pt": "Carregar foto {1}", "fr": "Ajouter la photo {1}", "it": "Carica foto {1}", "de": "Foto {1} hochladen", "nl": "Foto {1} uploaden", "en-gb": "Upload photo {1}", "pt-br": "Carregar foto {1}", "pt-pt": "Carregar foto {1}"}], ["^Todos reciben: (.+)$", {"en": "Everyone gets: {1}", "pt": "Todos recebem: {1}", "fr": "Tous reçoivent : {1}", "it": "Tutti ricevono: {1}", "de": "Alle bekommen: {1}", "nl": "Iedereen krijgt: {1}", "en-gb": "Everyone gets: {1}", "pt-br": "Todos recebem: {1}", "pt-pt": "Todos recebem: {1}"}], ["^Pedir un mensaje para (.+)$", {"en": "Ask for a message for {1}", "pt": "Pedir uma mensagem para {1}", "fr": "Demander un message pour {1}", "it": "Chiedi un messaggio per {1}", "de": "Um eine Nachricht bitten für {1}", "nl": "Om een bericht vragen voor {1}", "en-gb": "Ask for a message for {1}", "pt-br": "Pedir uma mensagem para {1}", "pt-pt": "Pedir uma mensagem para {1}"}], ["^Hora de inicio \\((.+)\\)$", {"en": "Start time ({1})", "pt": "Hora de início ({1})", "fr": "Heure de début ({1})", "it": "Ora di inizio ({1})", "de": "Beginn ({1})", "nl": "Begintijd ({1})", "en-gb": "Start time ({1})", "pt-br": "Hora de início ({1})", "pt-pt": "Hora de início ({1})"}], ["^Nombre del lugar \\((.+)\\)$", {"en": "Venue name ({1})", "pt": "Nome do local ({1})", "fr": "Nom du lieu ({1})", "it": "Nome del luogo ({1})", "de": "Name des Ortes ({1})", "nl": "Naam van de locatie ({1})", "en-gb": "Venue name ({1})", "pt-br": "Nome do local ({1})", "pt-pt": "Nome do local ({1})"}], ["^Link de Google Maps \\((.+)\\)$", {"en": "Google Maps link ({1})", "pt": "Link do Google Maps ({1})", "fr": "Lien Google Maps ({1})", "it": "Link di Google Maps ({1})", "de": "Google-Maps-Link ({1})", "nl": "Google Maps-link ({1})", "en-gb": "Google Maps link ({1})", "pt-br": "Link do Google Maps ({1})", "pt-pt": "Link do Google Maps ({1})"}], ["^Fecha de la (.+)$", {"en": "Date of the {1}", "pt": "Data da {1}", "fr": "Date de la {1}", "it": "Data della {1}", "de": "Datum: {1}", "nl": "Datum van de {1}", "en-gb": "Date of the {1}", "pt-br": "Data da {1}", "pt-pt": "Data da {1}"}], ["^Fecha del (.+)$", {"en": "Date of the {1}", "pt": "Data do {1}", "fr": "Date du {1}", "it": "Data del {1}", "de": "Datum: {1}", "nl": "Datum van het {1}", "en-gb": "Date of the {1}", "pt-br": "Data do {1}", "pt-pt": "Data do {1}"}], ["^(.+) es un complemento: al prenderlo se suma al total\\.?$", {"en": "{1} is an add-on: turning it on adds it to the total.", "pt": "{1} é um complemento: ao ligar, soma ao total.", "fr": "{1} est une option : en l’activant, elle s’ajoute au total.", "it": "{1} è un extra: attivandolo si aggiunge al totale.", "de": "{1} ist ein Extra: Beim Einschalten kommt es zum Gesamtbetrag hinzu.", "nl": "{1} is een extra: als je het aanzet, komt het bij het totaal.", "en-gb": "{1} is an add-on: turning it on adds it to the total.", "pt-br": "{1} é um complemento: ao ligar, soma ao total.", "pt-pt": "{1} é um complemento: ao ligar, soma ao total."}], ["^Texto: ([\\s\\S]+)$", {"en": "Text: {1}", "pt": "Texto: {1}", "fr": "Texte : {1}", "it": "Testo: {1}", "de": "Text: {1}", "nl": "Tekst: {1}", "en-gb": "Text: {1}", "pt-br": "Texto: {1}", "pt-pt": "Texto: {1}"}], ["^Costo: (.+?) \\(colores y tipografía, uno o los dos\\)\\. Los cambios los hace el equipo de diseño: el pedido se envía al publicar y desde ese momento ya no se puede modificar\\.$", {"en": "Cost: {1} (colors and fonts, one or both). Our design team makes the changes: the request is sent when you publish and can’t be modified after that.", "pt": "Custo: {1} (cores e tipografia, um ou os dois). As alterações são feitas pela equipe de design: o pedido é enviado ao publicar e a partir daí não pode ser modificado.", "fr": "Coût : {1} (couleurs et typographie, l’un ou les deux). Les modifications sont faites par l’équipe de design : la demande est envoyée à la publication et ne peut plus être modifiée ensuite.", "it": "Costo: {1} (colori e caratteri, uno o entrambi). Le modifiche le fa il team di design: la richiesta si invia alla pubblicazione e da quel momento non si può più modificare.", "de": "Kosten: {1} (Farben und Schrift, eines oder beides). Die Änderungen macht das Designteam: Die Anfrage wird beim Veröffentlichen gesendet und kann danach nicht mehr geändert werden.", "nl": "Kosten: {1} (kleuren en lettertype, een van beide of allebei). Het designteam voert de wijzigingen uit: de aanvraag wordt bij publicatie verstuurd en kan daarna niet meer worden aangepast.", "en-gb": "Cost: {1} (colors and fonts, one or both). Our design team makes the changes: the request is sent when you publish and can’t be modified after that.", "pt-br": "Custo: {1} (cores e tipografia, um ou os dois). As alterações são feitas pela equipe de design: o pedido é enviado ao publicar e a partir daí não pode ser modificado.", "pt-pt": "Custo: {1} (cores e tipografia, um ou os dois). As alterações são feitas pela equipe de design: o pedido é enviado ao publicar e a partir daí não pode ser modificado."}], ["^Cada idioma adicional: (.+?)\\. Cada invitado ve la invitación en su idioma y puede cambiarlo desde el botón flotante\\. Los textos se traducen solos y se pueden ajustar\\.$", {"en": "Each additional language: {1}. Each guest sees the invitation in their language and can switch it with the floating button. Texts are translated automatically and can be adjusted.", "pt": "Cada idioma adicional: {1}. Cada convidado vê o convite no seu idioma e pode trocar pelo botão flutuante. Os textos são traduzidos sozinhos e podem ser ajustados.", "fr": "Chaque langue supplémentaire : {1}. Chaque invité voit l’invitation dans sa langue et peut la changer avec le bouton flottant. Les textes se traduisent automatiquement et peuvent être ajustés.", "it": "Ogni lingua aggiuntiva: {1}. Ogni invitato vede l’invito nella sua lingua e può cambiarla dal pulsante flottante. I testi si traducono da soli e si possono modificare.", "de": "Jede zusätzliche Sprache: {1}. Jeder Gast sieht die Einladung in seiner Sprache und kann sie über den schwebenden Button wechseln. Die Texte werden automatisch übersetzt und lassen sich anpassen.", "nl": "Elke extra taal: {1}. Elke gast ziet de uitnodiging in zijn taal en kan wisselen met de zwevende knop. De teksten worden automatisch vertaald en zijn aan te passen.", "en-gb": "Each additional language: {1}. Each guest sees the invitation in their language and can switch it with the floating button. Texts are translated automatically and can be adjusted.", "pt-br": "Cada idioma adicional: {1}. Cada convidado vê o convite no seu idioma e pode trocar pelo botão flutuante. Os textos são traduzidos sozinhos e podem ser ajustados.", "pt-pt": "Cada idioma adicional: {1}. Cada convidado vê o convite no seu idioma e pode trocar pelo botão flutuante. Os textos são traduzidos sozinhos e podem ser ajustados."}], ["^Foto (\\d+)$", {"en": "Photo {1}", "pt": "Foto {1}", "fr": "Photo {1}", "it": "Foto {1}", "de": "Foto {1}", "nl": "Foto {1}", "en-gb": "Photo {1}", "pt-br": "Foto {1}", "pt-pt": "Foto {1}"}], ["^Cambiar título · ([\\s\\S]+)$", {"en": "Change title · {1}", "pt": "Mudar título · {1}", "fr": "Changer le titre · {1}", "it": "Cambia titolo · {1}", "de": "Titel ändern · {1}", "nl": "Titel wijzigen · {1}", "en-gb": "Change title · {1}", "pt-br": "Mudar título · {1}", "pt-pt": "Mudar título · {1}"}], ["^Bandera del (\\S+) \\(idioma principal\\)$", {"en": "{^1} flag (main language)", "pt": "Bandeira: {1} (idioma principal)", "fr": "Drapeau : {1} (langue principale)", "it": "Bandiera: {1} (lingua principale)", "de": "Flagge: {^1} (Hauptsprache)", "nl": "Vlag: {1} (hoofdtaal)", "en-gb": "{^1} flag (main language)", "pt-br": "Bandeira: {1} (idioma principal)", "pt-pt": "Bandeira: {1} (idioma principal)"}], ["^Bandera del (\\S+)$", {"en": "{^1} flag", "pt": "Bandeira: {1}", "fr": "Drapeau : {1}", "it": "Bandiera: {1}", "de": "Flagge: {^1}", "nl": "Vlag: {1}", "en-gb": "{^1} flag", "pt-br": "Bandeira: {1}", "pt-pt": "Bandeira: {1}"}], ["^Online hasta el (.+)$", {"en": "Online until {1}", "pt": "Online até {1}", "fr": "En ligne jusqu’au {1}", "it": "Online fino al {1}", "de": "Online bis {1}", "nl": "Online tot {1}", "en-gb": "Online until {1}", "pt-br": "Online até {1}", "pt-pt": "Online até {1}"}], ["^(\\d+) de (\\d+) invitados · (\\d+) personas$", {"en": "{1} of {2} guests · {3} people", "pt": "{1} de {2} convidados · {3} pessoas", "fr": "{1} sur {2} invités · {3} personnes", "it": "{1} di {2} invitati · {3} persone", "de": "{1} von {2} Gästen · {3} Personen", "nl": "{1} van {2} gasten · {3} personen", "en-gb": "{1} of {2} guests · {3} people", "pt-br": "{1} de {2} convidados · {3} pessoas", "pt-pt": "{1} de {2} convidados · {3} pessoas"}], ["^(\\d+) invitados · (\\d+) personas$", {"en": "{1} guests · {2} people", "pt": "{1} convidados · {2} pessoas", "fr": "{1} invités · {2} personnes", "it": "{1} invitati · {2} persone", "de": "{1} Gäste · {2} Personen", "nl": "{1} gasten · {2} personen", "en-gb": "{1} guests · {2} people", "pt-br": "{1} convidados · {2} pessoas", "pt-pt": "{1} convidados · {2} pessoas"}], ["^· (\\d+) personas$", {"en": "· {1} people", "pt": "· {1} pessoas", "fr": "· {1} personnes", "it": "· {1} persone", "de": "· {1} Personen", "nl": "· {1} personen", "en-gb": "· {1} people", "pt-br": "· {1} pessoas", "pt-pt": "· {1} pessoas"}], ["^\\+ 1 complemento$", {"en": "+ 1 add-on", "pt": "+ 1 complemento", "fr": "+ 1 option", "it": "+ 1 extra", "de": "+ 1 Extra", "nl": "+ 1 extra", "en-gb": "+ 1 add-on", "pt-br": "+ 1 complemento", "pt-pt": "+ 1 complemento"}], ["^\\+ (\\d+) complementos$", {"en": "+ {1} add-ons", "pt": "+ {1} complementos", "fr": "+ {1} options", "it": "+ {1} extra", "de": "+ {1} Extras", "nl": "+ {1} extra’s", "en-gb": "+ {1} add-ons", "pt-br": "+ {1} complementos", "pt-pt": "+ {1} complementos"}], ["^Faltan para la boda$", {"en": "Countdown to the wedding", "pt": "Faltam para o casamento", "fr": "Avant le mariage", "it": "Mancano al matrimonio", "de": "Noch bis zur Hochzeit", "nl": "Nog tot de bruiloft", "en-gb": "Countdown to the wedding", "pt-br": "Faltam para o casamento", "pt-pt": "Faltam para o casamento"}], ["^Faltan para el evento$", {"en": "Countdown to the event", "pt": "Faltam para o evento", "fr": "Avant l’événement", "it": "Mancano all’evento", "de": "Noch bis zum Fest", "nl": "Nog tot het feest", "en-gb": "Countdown to the event", "pt-br": "Faltam para o evento", "pt-pt": "Faltam para o evento"}], ["^Activa (.+) para tener esta función$", {"en": "Activate {1} to get this feature", "pt": "Ative o {1} para ter esta função", "fr": "Activez {1} pour avoir cette fonction", "it": "Attiva {1} per avere questa funzione", "de": "Aktiviere {1}, um diese Funktion zu nutzen", "nl": "Activeer {1} om deze functie te krijgen", "en-gb": "Activate {1} to get this feature", "pt-br": "Ative o {1} para ter esta função", "pt-pt": "Ative o {1} para ter esta função"}], ["^Al activarla, tu invitación pasa a (.+?) \\(pagas solo la diferencia al publicar\\)\\.$", {"en": "When you activate it, your invitation becomes {1} (you only pay the difference when publishing).", "pt": "Ao ativar, seu convite passa a {1} (você paga só a diferença ao publicar).", "fr": "En l’activant, votre invitation passe en {1} (vous ne payez que la différence à la publication).", "it": "Attivandola, il tuo invito passa a {1} (paghi solo la differenza alla pubblicazione).", "de": "Wenn du sie aktivierst, wird deine Einladung zu {1} (du zahlst beim Veröffentlichen nur die Differenz).", "nl": "Als je het activeert, wordt je uitnodiging {1} (je betaalt bij publicatie alleen het verschil).", "en-gb": "When you activate it, your invitation becomes {1} (you only pay the difference when publishing).", "pt-br": "Ao ativar, seu convite passa a {1} (você paga só a diferença ao publicar).", "pt-pt": "Ao ativar, seu convite passa a {1} (você paga só a diferença ao publicar)."}], ["^Al sumar cualquier sección (.+?) \\(itinerario, padrinos, hospedaje…\\), la invitación pasa a (.+?) y esto se habilita\\.$", {"en": "By adding any {1} section (schedule, wedding party, accommodation…), the invitation becomes {2} and this is unlocked.", "pt": "Ao adicionar qualquer seção {1} (roteiro, padrinhos, hospedagem…), o convite passa a {2} e isto é liberado.", "fr": "En ajoutant une section {1} (programme, témoins, hébergement…), l’invitation passe en {2} et ceci se débloque.", "it": "Aggiungendo una qualsiasi sezione {1} (programma, testimoni, alloggio…), l’invito passa a {2} e questo si sblocca.", "de": "Sobald du einen {1}-Abschnitt hinzufügst (Ablauf, Trauzeugen, Unterkunft…), wird die Einladung zu {2} und das hier wird freigeschaltet.", "nl": "Door een {1}-sectie toe te voegen (programma, getuigen, overnachting…), wordt de uitnodiging {2} en wordt dit ontgrendeld.", "en-gb": "By adding any {1} section (schedule, wedding party, accommodation…), the invitation becomes {2} and this is unlocked.", "pt-br": "Ao adicionar qualquer seção {1} (roteiro, padrinhos, hospedagem…), o convite passa a {2} e isto é liberado.", "pt-pt": "Ao adicionar qualquer seção {1} (roteiro, padrinhos, hospedagem…), o convite passa a {2} e isto é liberado."}], ["^Ahora con (.+)$", {"en": "Now with {1}", "pt": "Agora com {1}", "fr": "Maintenant avec {1}", "it": "Ora con {1}", "de": "Jetzt mit {1}", "nl": "Nu met {1}", "en-gb": "Now with {1}", "pt-br": "Agora com {1}", "pt-pt": "Agora com {1}"}], ["^¿Quitarle el acceso a (.+)\\?$", {"en": "Remove access for {1}?", "pt": "Remover o acesso de {1}?", "fr": "Retirer l’accès à {1} ?", "it": "Togliere l’accesso a {1}?", "de": "Zugang für {1} entfernen?", "nl": "Toegang van {1} intrekken?", "en-gb": "Remove access for {1}?", "pt-br": "Remover o acesso de {1}?", "pt-pt": "Remover o acesso de {1}?"}], ["^La invitación todavía no está publicada\\. Cuando se publique, aquí se ven las confirmaciones que manden los invitados\\.$", {"en": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs your guests send.", "pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações que os convidados enviarem.", "fr": "L’invitation n’est pas encore publiée. Une fois publiée, vous verrez ici les confirmations envoyées par les invités.", "it": "L’invito non è ancora pubblicato. Quando sarà pubblicato, qui vedrai le conferme che mandano gli invitati.", "de": "Die Einladung ist noch nicht veröffentlicht. Sobald sie es ist, siehst du hier die Zusagen, die die Gäste schicken.", "nl": "De uitnodiging is nog niet gepubliceerd. Zodra dat zo is, zie je hier de bevestigingen die de gasten sturen.", "en-gb": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs your guests send.", "pt-br": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações que os convidados enviarem.", "pt-pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações que os convidados enviarem."}], ["^La invitación todavía no está publicada\\. Cuando se publique, aquí se ven las confirmaciones, los mensajes que manden los invitados\\.$", {"en": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs, the messages your guests send.", "pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens que os convidados enviarem.", "fr": "L’invitation n’est pas encore publiée. Une fois publiée, vous verrez ici les confirmations, les messages envoyées par les invités.", "it": "L’invito non è ancora pubblicato. Quando sarà pubblicato, qui vedrai le conferme, i messaggi che mandano gli invitati.", "de": "Die Einladung ist noch nicht veröffentlicht. Sobald sie es ist, siehst du hier die Zusagen, die Nachrichten, die die Gäste schicken.", "nl": "De uitnodiging is nog niet gepubliceerd. Zodra dat zo is, zie je hier de bevestigingen, de berichten die de gasten sturen.", "en-gb": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs, the messages your guests send.", "pt-br": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens que os convidados enviarem.", "pt-pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens que os convidados enviarem."}], ["^La invitación todavía no está publicada\\. Cuando se publique, aquí se ven las confirmaciones y las canciones que manden los invitados\\.$", {"en": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs and the songs your guests send.", "pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações e as músicas que os convidados enviarem.", "fr": "L’invitation n’est pas encore publiée. Une fois publiée, vous verrez ici les confirmations et les chansons envoyées par les invités.", "it": "L’invito non è ancora pubblicato. Quando sarà pubblicato, qui vedrai le conferme e le canzoni che mandano gli invitati.", "de": "Die Einladung ist noch nicht veröffentlicht. Sobald sie es ist, siehst du hier die Zusagen und die Lieder, die die Gäste schicken.", "nl": "De uitnodiging is nog niet gepubliceerd. Zodra dat zo is, zie je hier de bevestigingen en de nummers die de gasten sturen.", "en-gb": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs and the songs your guests send.", "pt-br": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações e as músicas que os convidados enviarem.", "pt-pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações e as músicas que os convidados enviarem."}], ["^La invitación todavía no está publicada\\. Cuando se publique, aquí se ven las confirmaciones, los mensajes y las canciones que manden los invitados\\.$", {"en": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs, the messages and the songs your guests send.", "pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens e as músicas que os convidados enviarem.", "fr": "L’invitation n’est pas encore publiée. Une fois publiée, vous verrez ici les confirmations, les messages et les chansons envoyées par les invités.", "it": "L’invito non è ancora pubblicato. Quando sarà pubblicato, qui vedrai le conferme, i messaggi e le canzoni che mandano gli invitati.", "de": "Die Einladung ist noch nicht veröffentlicht. Sobald sie es ist, siehst du hier die Zusagen, die Nachrichten und die Lieder, die die Gäste schicken.", "nl": "De uitnodiging is nog niet gepubliceerd. Zodra dat zo is, zie je hier de bevestigingen, de berichten en de nummers die de gasten sturen.", "en-gb": "The invitation isn’t published yet. Once it is, here you’ll see the RSVPs, the messages and the songs your guests send.", "pt-br": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens e as músicas que os convidados enviarem.", "pt-pt": "O convite ainda não está publicado. Quando for publicado, aqui você vê as confirmações, as mensagens e as músicas que os convidados enviarem."}], ["^(.+) es un complemento: Escríbenos para solicitarlo\\.$", {"en": "{1} is an add-on: write to us to request it.", "pt": "{1} é um complemento: escreva para nós para solicitá-lo.", "fr": "{1} est une option : écrivez-nous pour la demander.", "it": "{1} è un extra: scrivici per richiederlo.", "de": "{1} ist ein Extra: Schreib uns, um es anzufragen.", "nl": "{1} is een extra: schrijf ons om het aan te vragen.", "en-gb": "{1} is an add-on: write to us to request it.", "pt-br": "{1} é um complemento: escreva para nós para solicitá-lo.", "pt-pt": "{1} é um complemento: escreva para nós para solicitá-lo."}], ["^(.+) es un complemento: al prenderlo se usa 1 crédito de complemento al publicar \\(te quedan (\\d+)\\)\\.$", {"en": "{1} is an add-on: turning it on uses 1 add-on credit when publishing ({2} left).", "pt": "{1} é um complemento: ao ativá-lo, usa 1 crédito de complemento ao publicar (restam {2}).", "fr": "{1} est une option : en l’activant, 1 crédit d’option est utilisé à la publication (il en reste {2}).", "it": "{1} è un extra: attivandolo si usa 1 credito extra alla pubblicazione (ne restano {2}).", "de": "{1} ist ein Extra: Beim Einschalten wird beim Veröffentlichen 1 Extra-Guthaben verwendet (übrig: {2}).", "nl": "{1} is een extra: als je het aanzet, wordt bij publicatie 1 extra-tegoed gebruikt (nog {2} over).", "en-gb": "{1} is an add-on: turning it on uses 1 add-on credit when publishing ({2} left).", "pt-br": "{1} é um complemento: ao ativá-lo, usa 1 crédito de complemento ao publicar (restam {2}).", "pt-pt": "{1} é um complemento: ao ativá-lo, usa 1 crédito de complemento ao publicar (restam {2})."}]];
  const NOMBRES_PAIS = Object.fromEntries(PAISES.map((x) => [x[1], x[0]]));
  const salida = `/* Generado por scripts/sitio/construir.mjs desde scripts/sitio/variantes.mjs (README ronda 40/42): no editar a mano */
(function () {
  var LANG = ${JSON.stringify(LANG)};
${fuente.replace(/^const ATRIB = .*\n(export )?function convertir\([\s\S]*?\n}\n/m, '')}
  var DICT = ${JSON.stringify(DICT)};
  var PREF = ${JSON.stringify(PREF)};
  var COL = ${JSON.stringify(COL)};
  var PAISES = ${JSON.stringify(NOMBRES_PAIS)};
  var NOMBRES = {};
  var REGLAS = ${JSON.stringify(REGLAS)};
  // README (ronda 45): frases con una parte variable («Prender Música de fondo», «Paso 2 de 26»): la parte fija según la regla
  // y la variable, si está en el diccionario, también traducida
  function porRegla(t, l) {
    for (var i = 0; i < REGLAS.length; i++) {
      var m = new RegExp(REGLAS[i][0]).exec(t); if (!m || !REGLAS[i][1][l]) continue;
      return REGLAS[i][1][l].replace(/\\{(\\^?)(\\d)\\}/g, function (z, may, n) { var x = m[+n] || ''; var y = DICT[l] && (DICT[l][x] || DICT[l][x.charAt(0).toUpperCase() + x.slice(1)]); y = y ? (x.charAt(0) === x.charAt(0).toLowerCase() && !/^[A-Z]{2}/.test(y) ? y.charAt(0).toLowerCase() + y.slice(1) : y) : x; return may ? y.charAt(0).toUpperCase() + y.slice(1) : y; });
    }
    return null;
  }
  function traduce(v, l) {
    var t = v.trim(), r = DICT[l] ? DICT[l][t] : null;
    if (r == null) r = porRegla(t, l);
    if (r == null && t.indexOf(' · ') > 0) { var ps = t.split(' · '), cambio = false; ps = ps.map(function (x) { var y = traduce(x, l); if (y !== x) cambio = true; return y; }); if (cambio) r = ps.join(' · '); } // README (ronda 46)
    if (r == null) { for (var i = 0; i < PREF.length; i++) { if (t.indexOf(PREF[i][0]) === 0) { r = PREF[i][COL[l]] + t.slice(PREF[i][0].length); break; } } }
    if (r == null && PAISES[t]) { try { NOMBRES[l] = NOMBRES[l] || new Intl.DisplayNames([LANG[l] || l], { type: 'region' }); r = NOMBRES[l].of(PAISES[t]); } catch (e) {} }
    return r == null ? v : v.replace(t, function () { return r; });
  }
  var clave = 'es', activo = false, web = false;
  function aTexto(v) { return COL[clave] ? traduce(v, clave) : convertirTexto(v, clave, { web: web }); }
  var ATRIB = ['placeholder', 'aria-label', 'title', 'alt'];
  function texto(n) {
    var p = n.parentNode; if (!p || /^(SCRIPT|STYLE|TEXTAREA|INPUT|CODE)$/.test(p.nodeName) || (p.closest && p.closest('.opinion, [data-sin-regional]'))) return;
    var v = n.nodeValue; if (!v || !/[A-Za-zÁÉÍÓÚáéíóú]/.test(v)) return;
    var w = aTexto(v); if (w !== v) n.nodeValue = w;
  }
  function nodo(raiz) {
    if (raiz.nodeType === 3) return texto(raiz);
    if (raiz.nodeType !== 1 || /^(SCRIPT|STYLE)$/.test(raiz.nodeName)) return;
    var it = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT, null), n;
    while ((n = it.nextNode())) texto(n);
    var els = raiz.querySelectorAll ? raiz.querySelectorAll('[placeholder],[aria-label],[title],[alt]') : [];
    [raiz].concat([].slice.call(els)).forEach(function (e) { ATRIB.forEach(function (a) { var v = e.getAttribute && e.getAttribute(a); if (v) { var w = aTexto(v); if (w !== v) e.setAttribute(a, w); } }); });
  }
  // activar(clave, sinInicial, { web }): web solo en las páginas de la web (boda → casamiento/matrimonio); el panel va sin web
  function activar(c, sinInicial, opc) {
    if (activo || !c || c === 'es' || !LANG[c]) return;
    clave = c; activo = true; web = !!(opc && opc.web);
    if (!sinInicial) nodo(document.body); // en la web las páginas ya vienen convertidas del servidor: solo se miran los textos que arma el JavaScript
    new MutationObserver(function (ms) { ms.forEach(function (m) { [].slice.call(m.addedNodes).forEach(nodo); if (m.type === 'characterData') texto(m.target); if (m.type === 'attributes') { var v = m.target.getAttribute(m.attributeName); if (v) { var w = aTexto(v); if (w !== v) m.target.setAttribute(m.attributeName, w); } } }); }).observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATRIB }); // README (ronda 45): también los tooltips que se ponen después
  }
  window.AI_REGIONAL = { activar: activar, convertir: function (t, c) { return convertirTexto(t, c || clave, { web: web }); }, traduce: aTexto, clave: function () { return clave; } };
  // En la web, la clave sale de la página (<html data-clave>)
  function auto() { var c = document.documentElement.getAttribute('data-clave'); if (c && c !== 'es') activar(c, true, { web: true }); }
  if (document.body) auto(); else document.addEventListener('DOMContentLoaded', auto);
})();
`;
  writeFileSync(join(aqui, '../../public/comun/js/regional.js'), salida);
}

// README (ronda 43) · Versión en los css y js de la web (?v=…): al publicar un cambio, el navegador y la caché de Cloudflare
// piden el archivo nuevo en lugar de seguir usando el viejo.
{
  const { createHash } = await import('node:crypto');
  const pub = join(RAIZ, '..');
  const version = (ruta) => { const f = ruta.startsWith('/web/') ? join(RAIZ, ruta) : join(pub, ruta); return existsSync(f) ? createHash('md5').update(readFileSync(f)).digest('hex').slice(0, 8) : null; };
  const RE = /((?:src|href)="|sc\.src = '|l\.href = ')(\/(?:web\/(?:js|css)\/[\w.-]+\.(?:js|css)|comun\/js\/(?:regional|contacto)\.js))(?:\?v=[\w]+)?/g;
  const poner = (h) => h.replace(RE, (m, a, ruta) => { const v = version(ruta); return v ? `${a}${ruta}?v=${v}` : m; });
  const todos = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? todos(join(dir, e.name)) : e.name.endsWith('.html') ? [join(dir, e.name)] : []));
  // sitio.js primero: lleva la versión de crear-invitacion.js y su propia versión cambia con eso
  for (const f of [join(RAIZ, 'web/js/sitio.js'), ...todos(join(RAIZ, 't')), join(pub, 'mi-cuenta/index.html'), join(pub, 'entrar/index.html'), join(pub, 'panel/index.html'), join(pub, 'empresa/index.html'), join(pub, 'muestrario/index.html'), join(pub, 'medida/index.html')]) {
    if (!existsSync(f)) continue;
    const h = readFileSync(f, 'utf8'), n = poner(h);
    if (n !== h) writeFileSync(f, n);
  }
}

// README (ronda 46) · Manual del panel (/ayuda/panel/) en los otros idiomas: el contenido está en scripts/ayuda/<idioma>.html y
// se arma sobre la página en español (mismo diseño) en public/ayuda/panel/<idioma>/. La página en español lleva a la del idioma
// elegido en la web (cookie «idioma»).
{
  const dirAy = join(dirname(fileURLToPath(import.meta.url)), '..', 'ayuda');
  const fEs = join(RAIZ, '..', 'ayuda', 'panel', 'index.html');
  let es = readFileSync(fEs, 'utf8');
  const hay = [];
  for (const l of ['en', 'pt', 'fr', 'it', 'de', 'nl']) {
    const f = join(dirAy, l + '.html');
    if (!existsSync(f)) continue;
    const src = readFileSync(f, 'utf8');
    const titulo = /<!--titulo:([^>]*)-->/.exec(src)[1], desc = /<!--descripcion:([^>]*)-->/.exec(src)[1];
    const cuerpo = src.replace(/<!--(titulo|descripcion):[^>]*-->\n?/g, '');
    const x = es.replace(/<script data-ayuda-idioma>[\s\S]*?<\/script>\n?/, '').replace('<html lang="es">', `<html lang="${l}">`)
      .replace(/<title>[^<]*<\/title>/, `<title>${titulo}</title>`).replace(/(<meta name="description" content=")[^"]*"/, `$1${desc}"`)
      .replace(/<main>[\s\S]*<\/main>/, `<main>\n${cuerpo}  </main>`);
    mkdirSync(join(RAIZ, '..', 'ayuda', 'panel', l), { recursive: true });
    writeFileSync(join(RAIZ, '..', 'ayuda', 'panel', l, 'index.html'), x);
    hay.push(l);
  }
  const ir = `<script data-ayuda-idioma>(function () { var m = /(?:^|; )idioma=([a-z]{2})/.exec(document.cookie); if (m && ${JSON.stringify(hay)}.indexOf(m[1]) >= 0) location.replace('/ayuda/panel/' + m[1] + '/' + location.hash); })();</script>\n`;
  es = es.replace(/[ \t]*<script data-ayuda-idioma>[\s\S]*?<\/script>\n?/, '').replace(/^[ \t]+<meta name="viewport"/m, '  <meta name="viewport"') /* README (ronda 186): sin sumar espacios en cada armado */.replace('  <meta name="viewport"', `  ${ir}  <meta name="viewport"`);
  writeFileSync(fEs, es);
}
