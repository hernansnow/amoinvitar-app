// Tienda: el cliente elige, paga y le queda creado el evento con su panel.
//
//   GET  /api/tienda/catalogo?moneda=        modelos, paquetes, productos y extras con precios en su moneda
//   POST /api/tienda/cotizar                  total de un pedido y medios de pago disponibles
//   POST /api/tienda/comprar                  crea el pedido y devuelve a dónde ir a pagar
//   GET  /api/tienda/confirmar?orden=&session= al volver de la pasarela
//   POST /api/stripe/webhook · /api/mp/webhook  avisos de las pasarelas (por si cierran la pestaña)
//   POST /api/admin/pedidos/<id>/cobrado       marcar una transferencia como cobrada
//
// Los precios de lista están en euros (src/catalogo.js) y se cobran en la moneda del visitante.
import { nuevoOrganizador } from '../mesas/index.js'; // README (ronda 184)
import { json, readJson, isEmail, str, randomId, now, HttpError, getCookie, cookie, isSecureRequest } from '../lib/util.js';
import { rutaInv } from '../lib/links.js'; // README (ronda 161)
import { CURRENCIES, currencyForCountry, getRates, priceIn, isZeroDecimal, promoPara, promosVigentes, categoriaDeTipo, PLANES_PROMO, claveDePromo, aplicaDe, cargarConfig, paisFiscal, convertirSimple } from '../lib/fx.js';
import { formatMoney } from '../lib/dinero.js';
import { methodsFor, transferInfo, createMpPreference, findMpApproved, getMpPayment } from '../lib/pagos.js';
import { createCheckoutSession, getPaymentIntent, retrieveCheckoutSession, verifyWebhook } from '../lib/stripe.js';
import { createPaypalOrder, capturePaypalOrder } from '../lib/paypal.js';
import { sendEmail, mailPedidoListo, mailRecuerdoListo, mailAdicionalPagado, mailTransferencia, mailAvisoInterno, mailFactura } from '../lib/email.js';
import { issueInvoice, invoiceUrl } from '../lib/facturas.js';
import { verifactuMode, sendPending } from '../lib/verifactu.js';
import { reverseChargeFor } from '../lib/vies.js';
import { pagarCompra } from '../pro/compras.js';
import { usuarioActual, crearUsuario } from '../lib/auth.js';
import { almacenD1 } from '../almacen.js';
import { RECUERDO, PAQUETES, PRODUCTOS, EXTRAS, NOMBRES_PAQUETE, RESUMEN_PAQUETES, MODELOS_GRATIS, A_MEDIDA, PROFESIONALES, ALBUM_PRO, PVP_PRO, precioPedido, comprable } from '../catalogo.js';
import { MODELOS, TIPOS_EVENTO, CON_TARJETA_STD, modelo as buscarModelo, nombreModelo, conEvento } from '../modelos.js';
import { varianteDePais } from '../textos/index.js';
import { varianteVisitante, bautizoVisitante, sweet16Visitante } from '../sitio/visitante.js';
import { diceBautizo } from '../sitio/variantes.js';
import { planNecesario, complementos, NIVELES, REGLAS_ACTUALES, limiteGratis, sellarReglas } from '../panel/esquemas.js';
import { venceEvento, fechaEvento } from '../vencimiento.js';
import { ZONAS } from '../datos/zonas.js';
import { idiomaPara, recordarIdioma, idiomaDeRequest } from '../lib/idioma-mail.js'; // README (ronda 118)

const ORDEN = ['gratis', 'basic', 'premium', 'deluxe'];
// index.js pasa cómo armar el esquema del panel (necesita los modelos de public/)
export const opcionesTienda = { esquemaDe: null, publicar: null, avisarDiseno: null };
const sitio = (env, request) => String(env.SITE_URL || new URL(request.url).origin).replace(/\/$/, '');
const paisIp = (request) => request.cf?.country || request.headers.get('cf-ipcountry') || 'XX';
const paisReal = paisIp;
// País para el IVA y los descuentos: el de la IP y el de facturación (si es distinto, manda el que menos descuenta o el europeo)
const paisDe = (request, b) => paisFiscal(paisIp(request), b?.paisFact || b?.factura?.pais);
const COOKIE_PEDIDO = 'ai_p';

function monedaPedida(request, pedida) {
  if (CURRENCIES.includes(pedida)) return pedida;
  const c = String(getCookie(request, 'cur') || '').toUpperCase();
  return CURRENCIES.includes(c) ? c : currencyForCountry(paisReal(request));
}

// ── Qué se está comprando ────────────────────────────────────────────
// Devuelve el pedido validado y su nombre para mostrar
function validarPedido(p) {
  const producto = str(p?.producto, 30) || 'invitacion';
  if (!comprable(producto)) throw new HttpError(400, 'Ese producto se cotiza aparte. Escribirnos por WhatsApp o mail.');
  const extras = [...new Set([].concat(p.extras || []).filter((x) => EXTRAS[x]))];
  if (producto === 'invitacion') {
    const m = buscarModelo(p.modelo);
    const tipo = str(p.tipo, 20);
    if (!m || !m.eventos.includes(tipo)) throw new HttpError(400, 'Elegir un diseño disponible para ese evento');
    const paquete = ORDEN.includes(p.paquete) ? p.paquete : 'basic';
    if (paquete === 'gratis' && !(m.gratis || MODELOS_GRATIS.includes(m.id))) throw new HttpError(400, 'Ese diseño no tiene versión gratis');
    const tipoNombre = TIPOS_EVENTO.find((t) => t.id === tipo)?.nombre || tipo;
    return { producto, tipo, modelo: m.id, paquete, extras: paquete === 'gratis' ? [] : extras, nombre: `Invitación ${tipoNombre} · ${nombreModelo(m, tipo)} ${NOMBRES_PAQUETE[paquete]}` };
  }
  // Invitación web simple y Save The Date web: arrancan con un diseño (Compromiso, Web Classic); en el panel se cambia
  // por otro (Civil, Pedida, Party de 15; Web Soft, o la de 15)
  const simple = { 'compromiso-web': 'compromiso', 'std-web': 'std-classic' }[producto];
  const tipoValido = TIPOS_EVENTO.some((t) => t.id === p.tipo) ? p.tipo : 'boda';
  if (!disponibleSuelto(producto, tipoValido)) throw new HttpError(400, 'Esta opción no está disponible para ese tipo de evento');
  const tipo = producto === 'agradecimiento' || producto === 'std-tarjeta' || (producto === 'std-foto' && ['bautismo', 'comunion', 'cumple'].includes(tipoValido)) ? tipoValido : simple ? (['boda', '15'].includes(p.tipo) ? p.tipo : 'boda') : 'save-the-date';
  // La tarjeta Save The Date es la de un modelo: arranca con el primero que la tiene para ese evento
  const modelo = producto === 'std-tarjeta' ? (MODELOS.find((m) => CON_TARJETA_STD.has(m.id) && m.eventos.includes(tipo))?.id || 'garden')
    : simple && producto === 'compromiso-web' && tipo === '15' ? 'party' : simple || null;
  return { producto, tipo, modelo, paquete: 'basic', extras: extras.filter((e) => e === 'idioma'), nombre: PRODUCTOS[producto].nombre };
}

// ── Cupones ──────────────────────────────────────────────────────────
const normCodigo = (c) => str(c, 30).toUpperCase().replace(/[^A-Z0-9]/g, '');
async function buscarCupon(env, codigo, paquete) {
  if (!codigo) return null;
  const c = await env.DB.prepare('SELECT * FROM cupones WHERE codigo = ?').bind(normCodigo(codigo)).first();
  if (!c || !c.activo) throw new HttpError(400, 'El cupón no es válido');
  if (c.vence && c.vence < now()) throw new HttpError(400, 'El cupón está vencido');
  if (c.max_usos && c.usos >= c.max_usos) throw new HttpError(400, 'El cupón ya se usó todas las veces posibles');
  if (c.paquetes && !c.paquetes.split(',').includes(paquete)) throw new HttpError(400, `El cupón vale solo para ${c.paquetes.split(',').map((x) => NOMBRES_PAQUETE[x] || x).join(' / ')}`);
  return c;
}
function aplicarCupon(precio, c, rates) {
  if (!c || !precio.amount) return { ...precio, discount: 0 };
  const cero = isZeroDecimal(precio.currency);
  const redondo = (n) => (cero || precio.amount >= 1000 ? Math.round(n) : Math.round(n * 100) / 100);
  const off = c.clase === 'porcentaje' ? precio.amount * Math.min(100, Math.max(0, c.valor)) / 100
    : precio.currency === 'EUR' ? c.valor : c.valor / (rates.EUR || 0.92) * (rates[precio.currency] || 1);
  const amount = Math.max(0, redondo(precio.amount - off));
  const vat = precio.vatRate ? Math.round((amount - amount / (1 + precio.vatRate / 100)) * 100) / 100 : 0;
  return { ...precio, amount, vat, minor: cero ? Math.round(amount) : Math.round(amount * 100), discount: redondo(precio.amount - amount), before: precio.amount };
}

