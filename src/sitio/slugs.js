// README (ronda 160) · Nombres de las páginas de la web en el idioma (y el país) de cada carpeta: /us/en/weddings, /br/casamentos,
// /ar/casamientos, /mx/mis-xv… El nombre «interno» de cada página es el de siempre, en español (bodas, mis15, info/rgpd…): con él se
// buscan los archivos (public/sitio/t/<clave>/<página>.html). slugDe(sede, página) da la dirección de esa carpeta y paginaDe(slug)
// la página interna desde cualquier nombre conocido (de cualquier idioma: el selector de país conserva el nombre al cambiar de
// carpeta). Los nombres viejos (en español) redirigen con 301 al nuevo (src/sitio/nuevo.js). Lo usan el Worker y el sitemap.
// Tabla revisada con el dueño (ronda 160): casamientos en AR/UY/PY, matrimonios en CL/CO/PE/BO/EC/VE, bautizo fuera de AR/UY/PY,
// mis-xv en México, corporativa (antes empresarial) en todo el español; graduación queda igual.

// [en, pt, fr, it, de, nl]
const T = {
  bodas: ['weddings', 'casamentos', 'mariages', 'matrimoni', 'hochzeiten', 'bruiloften'],
  mis15: ['quinceanera', '15-anos', 'quinceanera', 'quinceanera', 'quinceanera', 'quinceanera'],
  bautismo: ['baptism', 'batizado', 'bapteme', 'battesimo', 'taufe', 'doop'],
  comunion: ['first-communion', 'primeira-comunhao', 'communion', 'comunione', 'kommunion', 'communie'],
  cumple: ['birthday', 'aniversario', 'anniversaire', 'compleanno', 'geburtstag', 'verjaardag'],
  'baby-shower': ['baby-shower', 'cha-de-bebe', 'baby-shower', 'baby-shower', 'babyparty', 'babyshower'],
  graduacion: ['graduation', 'formatura', 'remise-des-diplomes', 'laurea', 'abschluss', 'diploma-uitreiking'],
  eventos: ['events', 'eventos', 'evenements', 'eventi', 'events', 'evenementen'],
  empresarial: ['corporate', 'corporativo', 'entreprise', 'aziendale', 'firmenevents', 'zakelijk'],
  'diseno-a-medida': ['custom-design', 'design-personalizado', 'design-sur-mesure', 'design-su-misura', 'individuelles-design', 'ontwerp-op-maat'],
  'ejemplos-a-medida': ['custom-design-examples', 'exemplos-personalizados', 'exemples-sur-mesure', 'esempi-su-misura', 'design-beispiele', 'voorbeelden-op-maat'],
  'crear-invitacion': ['create-invitation', 'criar-convite', 'creer-invitation', 'crea-invito', 'einladung-erstellen', 'uitnodiging-maken'],
  disenos: ['designs', 'modelos', 'modeles', 'modelli', 'designs', 'ontwerpen'],
  'organizador-de-mesas': ['seating-planner', 'organizador-de-mesas', 'plan-de-table', 'disposizione-tavoli', 'tischplan', 'tafelschikking'], // README (ronda 185)
  'control-de-acceso': ['access-control', 'controle-de-acesso', 'controle-d-acces', 'controllo-accessi', 'einlasskontrolle', 'toegangscontrole'], // README (ronda 185)
  album: ['photo-album', 'album-de-fotos', 'album-photo', 'album-foto', 'fotoalbum', 'fotoalbum'],
  profesionales: ['professionals', 'profissionais', 'professionnels', 'professionisti', 'profis', 'professionals'],
  precios: ['pricing', 'precos', 'tarifs', 'prezzi', 'preise', 'prijzen'],
  contacto: ['contact', 'contato', 'contact', 'contatti', 'kontakt', 'contact'],
  ideas: ['ideas', 'ideias', 'idees', 'idee', 'ideen', 'ideeen'],
};
// Artículos de /ideas/ y legales de /info/ (en los otros idiomas; en español quedan como están, salvo la palabra del país)
const ARTICULOS = {
  'frases-para-invitaciones-de-boda': ['wedding-invitation-wording', 'frases-para-convite-de-casamento', 'textes-faire-part-mariage', 'frasi-per-partecipazioni-di-matrimonio', 'texte-fuer-hochzeitseinladungen', 'teksten-voor-trouwkaarten'],
  'frases-para-invitaciones-de-15-anos': ['quinceanera-invitation-wording', 'frases-para-convite-de-15-anos', 'textes-invitation-quinceanera', 'frasi-per-inviti-quinceanera', 'texte-fuer-quinceanera-einladungen', 'teksten-voor-quinceanera-uitnodigingen'],
  'frases-para-invitaciones-de-bautismo': ['baptism-invitation-wording', 'frases-para-convite-de-batizado', 'textes-invitation-bapteme', 'frasi-per-inviti-di-battesimo', 'texte-fuer-taufeinladungen', 'teksten-voor-doopuitnodigingen'],
  'que-poner-en-una-invitacion-de-boda': ['what-to-include-in-a-wedding-invitation', 'o-que-colocar-no-convite-de-casamento', 'que-mettre-sur-un-faire-part-de-mariage', 'cosa-scrivere-nelle-partecipazioni', 'was-gehoert-in-eine-hochzeitseinladung', 'wat-zet-je-op-een-trouwkaart'],
  // README (ronda 185): notas de los productos
  'album-momentos-que-es': ['moments-album', 'album-momentos', 'album-moments', 'album-momenti', 'momente-album', 'momenten-album'],
  'album-qr-para-bodas-y-eventos': ['qr-photo-album-ideas', 'album-qr-ideias', 'album-qr-idees', 'album-qr-idee', 'qr-fotoalbum-ideen', 'qr-fotoalbum-ideeen'],
  'como-organizar-las-mesas-de-una-boda': ['how-to-plan-wedding-seating', 'como-organizar-as-mesas-do-casamento', 'comment-faire-son-plan-de-table', 'come-organizzare-i-tavoli-del-matrimonio', 'tischordnung-hochzeit-planen', 'tafelschikking-bruiloft-maken'],
  'control-de-acceso-para-eventos': ['event-access-control-guide', 'controle-de-acesso-em-eventos', 'controle-acces-evenement', 'controllo-accessi-eventi', 'einlasskontrolle-events', 'toegangscontrole-evenementen'],
  'save-the-date-que-es-y-cuando-enviarlo': ['save-the-date-what-and-when', 'save-the-date-o-que-e-e-quando-enviar', 'save-the-date-quand-envoyer', 'save-the-date-cos-e-e-quando-inviarlo', 'save-the-date-wann-verschicken', 'save-the-date-wanneer-versturen'],
};
const LEGALES = {
  'aviso-legal': ['legal-notice', 'aviso-legal', 'mentions-legales', 'note-legali', 'impressum', 'juridische-informatie'],
  'politica-de-privacidad': ['privacy-policy', 'politica-de-privacidade', 'politique-de-confidentialite', 'informativa-privacy', 'datenschutz', 'privacybeleid'],
  'politica-de-cookies': ['cookie-policy', 'politica-de-cookies', 'politique-cookies', 'cookie-policy', 'cookie-richtlinie', 'cookiebeleid'],
  'terminos-y-condiciones': ['terms-and-conditions', 'termos-e-condicoes', 'conditions-generales', 'termini-e-condizioni', 'agb', 'algemene-voorwaarden'],
  'politica-de-devoluciones': ['refund-policy', 'politica-de-reembolso', 'politique-de-remboursement', 'politica-di-rimborso', 'rueckerstattung', 'retourbeleid'],
  rgpd: ['gdpr', 'rgpd', 'rgpd', 'gdpr', 'dsgvo', 'avg'],
  'encargo-de-tratamiento': ['data-processing-agreement', 'acordo-de-tratamento-de-dados', 'accord-de-sous-traitance', 'accordo-trattamento-dati', 'auftragsverarbeitung', 'verwerkersovereenkomst'], // README (ronda 181)
};
// /crear-invitacion-para-<evento>: el evento en cada idioma (en otros idiomas, «<crear-invitacion>-<evento>»)
const EV_CREAR = {
  boda: ['wedding', 'casamento', 'mariage', 'matrimonio', 'hochzeit', 'bruiloft'],
  '15-anos': ['quinceanera', '15-anos', 'quinceanera', 'quinceanera', 'quinceanera', 'quinceanera'],
  sweet16: ['sweet16', 'sweet16', 'sweet16', 'sweet16', 'sweet16', 'sweet16'],
  bautismo: ['baptism', 'batizado', 'bapteme', 'battesimo', 'taufe', 'doop'],
  comunion: ['communion', 'comunhao', 'communion', 'comunione', 'kommunion', 'communie'],
  cumpleanos: ['birthday', 'aniversario', 'anniversaire', 'compleanno', 'geburtstag', 'verjaardag'],
  'baby-shower': ['baby-shower', 'cha-de-bebe', 'baby-shower', 'baby-shower', 'babyparty', 'babyshower'],
  graduacion: ['graduation', 'formatura', 'diplome', 'laurea', 'abschluss', 'diploma'],
  navidad: ['christmas', 'natal', 'noel', 'natale', 'weihnachten', 'kerst'],
};
const MODELO_PREFIJO = ['invitation', 'convite', 'invitation', 'invito', 'einladung', 'uitnodiging'];
const COL = { en: 0, pt: 1, fr: 2, it: 3, de: 4, nl: 5 };
// Diferencias de Portugal y del Reino Unido (y demás países con en-gb) dentro de su idioma
const VARIANTE = {
  'pt-pt': { 'baby-shower': 'baby-shower', graduacion: 'graduacao', contacto: 'contacto', 'ev:baby-shower': 'baby-shower', 'ev:graduacion': 'graduacao' },
  'en-gb': { bautismo: 'christening', 'ev:bautismo': 'christening' },
};
// Español por país (carpeta). La raíz internacional (sin país) usa los nombres de siempre, salvo corporativa.
const CASAMIENTO = ['AR', 'UY', 'PY'], MATRIMONIO = ['CL', 'CO', 'PE', 'BO', 'EC', 'VE'];
function espanol(pais, pagina) {
  const casa = CASAMIENTO.includes(pais), matri = MATRIMONIO.includes(pais), bautizo = !!pais && !CASAMIENTO.includes(pais);
  if (pagina === 'empresarial') return 'corporativa';
  if (pagina === 'bodas') return casa ? 'casamientos' : matri ? 'matrimonios' : pagina;
  if (pagina === 'bautismo') return bautizo ? 'bautizo' : pagina;
  if (pagina === 'mis15') return pais === 'MX' ? 'mis-xv' : pagina;
  const boda = casa ? 'casamiento' : matri ? 'matrimonio' : 'boda';
  if (pagina === 'crear-invitacion-para-boda') return `crear-invitacion-para-${boda}`;
  if (pagina === 'crear-invitacion-para-bautismo' && bautizo) return 'crear-invitacion-para-bautizo';
  if (pagina === 'ideas/frases-para-invitaciones-de-boda') return `ideas/frases-para-invitaciones-de-${boda}`;
  if (pagina === 'ideas/que-poner-en-una-invitacion-de-boda') return `ideas/que-poner-en-una-invitacion-de-${boda}`;
  if (pagina === 'ideas/frases-para-invitaciones-de-bautismo' && bautizo) return 'ideas/frases-para-invitaciones-de-bautizo';
  return pagina;
}
const idiomaDe = (sede) => (['pt-pt', 'en-gb'].includes(sede.clave) ? sede.clave : sede.clave.split('-')[0]);
const col = (lang) => COL[lang.split('-')[0]];

