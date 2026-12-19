// Worker de Amo Invitar 2.0
//
//   /demo/<modelo>?evento=&paquete=&pais=&sobre=no  demo de un modelo (sobre=no: ventana de bienvenida; limpia=1: sin sobre, ventana ni pie, para miniaturas)
//   /<tipo>/<slug>[?inv=codigo]                  invitación publicada (con su seguridad)
//   /<slug>[?inv=codigo]                         la misma, con el link corto (README ronda 161: src/lib/links.js)
//   POST /acceso/<id>                             PIN de la pantalla de acceso
//   GET  /acceso/<id>/dueno?k=<clave>             el dueño entra sin PIN ni link personal
//   /panel/<id>?k=<clave>                         panel del cliente
//   /vista/<id>?k=<clave>                         vista previa del borrador (para el panel)
//   /media/…                                      fotos y MP3 subidos
//   /api/panel/<id>[/archivo|/slug|/invitados|/respuestas]
//   POST /api/eventos                             alta de un evento (la tienda, o a mano)
//   POST /api/rsvp · GET /api/invitados.csv       lo que usan las invitaciones
//
// Lo que no reconoce se pide al hosting actual (las invitaciones viejas siguen igual).

import { enPrueba } from './lib/pruebas.js'; // README (ronda 169)
import { conBuscador } from './lib/canciones.js';
import { cargarConfig, getRates, currencyForCountry, convertirSimple, isEU, EUROPA_OTROS } from './lib/fx.js';
import { formatMoney } from './lib/dinero.js';
import { diccionario, varianteDePais, VARIANTES, esPlural } from './textos/index.js';
import { formatoPais, paisDeZona } from './textos/regional.js';
import { paisVisitante, claveVisitante, varianteVisitante, bautizoVisitante, sweet16Visitante } from './sitio/visitante.js';
import { traducirEstaticos, traducePrefijo } from './textos/estaticos.js';
import { armarVista, ALBUNEAR_TEMA } from './motor/datos.js';
import { propioDe, rutaPropia, leerPropio, servirPropio, conExtrasPropios, adminPropio, idStd, prepararLista } from './propio.js'; // README (ronda 57)
import { renderizar } from './motor/render.js';
import { eventoDemo } from './datos/demos.js';
import { almacenD1 } from './almacen.js';
import { linkCorto, rutaInv, propuestas, reservado } from './lib/links.js'; // README (ronda 161)
import { complementos as complementosElegidos, normalizarRegalos, normalizarStd, stdActivas, stdWebMedida, tipoVinculo } from './panel/esquemas.js'; // README (ronda 164 y 166)
import { revisarAcceso, validarPin, puedeVer, modoAcceso, nuevoCodigo, nuevoPin, usaLista, cookieAcceso, DUENO, tokenPuerta, firmaPase } from './acceso.js';
import { puertaHTML } from './componentes/puerta.js';
import { idiomaPagina, selectorIdioma } from './lib/idioma-pagina.js';
import { bienvenida as bienvenidaGenerica, pieChico } from './componentes/bloques.js'; // README (ronda 94)
import { pagarHTML } from './componentes/pagar.js'; // README (ronda 95)
import { estiloNombres, esMedida, conCorazon, nombrePropio } from './lib/estilo-nombres.js'; // README (ronda 95)
import { mesaHTML, paseHTML } from './componentes/mesa.js';
import { eventoDe } from './textos/acceso-evento.js';
import { checkinHTML } from './componentes/checkin.js';
import { avisarYBorrar } from './purga.js'; // README (ronda 181/182)
import { rutasMesas, limpiarPlano } from './mesas/index.js';
import { paginaBuscar } from './mesas/paginas.js';
import { paginaPanelAlbum, paginaDemoAlbum } from './album-qr/pagina.js'; // README (ronda 186): Álbum QR vendido acá
import { PALETAS, FUENTES } from './mesas/estilos.js'; // README (ronda 172): organizador de mesas independiente
import { avisoRespuesta } from './avisos.js';
import { esquemaPanel, disenoBloqueado, limpiarDatos, faltantes, planNecesario, banderaDe, FIJOS_PUBLICADA, FIJOS_VINCULO, aplicarTipoAcceso, tipoAcceso, recortarSinPagar, NIVELES as NIVELES_PLAN, interruptoresPlan, limiteGratis, sellarReglas } from './panel/esquemas.js';
import { MODELOS, TIPOS_EVENTO, nombreModelo, conEvento, CON_TARJETA_STD } from './modelos.js';
import { MODELOS_GRATIS, A_MEDIDA, PRODUCTOS } from './catalogo.js';
import { HttpError, randomId } from './lib/util.js';
import { sendEmail, mailNuevoAcceso, mailMedidaAprobada, mailAvisoInterno, mailCambioResuelto } from './lib/email.js';
import { avisarMedidaLista } from './medida-avisos.js'; // README (ronda 133)
import { usuarioActual, crearUsuario } from './lib/auth.js';
import * as cuenta from './rutas/cuenta.js';
import { servirLegado } from './sitio/legado.js';
import { vencido, venceEvento } from './vencimiento.js';
// La invitación ya cumplió su plazo
// README (ronda 89): las páginas fuera de la web (panel, tablero, muestrario) llevan el país del visitante en <html data-pais>,
// así la bandera del selector muestra su país aunque nunca haya elegido uno en la web
// README (ronda 152): attr: en las páginas con sitio.js (Mis invitaciones, Entrar) va data-pais-ip, porque sitio.js
// escribe el nombre del país dentro de los elementos con data-pais (en <html> borraba la página)
async function conPais(r, request, attr = 'data-pais') {
  if (!r.ok || !(r.headers.get('content-type') || '').includes('text/html')) return r;
  const pais = String(paisVisitante(request) || '').toUpperCase().replace(/[^A-Z]/g, '').slice(0, 2);
  if (!pais) return r;
  const t = (await r.text()).replace(/<html([^>]*)>/i, `<html$1 ${attr}="${pais}">`);
  const h = new Headers(r.headers); h.delete('content-length');
  return new Response(t, { status: r.status, headers: h });
}
const paginaNoDisponible = () => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invitación no disponible</title><body style="margin:0;min-height:100vh;display:grid;place-items:center;font-family:system-ui,sans-serif;background:#f6f5f3;color:#333;text-align:center;padding:24px"><p>Esta invitación no está disponible por el momento.<br><span lang="en" style="opacity:.7">This invitation is not available at the moment.</span></p></body>`;
const paginaVencida = (nombres) => `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Invitación finalizada</title>
<body style="margin:0;min-height:100vh;display:grid;place-content:center;text-align:center;font:17px/1.5 Jost,system-ui,sans-serif;background:#f6f5f1;color:#3a3f3c;padding:20px">
<p style="font-size:2rem;margin:0">💌</p><h1 style="font-weight:500;margin:.3em 0">${String(nombres || '').replace(/[<>&"]/g, '')}</h1>
<p>Esta invitación ya finalizó.<br>¡Gracias por ser parte!</p><p style="margin-top:2em"><a href="https://amoinvitar.com/" style="color:#4e9c87">Amo Invitar!</a></p>`;
import { sitioNuevo } from './sitio/nuevo.js';
import { contacto } from './rutas/contacto.js';
import * as tienda from './rutas/tienda.js';
import * as regalosApi from './rutas/regalos.js'; // README (ronda 166)
import * as cancionesApi from './rutas/canciones.js'; // README (ronda 169)
import * as recuerdo from './recuerdo.js';
import { empresaDeHost, dominioDe } from './pro/dominios.js';
import * as admin from './rutas/admin.js';
import * as consola from './rutas/consola.js';
import * as profesionales from './rutas/profesionales.js';
import * as sa from './rutas/superadmin.js';
import * as empresaApi from './rutas/empresa.js';
import { paginaMuestrario, apiMuestrario } from './pro/muestrario.js';
import { marcaEfectiva, rolEnEmpresa, proDe, paseVigente, usarCredito, devolverCredito, blancaDeEvento } from './pro/empresa.js';
import { extrasDe, cubrirComplementos, COMPLEMENTO_DE_CREDITO, usarDuo, sumarDuo, usarDuoDemo } from './pro/extras.js';
import { getCookie, hmacHex } from './lib/util.js';
import { resolverMapa } from './lib/mapas.js';
import { leerPlaylist } from './lib/spotify.js';
import { guardarContacto, contactoDe } from './borradores.js';
import { idiomaPara, recordarIdioma } from './lib/idioma-mail.js'; // README (ronda 118)

const PAQUETES = ['gratis', 'basic', 'premium', 'deluxe'];
const cache = new Map();

async function archivo(env, ruta, origen, tipo = 'text') {
  const clave = `${tipo}:${ruta}`;
  if (cache.has(clave)) return cache.get(clave);
  const r = await env.ASSETS.fetch(new URL(ruta, origen));
  if (!r.ok) { if (!env.SIN_CACHE) cache.set(clave, null); return null; } // p. ej. un modelo sin index-premium.html
  const v = tipo === 'json' ? await r.json() : await r.text();
  if (!env.SIN_CACHE) cache.set(clave, v);
  return v;
}
const modeloJSON = async (env, id, origen, tipo) => (id && /^[a-z0-9-]+$/.test(id) ? conEvento(await archivo(env, `/modelos/${id}/modelo.json`, origen, 'json'), tipo) : null);
// El diseño de cada tipo de evento y paquete: index-<tipo>-<paquete>.html → index-<tipo>.html (Deluxe del evento)
// → index-<paquete>.html → index.html. Así un modelo trae su versión de boda, de 15, de cumpleaños…
async function plantillaDe(env, id, tipo, paquete, origen, propio = null) {
  // README (ronda 57): con diseño propio, el HTML subido con ese nombre gana (y si eligió una plantilla fija, esa)
  const leer = async (f) => (propio ? await leerPropio(env, propio.ev, f) : null) || archivo(env, `/modelos/${id}/${f}`, origen);
  if (propio?.plantilla) { const fija = await leer(propio.plantilla); if (fija) return fija; }
  if (paquete === 'deluxe') return (await leer(`index-${tipo}.html`)) || leer('index.html');
  const delPaquete = await leer(`index-${tipo}-${paquete}.html`);
  if (delPaquete) return delPaquete;
  // El evento tiene su diseño pero no este paquete: su Deluxe (no el de boda, que trae otros adornos)
  return (await leer(`index-${tipo}.html`)) || (await leer(`index-${paquete}.html`)) || leer('index.html');
}

const json = (o, status = 200, extra = {}) => new Response(JSON.stringify(o), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...extra } });
const html = (cuerpo, status = 200, extra = {}) => new Response(cuerpo, { status, headers: { 'content-type': 'text/html; charset=utf-8', ...extra } });
const almacenDe = (env) => env.almacen || almacenD1(env);
const secretoDe = (env) => env.SECRETO_ACCESO || 'solo-para-pruebas-locales';
const variante = (v) => (VARIANTES.includes(v) ? v : 'es');

// Los textos de muestra del diseño (historia y despedida) pisan los generales, solo en castellano
// README (ronda 139): textosTodos = textos propios del diseño en todos los idiomas (en español; los demás idiomas los
// traduce traducirEstaticos, p. ej. «Plan de Vuelo» de Travel como título del itinerario, que el cliente puede cambiar)
const conTextosModelo = (dic, modelo, varnt) => {
  const d = modelo?.textosTodos ? { ...dic, ...modelo.textosTodos } : dic;
  return modelo?.textosDemo && String(varnt).startsWith('es') ? { ...d, ...modelo.textosDemo } : d;
};
// "Confirmar asistencia" en vez de "CONFIRMAR ASISTENCIA" (modelo.textosCaso: { clave: 'oracion' }), sin tocar las etiquetas
const aOracion = (html) => { let primera = true; return html.replace(/(<[^>]*>)|([^<]+)/g, (m, tag, tx) => { if (tag) return tag; const t = tx.toLocaleLowerCase(); if (!primera || !t.trim()) return t; primera = false; return t.replace(/\p{L}/u, (l) => l.toLocaleUpperCase()); }); };
// README (ronda 44): «Sweet 16» (Estados Unidos y Canadá): los textos de 15 años en inglés, con 16
const aSweet16 = (t) => t.replace(/Sweet 15/g, 'Sweet 16').replace(/SWEET 15/g, 'SWEET 16').replace(/\b15th\b/g, '16th').replace(/\bQuincea[ñn]era\b/gi, 'Sweet 16')
  .replace(/\bquince\b/g, 'Sweet 16').replace(/\bmy 15\b/gi, (m) => m.replace('15', 'Sweet 16'));
function traductor(tipo, varnt, propios = {}, nombres = '', modelo = null, { bautizo, sweet16 } = {}) {
  const d = { ...conTextosModelo(diccionario(tipo, varnt), modelo, varnt), ...propios };
  for (const [k, caso] of Object.entries(modelo?.textosCaso || {})) if (caso === 'oracion' && d[k] && !(k in propios)) d[k] = aOracion(String(d[k]));
  // Un prefijo propio del diseño (Travel: "Tripulación – Testigos"); si el cliente escribe su título, va el suyo entero
  for (const [k, pre] of Object.entries(modelo?.textosPrefijo || {})) if (d[k] && !(k in propios)) d[k] = `${traducePrefijo(pre, varnt)}${d[k]}`; // README (ronda 44): en el idioma de la invitación
  // Bautismo o Bautizo: la demo usa el del país; la invitación, el que eligió el cliente en la frase de la portada
  // (así el botón Agendar, el pie y los demás textos dicen lo mismo)
  // README (ronda 42): sin frase propia, manda el país (datos.bautizo: lo que se dice donde se creó la invitación o donde se mira la demo)
  if (tipo === 'bautismo' && (propios['portada.subtitulo'] || bautizo !== undefined)) {
    const f = propios['portada.subtitulo'] || '';
    const z = f ? /bautiz/i.test(f) : !!bautizo, m = f ? /bautism/i.test(f) : !bautizo;
    if (z !== m) {
      const cambiar = (t) => t.replace(/(bauti)(smo|zo)/gi, (x, a, b) => a + (z ? (b === b.toUpperCase() ? 'ZO' : 'zo') : (b === b.toUpperCase() ? 'SMO' : 'smo')));
      for (const k of Object.keys(d)) if (typeof d[k] === 'string' && !(k in propios)) d[k] = cambiar(d[k]);
    }
  }
  if (tipo === '15' && sweet16 && String(varnt).startsWith('en')) for (const k of Object.keys(d)) if (typeof d[k] === 'string' && !(k in propios)) d[k] = aSweet16(d[k]);
  return (k) => String(d[k] ?? '').replaceAll('{nombres}', nombres);
}
const nombresDe = (n = {}) => [n.a, n.b].filter(Boolean).map((x) => nombrePropio(String(x).trim())).join(' & '); // README (ronda 177): Juan Pablo

// Títulos y textos que el cliente reescribió en el panel ({ historia: { titulo } } → 'historia.titulo').
// Los que la plantilla pone como HTML (con saltos de línea) se escapan aquí.
// Invitaciones viejas con un link de álbum cargado: quedan como "link propio"
function origenAlbum(d) {
  if (d.album?.url && !d.album.origen && !/albunear\.com/i.test(d.album.url)) d.album.origen = 'propio';
  return d;
}
// README (ronda 141): cada invitado con su marca del grupo que ve el lugar extra
// README (ronda 186): y qué lugares «solo para un grupo» ve (previo, ceremonia, celebración)
const LUGARES_GRUPO = ['previo', 'ceremonia', 'celebracion'];
const lugaresDe = (ev, codigo) => Object.fromEntries(LUGARES_GRUPO.map((k) => [k, (ev.datos[k]?.grupo || []).includes(codigo)]));
const conGrupo = (ev, lista) => { const g = new Set(ev.datos.previo?.grupo || []); return lista.map((i) => ({ ...i, grupo: g.has(i.codigo), lugares: lugaresDe(ev, i.codigo) })); };
const TEXTOS_HTML = new Set(['album.texto', 'canciones.texto']);
function textosPropios(o, pre = '', salida = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    const clave = pre ? `${pre}.${k}` : k;
    if (v && typeof v === 'object') textosPropios(v, clave, salida);
    else if (typeof v === 'string' && v.trim()) salida[clave] = TEXTOS_HTML.has(clave) ? escHtml(v).replace(/\n/g, '<br>') : v;
  }
  return salida;
}

// { textos: { rsvp: { titulo } } } → { 'textos.rsvp.titulo': … }
function aplanar(o, pre = '', salida = {}) {
  for (const [k, v] of Object.entries(o || {})) {
    const r = pre ? `${pre}.${k}` : k;
    if (v && typeof v === 'object' && !Array.isArray(v)) aplanar(v, r, salida); else salida[r] = v;
  }
  return salida;
}

// El evento guardado → lo que espera el motor
// README (ronda 130): con el álbum QR prendido (o con su álbum) no se muestra el Instagram Wall: van uno u otro
const sinInstagramSiAlbum = (d) => (d.secciones?.album === true || (d.secciones?.album !== false && (d.album?.albunear || d.album?.url))) && d.secciones?.instagram !== false ? { ...d.secciones, instagram: false } : d.secciones;
const paraMotor = (ev) => ({ ...ev.datos, secciones: sinInstagramSiAlbum(ev.datos || {}), id: ev.id, tipo: ev.tipo, producto: ev.producto, modelo: ev.modelo, paquete: ev.paquete === 'gratis' ? 'basic' : ev.paquete, gratis: ev.paquete === 'gratis', variante: ev.datos.variante });

// Idiomas de la invitación: el principal y los adicionales contratados (el visitante
// la ve en el suyo si está, y puede cambiarlo con ?lang=)
function idiomasDe(datos = {}) {
  const principal = variante(datos.variante);
  const extra = [2, 3, 4].map((n) => datos.idiomas?.[`l${n}`]).filter((x) => VARIANTES.includes(x) && x.slice(0, 2) !== principal.slice(0, 2));
  return [principal, ...new Set(extra)];
}
function idiomaPedido(url, datos) {
  const todos = idiomasDe(datos);
  const q = String(url.searchParams.get('lang') || '').toLowerCase();
  return todos.find((x) => x.slice(0, 2) === q.slice(0, 2)) || todos[0];
}

// README (ronda 128): favicon de las invitaciones de un profesional con su marca: el ícono que subió o uno genérico (sobre blanco
// sobre negro), nunca el de Amo Invitar!
const ICONO_PRO = '/comun/img/pro-icono.svg';
function conIconoPro(h, icono) {
  const href = String(icono || ICONO_PRO).replace(/"/g, '');
  const sin = h.replace(/<link[^>]+rel=["'](?:shortcut )?icon["'][^>]*>\s*/gi, '').replace(/<link[^>]+rel=["']apple-touch-icon["'][^>]*>\s*/gi, '');
  return sin.replace(/<\/head>/i, `<link rel="icon" href="${href}"><link rel="apple-touch-icon" href="${href}">\n</head>`);
}
// README (ronda 128): cartel flotante de las invitaciones publicadas con la demo Event Studio Duo
const TXT_DEMO = { es: 'Invitación en modo Demo', en: 'Invitation in Demo mode', pt: 'Convite em modo Demo', fr: 'Invitation en mode Démo', it: 'Invito in modalità Demo', de: 'Einladung im Demo-Modus', nl: 'Uitnodiging in demomodus', ca: 'Invitació en mode Demo', zh: '演示模式邀请函' };
const avisoDemoHTML = (v) => `<div id="ai-demo-aviso" style="position:fixed;left:50%;bottom:14px;transform:translateX(-50%);z-index:2147483000;background:rgba(17,17,17,.9);color:#fff;font:600 13px/1.2 system-ui,-apple-system,'Segoe UI',sans-serif;letter-spacing:.04em;padding:9px 16px;border-radius:999px;box-shadow:0 6px 20px rgba(0,0,0,.25);pointer-events:none;white-space:nowrap">${TXT_DEMO[String(v || 'es').slice(0, 2)] || TXT_DEMO.es}</div>`;
async function pagina(env, url, evento, { demo = false, demoIdiomas = null, invitado = null, marca = null, sinSobre = false, prueba = false, forzarPropio = false, idPropio = null, avisoDemo = false, verGrupo = false } = {}) {
  // README (ronda 57): diseño propio (carpeta de la invitación sobre la del modelo base). En a medida/corporativo,
  // el modelo base es el punto de partida del diseño.
  const propio = demo ? null : propioDe(evento, forzarPropio);
  const idP = idPropio || evento.id; // README (ronda 92): la Save The Date web a medida usa la carpeta «<evento>std»
  if (propio) evento = { ...evento, modelo: propio.base };
  // README (ronda 91): a medida o corporativo todavía sin diseño: la plantilla provisoria (verde, con lo que completó)
  else if (!evento.modelo && evento.producto === 'a-medida') evento = { ...evento, modelo: evento.tipo === 'empresarial' ? 'provisorio-corp' : 'provisorio' };
  const propioMj = propio ? await leerPropio(env, idP, 'modelo.json', 'json') : null;
  const modelo = propioMj ? conEvento(propioMj, evento.tipo) : await modeloJSON(env, evento.modelo, url.origin, evento.tipo);
  // Cada paquete tiene su propio diseño (index-basic.html, index-premium.html); Deluxe es index.html.
  // Los otros eventos: index-15.html, index-15-premium.html… (ver plantillaDe)
  // README (ronda 28): Basic trae cuenta regresiva (Gratis no): con la cuenta, la portada es la del diseño con su cuenta
  if (evento.paquete === 'gratis') evento = { ...evento, paquete: 'basic', gratis: true };
  const conCuenta = evento.paquete === 'basic' && !evento.gratis && evento.portada?.cuenta !== false;
  const plantilla = modelo && await plantillaDe(env, evento.modelo, evento.tipo, conCuenta ? 'premium' : evento.paquete, url.origin, propio ? { ev: idP, plantilla: propio.plantilla } : null);
  if (!plantilla) return html('<p>Diseño en preparación.</p>', 404);
  const idiomas = demo ? (demoIdiomas ? [variante(evento.variante), ...demoIdiomas.lista.filter((x) => x.slice(0, 2) !== variante(evento.variante).slice(0, 2))] : [variante(evento.variante)]) : idiomasDe(evento);
  const v = demo ? variante(evento.variante) : idiomaPedido(url, evento);
  // Idioma adicional: lo que el cliente tradujo pisa sus textos del idioma principal
  if (v !== idiomas[0]) {
    evento = structuredClone(evento);
    for (const [ruta, val] of Object.entries(aplanar(evento.traducciones?.[v] || evento.traducciones?.[v.slice(0, 2)] || {}))) /* README (ronda 180): pt-pt con su clave */ if (typeof val === 'string' && val.trim()) escribirRuta(evento, ruta, val);
  }
  const propios = textosPropios(evento.textos);
  if (evento.historia?.sinTitulo) propios['historia.titulo'] = ' '; // README (ronda 92): relato sin título (en cualquier diseño base)
  const t = traductor(evento.tipo, v, propios, nombresDe(evento.nombres), modelo, { bautizo: evento.bautizo, sweet16: evento.sweet16 });
  const rutas = { comun: '/comun', modelo: propio ? rutaPropia(idP, propio) : `/modelos/${evento.modelo}`, api: '/api' };
  // README (ronda 141): el lugar extra solo para un grupo lo ven: el dueño, la vista previa y quien abre el link del grupo (?g=)
  const conGrupo = !demo && (verGrupo || sinSobre || prueba || (!!evento.previo?.clave && url.searchParams.get('g') === evento.previo.clave));
  const vista = armarVista({ evento, modelo, t, variante: v, rutas, demo, invitado, marca, verGrupo: conGrupo });
  vista.idiomas = { lista: demoIdiomas ? demoIdiomas.lista : idiomas, actual: v, banderas: demoIdiomas ? demoIdiomas.banderas : Object.fromEntries(idiomas.map((x) => [x.slice(0, 2), banderaDe(x === 'pt-pt' ? x : x.slice(0, 2), evento)])), sinAuto: !!demoIdiomas };
  vista.prueba = prueba;
  if (sinSobre) { // la vista previa del panel abre directo (sin sobre ni ventana de bienvenida)
    vista.paquete.incluye = { ...vista.paquete.incluye, sobre: false };
    vista.sobre = { activo: false }; vista.bienvenidaModal = { activa: false };
  }
  // README (ronda 44): los textos fijos en español de algunos modelos, en el idioma de la invitación
  let armada = await renderGuardado(plantilla, vista, t, url.origin, [evento.tipo, v, evento.textos, evento.nombres]);
  // README (ronda 94): un diseño propio sin el lugar de la ventana de bienvenida (data-componente="sobre"): va igual, antes de </body>
  if (vista.bienvenidaModal?.activa && !/id="ai-bienvenida"/.test(armada)) armada = armada.replace(/<\/body>/i, `${bienvenidaGenerica({ t, v: vista })}\n</body>`);
  if (!demo && marca && (marca.blanca || marca.coBrand)) armada = conIconoPro(armada, marca.icono); // README (ronda 128)
  if (avisoDemo) armada = armada.replace(/<\/body>/i, `${avisoDemoHTML(v)}\n</body>`);
  return html(conExtrasPropios(traducirEstaticos(armada, v), propio), 200, {
    'cache-control': demo ? 'public, max-age=300' : 'private, no-store',
    'x-robots-tag': 'noindex',
    ...(demo ? { vary: 'cf-ipcountry, Cookie' } : {}),
  });
}

// Armar la página cuesta procesador (en el plan gratis de Workers el límite es 10 ms por pedido): la página armada se
// guarda en la caché de Cloudflare con una clave que sale del diseño y de todos los datos que la arman. Si el cliente
// cambia algo en el panel, cambia la clave y se arma de nuevo; nunca se sirve una versión vieja.
// README (ronda 172): la clave lleva la versión del armado: al publicar cambios en src/motor (render, datos, componentes)
// hay que subir este número, si no, las invitaciones que no cambiaron siguen saliendo armadas con el código anterior
const VERSION_RENDER = '186-1'; // README (ronda 185): preguntas por momento
async function renderGuardado(plantilla, vista, t, origen, extra) {
  const cache = globalThis.caches?.default;
  if (!cache) return renderizar(plantilla, vista, t, { origen });
  let clave;
  try {
    const datos = new TextEncoder().encode(plantilla + '\u0000' + JSON.stringify([VERSION_RENDER, vista, extra, origen]));
    const h = await crypto.subtle.digest('SHA-256', datos);
    clave = new Request(`https://render.amoinvitar.internal/v1/${[...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('')}`);
    const hit = await cache.match(clave);
    if (hit) return hit.text();
  } catch { /* sin caché: se arma igual */ }
  const out = renderizar(plantilla, vista, t, { origen });
  if (clave) try { await cache.put(clave, new Response(out, { headers: { 'cache-control': 'public, max-age=604800', 'content-type': 'text/html; charset=utf-8' } })); } catch { /* nada */ }
  return out;
}

async function bajaMails(env, url) {
  const e = String(url.searchParams.get('e') || '').trim().toLowerCase().slice(0, 200);
  const ok = e && url.searchParams.get('t') === await hmacHex(secretoDe(env), `baja:${e}`);
  if (ok) await env.DB.prepare("INSERT INTO app_state (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3").bind(`baja:${e}`, new Date().toISOString(), Date.now()).run();
  const msg = ok ? 'Listo: no van a llegar más mails de recordatorios ni promociones. Los avisos de los pedidos y de la invitación siguen llegando.' : 'El link no es válido.';
  return html(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>Amo Invitar!</title></head>
<body style="margin:0;min-height:100vh;display:grid;place-items:center;background:#f1efe9;font-family:Helvetica,Arial,sans-serif;color:#1f2421;padding:20px">
<main style="max-width:420px;background:#fff;border-radius:18px;padding:32px;text-align:center"><img src="/comun/img/amoinvitar-email.png" width="150" height="32" alt="Amo Invitar!"><p style="font-size:17px;line-height:1.5">${msg}</p><a href="/" style="color:#4e9c87;font-weight:bold">Ir a Amo Invitar!</a></main></body></html>`, ok ? 200 : 400, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
}

// ── Dominio propio (README ronda 38) ─────────────────────────────────
const HOST_PROPIO = /^(www\.)?amoinvitar\.com$|^(app|panel)\.amoinvitar\.com$|^localhost$|^127\.|\.workers\.dev$/i;
const PERMITIDO_EN_DOMINIO = /^\/(acceso|comun|modelos|media|mesa|puerta|std|propio)\//;
const API_EN_DOMINIO = /^\/api\/(rsvp|invitados\.csv|mesa|puerta|regalos|canciones)(\/|$)/; // README (ronda 166): regalos · (ronda 169): canciones
// README (ronda 164): dirección para links de mails y respuestas. Si el pedido llega por app.amoinvitar.com, www, panel o
// workers.dev (webhooks de pago, pruebas), los links salen con el dominio principal. El dominio de un profesional y la
// compu (localhost) se respetan.
const origenPublico = (env, url) => (/^(app|www|panel)\.amoinvitar\.com$|\.workers\.dev$/i.test(url.hostname) ? String(env.SITE_URL || url.origin).replace(/\/$/, '') : url.origin);
// README (ronda 174): origen de los links que arma el panel (recepción, pases): el dominio propio activo del profesional
// (Studio, sin DEMO) o, si no tiene, el de siempre
async function origenEvento(env, url, ev) {
  if (ev?.empresaId) {
    try { const x = await extrasDe(env, ev.empresaId); if (!x.demo && (paseVigente(await proDe(env, ev.empresaId)) || blancaDeEvento(ev))) { const d = await dominioDe(env, ev.empresaId).catch(() => null); if (d?.estado === 'activo' && d.host) return `https://${d.host}`; } } catch { /* el de siempre */ }
  }
  return origenPublico(env, url);
}
const noExiste = () => html('<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>No encontrado</title><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#444"><p>Esta página no existe.</p>', 404, { 'x-robots-tag': 'noindex' });
// Devuelve una respuesta si hay que cortar acá; null para seguir con el resto
async function dominioPropio(env, request, url, emp) {
  const ruta = url.pathname;
  if (PERMITIDO_EN_DOMINIO.test(ruta) || API_EN_DOMINIO.test(ruta) || /^\/(favicon\.ico|robots\.txt)$/.test(ruta)) return null;
  // README (ronda 87): el panel del cliente final también se abre desde el dominio propio (solo los eventos de esta
  // empresa): la página del panel, su API, la vista previa y los archivos del panel
  if (/^\/panel\/[\w.-]+\.(js|css|svg|png|webp|json)$/.test(ruta) || /^\/web\/img\/flags\/[\w-]+\.svg$/.test(ruta)) return null;
  // README (ronda 88): el muestrario de la empresa, sus miniaturas y la vista previa limpia de cada modelo
  const mu = /^\/(?:api\/)?muestrario\/(em_[\w-]+)\/?$/.exec(ruta);
  if (mu) return mu[1] === emp.id ? null : noExiste();
  if (/^\/muestrario\/?$/.test(ruta) || /^\/web\/img\/ci\/[\w.-]+\.(jpg|png|webp)$/.test(ruta)) return null;
  if (/^\/demo\/[a-z0-9-]+$/.test(ruta) && url.searchParams.get('marca') === 'no') return null;
  const pe = /^\/(?:api\/panel|panel|vista)\/(ev_[\w-]+)(?:\/|$)/.exec(ruta);
  if (pe) { const evp = await almacenDe(env).evento(pe[1]); return evp && evp.empresaId === emp.id ? null : noExiste(); }
  // README (ronda 161): el link corto (dominio.com/juana-y-pedro) también, si la invitación es de esta empresa
  const c = /^\/([a-z0-9-]{3,60})\/?$/.exec(ruta);
  if (c) { const evc = (await almacenDe(env).eventoCorto(c[1])) || (await almacenDe(env).eventoDeLinkViejo(`/${c[1]}`)); return evc && evc.empresaId === emp.id ? null : noExiste(); }
  const m = /^\/([a-z0-9-]+)\/([a-z0-9-]+)\/?$/.exec(ruta);
  if (!m) return ruta === '/' ? html(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="robots" content="noindex"><title>${escHtml(emp.nombre)}</title></head><body style="font-family:system-ui,sans-serif;display:grid;place-items:center;min-height:100vh;margin:0;color:#333;text-align:center"><div>${emp.marca?.logo ? `<img src="${escHtml(emp.marca.logo)}" alt="" style="max-height:90px;max-width:70vw">` : ''}<h1 style="font-weight:500">${escHtml(emp.nombre)}</h1></div></body></html>`, 200, { 'x-robots-tag': 'noindex' }) : noExiste();
  // Una invitación: tiene que ser de esta empresa
  const ev = (await almacenDe(env).eventoPorSlug(m[1], m[2])) || (await almacenDe(env).eventoDeLinkViejo(`/${m[1]}/${m[2]}`)); // README (ronda 162)
  if (!ev || ev.empresaId !== emp.id) return noExiste();
  return null;
}

// ── Recuerdo: descargas (README ronda 36) ───────────────────────────
// /recuerdo/<id>/pdf  vista estática para guardar en PDF · /recuerdo/<id>/web  ZIP con la invitación interactiva
async function descargaRecuerdo(env, request, url, id, que) {
  const ev = await eventoConClave(env, request, url, id);
  if (!ev) return html('Sin permiso', 403);
  const usuario = await usuarioActual(request, env).catch(() => null);
  if (!recuerdo.compro(ev, que) && !usuario?.esAdmin) return html('Esta opción no está activa. Se compra desde la pestaña Recuerdo del panel.', 402);
  if (ev.estado !== 'publicado') return html('La invitación no está publicada', 409);
  const pag = await pagina(env, url, paraMotor(ev), { sinSobre: true });
  const texto = await pag.text();
  const nombre = (ev.slug || ev.id).replace(/[^a-z0-9-]/gi, '');
  if (que === 'pdf') {
    return html(recuerdo.paginaEstatica(texto), 200, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
  }
  const traer = async (ruta) => {
    if (ruta.startsWith('/media/')) { const o = await almacenDe(env).archivo(ruta.slice(7)); return o ? { cuerpo: await new Response(o.cuerpo).arrayBuffer(), tipo: o.tipo } : null; }
    const r = await env.ASSETS.fetch(new URL(ruta, url.origin));
    return r.ok ? { cuerpo: await r.arrayBuffer(), tipo: r.headers.get('content-type') || '' } : null;
  };
  const { zip } = await recuerdo.armarZip(texto, { origen: url.origin, traer, nombre });
  return new Response(zip, { headers: { 'content-type': 'application/zip', 'content-disposition': `attachment; filename="invitacion-${nombre}.zip"`, 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' } });
}

// ── Demo ──────────────────────────────────────────────────────────────
const BANDERAS = new Set(['ad', 'ar', 'at', 'au', 'be', 'bo', 'br', 'ca', 'ch', 'cl', 'co', 'cr', 'cu', 'de', 'do', 'ec', 'es', 'fr', 'gb', 'gt', 'hn', 'ie', 'it', 'mx', 'ni', 'nl', 'nz', 'pa', 'cn', 'sg', 'pe', 'pr', 'pt', 'py', 'sv', 'us', 'uy', 've']);
// README (ronda 179): idiomas y banderas del selector de las demos de la web
function idiomasDemo(v, pais) {
  const P = String(pais || '').toUpperCase(), c = v.slice(0, 2), europa = isEU(P) || EUROPA_OTROS.includes(P);
  const l2 = c === 'en' ? (europa ? 'es-es' : 'es') : 'en', l3 = c === 'pt' ? 'fr' : europa ? 'pt-pt' : 'pt'; // README (ronda 180): portugués de Portugal en Europa
  const propia = BANDERAS.has(P.toLowerCase()) ? P.toLowerCase() : banderaDe(c, { variante: v });
  const banderas = { en: europa ? 'gb' : 'us', es: 'es', pt: europa ? 'pt' : 'br', fr: 'fr' };
  banderas[c] = propia;
  return { lista: [v, l2, l3], banderas };
}

async function demo(env, url, request, idModelo) {
  const base = await modeloJSON(env, idModelo, url.origin);
  if (!base) return html('Modelo no encontrado', 404);
  const q = url.searchParams;
  const tipo = base.eventos.includes(q.get('evento')) ? q.get('evento') : base.eventos[0];
  const modelo = conEvento(base, tipo);
  const paquete = ['basic', 'premium', 'deluxe'].includes(q.get('paquete')) ? q.get('paquete') : 'deluxe';
  // README (ronda 40): el país elegido en el selector de la web (cookie pais_sel) manda sobre el de la IP
  // README (ronda 42): y el idioma de la web que está mirando (inglés, portugués…) manda sobre el del país
  const pais = q.get('pais') || paisVisitante(request);
  const vBase = VARIANTES.includes(q.get('idioma')) ? q.get('idioma') : q.get('pais') ? varianteDePais(pais) : varianteVisitante(request);
  // README (ronda 179): las demos muestran el selector con 3 idiomas: el de la web, inglés (español si la web está en inglés) y
  // portugués (francés si está en portugués). Banderas: la del país de la web; el inglés con la de Reino Unido (Europa) o la de
  // Estados Unidos; el portugués con la de Portugal (Europa) o la de Brasil; el español y el francés con la de España y Francia.
  const demoIdiomas = idiomasDemo(vBase, pais);
  const pedido = String(q.get('lang') || '').slice(0, 2).toLowerCase();
  const v = demoIdiomas.lista.find((x) => x.slice(0, 2) === pedido) || vBase;
  const rutas = { comun: '/comun', modelo: `/modelos/${idModelo}` };
  // README (ronda 166): los precios de la lista de regalos de la demo, en la moneda del país del visitante
  const moneda = currencyForCountry(String(pais || '').toUpperCase());
  const cot = paquete === 'deluxe' && moneda !== 'USD' ? await getRates(env).catch(() => null) : null;
  const precio = (usd) => {
    if (!cot) return formatMoney(usd, 'USD');
    const eur = usd * (cot.EUR || 0.92), n = convertirSimple(eur, moneda, cot);
    return formatMoney(moneda === 'EUR' ? (eur < 100 ? Math.round(eur) : Math.round(eur / 5) * 5) : n, moneda);
  };
  let ev = eventoDemo({ tipo, variante: v, paquete, modelo, rutas, pais, precio }); // README (ronda 40): lugares, horas y fechas como en ese país
  // README (ronda 169): canciones con buscador (en prueba): la demo lo muestra con ?prueba-canciones=1
  const pruebaCanciones = true; // README (ronda 169): las demos ya muestran el buscador de canciones
  if (pruebaCanciones) ev.pruebaCanciones = true;
  // README (ronda 167): la demo Basic o Premium muestra solo lo que incluye ese plan: lo de un plan más alto se apaga igual que
  // en una invitación publicada sin pagarlo (recortarSinPagar). Los complementos se cuentan como pagados (se compran aparte).
  {
    normalizarRegalos(ev);
    const esq = esquemaPanel({ producto: 'invitacion', tipo, paquete, modelo: await modeloJSON(env, idModelo, url.origin, tipo), datos: ev, pruebaCanciones });
    const rec = recortarSinPagar(esq, ev, { pagado: paquete, extras: complementosElegidos(esq, ev) });
    ev = { ...ev, ...rec.datos };
  }
  if (tipo === 'bautismo' && v.startsWith('es')) ev.bautizo = q.get('pais') ? undefined : bautizoVisitante(request);
  if (tipo === '15' && v === 'en' && (q.get('sweet16') === '1' || (!q.get('pais') && sweet16Visitante(request)))) ev.sweet16 = true; // README (ronda 44)
  if (q.get('sobre') === 'no') ev.portada = { ...(ev.portada || {}), sobre: false }; // &sobre=no: la ventana de bienvenida
  // Solo en la compu (npm run local): &prueba={json} pisa datos de la demo para revisar casos (nombres largos, secciones apagadas…)
  if (env.MODO_LOCAL && q.get('prueba')) {
    const mezclar = (a, b) => { for (const [k, x] of Object.entries(b)) a[k] = x && typeof x === 'object' && !Array.isArray(x) && a[k] && typeof a[k] === 'object' ? mezclar(a[k], x) : x; return a; };
    mezclar(ev, JSON.parse(q.get('prueba')));
  }
  // README (ronda 38): &limpia=1 es la demo para miniaturas (portadas de la web, Albunear): sin sobre, sin ventana de bienvenida,
  // sin pie y sin botones flotantes. Sin el parámetro, la demo es la completa (con su sobre de apertura).
  const limpia = q.get('limpia') === '1' || q.get('directo') === '1';
  // README (ronda 40): &invitado=familia muestra la confirmación con lista de invitados (como el link personal de un invitado), para el video de la portada
  // README (ronda 170): las demos Premium y Deluxe se ven como el link personal de un invitado (lista de invitados): su nombre,
  // 2 pases y, en Deluxe (organizador de mesas), la mesa 6. El formulario ya no pide el nombre. Las miniaturas (limpia) no.
  const NOMBRE_DEMO = { es: 'Lucía Martínez', en: 'Emma Johnson', pt: 'Ana Silva', fr: 'Camille Martin', it: 'Giulia Rossi', de: 'Anna Müller', nl: 'Emma de Vries', ca: 'Laia Puig', zh: '李雨桐' };
  const invitado = q.get('invitado') === 'familia' ? { codigo: 'demo', nombre: 'Familia Ríos', pases: 4, integrantes: 'Carla Ríos,Diego Ríos,Lucas Ríos,Sofía Ríos' }
    : !limpia && ['premium', 'deluxe'].includes(paquete) && q.get('invitado') !== 'no' ? { codigo: 'demo', nombre: NOMBRE_DEMO[String(v).slice(0, 2)] || NOMBRE_DEMO.es, pases: 2, mesa: paquete === 'deluxe' ? '6' : '' } : null;
  if (invitado) ev.acceso = { ...(ev.acceso || {}), modo: 'codigo', lista: true };
  // README (ronda 88): &marca=no (muestrario de los profesionales): sin pie ni marca de Amo Invitar
  const sinMarca = q.get('marca') === 'no';
  const r = await pagina(env, url, ev, { demo: true, demoIdiomas: limpia ? null : demoIdiomas, sinSobre: limpia, invitado, ...(sinMarca ? { marca: { blanca: true, sinPie: true, sinPieAmo: true } } : {}) });
  if (!limpia || !r.ok) return r;
  const texto = (await r.text()).replace('</head>', '<style>footer,.site-footer,.ai-flotante,#ai-flotante{display:none!important}</style></head>');
  return new Response(texto, { status: r.status, headers: r.headers });
}

// ── Save The Date web ─────────────────────────────────────────────────
// /std/<id>: la de la invitación (sección Save The Date, opción web, paga) o la comprada suelta (publicada).
// El dueño la ve siempre desde el panel (?k=clave).
async function saveTheDate(env, url, request, id) {
  const ev = await almacenDe(env).evento(id);
  if (!ev) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Save The Date no encontrada.</p>', 404);
  const dueno = !!(await eventoConClave(env, request, url, id));
  const suelta = MODELOS.find((m) => m.id === ev.modelo)?.std;
  // README (ronda 92): web a medida, suelta (diseño propio de la invitación) o complemento (diseño propio «<evento>std»)
  const medidaSuelta = ev.producto === 'std-web-medida';
  const medidaComp = !medidaSuelta && stdWebMedida(ev.datos); // README (ronda 175): web a medida (std.webMedida o el tipo de antes)
  const forzar = (medidaSuelta || medidaComp) && url.searchParams.get('propio') === '1' && !!(await usuarioActual(request, env).catch(() => null))?.esAdmin;
  const pp = medidaSuelta ? propioDe(ev.datos, forzar) : medidaComp ? propioDe(ev.datos.std, forzar) : null;
  const modelo = pp ? pp.base : suelta ? ev.modelo : (ev.datos.std?.web || 'std-classic');
  const m = MODELOS.find((x) => x.id === modelo);
  const lista = medidaSuelta ? !!ev.datos.propio?.activo && ev.paquete !== 'borrador'
    : medidaComp ? !!ev.datos.std?.propio?.activo && (ev.datos.extras || []).includes('std-web-medida')
      : suelta ? ev.estado === 'publicado' : stdActivas(ev.datos).web && !stdWebMedida(ev.datos) && (ev.datos.extras || []).includes('std-web');
  if (!m?.std || (!pp && !m.eventos.includes(ev.tipo)) || (!lista && !dueno && !forzar)) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Esta Save The Date todavía no está disponible.</p>', 404);
  if (!dueno && vencido(ev)) return html(paginaVencida(nombresDe(ev.datos.nombres)), 410, { 'x-robots-tag': 'noindex' });
  const evento = { ...paraMotor(ev), modelo, paquete: 'basic', propio: pp };
  return pagina(env, url, evento, { sinSobre: true, prueba: (dueno || forzar) && !lista, forzarPropio: !!pp, idPropio: medidaComp ? idStd(ev.id) : null });
}

// ── Invitación publicada (con su seguridad) ───────────────────────────
// README (ronda 161): sin tipo, es el link corto (/<link>)
async function publicada(env, url, request, tipo, slug, ctx = null) {
  const almacen = almacenDe(env);
  const ev = tipo ? await almacen.eventoPorSlug(tipo, slug) : await almacen.eventoCorto(slug);
  if (!ev) {
    // README (ronda 162): un link que se cambió lleva a la invitación con su link de ahora
    const v = await almacen.eventoDeLinkViejo(tipo ? `/${tipo}/${slug}` : `/${slug}`);
    const destino = v?.estado === 'publicado' ? rutaInv(v) : null;
    if (destino && destino !== url.pathname.replace(/\/$/, '')) return new Response(null, { status: 301, headers: { location: destino + url.search, 'cache-control': 'public, max-age=3600' } });
    return null;
  }
  if (ev.estado !== 'publicado') return null;
  // README (ronda 31): pasado su plazo (según el plan, desde la fecha del evento) deja de verse
  if (vencido(ev)) return html(paginaVencida(nombresDe(ev.datos.nombres)), 410, { 'x-robots-tag': 'noindex' });
  const empresa = ev.empresaId ? await almacen.empresa(ev.empresaId) : null;
  // README (ronda 88): invitación de una cuenta profesional suspendida: no se muestra
  if (empresa) { const pro = await proDe(env, empresa.id); if (pro && pro.estado !== 'activa') return html(paginaNoDisponible(), 503, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); await marcarBlanca(env, ev, pro); }
  const marca = await marcaEfectiva(env, empresa, ev); // README (ronda 181): con la marca blanca guardada en la invitación
  const acc = await revisarAcceso({ ev, request, url, almacen, secreto: secretoDe(env) });
  if (!acc.ok) {
    // README (ronda 98): en el idioma elegido con el selector, el del panel o el de la invitación
    const vi = variante(ev.datos.variante), { variante: v, corto } = idiomaPagina(request, url, vi);
    const t = traductor(ev.tipo, v, v === vi ? ev.datos.textos : {});
    const neP = await nombresEstiloDe(env, ev, url); // README (ronda 151): con Dantina, ❤ en lugar de &
    return html(puertaHTML({ t, pantalla: acc.pantalla, nombres: conCorazon(nombresDe(ev.datos.nombres), neP.fuente), evento: eventoDe(ev.tipo, v), accion: `/acceso/${ev.id}`, inv: url.searchParams.get('inv') || '', error: url.searchParams.has('error'), lang: corto, marca, nombresEstilo: neP,
      selector: selectorIdioma(corto), langPedido: url.searchParams.get('lang') || '' }),
      acc.pantalla === 'pin' ? 401 : 403, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
  }
  const pl = ev.datos.playlist;
  if (pl?.link && Date.now() - (Number(pl.leidoEn) || 0) > REFRESCO_PLAYLIST && ctx?.waitUntil) {
    pl.leidoEn = Date.now(); // para no pedirlo dos veces mientras tanto
    ctx.waitUntil(refrescarPlaylist(env, ev.id).catch((e) => console.error('playlist', e)));
  }
  // README (ronda 85): los invitados ven solo lo pagado (secciones de un plan más alto o complementos prendidos después
  // de publicar quedan apagados); el dueño ve todo, con un aviso de lo que falta pagar para que lo vean los demás
  const rec = recortarSinPagar(await esquemaDe(env, url, ev), ev.datos, { pagado: NIVELES_PLAN.includes(ev.paquete) ? ev.paquete : null, extras: [...(ev.datos.extras || []), ...(ev.empresaId ? ['video-portada'] : [])] }); // README (ronda 87): video sin costo en eventos de empresa
  const pendiente = rec.recortado.length > 0;
  const evento = paraMotor(acc.dueno || !pendiente ? ev : { ...ev, datos: rec.datos });
  if (await aforoLleno(almacen, ev)) evento.rsvp = { ...(evento.rsvp || {}), lleno: true };
  let invitado = acc.invitado;
  if (invitado) {
    // Cuándo abrió su link (el dueño mirando no cuenta) y lo que ya respondió, para poder cambiarlo
    // README (ronda 80): tampoco suman los ingresos de quien tiene acceso al panel (dueños, pareja, organizador) ni del administrador
    const u = acc.dueno ? null : await usuarioActual(request, env).catch(() => null);
    const delEquipo = acc.dueno || (u && (u.esAdmin || await almacen.tieneAcceso(ev.id, u.id).catch(() => false)));
    // README (ronda 172): la vista previa del link (WhatsApp, Telegram, Facebook…) y los robots no cuentan como «Lo abrió»
    const robot = request.method !== 'GET' || /whatsapp|facebookexternalhit|facebot|meta-externalagent|telegrambot|twitterbot|slackbot|discordbot|linkedinbot|skypeuripreview|applebot|googlebot|bingbot|embedly|pinterest|vkshare|preview|crawler|spider|bot\b/i.test(request.headers.get('user-agent') || '');
    if (!delEquipo && !robot) await almacen.visita(ev.id, invitado.codigo).catch(() => {});
    invitado = { ...invitado, respuesta: await almacen.respuestaDe(ev.id, invitado.codigo).catch(() => null), pase: !!ev.datos.admin?.checkin, grupo: (ev.datos.previo?.grupo || []).includes(invitado.codigo), lugares: lugaresDe(ev, invitado.codigo) };
  }
  let r = await pagina(env, url, evento, { invitado, marca, verGrupo: !!acc.dueno, avisoDemo: !!ev.datos.empresa?.demo && !ev.datos.empresa?.demoFin });
  if (acc.dueno && pendiente) r = await conAvisoDueno(r, ev, 'pendiente', `/panel/${ev.id}?k=${ev.clave}`);
  if (acc.cookie) r.headers.append('set-cookie', acc.cookie);
  return r;
}

// README (ronda 74): «Agregar al calendario» (Apple y otros): el archivo .ics servido como calendario, así el iPhone
// abre directo «Agregar evento» de su app y Android lo abre con la app de calendario (antes se armaba en el navegador)
function agendarICS(url) {
  const q = (k, max) => String(url.searchParams.get(k) || '').replace(/[\r\n]+/g, ' ').slice(0, max);
  const fecha = /^\d{8}(T\d{6}Z)?$/;
  const ini = q('i', 16), fin = q('f', 16) || ini, dia = /^\d{8}$/.test(ini);
  if (!fecha.test(ini) || !fecha.test(fin)) return new Response('Fecha inválida', { status: 400 });
  const esc = (x) => x.replace(/([,;\\])/g, '\\$1');
  const desc = String(url.searchParams.get('d') || '').slice(0, 800).replace(/\r?\n/g, '\\n').replace(/([,;])/g, '\\$1');
  const ahora = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const ics = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Amo Invitar//ES', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH', 'BEGIN:VEVENT',
    `UID:${ini}-${crypto.randomUUID()}@amoinvitar.com`, `DTSTAMP:${ahora}`,
    dia ? `DTSTART;VALUE=DATE:${ini}` : `DTSTART:${ini}`, dia ? `DTEND;VALUE=DATE:${fin}` : `DTEND:${fin}`,
    `SUMMARY:${esc(q('t', 200))}`, `DESCRIPTION:${desc}`, `LOCATION:${esc(q('l', 300))}`,
    'BEGIN:VALARM', 'TRIGGER:-P1D', 'ACTION:DISPLAY', `DESCRIPTION:${esc(q('t', 200))}`, 'END:VALARM', 'END:VEVENT', 'END:VCALENDAR'].join('\r\n');
  return new Response(ics, { headers: { 'content-type': 'text/calendar; charset=utf-8', 'content-disposition': 'inline; filename="evento.ics"', 'cache-control': 'public, max-age=3600', 'x-robots-tag': 'noindex' } });
}

// "Ver la invitación" desde el panel: el dueño entra sin PIN ni link personal
// (la clave del panel o la sesión lo autorizan; la cookie no dice nada de la clave)
async function entrarDueno(env, request, url, id) {
  const ev = await eventoConClave(env, request, url, id);
  if (!ev) return html('Sin permiso', 403);
  if (ev.estado !== 'publicado') return new Response(null, { status: 303, headers: { location: `/vista/${ev.id}${url.searchParams.get('k') ? `?k=${encodeURIComponent(url.searchParams.get('k'))}` : ''}` } });
  const inv = url.searchParams.get('inv') || '';
  return new Response(null, { status: 303, headers: {
    location: `${rutaInv(ev)}${inv ? `?inv=${encodeURIComponent(inv)}` : ''}`,
    'set-cookie': await cookieAcceso(ev, DUENO, secretoDe(env)), 'cache-control': 'no-store' } });
}

async function entrarConPin(env, request, id) {
  const almacen = almacenDe(env);
  const ev = await almacen.evento(id);
  if (!ev || ev.estado !== 'publicado') return html('No encontrado', 404);
  if (env.LIMITE_PIN) {
    const ip = request.headers.get('cf-connecting-ip') || '';
    const { success } = await env.LIMITE_PIN.limit({ key: `${id}:${ip}` });
    if (!success) return html('Demasiados intentos. Probar en unos minutos.', 429);
  }
  const f = await request.formData();
  const inv = String(f.get('inv') || '');
  const cookie = await validarPin({ ev, pin: String(f.get('pin') || ''), inv, almacen, secreto: secretoDe(env) });
  // README (ronda 98): el idioma elegido en la pantalla del PIN sigue (también en la invitación, si lo tiene)
  const lang = String(f.get('lang') || '').replace(/[^a-z-]/gi, '').slice(0, 5);
  const q = [inv ? `inv=${encodeURIComponent(inv)}` : '', lang ? `lang=${lang}` : ''].filter(Boolean).join('&');
  const destino = `${rutaInv(ev)}${q ? `?${q}` : ''}`;
  if (!cookie) return new Response(null, { status: 303, headers: { location: `${destino}${q ? '&' : '?'}error=1` } });
  return new Response(null, { status: 303, headers: { location: destino, 'set-cookie': cookie } });
}

// ── Aforo: personas confirmadas (invitado + acompañantes + niños) ─────
// Si alguien respondió más de una vez vale su última respuesta (vienen de la más nueva a la más vieja)
function personasConfirmadas(respuestas = []) {
  const ultimas = new Map();
  for (const x of respuestas.filter((r) => r.tipo === 'rsvp')) {
    const k = x.datos.inv && !String(x.datos.inv).startsWith('inv-') ? x.datos.inv : `${x.datos.nombre}|${x.creado}`;
    if (!ultimas.has(k)) ultimas.set(k, x);
  }
  let total = 0;
  for (const { datos: d } of ultimas.values()) {
    if (d.asiste !== 'Si') continue;
    if (/^\d+$/.test(String(d.personas || ''))) { total += Number(d.personas) + (/^\d+$/.test(String(d.ninos || '').trim()) ? Number(d.ninos) : 0); continue; }
    const acomp = d.acompanantes && !/^\s*no\s*$/i.test(d.acompanantes) ? String(d.acompanantes).split(',').filter((n) => n.trim()).length : 0; // «no» en cualquier forma: sin acompañantes
    const ninos = /^\d+$/.test(String(d.ninos || '').trim()) ? Number(d.ninos) : 0;
    total += 1 + acomp + ninos;
  }
  return total;
}
// Tope de confirmaciones: el aforo que puso el cliente y, en el plan Gratis, 35 personas (README ronda 86)
// README (ronda 146): 20 en las invitaciones Gratis creadas desde esta ronda (las anteriores siguen con 35)
function topeConfirmaciones(ev) {
  const aforo = Number(ev.datos.rsvp?.aforo);
  const t = Math.min(aforo > 0 ? aforo : Infinity, ev.paquete === 'gratis' ? limiteGratis(ev.datos) : Infinity);
  return Number.isFinite(t) ? t : 0;
}
async function aforoLleno(almacen, ev) {
  const tope = topeConfirmaciones(ev);
  if (!tope) return false;
  return personasConfirmadas(await almacen.respuestas(ev.id)) >= tope;
}

// ── Lo que usan las invitaciones: RSVP y lista ─────────────────────────
async function rsvp(env, request) {
  const f = await request.formData();
  const eventoId = String(f.get('event_id') || '');
  const accion = f.get('action') === 'cancion' ? 'cancion' : 'rsvp';
  if (!eventoId) return json({ result: 'error' }, 400);
  if (eventoId.startsWith('demo-')) return json({ result: 'ok', demo: true });
  const almacen = almacenDe(env);
  const ev = await almacen.evento(eventoId);
  if (!ev) return json({ result: 'error' }, 404);
  // Sin publicar (vista previa): se acepta para que se pueda probar, pero no se guarda
  if (ev.estado !== 'publicado') {
    // README (ronda 169): en la invitación de prueba de canciones, la canción de la confirmación se guarda igual (para probar la lista)
    if (enPrueba(ev.id, 'canciones') && f.get('cancion_titulo')) await cancionesApi.guardarCancion(env, ev, { titulo: f.get('cancion_titulo'), artista: f.get('cancion_artista'), tapa: f.get('cancion_tapa'), nombre: f.get('nombre'), votante: `rsvp-${String(f.get('inv') || '').slice(0, 30)}`, prueba: true }).catch(() => {});
    return json({ result: 'ok', prueba: true });
  }
  const ver = await puedeVer({ ev, request, secreto: secretoDe(env) });
  if (!ver.ok) return json({ result: 'error', acceso: true }, 403);
  const datos = {};
  for (const [k, val] of f.entries()) if (typeof val === 'string' && !['event_id', 'action'].includes(k)) datos[k] = val.slice(0, 2000);
  if (ver.codigo) datos.inv = ver.codigo; // con link personal, la respuesta queda atada a ese invitado
  if (ver.dueno) datos.prueba = '1'; // la mandó el dueño probando: el panel la marca y la deja borrar
  // Aforo completo: no entran más confirmaciones de asistencia (los "no voy" sí)
  // README (ronda 86): se cuenta con esta respuesta incluida (sus acompañantes también; si cambia la suya, reemplaza la anterior)
  if (accion === 'rsvp' && datos.asiste === 'Si') {
    const tope = topeConfirmaciones(ev);
    if (tope && personasConfirmadas([{ tipo: 'rsvp', datos, creado: new Date().toISOString() }, ...await almacen.respuestas(ev.id)]) > tope) return json({ result: 'error', lleno: true }, 409);
  }
  // README (ronda 169): la canción elegida en la confirmación queda con las de «Sugerir canciones» (y suma su voto)
  const cTit = String(f.get('cancion_titulo') || '').slice(0, 120);
  if (accion === 'rsvp') { for (const k of ['cancion_titulo', 'cancion_artista', 'cancion_tapa']) delete datos[k]; }
  const rid = await almacen.guardarRespuesta(eventoId, accion, datos);
  // README (ronda 173): sin lista de invitados y con el pase activado, quien confirma recibe su pase de entrada (link con QR)
  let pase = null;
  if (accion === 'rsvp' && rid && datos.asiste === 'Si' && !ver.codigo && !datos.prueba && !usaLista(ev.datos) && ev.datos.admin?.checkin) {
    pase = `${await origenEvento(env, new URL(request.url), ev)}/mesa/${ev.id}/pase/r${rid}.${await firmaPase(ev.id, rid, secretoDe(env))}`;
  }
  if (accion === 'rsvp' && cTit && conBuscador(ev.id, ev.datos)) {
    await cancionesApi.guardarCancion(env, ev, { titulo: cTit, artista: f.get('cancion_artista'), tapa: f.get('cancion_tapa'), nombre: datos.nombre, inv: ver.codigo, votante: ver.codigo || `rsvp-${String(datos.inv || '').slice(0, 30)}`, prueba: !!datos.prueba }).catch((e) => console.error('[cancion rsvp]', e));
  }
  if (accion === 'rsvp' && !datos.prueba && ev.datos.admin?.avisoRespuestas === 'cada') await avisoRespuesta(env, ev, datos).catch((e) => console.error('[aviso rsvp]', e));
  return json({ result: 'ok', ...(pase ? { pase } : {}) });
}

async function invitadosCSV(env, request, url) {
  const cabecera = 'id,nombre,pases,mesa';
  const vacio = new Response(cabecera + '\n', { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store' } });
  const id = url.searchParams.get('e') || '', inv = url.searchParams.get('inv') || '';
  if (!id || !inv) return vacio;
  const almacen = almacenDe(env);
  const ev = await almacen.evento(id);
  if (!ev || !usaLista(ev.datos)) return vacio;
  const ver = await puedeVer({ ev, request, secreto: secretoDe(env) });
  if (!ver.ok || (ver.codigo && ver.codigo !== inv)) return vacio;
  // Solo la fila de quien abrió su link, y nunca el PIN
  const i = await almacen.invitado(id, inv);
  if (!i) return vacio;
  const celda = (x) => { const s = String(x ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const mesa = ev.datos.acceso?.verMesa !== false || ev.datos.admin?.checkin ? i.mesa : ''; // README (ronda 179)
  return new Response(`${cabecera}\n${[i.codigo, i.nombre, i.pases, mesa].map(celda).join(',')}\n`, { headers: { 'content-type': 'text/csv; charset=utf-8', 'cache-control': 'no-store' } });
}

// Tipografía y colores del modelo para las páginas sueltas (acceso, Buscá tu mesa): sus fuentes y su
// tema.css (las variables --fuente-titulos, --fuente-texto, --color-principal). Un modelo puede fijarlas
// en modelo.json → "acceso": { "css": [...] }.
async function estilosModelo(env, ev, url) {
  // README (ronda 57): con diseño propio activo, el modelo base y sus archivos propios (tema.css subido, etc.)
  const pp = propioDe(ev.datos);
  const mid = pp?.base || ev.modelo;
  let m = null; try { m = (pp && await leerPropio(env, ev.id, 'modelo.json', 'json')) || await modeloJSON(env, mid, url.origin, ev.tipo); } catch { /* sin modelo */ }
  if (!m) return [];
  const propia = (x) => (pp ? String(x).replace(`/modelos/${mid}/`, `${rutaPropia(ev.id, pp)}/`) : x);
  // README (ronda 51): con su hoja de fuentes (catalogo.css: Dantina y las demás), si no, la letra de los nombres no cargaba
  if (Array.isArray(m.acceso?.css)) return [...new Set([...(m.tarjetas?.fuentes?.css || []), ...m.acceso.css])].map(propia);
  return [...[].concat(m.tarjetas?.fuentes?.css || []), `/modelos/${mid}/tema.css`].map(propia); // README (ronda 51): la lista de hojas, no un arreglo adentro
}

// README (ronda 95): letra y color de los nombres en acceso/PIN y Buscá tu mesa (catálogo: la del modelo; a medida y
// corporativo: Kaushan Script en negro). Ver src/lib/estilo-nombres.js
async function nombresEstiloDe(env, ev, url) {
  if (esMedida(ev)) return estiloNombres(null, { medida: true });
  const mid = propioDe(ev.datos)?.base || ev.modelo;
  let m = null; try { m = mid && await modeloJSON(env, mid, url.origin, ev.tipo); } catch { /* sin modelo */ }
  return estiloNombres(m ? { ...m, id: mid } : null, { medida: !m });
}

// ── Buscá tu mesa (QR de la entrada) ──────────────────────────────────
// Solo si el dueño la activó en Administración → Mesas. Se busca por nombre (3 letras
// como mínimo, hasta 6 resultados): nunca se manda la lista entera.
const sinTildes = (x) => String(x || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
async function eventoConMesas(env, id) {
  const ev = id && await almacenDe(env).evento(id);
  return ev && ev.estado === 'publicado' && ev.datos.admin?.buscaMesa ? ev : null;
}
async function paginaMesa(env, url, id, request) {
  const ev = await almacenDe(env).evento(id);
  if (!ev) return html('No encontrado', 404);
  // README (ronda 98): en el idioma elegido con el selector, el del panel o el de la invitación
  const vi = variante(ev.datos.variante), { variante: v, corto } = idiomaPagina(request, url, vi);
  const t = traductor(ev.tipo, v, v === vi ? ev.datos.textos : {});
  const empresa = ev.empresaId ? await almacenDe(env).empresa(ev.empresaId) : null;
  const marca = await marcaEfectiva(env, empresa, ev);
  // README (ronda 185): con estilo propio (Mesas → Estilo) se ve como la del organizador de mesas (foto, colores, tipografía)
  const em = ev.datos.admin?.estiloMesa || (url.searchParams.has('vista') ? {} : null);
  if (em && typeof em === 'object') {
    const pie = marca?.blanca ? pieChico(marca, '') : null;
    return html(paginaBuscar({ m: { estilo: em, titulo: nombresDe(ev.datos.nombres), subtitulo: eventoDe(ev.tipo, v), fecha: ev.datos.celebracion?.fecha || '' }, t, lang: corto,
      buscar: `/api/mesa?e=${encodeURIComponent(ev.id)}`, pie, selector: selectorIdioma(corto), activa: !!(await eventoConMesas(env, id)) || url.searchParams.has('vista') }), 200,
    { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
  }
  const neM = await nombresEstiloDe(env, ev, url); // README (ronda 151): con Dantina, ❤ en lugar de &
  return html(mesaHTML({ t, id: ev.id, nombres: conCorazon(nombresDe(ev.datos.nombres), neM.fuente), evento: eventoDe(ev.tipo, v), lang: corto, activa: !!(await eventoConMesas(env, id)), nombresEstilo: neM, marca: await marcaEfectiva(env, empresa, ev), selector: selectorIdioma(corto) }), 200,
    { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
}
// README (ronda 173): pase de entrada de quien confirmó sin lista de invitados. El QR es este mismo link; la recepción lo lee
// y encuentra la confirmación (r<id>). La firma evita que se puedan ver los pases de otros cambiando el número.
async function paginaPase(env, url, id, codigo, request) {
  const m = /^r(\d+)\.([A-Za-z0-9]+)$/.exec(codigo || '');
  const ev = m && await almacenDe(env).evento(id);
  const nada = () => html('<p style="font-family:sans-serif;text-align:center;padding:40px">Pase no válido.</p>', 404);
  if (!ev || m[2] !== await firmaPase(ev.id, m[1], secretoDe(env))) return nada();
  const r = await almacenDe(env).respuesta(ev.id, m[1]);
  if (!r || r.tipo !== 'rsvp' || r.datos.asiste !== 'Si') return nada();
  const vi = variante(ev.datos.variante), { variante: v, corto } = idiomaPagina(request, url, vi);
  const t = traductor(ev.tipo, v, v === vi ? ev.datos.textos : {});
  const neM = await nombresEstiloDe(env, ev, url);
  const d = r.datos, gente = d.asisten ? String(d.asisten).split(',').map((x) => x.trim()).filter(Boolean) : [d.nombre, ...acompDeResp(d)].filter(Boolean);
  return html(paseHTML({ t, nombres: conCorazon(nombresDe(ev.datos.nombres), neM.fuente), evento: eventoDe(ev.tipo, v), lang: corto, nombresEstilo: neM,
    invitado: String(d.nombre || ''), gente, mesa: d.mesa || '', link: url.origin + url.pathname, selector: selectorIdioma(corto) }), 200, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
}
const CJK = /[\u3400-\u9fff\uf900-\ufaff]/; // README (ronda 185): caracteres chinos
async function buscarMesa(env, request, url) {
  const ev = await eventoConMesas(env, url.searchParams.get('e'));
  const q = sinTildes(url.searchParams.get('q')).trim();
  // README (ronda 185): en chino, con 2 caracteres alcanza (los nombres son cortos) y se busca dentro del nombre
  if (!ev || q.length < (CJK.test(q) ? 2 : 3)) return json({ resultados: [] }, ev ? 200 : 404);
  if (env.LIMITE_PIN) {
    const { success } = await env.LIMITE_PIN.limit({ key: `mesa:${ev.id}:${request.headers.get('cf-connecting-ip') || ''}` });
    if (!success) return json({ resultados: [] }, 429);
  }
  const almacen = almacenDe(env);
  const lista = await almacen.invitados(ev.id);
  // Los acompañantes que confirmaron también encuentran su mesa (la de quien los invitó)
  const acomp = new Map();
  for (const r of await almacen.respuestas(ev.id)) {
    if (r.tipo !== 'rsvp' || !r.datos.inv || acomp.has(r.datos.inv)) continue;
    acomp.set(r.datos.inv, r.datos.asiste === 'Si' && r.datos.acompanantes && !/^no$/i.test(r.datos.acompanantes) ? String(r.datos.acompanantes).split(',').map((x) => x.trim()).filter(Boolean) : []);
  }
  const palabras = q.split(/\s+/);
  const coincide = (nombre) => { const p = sinTildes(nombre).split(/[\s-]+/); return palabras.every((w) => p.some((x) => x.startsWith(w) || (CJK.test(w) && x.includes(w)))); };
  const resultados = [];
  // README (ronda 173): sin lista de invitados, se busca entre los confirmados y sus acompañantes
  if (!lista.length) {
    for (const i of confirmadosSinLista(await almacen.respuestas(ev.id))) {
      if (coincide(i.nombre)) resultados.push({ nombre: i.nombre, mesa: i.mesa || '' });
      for (const a of i.acompanantes) if (coincide(a)) resultados.push({ nombre: a, mesa: i.mesa || '', con: i.nombre });
      if (resultados.length >= 6) break;
    }
    return json({ resultados: resultados.slice(0, 6) }, 200, { 'cache-control': 'no-store' });
  }
  for (const i of lista) {
    if (coincide(i.nombre)) resultados.push({ nombre: i.nombre, mesa: i.mesa || '' });
    for (const a of acomp.get(i.codigo) || []) if (coincide(a)) resultados.push({ nombre: a, mesa: i.mesa || '', con: i.nombre });
    if (resultados.length >= 6) break;
  }
  return json({ resultados: resultados.slice(0, 6) }, 200, { 'cache-control': 'no-store' });
}

// README (ronda 172): organizador de mesas independiente (src/mesas/): lo que necesita de acá
const mesasCtx = (env, url) => ({ alm: almacenDe(env), secreto: secretoDe(env), origen: origenPublico(env, url), traductor: (tipo, v) => traductor(tipo, variante(v)),
  pedidosCambio: (id) => pedidosCambioDe(env, id), pedirCambio: (request, ev, usuario) => pedirCambio(env, request, url, ev, almacenDe(env), usuario) }); // README (ronda 184)

// ── Puerta: check-in de los invitados el día del evento ───────────────
// /puerta/<id>?t=<token>: lista con buscador y lector de QR (el QR es el link personal
// del invitado, el mismo que muestra su "pase de entrada"). El token sale del panel.
const sinNum = (x) => (/^\d+$/.test(String(x ?? '').trim()) ? Number(x) : 0);
function personasEsperadas(i, d) {
  if (d?.asiste === 'No') return 0;
  if (d?.asiste === 'Si') {
    // README (ronda 173): los niños no se suman (van con menú y mesa aparte)
    if (/^\d+$/.test(String(d.personas || ''))) return Number(d.personas);
    const acomp = d.acompanantes && !/^no$/i.test(d.acompanantes) ? String(d.acompanantes).split(',').filter((x) => x.trim()).length : 0;
    return 1 + acomp;
  }
  // README (ronda 78): sin responder no se espera a nadie (se cuentan aparte como posibles)
  return 0;
}
function personasPosibles(i) {
  const familia = String(i.integrantes || '').split(',').filter((x) => x.trim()).length;
  return Math.max(1, familia) + (Number(i.pases) || 0);
}
async function eventoPuerta(env, id, t) {
  const ev = id && await almacenDe(env).evento(id);
  if (!ev || !t) return null;
  if (ev.producto === 'mesas' && ev.estado !== 'publicado') return null; // README (ronda 185): el organizador sin pagar no tiene control de acceso
  return igual(t, await tokenPuerta(ev, secretoDe(env))) ? ev : null;
}
// README (ronda 173): sin lista de invitados, Mesas, Buscá tu mesa y Recepción usan las confirmaciones: cada «Sí» es un
// invitado (código r<id de la respuesta>) con sus acompañantes; la mesa y la llegada quedan guardadas en la respuesta.
const acompDeResp = (d) => (d.acompanantes && !/^no$/i.test(d.acompanantes) ? String(d.acompanantes).split(',').map((x) => x.trim()).filter(Boolean) : []);
function confirmadosSinLista(respuestas) {
  const vistos = new Set(), out = [];
  for (const r of respuestas) {
    if (r.tipo !== 'rsvp' || r.datos.inv && !String(r.datos.inv).startsWith('inv-')) continue;
    const k = `${r.datos.nombre}|${r.creado}`;
    if (vistos.has(k)) continue; vistos.add(k);
    if (r.datos.asiste !== 'Si') continue;
    const d = r.datos;
    const gente = d.asisten ? String(d.asisten).split(',').map((x) => x.trim()).filter(Boolean) : [String(d.nombre || '—')];
    out.push({ codigo: `r${r.id}`, nombre: String(d.nombre || gente[0] || '—'), acompanantes: [...gente.filter((x) => x !== d.nombre), ...acompDeResp(d)], mesa: d.mesa || '',
      esperan: personasEsperadas(null, d), llegaron: Number(d.llegaron) || 0, llego: d.llego || '' });
  }
  return out;
}
async function listaPuerta(env, ev) {
  const almacen = almacenDe(env);
  const invitados0 = await almacen.invitados(ev.id);
  if (!invitados0.length && ev.producto !== 'mesas') {
    return confirmadosSinLista(await almacen.respuestas(ev.id)).map((i) => ({ codigo: i.codigo, nombre: i.nombre, mesa: i.mesa, integrantes: i.acompanantes.join(', '), respondio: 'Si',
      esperan: i.esperan, posibles: i.esperan, llegaron: i.llegaron, llego: i.llego, sinLista: true }));
  }
  const ultima = new Map();
  for (const r of await almacen.respuestas(ev.id)) if (r.tipo === 'rsvp' && r.datos.inv && !ultima.has(r.datos.inv)) ultima.set(r.datos.inv, r.datos);
  return invitados0.map((i) => {
    const d = ultima.get(i.codigo);
    return { codigo: i.codigo, nombre: i.nombre, mesa: i.mesa || '', integrantes: i.integrantes || '', respondio: ev.producto === 'mesas' ? 'Si' : d?.asiste || '',
      // README (ronda 172): en el organizador de mesas independiente no hay confirmación: se espera a todos los de la lista
      esperan: ev.producto === 'mesas' ? personasPosibles(i) : personasEsperadas(i, d), posibles: personasPosibles(i), llegaron: i.llegaron || 0, llego: i.llego || '' };
  });
}
async function paginaPuerta(env, url, id, request) {
  const ev = await eventoPuerta(env, id, url.searchParams.get('t'));
  if (!ev) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">Link no válido. Pedir uno nuevo a los anfitriones.</p>', 403);
  const empresa = ev.empresaId ? await almacenDe(env).empresa(ev.empresaId) : null;
  // README (ronda 98): en el idioma elegido con el selector, el del panel o el de la invitación
  return html(checkinHTML({ id: ev.id, t: url.searchParams.get('t'), nombres: nombresDe(ev.datos.nombres), marca: await marcaEfectiva(env, empresa, ev), idioma: idiomaPagina(request, url, variante(ev.producto === 'mesas' ? String(ev.datos.mesas?.idioma || 'es').replace('pt-br', 'pt') : ev.datos.variante)) }), 200, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' }); // README (ronda 185): el organizador, en su idioma
}
async function apiPuerta(env, request, url) {
  if (request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const ev = await eventoPuerta(env, b.e, b.t);
    if (!ev) return json({ error: 'Link no válido' }, 403);
    const n = Math.max(0, Math.min(60, parseInt(b.personas, 10) || 0));
    // README (ronda 173): sin lista, la llegada se guarda en la confirmación
    const rc = /^r(\d+)$/.exec(String(b.codigo || ''));
    if (rc) {
      const ok = await almacenDe(env).marcarRespuesta(ev.id, rc[1], { llegaron: n || null, llego: n ? new Date().toISOString() : null });
      return ok ? json({ ok: true }) : json({ error: 'No está en la lista' }, 404);
    }
    const i = await almacenDe(env).invitado(ev.id, String(b.codigo || ''));
    if (!i) return json({ error: 'No está en la lista' }, 404);
    await almacenDe(env).llegada(ev.id, i.codigo, Math.max(0, Math.min(60, parseInt(b.personas, 10) || 0)));
    return json({ ok: true });
  }
  const ev = await eventoPuerta(env, url.searchParams.get('e'), url.searchParams.get('t'));
  if (!ev) return json({ error: 'Link no válido' }, 403);
  return json({ invitados: await listaPuerta(env, ev) });
}

// ── Panel ─────────────────────────────────────────────────────────────
function igual(a, b) {
  if (typeof a !== 'string' || typeof b !== 'string' || a.length !== b.length) return false;
  let d = 0; for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return d === 0;
}

// Se entra al panel con la cuenta (si tiene acceso al evento) o con la clave del link del mail
async function eventoConClave(env, request, url, id) {
  const ev = await almacenDe(env).evento(id);
  if (!ev) return null;
  const clave = request.headers.get('x-clave') || url.searchParams.get('k') || '';
  if (clave && igual(clave, ev.clave)) {
    // Abierto con la sesión iniciada: el borrador queda guardado en "Mi cuenta" (si todavía no tiene dueño)
    if (ev.estado === 'borrador' && request.method === 'GET') {
      const u = await usuarioActual(request, env).catch(() => null);
      const alm = almacenDe(env);
      if (u && alm.sinCliente && await alm.sinCliente(ev.id)) await alm.darAcceso(ev.id, u.id, 'cliente').catch(() => {});
    }
    return ev;
  }
  const u = await usuarioActual(request, env);
  if (u && (u.esAdmin || await almacenDe(env).tieneAcceso(ev.id, u.id))) return ev;
  // README (ronda 35): el equipo de la empresa entra a todos sus eventos (los de solo lectura, a mirar)
  if (u && ev.empresaId) {
    const rol = await rolEnEmpresa(env, ev.empresaId, u.id);
    if (rol && (rol !== 'lectura' || request.method === 'GET')) return ev;
  }
  return null;
}

async function esquemaDe(env, url, ev, datos = ev.datos, { admin = false } = {}) {
  const modelo = ev.producto === 'invitacion' || (ev.modelo && ['compromiso-web', 'std-web', 'std-tarjeta'].includes(ev.producto)) ? await modeloJSON(env, ev.modelo, url.origin, ev.tipo) : null;
  return esquemaPanel({ producto: ev.producto, tipo: ev.tipo, paquete: ev.paquete, modelo, aMedida: ev.aMedida, datos,
    gratis: (ev.paquete === 'gratis' || datos.planElegido === 'gratis') && !!MODELOS.find((m) => m.id === ev.modelo && (m.gratis || MODELOS_GRATIS.includes(m.id))), disenoEnviado: disenoBloqueado(datos), // README (ronda 93): reabierto desde la consola = se puede volver a editar
    publicada: ev.estado === 'publicado', admin, empresa: !!ev.empresaId, fijos: nombresFijos(ev), albumIncluido: await albumIncluidoEmpresa(env, ev), pruebaCanciones: conBuscador(ev.id, ev.datos) }); // README (ronda 87)
}
// README (ronda 133): invitación a medida o corporativa (de un cliente, no de una empresa) con el diseño todavía sin terminar:
// el panel lleva a la página paso a paso (/medida/<id>). El administrador sigue entrando al panel.
async function aMedidaEnPasos(env, request, url, idEv) {
  const ev = await almacenDe(env).evento(idEv).catch(() => null);
  // README (ronda 144): también la Save The Date a medida (tarjeta o web): paso a paso hasta que el diseño esté listo
  if (!ev || !['a-medida', 'std-tarjeta-medida', 'std-web-medida'].includes(ev.producto) || ev.empresaId || ev.datos.medida?.listo || ev.estado === 'publicado') return null;
  // README (ronda 134): el panel viejo de a medida ya no se muestra; solo el administrador lo abre a propósito (?admin=1, desde la consola)
  if (url.searchParams.get('admin') === '1' && (await usuarioActual(request, env).catch(() => null))?.esAdmin) return null;
  return Response.redirect(new URL(`/medida/${idEv}${url.search}`, url.origin).href, 302);
}
// README (ronda 129): evento de empresa con el álbum QR incluido: Duo (pedido o publicado) o cuenta Event Studio Duo (pagada o demo)
async function albumIncluidoEmpresa(env, ev) {
  if (!ev.empresaId) return false;
  if (ev.datos?.empresa?.duo || ev.datos?.empresa?.duoPedido) return true;
  try { const x = await extrasDe(env, ev.empresaId); return !!(x.duo?.paseVence && x.duo.paseVence >= new Date().toISOString() && paseVigente(await proDe(env, ev.empresaId))); } catch { return false; }
}
// README (ronda 128): de una invitación de empresa que ya se publicó alguna vez (p. ej. la demo que volvió a borrador), los
// nombres y la fecha no cambian: solo el administrador de Amo Invitar!, si se lo piden (evita reciclarla para otro evento)
function nombresFijos(ev) {
  return ev.estado === 'publicado' || !!(ev.empresaId && (ev.datos?.empresa?.usadoEn || ev.datos?.empresa?.demoFin));
}

// Plan con el que se ve la invitación: el que ya pagó o, en el borrador, el que piden las secciones elegidas
// README (ronda 147): también publicada o activada: el cliente ve en su vista previa todo lo que prendió (el plan
// necesario, aunque no lo haya pagado); los invitados ven solo lo pagado (recortarSinPagar en la página pública)
async function planVista(env, url, ev) {
  if (ev.producto !== 'invitacion' || ev.empresaId) return ev.paquete;
  const m = MODELOS.find((x) => x.id === ev.modelo);
  const plan = planNecesario(await esquemaDe(env, url, ev), ev.datos, { gratisPosible: !!(m && (m.gratis || MODELOS_GRATIS.includes(m.id))) });
  if (plan === 'gratis' && ['gratis', 'borrador'].includes(ev.paquete)) return 'gratis'; // README (ronda 147): una Basic pagada no vuelve a Gratis
  const pagado = ['basic', 'premium', 'deluxe'].indexOf(ev.paquete);
  const necesario = ['basic', 'premium', 'deluxe'].indexOf(plan === 'gratis' ? 'basic' : plan);
  return ['basic', 'premium', 'deluxe'][Math.max(pagado, necesario, 0)];
}

// Publicar (desde el panel, o solo después del pago). Devuelve lo que falta, si falta algo.
async function publicarEvento(env, request, ev) {
  const url = new URL(request.url);
  // README (ronda 184): el organizador de mesas no tiene esquema ni link corto: al pagarlo queda activo
  if (ev.producto === 'mesas') { ev.estado = 'publicado'; ev.paquete = 'mesas'; ev.datos.mesas = { ...(ev.datos.mesas || {}), activado: new Date().toISOString() }; await almacenDe(env).guardarEvento(ev); return { ok: true, estado: ev.estado }; }
  // README (ronda 186): Álbum QR: al pagarlo, el álbum de Albunear pasa al plan pagado (Classic o Platinum)
  if (ev.producto === 'album') {
    const plan = ev.datos.albumPlan === 'platinum' ? 'platinum' : 'classic';
    ev.estado = 'publicado'; ev.paquete = plan; ev.datos.albumActivado = new Date().toISOString();
    await almacenDe(env).guardarEvento(ev);
    await albumVenta(env, ev, { plan });
    return { ok: true, estado: ev.estado };
  }
  const esquema = await esquemaDe(env, url, ev);
  const faltan = faltantes(esquema, ev.datos);
  // La Save The Date web no lleva link propio: queda en /std/<id>
  if (esquema.std && !faltan.length) { ev.estado = 'publicado'; await almacenDe(env).guardarEvento(ev); return { ok: true, estado: ev.estado, link: `${origenPublico(env, url)}/std/${ev.id}` }; }
  if (faltan.length || !ev.slug) return { faltan };
  if (modoAcceso(ev) === 'pin' && !ev.datos.acceso?.pinPorInvitado && !/^\d{4}$/.test(ev.datos.acceso?.pin || '')) return { error: 'Falta el PIN' };
  // README (ronda 31): el vencimiento lo da el plan (src/vencimiento.js) y se recalcula siempre; aquí ya no se fija
  // README (ronda 161): se publica con el link corto (amoinvitar.com/<link>) y queda así para siempre. Un borrador viejo
  // con un link que ya no sirve corto (lo usa otra invitación, una página o el sitio viejo) sigue con /<tipo>/<link>.
  if (ev.estado !== 'publicado' && linkCorto(ev)) ev.datos.linkCorto = !(await slugTomado(env, almacenDe(env), ev, ev.slug, ev.id));
  ev.estado = ['invitacion', 'std-web', 'compromiso-web'].includes(ev.producto) ? 'publicado' : 'en-diseno';
  await avisarDiseno(env, url, ev);
  await almacenDe(env).guardarEvento(ev);
  if (ev.estado === 'publicado') await albumAutomatico(env, ev, paisVisitante(request) || null); // README (ronda 98)
  return { ok: true, estado: ev.estado, link: ev.estado === 'publicado' ? `${origenPublico(env, url)}${rutaInv(ev)}` : null };
}

// README (ronda 98): álbum Classic de Albunear incluido en Deluxe. Solo con el plan Deluxe ya pagado (paquete 'deluxe':
// lo pone el pago o la consola; un borrador que solo «pide» Deluxe por sus secciones sigue en 'borrador'). Los eventos
// de profesionales no lo traen (ven la propuesta de Albunear para sus clientes).
// README (ronda 111): también las invitaciones a medida y corporativas (producto 'a-medida'): pagadas quedan con paquete
// 'deluxe' igual que las de catálogo. Antes solo contaba 'invitacion' y el panel de Degasa pedía activar un álbum ya creado.
const CON_PLANES = ['invitacion', 'a-medida'];
const deluxePagada = (ev) => CON_PLANES.includes(ev.producto) && ev.paquete === 'deluxe' && !ev.empresaId;
// README (ronda 122): evento Duo de un profesional (invitación Deluxe Pro + álbum QR Platinum Pro): se marca al publicarlo
// con un crédito Duo. El álbum se administra desde el panel igual que el de Deluxe, sin nada que lleve a Albunear.
const eventoDuo = (ev) => !!ev.empresaId && !!ev.datos?.empresa?.duo;
const albumConectado = (ev) => deluxePagada(ev) || eventoDuo(ev);
// Marca del slideshow del álbum: la de Amo Invitar!; con Studio (marca blanca), ninguna
async function marcaAlbumDe(env, ev) {
  if (!ev.empresaId) return 'amoinvitar';
  return paseVigente(await proDe(env, ev.empresaId)) || blancaDeEvento(ev) ? 'none' : 'amoinvitar'; // README (ronda 181)
}
// README (ronda 126): con marca blanca el link de los invitados (y el del QR) va al dominio propio activo del profesional,
// o a amoinvitar.com si no tiene: /a/<slug> lo sirve este Worker (paginaAlbum) con la página de Albunear sin su marca.
async function linkAlbumBlanco(env, ev, slug) {
  let base = String(env.SITE_URL || 'https://amoinvitar.com').replace(/\/$/, '');
  try { const x = await extrasDe(env, ev.empresaId); if (!x.demo) { const d = await dominioDe(env, ev.empresaId).catch(() => null); if (d?.estado === 'activo' && d.host) base = `https://${d.host}`; } } catch { /* queda amoinvitar.com */ }
  return `${base}/a/${slug}`;
}
// Avisa a Albunear la marca (y el link propio con marca blanca) y deja el link del álbum de la invitación al día
async function sincronizarMarcaAlbum(env, ev, event) {
  // README (ronda 172): álbum que el cliente ya tenía en Albunear y se vinculó a mano (Azahara & Edgar): queda con su marca
  if (ev.datos.albumPropioCliente) return event;
  const marca = await marcaAlbumDe(env, ev);
  const slug = event?.slug || String(ev.datos.album?.albunear || '').split('/a/')[1];
  if (!slug) return event;
  const url = marca === 'none' ? await linkAlbumBlanco(env, ev, slug) : null;
  const esperado = url || `https://albunear.com/a/${slug}`;
  if (event && (event.brand || 'albunear') === marca && (!url || event.guestUrl === url) && ev.datos.album?.albunear === esperado && (!url || ev.datos.album?.privacidad)) return event;
  try {
    // README (ronda 127): con marca blanca, el profesional es el responsable de los datos ante los invitados (página de privacidad neutra)
    let responsable = null;
    if (url) { const emp = await almacenDe(env).empresa(ev.empresaId).catch(() => null); responsable = { nombre: emp?.marca?.nombre || emp?.nombre || '', email: await duenoAlbum(env, ev) }; }
    const r = await env.ALBUNEAR.album(ev.id, { accion: 'marca', marca, ...(url ? { url, responsable } : {}), ...(eventoDuo(ev) ? { plan: 'platinum' } : {}) });
    if (url && r?.privacidad && !ev.datos.album?.privacidad) { ev.datos.album = { ...ev.datos.album, privacidad: true }; await almacenDe(env).guardarEvento(ev); }
    // El link propio solo se usa cuando Albunear confirma que lo guardó (si todavía no tiene la marca blanca, sigue el de siempre)
    const link = r?.guestUrl || (url ? `https://albunear.com/a/${slug}` : esperado);
    if (event) { event.brand = marca; event.guestUrl = link; }
    if (ev.datos.album?.origen === 'albunear' && ev.datos.album.albunear !== link) { ev.datos.album = { ...ev.datos.album, albunear: link }; await almacenDe(env).guardarEvento(ev); }
  } catch (e) { console.error('marca álbum', e); }
  return event;
}
// El dueño del álbum: el cliente (Deluxe) o el dueño de la empresa (Duo)
async function duenoAlbum(env, ev) {
  if (ev.empresaId) {
    try { return (await env.DB.prepare("SELECT u.email FROM miembros m JOIN usuarios u ON u.id = m.usuario_id WHERE m.empresa_id = ? AND m.rol = 'duenio' LIMIT 1").bind(ev.empresaId).first())?.email || null; } catch { return null; }
  }
  return (await almacenDe(env).accesos(ev.id)).find((a) => a.rol === 'cliente')?.email || null;
}
const fechaAlbum = (ev) => ev.datos.celebracion?.fecha || ev.datos.ceremonia?.fecha || '';
const TIPO_ALB = { boda: 'boda', 15: 'quince', bautismo: 'bautizo', comunion: 'comunion', cumple: 'cumple', infantil: 'cumple', graduacion: 'graduacion', empresarial: 'corporativo' };
async function crearAlbumIncluido(env, ev, { email, pais }) {
  const d = ev.datos;
  // README (ronda 135): invitación que vino de regalo con un álbum Platinum de Albunear y pasó a Deluxe: los regalos no se
  // suman. No se crea el Classic incluido: se vincula el álbum que ya compró y se administra desde este panel como siempre.
  if (d.vinculo?.albunear) {
    const r = await env.ALBUNEAR.vincularAlbum({ evento: ev.id, album: d.vinculo.albunear, marca: await marcaAlbumDe(env, ev) });
    if (r?.album?.link) {
      ev.datos.album = { ...(ev.datos.album || {}), origen: 'albunear', albunear: r.album.link, vinculado: true };
      ev.datos.secciones = { ...(ev.datos.secciones || {}), album: true, instagram: false };
      await almacenDe(env).guardarEvento(ev);
      await sincronizarAdminsAlbum(env, ev);
    }
    return r;
  }
  // README (ronda 108): la foto de la sección del álbum (la misma que Instagram Wall) pasa a ser la portada del álbum
  let portada = null;
  const foto = d.fotosOn?.album !== false ? (d.fotos?.instagram || d.fotos?.album || '') : '';
  if (String(foto).startsWith('/media/')) {
    try { const o = await almacenDe(env).archivo(foto.slice(7)); if (o) portada = { bytes: await new Response(o.cuerpo).arrayBuffer(), tipo: o.tipo || 'image/jpeg' }; } catch (e) { console.error('portada álbum', e); }
  }
  const r = await env.ALBUNEAR.crearAlbum({ evento: ev.id, email, tipo: TIPO_ALB[ev.tipo] || 'otro', nombre1: d.nombres?.a || '', nombre2: d.nombres?.b || '',
    fecha: fechaAlbum(ev).slice(0, 10), tema: ALBUNEAR_TEMA[ev.modelo] || ev.modelo, pais, lang: String(d.variante || 'es').slice(0, 2), ...(portada ? { portada } : {}),
    // README (ronda 122): Duo → álbum Platinum; marca del slideshow (Amo Invitar!, o ninguna con Studio)
    ...(eventoDuo(ev) ? { plan: 'platinum' } : {}), marca: await marcaAlbumDe(env, ev) });
  // El álbum pasa a la invitación (sección «Álbum de fotos QR» con Albunear, en lugar de Instagram Wall)
  if (r?.album?.link) {
    ev.datos.album = { ...(ev.datos.album || {}), origen: 'albunear', albunear: r.album.link };
    ev.datos.secciones = { ...(ev.datos.secciones || {}), album: true, instagram: false };
    await almacenDe(env).guardarEvento(ev);
    // README (ronda 126): con marca blanca, el link pasa enseguida al dominio del profesional
    if ((await marcaAlbumDe(env, ev)) === 'none') { await sincronizarMarcaAlbum(env, ev, null); r.album.link = ev.datos.album.albunear; }
    await sincronizarAdminsAlbum(env, ev);
  }
  return r;
}
// README (ronda 186): Álbum QR vendido acá. Crea el álbum en Albunear una sola vez (en Gratis, o en el plan pagado) a nombre
// del dueño, y si ya existe y se pagó, lo pasa al plan. Devuelve los datos del álbum (o null si todavía no hay dueño).
async function albumVenta(env, ev, { plan = null } = {}) {
  if (!env.ALBUNEAR?.ventaAlbum) return null;
  const d = ev.datos;
  try {
    if (!d.album?.albunear) {
      const email = await duenoAlbum(env, ev);
      if (!email) return null;
      const r = await env.ALBUNEAR.ventaAlbum({ evento: ev.id, email, tipo: TIPO_ALB[ev.tipo] || 'otro', nombre1: d.nombres?.a || '', nombre2: d.nombres?.b || '',
        fecha: fechaAlbum(ev).slice(0, 10), tema: d.albumTema || '', lang: String(d.variante || 'es').slice(0, 2), pais: d.paisAlta || '', plan: plan || 'free' });
      if (!r?.album?.link) return null;
      ev.datos.album = { ...(d.album || {}), origen: 'albunear', albunear: r.album.link, venta: true };
      await almacenDe(env).guardarEvento(ev);
      if (r.nuevo || !plan) return r.album;
    }
    if (plan) await env.ALBUNEAR.album(ev.id, { accion: 'plan', nuevo: plan });
    return true;
  } catch (e) { console.error('álbum venta', e); return null; }
}
// README (ronda 139): los accesos de la invitación (pareja y administradores que carga el cliente) son también los
// administradores de su álbum en Albunear. Se manda la lista completa y Albunear la deja igual (suma, actualiza y quita los
// que vinieron de acá). Sin álbum conectado o en los eventos de profesionales (Duo) no hace nada. Nunca corta el flujo.
async function sincronizarAdminsAlbum(env, ev) {
  try {
    if (!env.ALBUNEAR?.album || ev.empresaId || !ev.datos?.album?.albunear || !(albumConectado(ev) || ev.producto === 'album') || ev.datos.albumPropioCliente) return null; // README (ronda 172): sus administradores, los de Albunear
    const almacen = almacenDe(env), info = ev.datos.accesosInfo || {};
    const lista = (await almacen.accesos(ev.id)).filter((a) => a.rol !== 'cliente')
      .map((a) => ({ email: a.email, nombre: info[a.id]?.nombre || a.nombre || '', cargo: info[a.id]?.cargo || '' }));
    return await env.ALBUNEAR.album(ev.id, { accion: 'admins', lista });
  } catch (e) { console.error('admins álbum', e); return null; }
}
// Publicada y pagada: el álbum se crea a nombre del dueño y queda vinculado, sin que el cliente tenga que entrar a
// Albunear. No se crea si eligió un álbum propio o apagó la sección. Si algo falla, queda el botón del panel.
async function albumAutomatico(env, ev, pais) {
  try {
    const d = ev.datos;
    if (!albumConectado(ev) || d.album?.albunear || d.album?.regalo || d.secciones?.album === false) return; // README (ronda 108): sin link propio
    if (!env.ALBUNEAR?.crearAlbum || !/^\d{4}-\d{2}-\d{2}/.test(fechaAlbum(ev))) return;
    const email = await duenoAlbum(env, ev);
    if (!email) return;
    await crearAlbumIncluido(env, ev, { email, pais });
  } catch (e) { console.error('albunear automático', e); }
}

// ── Empresas profesionales: contexto, panel limpio y créditos ─────────────────
async function empresaContexto(env, ev, usuario, admin) {
  const alm = almacenDe(env);
  const empresa = await alm.empresa(ev.empresaId);
  if (!empresa) return null;
  const pro = await proDe(env, ev.empresaId);
  const rol = usuario ? await rolEnEmpresa(env, ev.empresaId, usuario.id) : null;
  await marcarBlanca(env, ev, pro); // README (ronda 181)
  // README (ronda 181): la invitación publicada con el pase vigente sigue con marca blanca (panel del cliente y dominio) hasta que vence
  const studio = paseVigente(pro) || blancaDeEvento(ev);
  const marca = empresa.marca || {};
  return {
    empresa, pro, rol, studio, nombre: marca.nombre || empresa.nombre, logo: marca.logo || null, pie: marca.pie || null,
    marcaEfectiva: await marcaEfectiva(env, empresa, ev),
    // Sin la marca de Amo Invitar: el cliente final del profesional y, con Studio, también su equipo
    // README (ronda 131): el profesional y su equipo ven el panel completo (con manual); el cliente final, el limpio
    limpio: !admin && (!rol || studio),
    extras: await extrasDe(env, ev.empresaId), // README (ronda 87): DEMO y créditos de complementos
    // README (ronda 89): Studio con el dominio propio activo: los links y la miniatura muestran ese dominio
    host: await (async () => { if (!studio) return null; const x = await extrasDe(env, ev.empresaId); if (x.demo) return null; const d = await dominioDe(env, ev.empresaId).catch(() => null); return d?.estado === 'activo' ? d.host : null; })(),
    puedePublicar: admin || (!!rol && rol !== 'lectura') || !!ev.datos.empresa?.clientePublica,
    // README (ronda 122): evento Duo (con álbum QR conectado) o pedido como Duo (se publica con un crédito Duo)
    duo: eventoDuo(ev), duoPedido: !!ev.datos.empresa?.duoPedido,
  };
}
// Publicar un evento de empresa: gasta un crédito (una sola vez por evento). Devuelve una respuesta de error o null.
// README (ronda 181): la invitación publicada con el pase Studio vigente (sin DEMO) queda con marca blanca hasta que vence,
// aunque el profesional no renueve el pase. Se marca al publicar y, en las publicadas antes de este cambio, la primera vez
// que se abren (la invitación o su panel) con el pase todavía vigente.
async function marcarBlanca(env, ev, pro = undefined) {
  if (!ev?.empresaId || ev.estado !== 'publicado' || blancaDeEvento(ev) || ev.datos?.empresa?.demo) return;
  try {
    const p = pro === undefined ? await proDe(env, ev.empresaId) : pro;
    if (!paseVigente(p) || p.estado !== 'activa' || (await extrasDe(env, ev.empresaId)).demo) return;
    ev.datos.empresa = { ...(ev.datos.empresa || {}), marcaBlanca: true };
    await almacenDe(env).guardarEvento(ev);
  } catch (e) { console.error('[marca blanca]', e); }
}
async function publicarConCredito(env, request, ev, esquema, emp) {
  const aviso = (propio, ajeno) => (emp.rol ? propio : ajeno); // README (ronda 87): el equipo (también con Studio) ve el mensaje para el profesional
  if (!emp.puedePublicar) return json({ error: 'Esta invitación la publica quien organiza el evento. Pídele que lo haga.' }, 403);
  if (emp.pro && emp.pro.estado !== 'activa') return json({ error: aviso('La cuenta de la empresa está suspendida. Escribir a Amo Invitar!.', 'No se puede publicar por ahora. Consúltalo con quien organiza tu evento.') }, 403);
  const plan = await tienda.estadoPlan(env, request, ev, esquema);
  // README (ronda 87): los complementos se cubren con los créditos de complementos del profesional (si alcanzan para todos)
  if (plan.aPagar?.extras?.length) {
    const r = await cubrirComplementos(env, ev, plan.aPagar.extras);
    if (r.cubiertos.length) { ev.datos.extras = [...(ev.datos.extras || []), ...r.cubiertos]; plan.complementos = (plan.complementos || []).map((x) => ({ ...x, pagado: true })); }
  }
  const sin = (plan.complementos || []).filter((x) => !x.pagado).map((x) => x.nombre);
  if (sin.length) return json({ error: aviso(`Esta invitación incluye complementos que el crédito no cubre (${sin.join(', ')}). Quitarlos de la invitación o contratarlos con Amo Invitar!.`, `Esta invitación incluye complementos que todavía no están incluidos (${sin.join(', ')}). Consúltalo con quien organiza tu evento.`) }, 402);
  const nivel = plan.plan === 'gratis' ? 'basic' : plan.plan;
  // README (ronda 128): demo Event Studio Duo: la primera invitación se publica con el crédito Duo demo (invitación + álbum
  // QR con marca blanca) hasta el fin de la prueba; después vuelve a borrador y necesita un crédito comprado
  if (!ev.datos.empresa?.credito && !ev.datos.empresa?.demoFin && emp.extras?.demo && await usarDuoDemo(env, ev.empresaId, ev.id)) {
    ev.datos.empresa = { ...(ev.datos.empresa || {}), credito: 'duo-demo', duo: true, duoPedido: true, demo: true, demoHasta: emp.extras.demoHasta, usadoEn: new Date().toISOString() };
  }
  if (!ev.datos.empresa?.credito) {
    // README (ronda 128): invitación demo terminada que se reactiva con un crédito comprado: deja de ser demo (sin banner)
    const reactivada = !!ev.datos.empresa?.demoFin;
    if (reactivada) ev.datos.empresa = { ...ev.datos.empresa, demo: false };
    // README (ronda 122): evento pedido como Duo (invitación + álbum QR): gasta un crédito Duo y el álbum se crea al publicar
    if (ev.datos.empresa?.duoPedido) {
      if (!(await usarDuo(env, ev.empresaId, ev.id))) return json({ error: aviso('La empresa no tiene créditos Duo disponibles. Se pueden comprar desde el tablero (o quitar «Duo» del evento para publicarlo con un crédito de invitación).', 'No se puede publicar por ahora. Consúltalo con quien organiza tu evento.') }, 402);
      ev.datos.empresa = { ...(ev.datos.empresa || {}), credito: 'duo', duo: true, usadoEn: new Date().toISOString() };
      // El álbum de la demo (Gratis desde el fin de la prueba) vuelve a Platinum con lo que todavía tenga
      if (reactivada && ev.datos.album?.albunear && env.ALBUNEAR?.album) { try { await env.ALBUNEAR.album(ev.id, { accion: 'plan', nuevo: 'platinum' }); } catch (e) { console.error('álbum demo', e); } }
    } else {
      const lote = await usarCredito(env, ev.empresaId);
      if (!lote) return json({ error: aviso('La empresa no tiene créditos disponibles. Se pueden comprar desde el tablero.', 'No se puede publicar por ahora. Consúltalo con quien organiza tu evento.') }, 402);
      ev.datos.empresa = { ...(ev.datos.empresa || {}), credito: lote, usadoEn: new Date().toISOString() };
    }
  }
  const orden = ['basic', 'premium', 'deluxe'];
  if (orden.indexOf(nivel) > orden.indexOf(ev.paquete)) ev.paquete = nivel;
  // README (ronda 181): publicada con el pase Studio vigente (no DEMO): conserva la marca blanca hasta que vence
  if (paseVigente(emp.pro) && emp.pro?.estado === 'activa' && !emp.extras?.demo && !ev.datos.empresa?.demo) ev.datos.empresa = { ...(ev.datos.empresa || {}), marcaBlanca: true };
  await almacenDe(env).guardarEvento(ev);
  return null;
}

// Modelos a los que se puede cambiar (los del mismo tipo de evento)
const modelosPara = (tipo) => MODELOS.filter((m) => m.eventos.includes(tipo) && !m.std && !m.kit).map((m) => ({ id: m.id, nombre: nombreModelo(m, tipo), gratis: !!(m.gratis || MODELOS_GRATIS.includes(m.id)), simple: !!m.simple }));
const nombreTipo = (tipo) => TIPOS_EVENTO.find((t) => t.id === tipo)?.nombre || tipo;
// Para cambiar de modelo en el panel: los del mismo tipo y los de su grupo (Cumpleaños con los infantiles,
// Baby Shower con Revelación). Cada uno con el tipo de evento con el que queda.
const GRUPO_TIPO = (tipo) => { const g = TIPOS_EVENTO.find((t) => t.id === tipo)?.grupo || tipo; return TIPOS_EVENTO.filter((t) => t.id === g || t.grupo === g).map((t) => t.id); };
const modelosCambio = (tipo, producto = 'invitacion', actual = null) => {
  if (producto === 'compromiso-web') return ['boda', '15'].flatMap((t) => modelosPara(t).filter((m) => m.simple).map((m) => ({ ...m, tipo: t, tipoNombre: nombreTipo(t) })));
  // README (ronda 28): las Save The Date sueltas cambian entre los diseños de su mismo evento (y el diseño a medida)
  if (producto === 'std-web') return MODELOS.filter((m) => m.std && m.eventos.includes(tipo)).map((m) => ({ id: m.id, nombre: nombreModelo(m, tipo), gratis: false, tipo, tipoNombre: nombreTipo(tipo) }));
  if (producto === 'std-tarjeta') return MODELOS.filter((m) => CON_TARJETA_STD.has(m.id) && m.eventos.includes(tipo)).map((m) => ({ id: m.id, nombre: nombreModelo(m, tipo), gratis: false, tipo, tipoNombre: nombreTipo(tipo) }));
  if (producto !== 'invitacion') return [];
  const tipos = [tipo, ...GRUPO_TIPO(tipo).filter((t) => t !== tipo)];
  const vistos = new Set();
  // README (ronda 26): las invitaciones completas no se mezclan con las simples (Civil, Party, Pedida, Compromiso),
  // que son otro producto; una invitación vieja que ya tiene un modelo simple ve todos
  const simple = !!MODELOS.find((m) => m.id === actual)?.simple;
  return tipos.flatMap((t) => modelosPara(t).filter((m) => (simple || !m.simple) && !vistos.has(m.id) && vistos.add(m.id)).map((m) => ({ ...m, tipo: t, tipoNombre: nombreTipo(t) })));
};

const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
// ── README (ronda 162): pedidos de cambio de lo que queda fijo (link, nombres, fechas) ──────────────────────────
// El cliente lo pide desde el panel con el motivo; al equipo le llega un mail y lo aplica o rechaza con un clic desde la
// consola (/admin, «Pedidos de cambio»). Al cliente le llega la respuesta por mail y la ve en el panel. Un link cambiado
// sigue llevando a la invitación (links_viejos) y nadie más lo puede usar.
const CAMPOS_CAMBIO = { slug: 'Link', 'nombres.a': 'Primer nombre', 'nombres.b': 'Segundo nombre', 'ceremonia.fecha': 'Fecha de la ceremonia', 'celebracion.fecha': 'Fecha de la celebración' };
function camposFijos(ev) {
  const s = new Set();
  if (nombresFijos(ev)) FIJOS_PUBLICADA.forEach((c) => s.add(c));
  if (ev.datos.vinculo?.albunear) FIJOS_VINCULO.forEach((c) => s.add(c));
  if (ev.estado === 'publicado') s.add('slug');
  return Object.keys(CAMPOS_CAMBIO).filter((c) => s.has(c));
}
const leerRuta = (o, ruta) => ruta.split('.').reduce((x, k) => x?.[k], o);
const valorActual = (ev, c) => String((c === 'slug' ? ev.slug : leerRuta(ev.datos, c)) ?? '');
const filaCambio = (r) => { let d = {}; try { d = JSON.parse(r.datos || '{}'); } catch { /* vacío */ } return { id: r.id, cambios: d, motivo: r.motivo, estado: r.estado, nota: r.nota || '', creado: r.creado, resuelto: r.resuelto }; };
async function pedidosCambioDe(env, id) {
  try {
    const { results } = await env.DB.prepare("SELECT * FROM pedidos_cambio WHERE evento_id = ? AND estado != 'reemplazado' ORDER BY creado DESC LIMIT 5").bind(id).all();
    return (results || []).map(filaCambio);
  } catch { return []; }
}
const correoEquipo = (env) => String(env.ADMINS || '').split(/[,\s]+/).filter(Boolean)[0] || env.SUPPORT_EMAIL;
async function pedirCambio(env, request, url, ev, almacen, usuario) {
  const b = await request.json().catch(() => ({}));
  const motivo = String(b.motivo || '').trim().slice(0, 1000);
  if (!motivo) return json({ error: 'Cuéntanos el motivo del cambio.' }, 400);
  const cambios = {};
  for (const c of camposFijos(ev)) {
    if (!b.campos || !(c in b.campos)) continue;
    let a = String(b.campos[c] ?? '').trim();
    if (c === 'slug') a = aSlug(a);
    else if (c.endsWith('.fecha')) { if (a && !/^\d{4}-\d{2}-\d{2}$/.test(a)) return json({ error: 'Revisa la fecha.' }, 400); }
    else a = a.slice(0, 60);
    const de = valorActual(ev, c);
    if (a === de) continue;
    if (c === 'nombres.a' && !a) return json({ error: 'El nombre no puede quedar vacío.' }, 400);
    if (c === 'celebracion.fecha' && !a) return json({ error: 'Revisa la fecha.' }, 400);
    if (c === 'slug') {
      if (a.length < 3) return json({ error: 'El link necesita al menos 3 letras.' }, 400);
      if (await slugTomado(env, almacen, ev, a, ev.id)) return json({ error: 'slug', ...(await sugerirSlug(env, almacen, ev, a)) }, 409);
    }
    cambios[c] = { de, a };
  }
  if (!Object.keys(cambios).length) return json({ error: 'No hay nada para cambiar.' }, 400);
  const desde = new Date(Date.now() - 86400000).toISOString();
  const hoy = await env.DB.prepare('SELECT COUNT(*) AS n FROM pedidos_cambio WHERE evento_id = ? AND creado > ?').bind(ev.id, desde).first();
  if ((hoy?.n || 0) >= 3) return json({ error: 'Ya hay varios pedidos de hoy. Te respondemos pronto.' }, 429);
  // Uno nuevo reemplaza al que estaba pendiente (el equipo ve solo el último)
  await env.DB.prepare("UPDATE pedidos_cambio SET estado = 'reemplazado', resuelto = ? WHERE evento_id = ? AND estado = 'abierto'").bind(new Date().toISOString(), ev.id).run();
  const email = usuario?.email || (await contactoDe(env, ev.id).catch(() => null))?.email || null;
  const pid = `pc_${crypto.randomUUID().replace(/-/g, '').slice(0, 12)}`;
  await env.DB.prepare('INSERT INTO pedidos_cambio (id, evento_id, email, datos, motivo, creado) VALUES (?, ?, ?, ?, ?, ?)')
    .bind(pid, ev.id, email, JSON.stringify(cambios), motivo, new Date().toISOString()).run();
  const para = correoEquipo(env);
  if (para) {
    const empresa = ev.empresaId ? await almacen.empresa(ev.empresaId).catch(() => null) : null;
    const lineas = [
      `${ev.producto === 'mesas' ? 'Organizador de mesas' : ev.producto === 'album' ? 'Álbum QR' : 'Invitación'}: ${nombresDe(ev.datos.nombres)} · ${ev.tipo} · ${ev.estado}${empresa ? ` · profesional: ${empresa.nombre}` : ''}`,
      `Pide: ${email || '(sin mail: entró con el link del panel)'}`,
      ...Object.entries(cambios).map(([c, x]) => `${CAMPOS_CAMBIO[c]}: «${x.de || '—'}» → «${x.a || '—'}»`),
      `Motivo: ${motivo}`, '',
      `Aplicar o rechazar (un clic): ${origenPublico(env, url)}/admin#pedidos-cambio`,
      `Panel: ${origenPublico(env, url)}/${ev.producto === 'mesas' ? 'mesas/panel' : ev.producto === 'album' ? 'album/panel' : 'panel'}/${ev.id}?admin=1`,
    ];
    try { await sendEmail(env, { to: para, subject: `Pedido de cambio · ${nombresDe(ev.datos.nombres)}`, text: lineas.join('\n'), html: lineas.map((l) => `<p style="margin:0 0 6px">${escHtml(l)}</p>`).join(''), ...(email ? { replyTo: email } : {}) }); }
    catch (e) { console.error('[pedido de cambio]', e); }
  }
  return json({ ok: true, cambios: await pedidosCambioDe(env, ev.id) });
}
// Cambia el link de una invitación: si ya estaba publicada, el anterior queda guardado y sigue llevando a ella
async function cambiarLink(env, almacen, ev, nuevo) {
  if (ev.estado === 'publicado' && ev.slug && ev.slug !== nuevo) {
    await almacen.guardarLinkViejo(rutaInv(ev), ev.id);
    if (linkCorto(ev)) await almacen.guardarLinkViejo(`/${ev.tipo}/${ev.slug}`, ev.id);
  }
  ev.slug = nuevo;
  ev.datos.slug = nuevo;
}
// Consola: lista y aplicar / rechazar
async function adminPedidosCambio(env, request, url, id) {
  const u = await admin.requiereAdmin(request, env);
  const almacen = almacenDe(env);
  if (!id) {
    const { results } = await env.DB.prepare(`SELECT c.*, e.tipo, e.estado AS estado_ev, e.datos AS datos_ev, e.slug, e.empresa_id FROM pedidos_cambio c LEFT JOIN eventos e ON e.id = c.evento_id
      WHERE c.estado != 'reemplazado' ORDER BY c.estado = 'abierto' DESC, c.creado DESC LIMIT 100`).all().catch(() => ({ results: [] }));
    return json({ pedidos: (results || []).map((r) => { let d = {}; try { d = JSON.parse(r.datos_ev || '{}'); } catch { /* vacío */ }
      return { ...filaCambio(r), evento: r.evento_id, email: r.email, nombres: nombresDe(d.nombres), tipo: r.tipo, estadoEvento: r.estado_ev, profesional: !!r.empresa_id,
        link: r.slug && r.estado_ev === 'publicado' ? rutaInv({ tipo: r.tipo, slug: r.slug, estado: r.estado_ev, datos: d }) : null, campos: CAMPOS_CAMBIO }; }) });
  }
  if (request.method !== 'POST') return json({ error: 'no encontrado' }, 404);
  const b = await request.json().catch(() => ({}));
  const r = await env.DB.prepare('SELECT * FROM pedidos_cambio WHERE id = ?').bind(String(id).slice(0, 40)).first();
  if (!r) return json({ error: 'Ese pedido no existe' }, 404);
  if (r.estado !== 'abierto') return json({ error: 'Ese pedido ya está resuelto' }, 409);
  const ev = await almacen.evento(r.evento_id);
  if (!ev) return json({ error: 'La invitación ya no existe' }, 404);
  const pedido = filaCambio(r), aplicar = b.accion === 'aplicar', nota = String(b.nota || '').trim().slice(0, 600);
  const avisos = [];
  if (aplicar) {
    const c = pedido.cambios;
    if (c.slug) {
      if (await slugTomado(env, almacen, ev, c.slug.a, ev.id)) return json({ error: `El link «${c.slug.a}» ya no está libre: rechazalo con una nota o cambialo a mano` }, 409);
      await cambiarLink(env, almacen, ev, c.slug.a);
    }
    for (const [campo, x] of Object.entries(c)) {
      if (campo === 'slug') continue;
      escribirRuta(ev.datos, campo, x.a || undefined);
      if (campo.endsWith('.fecha')) { const l = ev.datos[campo.split('.')[0]]; if (l) { if (l.fecha) l.inicio = l.hora ? `${l.fecha}T${l.hora}` : l.fecha; else delete l.inicio; } }
    }
    await almacen.guardarEvento(ev);
    // El álbum de Albunear vinculado toma los mismos nombres y fecha
    if ((c['nombres.a'] || c['nombres.b'] || c['celebracion.fecha'] || c['ceremonia.fecha']) && (ev.datos.album?.albunear || ev.datos.vinculo?.albunear) && env.ALBUNEAR?.album) {
      try {
        const x = await env.ALBUNEAR.album(ev.id, { accion: 'datos', fecha: fechaAlbum(ev).slice(0, 10) || undefined, nombre1: ev.datos.nombres?.a || '', nombre2: ev.datos.nombres?.b || '' });
        avisos.push(x?.ok ? 'Álbum de Albunear actualizado' : x?.album === null ? 'Sin álbum en Albunear' : `Albunear no lo tomó (${x?.error || 'sin respuesta'}): revisalo allá`);
      } catch (e) { console.error('[cambio álbum]', e); avisos.push('Albunear no respondió: revisá el álbum allá'); }
    }
  }
  await env.DB.prepare('UPDATE pedidos_cambio SET estado = ?, nota = ?, resuelto = ? WHERE id = ?').bind(aplicar ? 'aplicado' : 'rechazado', nota || null, new Date().toISOString(), r.id).run();
  await sa.registrar(env, u, aplicar ? 'cambio.aplicar' : 'cambio.rechazar', ev.id, { cambios: pedido.cambios, nota });
  // Marca blanca de un profesional: el mail sería de Amo Invitar!, así que el cliente lo ve solo en el panel
  const blanca = ev.empresaId ? !!(await marcaEfectiva(env, await almacen.empresa(ev.empresaId).catch(() => null), ev).catch(() => null))?.blanca : false;
  if (r.email && b.avisar !== false && !blanca) {
    try {
      const idioma = await idiomaPara(env, r.email, { evento: ev.id, variante: ev.datos?.variante });
      const link = aplicar && pedido.cambios.slug && ev.estado === 'publicado' ? `${ev.empresaId && (await dominioDe(env, ev.empresaId).catch(() => null))?.estado === 'activo' ? `https://${(await dominioDe(env, ev.empresaId)).host}` : origenPublico(env, url)}${rutaInv(ev)}` : null;
      await sendEmail(env, { to: r.email, ...mailCambioResuelto(env, { idioma, aplicado: aplicar, nombres: nombresDe(ev.datos.nombres), nota, link, url: `${origenPublico(env, url)}/panel/${ev.id}` }) });
    } catch (e) { console.error('[cambio aviso]', e); }
  }
  return json({ ok: true, avisos });
}

const aSlug = (s) => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/&/g, 'y').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 40);