// Precio final de un importe en euros, en cada medio de pago disponible
// README (ronda 36): promoción automática (admin → Precios y promos): solo invitaciones web con plan de pago, por país, categoría y plan
export async function promoDe(env, request, pedido, pais) {
  await cargarConfig(env);
  const clave = claveDePromo(pedido);
  if (!clave) return null;
  return promoPara({ pais: pais || paisReal(request), plan: clave, categoria: categoriaDeTipo(pedido.tipo) });
}
// README (ronda 48): la clave de precio de un pedido (para los precios fijos por país): el plan, 'a-medida' o el producto
const clavePrecio = (pedido) => (pedido.producto === 'invitacion' ? pedido.paquete : pedido.producto === 'a-medida' ? 'a-medida' : pedido.producto);
// README (ronda 48): la parte del pedido que la promo descuenta (el plan o el producto; los complementos, no)
export function eurConPromo(pedido) {
  if (!pedido) return 0;
  if (pedido.producto === 'invitacion') return PAQUETES[pedido.paquete]?.precio || 0;
  if (pedido.producto === 'a-medida') return A_MEDIDA[pedido.aMedida || 'personalizado']?.deluxe || 0;
  return PRODUCTOS[pedido.producto]?.precio || 0;
}
// Resta un importe (ya en la moneda) a un precio y recalcula el IVA y los centavos
function restar(precio, off) {
  if (!off) return { ...precio, discount: 0 };
  const cero = isZeroDecimal(precio.currency);
  const amount = Math.max(0, cero || precio.amount >= 1000 ? Math.round(precio.amount - off) : Math.round((precio.amount - off) * 100) / 100);
  const vat = precio.vatRate ? Math.round((amount - amount / (1 + precio.vatRate / 100)) * 100) / 100 : 0;
  return { ...precio, amount, vat, minor: cero ? Math.round(amount) : Math.round(amount * 100), discount: precio.amount - amount, before: precio.amount };
}
async function opciones(env, request, { eur, clave, moneda, cupon, promo = null, eurPromo = null, sinIva = false, pais = paisReal(request) }) {
  const rates = await getRates(env);
  // Empresa de la UE con IVA válido: sin IVA
  const medios = eur > 0 ? methodsFor(env, pais, moneda) : [];
  const conPrecio = medios.map((m) => {
    const lista0 = priceIn(clave, eur, m.currency, rates, pais, env, { sinIva });
    // README (ronda 48): la promo descuenta solo el plan o el producto (eurPromo), no los complementos
    const base = promo ? priceIn(clave, Math.min(eur, eurPromo ?? eur), m.currency, rates, pais, env, { sinIva }) : null;
    const offPromo = base ? Math.round(base.amount * Math.min(100, Math.max(0, promo.porcentaje))) / 100 : 0;
    const conPromo = promo ? restar(lista0, isZeroDecimal(m.currency) || lista0.amount >= 1000 ? Math.round(offPromo) : offPromo) : lista0;
    const pr = aplicarCupon(conPromo, cupon, rates);
    return { id: m.id, moneda: m.currency, importe: pr.amount, texto: formatMoney(pr.amount, m.currency), iva: pr.vat, ivaTasa: pr.vatRate, antes: lista0.amount && pr.amount < lista0.amount ? formatMoney(lista0.amount, m.currency) : null, minor: pr.minor,
      descuentoPromo: conPromo.discount ? formatMoney(conPromo.discount, m.currency) : null };
  });
  const lista = priceIn(clave, eur, moneda, rates, pais, env, { sinIva });
  return { pais, rates, medios: conPrecio, lista: { importe: lista.amount, texto: formatMoney(lista.amount, moneda) } };
}

// ── Catálogo para la página de la tienda ─────────────────────────────
export async function catalogo(request, env) {
  const moneda = monedaPedida(request, new URL(request.url).searchParams.get('moneda'));
  const rates = await getRates(env);
  const pais = paisReal(request);
  const precio = (clave, eur) => { const p = priceIn(clave, eur, moneda, rates, pais, env); return { eur, importe: p.amount, texto: p.amount ? formatMoney(p.amount, moneda) : 'Gratis' }; };
  return json({
    pais, moneda, monedas: CURRENCIES,
    // README (ronda 44): si los precios llevan IVA (la web muestra «IVA incluido» solo entonces)
    iva: priceIn('basic', PAQUETES.basic.precio, moneda, rates, pais, env).vatRate > 0,
    // README (ronda 33): los medios de pago reales para este país y esta moneda (la web los usa para su texto y sus logos)
    medios: methodsFor(env, pais, moneda).map((m) => ({ id: m.id, moneda: m.currency })),
    // Los tipos con grupo (revelación de género) se eligen dentro de su grupo (Baby Shower)
    tipos: TIPOS_EVENTO.filter((t) => !t.grupo),
    // Los modelos simples y las Save The Date web se compran como producto (Invitación web simple, Save The Date web)
    modelos: MODELOS.filter((m) => !m.simple && !m.std && !m.kit).map((m) => ({ id: m.id, nombre: m.nombre, nombres: m.nombres || {},
      eventos: [...new Set([...m.eventos, ...TIPOS_EVENTO.filter((t) => t.grupo && m.eventos.includes(t.id)).map((t) => t.grupo)])],
      gratis: !!(m.gratis || MODELOS_GRATIS.includes(m.id)), dosNombres: m.eventos.includes('revelacion'), propios: m.eventos })),
    // README (ronda 41): precios de profesionales en la moneda del visitante (sin IVA ni descuento por país). Clave: el importe en euros
    pro: Object.fromEntries([PROFESIONALES.credito, PROFESIONALES.pro.pase, PROFESIONALES.studio.pase, PROFESIONALES.studio.configuracionDominio,
      ...PROFESIONALES.pro.packs.flatMap((k) => [k.precio, k.precio / k.creditos]), ...PROFESIONALES.studio.packs.flatMap((k) => [k.precio, k.precio / k.creditos]),
      // README (ronda 122): Duo (packs, pases, crédito suelto de invitación + álbum) y el valor de reventa (precio de venta al público)
      ...PROFESIONALES.duo.packs.flatMap((k) => [k.precio, k.precio / k.creditos]), ...PROFESIONALES.studioDuo.packs.flatMap((k) => [k.precio, k.precio / k.creditos]),
      PROFESIONALES.studioDuo.pase, PROFESIONALES.studioDuo.paseSinDescuento, PROFESIONALES.credito + ALBUM_PRO[1], PVP_PRO.invitacion, PVP_PRO.invitacion + PVP_PRO.album,
    ].filter((v) => v > 0).map((v) => [String(v), formatMoney(convertirSimple(v, moneda, rates), moneda)])),
    paquetes: ORDEN.map((id) => ({ id, nombre: NOMBRES_PAQUETE[id], incluye: RESUMEN_PAQUETES[id], precio: precio(id, PAQUETES[id].precio) })),
    extras: Object.entries(EXTRAS).map(([id, e]) => ({ id, nombre: e.nombre, precio: precio(id, e.precio) })),
    productos: Object.entries(PRODUCTOS).map(([id, p]) => ({ id, nombre: p.nombre, manual: !!p.manual, precio: p.manual ? { texto: `desde ${formatMoney(priceIn(id, p.desde, moneda, rates, pais, env).amount, moneda)}` } : precio(id, p.precio) })),
    // README (ronda 28): la página "crear invitación" del sitio arma sus pestañas con esto (Adicional y Save The Date)
    simples: MODELOS.filter((m) => m.simple).map((m) => ({ id: m.id, nombre: m.nombre, eventos: m.eventos })),
    stdWeb: MODELOS.filter((m) => m.std).map((m) => ({ id: m.id, nombre: m.nombre, eventos: m.eventos })),
    tarjetaStd: [...CON_TARJETA_STD],
    aMedida: precio('a-medida', A_MEDIDA.personalizado.premium),
    // Promociones vigentes en este país: cada una con el precio de cada plan ya descontado (la web tacha el precio de lista)
    // README (ronda 48): cada promo trae el precio de lista y el precio con descuento de todo lo que alcanza (planes, a medida,
    // corporativo, Save The Date, modelos simples). La clave de los productos es su id; 'a-medida' y 'empresarial' para los a medida.
    promos: promosVigentes(pais).map((p) => { const ap = aplicaDe(p); return { id: p.id, nombre: p.nombre, porcentaje: p.porcentaje, categorias: p.categorias || [], planes: ap.filter((k) => PLANES_PROMO.includes(k)), aplica: ap,
      precios: Object.fromEntries(ap.map((k) => {
        const eurK = PAQUETES[k]?.precio ?? (k === 'a-medida' ? A_MEDIDA.personalizado.deluxe : k === 'empresarial' ? A_MEDIDA.empresarial.deluxe : PRODUCTOS[k]?.precio);
        if (!eurK) return null;
        const l = priceIn(PAQUETES[k] ? k : k === 'empresarial' ? 'a-medida' : k, eurK, moneda, rates, pais, env); const d = aplicarCupon(l, { clase: 'porcentaje', valor: p.porcentaje }, rates);
        return [k, { antes: formatMoney(l.amount, moneda), texto: formatMoney(d.amount, moneda) }];
      }).filter(Boolean)) }; }),
  }, 200, origenSitio(request));
}

// El sitio (amoinvitar.com y sus copias de prueba) lee el catálogo público desde el navegador
function origenSitio(request) {
  const o = request.headers.get('origin') || '';
  return /^https:\/\/([a-z0-9-]+\.)*amoinvitar\.com$/.test(o) || /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(o) ? { 'access-control-allow-origin': o, vary: 'origin' } : {};
}

export async function cotizar(request, env) {
  const b = await readJson(request);
  // Invitación armada en el panel: lo que falta pagar del plan y los complementos
  const borrador = b.borrador ? await validarBorrador(env, request, b.borrador, { esquemaDe: opcionesTienda.esquemaDe }) : null;
  // README (ronda 86): activar Gratis solo si el cliente no tiene otra Gratis activa (control final, con el mail del pedido)
  if (borrador && borrador.pedido.paquete === 'gratis' && borrador.evento.paquete === 'borrador' && !usuario?.esAdmin) {
    const otra = await otraGratisActiva(env, borrador.evento, email);
    if (otra) throw new HttpError(409, 'Ya hay una invitación gratis activa con este mail o con los mismos nombres y fecha. Se puede tener una sola: para esta, elige un plan (Basic o superior).');
  }
  const rec = !borrador && b.recuerdo ? await validarRecuerdo(env, request, b.recuerdo) : null;
  // README (ronda 95): cobro adicional (sin cupones: el monto lo fija la administración)
  if (!borrador && !rec && b.adicional) {
    const ad = await validarAdicional(env, b.adicional);
    return json({ pais: ad.pais, pedido: ad.pedido, eur: ad.eur, medios: await cotizacionAdicional(env, request, ad.adicional), titulo: ad.adicional.titulo, email: ad.adicional.email || '' });
  }
  const pedido = borrador ? borrador.pedido : rec ? rec.pedido : validarPedido(b.pedido);
  const eur = borrador ? borrador.eur : rec ? rec.eur : precioPedido(pedido);
  let cupon = null, errorCupon = null;
  try { cupon = await buscarCupon(env, b.cupon, pedido.paquete); } catch (e) { if (!(e instanceof HttpError)) throw e; errorCupon = e.message; }
  const rc = await inversion(env, request, b.factura);
  const pais = paisDe(request, b);
  const promo = await promoDe(env, request, pedido, pais);
  const o = await opciones(env, request, { eur, clave: clavePrecio(pedido), moneda: monedaPedida(request, b.moneda), cupon, promo, eurPromo: borrador?.eurPromo ?? (b.mejora && !borrador && !rec ? eur : eurConPromo(pedido)), sinIva: !!rc, pais });
  return json({ pais, paisIp: paisIp(request), pedido, eur, gratis: eur === 0, medios: o.medios, lista: o.lista, cupon: cupon ? { codigo: cupon.codigo } : null, promo: promo ? { nombre: promo.nombre, porcentaje: promo.porcentaje, descuento: o.medios[0]?.descuentoPromo || null } : null, errorCupon,
    empresa: rc ? { valida: true, nombre: rc.name || '', direccion: rc.address || '' } : null });
}