// Dirección de una página (nombre interno) en una carpeta
export function slugDe(sede, pagina) {
  if (!pagina || pagina === 'index') return pagina;
  const lang = idiomaDe(sede);
  if (lang === 'es') return espanol(sede.pais, pagina);
  const c = col(lang), v = VARIANTE[lang] || {};
  if (c === undefined) return pagina;
  if (T[pagina]) return v[pagina] || T[pagina][c];
  if (pagina.startsWith('ideas/') && ARTICULOS[pagina.slice(6)]) return `${T.ideas[c]}/${ARTICULOS[pagina.slice(6)][c]}`;
  if (pagina.startsWith('info/') && LEGALES[pagina.slice(5)]) return `info/${LEGALES[pagina.slice(5)][c]}`;
  const ev = /^crear-invitacion-para-(.+)$/.exec(pagina);
  if (ev && EV_CREAR[ev[1]]) return `${T['crear-invitacion'][c]}-${v[`ev:${ev[1]}`] || EV_CREAR[ev[1]][c]}`;
  const m = /^invitacion-([a-z0-9-]+)$/.exec(pagina);
  if (m) return `${MODELO_PREFIJO[c]}-${m[1]}`;
  return pagina;
}

// Todas las páginas internas con nombre propio (para armar la tabla inversa)
const INTERNAS = () => [
  ...Object.keys(T), ...Object.keys(ARTICULOS).map((a) => `ideas/${a}`), ...Object.keys(LEGALES).map((a) => `info/${a}`),
  ...Object.keys(EV_CREAR).map((e) => `crear-invitacion-para-${e}`),
];
const PAISES_ES = ['', 'AR', 'UY', 'PY', 'CL', 'CO', 'PE', 'BO', 'EC', 'VE', 'MX', 'ES', 'US'];
const LANGS = ['en', 'en-gb', 'pt', 'pt-pt', 'fr', 'it', 'de', 'nl'];
let INVERSA = null;
// Página interna desde cualquier nombre conocido (de cualquier carpeta). null: no es un nombre traducido
export function paginaDe(slug) {
  if (!INVERSA) {
    INVERSA = new Map();
    const pon = (s, p) => { if (s !== p && !INVERSA.has(s)) INVERSA.set(s, p); };
    for (const p of INTERNAS()) {
      for (const pais of PAISES_ES) pon(espanol(pais, p), p);
      for (const lang of LANGS) pon(slugDe({ clave: lang, pais: 'XX' }, p), p);
    }
  }
  if (INVERSA.has(slug)) return INVERSA.get(slug);
  const m = /^([a-z]+)-([a-z0-9-]+)$/.exec(slug); // invitation-garden, convite-garden…
  if (m && MODELO_PREFIJO.includes(m[1]) && m[1] !== 'invitacion') return `invitacion-${m[2]}`;
  return null;
}

// README (ronda 161): todos los nombres de páginas de la web (internos y traducidos), para que un link corto de invitación no los use
export function todosLosSlugsWeb() {
  paginaDe('x'); // arma la tabla inversa
  const todos = new Set([...INTERNAS(), ...INVERSA.keys(), 'index', 'sweet16', 'disenos', 'mis15']);
  for (const x of [...todos]) if (x.includes('/')) { todos.delete(x); todos.add(x.split('/')[0]); }
  return [...todos];
}