// README (ronda 31): un link nuevo no puede ser el de una invitación vieja de un cliente (las carpetas del sistema
// anterior, como /boda/sofi-y-ale/): se mira en el bucket del sitio viejo o, si todavía no está, en el hosting
const legadoVisto = new Map();
// README (ronda 161): k es '<tipo>/<link>' o, para el link corto, solo '<link>' (carpetas y páginas de la raíz del sitio viejo)
async function slugDelLegado(env, k) {
  if (legadoVisto.has(k)) return legadoVisto.get(k);
  let ocupado = false;
  try {
    if (env.LEGADO) ocupado = !!((await env.LEGADO.head(`${k}/index.html`)) || (await env.LEGADO.head(`${k}.html`)));
    else if (env.ORIGEN_ANTIGUO && !env.MODO_LOCAL) {
      const pedir = (p) => fetch(new URL(p, env.ORIGEN_ANTIGUO), { method: 'HEAD', redirect: 'manual', signal: AbortSignal.timeout(2500) }).then((r) => r.status);
      // Si el hosting contesta 200 también a una carpeta inventada (página de error "blanda"), la prueba no sirve
      if (!legadoVisto.has('_control')) legadoVisto.set('_control', (await pedir(`/boda/no-existe-${Date.now()}/`)) === 200);
      ocupado = !legadoVisto.get('_control') && (await pedir(`/${k}/`)) === 200;
    }
  } catch { /* sin respuesta: no se bloquea */ }
  legadoVisto.set(k, ocupado);
  return ocupado;
}
// README (ronda 161): el link corto tiene que ser único entre todas las invitaciones y no chocar con la web ni con el sitio viejo
async function slugTomado(env, almacen, ev, slug, id) {
  if (!linkCorto(ev)) return (await almacen.slugOcupado(ev.tipo, slug, id)) || slugDelLegado(env, `${ev.tipo}/${slug}`);
  return reservado(slug) || (await almacen.slugEnUso(slug, id)) || (await slugDelLegado(env, slug)) || slugDelLegado(env, `${ev.tipo}/${slug}`);
}
async function sugerirSlug(env, almacen, ev, pedido) {
  const n = ev.datos.nombres || {};
  const A = aSlug(n.a), B = aSlug(n.b);
  let s = aSlug(pedido);
  let ideas;
  if (linkCorto(ev)) {
    // README (ronda 161): juana-y-pedro, martina-15, juan-40… con el idioma de la invitación
    ideas = [s, ...propuestas(ev), s && `${s}-${String(ev.datos.celebracion?.fecha || '').slice(0, 4)}`, s && `${s}-2`, s && `${s}-3`];
  } else {
    const fecha = (ev.datos.celebracion?.inicio || ev.datos.std?.fecha || '').slice(0, 10);
    const [a, m, d] = fecha.split('-');
    ideas = [
      s, a && `${s}-${a}`, d && `${s}-${+d}-${MESES[+m - 1]}`,
      A && B && `${A}-y-${B}`, A && B && `${B}-y-${A}`, A && B && `${A}-${B}`, A && B && `${A}${B}`,
      A && !B && `${A}-${ev.tipo === '15' ? 'mis-15' : ev.tipo}`, `${s}-${ev.tipo}`,
    ];
  }
  ideas = [...new Set(ideas.filter((x) => x && x.length >= 3 && !/^-|-$|^\d{4}$/.test(x)))];
  const libres = [];
  for (const x of ideas) {
    if (!(await slugTomado(env, almacen, ev, x, ev.id))) libres.push(x);
    if (libres.length >= 5) break;
  }
  // Sin nada escrito (primera vez): la primera propuesta libre
  if (!s && libres.length) return { pedido: libres[0], disponible: true, alternativas: libres.slice(1, 4) };
  return { pedido: s, disponible: libres[0] === s, alternativas: libres.filter((x) => x !== s).slice(0, 4) };
}