// ── README (ronda 95): cobro adicional con monto libre (lo crea la consola: título, monto, moneda, país y mail) ──
// Se guarda en app_state «adicional:<id>». El monto se pasa a euros (precio de lista) y en el país elegido valen las reglas de
// siempre: medios de pago del país, conversión, descuento por país e IVA. Al pagarse queda como pedido «adicional» con factura.
export async function leerAdicional(env, id) {
  if (!/^[a-z0-9]{6,20}$/i.test(String(id || ''))) return null;
  const r = await env.DB.prepare('SELECT value FROM app_state WHERE key = ?').bind(`adicional:${id}`).first().catch(() => null);
  try { return r ? { id, ...JSON.parse(r.value) } : null; } catch { return null; }
}
export async function guardarAdicional(env, a) {
  const { id, ...resto } = a;
  await env.DB.prepare('INSERT INTO app_state (key, value, updated_at) VALUES (?1, ?2, ?3) ON CONFLICT(key) DO UPDATE SET value = ?2, updated_at = ?3')
    .bind(`adicional:${id}`, JSON.stringify(resto), Date.now()).run();
}
async function validarAdicional(env, id) {
  const a = await leerAdicional(env, id);
  if (!a || a.cancelado) throw new HttpError(404, 'Este link de pago no existe o fue cancelado');
  if (a.pagado) throw new HttpError(409, 'Este pago ya se realizó. ¡Gracias!');
  return { adicional: a, eur: a.eur, pais: a.pais, moneda: a.moneda, pedido: { producto: 'adicional', tipo: 'adicional', paquete: 'adicional', extras: [], nombre: a.titulo } };
}
// Lo que pagaría el cliente en cada medio (para la consola y la página de pago)
export async function cotizacionAdicional(env, request, a) {
  const o = await opciones(env, request, { eur: a.eur, clave: 'adicional', moneda: a.moneda, cupon: null, pais: a.pais });
  return o.medios;
}

// ── Comprar ──────────────────────────────────────────────────────────
async function siguienteNumero(env) {
  const r = await env.DB.prepare('SELECT MAX(numero) AS n FROM pedidos').first();
  return Math.max(1000, r?.n || 0) + 1;
}

export async function comprar(request, env) {
  const b = await readJson(request);
  const usuario = await usuarioActual(request, env);
  const email = (usuario?.email || str(b.email, 200)).toLowerCase();
  if (!isEmail(email)) throw new HttpError(400, 'Falta un mail válido para mandar el acceso');
  const borrador = b.borrador ? await validarBorrador(env, request, b.borrador, { esquemaDe: opcionesTienda.esquemaDe }) : null;
  // README (ronda 86): activar Gratis solo si el cliente no tiene otra Gratis activa (control final, con el mail del pedido)
  if (borrador && borrador.pedido.paquete === 'gratis' && borrador.evento.paquete === 'borrador' && !usuario?.esAdmin) {
    const otra = await otraGratisActiva(env, borrador.evento, email);
    if (otra) throw new HttpError(409, 'Ya hay una invitación gratis activa con este mail o con los mismos nombres y fecha. Se puede tener una sola: para esta, elige un plan (Basic o superior).');
  }
  const rec = !borrador && b.recuerdo ? await validarRecuerdo(env, request, b.recuerdo) : null;
  const adic = !borrador && !rec && b.adicional ? await validarAdicional(env, b.adicional) : null; // README (ronda 95)
  const mejora = borrador || rec || adic || (b.mejora ? await validarMejora(env, request, b.mejora) : null);
  const pedido = mejora ? mejora.pedido : validarPedido(b.pedido);
  const eur = mejora ? mejora.eur : precioPedido(pedido);
  const cupon = adic ? null : await buscarCupon(env, b.cupon, pedido.paquete);
  const moneda = adic ? adic.moneda : monedaPedida(request, b.moneda);
  const rc = await inversion(env, request, b.factura);
  const pais = adic ? adic.pais : paisDe(request, b);
  const promo = adic ? null : await promoDe(env, request, pedido, pais);
  const o = await opciones(env, request, { eur, clave: adic ? 'adicional' : clavePrecio(pedido), moneda, cupon, promo, eurPromo: borrador?.eurPromo ?? (b.mejora && !borrador && !rec ? eur : eurConPromo(pedido)), sinIva: !!rc, pais });
  // Administradores: pueden crear cualquier invitación sin pagar, para probar (no genera factura)
  const sinPagar = !!(b.sinPagar && usuario?.esAdmin);
  const elegido = sinPagar ? null : o.medios.find((m) => m.id === b.medio) || o.medios[0];
  const total = elegido ? elegido.importe : 0;
  if (eur > 0 && !elegido && !sinPagar) throw new HttpError(503, 'No hay medios de pago disponibles en este momento');

  const id = randomId(10);
  const numero = await siguienteNumero(env);
  const medio = sinPagar ? 'admin' : total === 0 ? (eur === 0 ? 'gratis' : 'cupon') : elegido.id === 'transfer' ? 'transferencia' : elegido.id;
  const f = b.factura && typeof b.factura === 'object' ? b.factura : null;
  const factura = f && (f.nombre || f.id) ? {
    tipo: f.tipo === 'empresa' ? 'empresa' : 'particular',
    nombre: str(f.nombre, 120) || rc?.name || '', id: rc ? rc.vatId : str(f.id, 40).toUpperCase().replace(/\s+/g, ''), direccion: str(f.direccion, 300) || rc?.address || '',
  } : null;
  await env.DB.prepare(`INSERT INTO pedidos (id, numero, usuario_id, email, tipo, detalle, evento_id, medio, moneda, importe, iva, iva_tasa, eur, cupon, descuento, pais, factura, inversion, vies, creado)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`)
    .bind(id, numero, usuario?.id || null, email, borrador ? 'borrador' : rec ? 'recuerdo' : adic ? 'adicional' : mejora ? 'mejora' : 'nuevo', JSON.stringify({ ...pedido, pais: b.pais || null, idioma: idiomaDeRequest(request) || null /* README (ronda 118) */,
      // README (ronda 176): pruebas del país del cliente para el IVA: el de la IP y el que declaró (el de la tarjeta se suma al cobrar con Stripe)
      paisIp: paisIp(request), paisDeclarado: /^[A-Za-z]{2}$/.test(b.paisFact || '') ? String(b.paisFact).toUpperCase() : null, ...(adic ? { adicional: adic.adicional.id } : {}) }), adic ? (adic.adicional.evento || null) : mejora?.evento.id || null, medio,
      elegido?.moneda || moneda, total, elegido?.iva || 0, elegido?.ivaTasa || 0, eur, cupon?.codigo || null, 0, pais, factura ? JSON.stringify(factura) : null,
      rc ? 1 : 0, rc ? (rc.consultation || 'VIES ' + new Date().toISOString().slice(0, 10)) : null, now()).run();

  const base = sitio(env, request);
  const gracias = `${base}/tienda/gracias?orden=${id}`;
  const marca = cookie(COOKIE_PEDIDO, id, { maxAge: 7 * 86400, secure: isSecureRequest(request) });
  const responder = (cuerpo) => json(cuerpo, 200, { 'set-cookie': marca });

  // Gratis o cupón del 100 %: se activa al instante
  if (total === 0) {
    await cumplirPedido(env, request, id);
    return responder({ url: gracias });
  }
  // Probando sin pasarelas configuradas: se da por pagado
  const conPasarela = { stripe: env.STRIPE_SECRET_KEY, mercadopago: env.MP_ACCESS_TOKEN, paypal: env.PAYPAL_CLIENT_ID }[medio];
  if (env.DEV_FAKE_PAYMENTS === '1' && medio !== 'transferencia' && !conPasarela) {
    await cumplirPedido(env, request, id);
    return responder({ url: gracias });
  }

  const titulo = `Amo Invitar · ${pedido.nombre} · #${numero}`;
  if (medio === 'stripe') {
    const s = await createCheckoutSession(env, {
      amount: elegido.minor, currency: elegido.moneda.toLowerCase(), productName: titulo, description: pedido.nombre, email,
      taxRate: elegido.ivaTasa ? env.STRIPE_TAX_RATE_ES : '', invoice: env.STRIPE_INVOICES === '1',
      successUrl: `${gracias}&session={CHECKOUT_SESSION_ID}`, cancelUrl: `${base}/tienda/?cancelado=${id}`,
      metadata: { order_id: id, numero: String(numero) },
    });
    await env.DB.prepare('UPDATE pedidos SET ref_externa = ? WHERE id = ?').bind(s.id, id).run();
    return responder({ url: s.url });
  }
  if (medio === 'mercadopago') {
    const pref = await createMpPreference(env, { title: titulo, amount: elegido.importe, currency: elegido.moneda, email, orderId: id,
      successUrl: gracias, failureUrl: `${base}/tienda/?cancelado=${id}`, notificationUrl: `${base}/api/mp/webhook` });
    await env.DB.prepare('UPDATE pedidos SET ref_externa = ? WHERE id = ?').bind(pref.id, id).run();
    return responder({ url: pref.init_point });
  }
  if (medio === 'paypal') {
    const pp = await createPaypalOrder(env, { orderId: id, title: titulo, amount: elegido.importe, currency: elegido.moneda, returnUrl: gracias, cancelUrl: `${base}/tienda/?cancelado=${id}` });
    await env.DB.prepare('UPDATE pedidos SET ref_externa = ? WHERE id = ?').bind(pp.id, id).run();
    return responder({ url: pp.approveUrl });
  }
  // Transferencia: el evento se crea ya (se puede ir cargando) y se publica cuando llega el pago
  const datos = transferInfo(env, elegido.moneda) || 'Escribirnos para recibir los datos de la cuenta.';
  await recordarIdioma(env, email, request);
  const idioma = await idiomaPara(env, email, { request });
  if (adic) { // README (ronda 95): el cobro adicional no crea ninguna invitación
    try {
      await sendEmail(env, { to: email, ...mailTransferencia(env, { url: `${base}/pagar/${adic.adicional.id}`, producto: pedido.nombre, numero, importe: elegido.texto, datos, idioma }) });
      if (env.SUPPORT_EMAIL) await sendEmail(env, { to: env.SUPPORT_EMAIL, ...mailAvisoInterno(env, { asunto: `Transferencia pendiente #${numero} · ${elegido.texto}`, lineas: [`${email} eligió transferencia para ${pedido.nombre}.`, `Cuando llegue, marcar como cobrado: POST /api/admin/pedidos/${id}/cobrado`] }) });
    } catch (e) { console.error('[mail]', e); }
    return responder({ url: gracias });
  }
  const ev = mejora ? mejora.evento : await crearEventoDePedido(env, { ...(await leerPedido(env, id)) });
  const panel = `${base}/panel/${ev.id}?k=${ev.clave}`;
  try {
    await sendEmail(env, { to: email, ...mailTransferencia(env, { url: panel, producto: pedido.nombre, numero, importe: elegido.texto, datos, idioma }) });
    if (env.SUPPORT_EMAIL) await sendEmail(env, { to: env.SUPPORT_EMAIL, ...mailAvisoInterno(env, { asunto: `Transferencia pendiente #${numero} · ${elegido.texto}`, lineas: [`${email} eligió transferencia para ${pedido.nombre}.`, `Cuando llegue, marcar como cobrado: POST /api/admin/pedidos/${id}/cobrado`] }) });
  } catch (e) { console.error('[mail]', e); }
  return responder({ url: gracias });
}

