// Monedas: detección por país, cotización real (se renueva cada hora) y precios redondeados "lindos".
// Los precios de lista están en EUROS (src/catalogo.js); acá se pasan a la moneda del visitante.
// Basado en el de Albunear.
import { now } from './util.js';
import { aplicarPrecios, precioEurDe } from '../catalogo.js';

export const COUNTRY_CURRENCY = {
  ES: 'EUR', PT: 'EUR', FR: 'EUR', DE: 'EUR', IT: 'EUR', AT: 'EUR', BE: 'EUR', NL: 'EUR', IE: 'EUR', LU: 'EUR', FI: 'EUR', GR: 'EUR', AD: 'EUR', MC: 'EUR',
  AR: 'ARS', UY: 'UYU', PY: 'PYG', BO: 'BOB', CL: 'CLP', PE: 'PEN', CO: 'COP', EC: 'USD', VE: 'USD', MX: 'MXN',
  CR: 'CRC', NI: 'NIO', PA: 'USD', DO: 'DOP', GT: 'GTQ', HN: 'HNL', SV: 'USD', PR: 'USD', CU: 'USD',
  US: 'USD', CA: 'CAD', BR: 'BRL', GB: 'GBP', CH: 'CHF', AU: 'AUD', NZ: 'NZD', ZA: 'ZAR', DK: 'DKK', SE: 'SEK', NO: 'NOK',
  PL: 'PLN', JP: 'JPY', VC: 'XCD', HT: 'HTG', SK: 'EUR', SI: 'EUR', EE: 'EUR', LV: 'EUR', LT: 'EUR', MT: 'EUR', CY: 'EUR', HR: 'EUR',
};

export const CURRENCIES = ['EUR', 'USD', 'ARS', 'AUD', 'BOB', 'BRL', 'CAD', 'CHF', 'CLP', 'COP', 'CRC', 'DKK', 'DOP', 'GBP', 'GTQ', 'HNL',
  'JPY', 'MXN', 'NIO', 'NOK', 'NZD', 'PEN', 'PLN', 'PYG', 'SEK', 'UYU', 'ZAR', 'XCD', 'HTG'];

const ZERO_DECIMAL = ['CLP', 'PYG', 'JPY'];
export const isZeroDecimal = (c) => ZERO_DECIMAL.includes(c);

// Precios fijos por moneda, en unidades (reemplazan la conversión). Clave: la del precio en src/catalogo.js.
// Argentina: los planes con su precio propio; el resto de los productos, con el descuento del país.
export const PRICE_OVERRIDES = { ARS: { basic: 25000, premium: 45000, deluxe: 66000 } };