const TIPOS_ARCHIVO = { 'image/jpeg': 'jpg', 'image/webp': 'webp', 'image/png': 'png', 'audio/mpeg': 'mp3', 'video/mp4': 'mp4' };
// README (ronda 64): las fotos llegan achicadas desde el panel; más de 2 MB es una foto sin achicar
const MAX_MB = { mp3: 12, mp4: 40, jpg: 2, png: 2, webp: 2 };

// Playlist de Spotify: se lee la lista de canciones al cambiar el link (o forzada: para traer las canciones nuevas)
async function leerSpotify(datos, forzar = false) {
  const pl = datos.playlist;
  if (!pl) return;
  if (!pl.link) { for (const k of ['pistas', 'cantidad', 'minutos', 'nombre', 'leidoDe', 'leidoEn']) delete pl[k]; return; }
  if (pl.leidoDe === pl.link && !forzar) return;
  const r = await leerPlaylist(pl.link, { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(5000) }) }).catch(() => null);
  if (r) Object.assign(pl, { pistas: r.pistas, cantidad: r.cantidad, minutos: r.minutos, nombre: r.nombre });
  else if (!forzar) for (const k of ['pistas', 'cantidad', 'minutos', 'nombre']) delete pl[k]; // al refrescar, si Spotify no responde queda la lista anterior
  pl.leidoDe = pl.link; pl.leidoEn = Date.now();
  return !!r;
}
// README (ronda 81): las canciones que se suman a la playlist en Spotify aparecen solas en la invitación: al abrirla, si la
// lista se leyó hace más de 30 minutos, se vuelve a leer (sin demorar la página) y se guarda solo la playlist
const REFRESCO_PLAYLIST = 30 * 60 * 1000;
async function refrescarPlaylist(env, id) {
  const almacen = almacenDe(env);
  const ev = await almacen.evento(id);
  if (!ev?.datos.playlist?.link) return { ok: false };
  const antes = JSON.stringify(ev.datos.playlist.pistas || []);
  const ok = await leerSpotify(ev.datos, true);
  await almacen.guardarEvento(ev);
  return { ok, cambio: JSON.stringify(ev.datos.playlist.pistas || []) !== antes };
}