async function leerPedido(env, id) {
  const p = await env.DB.prepare('SELECT * FROM pedidos WHERE id = ?').bind(id).first();
  return p && { ...p, detalle: JSON.parse(p.detalle) };
}

// Evento nuevo a partir de un pedido (con su usuario y su acceso)
async function crearEventoDePedido(env, p) {
  const almacen = almacenD1(env);
  if (p.evento_id) return almacen.evento(p.evento_id);
  const d = p.detalle;
  const usuario = await crearUsuario(env, p.email, { pais: p.pais });
  const ev = {
    id: `ev_${randomId(5)}`, producto: d.producto, tipo: d.tipo, modelo: d.modelo, paquete: d.paquete, aMedida: d.aMedida || null,
    estado: 'borrador', clave: randomId(16), empresaId: null, slug: null,
    datos: { reglas: REGLAS_ACTUALES /* README (ronda 146) */, variante: d.variante || varianteDePais(d.pais || p.pais), acceso: { modo: 'abierta' }, extras: d.extras || [], ...(d.tipo === 'bautismo' && diceBautizo(d.pais || p.pais) ? { bautizo: true } : {}) },
  };
  await almacen.guardarEvento(ev);
  await almacen.darAcceso(ev.id, usuario.id, 'cliente');
  await env.DB.prepare('UPDATE pedidos SET evento_id = ?, usuario_id = COALESCE(usuario_id, ?) WHERE id = ?').bind(ev.id, usuario.id, p.id).run();
  return ev;
}

// Marca el pedido como cobrado, crea o mejora el evento y avisa. Se puede llamar varias veces.
export async function cumplirPedido(env, request, id) {
  const r = await env.DB.prepare("UPDATE pedidos SET estado = 'pagado', pagado = ? WHERE id = ? AND estado != 'pagado'").bind(now(), id).run();
  if (!r.meta.changes) return false;
  const p = await leerPedido(env, id);
  const almacen = almacenD1(env);
  let ev;
  if (p.tipo === 'borrador') {
    // La invitación ya existe: se le pone el plan pagado, los complementos y se publica
    ev = await almacen.evento(p.evento_id);
    const previo = NIVELES.indexOf(ev.paquete);
    if (NIVELES.indexOf(p.detalle.paquete) > previo) ev.paquete = p.detalle.paquete;
    // README (ronda 186): Álbum QR: el plan que se pagó (nunca baja de Platinum a Classic)
    if (ev.producto === 'album' && ['classic', 'platinum'].includes(p.detalle.paquete) && ev.paquete !== 'platinum') ev.datos.albumPlan = p.detalle.paquete;
    ev.datos.extras = [...(ev.datos.extras || []), ...(p.detalle.extras || [])];
    const usuario = await crearUsuario(env, p.email, { pais: p.pais });
    await almacen.darAcceso(ev.id, usuario.id, 'cliente');
    await env.DB.prepare('UPDATE pedidos SET usuario_id = COALESCE(usuario_id, ?) WHERE id = ?').bind(usuario.id, p.id).run();
    await almacen.guardarEvento(ev);
    if (opcionesTienda.publicar) { try { await opcionesTienda.publicar(env, request, ev); } catch (e) { console.error('[publicar]', e); } }
  } else if (p.tipo === 'recuerdo') {
    // README (ronda 36): se anota lo comprado; la permanencia ilimitada corre el vencimiento a 2099
    ev = await almacen.evento(p.evento_id);
    const op = p.detalle.recuerdo;
    ev.datos.recuerdo = { ...(ev.datos.recuerdo || {}), [op]: new Date().toISOString() };
    if (op === 'online') ev.vence = '2099-12-31T23:59:59.000Z';
    await almacen.guardarEvento(ev);
  } else if (p.tipo === 'adicional') {
    // README (ronda 95): cobro adicional: se marca pagado (no crea ni cambia invitaciones)
    const a = await leerAdicional(env, p.detalle.adicional);
    if (a) await guardarAdicional(env, { ...a, pagado: now(), pedido: p.id, numero: p.numero });
    ev = p.evento_id ? await almacen.evento(p.evento_id) : null;
  } else if (p.tipo === 'mejora') {
    ev = await almacen.evento(p.evento_id);
    ev.paquete = p.detalle.paquete;
    const previos = ev.datos.extras || [];
    ev.datos.extras = [...previos, ...(p.detalle.extras || []).filter((x) => x === 'idioma' || !previos.includes(x))];
    await almacen.guardarEvento(ev);
    // README (ronda 98): mejora a Deluxe de una invitación ya publicada: el álbum de Albunear se crea y se vincula solo
    if (ev.estado === 'publicado' && opcionesTienda.album) await opcionesTienda.album(ev);
    // README (ronda 164): «Cambios de diseño» pagado después de publicar: recién ahora le llega el pedido al equipo
    if (ev.estado === 'publicado' && opcionesTienda.avisarDiseno) { try { await opcionesTienda.avisarDiseno(ev); await almacen.guardarEvento(ev); } catch (e) { console.error('[diseño]', e); } }
  } else {
    ev = await crearEventoDePedido(env, p);
  }
  if (p.cupon) await env.DB.prepare('UPDATE cupones SET usos = usos + 1 WHERE codigo = ?').bind(p.cupon).run();
  const base = sitio(env, request);
  // README (ronda 118): en el idioma del cliente (el guardado para su mail, el de la compra o el de su invitación)
  const idioma = await idiomaPara(env, p.email, { evento: p.detalle.idioma ? null : ev?.id, variante: p.detalle.idioma || ev?.datos?.variante });
  // Factura automática (numerada, con huella VeriFactu) y su link para verla o descargarla en PDF
  try {
    const inv = await issueInvoice(env, ordenParaFactura(await leerPedido(env, id)));
    if (inv) await sendEmail(env, { to: p.email, ...mailFactura(env, { url: await invoiceUrl(env, base, inv), numero: inv.number, producto: p.detalle.nombre, idioma }) });
    if (verifactuMode(env)) await sendPending(env);
  } catch (e) { console.error('[factura]', e); }
  try {
    if (p.tipo === 'adicional') await sendEmail(env, { to: p.email, ...mailAdicionalPagado(env, { titulo: p.detalle.nombre, detalle: `#${p.numero} · ${formatMoney(p.importe, p.moneda)}`, idioma }) });
    else if (p.tipo === 'recuerdo') await sendEmail(env, { to: p.email, ...mailRecuerdoListo(env, { url: `${base}/panel/${ev.id}?k=${ev.clave}#recuerdo`, producto: p.detalle.nombre, numero: p.importe ? p.numero : null, idioma }) });
    else await sendEmail(env, { to: p.email, ...mailPedidoListo(env, { url: `${base}/panel/${ev.id}?k=${ev.clave}`, producto: p.detalle.nombre, numero: p.importe ? p.numero : null, gratis: ['gratis', 'admin'].includes(p.medio), idioma }) });
    if (env.SUPPORT_EMAIL && p.importe) await sendEmail(env, { to: env.SUPPORT_EMAIL, ...mailAvisoInterno(env, { asunto: `Venta #${p.numero} · ${formatMoney(p.importe, p.moneda)}`, lineas: [`${p.email} · ${p.detalle.nombre} · ${p.medio}`] }) });
  } catch (e) { console.error('[mail]', e); }
  return true;
}

// El pedido con los nombres que usa el módulo de facturas (el mismo de Albunear)
export function ordenParaFactura(p) {
  const f = p.factura ? JSON.parse(p.factura) : {};
  return {
    id: p.id, event_id: p.evento_id, user_id: p.usuario_id || '', email: p.email,
    amount: p.importe, vat: p.iva, vat_rate: p.iva_tasa, currency: p.moneda,
    method: p.medio === 'transferencia' ? 'transfer' : p.medio, country: p.pais,
    bill_type: f.tipo === 'empresa' ? 'company' : 'person', bill_name: f.nombre || null, bill_tax_id: f.id || null, bill_address: f.direccion || null,
    reverse_charge: p.inversion, vies_ref: p.vies,
    concept: p.detalle.producto === 'adicional' ? `${p.detalle.nombre} · Pedido #${p.numero}` : `Invitaciones digitales Amo Invitar · ${p.detalle.nombre} · Pedido #${p.numero}`, // README (ronda 95): adicional con su descripción
  };
}

