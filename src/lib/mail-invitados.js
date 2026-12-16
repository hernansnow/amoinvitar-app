// README (ronda 181) · Mails a los invitados (invitación, recordatorio, gracias, álbum), en el idioma de la invitación.
// Remitente: el nombre de los anfitriones (o la marca del profesional), con la dirección de envío de SES; la respuesta
// va al anfitrión. Con marca blanca no aparece Amo Invitar!; sin ella, una línea chica al pie.
// El texto evita imperativos y pronombres que cambian entre tú, vos y vosotros (sirve igual en todas las variantes).
import { escapeHtml } from './util.js';
import { aPortugal } from './portugal.js';

export const TIPOS_MAIL = ['invitacion', 'recordatorio', 'gracias', 'album'];

const T = {
  es: {
    hola: '¡Hola, {invitado}!', holaSin: '¡Hola!', pie: 'Enviado con Amo Invitar!', baja: 'No recibir más mails de esta invitación',
    botonNo: 'Si el botón no funciona, este es el link:', pin: 'PIN para entrar: {pin}',
    invitacion: { asunto: '{nombres} · Invitación', titulo: 'Hay una invitación especial esperándote', linea: '{nombres} quieren compartir este día contigo. Todos los detalles y la confirmación de asistencia están en la invitación.', boton: 'Ver la invitación' },
    recordatorio: { asunto: '{nombres} · Falta tu respuesta', titulo: 'Todavía falta tu respuesta', linea: 'La invitación de {nombres} sigue esperando tu confirmación.', cierre: 'Se puede confirmar hasta el {fecha}.', boton: 'Ver la invitación' },
    gracias: { asunto: '{nombres} · Gracias', titulo: '¡Gracias por ser parte de este día!', linea: 'Gracias de corazón por acompañar a {nombres}.', boton: 'Ver la invitación' },
    album: { asunto: '{nombres} · Las fotos del evento', titulo: 'Las fotos ya están en el álbum', linea: 'Las fotos y videos del evento de {nombres} ya se pueden ver en el álbum, y todavía se pueden sumar las propias.', boton: 'Ver el álbum' },
  },
  en: {
    hola: 'Hi {invitado}!', holaSin: 'Hi!', pie: 'Sent with Amo Invitar!', baja: 'Stop receiving emails about this invitation',
    botonNo: 'If the button does not work, here is the link:', pin: 'PIN to enter: {pin}',
    invitacion: { asunto: '{nombres} · Invitation', titulo: 'A special invitation is waiting for you', linea: '{nombres} would love to share this day with you. All the details and the RSVP are in the invitation.', boton: 'View the invitation' },
    recordatorio: { asunto: '{nombres} · Your reply is missing', titulo: 'We are still waiting for your reply', linea: 'The invitation from {nombres} is still waiting for your RSVP.', cierre: 'You can reply until {fecha}.', boton: 'View the invitation' },
    gracias: { asunto: '{nombres} · Thank you', titulo: 'Thank you for being part of this day!', linea: 'A heartfelt thank you for celebrating with {nombres}.', boton: 'View the invitation' },
    album: { asunto: '{nombres} · The event photos', titulo: 'The photos are in the album', linea: 'The photos and videos from {nombres}’s event are now in the album, and you can still add your own.', boton: 'View the album' },
  },
  pt: {
    hola: 'Olá, {invitado}!', holaSin: 'Olá!', pie: 'Enviado com Amo Invitar!', baja: 'Não receber mais e-mails deste convite',
    botonNo: 'Se o botão não funcionar, este é o link:', pin: 'PIN para entrar: {pin}',
    invitacion: { asunto: '{nombres} · Convite', titulo: 'Um convite especial está esperando por você', linea: '{nombres} querem compartilhar este dia com você. Todos os detalhes e a confirmação de presença estão no convite.', boton: 'Ver o convite' },
    recordatorio: { asunto: '{nombres} · Falta a sua resposta', titulo: 'Ainda falta a sua resposta', linea: 'O convite de {nombres} ainda espera a sua confirmação.', cierre: 'É possível confirmar até {fecha}.', boton: 'Ver o convite' },
    gracias: { asunto: '{nombres} · Obrigado', titulo: 'Obrigado por fazer parte deste dia!', linea: 'Obrigado de coração por acompanhar {nombres}.', boton: 'Ver o convite' },
    album: { asunto: '{nombres} · As fotos do evento', titulo: 'As fotos já estão no álbum', linea: 'As fotos e vídeos do evento de {nombres} já estão no álbum, e ainda é possível adicionar as suas.', boton: 'Ver o álbum' },
  },
  fr: {
    hola: 'Bonjour {invitado} !', holaSin: 'Bonjour !', pie: 'Envoyé avec Amo Invitar!', baja: 'Ne plus recevoir d’e-mails pour cette invitation',
    botonNo: 'Si le bouton ne fonctionne pas, voici le lien :', pin: 'Code PIN pour entrer : {pin}',
    invitacion: { asunto: '{nombres} · Invitation', titulo: 'Une invitation spéciale vous attend', linea: '{nombres} souhaitent partager cette journée avec vous. Tous les détails et la confirmation de présence sont dans l’invitation.', boton: 'Voir l’invitation' },
    recordatorio: { asunto: '{nombres} · Votre réponse manque', titulo: 'Nous attendons encore votre réponse', linea: 'L’invitation de {nombres} attend toujours votre confirmation.', cierre: 'Vous pouvez répondre jusqu’au {fecha}.', boton: 'Voir l’invitation' },
    gracias: { asunto: '{nombres} · Merci', titulo: 'Merci d’avoir fait partie de cette journée !', linea: 'Un grand merci d’avoir accompagné {nombres}.', boton: 'Voir l’invitation' },
    album: { asunto: '{nombres} · Les photos de l’événement', titulo: 'Les photos sont dans l’album', linea: 'Les photos et vidéos de l’événement de {nombres} sont dans l’album, et vous pouvez encore ajouter les vôtres.', boton: 'Voir l’album' },
  },
  it: {
    hola: 'Ciao {invitado}!', holaSin: 'Ciao!', pie: 'Inviato con Amo Invitar!', baja: 'Non ricevere più email per questo invito',
    botonNo: 'Se il pulsante non funziona, ecco il link:', pin: 'PIN per entrare: {pin}',
    invitacion: { asunto: '{nombres} · Invito', titulo: 'Un invito speciale ti aspetta', linea: '{nombres} vogliono condividere questo giorno con te. Tutti i dettagli e la conferma della presenza sono nell’invito.', boton: 'Vedi l’invito' },
    recordatorio: { asunto: '{nombres} · Manca la tua risposta', titulo: 'Manca ancora la tua risposta', linea: 'L’invito di {nombres} aspetta ancora la tua conferma.', cierre: 'Puoi rispondere fino al {fecha}.', boton: 'Vedi l’invito' },
    gracias: { asunto: '{nombres} · Grazie', titulo: 'Grazie per aver fatto parte di questo giorno!', linea: 'Grazie di cuore per aver festeggiato con {nombres}.', boton: 'Vedi l’invito' },
    album: { asunto: '{nombres} · Le foto dell’evento', titulo: 'Le foto sono nell’album', linea: 'Le foto e i video dell’evento di {nombres} sono nell’album, e puoi ancora aggiungere le tue.', boton: 'Vedi l’album' },
  },
  de: {
    hola: 'Hallo {invitado}!', holaSin: 'Hallo!', pie: 'Gesendet mit Amo Invitar!', baja: 'Keine E-Mails mehr zu dieser Einladung erhalten',
    botonNo: 'Falls der Button nicht funktioniert, hier ist der Link:', pin: 'PIN zum Öffnen: {pin}',
    invitacion: { asunto: '{nombres} · Einladung', titulo: 'Eine besondere Einladung wartet auf dich', linea: '{nombres} möchten diesen Tag mit dir teilen. Alle Details und die Zusage findest du in der Einladung.', boton: 'Einladung ansehen' },
    recordatorio: { asunto: '{nombres} · Deine Antwort fehlt', titulo: 'Deine Antwort fehlt noch', linea: 'Die Einladung von {nombres} wartet noch auf deine Zusage.', cierre: 'Antworten ist bis zum {fecha} möglich.', boton: 'Einladung ansehen' },
    gracias: { asunto: '{nombres} · Danke', titulo: 'Danke, dass du dabei warst!', linea: 'Von Herzen danke, dass du mit {nombres} gefeiert hast.', boton: 'Einladung ansehen' },
    album: { asunto: '{nombres} · Die Fotos der Feier', titulo: 'Die Fotos sind im Album', linea: 'Die Fotos und Videos der Feier von {nombres} sind jetzt im Album, und du kannst noch deine eigenen hinzufügen.', boton: 'Album ansehen' },
  },
  nl: {
    hola: 'Hoi {invitado}!', holaSin: 'Hoi!', pie: 'Verzonden met Amo Invitar!', baja: 'Geen e-mails meer over deze uitnodiging ontvangen',
    botonNo: 'Werkt de knop niet? Hier is de link:', pin: 'Pincode om binnen te komen: {pin}',
    invitacion: { asunto: '{nombres} · Uitnodiging', titulo: 'Er wacht een bijzondere uitnodiging op je', linea: '{nombres} willen deze dag graag met je delen. Alle details en het antwoordformulier staan in de uitnodiging.', boton: 'Uitnodiging bekijken' },
    recordatorio: { asunto: '{nombres} · Je antwoord ontbreekt', titulo: 'Je antwoord ontbreekt nog', linea: 'De uitnodiging van {nombres} wacht nog op je antwoord.', cierre: 'Antwoorden kan tot {fecha}.', boton: 'Uitnodiging bekijken' },
    gracias: { asunto: '{nombres} · Bedankt', titulo: 'Bedankt dat je erbij was!', linea: 'Hartelijk dank dat je met {nombres} hebt gevierd.', boton: 'Uitnodiging bekijken' },
    album: { asunto: '{nombres} · De foto’s van het feest', titulo: 'De foto’s staan in het album', linea: 'De foto’s en video’s van het feest van {nombres} staan in het album, en je kunt nog je eigen foto’s toevoegen.', boton: 'Album bekijken' },
  },
  ca: {
    hola: 'Hola, {invitado}!', holaSin: 'Hola!', pie: 'Enviat amb Amo Invitar!', baja: 'No rebre més correus d’aquesta invitació',
    botonNo: 'Si el botó no funciona, aquest és l’enllaç:', pin: 'PIN per entrar: {pin}',
    invitacion: { asunto: '{nombres} · Invitació', titulo: 'Una invitació especial t’espera', linea: '{nombres} volen compartir aquest dia amb tu. Tots els detalls i la confirmació d’assistència són a la invitació.', boton: 'Veure la invitació' },
    recordatorio: { asunto: '{nombres} · Falta la teva resposta', titulo: 'Encara falta la teva resposta', linea: 'La invitació de {nombres} encara espera la teva confirmació.', cierre: 'Es pot confirmar fins al {fecha}.', boton: 'Veure la invitació' },
    gracias: { asunto: '{nombres} · Gràcies', titulo: 'Gràcies per formar part d’aquest dia!', linea: 'Gràcies de tot cor per acompanyar {nombres}.', boton: 'Veure la invitació' },
    album: { asunto: '{nombres} · Les fotos de l’esdeveniment', titulo: 'Les fotos ja són a l’àlbum', linea: 'Les fotos i els vídeos de l’esdeveniment de {nombres} ja són a l’àlbum, i encara s’hi poden afegir les pròpies.', boton: 'Veure l’àlbum' },
  },
};
// Portugal: con las palabras y el «tu» de allá
const aPt = (x) => (typeof x === 'string' ? aPortugal(x) : Object.fromEntries(Object.entries(x).map(([k, v]) => [k, aPt(v)])));
let PT_PT = null;
export function textosMail(variante) {
  const v = String(variante || 'es');
  if (v === 'pt-pt') return (PT_PT ||= aPt(T.pt));
  return T[v.slice(0, 2)] || T.es;
}