// Link de Google Maps de cada lugar → lo que necesita el mapa (se lee una vez por link)
async function leerMapas(datos) {
  for (const p of ['ceremonia', 'celebracion', 'previo']) { // README (ronda 141): también el lugar extra
    const l = datos[p];
    if (!l) continue;
    if (!l.mapaLink) { delete l.mapaQ; delete l.mapaLL; delete l.mapaDe; continue; }
    if (l.mapaDe === l.mapaLink) continue;
    const r = await resolverMapa(l.mapaLink, { fetch: (u, o) => fetch(u, { ...o, signal: AbortSignal.timeout(4000) }) }).catch(() => null);
    if (r) { l.mapaQ = r.q; if (r.ll) l.mapaLL = r.ll; else delete l.mapaLL; } else { delete l.mapaQ; delete l.mapaLL; }
    l.mapaDe = l.mapaLink;
  }
}

// README (ronda 186): pedidos al álbum de Albunear (Administración → Álbum QR, el panel del Álbum QR vendido aparte y el slideshow)
async function proxyAlbumQr(env, request, ev, almacen) {
  if (!(albumConectado(ev) || ev.producto === 'album') || !ev.datos.album?.albunear) return json({ error: 'El álbum QR se activa con el plan Deluxe pagado.' }, 402);
  if (!env.ALBUNEAR?.album) return json({ error: 'Albunear no responde en este momento. Prueba en un rato.', sinPuerta: true }, 503);
  const b = await request.json().catch(() => ({}));
  // README (ronda 122): también ajustes de textos, diseño, borrar y pasar a Platinum (solo Deluxe, con 5 % de descuento)
  const ACCIONES = ['info', 'media', 'lote', 'ajustes', 'zip', 'entrar', 'qr', 'diseno', 'borrar', 'mejora', 'estilos', 'estilo', 'encuadre', 'portada', 'firmas', 'firma', 'momentos'];
  if (!ACCIONES.includes(b.accion)) return json({ error: 'Acción desconocida' }, 400);
  // Los profesionales y sus clientes no salen de Amo Invitar!: ni panel de Albunear ni pago allá
  if (ev.empresaId && ['entrar', 'mejora'].includes(b.accion)) return json({ error: 'No disponible' }, 403);
  if (b.accion === 'mejora' && !deluxePagada(ev)) return json({ error: 'No disponible' }, 403);
  if (ev.producto === 'album' && ['entrar', 'mejora', 'borrar'].includes(b.accion)) return json({ error: 'No disponible' }, 403); // README (ronda 186)
  const texto = (x, max) => (x === null ? null : typeof x === 'string' ? x.trim().slice(0, max) : undefined);
  const pedido = { accion: b.accion, filtro: b.filtro, orden: b.orden, desde: b.desde, cantidad: b.cantidad, ids: b.ids, que: b.que, pestana: b.pestana, lang: b.lang,
    ...(typeof b.guestsCanView === 'boolean' ? { guestsCanView: b.guestsCanView } : {}), ...(b.moderation ? { moderation: b.moderation } : {}),
    ...(texto(b.coverTitle, 80) !== undefined ? { coverTitle: texto(b.coverTitle, 80) } : {}),
    ...(texto(b.qrSub, 60) !== undefined ? { qrSub: texto(b.qrSub, 60) } : {}),
    ...(texto(b.welcome, 600) !== undefined ? { welcome: texto(b.welcome, 600) } : {}),
    // README (ronda 154): clave del álbum ('' = sin clave) y libro de visitas abierto o cerrado
    ...(b.accion === 'ajustes' && (typeof b.accessCode === 'string' || b.accessCode === null) ? { accessCode: String(b.accessCode || '').trim().slice(0, 20) } : {}),
    ...(b.accion === 'ajustes' && typeof b.guestbookOpen === 'boolean' ? { guestbookOpen: b.guestbookOpen } : {}),
    // README (ronda 186 b): Ajustes completo en el Álbum QR vendido acá (ciudad, país y link del álbum)
    ...(b.accion === 'ajustes' && ev.producto === 'album' && typeof b.city === 'string' ? { city: b.city.trim().slice(0, 80) } : {}),
    ...(b.accion === 'ajustes' && ev.producto === 'album' && /^[A-Z]{2}$/.test(b.country || '') ? { country: b.country } : {}),
    ...(b.accion === 'ajustes' && ev.producto === 'album' && /^[a-z0-9-]{3,50}$/.test(b.slug || '') ? { slug: b.slug } : {}),
    ...(b.accion === 'mejora' ? { porcentaje: 5 } : {}),
    // README (ronda 125): pestaña Diseño sin iframe (estilo, encuadre y foto de portada en base64, ya optimizada en el navegador)
    ...(b.accion === 'estilo' ? { theme: String(b.theme || '').slice(0, 40) } : {}),
    ...(b.accion === 'encuadre' ? { pos: String(b.pos || '').slice(0, 20), ...(b.posM ? { posM: String(b.posM).slice(0, 20) } : {}) } : {}),
    ...(b.accion === 'portada' ? (b.quitar ? { quitar: true } : bytesDe(b)) : {}),
    // README (ronda 154): portada del álbum Momentos (Platinum): info · encuadre · portada · quitar
    // README (ronda 156): la pestaña Momentos completa (lista, momentos, fotos, subidas por el Worker y ajustes)
    ...(b.accion === 'momentos' ? { que: ['info', 'encuadre', 'portada', 'quitar', 'lista', 'crear', 'editar', 'borrarMomento', 'fotos', 'subidas', 'completar', 'ajustes'].includes(b.que) ? b.que : 'info',
      ...(['crear', 'editar'].includes(b.que) && typeof b.title === 'string' ? { title: b.title.trim().slice(0, 60) } : {}),
      ...(['editar', 'borrarMomento', 'completar'].includes(b.que) ? { id: String(b.id || '').slice(0, 20), ...(['up', 'down'].includes(b.move) ? { move: b.move } : {}) } : {}),
      ...(b.que === 'fotos' ? { ids: [].concat(b.ids || []).map(String).slice(0, 500), action: String(b.action || '').slice(0, 10), ...(b.moment ? { moment: String(b.moment).slice(0, 20) } : {}) } : {}),
      ...(b.que === 'subidas' ? { moment: String(b.moment || '').slice(0, 20), items: [].concat(b.items || []).slice(0, 40) } : {}),
      ...(b.que === 'ajustes' ? Object.fromEntries(['download', 'slideshow', 'guests', 'public'].filter((k) => typeof b[k] === 'boolean').map((k) => [k, b[k]])) : {}),
      ...(b.que === 'encuadre' ? { pos: String(b.pos || '').slice(0, 20), posM: String(b.posM || '').slice(0, 20) } : {}),
      ...(b.que === 'portada' ? bytesDe(b) : {}) } : {}),
    ...(eventoDuo(ev) ? { plan: 'platinum' } : {}) };
  let r;
  try { r = await env.ALBUNEAR.album(ev.id, pedido); } catch (e) { console.error('albunear album', e); return json({ error: 'Albunear no responde en este momento. Prueba en un rato.' }, 502); }
  if (!r || r.album === null) return json({ error: 'Todavía no hay un álbum creado para esta invitación.', sinAlbum: true }, 404);
  // README (ronda 123): si Albunear todavía no tiene publicada una acción nueva (diseno, borrar, mejora), responde
  // err.badData: se muestra un aviso legible en lugar del código.
  if (r.error === 'err.badData' && ['diseno', 'borrar', 'mejora', 'estilos', 'estilo', 'encuadre', 'firmas', 'firma', 'momentos'].includes(b.accion)) return json({ error: 'Esta función estará disponible en unos minutos. Prueba más tarde.', codigo: r.error }, 503);
  // README (ronda 154): si Albunear todavía no tiene publicada la clave del álbum o el libro abierto/cerrado, los ignora sin
  // error: se avisa en lugar de mostrar «Guardado» sin haberlo guardado
  if (b.accion === 'ajustes' && r.event && ((pedido.accessCode !== undefined && String(r.event.accessCode ?? '') !== pedido.accessCode)
    || (pedido.guestbookOpen !== undefined && r.event.guestbookOpen !== pedido.guestbookOpen))) return json({ error: 'Esta función estará disponible en unos minutos. Prueba más tarde.' }, 503);
  // Mensajes de Albunear que llegan como código (reglas del plan del álbum)
  const ERR_ALBUM = { 'err.upgradeCover': 'La foto de portada está incluida en el álbum Platinum.', 'err.upgradePremium': 'Ese diseño está incluido en el álbum Platinum.',
    'err.upgradeThemes': 'Los diseños están incluidos en los álbumes Classic y Platinum.',
    'err.upgradeCode': 'La clave del álbum está incluida en los álbumes Classic y Platinum.', 'err.codeFormat': 'De 4 a 20 letras o números. Si la cambias, hay que volver a escribirla.',
    'mo.err.platinum': 'El álbum Momentos está incluido en el álbum Platinum.', 'mo.err.title': 'Escribe el nombre del momento.',
    'mo.err.full': 'El álbum Momentos ya tiene todas las fotos que admite.', 'mo.err.tooMany': 'Se pueden crear hasta 50 momentos.',
    'mo.err.format': 'Solo se pueden subir fotos.', 'mo.err.noMoment': 'Ese momento ya no existe.', 'err.notUploaded': 'La foto no terminó de subir. Prueba de nuevo.' };
  if (r.error) return json({ error: ERR_ALBUM[r.error] || r.error, codigo: r.error }, r.status || 400);
  // La marca del slideshow sigue al nivel del profesional (si pasa a Studio, sin logos; si vuelve a Pro, Amo Invitar!)
  if (b.accion === 'info' && r.event && env.ALBUNEAR.album) {
    await sincronizarAdminsAlbum(env, ev); // README (ronda 139): al abrir el álbum, los accesos quedan al día (cubre los cargados antes)
    // README (ronda 126): marca y, con marca blanca, link propio de los invitados (también el del QR)
    await sincronizarMarcaAlbum(env, ev, r.event);
    if (r.album && r.event.guestUrl) r.album.link = r.event.guestUrl;
  }
  // README (ronda 154): la clave del álbum queda en la invitación (se muestra junto al botón del álbum)
  if (['info', 'ajustes'].includes(b.accion) && r.event) {
    const clave = r.event.codeRequired ? String(r.event.accessCode || '') : '';
    if ((ev.datos.album?.clave || '') !== clave) {
      ev.datos.album = { ...(ev.datos.album || {}), clave: clave || undefined };
      await almacen.guardarEvento(ev);
    }
  }
  // Borrado: la invitación vuelve a la sección sin álbum (se puede crear uno nuevo después)
  if (b.accion === 'borrar') {
    const { albunear, ...resto } = ev.datos.album || {};
    ev.datos.album = resto;
    ev.datos.secciones = { ...(ev.datos.secciones || {}), album: false };
    await almacen.guardarEvento(ev);
  }
  return json(r);
}
// README (ronda 186 b) · Demo del Álbum QR: la copia de demo de Albunear (Emma y Leo, Platinum, con fotos, videos, mensajes y Momentos;
// se borra sola a las 3 h) unida a un evento de demo de acá (producto «album», datos.demo), así se ve con el panel de Amo Invitar!.
// La misma copia se reusa mientras dure (el navegador guarda id y clave). Hasta 15 copias nuevas por hora y dirección.
async function demoAlbumQr(env, request, url) {
  if (!env.ALBUNEAR?.demoAlbum) return json({ error: 'El demo no está disponible en este momento.' }, 503);
  const b = await request.json().catch(() => ({}));
  const alm = almacenDe(env);
  if (b.id && b.clave) {
    const ev = await alm.evento(String(b.id).slice(0, 40)).catch(() => null);
    if (ev && ev.producto === 'album' && ev.datos.demo && igual(String(b.clave), ev.clave) && Date.parse(ev.datos.demoHasta || 0) > Date.now() + 10 * 60000 && !b.nuevo) {
      return json({ id: ev.id, clave: ev.clave, invitado: ev.datos.album.albunear, nombres: ev.datos.nombres, fecha: ev.datos.celebracion?.fecha || '', panel: `/album/panel/${ev.id}?k=${ev.clave}` });
    }
  }
  if (env.LIMITE_PIN) {
    const { success } = await env.LIMITE_PIN.limit({ key: `demoalb:${request.headers.get('cf-connecting-ip') || ''}` });
    if (!success) return json({ error: 'Demasiados intentos. Probar en unos minutos.' }, 429);
  }
  const variante = varianteVisitante(request);
  const ev = { id: `ev_${randomId(5)}`, producto: 'album', tipo: 'boda', modelo: null, paquete: 'platinum', aMedida: null, estado: 'publicado', clave: randomId(16), empresaId: null, slug: null,
    datos: { variante, demo: true, albumPlan: 'platinum', nombres: { a: 'Emma', b: 'Leo' }, celebracion: {}, album: {} } };
  let r;
  try { r = await env.ALBUNEAR.demoAlbum({ evento: ev.id, lang: String(variante || 'es').slice(0, 5) }); } catch (e) { console.error('demo álbum', e); return json({ error: 'El demo no está disponible en este momento.' }, 503); }
  ev.datos.nombres = { a: r.nombres?.a || 'Emma', b: r.nombres?.b || 'Leo' };
  ev.datos.celebracion = { fecha: r.fecha, inicio: r.fecha };
  ev.datos.album = { origen: 'albunear', albunear: r.album.link, venta: true };
  ev.datos.demoHasta = new Date((r.hasta || Math.floor(Date.now() / 1000) + 3 * 3600) * 1000).toISOString();
  await alm.guardarEvento(ev);
  return json({ id: ev.id, clave: ev.clave, invitado: r.album.link, nombres: ev.datos.nombres, fecha: r.fecha, panel: `/album/panel/${ev.id}?k=${ev.clave}` });
}