// Empresa de otro país de la UE con su n.º de IVA válido en VIES → sin IVA (inversión del sujeto pasivo)
async function inversion(env, request, f) {
  if (!f || f.tipo !== 'empresa' || !f.id) return null;
  return reverseChargeFor(env, { type: 'company', taxId: str(f.id, 40) }, paisReal(request));
}

// ── Volver de la pasarela ────────────────────────────────────────────
export async function confirmar(request, env) {
  const url = new URL(request.url);
  const id = url.searchParams.get('orden') || '';
  let p = await leerPedido(env, id);
  if (!p) throw new HttpError(404, 'Pedido no encontrado');
  if (p.estado !== 'pagado') {
    const session = url.searchParams.get('session') || '';
    let ok = false;
    if (p.medio === 'stripe' && session.startsWith('cs_') && env.STRIPE_SECRET_KEY) {
      const s = await retrieveCheckoutSession(env, session);
      ok = s.metadata?.order_id === id && s.payment_status === 'paid';
      if (ok) await guardarPaisTarjeta(env, id, s.payment_intent); // README (ronda 176)
    } else if (p.medio === 'paypal' && p.ref_externa && env.PAYPAL_CLIENT_ID) {
      ok = await capturePaypalOrder(env, p.ref_externa);
    } else if (p.medio === 'mercadopago' && env.MP_ACCESS_TOKEN) {
      ok = !!(await findMpApproved(env, id));
    }
    if (ok) await cumplirPedido(env, request, id);
    p = await leerPedido(env, id);
  }
  // El link directo al panel solo se muestra en el navegador que hizo la compra (o a su dueño logueado)
  const usuario = await usuarioActual(request, env);
  const mismo = getCookie(request, COOKIE_PEDIDO) === id || (usuario && usuario.id === p.usuario_id);
  const ev = p.evento_id ? await almacenD1(env).evento(p.evento_id) : null;
  return json({
    estado: p.estado, numero: p.numero, medio: p.medio, producto: p.detalle.nombre, email: p.email,
    importe: p.importe ? formatMoney(p.importe, p.moneda) : null,
    transferencia: p.medio === 'transferencia' && p.estado !== 'pagado' ? transferInfo(env, p.moneda) : null,
    panel: mismo && ev ? `/panel/${ev.id}?k=${ev.clave}${p.tipo === 'recuerdo' ? '#recuerdo' : ''}` : null,
    link: p.tipo === 'borrador' && ev?.estado === 'publicado' ? rutaInv(ev) : null,
    // README (ronda 73): «Ver la invitación» del comprador entra como dueño (con lista de invitados o PIN no lo bloquea)
    linkDueno: mismo && p.tipo === 'borrador' && ev?.estado === 'publicado' ? `/acceso/${ev.id}/dueno?k=${ev.clave}` : null,
    // README (ronda 78): Deluxe con la sección «Álbum QR» (de Albunear) y el álbum sin crear: «Activar álbum QR gratis»
    album: mismo && ev?.estado === 'publicado' && ev.paquete === 'deluxe' && ev.datos?.secciones?.album === true && ev.datos?.album?.origen !== 'propio' && !ev.datos?.album?.albunear
      ? `/panel/${ev.id}?k=${ev.clave}#album` : null,
  });
}

// ── Avisos de las pasarelas ──────────────────────────────────────────
export async function webhookStripe(request, env) {
  const cuerpo = await request.text();
  if (!(await verifyWebhook(env, cuerpo, request.headers.get('stripe-signature')))) return new Response('Firma inválida', { status: 400 });
  const evt = JSON.parse(cuerpo);
  if (['checkout.session.completed', 'checkout.session.async_payment_succeeded'].includes(evt.type)) {
    const s = evt.data.object;
    if (s.payment_status === 'paid' && s.metadata?.order_id) {
      await cumplirPedido(env, request, s.metadata.order_id);
      await guardarPaisTarjeta(env, s.metadata.order_id, s.payment_intent);
    }
    if (s.payment_status === 'paid' && s.metadata?.compra_pro) await pagarCompra(env, s.metadata.compra_pro, { medio: 'stripe', base: sitio(env, request) });
  }
  return json({ recibido: true });
}

// README (ronda 176): el país de la tarjeta con la que pagó (Stripe lo informa en el cobro): segunda prueba del país para el IVA
async function guardarPaisTarjeta(env, pedidoId, piId) {
  try {
    if (!piId || typeof piId !== 'string') return;
    const pi = await getPaymentIntent(env, piId);
    const ch = pi?.latest_charge && typeof pi.latest_charge === 'object' ? pi.latest_charge : null;
    const pais = ch?.payment_method_details?.card?.country || ch?.billing_details?.address?.country || null;
    if (pais) await env.DB.prepare("UPDATE pedidos SET detalle = json_set(detalle, '$.paisTarjeta', ?) WHERE id = ?").bind(String(pais).toUpperCase(), pedidoId).run();
  } catch (e) { console.error('[stripe pais tarjeta]', e?.message || e); }
}

// Mercado Pago avisa con el id del pago y se consulta a su API (así no se puede falsificar)
export async function webhookMp(request, env) {
  if (!env.MP_ACCESS_TOKEN) return json({ ok: true });
  const url = new URL(request.url);
  let b = {};
  try { b = await request.json(); } catch { /* viene por query */ }
  const tipo = b.type || url.searchParams.get('type') || url.searchParams.get('topic');
  const id = b.data?.id || url.searchParams.get('data.id') || url.searchParams.get('id');
  if (tipo === 'payment' && id) {
    const pago = await getMpPayment(env, id);
    if (pago.status === 'approved' && String(pago.external_reference || '').startsWith('cp_')) await pagarCompra(env, pago.external_reference, { medio: 'mercadopago', base: sitio(env, request) });
    else if (pago.status === 'approved' && pago.external_reference) await cumplirPedido(env, request, pago.external_reference);
  }
  return json({ ok: true });
}

// ── Mejorar el paquete de un evento ya comprado ──────────────────────
// Se paga la diferencia entre el paquete nuevo y el que tiene
async function validarMejora(env, request, m) {
  const ev = await almacenD1(env).evento(str(m.evento, 40));
  if (!ev) throw new HttpError(404, 'Evento no encontrado');
  const usuario = await usuarioActual(request, env);
  const clave = request.headers.get('x-clave') || str(m.clave, 64);
  const permitido = (clave && clave === ev.clave) || (usuario && await almacenD1(env).tieneAcceso(ev.id, usuario.id));
  if (!permitido) throw new HttpError(403, 'Sin permiso para este evento');
  const mod0 = buscarModelo(ev.modelo);
  // Un adicional suelto (colores, tipografía, otro idioma) para una invitación que ya existe
  if (m.extra) {
    const x = EXTRAS[m.extra];
    if (!x) throw new HttpError(400, 'Adicional desconocido');
    // README (ronda 85): en Gratis también se compran los adicionales (se cobran solos, sin el plan)
    if (m.extra !== 'idioma' && (ev.datos.extras || []).includes(m.extra)) throw new HttpError(400, 'Ese adicional ya está contratado');
    return { evento: ev, eur: x.precio, pedido: { producto: ev.producto, tipo: ev.tipo, modelo: ev.modelo, paquete: ev.paquete, extras: [m.extra],
      nombre: `${x.nombre}${mod0 ? ` · ${nombreModelo(mod0, ev.tipo)}` : ''}` } };
  }
  const nuevo = m.paquete;
  if (ORDEN.indexOf(nuevo) <= ORDEN.indexOf(ev.paquete)) throw new HttpError(400, 'Ese paquete no es superior al actual');
  const eur = PAQUETES[nuevo].precio - PAQUETES[ev.paquete].precio;
  const mod = buscarModelo(ev.modelo);
  return { evento: ev, eur, pedido: { producto: ev.producto, tipo: ev.tipo, modelo: ev.modelo, paquete: nuevo, extras: [], nombre: `Mejora a ${NOMBRES_PAQUETE[nuevo]}${mod ? ` · ${nombreModelo(mod, ev.tipo)}` : ''}` } };
}

// ── Recuerdo (README ronda 36): PDF, página para descargar o permanencia online ilimitada ──
async function validarRecuerdo(env, request, m) {
  const ev = await almacenD1(env).evento(str(m.evento, 40));
  if (!ev) throw new HttpError(404, 'Evento no encontrado');
  const usuario = await usuarioActual(request, env);
  const clave = request.headers.get('x-clave') || str(m.clave, 64);
  const permitido = (clave && clave === ev.clave) || (usuario && await almacenD1(env).tieneAcceso(ev.id, usuario.id));
  if (!permitido) throw new HttpError(403, 'Sin permiso para este evento');
  if (ev.empresaId) throw new HttpError(400, 'Esta opción no está disponible para eventos de una empresa');
  const op = str(m.opcion, 10), o = RECUERDO[op];
  if (!o) throw new HttpError(400, 'Opción desconocida');
  if (ev.estado !== 'publicado') throw new HttpError(400, 'La invitación tiene que estar publicada');
  if (op === 'online' ? String(ev.vence || '') >= '2090' : ev.datos?.recuerdo?.[op]) throw new HttpError(400, 'Ya tienes esta opción');
  return { evento: ev, eur: o.precio, pedido: { producto: 'recuerdo', tipo: ev.tipo, modelo: ev.modelo, paquete: `recuerdo-${op}`, recuerdo: op, extras: [], nombre: `${o.nombre} · ${[ev.datos?.nombres?.a, ev.datos?.nombres?.b].filter(Boolean).join(' & ') || 'invitación'}` } };
}

export async function cotizarMejora(request, env) {
  const b = await readJson(request);
  const m = await validarMejora(env, request, b.mejora);
  const o = await opciones(env, request, { eur: m.eur, clave: m.pedido.paquete, moneda: monedaPedida(request, b.moneda), cupon: null });
  return json({ pedido: m.pedido, eur: m.eur, medios: o.medios, lista: o.lista, actual: m.evento.paquete });
}