// Descuento por país (después de sacar el IVA español). Puerto Rico, Estados Unidos y el resto del mundo: sin descuento.
export const DESCUENTO_PAIS = {
  AR: 30,
  CL: 15, CR: 15, PA: 15, DO: 15, UY: 15,
  BR: 20, CO: 20, SV: 20, EC: 20, GT: 20, MX: 20, PY: 20, PE: 20,
  BO: 25, HN: 25, NI: 25,
};
// Europa fuera de la UE: el mismo precio que en la UE (en euros con IVA, o su equivalente)
// README (ronda 36): los descuentos por país y las promociones se editan en /admin/ (pestaña Precios y promos) y se guardan en
// app_state['config_precios']; acá se leen (con caché corta) y quedan en CONFIG. Sin configuración vale DESCUENTO_PAIS.
// README (ronda 47): también los precios base (CONFIG.base) y los países con precio fijo en su moneda (CONFIG.fijos:
// { AR: { moneda: 'ARS', precios: { basic: 25000, … } } }). Sin fijos guardados vale FIJOS_ORIGINALES (Argentina).
export const FIJOS_ORIGINALES = { AR: { moneda: 'ARS', precios: { ...PRICE_OVERRIDES.ARS } } };
export const CONFIG = { descuentos: null, promos: [], base: null, fijos: null };
export const fijosVigentes = () => CONFIG.fijos ?? FIJOS_ORIGINALES;
let cfgLeida = 0;
export async function cargarConfig(env) {
  if (Date.now() - cfgLeida < 20000) return;
  cfgLeida = Date.now();
  try {
    const row = await env.DB.prepare("SELECT value FROM app_state WHERE key = 'config_precios'").first();
    const c = row?.value ? JSON.parse(row.value) : {};
    CONFIG.descuentos = c.descuentos && typeof c.descuentos === 'object' ? c.descuentos : null;
    CONFIG.promos = Array.isArray(c.promos) ? c.promos : [];
    CONFIG.base = c.base && typeof c.base === 'object' ? c.base : null;
    CONFIG.fijos = c.fijos && typeof c.fijos === 'object' ? c.fijos : null;
    aplicarPrecios(CONFIG.base || {});
  } catch { /* sin tabla o sin configuración: valen los descuentos de siempre */ }
}
export const olvidarConfig = () => { cfgLeida = 0; };
export const descuentoPais = (c) => Number((CONFIG.descuentos ?? DESCUENTO_PAIS)[c]) || 0;
// Categoría de la promo según el tipo de evento del pedido
export const categoriaDeTipo = (t) => ({ infantil: 'cumple', revelacion: 'babyshower', navidad: 'otros', 'save-the-date': 'boda' }[t] || t);
export const PLANES_PROMO = ['basic', 'premium', 'deluxe'];
// README (ronda 126): las fechas de las promos se toman en hora de España (Europe/Madrid): «desde» empieza a las 0:00 de ese
// día y «hasta» incluye el día entero (antes se tomaban en UTC y en España arrancaban a la 1:00, o a las 2:00 en verano).
export function medianocheMadrid(ymd) {
  const utc = Date.parse(ymd + 'T00:00:00Z');
  if (Number.isNaN(utc)) return NaN;
  const partes = Object.fromEntries(new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hourCycle: 'h23', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit' })
    .formatToParts(new Date(utc)).map((x) => [x.type, x.value]));
  const comoMadrid = Date.UTC(+partes.year, +partes.month - 1, +partes.day, +partes.hour, +partes.minute);
  return utc - (comoMadrid - utc); // la hora de Madrid adelanta 1 h (invierno) o 2 h (verano) a UTC
}
const diaSiguiente = (ymd) => new Date(Date.parse(ymd + 'T00:00:00Z') + 86400000).toISOString().slice(0, 10);
// Promociones vigentes para un país (activas, dentro de sus fechas)
export function promosVigentes(pais, ahora = Date.now()) {
  return CONFIG.promos.filter((p) => p && p.activa && Number(p.porcentaje) > 0
    && (!p.paises?.length || p.paises.includes(pais))
    && (!p.desde || medianocheMadrid(p.desde) <= ahora) && (!p.hasta || medianocheMadrid(diaSiguiente(p.hasta)) > ahora));
}
// La mejor promo (mayor porcentaje) que alcanza a un plan de una categoría; categoria null = página sin categoría
// README (ronda 48): además de los planes, una promo puede alcanzar al diseño a medida, al corporativo, a las Save The Date y a
// los modelos simples (nunca a los complementos). «aplica» guarda la lista; las promos de antes (solo «planes») siguen igual.
export const PROMO_ITEMS = [...PLANES_PROMO, 'a-medida', 'empresarial', 'std-web', 'std-web-medida', 'std-tarjeta', 'std-foto', 'std-tarjeta-medida', 'compromiso-web', 'agradecimiento', 'album-classic', 'album-platinum' /* README (ronda 186) */];
export const aplicaDe = (p) => (p.aplica?.length ? p.aplica : p.planes?.length ? p.planes : PLANES_PROMO);
// La clave de promo de un pedido: el plan, 'a-medida' / 'empresarial' o el producto suelto (null: no lleva promo)
export function claveDePromo(pedido) {
  if (!pedido) return null;
  if (pedido.producto === 'invitacion') return PLANES_PROMO.includes(pedido.paquete) ? pedido.paquete : null;
  if (pedido.producto === 'a-medida') return pedido.aMedida === 'empresarial' ? 'empresarial' : 'a-medida';
  if (pedido.producto === 'album') return ['classic', 'platinum'].includes(pedido.paquete) ? `album-${pedido.paquete}` : null; // README (ronda 186)
  return PROMO_ITEMS.includes(pedido.producto) ? pedido.producto : null;
}
export function promoPara({ pais, plan, categoria }) {
  if (!PROMO_ITEMS.includes(plan)) return null;
  const ok = promosVigentes(pais).filter((p) => aplicaDe(p).includes(plan) && (!p.categorias?.length || (categoria && p.categorias.includes(categoria))));
  return ok.sort((a, b) => b.porcentaje - a.porcentaje)[0] || null;
}