// README (ronda 186) · API del panel del Álbum QR vendido acá (/api/panel/<id>[/albumqr]). El álbum vive en Albunear
// (Socios.ventaAlbum): se crea en Gratis la primera vez que el dueño abre el panel y pasa a Classic o Platinum al pagar.
//   GET  → datos del panel · PUT { plan, tipo, nombres, fecha } (nombres y fecha solo sin pagar) · POST albumqr → el álbum
// README (ronda 95/139, 186 b): accesos (pareja y hasta 3 administradores) de una invitación o de un Álbum QR vendido acá
async function accesosEvento(env, request, url, ev, usuario, admin) {
  const almacen = almacenDe(env);
  const lista = await almacen.accesos(ev.id);
  const clave = request.headers.get('x-clave') || url.searchParams.get('k') || '';
  const mio = usuario && lista.find((a) => a.id === usuario.id);
  const gestiona = igual(clave, ev.clave) || admin || ['cliente', 'pareja'].includes(mio?.rol);
  const LIMITE = { pareja: ev.tipo === 'boda' ? 1 : 0, admin: 3 };
  // README (ronda 95): nombre y cargo de cada acceso (wedding planner, organizador…), guardados en el evento
  const info = ev.datos.accesosInfo || {};
  if (request.method === 'GET') return json({ accesos: lista.map(({ id: uid, email, nombre, rol }) => ({ id: uid, email, nombre: info[uid]?.nombre || nombre, cargo: info[uid]?.cargo || '', rol })), gestiona, limite: LIMITE, yo: usuario?.id || null });
  if (!gestiona) return json({ error: 'Solo el titular o la pareja pueden cambiar los accesos.' }, 403);
  if (request.method === 'DELETE') {
    const uid = url.searchParams.get('u') || '';
    if (lista.find((a) => a.id === uid)?.rol === 'cliente') return json({ error: 'El titular no se puede quitar.' }, 400);
    await almacen.quitarAcceso(ev.id, uid);
    if (ev.datos.accesosInfo?.[uid]) { delete ev.datos.accesosInfo[uid]; await almacen.guardarEvento(ev); }
    await sincronizarAdminsAlbum(env, ev); // README (ronda 139): también en el álbum de Albunear
    return json({ ok: true });
  }
  if (request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const email = String(b.email || '').trim().toLowerCase().slice(0, 200);
    const rol = b.rol === 'pareja' ? 'pareja' : 'admin';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json({ error: 'El mail no parece válido.' }, 400);
    if (lista.some((a) => a.email === email)) return json({ error: 'Ese mail ya tiene acceso.' }, 400);
    if (lista.filter((a) => a.rol === rol).length >= LIMITE[rol]) return json({ error: rol === 'pareja' ? 'Ya hay una pareja con acceso.' : 'Ya hay 3 administradores. Quitar uno para sumar otro.' }, 400);
    const u = await crearUsuario(env, email);
    await almacen.darAcceso(ev.id, u.id, rol);
    const nombreAcc = String(b.nombre || '').trim().slice(0, 80), cargo = String(b.cargo || '').trim().slice(0, 60);
    if (nombreAcc || cargo) { ev.datos.accesosInfo = { ...(ev.datos.accesosInfo || {}), [u.id]: { nombre: nombreAcc, cargo } }; await almacen.guardarEvento(ev); }
    await sincronizarAdminsAlbum(env, ev); // README (ronda 139): también en el álbum de Albunear
    const base = String(env.SITE_URL || url.origin).replace(/\/$/, '');
    await sendEmail(env, { to: email, ...mailNuevoAcceso(env, { idioma: await idiomaPara(env, email, { request }), nombres: nombresDe(ev.datos.nombres) || '', rol, quien: mio?.nombre || mio?.email || '',
      url: `${base}/entrar?siguiente=${encodeURIComponent(`/panel/${ev.id}`)}` }) }).catch((e) => console.error('[acceso]', e));
    return json({ ok: true });
  }
  return null;
}

async function apiAlbum(env, request, url, ev, accion) {
  const almacen = almacenDe(env);
  const usuario = await usuarioActual(request, env).catch(() => null);
  const admin = !!usuario?.esAdmin && request.headers.get('x-como-cliente') !== '1';
  if (accion === 'albumqr' && request.method === 'POST') {
    if (!ev.datos.album?.albunear) await albumVenta(env, ev);
    return proxyAlbumQr(env, request, ev, almacen);
  }
  if (accion === 'accesos' && ev.datos.demo && request.method !== 'GET') return json({ error: 'Es un demo: acá no se suman ni se quitan accesos.' }, 403); // README (ronda 186 b)
  if (accion === 'accesos') { const r = await accesosEvento(env, request, url, ev, usuario, admin); if (r) return r; } // README (ronda 186 b): Permisos
  if (accion) return json({ error: 'No encontrado' }, 404);
  const pagado = () => (['classic', 'platinum'].includes(ev.paquete) ? ev.paquete : null);
  if (request.method === 'PUT') {
    const b = await request.json().catch(() => ({}));
    const d = ev.datos;
    if (['classic', 'platinum'].includes(b.plan) && pagado() !== 'platinum') d.albumPlan = b.plan;
    let cambio = false;
    if (!pagado() || admin) {
      if (TIPOS_EVENTO.some((t) => t.id === b.tipo) || b.tipo === 'empresarial') { ev.tipo = b.tipo; cambio = true; }
      if (b.nombres && typeof b.nombres === 'object') {
        const a = String(b.nombres.a || '').trim().slice(0, 30), bb = ev.tipo === 'boda' ? String(b.nombres.b || '').trim().slice(0, 30) : '';
        if (a) { d.nombres = bb ? { a, b: bb } : { a }; cambio = true; }
      }
      if (/^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '')) { d.celebracion = { ...(d.celebracion || {}), fecha: b.fecha, inicio: b.fecha }; cambio = true; }
    }
    await almacen.guardarEvento(ev);
    if (cambio && d.album?.albunear && env.ALBUNEAR?.album) {
      try { await env.ALBUNEAR.album(ev.id, { accion: 'datos', fecha: fechaAlbum(ev).slice(0, 10), nombre1: d.nombres?.a || '', nombre2: d.nombres?.b || '', tipo: TIPO_ALB[ev.tipo] || 'otro' }); } catch (e) { console.error('datos álbum', e); }
    }
  } else if (request.method !== 'GET') return json({ error: 'Método no permitido' }, 405);
  else if (!ev.datos.demo) await albumVenta(env, ev); // la primera vez, con dueño: crea el álbum en Gratis
  const dueno = await duenoAlbum(env, ev);
  return json({
    evento: { id: ev.id, clave: ev.clave, estado: ev.estado, tipo: ev.tipo, pagado: pagado(), plan: ev.datos.albumPlan === 'platinum' ? 'platinum' : 'classic', activo: !!pagado() },
    nombres: ev.datos.nombres || {}, fecha: fechaAlbum(ev).slice(0, 10), album: ev.datos.album?.albunear ? { link: ev.datos.album.albunear } : null,
    sinDueno: !dueno && !ev.datos.demo, demo: !!ev.datos.demo, usuario: usuario ? { email: usuario.email, admin: !!usuario.esAdmin } : null, puedeVerComoAdmin: !!usuario?.esAdmin,
    tipos: TIPOS_EVENTO.map((t) => ({ id: t.id, nombre: t.nombre })),
    ayuda: { whatsapp: String(env.WHATSAPP || '').replace(/\D/g, '') },
  });
}