const poner = (t, x) => String(t).replace(/\{(\w+)\}/g, (m, k) => (k in x ? String(x[k]) : m));

// Arma un mail. d: { tipo, variante, nombres, invitado, link, pin, fecha (cierre, ya escrita), mensaje (texto propio del
// anfitrión, opcional), marca: { blanca, nombre, logo, color } | null, baja (link) }
export function armarMailInvitado(d) {
  const L = textosMail(d.variante), M = L[d.tipo] || L.invitacion;
  const x = { nombres: d.nombres || '', invitado: d.invitado || '', fecha: d.fecha || '', pin: d.pin || '' };
  const e = (t) => escapeHtml(poner(t, x));
  const color = /^#[0-9a-f]{6}$/i.test(String(d.marca?.color || '')) ? d.marca.color : '#222222';
  const lineas = [d.mensaje ? escapeHtml(d.mensaje).replace(/\n/g, '<br>') : e(M.linea)];
  if (d.tipo === 'recordatorio' && d.fecha) lineas.push(e(M.cierre));
  if (d.pin) lineas.push(`<strong>${e(L.pin)}</strong>`);
  const logo = d.marca?.logo ? `<tr><td align="center" style="padding-bottom:18px"><img src="${escapeHtml(d.marca.logo)}" alt="${escapeHtml(d.marca.nombre || '')}" style="max-height:48px;max-width:200px;border:0"></td></tr>` : '';
  const pie = d.marca?.blanca ? (d.marca.nombre ? escapeHtml(d.marca.nombre) : '') : escapeHtml(L.pie);
  const html = `<!doctype html><html><body style="margin:0;background:#f4f2ee;font-family:Helvetica,Arial,sans-serif;color:#222">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="padding:28px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:520px;background:#fff;border-radius:16px;padding:34px 30px">
${logo}<tr><td style="font-size:15px;color:#666;padding-bottom:6px">${e(d.invitado ? L.hola : L.holaSin)}</td></tr>
<tr><td style="font-size:22px;font-weight:bold;padding-bottom:14px">${e(M.titulo)}</td></tr>
${lineas.map((l) => `<tr><td style="font-size:16px;line-height:1.55;padding-bottom:12px">${l}</td></tr>`).join('')}
<tr><td align="center" style="padding:14px 0 20px"><a href="${escapeHtml(d.link)}" style="display:inline-block;background:${color};color:#fff;text-decoration:none;font-weight:bold;padding:14px 30px;border-radius:999px">${e(M.boton)}</a></td></tr>
<tr><td style="font-size:12px;color:#888;line-height:1.5">${e(L.botonNo)}<br><a href="${escapeHtml(d.link)}" style="color:#888;word-break:break-all">${escapeHtml(d.link)}</a></td></tr>
</table>
<p style="font-size:12px;color:#999;margin:14px 0 0">${pie}${pie && d.baja ? ' · ' : ''}${d.baja ? `<a href="${escapeHtml(d.baja)}" style="color:#999">${e(L.baja)}</a>` : ''}</p>
</td></tr></table></body></html>`;
  const texto = [poner(d.invitado ? L.hola : L.holaSin, x), '', poner(M.titulo, x), '', d.mensaje || poner(M.linea, x),
    d.tipo === 'recordatorio' && d.fecha ? poner(M.cierre, x) : '', d.pin ? poner(L.pin, x) : '', '', `${poner(M.boton, x)}: ${d.link}`, '',
    pie, d.baja ? `${L.baja}: ${d.baja}` : ''].filter((l, i, a) => l || a[i - 1]).join('\n');
  return { asunto: poner(M.asunto, x), html, texto };
}