// ── Admin: transferencia cobrada ─────────────────────────────────────
export async function marcarCobrado(request, env, id) {
  const u = await usuarioActual(request, env);
  const clave = request.headers.get('x-admin') || '';
  if (!(u?.esAdmin || (env.ADMIN_CLAVE && clave === env.ADMIN_CLAVE))) throw new HttpError(403, 'Sin permiso');
  const ok = await cumplirPedido(env, request, id);
  return json({ ok });
}


// Un precio en euros, en la moneda del visitante (para mostrarlo en el panel)
export async function precioATexto(env, request, clave, eur) {
  const moneda = monedaPedida(request);
  return formatMoney(priceIn(clave, eur, moneda, await getRates(env), paisReal(request), env).amount, moneda);
}

// ¿El evento tiene un pago pendiente? (no se publica hasta que llegue)
export async function pagoPendiente(env, eventoId) {
  return !!(await env.DB.prepare("SELECT 1 FROM pedidos WHERE evento_id = ? AND tipo = 'nuevo' AND estado = 'pendiente'").bind(eventoId).first());
}


// ══ Invitación armada antes de pagar ════════════════════════════════
// El cliente elige el modelo, carga sus nombres y la fecha y entra al panel sin pagar.
// El plan sale de las secciones que active; recién al publicar paga lo que corresponda.

const precioPaquete = (p) => (p === 'gratis' ? 0 : PAQUETES[p]?.precio || 0);

// Lo que pide el panel para mostrar el plan, los complementos y lo que falta pagar
// README (ronda 48): la promo vigente para lo que se muestra en el panel: el precio de lista, el precio con descuento y cuánto
// se descuenta de lo que falta pagar (solo el plan o el producto; los complementos, no)
function promoPanel(env, ev, { item, clave, eurLista, eurPagar, eurTotal, moneda, rates, pais }) {
  const promo = item ? promoPara({ pais, plan: item, categoria: categoriaDeTipo(ev.tipo) }) : null;
  if (!promo || !eurLista) return null;
  const cero = isZeroDecimal(moneda);
  const redondo = (n) => (cero || n >= 1000 ? Math.round(n) : Math.round(n * 100) / 100);
  const lista = priceIn(clave, eurLista, moneda, rates, pais, env).amount;
  const off = eurPagar ? redondo(priceIn(clave, eurPagar, moneda, rates, pais, env).amount * promo.porcentaje / 100) : 0;
  const total = priceIn(clave, eurTotal, moneda, rates, pais, env).amount;
  return { nombre: promo.nombre, porcentaje: promo.porcentaje, antes: formatMoney(lista, moneda), texto: formatMoney(redondo(lista * (1 - promo.porcentaje / 100)), moneda),
    descuento: off ? `−${formatMoney(off, moneda)}` : null, total: off ? formatMoney(Math.max(0, total - off), moneda) : null };
}
// README (ronda 86): una sola invitación Gratis activa por cliente. Cuenta como el mismo cliente el mismo mail (cuenta o
// pedido) o una Gratis activa con los mismos nombres y la misma fecha (para que no alcance con usar otro mail).
const normaliza = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');
export async function otraGratisActiva(env, ev, email) {
  const ahora = new Date().toISOString();
  // Activada = ya pasó por la «compra» gratis (paquete 'gratis'), publicada o no, y sin vencer
  const activa = (e) => e.paquete === 'gratis' && e.id !== ev.id && (venceEvento(e) || '9999') > ahora;
  if (email) {
    const { results = [] } = await env.DB.prepare(`SELECT DISTINCT e.id FROM eventos e WHERE e.paquete = 'gratis' AND e.id != ?1 AND (
      EXISTS (SELECT 1 FROM accesos_evento a JOIN usuarios u ON u.id = a.usuario_id WHERE a.evento_id = e.id AND lower(u.email) = ?2)
      OR EXISTS (SELECT 1 FROM pedidos p WHERE p.evento_id = e.id AND lower(p.email) = ?2))`).bind(ev.id, String(email).toLowerCase()).all();
    for (const r of results) { const e = await almacenD1(env).evento(r.id); if (e && activa(e)) return e; }
  }
  const firma = (d) => `${normaliza([d.nombres?.a, d.nombres?.b].filter(Boolean).sort().join('|'))}#${fechaEvento(d)}`;
  const mia = firma(ev.datos || {});
  if (mia.split('#')[0] && fechaEvento(ev.datos || {})) {
    const { results = [] } = await env.DB.prepare("SELECT id FROM eventos WHERE paquete = 'gratis' AND tipo = ? AND id != ? ORDER BY actualizado DESC LIMIT 500").bind(ev.tipo, ev.id).all();
    for (const r of results) { const e = await almacenD1(env).evento(r.id); if (e && activa(e) && firma(e.datos) === mia) return e; }
  }
  return null;
}
export async function estadoPlan(env, request, ev, esquema) {
  if (ev.producto !== 'invitacion') return estadoProducto(env, request, ev, esquema);
  const m = buscarModelo(ev.modelo);
  let gratisPosible = !!(m && (m.gratis || MODELOS_GRATIS.includes(m.id)));
  // README (ronda 86): sin activar todavía y con otra Gratis activa del mismo cliente: esta va con plan
  let otraGratis = null;
  if (gratisPosible && ev.paquete === 'borrador' && ev.datos.planElegido === 'gratis') {
    const u = await usuarioActual(request, env).catch(() => null);
    if (!u?.esAdmin) otraGratis = await otraGratisActiva(env, ev, u?.email).catch(() => null);
    if (otraGratis) gratisPosible = false;
  }
  const necesario = planNecesario(esquema, ev.datos, { gratisPosible });
  const pagado = NIVELES.includes(ev.paquete) ? ev.paquete : null;
  // Lo pagado no se pierde: si apaga secciones, el plan queda en el que ya pagó
  const plan = pagado && NIVELES.indexOf(pagado) > NIVELES.indexOf(necesario) ? pagado : necesario;
  const elegidos = complementos(esquema, ev.datos);
  // Antes colores y tipografía se pagaban aparte: cualquiera de los dos ya cubre el cambio de diseño
  const yaPagados = (ev.datos.extras || []).map((x) => (x === 'paleta' || x === 'tipografia' ? 'diseno' : x));
  // README (ronda 87): en los eventos de empresas (Pro y Studio) el video de portada no tiene costo
  const libres = ev.empresaId ? ['video-portada'] : [];
  const extrasAPagar = elegidos.filter((x) => { if (libres.includes(x)) return false; const i = yaPagados.indexOf(x); if (i >= 0) { yaPagados.splice(i, 1); return false; } return true; });
  const eurPlan = Math.max(0, precioPaquete(plan) - (pagado ? precioPaquete(pagado) : 0));
  // Extras incluidos según el plan (la Save The Date en Premium y Deluxe)
  const precioExtra = (x) => (libres.includes(x) ? 0 : EXTRAS[x]?.gratisDesde && NIVELES.indexOf(plan) >= NIVELES.indexOf(EXTRAS[x].gratisDesde) ? 0 : EXTRAS[x]?.precio || 0);
  const eur = eurPlan + extrasAPagar.reduce((t, x) => t + precioExtra(x), 0);
  const moneda = monedaPedida(request);
  const rates = await getRates(env);
  const pais = paisReal(request);
  const texto = (clave, e) => (e ? formatMoney(priceIn(clave, e, moneda, rates, pais, env).amount, moneda) : 'Gratis');
  const secciones = esquema.pasos.filter((p) => p.seccion && !p.complemento && !p.obligatoria && seccionActivaDe(p, ev.datos)).map((p) => ({ id: p.id, titulo: p.titulo, nivel: p.nivel }));
  return {
    // README (ronda 52): Basic incluido con el álbum Platinum de Albunear: «Incluido» en lugar del precio
    plan, nombre: NOMBRES_PAQUETE[plan], precio: ev.datos.vinculo?.incluido === plan ? 'Incluido' : texto(plan, precioPaquete(plan)), pagado, gratisPosible,
    ...(otraGratis ? { otraGratis: [otraGratis.datos.nombres?.a, otraGratis.datos.nombres?.b].filter(Boolean).join(' & ') || true } : {}),
    ...(ev.datos.vinculo?.albunear ? { incluidoCon: 'Albunear Platinum' } : {}),
    promo: ev.datos.vinculo?.incluido === plan ? null : promoPanel(env, ev, { item: PLANES_PROMO.includes(plan) ? plan : null, clave: plan, eurLista: precioPaquete(plan), eurPagar: eurPlan, eurTotal: eur, moneda, rates, pais }),
    complementos: elegidos.map((x) => ({ id: x, nombre: EXTRAS[x]?.nombre || x, precio: ev.empresaId ? '' : precioExtra(x) ? texto(x, precioExtra(x)) : `Incluida en ${NOMBRES_PAQUETE[plan]}`, pagado: !extrasAPagar.includes(x) })),
    aPagar: { eur, eurPlan, texto: texto(plan, eur), plan: eurPlan ? texto(plan, eurPlan) : null, extras: extrasAPagar },
    cero: formatMoney(0, moneda), // README (ronda 113): «Total 0 €» cuando no se debe nada
    topeGratis: limiteGratis(ev.datos), // README (ronda 146): 20 en las nuevas, 35 en las anteriores
    secciones,
    // Precio de cada tarjeta con este plan (para mostrarlo en los selectores del panel)
    // README (ronda 87): en los eventos de empresas no se muestran precios
    preciosExtras: ev.empresaId ? {} : Object.fromEntries(['std-tarjeta', 'std-foto', 'std-web', 'std-tarjeta-medida', 'std-web-medida', 'agradecimiento', 'video-portada', 'idioma', 'diseno'].map((x) => [x, precioExtra(x) ? `+${texto(x, precioExtra(x))}` : formatMoney(0, moneda)])),
    // Primera vez: aunque sea gratis pasa por la "compra" (queda el mail de la cuenta y la factura si corresponde)
    activar: !pagado,
  };
}
const seccionActivaDe = (p, d) => (p.complemento ? d.secciones?.[p.seccion] === true : d.secciones?.[p.seccion] !== false);