export const EUROPA_OTROS = ['GB', 'CH', 'NO', 'IS', 'LI', 'AD', 'MC', 'SM', 'VA', 'ME', 'AL', 'MK', 'RS', 'BA', 'MD', 'UA', 'XK'];

export const currencyForCountry = (country) => COUNTRY_CURRENCY[country] || 'USD';

const FALLBACK = { USD: 1, EUR: 0.92, ARS: 1400, MXN: 18.5, COP: 4100, CLP: 950, PEN: 3.75, UYU: 40, PYG: 7500, BOB: 6.9, CRC: 510, NIO: 36.7, DOP: 60, GTQ: 7.7, HNL: 25,
  BRL: 5.4, GBP: 0.78, CHF: 0.88, CAD: 1.37, AUD: 1.52, NZD: 1.68, ZAR: 18, DKK: 6.9, SEK: 10.5, NOK: 10.8, PLN: 3.95, JPY: 148,
  XCD: 2.7, HTG: 131 };

// Cotizaciones con base USD (open.er-api.com, gratis; con OXR_APP_ID se usa openexchangerates.org)
const FX_TTL = 3600;
async function fetchRates(env) {
  const url = env.OXR_APP_ID ? `https://openexchangerates.org/api/latest.json?app_id=${env.OXR_APP_ID}` : 'https://open.er-api.com/v6/latest/USD';
  const res = await fetch(url, { cf: { cacheTtl: 600 } }).catch(() => null);
  if (!res?.ok) return null;
  const data = await res.json();
  return data.rates && (env.OXR_APP_ID || data.result === 'success') ? data.rates : null;
}

export async function getRates(env) {
  await cargarConfig(env);
  try {
    const row = await env.DB.prepare('SELECT datos, creado FROM fx WHERE id = 1').first();
    if (row && row.creado > now() - FX_TTL) return JSON.parse(row.datos);
    const src = env.SIN_COTIZACION ? null : await fetchRates(env);
    if (src) {
      const rates = Object.fromEntries(CURRENCIES.map((c) => [c, src[c] || FALLBACK[c]]));
      await env.DB.prepare('INSERT INTO fx (id, datos, creado) VALUES (1, ?, ?) ON CONFLICT(id) DO UPDATE SET datos = excluded.datos, creado = excluded.creado')
        .bind(JSON.stringify(rates), now()).run();
      return rates;
    }
    if (row) return JSON.parse(row.datos);
  } catch (e) {
    console.error('[fx]', e);
  }
  return FALLBACK;
}

// Redondeo comercial según el tamaño del número
function nice(v) {
  if (v < 100) return Math.max(1, Math.round(v));
  if (v < 1000) return Math.round(v / 5) * 5;
  if (v < 10000) return Math.round(v / 50) * 50;
  if (v < 100000) return Math.round(v / 500) * 500;
  return Math.round(v / 1000) * 1000;
}

// IVA en la Unión Europea (servicios digitales a particulares).
// Hasta 10.000 € al año de ventas al resto de la UE se aplica el IVA español; con VAT_OSS = "1", el de cada país.
export const EU_COUNTRIES = ['AT', 'BE', 'BG', 'CY', 'CZ', 'DE', 'DK', 'EE', 'ES', 'FI', 'FR', 'GR', 'HR', 'HU', 'IE', 'IT', 'LT', 'LU', 'LV', 'MT', 'NL', 'PL', 'PT', 'RO', 'SE', 'SI', 'SK'];
export const HOME_VAT = 21;
export const EU_VAT_RATES = {
  AT: 20, BE: 21, BG: 20, CY: 19, CZ: 21, DE: 19, DK: 25, EE: 24, ES: 21, FI: 25.5, FR: 20, GR: 24, HR: 25, HU: 27,
  IE: 23, IT: 22, LT: 21, LU: 17, LV: 21, MT: 18, NL: 21, PL: 23, PT: 23, RO: 21, SE: 25, SI: 22, SK: 23,
};
export const isEU = (c) => EU_COUNTRIES.includes(c);
export function vatRateFor(country, env) {
  if (!isEU(country)) return 0;
  if (country !== 'ES' && env?.VAT_OSS === '1') return EU_VAT_RATES[country] || HOME_VAT;
  return HOME_VAT;
}