async function apiPanel(env, request, url, partes) {
  const [, , id, accion] = partes;
  const ev = await eventoConClave(env, request, url, id);
  if (!ev) return json({ error: 'Sin permiso' }, 403);
  if (ev.producto === 'album') return apiAlbum(env, request, url, ev, accion); // README (ronda 186)
  const almacen = almacenDe(env);
  // README (ronda 147): las condiciones anteriores de Gratis/Basic solo quedan para las invitaciones ya activadas;
  // un borrador sin activar pasa a las reglas nuevas (20 invitados, preguntas Basic, mensaje Premium)
  if (sellarReglas(ev)) await almacen.guardarEvento(ev);
  // Superusuario (administrador de Amo Invitar): edita todo, sin las restricciones de publicada
  const usuario = await usuarioActual(request, env);
  // README (ronda 95): «Ver como cliente»: el administrador pide el panel sin sus permisos (x-como-cliente: 1)
  const comoCliente = !!usuario?.esAdmin && request.headers.get('x-como-cliente') === '1';
  const admin = !!usuario?.esAdmin && !comoCliente;
  // README (ronda 35): eventos de una empresa profesional. El panel del cliente final (o del equipo Studio) va sin la marca
  // de Amo Invitar; publicar usa un crédito de la empresa.
  // README (ronda 87): con el link del cliente (?k=), el panel se ve como lo ve el cliente final aunque quien lo abra sea
  // del equipo de la empresa (así el profesional prueba exactamente lo que ve su cliente)
  // README (ronda 89): también con la sesión de administrador (el dueño probando el link del cliente)
  const conClaveCliente = !!ev.empresaId && igual(request.headers.get('x-clave') || url.searchParams.get('k') || '', ev.clave);
  const emp = ev.empresaId ? await empresaContexto(env, ev, conClaveCliente ? null : usuario, conClaveCliente ? false : admin) : null;
  // README (ronda 88): cuenta profesional suspendida: los paneles de sus eventos no se abren (salvo el administrador)
  if (emp?.pro && emp.pro.estado !== 'activa' && !admin) return json({ error: emp.rol ? 'La cuenta de la empresa está suspendida: los paneles y las invitaciones no están disponibles. Escribir a Amo Invitar!.' : 'Este panel no está disponible por el momento. Consúltalo con quien organiza tu evento.', suspendida: true }, 423);
  // README (ronda 29): una tarjeta Save The Date comprada sin modelo (desde la tienda) toma el tipo de evento y el
  // primer diseño con tarjeta; en el panel se cambia por otro
  if (ev.producto === 'std-tarjeta' && (!ev.modelo || !TIPOS_EVENTO.some((t) => t.id === ev.tipo))) {
    if (!TIPOS_EVENTO.some((t) => t.id === ev.tipo)) ev.tipo = 'boda';
    ev.modelo = MODELOS.find((m) => CON_TARJETA_STD.has(m.id) && m.eventos.includes(ev.tipo))?.id || 'garden';
    ev.datos.std = { ...(ev.datos.std || {}), tipo: 'tarjeta' };
    await almacenDe(env).guardarEvento(ev);
  }
  // README (ronda 144): la Save The Date vinculada que se borró (desde Mis invitaciones): la invitación vuelve a ofrecer crearla
  if (ev.datos.std?.vinculado?.id && !(await almacen.evento(ev.datos.std.vinculado.id).catch(() => null))) { delete ev.datos.std.vinculado; await almacen.guardarEvento(ev); }
  // README (ronda 175): igual con cada vínculo (web y a medida)
  for (const [t, v] of Object.entries(ev.datos.std?.vinculos || {})) {
    if (v?.id && !(await almacen.evento(v.id).catch(() => null))) { delete ev.datos.std.vinculos[t]; await almacen.guardarEvento(ev); }
  }
  let esquema = await esquemaDe(env, url, ev, ev.datos, { admin });
  // README (ronda 175): la Save The Date con una sola opción (std.tipo, invitaciones de antes) pasa a opciones activas a la vez
  // (std.activas; la con foto, a stdFoto). Solo en las invitaciones (las Save The Date sueltas siguen con su tipo)
  {
    const pStd = esquema.pasos.find((p) => p.id === 'std');
    let cambioStd = ev.producto === 'invitacion' && pStd?.campos?.some((c) => c.id.startsWith('std.activas.')) && normalizarStd(ev.datos, { conTarjeta: pStd.campos.some((c) => c.id === 'std.activas.tarjeta') });
    // En Premium y Deluxe la tarjeta del diseño va de regalo: siempre activa (README ronda 175)
    if (pStd?.fijo && !(ev.datos.secciones?.std === true && ev.datos.std?.activas?.tarjeta === true)) {
      ev.datos.secciones = { ...(ev.datos.secciones || {}), std: true };
      ev.datos.std = { ...(ev.datos.std || {}), activas: { ...(ev.datos.std?.activas || {}), tarjeta: true } };
      cambioStd = true;
    }
    if (cambioStd) {
      await almacen.guardarEvento(ev);
      esquema = await esquemaDe(env, url, ev, ev.datos, { admin });
    }
  }

  // README (ronda 82): la última vez que el cliente entró a su panel (el administrador no cuenta), para la consola
  // README (ronda 83): días desde el ingreso anterior (para el aviso de ayuda al volver) y el mail que dejó al guardar
  let ausente = 0, contacto = null;
  if (!accion && request.method === 'GET') {
    const previo = await env.DB?.prepare("SELECT value FROM app_state WHERE key = ?").bind(`ingreso:${ev.id}`).first().catch(() => null);
    if (previo?.value) ausente = Math.floor((Date.now() - Date.parse(previo.value)) / 86400000) || 0;
    contacto = await contactoDe(env, ev.id);
  }
  if (!accion && request.method === 'GET' && !usuario?.esAdmin) {
    await env.DB?.prepare("INSERT INTO app_state (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3")
      .bind(`ingreso:${ev.id}`, new Date().toISOString(), Date.now()).run().catch(() => {});
    // README (ronda 118): el idioma del panel del cliente (para los mails: recordatorios, avisos, compra…)
    const idiomaCli = /(?:^|;\s*)idioma=([a-z-]{2,8})/i.exec(request.headers.get('cookie') || '')?.[1];
    if (idiomaCli && usuario?.email) await recordarIdioma(env, usuario.email, request);
    if (idiomaCli) await env.DB?.prepare("INSERT INTO app_state (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3")
      .bind(`idiomacli:${ev.id}`, idiomaCli.toLowerCase(), Date.now()).run().catch(() => {});
  }
  // README (ronda 186): los borradores pasan a los lugares nuevos (lugar adicional al final, grupos por lugar). Si ya tenían el lugar
  // adicional, queda primero (donde estaba). Las invitaciones publicadas no cambian.
  if (!accion && request.method === 'GET' && ev.estado === 'borrador' && !ev.datos.lugaresV2 && ['invitacion', 'a-medida'].includes(ev.producto)) {
    ev.datos.lugaresV2 = true;
    if (ev.datos.previo?.activo) ev.datos.previo = { ...ev.datos.previo, primero: true };
    await almacen.guardarEvento(ev).catch(() => {});
  }
  if (!accion && request.method === 'GET') {
    const v = variante(ev.datos.variante);
    const dic0 = conTextosModelo(diccionario(ev.tipo, v), ev.modelo ? await modeloJSON(env, ev.modelo, url.origin, ev.tipo) : null, v);
    // README (ronda 42): los textos de ejemplo del panel dicen «bautizo» si la invitación se creó en un país donde se dice así
    const dic1 = ev.tipo === 'bautismo' && ev.datos.bautizo && !/bautism/i.test(ev.datos.textos?.portada?.subtitulo || '')
      ? Object.fromEntries(Object.entries(dic0).map(([k, x]) => [k, typeof x === 'string' ? x.replace(/(bauti)(smo)/gi, (m, a, b) => a + (b === b.toUpperCase() ? 'ZO' : 'zo')) : x])) : dic0;
    // README (ronda 44): Sweet 16 (Estados Unidos y Canadá, en inglés)
    const dic = ev.tipo === '15' && ev.datos.sweet16 && String(v).startsWith('en') ? Object.fromEntries(Object.entries(dic1).map(([k, x]) => [k, typeof x === 'string' ? aSweet16(x) : x])) : dic1;
    const planPanel = await tienda.estadoPlan(env, request, ev, esquema);
    // README (ronda 146): sobre de apertura y fotos de los lugares (Premium) sin tocar: como el plan (pagado o necesario)
    const nivelPanel = [ev.paquete, planPanel?.plan].includes('deluxe') ? 'deluxe' : [ev.paquete, planPanel?.plan].includes('premium') ? 'premium' : ev.paquete;
    const datosPanel = normalizarRegalos(ev.producto === 'invitacion' ? interruptoresPlan(structuredClone(ev.datos), nivelPanel) : structuredClone(ev.datos)); // README (ronda 166)
    return json({
      evento: { id: ev.id, producto: ev.producto, tipo: ev.tipo, tipoNombre: nombreTipo(ev.tipo), modelo: ev.modelo, paquete: ev.paquete, estado: ev.estado, slug: ev.slug, plural: esPlural(ev.tipo), linkCorto: linkCorto(ev) },
      esquema, datos: origenAlbum(aplicarTipoAcceso(datosPanel)), textos: dic, faltan: faltantes(esquema, ev.datos),
      cambios: await pedidosCambioDe(env, ev.id), // README (ronda 162)
      volvio: { dias: admin ? 0 : ausente, contacto: !!contacto?.email }, // README (ronda 83)
      // Textos de cada idioma adicional (para traducir en el panel)
      textosIdiomas: Object.fromEntries(idiomasDe(ev.datos).slice(1).map((l) => [l === 'pt-pt' ? l : l.slice(0, 2), diccionario(ev.tipo, l)])),
      // README (ronda 40): cómo se escriben las horas y fechas en el país del evento (para las tarjetas y los textos del panel)
      formato: formatoPais(paisDeZona(ev.datos.zonaHoraria), idiomasDe(ev.datos)[0]),
      // Variante del español para los textos del panel: la elegida en el selector de la web o la del país de la visita
      clave: claveVisitante(request),
      plan: planPanel,
      modelos: modelosCambio(ev.tipo, ev.producto === 'a-medida' && !ev.datos.medida?.enviado ? 'invitacion' : ev.producto, ev.modelo), // README (ronda 89): desde a medida, los de catálogo
      // README (ronda 28): en el cambio de modelo también está el diseño a medida, con su precio
      aMedida: ev.producto === 'invitacion' ? { precio: await tienda.precioATexto(env, request, 'personalizado', A_MEDIDA.personalizado.deluxe), empresarial: ev.tipo === 'empresarial' }
        : ['std-tarjeta', 'std-foto'].includes(ev.producto) ? { precio: await tienda.precioATexto(env, request, 'std-tarjeta-medida', PRODUCTOS['std-tarjeta-medida'].precio), std: true }
          : ev.producto === 'std-web' ? { precio: await tienda.precioATexto(env, request, 'std-web-medida', PRODUCTOS['std-web-medida'].precio), std: true } : null,
      usuario: usuario ? { email: usuario.email, admin, superusuario: !!usuario.esAdmin, comoCliente } : null,
      invitados: conGrupo(ev, await almacen.invitados(ev.id)), // README (ronda 141): grupo del lugar extra
      modelo: ev.modelo ? await (async () => { const mj = await modeloJSON(env, ev.modelo, url.origin, ev.tipo); return { id: ev.modelo, miniatura: mj?.miniatura || null, tarjetas: mj?.tarjetas || null, proporciones: mj?.proporciones || {} }; })() : null,
      marca: emp ? emp.marcaEfectiva : null,
      nombresEstilo: await nombresEstiloDe(env, ev, url), // README (ronda 95): letra y color de los nombres (PDF de mensajes)
      // README (ronda 36): pestaña «Recuerdo» (solo invitaciones publicadas que no son de una empresa)
      recuerdo: ev.estado === 'publicado' && !emp ? await recuerdo.infoRecuerdo(ev, (clave, eur) => tienda.precioATexto(env, request, clave, eur)) : null,
      // README (ronda 87): Studio (logo propio en el panel del cliente), paleta del panel, DEMO y créditos de complementos (para el equipo)
      empresa: emp ? { id: ev.empresaId, limpio: emp.limpio, puedePublicar: emp.puedePublicar, nombre: emp.nombre, logo: emp.logo, pie: emp.pie, rol: emp.rol, credito: !!ev.datos.empresa?.credito, conCredito: true,
        studio: !!emp.studio, host: emp.host || null, paleta: emp.empresa.marca?.paleta || '', demo: !!emp.extras?.demo,
        icono: emp.empresa.marca?.icono || '', panelOscuro: emp.empresa.marca?.panelOscuro || '', panelClaro: emp.empresa.marca?.panelClaro || '', // README (ronda 128)
        cliente: !emp.rol && (!admin || conClaveCliente),
        saldo: emp.rol && emp.rol !== 'lectura' || admin ? emp.extras?.saldo || {} : null,
        duo: emp.duo, duoPedido: emp.duoPedido, saldoDuo: emp.rol && emp.rol !== 'lectura' || admin ? parseInt(emp.extras?.duo?.saldo, 10) || 0 : null } : null, // README (ronda 122)
      ayuda: { whatsapp: String(env.WHATSAPP || '').replace(/\D/g, '') },
    });
  }
  if (!accion && request.method === 'PUT') {
    const { datos } = await request.json();
    if (esquema.cerrada) return json({ error: 'El evento ya pasó: la invitación no se puede modificar. Para un cambio, escríbenos por WhatsApp.' }, 403);
    // Publicada: los nombres y la fecha quedan como estaban (evita reciclar la invitación para otro evento)
    // README (ronda 52): invitación incluida con un álbum de Albunear: los nombres y la fecha del álbum no cambian
    if (ev.datos.vinculo?.albunear && !admin && datos) for (const ruta of FIJOS_VINCULO) escribirRuta(datos, ruta, ruta.split('.').reduce((o, k) => o?.[k], ev.datos));
    if (nombresFijos(ev) && !admin && datos) for (const ruta of FIJOS_PUBLICADA) escribirRuta(datos, ruta, ruta.split('.').reduce((o, k) => o?.[k], ev.datos));
    if (ev.estado === 'publicado' && !admin && datos) datos.slug = ev.slug; // README (ronda 162): el link queda fijo al publicar (se pide el cambio)
    // Los campos de cada idioma (bandera, traducciones) dependen de los idiomas que llegan ahora
    const conIdiomas = datos?.idiomas ? await esquemaDe(env, url, ev, { ...ev.datos, idiomas: datos.idiomas, variante: datos.variante ?? ev.datos.variante }, { admin }) : esquema;
    const limpio = limpiarDatos(conIdiomas, datos || {}, ev.datos);
    // README (ronda 175): la Save The Date incluida en Premium y Deluxe no se apaga
    if (conIdiomas.pasos.find((p) => p.id === 'std')?.fijo) { limpio.secciones = { ...(limpio.secciones || {}), std: true }; limpio.std = { ...(limpio.std || {}), activas: { ...(limpio.std?.activas || {}), tarjeta: true } }; }
    if (disenoBloqueado(ev.datos) && !admin) limpio.diseno = ev.datos.diseno;
    if (limpio.secciones) limpio.secciones = sinInstagramSiAlbum(limpio); // README (ronda 130): álbum QR prendido → Instagram Wall apagado
    // Tarjetas ya generadas: quedan fijas
    if (ev.datos.admin) limpio.admin = ev.datos.admin; // lo de la administración se guarda aparte
    if (ev.datos.empresa) limpio.empresa = ev.datos.empresa; // crédito usado y permisos del cliente (empresas)
    if (ev.datos.recuerdo) limpio.recuerdo = ev.datos.recuerdo; // lo comprado en «Recuerdo» y los avisos enviados
    if (ev.datos.vinculo) limpio.vinculo = ev.datos.vinculo; // README (ronda 52): de qué álbum de Albunear viene
    if (ev.datos.albunear) limpio.albunear = ev.datos.albunear; // README (ronda 52): el álbum Classic creado desde acá
    if (ev.datos.albumPropioCliente) limpio.albumPropioCliente = ev.datos.albumPropioCliente; // README (ronda 172)
    if (ev.datos.regaloLista) limpio.regaloLista = true; else delete limpio.regaloLista; // README (ronda 172): lista de regalos incluida desde la consola (solo la consola la pone)
    if (ev.datos.mesasRegalo) limpio.mesasRegalo = true; else delete limpio.mesasRegalo; // README (ronda 185): mesas y control de acceso de regalo
    if (ev.datos.propio) limpio.propio = ev.datos.propio; // README (ronda 57): el diseño propio lo maneja el administrador
    if ('linkCorto' in ev.datos) limpio.linkCorto = ev.datos.linkCorto; // README (ronda 161): con qué link se publicó
    // README (ronda 166): cada regalo de la lista simbólica con un id fijo (para «Regalado» y los avisos, aunque se reordenen)
    for (const x of limpio.regalos?.productos || []) if (x && !x.id) x.id = `r${crypto.randomUUID().replace(/-/g, '').slice(0, 8)}`;
    // Tarjetas ya generadas: quedan fijas. README (ronda 175): en la Save The Date solo la tarjeta (las demás opciones se siguen
    // activando); la con foto (stdFoto) y el agradecimiento, enteras
    for (const clase of ['std', 'stdFoto', 'agradecimiento']) {
      const prev = ev.datos[clase]?.tarjeta;
      if (prev?.generada && !admin) { if (clase === 'std') limpio.std = { ...(limpio.std || {}), tarjeta: prev }; else limpio[clase] = ev.datos[clase]; }
      else if (prev?.generada && limpio[clase]?.tarjeta) Object.assign(limpio[clase].tarjeta, { generada: prev.generada, generadaEn: prev.generadaEn });
    }
    // README (ronda 142): el lugar libre solo para un grupo va con la lista de invitados
    const conGrupos = limpio.lugaresV2 ? ((limpio.previo?.activo && limpio.previo?.soloGrupo) || (limpio.ceremonia?.modo === 'separada' && limpio.ceremonia?.soloGrupo) || limpio.celebracion?.soloGrupo) : (limpio.previo?.activo && limpio.previo?.soloGrupo);
    if (conGrupos && !['lista', 'listaPin'].includes(tipoAcceso(limpio.acceso || {}))) { limpio.acceso = { ...(limpio.acceso || {}), tipo: 'lista' }; aplicarTipoAcceso(limpio); }
    // README (ronda 141): el lugar extra solo para un grupo tiene su link (?g=<clave>)
    if (limpio.previo?.soloGrupo && !limpio.previo.clave) limpio.previo.clave = [...crypto.getRandomValues(new Uint8Array(6))].map((b) => 'abcdefghjkmnpqrstuvwxyz23456789'[b % 31]).join('');
    await leerMapas(limpio);
    // README (ronda 81): con el mismo link, la lista leída de Spotify la manda el servidor (el panel puede traer una vieja)
    const plAntes = ev.datos.playlist;
    if (plAntes?.link && limpio.playlist && limpio.playlist.link === plAntes.link) for (const k of ['pistas', 'cantidad', 'minutos', 'nombre', 'leidoDe', 'leidoEn']) { if (k in plAntes) limpio.playlist[k] = plAntes[k]; else delete limpio.playlist[k]; }
    await leerSpotify(limpio);
    if (limpio.slug && limpio.slug !== ev.slug) {
      if (await slugTomado(env, almacen, ev, limpio.slug, ev.id)) return json({ error: 'slug', ...(await sugerirSlug(env, almacen, ev, limpio.slug)) }, 409);
      await cambiarLink(env, almacen, ev, limpio.slug); // README (ronda 162): el link anterior sigue llevando a la invitación
    }
    ev.datos = limpio;
    await almacen.guardarEvento(ev);
    // El esquema cambia con los idiomas elegidos (campos para traducir)
    const nuevo = await esquemaDe(env, url, ev, ev.datos, { admin });
    // README (ronda 87): invitación de empresa ya publicada a la que se le prende un complemento: se cubre con los
    // créditos de complementos del profesional (si alcanzan); si no, queda sin mostrarse a los invitados hasta cubrirlo
    if (emp && ev.estado === 'publicado' && !emp.extras?.demo) {
      const pl = await tienda.estadoPlan(env, request, ev, nuevo);
      if (pl.aPagar?.extras?.length) { const r = await cubrirComplementos(env, ev, pl.aPagar.extras); if (r.cubiertos.length) { ev.datos.extras = [...(ev.datos.extras || []), ...r.cubiertos]; await almacen.guardarEvento(ev); } }
    }
    return json({ ok: true, datos: limpio, faltan: faltantes(nuevo, limpio), esquema: nuevo,
      textosIdiomas: Object.fromEntries(idiomasDe(limpio).slice(1).map((l) => [l === 'pt-pt' ? l : l.slice(0, 2), diccionario(ev.tipo, l)])),
      formato: formatoPais(paisDeZona(limpio.zonaHoraria), idiomasDe(limpio)[0]),
      plan: await tienda.estadoPlan(env, request, ev, nuevo) });
  }
  // Cambiar de modelo (el mismo tipo de evento); lo cargado queda igual
  if (accion === 'modelo' && request.method === 'POST') {
    const { modelo } = await request.json();
    // README (ronda 47): el modelo se elige solo antes de publicar (y pagar); después se sigue editando todo lo demás
    if (!admin && ev.estado && ev.estado !== 'borrador') return json({ error: 'La invitación ya está publicada: el modelo ya no se puede cambiar. Todo lo demás se puede seguir editando.' }, 400);
    // Save The Date suelta a diseño a medida (la tarjeta o la web)
    if (modelo === 'a-medida' && ['std-tarjeta', 'std-foto', 'std-web'].includes(ev.producto)) {
      if (ev.estado === 'publicado' && !admin) return json({ error: 'Ya está publicada. Escríbenos por WhatsApp.' }, 400);
      ev.producto = ev.producto === 'std-web' ? 'std-web-medida' : 'std-tarjeta-medida'; ev.datos.modeloAnterior = ev.modelo; ev.modelo = null;
      await almacen.guardarEvento(ev);
      return json({ ok: true });
    }
    // README (ronda 89): en eventos de profesionales el diseño a medida lo habilita Amo Invitar (se pide por WhatsApp)
    if (modelo === 'a-medida' && ev.empresaId && !admin) return json({ error: 'El diseño a medida se solicita a Amo Invitar.' }, 403);
    // README (ronda 89): de diseño a medida se puede volver a un modelo de catálogo (mientras no se haya enviado al equipo)
    if (modelo !== 'a-medida' && ev.producto === 'a-medida') {
      if (ev.datos.medida?.enviado && !admin) return json({ error: 'Ya enviaste tu proyecto al equipo de diseño: no se puede cambiar el modelo. Escríbenos por WhatsApp.' }, 400);
      if (!modelosCambio(ev.tipo, 'invitacion').some((m) => m.id === modelo)) return json({ error: 'Ese diseño no está disponible para este evento' }, 400);
      ev.producto = 'invitacion'; ev.aMedida = null;
    }
    // Pasar a diseño a medida: el equipo diseña con lo que el cliente cuente en "Ideas para el diseño"
    if (modelo === 'a-medida' && ev.producto === 'invitacion') {
      if (ev.estado === 'publicado' && !admin) return json({ error: 'La invitación ya está publicada. Escríbenos por WhatsApp para pasarla a un diseño a medida.' }, 400);
      ev.producto = 'a-medida'; ev.aMedida = ev.tipo === 'empresarial' ? 'empresarial' : 'personalizado'; ev.datos.modeloAnterior = ev.modelo; ev.modelo = null; ev.datos.planElegido = null;
      await almacen.guardarEvento(ev);
      return json({ ok: true });
    }
    const elegido = modelosCambio(ev.tipo, ev.producto, ev.modelo).find((m) => m.id === modelo);
    if (!elegido) return json({ error: 'Ese diseño no está disponible para este evento' }, 400);
    const antes = MODELOS.find((x) => x.id === ev.modelo);
    if (ev.estado === 'publicado' && antes?.simple && !admin) return json({ error: 'La invitación ya está publicada y no se puede cambiar. Escríbenos por WhatsApp.' }, 400);
    // README (ronda 22): entre un modelo simple y uno completo el panel arranca de nuevo; quedan los nombres y la fecha
    if (!!antes?.simple !== !!elegido.simple) {
      const d = ev.datos, quedan = { linkCorto: d.linkCorto, nombres: d.nombres, variante: d.variante, bautizo: d.bautizo, sweet16: d.sweet16, zonaHoraria: d.zonaHoraria, idiomas: d.idiomas, extras: d.extras, acceso: d.acceso,
        celebracion: d.celebracion && { fecha: d.celebracion.fecha, hora: d.celebracion.hora }, ceremonia: d.ceremonia && { fecha: d.ceremonia.fecha, hora: d.ceremonia.hora } };
      ev.datos = JSON.parse(JSON.stringify(quedan));
    }
    // Otro tipo del mismo grupo (de Cumpleaños a infantil, de Baby Shower a Revelación): solo antes de publicar,
    // porque el link lleva el tipo de evento
    if (elegido.tipo !== ev.tipo) {
      if (ev.estado === 'publicado' && !admin) return json({ error: 'La invitación ya está publicada: ese diseño es de otro tipo de evento. Escríbenos por WhatsApp para cambiarlo.' }, 400);
      ev.tipo = elegido.tipo;
    }
    ev.modelo = modelo;
    // A un modelo sin plan gratis: deja de estar en gratis (el plan sale de lo que tenga prendido)
    if (!(elegido.gratis) && ev.datos.planElegido === 'gratis') ev.datos.planElegido = null;
    await almacen.guardarEvento(ev);
    return json({ ok: true });
  }
  // README (ronda 28): diseño a medida. El cliente completa todo y lo manda al equipo; el equipo lo aprueba y recién
  // ahí el cliente paga para que empiece el diseño
  if (accion === 'enviarMedida' && request.method === 'POST') {
    // README (ronda 29): parte "std" = la Save The Date a medida que se sumó a una invitación (solo su brief)
    const { parte } = await request.json().catch(() => ({}));
    const std = parte === 'std';
    const tipoStd = ev.datos.std?.tipo || esquema.pasos.find((p) => p.id === 'std')?.campos.find((c) => c.id === 'std.tipo')?.defecto;
    // README (ronda 175): con opciones activas a la vez, la a medida (tarjeta) o la web a medida
    const conMedida = ev.datos.std?.activas ? (stdActivas(ev.datos).medida || stdWebMedida(ev.datos)) : ['tarjeta-medida', 'web-medida'].includes(tipoStd);
    if (std ? !conMedida : !['a-medida', 'std-tarjeta-medida', 'std-web-medida'].includes(ev.producto)) return json({ error: 'No es un diseño a medida' }, 400);
    // README (ronda 133): la invitación a medida se envía con las ideas para el diseño (el resto se completa con el diseño listo)
    const soloBrief = !std && ['a-medida', 'std-tarjeta-medida', 'std-web-medida'].includes(ev.producto); // README (ronda 144): también la Save The Date a medida suelta
    const faltan = faltantes(esquema, ev.datos).filter((x) => (std ? x.paso === 'std' : !soloBrief || x.paso === 'brief'));
    if (faltan.length) return json({ error: 'faltan', faltan }, 422);
    // README (ronda 133): para enviar el proyecto hay que entrar con la cuenta (Google o mail): así el equipo puede contactar
    if (soloBrief && !admin) {
      const u = await usuarioActual(request, env);
      if (!u) return json({ error: 'cuenta' }, 401);
      await almacen.darAcceso(ev.id, u.id, 'cliente');
    }
    if (std) { ev.datos.std = { tipo: tipoStd, ...(ev.datos.std || {}) }; ev.datos.std.medida = { ...(ev.datos.std.medida || {}), enviado: new Date().toISOString() }; }
    else ev.datos.medida = { ...(ev.datos.medida || {}), enviado: new Date().toISOString() };
    await almacen.guardarEvento(ev);
    if (env.SUPPORT_EMAIL) await sendEmail(env, { to: env.SUPPORT_EMAIL, ...mailAvisoInterno(env, { asunto: `Diseño a medida para revisar · ${nombresDe(ev.datos.nombres)}`,
      lineas: [`${ev.producto} · ${ev.tipo} · ${nombresDe(ev.datos.nombres)}`, `Panel: ${origenPublico(env, url)}/panel/${ev.id}?k=${ev.clave}`] }) }).catch(() => {});
    return json({ ok: true });
  }
  if (accion === 'aprobarMedida' && request.method === 'POST') {
    if (!admin) return json({ error: 'Solo el equipo de diseño' }, 403);
    const { parte } = await request.json().catch(() => ({}));
    if (parte === 'std') { ev.datos.std = { ...(ev.datos.std || {}) }; ev.datos.std.medida = { ...(ev.datos.std.medida || {}), aprobado: new Date().toISOString() }; }
    else ev.datos.medida = { ...(ev.datos.medida || {}), aprobado: new Date().toISOString() };
    await almacen.guardarEvento(ev);
    const clientes = (await almacen.accesos(ev.id)).filter((x) => x.rol === 'cliente');
    for (const c of clientes) await sendEmail(env, { to: c.email, ...mailMedidaAprobada(env, { idioma: await idiomaPara(env, c.email, { evento: ev.id, variante: ev.datos?.variante }), url: `${origenPublico(env, url)}/medida/${ev.id}?k=${ev.clave}`, nombres: nombresDe(ev.datos.nombres) }) }).catch(() => {});
    return json({ ok: true, avisados: clientes.length });
  }
  // README (ronda 29): el equipo marca el diseño a medida como listo: el cliente vuelve a poder editar el contenido
  if (accion === 'medidaLista' && request.method === 'POST') {
    if (!admin) return json({ error: 'Solo el equipo de diseño' }, 403);
    // README (ronda 91/92): «Lista» = con el diseño propio activo (invitación y STD web) o la tarjeta entregada
    const { parte } = await request.json().catch(() => ({}));
    const error = prepararLista(ev, parte);
    if (error) return json({ error }, 409);
    if (parte === 'std') ev.datos.std = { ...ev.datos.std, medida: { ...(ev.datos.std?.medida || {}), listo: new Date().toISOString() } };
    else ev.datos.medida = { ...(ev.datos.medida || {}), listo: new Date().toISOString() };
    await almacen.guardarEvento(ev);
    if (parte !== 'std') await avisarMedidaLista(env, ev, origenPublico(env, url)); // README (ronda 133)
    return json({ ok: true });
  }
  // README (ronda 92): el equipo entrega la tarjeta Save The Date a medida (las imágenes terminadas, subidas desde el
  // panel): queda «Lista» y el cliente la descarga y la comparte
  if (accion === 'entregaMedida' && request.method === 'POST') {
    if (!admin) return json({ error: 'Solo el equipo de diseño' }, 403);
    const { parte, entrega } = await request.json().catch(() => ({}));
    const urls = (Array.isArray(entrega) ? entrega : []).map(String).filter((u) => u.startsWith(`/media/eventos/${ev.id}/`) && u.length < 300).slice(0, 8);
    const ahora = new Date().toISOString();
    const md = { ...((parte === 'std' ? ev.datos.std?.medida : ev.datos.medida) || {}), entrega: urls };
    if (urls.length) md.listo = md.listo || ahora; else delete md.listo;
    if (parte === 'std') ev.datos.std = { ...(ev.datos.std || {}), medida: md }; else ev.datos.medida = md;
    await almacen.guardarEvento(ev);
    return json({ ok: true, entrega: urls });
  }
  // Pasar al plan gratis (modelos que lo tienen): se apaga lo que no es de Basic
  if (accion === 'gratis' && request.method === 'POST') {
    const { gratis = true } = await request.json();
    if (gratis && !modelosPara(ev.tipo).find((m) => m.id === ev.modelo)?.gratis) return json({ error: 'Este diseño no tiene plan gratis' }, 400);
    ev.datos.planElegido = gratis ? 'gratis' : null;
    if (gratis) {
      // README (ronda 85): los complementos quedan (en Gratis se cobran solos); se apaga lo de Premium y Deluxe
      for (const p of esquema.pasos) if (p.seccion && !p.complemento && p.nivel !== 'basic') (ev.datos.secciones ??= {})[p.seccion] = false;
      for (const p of esquema.pasos) if (p.interruptor && p.nivel !== 'basic') escribirRuta(ev.datos, p.interruptor, false);
      for (const p of esquema.pasos) for (const c of p.campos) if (c.paquete && c.paquete !== 'basic') escribirRuta(ev.datos, c.id, c.tipo === 'switch' ? false : undefined);
      if (Array.isArray(ev.datos.fotos?.portada)) ev.datos.fotos.portada = ev.datos.fotos.portada.slice(0, 1);
      (ev.datos.secciones ??= {}).galeria = false; // la galería es de Basic en adelante
      (ev.datos.portada ??= {}).cuenta = false; // la cuenta regresiva también (README ronda 28)
    }
    await almacen.guardarEvento(ev);
    return json({ ok: true });
  }
  // Generar una tarjeta (Save The Date o agradecimiento): el panel arma el JPG y lo sube;
  // aquí queda guardada y fija. Hace falta tenerla pagada (la Save The Date viene con Premium y Deluxe).
  // README (ronda 144): la Save The Date (web o a medida) creada desde la invitación con su propio panel: queda vinculada (la
  // invitación muestra «Editar / administrar Save The Date») y no se cobra en la invitación (se paga en su panel)
  if (accion === 'vincularStd' && request.method === 'POST') {
    const { id: idStd, clave: claveStd } = await request.json().catch(() => ({}));
    const otro = await almacen.evento(String(idStd || '').slice(0, 40)).catch(() => null);
    if (!otro || !igual(String(claveStd || ''), otro.clave) || !['std-web', 'std-web-medida', 'std-tarjeta-medida'].includes(otro.producto)) return json({ error: 'Save The Date no válida' }, 400);
    // README (ronda 175): cada una en su lugar (web o a medida) y con su opción prendida: conviven con las demás
    const tv = tipoVinculo(otro.producto), vin = { id: otro.id, clave: otro.clave, producto: otro.producto };
    ev.datos.std = { ...(ev.datos.std || {}), vinculos: { ...(ev.datos.std?.vinculos || {}), [tv]: vin } };
    if (ev.datos.std.activas) { ev.datos.std.activas = { ...ev.datos.std.activas, [tv]: true }; if (otro.producto === 'std-web-medida') ev.datos.std.webMedida = true; }
    else ev.datos.std.vinculado = vin; // la sección de antes (una sola opción) sigue con su vínculo único
    ev.datos.secciones = { ...(ev.datos.secciones || {}), std: true };
    await almacen.guardarEvento(ev);
    otro.datos = { ...otro.datos, origen: { id: ev.id }, ...(ev.datos.variante ? { variante: ev.datos.variante } : {}), ...(ev.datos.zonaHoraria ? { zonaHoraria: ev.datos.zonaHoraria } : {}) };
    await almacen.guardarEvento(otro);
    if (usuario) await almacen.darAcceso(otro.id, usuario.id, 'cliente').catch(() => {});
    return json({ ok: true, vinculado: vin });
  }
  if (accion === 'tarjeta' && request.method === 'POST') {
    const { clase, url: imagen, reabrir, verificar } = await request.json();
    if (!['std', 'stdFoto', 'agradecimiento'].includes(clase)) return json({ error: 'Tarjeta desconocida' }, 400); // README (ronda 175): stdFoto = la con foto
    // El superusuario puede volver a abrir una tarjeta ya generada
    if (reabrir && admin) {
      if (ev.datos[clase]?.tarjeta) { delete ev.datos[clase].tarjeta.generada; delete ev.datos[clase].tarjeta.generadaEn; }
      await almacen.guardarEvento(ev);
      return json({ ok: true });
    }
    const actual = ev.datos[clase]?.tarjeta || {};
    if (actual.generada && !admin) return json({ error: 'La tarjeta ya se generó', url: actual.generada }, 409);
    const extras = ev.datos.extras || [];
    // La Save The Date del modelo viene con Premium y Deluxe; la con foto se paga aparte en cualquier plan.
    // Comprada suelta (sin invitación): vale cuando ya se pagó ese producto
    const suelta = ['std-tarjeta', 'std-foto', 'agradecimiento'].includes(ev.producto);
    const pagada = suelta ? ev.paquete !== 'borrador' && !(await tienda.pagoPendiente(env, ev.id))
      : clase === 'stdFoto' ? extras.includes('std-foto')
        : clase === 'std'
          ? (!ev.datos.std?.activas && ev.datos.std?.tipo === 'foto' ? extras.includes('std-foto') : ['premium', 'deluxe'].includes(ev.paquete) || extras.includes('std-tarjeta'))
          : extras.includes('agradecimiento');
    if (!pagada && !admin) return json({ error: 'pagar' }, 402);
    // Antes de armar el JPG, el panel pregunta si ya se puede (sin pagar, la tarjeta no se genera ni se descarga)
    if (verificar) return json({ ok: true });
    if (!/^\/media\/[\w./-]+\.jpe?g$/i.test(String(imagen || '')) || !String(imagen).includes(ev.id)) return json({ error: 'Imagen no válida' }, 400);
    ev.datos[clase] = { ...(ev.datos[clase] || {}), tarjeta: { ...actual, generada: imagen, generadaEn: new Date().toISOString() } };
    await almacen.guardarEvento(ev);
    return json({ ok: true, url: imagen });
  }
  // README (ronda 83): «Guardar mi invitación»: deja su mail (y si quiere novedades) y le llega el link para volver
  if (accion === 'contacto' && request.method === 'POST') {
    const c = await guardarContacto(env, ev, await request.json().catch(() => ({})));
    return json({ ok: true, contacto: { email: c.email } });
  }
  // Guardar el borrador en la cuenta (después de entrar con Google o con el mail)
  if (accion === 'vincular' && request.method === 'POST') {
    const u = await usuarioActual(request, env);
    if (!u) return json({ error: 'Primero hay que entrar con la cuenta' }, 401);
    await almacen.darAcceso(ev.id, u.id, 'cliente');
    return json({ ok: true, email: u.email });
  }
  if (accion === 'slug') return json(await sugerirSlug(env, almacen, ev, url.searchParams.get('s')));
  if (accion === 'cambio' && request.method === 'POST') return await pedirCambio(env, request, url, ev, almacen, usuario); // README (ronda 162)
  // README (ronda 166): «Ya hice mi regalo»: la lista para los anfitriones, responder y borrar
  if (accion === 'canciones' && request.method === 'GET') return json({ lista: await cancionesApi.listaCanciones(env, ev.id) }); // README (ronda 169): agrupadas y con votos
  if (accion === 'regalos' || ((accion === 'regaloResponder' || accion === 'regaloBorrar') && request.method === 'POST')) return await regalosApi.panelRegalos(env, request, ev, accion, { origen: origenPublico(env, url) });
  if (accion === 'archivo' && request.method === 'POST') {
    const f = await request.formData();
    const archivoSubido = f.get('archivo');
    const ext = archivoSubido && TIPOS_ARCHIVO[archivoSubido.type];
    if (!ext) return json({ error: 'Formato no permitido (JPG, PNG, WEBP, MP3 o MP4)' }, 415);
    const max = MAX_MB[ext] || 4;
    if (archivoSubido.size > max * 1024 * 1024) return json({ error: `El archivo supera ${max} MB` }, 413);
    const clave = `eventos/${ev.id}/${crypto.randomUUID()}.${ext}`;
    await almacen.subir(clave, archivoSubido.stream(), archivoSubido.type);
    return json({ url: `/media/${clave}` });
  }
  if (accion === 'invitados' && request.method === 'PUT') {
    const { invitados = [] } = await request.json();
    const previos = new Map((await almacen.invitados(ev.id)).map((i) => [i.codigo, i]));
    const lista = invitados.slice(0, 2000).filter((i) => String(i.nombre || '').trim()).map((i) => {
      const viejo = i.codigo && previos.get(i.codigo);
      return {
        codigo: viejo ? viejo.codigo : nuevoCodigo(i.nombre),
        nombre: String(i.nombre).trim().slice(0, 80),
        pases: Math.max(0, Math.min(50, parseInt(i.pases, 10) || 0)),
        mesa: String(i.mesa ?? '').trim().slice(0, 20) || null,
        pin: viejo?.pin || nuevoPin(),
        // Familia o grupo con un solo link: cada integrante confirma por separado
        integrantes: String(i.integrantes || '').split(/[,\n;]+/).map((x) => x.trim().slice(0, 60)).filter(Boolean).slice(0, 15).join(', ') || null,
        telefono: String(i.telefono || '').replace(/[^\d+]/g, '').slice(0, 20) || null,
        // Lo que no se edita a mano se conserva: aperturas del link y llegada
        abierto: viejo?.abierto ?? null, ultima: viejo?.ultima ?? null, visitas: viejo?.visitas || 0, llego: viejo?.llego ?? null, llegaron: viejo?.llegaron ?? null, enviado: viejo?.enviado ?? null, recordado: viejo?.recordado ?? null,
      };
    });
    // README (ronda 32): el plan Gratis admite hasta 35 invitados
    // README (ronda 147): solo si lo que tiene prendido sigue siendo Gratis (con la lista de invitados, que es Premium, carga sin tope)
    const esGratis = !['basic', 'premium', 'deluxe'].includes(ev.paquete) && planNecesario(esquema, ev.datos, { gratisPosible: true }) === 'gratis';
    const tope = esGratis ? limiteGratis(ev.datos) : 0; // README (ronda 146): 20 en las nuevas
    if (tope && lista.length > tope) return json({ error: `El plan Gratis admite hasta ${tope} invitados. Mejora tu plan para sumar más.`, tope }, 400);
    await almacen.guardarInvitados(ev.id, lista);
    // README (ronda 141): quién ve el lugar extra (solo para un grupo): los códigos van en los datos del evento
    // README (ronda 186): con lugaresV2, cada lugar con su grupo (la casilla de cada invitado por lugar)
    const conNombre = invitados.filter((i) => String(i.nombre || '').trim());
    let cambio = false;
    for (const k of LUGARES_GRUPO) {
      const grupo = lista.filter((x, n) => (k === 'previo' ? conNombre[n]?.lugares?.previo ?? conNombre[n]?.grupo : conNombre[n]?.lugares?.[k])).map((x) => x.codigo);
      if (JSON.stringify(ev.datos[k]?.grupo || []) !== JSON.stringify(grupo) && (grupo.length || ev.datos[k]?.grupo)) { ev.datos[k] = { ...(ev.datos[k] || {}), grupo }; cambio = true; }
    }
    if (cambio) await almacen.guardarEvento(ev);
    return json({ ok: true, invitados: conGrupo(ev, lista) });
  }
  // Accesos: el titular (quien compró), la pareja (en bodas) y hasta 3 administradores
  // (wedding planner, organizador…). Entran con su mail; editan y administran todo.
  if (accion === 'accesos') { const r = await accesosEvento(env, request, url, ev, usuario, admin); if (r) return r; } // README (ronda 186 b): también el Álbum QR
  if (accion === 'enviado' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const codigos = [].concat(b.codigos || b.codigo || []).map(String).slice(0, 2000);
    for (const c of codigos) await almacen.marcarEnvio(ev.id, c, b.tipo);
    return json({ ok: true, fecha: new Date().toISOString() });
  }
  if (accion === 'puerta') {
    const invs = await listaPuerta(env, ev), origen = await origenEvento(env, url, ev); // README (ronda 174): con el dominio propio del profesional
    // README (ronda 173): sin lista, el panel tiene el link del pase de cada confirmado (para mandárselo a quien confirmó antes)
    for (const i of invs) if (i.sinLista) i.pase = `${origen}/mesa/${ev.id}/pase/${i.codigo}.${await firmaPase(ev.id, i.codigo.slice(1), secretoDe(env))}`;
    return json({ link: `${origen}/puerta/${ev.id}?t=${await tokenPuerta(ev, secretoDe(env))}`, invitados: invs });
  }
  // README (ronda 173): mesa de una confirmación (invitaciones sin lista de invitados)
  if (accion === 'respuesta-mesa' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const mesa = String(b.mesa ?? '').trim().slice(0, 20);
    const d = await almacen.marcarRespuesta(ev.id, Number(b.r), { mesa: mesa || null });
    return d ? json({ ok: true, mesa }) : json({ error: 'No encontrada' }, 404);
  }
  if (accion === 'respuestas' && request.method === 'DELETE') {
    // Solo se borran las respuestas de prueba (las que mandó el dueño desde "Ver la invitación")
    const rid = Number(url.searchParams.get('r'));
    const r = (await almacen.respuestas(ev.id)).find((x) => x.id === rid);
    if (!r || !r.datos.prueba) return json({ error: 'Solo se pueden borrar las respuestas de prueba.' }, 400);
    await almacen.borrarRespuesta(ev.id, rid);
    return json({ ok: true });
  }
  if (accion === 'respuestas') return json({ respuestas: await almacen.respuestas(ev.id) });
  // README (ronda 81): «Actualizar la playlist de la invitación» (trae ya las canciones nuevas de Spotify)
  if (accion === 'playlist' && request.method === 'POST') {
    if (!ev.datos.playlist?.link) return json({ error: 'La invitación no tiene una playlist de Spotify.' }, 400);
    const { ok, cambio } = await refrescarPlaylist(env, ev.id);
    if (!ok) return json({ error: 'No pudimos leer la playlist en Spotify. Revisar que sea pública y probar de nuevo en unos minutos.' }, 502);
    const nuevo = await almacen.evento(ev.id);
    return json({ ok: true, cambio, cantidad: nuevo.datos.playlist?.cantidad || 0, playlist: nuevo.datos.playlist });
  }
  // Administración: textos de los mensajes de WhatsApp y asientos por mesa
  // Álbum de fotos: con Deluxe viene el Classic de Albunear sin cargo (un código de regalo por invitación,
  // pedido al Worker de Albunear por el enlace interno). Cuando el álbum ya está creado, su link pasa a la invitación.
  if (accion === 'albunear' && request.method === 'GET') {
    const incluido = albumConectado(ev);
    // README (ronda 98): publicada y pagada sin álbum todavía (por ejemplo, de antes de este cambio): se crea y se vincula solo
    if (incluido && ev.estado === 'publicado') await albumAutomatico(env, ev, paisVisitante(request) || null);
    let r = null;
    // README (ronda 135): con el álbum Platinum de Albunear todavía sin vincular, no se pide el código del Classic de regalo
    if (incluido && !eventoDuo(ev) && !(ev.datos.vinculo?.albunear && !ev.datos.album?.albunear) && env.ALBUNEAR?.albumDeluxe) { try { r = await env.ALBUNEAR.albumDeluxe(ev.id); } catch (e) { console.error('albunear', e); } }
    if (eventoDuo(ev) && ev.datos.album?.albunear) r = { album: { link: ev.datos.album.albunear } };
    if (r?.album?.link && ev.datos.album?.albunear !== r.album.link) {
      ev.datos.album = { ...(ev.datos.album || {}), albunear: r.album.link };
      await almacen.guardarEvento(ev);
    }
    // README (ronda 122): duo (evento de profesional con álbum) y marca: 'amoinvitar' o 'none' (Studio: sin «Powered by»)
    return json({ incluido, crear: r?.crear || 'https://albunear.com/empezar', album: r?.album || null, conectado: !!r, duo: eventoDuo(ev), marca: await marcaAlbumDe(env, ev) });
  }
  // README (ronda 52): POST /albunear → crea en Albunear el álbum Classic incluido en Deluxe (una sola vez), con el tipo de
  // evento, los nombres, la fecha y el estilo de la invitación, y devuelve un link de un solo uso que entra al panel del
  // álbum con la cuenta del dueño. Solo con la cuenta del dueño iniciada (el link del panel solo no alcanza).
  if (accion === 'albunear' && request.method === 'POST') {
    // README (ronda 98): solo con Deluxe pagado (tampoco un administrador puede crearlo antes: el código de regalo es del pago)
    if (!albumConectado(ev)) return json({ error: 'El álbum Classic de Albunear se activa al publicar y pagar la invitación Deluxe.' }, 402);
    const usuario = await usuarioActual(request, env);
    const conAcceso = usuario && (usuario.esAdmin || await almacen.tieneAcceso(ev.id, usuario.id) || (ev.empresaId && await rolEnEmpresa(env, ev.empresaId, usuario.id)));
    if (!conAcceso) return json({ error: 'Para abrir el álbum, entra con tu cuenta (la del mail con el que compraste la invitación).', entrar: `/entrar?siguiente=${encodeURIComponent(`/panel/${ev.id}?k=${ev.clave}`)}` }, 401);
    if (!env.ALBUNEAR?.crearAlbum) return json({ error: 'Albunear no responde en este momento. Prueba en un rato.' }, 503);
    if (!/^\d{4}-\d{2}-\d{2}/.test(fechaAlbum(ev))) return json({ error: 'Primero carga la fecha del evento.' }, 400);
    // El dueño (si entra un administrador de Amo Invitar!, el álbum igual queda a nombre del cliente)
    const email = ev.empresaId ? (await duenoAlbum(env, ev) || usuario.email) : usuario.esAdmin ? ((await almacen.accesos(ev.id)).find((a) => a.rol === 'cliente')?.email || usuario.email) : usuario.email;
    let r;
    try {
      r = await crearAlbumIncluido(env, ev, { email, pais: paisVisitante(request) || null });
    } catch (e) {
      // Si Albunear todavía no tiene la puerta nueva (o falla), el camino de siempre: crear el álbum con el código de regalo
      console.error('albunear', e);
      if (ev.datos.vinculo?.albunear) return json({ error: 'No se pudo conectar tu álbum de Albunear. Prueba en un rato.' }, 502); // README (ronda 135): sin Classic de regalo
      try { const g = await env.ALBUNEAR.albumDeluxe(ev.id); if (g?.album?.panel || g?.crear) return json({ entrar: g.album?.panel || g.crear, album: g.album || null }); } catch (e2) { console.error('albunear', e2); }
      return json({ error: 'No se pudo crear el álbum en Albunear. Prueba en un rato.' }, 502);
    }
    return json({ entrar: r?.entrar, album: r?.album || null });
  }
  // README (ronda 108): Administración → Álbum QR. El álbum incluido en Deluxe se administra desde acá: Albunear ejecuta sus
  // propias rutas del panel en nombre del dueño del álbum (Socios.album). Lo pide quien entra al panel de la invitación.
  if (accion === 'albumqr' && request.method === 'POST') return proxyAlbumQr(env, request, ev, almacen); // README (ronda 186)
  // El interruptor "Activar" de la pestaña Álbum: prende la sección con el álbum de Albunear (reemplaza Instagram Wall)
  if (accion === 'album' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    if (b.activo === true && !['premium', 'deluxe'].includes(ev.paquete) && !admin) return json({ error: 'El álbum va con los planes Premium y Deluxe' }, 402);
    ev.datos.secciones = { ...(ev.datos.secciones || {}), album: b.activo === true };
    if (b.activo === true) { ev.datos.secciones.instagram = false; ev.datos.album = { ...(ev.datos.album || {}), origen: 'albunear' }; }
    await almacen.guardarEvento(ev);
    return json({ ok: true });
  }
  if (accion === 'admin' && request.method === 'POST') {
    const b = await request.json().catch(() => ({}));
    const texto = (x) => (typeof x === 'string' ? x.slice(0, 1500) : undefined);
    // Mesas ("Buscá tu mesa") y llegadas con pase: Deluxe (el pagado o el que piden las secciones elegidas)
    const adAnterior = ev.datos.admin || {};
    const deluxe = admin || ev.paquete === 'deluxe' || planNecesario(esquema, ev.datos) === 'deluxe' || ev.datos.mesasRegalo === true; // README (ronda 185): de regalo
    ev.datos.admin = { textoWa: texto(b.textoWa), textoWaLista: texto(b.textoWaLista), textoRecordatorio: texto(b.textoRecordatorio),
      asientos: Number.isFinite(Number(b.asientos)) ? Math.min(30, Math.max(2, Number(b.asientos))) : undefined, buscaMesa: b.buscaMesa !== false && deluxe, /* README (ronda 185): sin el switch: abierta con el plan */ checkin: b.checkin === true && deluxe, avisosMail: b.avisosMail !== false,
      // Aviso de respuestas nuevas por mail: no (solo en el panel) · cada (una por respuesta, hasta 20 por día) · diario (un resumen)
      avisoRespuestas: ['cada', 'diario'].includes(b.avisoRespuestas) ? b.avisoRespuestas : 'no' };
    // README (ronda 185): el plano de mesas (el mismo editor del organizador de mesas), los anfitriones sentados y la vista elegida
    if (b.plano && typeof b.plano === 'object') ev.datos.admin.plano = limpiarPlano(b.plano); else if (adAnterior.plano) ev.datos.admin.plano = adAnterior.plano;
    const anf = b.anfitriones && typeof b.anfitriones === 'object' ? b.anfitriones : adAnterior.anfitriones;
    if (anf) ev.datos.admin.anfitriones = { a: String(anf.a || '').slice(0, 10), b: String(anf.b || '').slice(0, 10) };
    const vp = ['plano', 'lista'].includes(b.vistaPlano) ? b.vistaPlano : adAnterior.vistaPlano;
    if (vp) ev.datos.admin.vistaPlano = vp;
    // README (ronda 185): el estilo de «Busca tu mesa» (Mesas → Estilo): foto con encuadre, paleta y tipografía
    const em = b.estiloMesa && typeof b.estiloMesa === 'object' ? b.estiloMesa : adAnterior.estiloMesa;
    if (em) {
      const foto = typeof em.foto === 'string' && /^(https:\/\/|\/)/.test(em.foto) ? em.foto.slice(0, 500) : '';
      ev.datos.admin.estiloMesa = { paleta: PALETAS[em.paleta] ? em.paleta : 'blanco', fuente: FUENTES.some((f) => f.id === em.fuente) ? em.fuente : FUENTES[0].id,
        foto, forma: em.forma === 'banner' ? 'banner' : 'circulo', fotoPos: /^[\d.]+% [\d.]+%$/.test(em.fotoPos || '') ? em.fotoPos : '50% 50%', fotoZoom: Math.min(3, Math.max(1, Number(em.fotoZoom) || 1)) };
    }
    await almacen.guardarEvento(ev);
    return json({ ok: true });
  }
  if (accion === 'publicar' && request.method === 'POST') {
    // README (ronda 87): el cliente final sin permiso (o la cuenta DEMO) no publica, antes de revisar lo que falta
    if (emp && !admin && (!emp.puedePublicar || emp.extras?.demo) && ev.producto === 'invitacion') { const b0 = await publicarConCredito(env, request, ev, esquema, emp); if (b0) return b0; }
    // README (ronda 91): una invitación a medida o corporativa se publica con su diseño terminado (activo)
    if (ev.producto === 'a-medida' && !ev.datos.propio?.activo) return json({ error: admin ? 'Falta activar el diseño propio (consola → Diseño propio).' : 'Tu invitación se puede publicar cuando el diseño esté listo. Te avisamos por email.' }, 409);
    const faltan = faltantes(esquema, ev.datos);
    if (faltan.length || !ev.slug) return json({ error: 'faltan', faltan }, 422);
    if (modoAcceso(ev) === 'pin' && !ev.datos.acceso?.pinPorInvitado && !/^\d{4}$/.test(ev.datos.acceso?.pin || '')) return json({ error: 'Falta el PIN' }, 422);
    if (await tienda.pagoPendiente(env, ev.id)) return json({ error: 'Se puede publicar cuando se acredite el pago. Mientras tanto, todo lo cargado queda guardado.' }, 402);
    // README (ronda 35): eventos de una empresa profesional: publicar usa un crédito (hasta Deluxe; los complementos y el diseño a medida van aparte)
    if (emp && ev.producto === 'invitacion' && !admin) {
      const bloqueo = await publicarConCredito(env, request, ev, esquema, emp);
      if (bloqueo) return bloqueo;
      const r2 = await publicarEvento(env, request, ev);
      if (r2.ok && emp.host && r2.link) r2.link = r2.link.replace(/^https?:\/\/[^/]+/, `https://${emp.host}`); // README (ronda 89)
      return r2.ok ? json(r2) : json({ error: r2.error || 'faltan', faltan: r2.faltan }, 422);
    }
    // README (ronda 28): nada se publica sin pagar. Los productos sueltos (Save The Date web, invitación simple)
    // se arman antes de pagar: el link aparece recién con el pago
    if (ev.producto !== 'invitacion' && ev.paquete === 'borrador' && !admin) return json({ error: 'pagar', plan: await tienda.estadoPlan(env, request, ev, esquema) }, 402);
    // Primero el resumen y el pago de lo que falte (plan y complementos)
    if (ev.producto === 'invitacion') {
      const plan = await tienda.estadoPlan(env, request, ev, esquema);
      if (plan.activar || plan.aPagar.eur > 0) return json({ error: 'pagar', plan }, 402);
    }
    const r = await publicarEvento(env, request, ev);
    return r.ok ? json(r) : json({ error: r.error || 'faltan', faltan: r.faltan }, 422);
  }
  return json({ error: 'no encontrado' }, 404);
}

