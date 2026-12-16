// README (ronda 181) · Mails a los invitados con Amazon SES (API v2, región de la UE).
// Sin librerías: la firma de AWS (Signature Version 4) se arma con crypto.subtle.
// Secretos (los carga el dueño con `npx wrangler secret put …`): SES_KEY_ID, SES_SECRET.
// Variables (wrangler.jsonc): SES_REGION (eu-west-1 Irlanda o eu-central-1 Fráncfort), SES_FROM (p. ej.
// invitaciones@envios.amoinvitar.com), SES_CONFIG (configuration set con el aviso de rebotes y quejas).
// Sin SES_KEY_ID (pruebas, la compu) el mail se muestra en la consola y queda en env.ULTIMOS_MAILS.

const enc = new TextEncoder();
const hex = (buf) => [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
const sha256 = async (txt) => hex(await crypto.subtle.digest('SHA-256', enc.encode(txt)));
async function hmac(clave, txt) {
  const k = await crypto.subtle.importKey('raw', typeof clave === 'string' ? enc.encode(clave) : clave, { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  return crypto.subtle.sign('HMAC', k, enc.encode(txt));
}

// Firma un pedido a un servicio de AWS (SigV4) y lo manda
export async function pedidoAws(env, { servicio, region, host, ruta, cuerpo }) {
  const ahora = new Date().toISOString().replace(/[:-]|\.\d{3}/g, ''); // 20261216T171500Z
  const dia = ahora.slice(0, 8);
  const hashCuerpo = await sha256(cuerpo);
  const cabeceras = { 'content-type': 'application/json', host, 'x-amz-content-sha256': hashCuerpo, 'x-amz-date': ahora };
  const nombres = Object.keys(cabeceras).sort();
  const canonico = ['POST', ruta, '', ...nombres.map((n) => `${n}:${cabeceras[n]}`), '', nombres.join(';'), hashCuerpo].join('\n');
  const alcance = `${dia}/${region}/${servicio}/aws4_request`;
  const aFirmar = ['AWS4-HMAC-SHA256', ahora, alcance, await sha256(canonico)].join('\n');
  let k = await hmac(`AWS4${env.SES_SECRET}`, dia);
  for (const x of [region, servicio, 'aws4_request']) k = await hmac(k, x);
  const firma = hex(await hmac(k, aFirmar));
  const auth = `AWS4-HMAC-SHA256 Credential=${env.SES_KEY_ID}/${alcance}, SignedHeaders=${nombres.join(';')}, Signature=${firma}`;
  const { host: _h, ...resto } = cabeceras;
  return fetch(`https://${host}${ruta}`, { method: 'POST', headers: { ...resto, authorization: auth }, body: cuerpo });
}

export const sesActivo = (env) => !!(env.SES_KEY_ID && env.SES_SECRET && env.SES_FROM);

// Un mail. from: «Ana & Juan <invitaciones@envios.amoinvitar.com>» (el nombre lo arma quien llama)
// Devuelve { id } (MessageId de SES) o lanza un error con .permanente si no tiene sentido reintentar
export async function enviarSES(env, { de, para, responderA, asunto, html, texto, baja }) {
  if (!sesActivo(env)) {
    console.log(`[ses prueba] De: ${de}\nPara: ${para}\nAsunto: ${asunto}\n${texto}\n`);
    env.ULTIMOS_MAILS?.push({ to: para, subject: asunto, text: texto, html, from: de });
    return { id: `prueba-${crypto.randomUUID()}`, prueba: true };
  }
  const region = env.SES_REGION || 'eu-west-1';
  const host = `email.${region}.amazonaws.com`;
  // List-Unsubscribe: Gmail y Yahoo piden la baja en un clic para los envíos a muchas personas
  const headers = baja ? [{ Name: 'List-Unsubscribe', Value: `<${baja}>` }, { Name: 'List-Unsubscribe-Post', Value: 'List-Unsubscribe=One-Click' }] : [];
  const cuerpo = JSON.stringify({
    FromEmailAddress: de,
    Destination: { ToAddresses: [para] },
    ...(responderA ? { ReplyToAddresses: [responderA] } : {}),
    ...(env.SES_CONFIG ? { ConfigurationSetName: env.SES_CONFIG } : {}),
    Content: { Simple: { Subject: { Data: asunto, Charset: 'UTF-8' }, Body: { Html: { Data: html, Charset: 'UTF-8' }, Text: { Data: texto, Charset: 'UTF-8' } }, ...(headers.length ? { Headers: headers } : {}) } },
  });
  const r = await pedidoAws(env, { servicio: 'ses', region, host, ruta: '/v2/email/outbound-emails', cuerpo });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const e = new Error(`SES ${r.status}: ${j.message || j.Message || ''}`.trim());
    // 400 (dirección inválida, mail rechazado): no se reintenta; 429/5xx: sí
    e.permanente = r.status >= 400 && r.status < 500 && r.status !== 429;
    throw e;
  }
  return { id: j.MessageId };
}