// README (ronda 40): país que manda para el IVA y los descuentos = el de la IP y el de la dirección de facturación juntos.
// Si uno es de Europa, se cobra el IVA y no hay descuento (aunque se elija otra moneda); si los dos son de otro lado, vale el de menor descuento.
export function paisFiscal(ip, facturacion) {
  const fac = /^[A-Za-z]{2}$/.test(facturacion || '') ? facturacion.toUpperCase() : null;
  const ipc = String(ip || '').toUpperCase();
  if (!fac || fac === ipc) return ipc || fac || 'XX';
  const europa = (c) => isEU(c) || EUROPA_OTROS.includes(c);
  if (europa(fac)) return fac;
  if (europa(ipc)) return ipc;
  return descuentoPais(fac) <= descuentoPais(ipc) ? fac : ipc;
}

// README (ronda 41): un importe en euros pasado a otra moneda, sin IVA ni descuento por país (precios de profesionales)
export function convertirSimple(eur, currency, rates) {
  currency = CURRENCIES.includes(currency) ? currency : 'USD';
  if (!eur || currency === 'EUR') return eur;
  const r = (c) => rates[c] || FALLBACK[c];
  return nice((eur / r('EUR')) * r(currency));
}

/**
 * Precio de lista (en euros, CON el IVA español incluido) en la moneda y el país del visitante.
 *  - Europa (UE y el resto): el precio de lista; en la UE el IVA va dentro (en euros, o su equivalente redondeado).
 *  - Resto del mundo: sin el IVA español, con el descuento del país (DESCUENTO_PAIS), pasado a su moneda y redondeado.
 *  - Argentina: los planes con precio fijo en pesos (PRICE_OVERRIDES).
 * opciones.sinIva: empresa de la UE con IVA válido (se le saca el IVA).
 * Devuelve { currency, amount (para mostrar), minor (para la pasarela), vat, vatRate }
 */
export function priceIn(clave, eur, currency, rates, country, env, opciones = {}) {
  currency = CURRENCIES.includes(currency) ? currency : 'USD';
  if (!eur) return { currency, amount: 0, minor: 0, vat: 0, vatRate: 0 };
  const r = (c) => rates[c] || FALLBACK[c];
  const europa = isEU(country) || EUROPA_OTROS.includes(country);
  const sinIva = !europa || opciones.sinIva;
  const base = (sinIva ? eur / (1 + HOME_VAT / 100) : eur) * (1 - descuentoPais(country) / 100);
  const fp = fijosVigentes()[country];
  const fijo = fp && fp.moneda === currency ? Number(fp.precios?.[clave]) || undefined : undefined;
  const enMoneda = currency === 'EUR' ? base : (base / r('EUR')) * r(currency);
  // En euros con IVA (Europa) el precio queda tal cual; si se convierte o se saca el IVA, se redondea
  let amount = currency === 'EUR' && !sinIva ? Math.round(enMoneda * 100) / 100 : nice(enMoneda);
  // README (ronda 47): con precio fijo, ese precio para el plan/producto; si el importe trae algo más (complementos) se suma
  // convertido; si es menos (pagar la diferencia), la parte proporcional del precio fijo
  if (fijo != null) {
    const pe = precioEurDe(clave);
    if (!pe || Math.abs(eur - pe) < 0.005) amount = fijo;
    else if (eur > pe) amount = fijo + nice((((eur - pe) / (sinIva ? 1 + HOME_VAT / 100 : 1)) * (1 - descuentoPais(country) / 100) / r('EUR')) * r(currency));
    else {
      // Pasar de un plan a otro: la diferencia entre los dos precios fijos (si el plan anterior también tiene precio fijo)
      const desde = ['basic', 'premium', 'deluxe'].find((p) => p !== clave && Number(fp.precios?.[p]) > 0 && Math.abs(pe - precioEurDe(p) - eur) < 0.005);
      amount = desde ? Math.max(0, fijo - Number(fp.precios[desde])) : nice(fijo * eur / pe);
    }
  }
  const vatRate = isEU(country) && !opciones.sinIva ? vatRateFor(country, env) : 0;
  const vat = vatRate ? Math.round((amount - amount / (1 + vatRate / 100)) * 100) / 100 : 0;
  const minor = isZeroDecimal(currency) ? Math.round(amount) : Math.round(amount * 100);
  return { currency, amount, minor, vat, vatRate };
}