// Al publicar: si pidió otros colores o tipografía (adicional pago), el pedido le llega al equipo
// una sola vez y desde ahí queda cerrado en el panel.
async function avisarDiseno(env, url, ev) {
  const d = ev.datos.diseno || {};
  // README (ronda 93): reabierto desde la consola, al volver a publicar se manda de nuevo y se vuelve a cerrar
  if ((d.enviado && !d.abierta) || (d.paleta?.modo !== 'cambiar' && d.tipografia?.modo !== 'cambiar')) return;
  // README (ronda 164): solo con el complemento «Cambios de diseño» pagado (en datos.extras, como en la consola) y prendido.
  // Si lo activó y no pagó, o lo apagó, no llega nada; si lo paga después de publicar, llega con el pago (tienda: «mejora»).
  if (!(ev.datos.extras || []).some((x) => ['diseno', 'paleta', 'tipografia'].includes(x))) return;
  if (!complementosElegidos(await esquemaDe(env, url, ev), ev.datos).includes('diseno')) return;
  const lineas = [
    `Evento: ${nombresDe(ev.datos.nombres)} · ${ev.tipo} · ${ev.modelo} ${ev.paquete}`,
    `Link: ${origenPublico(env, url)}${rutaInv(ev)}`,
    `Panel: ${origenPublico(env, url)}/panel/${ev.id}?k=${ev.clave}`,
    d.paleta?.modo === 'cambiar' ? `Colores: ${(d.paleta.colores || []).map((c, i) => `${i + 1}) ${(typeof c === 'string' ? c : c?.color) || 'quitar'}`).join(' · ') || '(sin elegir)'}${d.paleta.notas ? ` · ${d.paleta.notas}` : ''}` : 'Colores: originales',
    d.tipografia?.modo === 'cambiar' ? `Tipografía: ${[d.tipografia.nombre, d.tipografia.otra && `otra: ${d.tipografia.otra}`].filter(Boolean).join(' · ') || '(sin indicar)'}` : 'Tipografía: original',
  ];
  const para = String(env.ADMINS || '').split(/[,\s]+/).filter(Boolean)[0] || env.SUPPORT_EMAIL;
  try {
    if (para) await sendEmail(env, { to: para, subject: `Cambio de diseño pedido · ${nombresDe(ev.datos.nombres)}`, text: lineas.join('\n'), html: lineas.map((l) => `<p>${escHtml(l)}</p>`).join('') });
    ev.datos.diseno = { ...d, enviado: new Date().toISOString(), abierta: false };
  } catch (e) { console.error('[diseño]', e); }
}
function escribirRuta(o, ruta, v) {
  const ks = ruta.split('.'); let x = o;
  for (const k of ks.slice(0, -1)) { if (typeof x[k] !== 'object' || x[k] === null) { if (v === undefined) return; x[k] = {}; } x = x[k]; }
  if (v === undefined) delete x[ks.at(-1)]; else x[ks.at(-1)] = v;
}
const escHtml = (s) => String(s ?? '').replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

// Alta de un evento: la va a llamar la tienda después del pago
async function crearEvento(env, request, url) {
  if (!env.ADMIN_CLAVE || !igual(request.headers.get('x-admin') || '', env.ADMIN_CLAVE)) return json({ error: 'Sin permiso' }, 403);
  const b = await request.json();
  if (!PAQUETES.includes(b.paquete)) return json({ error: 'paquete' }, 400);
  const id = `ev_${crypto.randomUUID().replace(/-/g, '').slice(0, 10)}`;
  const clave = crypto.randomUUID().replace(/-/g, '');
  const ev = {
    id, producto: b.producto || 'invitacion', tipo: b.tipo || 'boda', modelo: b.modelo || null, paquete: b.paquete, aMedida: b.aMedida || null,
    estado: 'borrador', clave, empresaId: b.empresaId || null, slug: null,
    datos: { variante: b.variante || varianteDePais(b.pais), zonaHoraria: b.zonaHoraria, acceso: { modo: 'abierta' }, ...(b.datos || {}) },
  };
  await almacenDe(env).guardarEvento(ev);
  return json({ id, panel: `${origenPublico(env, url)}/panel/${id}?k=${clave}` }, 201);
}

async function vistaPrevia(env, url, request, id) {
  const ev = await eventoConClave(env, request, url, id);
  if (!ev) return html('Sin permiso', 403);
  // README (ronda 57): ?propio=1 → el administrador ve el diseño propio aunque todavía no esté activo
  const forzarPropio = url.searchParams.get('propio') === '1' && !!(await usuarioActual(request, env).catch(() => null))?.esAdmin;
  const pp = propioDe(ev.datos, forzarPropio);
  // README (ronda 91): a medida o corporativo sin diseño todavía: la plantilla provisoria (antes, solo un aviso)
  const base = pp?.base || ev.modelo || (ev.producto === 'a-medida' ? (ev.tipo === 'empresarial' ? 'provisorio-corp' : 'provisorio') : null);
  if (!base) return html('<p style="font-family:sans-serif;text-align:center;padding:40px">La vista previa aparece cuando el diseño está listo.</p>');
  const empresa = ev.empresaId ? await almacenDe(env).empresa(ev.empresaId) : null;
  const mj = await modeloJSON(env, base, url.origin, ev.tipo);
  const planV = await planVista(env, url, ev);
  // README (ronda 147): «gratis» sale del plan de la vista (antes, de lo pagado: una Gratis activada con la cuenta
  // regresiva prendida la cobraba pero no la mostraba)
  const evento = conFotosDeMuestra({ ...paraMotor(ev), modelo: base, paquete: planV === 'gratis' ? 'basic' : planV, gratis: planV === 'gratis' }, mj);
  // Con lista de invitados se ve como la ve el primero de la lista (o un ejemplo)
  let invitado = null;
  if (usaLista(ev.datos)) {
    const lista = await almacenDe(env).invitados(ev.id).catch(() => []);
    // README (ronda 117): el invitado de ejemplo, en el idioma de la invitación
    const EJEMPLO = { es: 'Nombre del invitado', en: 'Guest name', pt: 'Nome do convidado', fr: 'Nom de l’invité', it: 'Nome dell’invitato', de: 'Name des Gastes', nl: 'Naam van de gast', ca: 'Nom del convidat', zh: '宾客姓名' };
    invitado = lista[0] || { codigo: 'ejemplo', nombre: EJEMPLO[String(ev.datos.variante || 'es').slice(0, 2)] || EJEMPLO.es, pases: 1, mesa: '1' };
  }
  // README (ronda 147): ?sobre=1 (al prenderlo en el panel): esa vez se ve el sobre de apertura
  const r = await pagina(env, url, evento, { marca: await marcaEfectiva(env, empresa, ev), sinSobre: url.searchParams.get('sobre') !== '1', prueba: true, invitado, forzarPropio, avisoDemo: !!ev.empresaId && !!ev.datos.empresa?.demo && !ev.datos.empresa?.demoFin });
  // README (ronda 85): abierta fuera del panel y sin activar: un aviso de que solo la ve el cliente hasta pagar
  if (ev.empresaId) return r;
  if (ev.estado !== 'publicado') return conAvisoDueno(r, ev, 'sinPagar', `/panel/${ev.id}?k=${ev.clave}`, true);
  // README (ronda 147): publicada con algo agregado sin pagar: el aviso de que solo lo ve el cliente
  const debe = await tienda.estadoPlan(env, request, ev, await esquemaDe(env, url, ev)).then((pl) => (pl?.aPagar?.eur || 0) > 0).catch(() => false);
  return debe ? conAvisoDueno(r, ev, 'pendiente', `/panel/${ev.id}?k=${ev.clave}`, true) : r;
}

// README (ronda 85): aviso chico abajo de la invitación, solo para el dueño, en el idioma de la invitación
const AVISO_DUENO = {
  es: { sinPagar: 'Solo tú ves esta invitación. Para enviarla a tus invitados, hay que activarla (pagar).', pendiente: 'Lo agregado sin pagar solo lo ves tú. Para que lo vean tus invitados, hay que pagarlo.', boton: 'Ir a pagar' },
  en: { sinPagar: 'Only you can see this invitation. To send it to your guests, you need to activate it (pay).', pendiente: 'What you added without paying is only visible to you. Pay for it so your guests can see it.', boton: 'Go to payment' },
  pt: { sinPagar: 'Só você vê este convite. Para enviá-lo aos convidados, é preciso ativá-lo (pagar).', pendiente: 'O que você adicionou sem pagar só você vê. Para que os convidados vejam, é preciso pagar.', boton: 'Ir para o pagamento' },
  fr: { sinPagar: 'Vous seul voyez cette invitation. Pour l’envoyer à vos invités, il faut l’activer (payer).', pendiente: 'Ce que vous avez ajouté sans payer n’est visible que par vous. Payez-le pour que vos invités le voient.', boton: 'Aller au paiement' },
  it: { sinPagar: 'Solo tu vedi questo invito. Per inviarlo agli invitati devi attivarlo (pagare).', pendiente: 'Ciò che hai aggiunto senza pagare lo vedi solo tu. Pagalo perché lo vedano i tuoi invitati.', boton: 'Vai al pagamento' },
  de: { sinPagar: 'Nur du siehst diese Einladung. Um sie an deine Gäste zu senden, musst du sie aktivieren (bezahlen).', pendiente: 'Was du ohne Bezahlung hinzugefügt hast, siehst nur du. Bezahle es, damit deine Gäste es sehen.', boton: 'Zur Zahlung' },
  nl: { sinPagar: 'Alleen jij ziet deze uitnodiging. Om hem naar je gasten te sturen, moet je hem activeren (betalen).', pendiente: 'Wat je zonder betalen hebt toegevoegd, zie alleen jij. Betaal het zodat je gasten het zien.', boton: 'Naar betalen' },
};
async function conAvisoDueno(r, ev, cual, link, soloFuera = false) {
  if (!(r.headers.get('content-type') || '').includes('text/html')) return r;
  const L = AVISO_DUENO[String(ev.datos.variante || 'es').slice(0, 2)] || AVISO_DUENO.es;
  const e = (x) => String(x).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const aviso = `<div id="ai-aviso-dueno" style="position:fixed;left:50%;bottom:10px;transform:translateX(-50%);z-index:2147483000;width:calc(100% - 20px);max-width:520px;display:flex;align-items:center;gap:10px;padding:9px 12px;border-radius:12px;background:rgba(31,36,33,.92);color:#fff;font:500 13px/1.35 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)"${soloFuera ? ' hidden' : ''}><span style="flex:1">🔒 ${e(L[cual])}</span><a href="${e(link)}" style="flex:none;background:#4e9c87;color:#fff;text-decoration:none;font-weight:700;padding:6px 10px;border-radius:999px;white-space:nowrap">${e(L.boton)}</a></div>${soloFuera ? '<script>if(window.top===window)document.getElementById("ai-aviso-dueno").hidden=false</script>' : ''}`;
  const html = (await r.text()).replace(/<\/body>(?![\s\S]*<\/body>)/i, `${aviso}</body>`);
  return new Response(html, { status: r.status, headers: r.headers });
}

// Vista previa del panel: donde el cliente todavía no subió fotos van las fotos de la demo
// del modelo, muy desenfocadas (scripts/fotos-borrosas.py), así ve dónde va cada una sin
// confundirlas con las suyas. Si el modelo no las tiene, las siluetas genéricas. Si ya subió
// alguna en un grupo (galería, portada…) se muestran solo las suyas. Con "Incluir fotos"
// apagado no va ninguna. La invitación publicada nunca las usa.
const BASE = '/comun/img/base';
function conFotosDeMuestra(ev, modelo) {
  const on = (g) => ev.fotosOn?.[g] !== false;
  const vacio = (x) => !x || (Array.isArray(x) && !x.length);
  const borrosas = modelo?.demoBorrosas?.[ev.tipo] || modelo?.demoBorrosas?.boda;
  const tipoB = modelo?.demoBorrosas?.[ev.tipo] ? ev.tipo : 'boda';
  const dir = `/modelos/${ev.modelo}/demo/${tipoB}/borrosas`;
  const serie = (nombre, n) => Array.from({ length: n }, (_, i) => `${BASE}/${nombre}${i + 1}.jpg`);
  const muestra = borrosas ? {
    portada: (borrosas.portada.length ? borrosas.portada : ['foto1.jpg']).map((x) => `${dir}/${x}`),
    galeria: borrosas.galeria.map((x) => `${dir}/${x}`),
    rsvp: borrosas.rsvp ? `${dir}/${borrosas.rsvp}` : '/comun/img/borrosas/demo-lugar.jpg',
    instagram: borrosas.instagram ? `${dir}/${borrosas.instagram}` : `${dir}/${borrosas.galeria[0]}`,
    iglesia: '/comun/img/borrosas/demo-iglesia.jpg', lugar: '/comun/img/borrosas/demo-lugar.jpg',
    testigos: ['/comun/img/borrosas/demo-testigo1.jpg', '/comun/img/borrosas/demo-testigo2.jpg'],
    dress: [1, 2, 3, 4, 5, 6].map((n) => `/comun/img/borrosas/demo-dress${n}.jpg`),
  } : {
    portada: serie('hero-banner', 4), galeria: serie('foto', 6), rsvp: `${BASE}/rsvp.jpg`, instagram: `${BASE}/instagram.jpg`,
    iglesia: `${BASE}/iglesia.jpg`, lugar: `${BASE}/lugar.jpg`, testigos: serie('testigo', 4), dress: serie('dress-code', 6),
  };
  const f = { ...(ev.fotos || {}) };
  if (on('portada') && vacio(f.portada)) f.portada = muestra.portada.map((url) => ({ url, pos: '50% 30%' }));
  if (vacio(f.galeria)) f.galeria = muestra.galeria.map((url) => ({ url }));
  if (ev.fotosOn?.rsvp === true && !f.rsvp) f.rsvp = muestra.rsvp;
  if (on('historia') && !f.historia && modelo?.fotoHistoria) f.historia = borrosas ? `${dir}/inicial.jpg` : `${BASE}/rsvp.jpg`;
  if (on('instagram') && !f.instagram) f.instagram = muestra.instagram;
  if (on('album') && !f.album) f.album = muestra.instagram;
  // README (ronda 146): las fotos de los lugares son Premium: la de muestra, solo con el interruptor prendido
  const onLugares = ev.fotosOn?.lugares === true || (ev.fotosOn?.lugares === undefined && ['premium', 'deluxe'].includes(ev.paquete));
  const lugar = (l, foto) => ({ ...(l || {}), foto: l?.foto || (onLugares ? foto : '') });
  const testigos = muestra.testigos;
  const dc = ev.dresscode || {};
  return {
    ...ev,
    fotos: f,
    ceremonia: lugar(ev.ceremonia, muestra.iglesia),
    celebracion: lugar(ev.celebracion, muestra.lugar),
    ...(ev.previo ? { previo: lugar(ev.previo, muestra.lugar) } : {}), // README (ronda 141)
    testigos: (ev.testigos || []).map((x, i) => ({ ...x, foto: x.foto || (on('testigos') ? testigos[i % testigos.length] : '') })),
    dresscode: { ...dc, fotos: on('dresscode') && vacio(dc.fotos) ? muestra.dress.map((url) => ({ url })) : dc.fotos },
  };
}

