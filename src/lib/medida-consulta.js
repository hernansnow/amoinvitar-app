// README (ronda 150) · Consulta al cliente antes de aprobar un diseño a medida (consola → Diseños a medida → «Pedir más información»).
// Texto base en el idioma del cliente (los mismos 7 idiomas de los mails: es, en, pt, fr, it, de, nl). El equipo lo edita y lo
// completa antes de enviarlo. Los textos fijos del mail (botón, pie) salen del idioma elegido.
import { lenguaMail, IDIOMAS_MAIL } from './idioma-mail.js';

export const NOMBRE_IDIOMA = { es: 'Español', en: 'English', pt: 'Português', fr: 'Français', it: 'Italiano', de: 'Deutsch', nl: 'Nederlands' };

// {n} = «, Nombre» · {de} = « de/para Nombres» (vacíos si no hay dato)
export const CONSULTA = {
  es: { asunto: 'Sobre tu proyecto de diseño a medida{de}', hola: 'Hola{n},', de: ' · {x}',
    cuerpo: 'Recibimos tu proyecto de diseño a medida y lo estamos revisando. Antes de aprobarlo, nos gustaría consultar algunos detalles:\n\n1. \n2. \n3. \n\nSe puede responder directamente a este mail con esa información, o entrar al proyecto con el botón de abajo para ajustar lo que haga falta.\n\n¡Gracias!',
    boton: 'Abrir mi proyecto', pie: 'Se puede responder directamente a este mail.' },
  en: { asunto: 'About your custom design project{de}', hola: 'Hello{n},', de: ' · {x}',
    cuerpo: 'We received your custom design project and we are reviewing it. Before approving it, we would like to ask a few questions:\n\n1. \n2. \n3. \n\nYou can reply directly to this email with that information, or open your project with the button below to adjust whatever is needed.\n\nThank you!',
    boton: 'Open my project', pie: 'You can reply directly to this email.' },
  pt: { asunto: 'Sobre o seu projeto de design personalizado{de}', hola: 'Olá{n},', de: ' · {x}',
    cuerpo: 'Recebemos o seu projeto de design personalizado e estamos a analisá-lo. Antes de aprová-lo, gostaríamos de esclarecer alguns detalhes:\n\n1. \n2. \n3. \n\nPode responder diretamente a este e-mail com essas informações, ou abrir o projeto com o botão abaixo para ajustar o que for preciso.\n\nObrigado!',
    boton: 'Abrir o meu projeto', pie: 'Pode responder diretamente a este e-mail.' },
  fr: { asunto: 'À propos de votre projet de design sur mesure{de}', hola: 'Bonjour{n},', de: ' · {x}',
    cuerpo: "Nous avons bien reçu votre projet de design sur mesure et nous l'examinons. Avant de l'approuver, nous aimerions vous poser quelques questions :\n\n1. \n2. \n3. \n\nVous pouvez répondre directement à cet e-mail avec ces informations, ou ouvrir votre projet avec le bouton ci-dessous pour ajuster ce qui est nécessaire.\n\nMerci !",
    boton: 'Ouvrir mon projet', pie: 'Vous pouvez répondre directement à cet e-mail.' },
  it: { asunto: 'Sul tuo progetto di design su misura{de}', hola: 'Ciao{n},', de: ' · {x}',
    cuerpo: "Abbiamo ricevuto il tuo progetto di design su misura e lo stiamo esaminando. Prima di approvarlo, vorremmo chiederti qualche dettaglio:\n\n1. \n2. \n3. \n\nPuoi rispondere direttamente a questa e-mail con queste informazioni, oppure aprire il progetto con il pulsante qui sotto per modificare ciò che serve.\n\nGrazie!",
    boton: 'Apri il mio progetto', pie: 'Puoi rispondere direttamente a questa e-mail.' },
  de: { asunto: 'Zu Ihrem individuellen Designprojekt{de}', hola: 'Guten Tag{n},', de: ' · {x}',
    cuerpo: 'Wir haben Ihr individuelles Designprojekt erhalten und prüfen es gerade. Bevor wir es freigeben, hätten wir gern noch ein paar Rückfragen:\n\n1. \n2. \n3. \n\nSie können direkt auf diese E-Mail antworten oder Ihr Projekt über den Button unten öffnen und anpassen, was nötig ist.\n\nVielen Dank!',
    boton: 'Mein Projekt öffnen', pie: 'Sie können direkt auf diese E-Mail antworten.' },
  nl: { asunto: 'Over uw ontwerp op maat{de}', hola: 'Hallo{n},', de: ' · {x}',
    cuerpo: 'We hebben uw project voor een ontwerp op maat ontvangen en bekijken het nu. Voordat we het goedkeuren, willen we u graag een paar vragen stellen:\n\n1. \n2. \n3. \n\nU kunt direct op deze e-mail antwoorden met die informatie, of uw project openen met de knop hieronder om aan te passen wat nodig is.\n\nBedankt!',
    boton: 'Mijn project openen', pie: 'U kunt direct op deze e-mail antwoorden.' },
};

const poner = (t, v) => String(t).replace(/\{(\w+)\}/g, (m, k) => (k in v ? v[k] : m));

// Asunto y cuerpo base en el idioma pedido
export function baseConsulta(idioma, { nombres = '', nombre = '' } = {}) {
  const L = CONSULTA[lenguaMail(idioma)];
  const n = String(nombre || '').trim().split(/\s+/)[0] || '';
  return {
    asunto: poner(L.asunto, { de: nombres ? poner(L.de, { x: nombres }) : '' }),
    cuerpo: `${poner(L.hola, { n: n ? ` ${n}` : '' })}\n\n${L.cuerpo}`,
  };
}
export const IDIOMAS_CONSULTA = IDIOMAS_MAIL.map((c) => [c, NOMBRE_IDIOMA[c]]);