// Productos sueltos (Save The Date, agradecimiento, web simple) y diseño a medida: el precio del producto y, en el
// diseño a medida, sus complementos. Se paga al final (al generar la tarjeta u obtener el link)
async function estadoProducto(env, request, ev, esquema) {
  const medida = ev.producto === 'a-medida';
  // README (ronda 29): las Save The Date a medida también pasan por el equipo de diseño antes del pago
  const enviable = medida || ['std-tarjeta-medida', 'std-web-medida'].includes(ev.producto);
  // README (ronda 186): Álbum QR: el plan elegido (Classic o Platinum); de Classic pagado a Platinum, la diferencia
  const album = ev.producto === 'album';
  const planAlbum = album ? (ev.datos.albumPlan === 'platinum' ? 'platinum' : 'classic') : null;
  const pagadoAlbum = album && ['classic', 'platinum'].includes(ev.paquete) ? ev.paquete : null;
  const clave = medida ? 'a-medida' : album ? `album-${planAlbum}` : ev.producto; // README (ronda 48): clave de precio (precios fijos por país)
  const base = medida ? (A_MEDIDA[ev.aMedida || 'personalizado']?.deluxe || 0) : album
    ? Math.max(0, (PRODUCTOS[clave]?.precio || 0) - (pagadoAlbum === 'classic' && planAlbum === 'platinum' ? PRODUCTOS['album-classic'].precio : 0))
    : (PRODUCTOS[ev.producto]?.precio || 0);
  const pagado = album ? (pagadoAlbum === 'platinum' || pagadoAlbum === planAlbum) : ev.paquete !== 'borrador';
  // README (ronda 106): también los modelos simples y la STD web cobran sus complementos (cambio de diseño, idioma adicional)
  // README (ronda 144): la tarjeta suelta (Save The Date, con foto, agradecimiento) ES el producto: no se suma otra vez como
  // complemento (se cobraba dos veces: 18 € + 18 €)
  const elegidos = esquema ? complementos(esquema, ev.datos).filter((x) => EXTRAS[x] && x !== ev.producto) : []; // README (ronda 184): el organizador de mesas no tiene complementos
  const ya = ev.datos.extras || [];
  const extrasAPagar = elegidos.filter((x) => !ya.includes(x));
  const eur = (pagado ? 0 : base) + extrasAPagar.reduce((t, x) => t + (EXTRAS[x]?.precio || 0), 0);
  const moneda = monedaPedida(request), rates = await getRates(env), pais = paisReal(request);
  const texto = (k, e) => (e ? formatMoney(priceIn(k, e, moneda, rates, pais, env).amount, moneda) : 'Gratis');
  const nombre = medida ? (ev.aMedida === 'empresarial' ? 'Invitación para empresas' : 'Invitación con diseño a medida') : ev.producto === 'compromiso-web' ? 'Plan simple' : album ? PRODUCTOS[clave].nombre : (PRODUCTOS[ev.producto]?.nombre || ev.producto);
  return {
    producto: true, plan: medida ? 'deluxe' : album ? planAlbum : 'basic', ...(album ? { albumPagado: pagadoAlbum, mejora: pagadoAlbum === 'classic' && planAlbum === 'platinum' } : {}), nombre, precio: texto(clave, base), pagado: pagado ? (medida ? 'deluxe' : 'basic') : null, gratisPosible: false,
    promo: promoPanel(env, ev, { item: claveDePromo({ producto: ev.producto, aMedida: ev.aMedida }), clave, eurLista: base, eurPagar: pagado ? 0 : base, eurTotal: eur, moneda, rates, pais }),
    complementos: elegidos.map((x) => ({ id: x, nombre: EXTRAS[x]?.nombre || x, precio: texto(x, EXTRAS[x]?.precio || 0), pagado: !extrasAPagar.includes(x) })),
    aPagar: { eur, eurBase: pagado ? 0 : base, texto: texto(clave, eur), plan: pagado ? null : texto(clave, base), extras: extrasAPagar },
    cero: formatMoney(0, moneda),
    secciones: [],
    preciosExtras: Object.fromEntries(['std-tarjeta', 'std-foto', 'std-web', 'std-tarjeta-medida', 'std-web-medida', 'agradecimiento', 'video-portada', 'idioma', 'diseno'].map((x) => [x, `+${texto(x, EXTRAS[x]?.precio || 0)}`])),
    activar: !pagado,
    // Diseño a medida: primero lo aprueba el equipo; recién ahí se paga
    ...(enviable ? { medida: { enviado: !!ev.datos.medida?.enviado, aprobado: !!ev.datos.medida?.aprobado, listo: !!ev.datos.medida?.listo } } : {}),
  };
}

// Pedido para el borrador: el plan y los complementos que faltan pagar
export async function validarBorrador(env, request, b, { esquemaDe }) {
  const ev = await almacenD1(env).evento(str(b.evento, 40));
  if (!ev) throw new HttpError(404, 'Invitación no encontrada');
  if (sellarReglas(ev)) await almacenD1(env).guardarEvento(ev); // README (ronda 147): borrador sin activar → reglas nuevas
  const usuario = await usuarioActual(request, env);
  const clave = str(b.clave, 64);
  const permitido = (clave && clave === ev.clave) || (usuario && (usuario.esAdmin || await almacenD1(env).tieneAcceso(ev.id, usuario.id)));
  if (!permitido) throw new HttpError(403, 'Sin permiso para esta invitación');
  const est = await estadoPlan(env, request, ev, ['mesas', 'album'].includes(ev.producto) ? null : await esquemaDe(ev)); // README (ronda 184, 186)
  if (est.medida && !est.medida.aprobado) throw new HttpError(409, 'El equipo de diseño todavía no aprobó tu proyecto. Te avisaremos por mail.');
  if (est.producto) return { evento: ev, eur: est.aPagar.eur, eurPromo: est.aPagar.eurBase || 0, pedido: { producto: ev.producto, tipo: ev.tipo, modelo: ev.modelo, paquete: est.plan, aMedida: ev.aMedida || null, extras: est.aPagar.extras, nombre: est.nombre } };
  const m = buscarModelo(ev.modelo);
  const tipoNombre = TIPOS_EVENTO.find((t) => t.id === ev.tipo)?.nombre || ev.tipo;
  const extras = est.aPagar.extras.map((x) => EXTRAS[x]?.nombre || x);
  return {
    evento: ev, eur: est.aPagar.eur, eurPromo: est.aPagar.eurPlan || 0,
    pedido: { producto: ev.producto, tipo: ev.tipo, modelo: ev.modelo, paquete: est.plan, extras: est.aPagar.extras,
      nombre: `Invitación ${tipoNombre} · ${m ? nombreModelo(m, ev.tipo) : ev.modelo} ${NOMBRES_PAQUETE[est.plan]}${extras.length ? ` + ${extras.join(', ')}` : ''}` },
  };
}

// POST /api/tienda/empezar { tipo, modelo, nombres: {a, b}, fecha }
export async function empezar(request, env) {
  if (env.LIMITE_PIN) {
    const { success } = await env.LIMITE_PIN.limit({ key: `empezar:${request.headers.get('cf-connecting-ip') || ''}` });
    if (!success) throw new HttpError(429, 'Demasiados intentos. Probar en unos minutos.');
  }
  const b = await readJson(request);
  // README (ronda 28): los productos sueltos y el diseño a medida también se arman antes de pagar
  const producto = str(b.producto, 30) || 'invitacion';
  if (producto !== 'invitacion') return empezarProducto(request, env, b, producto);
  const m = buscarModelo(b.modelo);
  let tipo = str(b.tipo, 20);
  // Elegido dentro de un grupo (Baby Shower → Revelación de género): el tipo propio del diseño
  if (m && !m.eventos.includes(tipo)) tipo = TIPOS_EVENTO.find((t) => t.grupo === tipo && m.eventos.includes(t.id))?.id || tipo;
  if (!m || !m.eventos.includes(tipo)) throw new HttpError(400, 'Elegir un diseño disponible para ese evento');
  const a = str(b.nombres?.a, 15), bb = str(b.nombres?.b, 15);
  if (!a) throw new HttpError(400, 'Falta el nombre');
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '';
  const pais = paisReal(request);
  // Zona horaria del visitante, si está en la lista
  const zona = ZONAS.some((z) => z.v === request.cf?.timezone) ? request.cf.timezone : (ZONAS.find((z) => z.v === 'Europe/Madrid')?.v || '');
  // Arranca con lo de Basic prendido; lo demás lo suma el cliente (y sube el plan)
  const modeloJson = conEvento(await env.ASSETS.fetch(new URL(`/modelos/${m.id}/modelo.json`, request.url)).then((r) => (r.ok ? r.json() : null)).catch(() => null), tipo);
  const basicas = new Set(modeloJson?.paquetes?.basic?.secciones || ['galeria', 'rsvp', 'dresscode', 'estilos']);
  const todas = new Set(Object.values(modeloJson?.paquetes || {}).flatMap((p) => p.secciones));
  const secciones = Object.fromEntries([...todas].map((x) => [x, basicas.has(x)]));
  const gratisPosible = !!(m.gratis || MODELOS_GRATIS.includes(m.id));
  const ev = {
    id: `ev_${randomId(5)}`, producto: 'invitacion', tipo, modelo: m.id, paquete: 'borrador', aMedida: null,
    estado: 'borrador', clave: randomId(16), empresaId: null, slug: null,
    datos: {
      // README (ronda 42): idioma y bautismo/bautizo del país que eligió en la web (o el de su IP)
      variante: varianteVisitante(request), zonaHoraria: zona, paisAlta: /^[A-Z]{2}$/.test(pais || '') && pais !== 'XX' ? pais : null /* README (ronda 118): país del visitante al crearla (consola) */, acceso: { modo: 'abierta' }, extras: [], secciones, ...(tipo === 'bautismo' && bautizoVisitante(request) ? { bautizo: true } : {}), ...(tipo === '15' && (b.sweet16 || sweet16Visitante(request)) ? { sweet16: true } : {}),
      nombres: bb ? { a, b: bb } : { a }, celebracion: fecha ? { fecha, inicio: fecha } : {},
      planElegido: gratisPosible ? 'gratis' : null,
      reglas: REGLAS_ACTUALES, // README (ronda 146): reglas nuevas de Gratis y Basic (20 invitados, preguntas, mensaje Premium)
      // README (ronda 28): los modelos con plan gratis arrancan gratis (sin galería ni cuenta regresiva); al prender
      // algo de un plan pago, pasa a ese plan
      ...(gratisPosible ? { portada: { cuenta: false } } : {}),
    },
  };
  if (gratisPosible) ev.datos.secciones.galeria = false;
  const almacen = almacenD1(env);
  await almacen.guardarEvento(ev);
  const usuario = await usuarioActual(request, env);
  if (usuario) await almacen.darAcceso(ev.id, usuario.id, 'cliente');
  // Sin cuenta: el navegador recuerda el borrador (al entrar con la cuenta se suma solo a "Mi cuenta")
  const previos = (getCookie(request, 'ai_bor') || '').split(',').filter((x) => /^ev_[a-z0-9]+:[a-z0-9]+$/i.test(x));
  const lista = [...new Set([`${ev.id}:${ev.clave}`, ...previos])].slice(0, 20).join(',');
  return json({ id: ev.id, clave: ev.clave, panel: `/${["a-medida", "std-tarjeta-medida", "std-web-medida"].includes(ev.producto) ? "medida" : "panel"}/${ev.id}?k=${ev.clave}` } /* README (ronda 133) */, 201,
    usuario ? {} : { 'set-cookie': cookie('ai_bor', lista, { maxAge: 365 * 86400, secure: isSecureRequest(request) }) });
}