async function media(env, partes) {
  if (partes[1] === 'perfil' && /\.json$/.test(partes[partes.length - 1] || '')) return new Response('', { status: 404 }); // README (ronda 185): los datos del perfil no se ven
  const o = await almacenDe(env).archivo(partes.slice(1).join('/'));
  return o ? new Response(o.cuerpo, { headers: { 'content-type': o.tipo, 'cache-control': 'public, max-age=31536000, immutable' } }) : new Response('', { status: 404 });
}

// ── Modo "Próximamente": con PREVIEW_KEY cargada, el público ve una página de espera ──
// Se entra una vez por navegador con ?preview=CLAVE (queda 90 días). Salir: ?preview=salir.
// Las invitaciones publicadas, las demos y los avisos de las pasarelas siguen funcionando.
const SIEMPRE_ABIERTO = /^\/(baja$|empresa-demos\/|api\/(stripe|mp)\/webhook|api\/rsvp|api\/invitados\.csv|api\/agendar\.ics|api\/mesa|mesa\/|api\/puerta|puerta\/|acceso\/|factura\/|media\/|comun\/|modelos\/|demo\/|favicon)/;
function proximamente(request, env, url) {
  // README (ronda 48): ABIERTO = '1' (wrangler.jsonc) abre todo al público: se pone el día de la mudanza
  if (String(env.ABIERTO || '') === '1') return null;
  const clave = String(env.PREVIEW_KEY || '').trim();
  if (!clave) return null;
  const q = url.searchParams.get('preview');
  if (q !== null) {
    const limpia = new URL(url); limpia.searchParams.delete('preview');
    const ok = q === clave;
    return new Response(null, { status: 302, headers: { location: limpia.pathname + limpia.search, 'set-cookie': `preview=${ok ? encodeURIComponent(clave) : ''}; Path=/; Max-Age=${ok ? 7776000 : 0}; HttpOnly; Secure; SameSite=Lax` } });
  }
  if (getCookie(request, 'preview') === clave || SIEMPRE_ABIERTO.test(url.pathname)) return null;
  // Invitaciones publicadas (/<tipo>/<slug>): abiertas
  if (/^\/[a-z0-9-]+\/[a-z0-9-]+\/?$/.test(url.pathname) && !/^\/(tienda|panel|vista|entrar|mi-cuenta|admin|auth)\//.test(url.pathname)) return null;
  if (/^\/[a-z0-9-]{3,60}\/?$/.test(url.pathname) && !reservado(url.pathname.replace(/\//g, ''))) return null; // README (ronda 161): link corto
  if (url.pathname.startsWith('/api/') || url.pathname.startsWith('/auth/')) return json({ error: 'Próximamente' }, 503);
  return html(`<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex, nofollow"><title>Amo Invitar · Muy pronto</title>
<link rel="stylesheet" href="/comun/fonts/google/great-vibes+jost.css"><style>body{margin:0;min-height:100vh;display:grid;place-items:center;text-align:center;background:#f6f5f3;color:#1f2421;font:17px/1.6 Jost,system-ui,sans-serif;padding:24px}img{width:min(280px,70vw);height:auto}h1{font:400 clamp(40px,8vw,64px)/1.1 'Great Vibes',cursive;color:#4e9c87;margin:24px 0 8px}a{color:#4e9c87}</style></head>
<body><main><img src="/comun/img/amoinvitar-fondo-claro.svg" alt="Amo Invitar!"><h1>Muy pronto</h1><p>Estamos preparando la nueva tienda de invitaciones digitales.</p><p><a href="https://amoinvitar.com">amoinvitar.com</a></p></main></body></html>`, 503, { 'retry-after': '86400', 'cache-control': 'no-store', 'x-robots-tag': 'noindex' });
}

// README (ronda 125): archivo público de Albunear (diseños del álbum) servido desde Amo Invitar! con caché de un día
// README (ronda 126): también la página del álbum para los invitados con marca blanca (/a/<slug>) y lo que usa: estilos, scripts,
// imágenes, traducciones y su API (sin cookies: el invitado se identifica con el encabezado x-guest).
// README (ronda 154): foto en base64 que manda el panel (ya optimizada) → bytes para Albunear
function bytesDe(b) {
  try { const bin = atob(String(b.datos || '')); const u = new Uint8Array(bin.length); for (let i = 0; i < bin.length; i++) u[i] = bin.charCodeAt(i); return { bytes: u, tipo: b.tipo }; } catch { return {}; }
}
// README (ronda 154): también la API de Momentos (/api/momentos/<slug> y sus «me gusta»)
const RUTA_ALBUM_API = /^(api\/a\/[\w-]+(\/[\w/-]*)?|api\/momentos\/[\w-]+(\/like\/[\w-]+)?|api\/config|api\/up|i18n\/[a-z0-9-]+\.js)$/;
async function pasarAAlbunear(env, request, ruta, url) {
  const h = new Headers();
  for (const k of ['accept', 'accept-language', 'content-type', 'content-length', 'x-guest', 'x-lang', 'cf-ipcountry', 'cf-connecting-ip', 'user-agent', 'range']) { const v = request.headers.get(k); if (v) h.set(k, v); }
  // README (ronda 154): solo las cookies del álbum (fw_…: sesión del invitado, clave del álbum, visitante de Momentos), nunca
  // las de Amo Invitar!. Así el invitado no tiene que volver a escribir la clave ni entrar de nuevo.
  const cookies = String(request.headers.get('cookie') || '').split(/;\s*/).filter((c) => /^fw_[\w-]+=/.test(c));
  if (cookies.length) h.set('cookie', cookies.join('; '));
  h.set('x-socio-base', '/album-recursos');
  // El cuerpo pasa sin copiarlo en memoria (la subida por el Worker cuando la red no llega a R2: hasta ~100 MB)
  const r = await env.ALBUNEAR.fetch(new Request('https://albunear.interno/' + ruta + url.search, { method: request.method, headers: h, body: ['GET', 'HEAD'].includes(request.method) ? undefined : request.body, duplex: 'half' }));
  const out = new Headers();
  for (const k of ['content-type', 'cache-control', 'content-range', 'accept-ranges', 'vary', 'location']) { const v = r.headers.get(k); if (v) out.set(k, v); }
  const setCookies = typeof r.headers.getSetCookie === 'function' ? r.headers.getSetCookie() : r.headers.getAll?.('set-cookie') || [];
  for (const c of setCookies) if (/^fw_[\w-]+=/.test(c)) out.append('set-cookie', c);
  return new Response(r.body, { status: r.status, headers: out });
}
async function paginaAlbum(env, request, url, slug) {
  if (!env.ALBUNEAR?.fetch) return new Response('', { status: 404 });
  try { return await pasarAAlbunear(env, request, /^(album|momentos|moments)\//.test(slug) ? slug : 'a/' + slug, url); } catch (e) { console.error('álbum invitado', e); return new Response('', { status: 502 }); }
}
async function recursoAlbum(env, ctx, url, ruta, request) {
  if (RUTA_ALBUM_API.test(ruta) && env.ALBUNEAR?.fetch) {
    try { return await pasarAAlbunear(env, request, ruta, url); } catch (e) { console.error('álbum api', e); return new Response('', { status: 502 }); }
  }
  if (request.method !== 'GET' || !/^(css\/[\w.-]+\.css|js\/[\w./-]+\.js|img\/[\w./-]+|themes\/[\w.-]+|fonts\/[\w.-]+|fonts\/files\/[\w.-]+)$/.test(ruta) || !env.ALBUNEAR?.fetch) return new Response('', { status: 404 });
  const cache = globalThis.caches?.default, clave = new Request(url.origin + '/album-recursos/' + ruta + '?r=158') /* README (ronda 158): subir el número cuando cambian los archivos de Albunear */;
  const guardada = cache ? await cache.match(clave).catch(() => null) : null;
  if (guardada) return guardada;
  let r;
  try { r = await env.ALBUNEAR.fetch(new Request('https://albunear.interno/' + ruta)); } catch (e) { console.error('recurso álbum', e); return new Response('', { status: 502 }); }
  if (!r.ok) return new Response('', { status: r.status });
  const tipo = r.headers.get('content-type') || '';
  const cuerpo = /css/.test(tipo) || ruta.endsWith('.css')
    ? (await r.text()).replace(/url\((['"]?)\/(themes|fonts|img)\//g, 'url($1/album-recursos/$2/')
    : await r.arrayBuffer();
  // README (ronda 158): el tipo según la extensión (las fuentes llegaban como text/plain) y las fuentes y el logo abiertos a otros
  // orígenes: el libro de visitas en HTML descargado las pide desde la compu del cliente
  const ext = (ruta.match(/\.(\w+)$/) || [])[1];
  const TIPOS = { woff2: 'font/woff2', woff: 'font/woff', ttf: 'font/ttf', otf: 'font/otf', css: 'text/css; charset=utf-8', js: 'text/javascript; charset=utf-8', svg: 'image/svg+xml', webp: 'image/webp', png: 'image/png', jpg: 'image/jpeg', jpeg: 'image/jpeg' };
  const cab = { 'content-type': TIPOS[ext] || tipo || 'application/octet-stream', 'cache-control': 'public, max-age=86400' };
  if (/^(fonts|img)\//.test(ruta)) cab['access-control-allow-origin'] = '*';
  const res = new Response(cuerpo, { headers: cab });
  if (cache) ctx.waitUntil(cache.put(clave, res.clone()).catch(() => {}));
  return res;
}

export default {
  async scheduled(controller, env, ctx) {
    ctx.waitUntil(admin.tareas(controller, env).catch((e) => console.error('[tareas]', e)));
    // README (ronda 181): las invitaciones vencidas se borran enteras un día después de vencer (tarea diaria de las 4)
    // README (ronda 182): con avisos por email 30, 15, 7 y 1 día antes (src/purga.js); nada se borra sin 30 días de aviso
    if (controller.cron === '0 4 * * *') ctx.waitUntil(avisarYBorrar(env).then((r) => console.log('[purga]', JSON.stringify(r))).catch((e) => console.error('[purga]', e)));
  },

  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const partes = url.pathname.split('/').filter(Boolean);
    const [p0, p1] = partes;
    // README (ronda 125): estilos, fondos y fuentes de los diseños del álbum para la pestaña Diseño (sin iframe). Vienen de
    // Albunear por el enlace interno (Socios.fetch) y se sirven desde este dominio (también el del profesional): el panel no
    // carga nada de albunear.com. En el CSS, las rutas /themes/ y /fonts/ se reescriben a esta misma carpeta.
    // Va fuera de /panel/: ahí los .css y .js los sirve Cloudflare directo (run_worker_first en wrangler.jsonc) y daban 404.
    if (p0 === 'album-recursos') return await recursoAlbum(env, ctx, url, partes.slice(1).join('/'), request);
    // README (ronda 126): álbum de los invitados con marca blanca (Event Studio Duo), en este dominio o en el del profesional
    if (p0 === 'a' && /^[\w-]{2,80}$/.test(p1 || '') && partes.length === 2 && request.method === 'GET') return await paginaAlbum(env, request, url, p1);
    // README (ronda 154): el álbum de los invitados (todas las fotos) y Momentos, también con marca blanca
    // README (ronda 163): Albunear usa /moments/ en los álbumes que no son en español ni portugués
    if ((p0 === 'album' || p0 === 'momentos' || p0 === 'moments') && /^[\w-]{2,80}$/.test(p1 || '') && partes.length === 2 && request.method === 'GET') return await paginaAlbum(env, request, url, `${p0}/${p1}`);
    // README (ronda 127): su página de privacidad neutra (responsable: el profesional)
    if (p0 === 'a' && /^[\w-]{2,80}$/.test(p1 || '') && partes.length === 3 && partes[2] === 'privacidad' && request.method === 'GET') return await paginaAlbum(env, request, url, `${p1}/privacidad`);
    tienda.opcionesTienda.esquemaDe = (ev) => esquemaDe(env, url, ev);
    tienda.opcionesTienda.publicar = publicarEvento;
    tienda.opcionesTienda.album = (ev) => albumAutomatico(env, ev, null); // README (ronda 98)
    tienda.opcionesTienda.avisarDiseno = (ev) => avisarDiseno(env, url, ev); // README (ronda 164): cambios de diseño pagados después de publicar
    // README (ronda 47): precios base y precios fijos por país editados en /admin (caché corta), antes de calcular cualquier precio
    if (p0 === 'api' || p0 === 'panel' || p0 === 'tienda') await cargarConfig(env);
    // README (ronda 38): dominio propio de una empresa Studio (invitaciones.tusalon.com). Ahí solo se sirven las invitaciones
    // de esa empresa (y lo que necesitan para verse y responder); nada de la web ni del panel de Amo Invitar!.
    const host = (env.MODO_LOCAL && request.headers.get('x-host')) || url.hostname;
    const empHost = HOST_PROPIO.test(host) ? null : await empresaDeHost(env, host);
    if (empHost) { const r = await dominioPropio(env, request, url, empHost); if (r) return r; }
    const cerrado = empHost ? null : proximamente(request, env, url);
    if (cerrado) return cerrado;
    // README (ronda 31): los paneles viejos de los clientes (en Hostinger, la carpeta /panel/ servida en
    // panel.amoinvitar.com) siguen en su subdominio, desde la carpeta "panel/" del bucket del sitio viejo. El panel
    // nuevo queda en amoinvitar.com/panel: no se pisan. (docs/etapa-2-web.md)
    if (env.LEGADO && url.hostname === (env.PANEL_VIEJO_HOST || 'panel.amoinvitar.com')) {
      return (await servirLegado(request, env, url, { prefijo: 'panel' })) || html('No encontrado', 404);
    }
    try {
      const M = request.method;
      // README (ronda 57): archivos del diseño propio de una invitación (lo subido, o el del modelo base)
      if (p0 === 'propio') { const r = await servirPropio(env, url); if (r) return r; }
      if (p0 === 'auth') {
        if (p1 === 'enlace' && M === 'POST') return await cuenta.pedirEnlace(request, env);
        if (p1 === 'enlace') return await cuenta.entrarConEnlace(request, env);
        if (p1 === 'google' && partes[2] === 'album') return await cuenta.googleAlbum(request, env); // README (ronda 187)
        if (p1 === 'google' && partes[2] === 'vuelta') return await cuenta.googleVuelta(request, env);
        if (p1 === 'google') return await cuenta.google(request, env);
        if (p1 === 'salir') return await cuenta.salir(request, env);
      }
      if (p0 === 'api') {
        if (p1 === 'muestrario' && partes.length === 3 && M === 'GET') return await apiMuestrario(env, partes[2]); // README (ronda 88)
        if (p1 === 'cuenta' && partes[2] === 'eliminar' && M === 'POST') return await cuenta.eliminar(request, env);
        // README (ronda 185): «Mi cuenta»: nombre, foto de perfil y cerrar la cuenta
        if (p1 === 'cuenta' && partes[2] === 'perfil' && M === 'POST') return await cuenta.guardarPerfil(request, env);
        if (p1 === 'cuenta' && partes[2] === 'foto' && (M === 'POST' || M === 'DELETE')) return await cuenta.fotoPerfil(request, env);
        if (p1 === 'cuenta' && partes[2] === 'cerrar' && M === 'POST') return await cuenta.cerrarCuenta(request, env);
        if (p1 === 'contacto' && M === 'POST') return await contacto(request, env);
        if (p1 === 'cuenta') return await cuenta.cuenta(request, env);
        if (p1 === 'tienda') {
          const a = partes[2];
          if (a === 'catalogo') return await tienda.catalogo(request, env);
          if (a === 'cotizar' && M === 'POST') return await tienda.cotizar(request, env);
          if (a === 'mejora' && M === 'POST') return await tienda.cotizarMejora(request, env);
          if (a === 'comprar' && M === 'POST') return await tienda.comprar(request, env);
          if (a === 'confirmar') return await tienda.confirmar(request, env);
          if (a === 'empezar' && M === 'POST') return await tienda.empezar(request, env);
        }
        if (p1 === 'stripe' && partes[2] === 'webhook' && M === 'POST') return await tienda.webhookStripe(request, env);
        if (p1 === 'mp' && partes[2] === 'webhook') return await tienda.webhookMp(request, env);
        if (p1 === 'admin' && partes[2] === 'pedidos' && partes[4] === 'cobrado' && M === 'POST') return await tienda.marcarCobrado(request, env, partes[3]);
        if (p1 === 'admin' && partes[2] === 'adicionales') return await consola.adicionales(request, env, partes[3], partes[4]); // README (ronda 95)
        if (p1 === 'empresa') return await empresaApi.api(request, env, partes);
        if (p1 === 'profesionales' && partes[2] === 'solicitud' && M === 'POST') return await profesionales.solicitud(request, env);
        if (p1 === 'admin' && partes[2] === 'estadisticas') return await sa.estadisticas(request, env);
        if (p1 === 'admin' && partes[2] === 'pedidos' && !partes[3]) return await sa.pedidos(request, env);
        if (p1 === 'admin' && partes[2] === 'pedidos' && partes[3] && partes[4] && partes[4] !== 'cobrado') return await sa.accionPedido(request, env, partes[3], partes[4]);
        if (p1 === 'admin' && partes[2] === 'facturas' && partes[3] && partes[4] === 'reenviar') return await sa.reenviarFactura(request, env, partes[3]);
        if (p1 === 'admin' && partes[2] === 'cupones') return await sa.cupones(request, env, partes[3], partes[4]);
        if (p1 === 'admin' && partes[2] === 'plantilla-borrador') return await sa.plantillaBorrador(request, env);
        if (p1 === 'admin' && partes[2] === 'auto-borradores') return await sa.autoBorradores(request, env);
        if (p1 === 'admin' && partes[2] === 'pedidos-cambio') return await adminPedidosCambio(env, request, url, partes[3]); // README (ronda 162)
        if (p1 === 'admin' && partes[2] === 'eventos' && !partes[3]) return await sa.eventos(request, env);
        if (p1 === 'admin' && partes[2] === 'eventos' && partes[3] && partes[4]) return await sa.accionEvento(request, env, partes[3], partes[4]);
        if (p1 === 'admin' && partes[2] === 'usuarios') return await sa.usuarios(request, env, partes[3]);
        if (p1 === 'admin' && partes[2] === 'consultas') return await sa.consultas(request, env, partes[3], partes[4]);
        if (p1 === 'admin' && partes[2] === 'mail-libre') return await sa.mailLibreAdmin(request, env); // README (ronda 183)
        if (p1 === 'admin' && partes[2] === 'registro') return await sa.registro(request, env);
        if (p1 === 'admin' && partes[2] === 'precios') return await sa.precios(request, env);
        if (p1 === 'admin' && partes[2] === 'limpieza') return await sa.limpieza(request, env); // README (ronda 48)
        if (p1 === 'admin' && partes[2] === 'propio' && partes[3]) return await adminPropio(request, env, partes[3], partes[4]); // README (ronda 57)
        if (p1 === 'admin' && partes[2] === 'resumen') return await consola.resumen(request, env);
        if (p1 === 'admin' && partes[2] === 'pro') return await consola.accionPro(request, env, partes);
        if (p1 === 'admin' && partes[2] === 'medidas' && partes[3] && partes[4]) return await consola.medida(request, env, partes[3], partes[4]);
        if (p1 === 'admin' && partes[2] === 'facturas') return await admin.facturasJson(request, env);
        if (p1 === 'admin' && partes[2] === 'verifactu' && M === 'POST') return await admin.verifactuEnviar(request, env);
        if (p1 === 'rsvp' && request.method === 'POST') return await rsvp(env, request);
        if (p1 === 'canciones' && partes[2] === 'buscar') return await cancionesApi.buscar(env, request, url, ctx); // README (ronda 169)
        if (p1 === 'canciones' && partes[2] && partes.length === 3) return await cancionesApi.apiCanciones(env, request, url, partes[2], { secreto: secretoDe(env) });
        if (p1 === 'regalos' && partes[2] && partes.length === 3) return await regalosApi.apiRegalos(env, request, url, partes[2], { secreto: secretoDe(env), origen: origenPublico(env, url) }); // README (ronda 166)
        if (p1 === 'invitados.csv') return await invitadosCSV(env, request, url);
        if (p1 === 'agendar.ics') return agendarICS(url); // README (ronda 74)
        if (p1 === 'mesa') return await buscarMesa(env, request, url);
        if (p1 === 'mesas') return await rutasMesas(env, request, url, partes, mesasCtx(env, url)); // README (ronda 172)
        if (p1 === 'album' && partes[2] === 'demo' && M === 'POST') return await demoAlbumQr(env, request, url); // README (ronda 186 b)
        if (p1 === 'puerta') return await apiPuerta(env, request, url);
        if (p1 === 'panel' && partes[2]) return await apiPanel(env, request, url, partes);
        if (p1 === 'eventos' && request.method === 'POST') return await crearEvento(env, request, url);
        return json({ error: 'no encontrado' }, 404);
      }
      // README (ronda 82): baja de los mails de la consola (link firmado al pie de cada mail)
      if (p0 === 'baja' && partes.length === 1) return await bajaMails(env, url);
      if (p0 === 'media') return await media(env, partes);
      if (p0 === 'recuerdo' && partes.length === 3 && ['pdf', 'web'].includes(partes[2])) return await descargaRecuerdo(env, request, url, partes[1], partes[2]);
      if (p0 === 'pagar' && partes.length === 2 && /^[a-z0-9]{6,20}$/i.test(p1)) return html(pagarHTML({ id: p1 }), 200, { 'cache-control': 'no-store', 'x-robots-tag': 'noindex' }); // README (ronda 95): cobro adicional
      if (p0 === 'factura' && p1) return await admin.facturaCliente(request, env, p1);
      if (p0 === 'admin' && p1 === 'facturas') return await admin.facturasImprimir(request, env);
      if (p0 === 'admin' && p1 === 'facturas.csv') return await admin.facturasCsv(request, env);
      // README (ronda 88): muestrario de modelos de un profesional (página y datos)
      if (p0 === 'muestrario' && partes.length === 2) return await conPais(await paginaMuestrario(env, request, url, p1, !!empHost), request);
      if (p0 === 'demo' && partes.length === 2) {
        // README (ronda 42): las demos de 15 del sitio viejo (/demo/disco15) son la misma demo con el evento de 15
        const m15 = /^([a-z]+)15$/.exec(p1);
        if (m15 && MODELOS.some((x) => x.id === m15[1])) return Response.redirect(new URL(`/demo/${m15[1]}?evento=15${url.search.replace(/^\?/, '&')}`, url.origin).href, 301);
        const r = await demo(env, url, request, p1);
        // Demo del sitio viejo (otro nombre de carpeta): del bucket del sitio viejo
        if (r.status === 404) { const v = await servirLegado(request, env, url); if (v) return v; }
        return r;
      }
      if (p0 === 'std' && partes.length === 2 && p1.startsWith('ev_')) return await saveTheDate(env, url, request, p1);
      // README (ronda 133): la invitación a medida o corporativa, hasta que el diseño esté listo, se pide paso a paso en /medida/
      // README (ronda 184): el organizador de mesas tiene su propio panel (los links de mails y pedidos llevan a /panel/<id>)
      if (p0 === 'panel' && partes.length === 2 && p1.startsWith('ev_')) { const evM = await almacenDe(env).evento(p1).catch(() => null); if (evM?.producto === 'mesas') return Response.redirect(new URL(`/mesas/panel/${p1}${url.search}`, url.origin).href, 302); if (evM?.producto === 'album') return Response.redirect(new URL(`/album/panel/${p1}${url.search}${url.hash}`, url.origin).href, 302); }
      // README (ronda 186 b): demo del Álbum QR (vista del invitado y del panel, como el demo de Albunear)
      if (p0 === 'album' && p1 === 'panel' && partes[2] === 'demo' && partes.length === 3 && M === 'GET') return html(paginaDemoAlbum({ clave: claveVisitante(request) }), 200, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
      // README (ronda 186): panel del Álbum QR vendido acá (con la cuenta o con la clave del link)
      if (p0 === 'album' && p1 === 'panel' && partes.length === 3 && partes[2].startsWith('ev_') && M === 'GET') {
        const evA = await eventoConClave(env, request, url, partes[2]);
        if (!evA || evA.producto !== 'album') {
          if (!(await usuarioActual(request, env).catch(() => null))) return Response.redirect(new URL(`/entrar?siguiente=${encodeURIComponent(url.pathname)}`, url.origin).href, 302);
          return html('<!DOCTYPE html><meta charset="utf-8"><title>Amo Invitar!</title><p style="font-family:system-ui;padding:40px;text-align:center">Esta cuenta no tiene acceso a este álbum. <a href="/mi-cuenta">Mi cuenta</a></p>', 403);
        }
        return html(paginaPanelAlbum({ id: evA.id, k: url.searchParams.get('k') || '', clave: claveVisitante(request) }), 200, { 'cache-control': 'private, no-store', 'x-robots-tag': 'noindex' });
      }
      if (p0 === 'panel' && partes.length === 2 && p1.startsWith('ev_')) { const r = await aMedidaEnPasos(env, request, url, p1); if (r) return r; return await conPais(await env.ASSETS.fetch(new URL('/panel/', url.origin)), request); }
      if (p0 === 'medida' && partes.length === 2 && p1.startsWith('ev_')) return await conPais(await env.ASSETS.fetch(new URL('/medida/', url.origin)), request);
      // README (ronda 89): el tablero profesional con el país del visitante (para la bandera, sin pasar por la web)
      // README (ronda 152): Mis invitaciones y Entrar con el país del visitante (la bandera y la moneda, sin pasar por la web)
      if ((p0 === 'mi-cuenta' || p0 === 'entrar') && partes.length === 1 && M === 'GET') return await conPais(await env.ASSETS.fetch(new URL(`/${p0}/`, url.origin)), request, 'data-pais-ip');
      if (p0 === 'empresa' && partes.length === 1 && M === 'GET') return await conPais(await env.ASSETS.fetch(new URL('/empresa/', url.origin)), request);
      if (p0 === 'mesa' && partes.length === 2) return await paginaMesa(env, url, p1, request);
      if (p0 === 'mesa' && partes.length === 4 && partes[2] === 'pase') return await paginaPase(env, url, p1, partes[3], request); // README (ronda 173)
      if (p0 === 'mesas') { const r = await rutasMesas(env, request, url, partes, mesasCtx(env, url)); if (r) return r; } // README (ronda 172)
      if (p0 === 'puerta' && partes.length === 2) return await paginaPuerta(env, url, p1, request);
      if (p0 === 'vista' && partes.length === 2) return await vistaPrevia(env, url, request, p1);
      if (p0 === 'acceso' && partes.length === 2 && request.method === 'POST') return await entrarConPin(env, request, p1);
      if (p0 === 'acceso' && partes.length === 3 && partes[2] === 'dueno') return await entrarDueno(env, request, url, p1);
      if (partes.length === 2 && /^[a-z0-9-]+$/.test(p0) && /^[a-z0-9-]+$/.test(p1)) {
        const r = await publicada(env, url, request, p0, p1, ctx);
        if (r) return r;
      }
      // README (ronda 161): link corto de una invitación (amoinvitar.com/juana-y-pedro)
      if (partes.length === 1 && /^[a-z0-9-]{3,60}$/.test(p0) && !reservado(p0) && (M === 'GET' || M === 'HEAD')) {
        const r = await publicada(env, url, request, null, p0, ctx);
        if (r) return r;
      }
    } catch (err) {
      if (err instanceof HttpError) {
        return p0 === 'api' || request.method !== 'GET' ? json({ error: err.message, ...err.extra }, err.status) : html(err.message, err.status);
      }
      console.error(err);
      return p0 === 'api' ? json({ error: 'Algo falló. Probar de nuevo en un momento.' }, 500) : html('Error al armar la página', 500);
    }
    // Archivos de public/ (páginas, estilos, imágenes)
    // README (ronda 36): la página «Tienda» ya no existe como portada: el camino es modelos → panel desde la web.
    // Se conserva solo para los flujos que la usan por dentro (?empezar, ?producto, ?cancelado) y /tienda/gracias.
    // README (ronda 46): un pago cancelado vuelve al panel de la invitación (no a la tienda vieja)
    if (request.method === 'GET' && /^\/tienda\/?(index\.html)?$/.test(url.pathname) && url.searchParams.has('cancelado')) {
      try {
        const p = await env.DB.prepare('SELECT evento_id FROM pedidos WHERE id = ?').bind(url.searchParams.get('cancelado')).first();
        const ev = p?.evento_id ? await almacenDe(env).evento(p.evento_id) : null;
        if (ev) return Response.redirect(new URL(`/panel/${ev.id}?k=${encodeURIComponent(ev.clave)}&pago=cancelado`, url.origin).href, 302);
      } catch (e) { console.error('cancelado', e); }
      return Response.redirect(new URL('/mi-cuenta', url.origin).href, 302);
    }
    if (request.method === 'GET' && /^\/tienda\/?(index\.html)?$/.test(url.pathname) && !['empezar', 'producto', 'cancelado'].some((k) => url.searchParams.has(k))) {
      return Response.redirect(new URL('/crear-invitacion' + (url.searchParams.get('paquete') ? `?paquete=${encodeURIComponent(url.searchParams.get('paquete'))}` : ''), url.origin).href, 302);
    }
    // README (ronda 42): las páginas de la web se sirven armadas para cada país (src/sitio/nuevo.js), nunca sueltas
    if (url.pathname.startsWith('/sitio/')) return noExiste();
    const archivo = await env.ASSETS.fetch(request);
    if (archivo.status !== 404) return archivo;
    // README (ronda 30) · Etapa 2: la web nueva (public/sitio/…) y, lo que todavía no se rehízo, el sitio viejo desde
    // el bucket LEGADO (con sus css y scripts, para las invitaciones activas del sistema anterior)
    // (README ronda 31) La web nueva siempre (oculta fuera del dominio principal: src/sitio/nuevo.js); el sitio viejo,
    // cuando está su bucket (LEGADO)
    const nuevo = await sitioNuevo(env, request, url);
    if (nuevo) return nuevo;
    // README (ronda 161): un 404 en /<algo> puede ser un link corto que todavía no se publicó: que no quede en caché
    const corto = partes.length === 1 && /^[a-z0-9-]{3,60}$/.test(p0) && !reservado(p0);
    const sin404 = (r) => { if (!corto || r.status !== 404) return r; const h = new Headers(r.headers); h.set('cache-control', 'no-store'); return new Response(r.body, { status: 404, headers: h }); };
    if (env.LEGADO) { try { const v = await servirLegado(request, env, url); if (v) return sin404(v); } catch (e) { console.error('legado', e); } }
    // Lo demás es del sitio de siempre: en otro dominio (app.amoinvitar.com) se manda allá;
    // en el mismo dominio se pide al hosting actual sin que el visitante lo note
    if (env.ORIGEN_ANTIGUO) {
      const viejo = new URL(url.pathname + url.search, env.ORIGEN_ANTIGUO);
      if (viejo.host !== url.host) {
        // La app todavía no tiene portada propia: en app.amoinvitar.com el inicio es la tienda
        if (url.pathname === '/') return Response.redirect(new URL('/crear-invitacion', url.origin).href, 302);
        return Response.redirect(viejo.href, 302);
      }
      return sin404(await fetch(new Request(viejo, request)));
    }
    return sin404(html('No encontrado', 404));
  },
};

// README (ronda 52): puerta interna para Albunear (service binding, entrypoint «Socios»): invitación incluida en el álbum Platinum
export { Socios } from './socios.js';