// Save The Date (tarjeta del modelo, con foto o web), agradecimiento y diseño a medida: el cliente elige el diseño,
// lo arma en el panel y paga al final
const SUELTOS = ['std-tarjeta', 'std-foto', 'agradecimiento', 'std-web', 'std-tarjeta-medida', 'std-web-medida', 'a-medida', 'compromiso-web', 'mesas', 'album' /* README (ronda 186) */]; // README (ronda 184): mesas
// Qué Save The Date se vende suelta en cada evento (las a medida, en todos)
export const STD_SOLO_BODA_15 = new Set(['std-web', 'std-foto']);
export const EVENTOS_TARJETA_STD = new Set(['boda', '15', 'cumple', 'infantil', 'bautismo', 'comunion', 'babyshower', 'revelacion']);
export function disponibleSuelto(producto, tipo) {
  if (producto === 'std-foto') return ['boda', '15', 'bautismo', 'comunion', 'cumple'].includes(tipo);
  if (STD_SOLO_BODA_15.has(producto)) return tipo === 'boda' || tipo === '15';
  if (producto === 'std-tarjeta') return EVENTOS_TARJETA_STD.has(tipo);
  return true;
}
async function empezarProducto(request, env, b, producto) {
  if (!SUELTOS.includes(producto)) throw new HttpError(400, 'Producto desconocido');
  // README (ronda 184): organizador de mesas y accesos: tipo de evento, nombres (dos en bodas) y fecha, como las invitaciones
  if (producto === 'mesas') {
    const r = await nuevoOrganizador(env, request, { tipo: b.tipo, a: b.nombres?.a, b: b.nombres?.b, fecha: b.fecha, variante: varianteVisitante(request), pais: paisReal(request) });
    const usuario = await usuarioActual(request, env);
    if (usuario) await almacenD1(env).darAcceso(r.id, usuario.id, 'cliente');
    const previos = (getCookie(request, 'ai_bor') || '').split(',').filter((x) => /^ev_[a-z0-9]+:[a-z0-9]+$/i.test(x));
    const lista = [...new Set([`${r.id}:${r.clave}`, ...previos])].slice(0, 20).join(',');
    return json({ id: r.id, clave: r.clave, panel: `/mesas/panel/${r.id}?k=${r.clave}` }, 201, usuario ? {} : { 'set-cookie': cookie('ai_bor', lista, { maxAge: 365 * 86400, secure: isSecureRequest(request) }) });
  }
  // README (ronda 186): Álbum QR (con Albunear detrás): tipo de evento, nombres y fecha; el álbum se crea en Gratis al abrir el panel
  if (producto === 'album') {
    const tipoA = TIPOS_EVENTO.some((t) => t.id === b.tipo) || b.tipo === 'empresarial' ? str(b.tipo, 20) : 'boda';
    const a = str(b.nombres?.a, 30), bb = tipoA === 'boda' ? str(b.nombres?.b, 30) : '';
    if (!a) throw new HttpError(400, 'Falta el nombre');
    const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '';
    if (!fecha) throw new HttpError(400, 'Falta la fecha del evento');
    const pais0 = paisReal(request);
    const ev = { id: `ev_${randomId(5)}`, producto: 'album', tipo: tipoA, modelo: null, paquete: 'borrador', aMedida: null, estado: 'borrador', clave: randomId(16), empresaId: null, slug: null,
      datos: { variante: varianteVisitante(request), paisAlta: /^[A-Z]{2}$/.test(pais0 || '') && pais0 !== 'XX' ? pais0 : null, nombres: bb ? { a, b: bb } : { a },
        celebracion: { fecha, inicio: fecha }, albumPlan: b.plan === 'platinum' ? 'platinum' : 'classic', album: {} } };
    const almacen = almacenD1(env);
    await almacen.guardarEvento(ev);
    const usuario = await usuarioActual(request, env);
    if (usuario) await almacen.darAcceso(ev.id, usuario.id, 'cliente');
    const previos = (getCookie(request, 'ai_bor') || '').split(',').filter((x) => /^ev_[a-z0-9]+:[a-z0-9]+$/i.test(x));
    const lista = [...new Set([`${ev.id}:${ev.clave}`, ...previos])].slice(0, 20).join(',');
    return json({ id: ev.id, clave: ev.clave, panel: `/album/panel/${ev.id}?k=${ev.clave}` }, 201, usuario ? {} : { 'set-cookie': cookie('ai_bor', lista, { maxAge: 365 * 86400, secure: isSecureRequest(request) }) });
  }
  const tipo = TIPOS_EVENTO.some((t) => t.id === b.tipo) || b.tipo === 'empresarial' ? str(b.tipo, 20) : 'boda';
  // README (ronda 30): la web y la foto, solo boda y 15; la tarjeta del diseño, en los eventos que la tienen
  if (!disponibleSuelto(producto, tipo)) throw new HttpError(400, 'Esta opción no está disponible para ese tipo de evento');
  const a = str(b.nombres?.a, 20), bb = str(b.nombres?.b, 20);
  if (!a) throw new HttpError(400, 'Falta el nombre');
  const fecha = /^\d{4}-\d{2}-\d{2}$/.test(b.fecha || '') ? b.fecha : '';
  let modelo = null;
  const datos = { reglas: REGLAS_ACTUALES /* README (ronda 146) */, variante: varianteVisitante(request), paisAlta: /^[A-Z]{2}$/.test(paisReal(request) || '') && paisReal(request) !== 'XX' ? paisReal(request) : null, ...(tipo === 'bautismo' && bautizoVisitante(request) ? { bautizo: true } : {}), ...(tipo === '15' && (b.sweet16 || sweet16Visitante(request)) ? { sweet16: true } : {}), acceso: { modo: 'abierta' }, extras: [], nombres: bb ? { a, b: bb } : { a },
    celebracion: fecha ? { fecha, inicio: fecha } : {}, std: { ...(fecha ? { fecha } : {}) } };
  if (producto === 'std-tarjeta') {
    // Sin diseño elegido (desde la tienda): el primero con tarjeta para ese evento
    const m = buscarModelo(b.modelo) || MODELOS.find((x) => CON_TARJETA_STD.has(x.id) && x.eventos.includes(tipo));
    const mj = m && m.eventos.includes(tipo) ? await env.ASSETS.fetch(new URL(`/modelos/${m.id}/modelo.json`, request.url)).then((r) => (r.ok ? r.json() : null)).catch(() => null) : null;
    if (!mj?.tarjetas?.std) throw new HttpError(400, 'Ese diseño no tiene tarjeta Save The Date para este evento');
    modelo = m.id; datos.std.tipo = 'tarjeta';
  } else if (producto === 'std-foto') {
    datos.std.tipo = 'foto'; if (/^f[1-9]$/.test(b.diseno || '')) datos.std.diseno = b.diseno;
  } else if (producto === 'agradecimiento') {
    datos.agradecimiento = /^g[1-9]$/.test(b.diseno || '') ? { diseno: b.diseno } : {};
  } else if (producto === 'compromiso-web') {
    // Invitación web simple (Civil, Compromiso, Pedida de mano, Party): su diseño o el primero del evento
    const m = buscarModelo(b.modelo);
    modelo = m?.simple && m.eventos.includes(tipo) ? m.id : (MODELOS.find((x) => x.simple && x.eventos.includes(tipo))?.id || 'compromiso');
  } else if (producto === 'std-web') {
    const m = buscarModelo(b.modelo);
    modelo = m?.std && m.eventos.includes(tipo) ? m.id : 'std-classic';
  }
  const ev = {
    id: `ev_${randomId(5)}`, producto, tipo, modelo, paquete: 'borrador', aMedida: producto === 'a-medida' ? (tipo === 'empresarial' ? 'empresarial' : 'personalizado') : null,
    estado: 'borrador', clave: randomId(16), empresaId: null, slug: null, datos,
  };
  const almacen = almacenD1(env);
  await almacen.guardarEvento(ev);
  const usuario = await usuarioActual(request, env);
  if (usuario) await almacen.darAcceso(ev.id, usuario.id, 'cliente');
  const previos = (getCookie(request, 'ai_bor') || '').split(',').filter((x) => /^ev_[a-z0-9]+:[a-z0-9]+$/i.test(x));
  const lista = [...new Set([`${ev.id}:${ev.clave}`, ...previos])].slice(0, 20).join(',');
  return json({ id: ev.id, clave: ev.clave, panel: `/${["a-medida", "std-tarjeta-medida", "std-web-medida"].includes(ev.producto) ? "medida" : "panel"}/${ev.id}?k=${ev.clave}` } /* README (ronda 133): a medida, paso a paso */, 201,
    usuario ? {} : { 'set-cookie': cookie('ai_bor', lista, { maxAge: 365 * 86400, secure: isSecureRequest(request) }) });
}
