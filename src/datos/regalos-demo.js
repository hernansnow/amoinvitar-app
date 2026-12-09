// README (ronda 166): lista de regalos simbólica de las demos (Deluxe). Fotos y nombres del demo viejo
// (amoinvitar.com/demo/lista-de-regalos), elegidos según el tipo de evento. El precio está en dólares y se pasa
// a la moneda del país de quien mira la demo (index.js → demo).
// Columnas de nombres: es, en, pt, fr, it, de, nl, ca
const R = {
  desayuno: [1, 300, ['Desayuno en bodega y visita con cata', 'Winery breakfast and tasting tour', 'Café da manhã em vinícola com degustação', 'Petit-déjeuner au domaine et dégustation', 'Colazione in cantina con degustazione', 'Frühstück im Weingut mit Weinprobe', 'Ontbijt op een wijngaard met proeverij', 'Esmorzar al celler i visita amb tast']],
  universal: [2, 220, ['Entradas a Universal Studios', 'Universal Studios tickets', 'Ingressos para a Universal Studios', 'Billets pour Universal Studios', 'Biglietti per gli Universal Studios', 'Tickets für die Universal Studios', 'Tickets voor Universal Studios', 'Entrades als Universal Studios']],
  almohadones: [3, 50, ['Juego de almohadones', 'Set of cushions', 'Jogo de almofadas', 'Lot de coussins', 'Set di cuscini', 'Kissen-Set', 'Set kussens', 'Joc de coixins']],
  cubrecama: [4, 80, ['Cubrecama King Size', 'King-size bedspread', 'Colcha king size', 'Couvre-lit king size', 'Copriletto king size', 'Tagesdecke King Size', 'Sprei kingsize', 'Cobrellit king size']],
  sofa: [5, 800, ['Sofá relax', 'Recliner sofa', 'Sofá reclinável', 'Canapé relax', 'Divano relax', 'Relaxsofa', 'Relaxbank', 'Sofà relax']],
  spa: [6, 300, ['Fin de semana de spa', 'Spa weekend', 'Fim de semana de spa', 'Week-end spa', 'Weekend alla spa', 'Wellness-Wochenende', 'Spaweekend', 'Cap de setmana d’spa']],
  paris: [7, 600, ['3 noches en París', '3 nights in Paris', '3 noites em Paris', '3 nuits à Paris', '3 notti a Parigi', '3 Nächte in Paris', '3 nachten in Parijs', '3 nits a París']],
  cubiertos: [8, 50, ['Juego de cubiertos', 'Cutlery set', 'Faqueiro', 'Ménagère', 'Set di posate', 'Besteckset', 'Bestekset', 'Joc de coberts']],
  escapada: [9, 260, ['Escapada gastronómica', 'Foodie getaway', 'Escapada gastronômica', 'Escapade gastronomique', 'Fuga gastronomica', 'Genießer-Kurzurlaub', 'Culinair uitje', 'Escapada gastronòmica']],
  copas: [10, 28, ['Juego de copas', 'Set of glasses', 'Jogo de taças', 'Service de verres', 'Set di calici', 'Gläser-Set', 'Set glazen', 'Joc de copes']],
  cafetera: [11, 70, ['Cafetera espresso', 'Espresso machine', 'Máquina de espresso', 'Machine à expresso', 'Macchina per espresso', 'Espressomaschine', 'Espressomachine', 'Cafetera espresso']],
  aventura: [12, 250, ['Pack aventura y relax', 'Adventure & relax pack', 'Pacote aventura e relax', 'Pack aventure et détente', 'Pacchetto avventura e relax', 'Abenteuer- & Entspannungspaket', 'Avontuur- en ontspanningspakket', 'Pack aventura i relax']],
  // Las mismas fotos, pensadas para otros eventos
  parque: [2, 150, ['Día en el parque de diversiones', 'A day at the theme park', 'Um dia no parque de diversões', 'Une journée au parc d’attractions', 'Una giornata al parco divertimenti', 'Ein Tag im Freizeitpark', 'Een dag naar het pretpark', 'Un dia al parc d’atraccions']],
  cuarto: [3, 50, ['Almohadones para su cuarto', 'Cushions for their room', 'Almofadas para o quarto', 'Coussins pour sa chambre', 'Cuscini per la cameretta', 'Kissen fürs Kinderzimmer', 'Kussens voor de kamer', 'Coixins per a la seva habitació']],
  acolchado: [4, 80, ['Acolchado para su cama', 'Quilt for their bed', 'Edredom para a cama', 'Couette pour son lit', 'Trapunta per il lettino', 'Steppdecke fürs Bett', 'Dekbed voor het bed', 'Edredó per al seu llit']],
  kayak: [12, 120, ['Paseo en kayak en familia', 'Family kayak trip', 'Passeio de caiaque em família', 'Sortie kayak en famille', 'Gita in kayak in famiglia', 'Kajaktour mit der Familie', 'Kajaktocht met het gezin', 'Passeig en caiac en família']],
  vacaciones: [9, 400, ['Vacaciones en familia', 'Family holiday', 'Férias em família', 'Vacances en famille', 'Vacanze in famiglia', 'Familienurlaub', 'Gezinsvakantie', 'Vacances en família']],
  spaPadres: [6, 150, ['Día de spa para mamá y papá', 'Spa day for mom and dad', 'Dia de spa para mamãe e papai', 'Journée spa pour les parents', 'Giornata spa per mamma e papà', 'Wellnesstag für Mama und Papa', 'Spadag voor mama en papa', 'Dia d’spa per a la mama i el papa']],
  cafeNoches: [11, 70, ['Cafetera para las noches sin dormir', 'Espresso machine for sleepless nights', 'Máquina de café para as noites sem dormir', 'Machine à café pour les nuits blanches', 'Macchina del caffè per le notti in bianco', 'Kaffeemaschine für schlaflose Nächte', 'Koffiemachine voor slapeloze nachten', 'Cafetera per a les nits sense dormir']],
  viajeGrad: [7, 600, ['Viaje de graduación a París', 'Graduation trip to Paris', 'Viagem de formatura a Paris', 'Voyage de fin d’études à Paris', 'Viaggio di laurea a Parigi', 'Abschlussreise nach Paris', 'Afstudeerreis naar Parijs', 'Viatge de graduació a París']],
  picada: [1, 60, ['Picada navideña con vino', 'Christmas platter and wine', 'Tábua natalina com vinho', 'Plateau de Noël et vin', 'Tagliere natalizio con vino', 'Weihnachtsplatte mit Wein', 'Kerstplank met wijn', 'Taula de Nadal amb vi']],
};

// Qué regalos lleva cada tipo de evento (boda: los 12 del demo original, en el mismo orden)
const POR_TIPO = {
  boda: ['desayuno', 'universal', 'almohadones', 'cubrecama', 'sofa', 'spa', 'paris', 'cubiertos', 'escapada', 'copas', 'cafetera', 'aventura'],
  15: ['universal', 'paris', 'spa', 'aventura', 'almohadones', 'cubrecama'],
  cumple: ['desayuno', 'spa', 'escapada', 'aventura', 'copas', 'cafetera', 'universal', 'paris'],
  graduacion: ['viajeGrad', 'universal', 'cafetera', 'aventura', 'escapada', 'spa'],
  bautismo: ['parque', 'cuarto', 'acolchado', 'kayak', 'vacaciones'],
  comunion: ['parque', 'cuarto', 'acolchado', 'kayak', 'vacaciones'],
  infantil: ['parque', 'kayak', 'cuarto', 'acolchado'],
  babyshower: ['cuarto', 'acolchado', 'cafeNoches', 'spaPadres', 'vacaciones'],
  revelacion: ['cuarto', 'acolchado', 'cafeNoches', 'spaPadres', 'vacaciones'],
  navidad: ['picada', 'copas', 'cubiertos', 'cafetera', 'sofa', 'spa'],
};

const COL = { en: 1, pt: 2, fr: 3, it: 4, de: 5, nl: 6, ca: 7 };

// precio(usd) → texto con la moneda del visitante; foto(n) → ruta de la foto
export function regalosDemo(tipo, idioma, { precio, foto }) {
  const col = COL[idioma] || 0;
  return (POR_TIPO[tipo] || POR_TIPO.boda).map((k) => {
    const [n, usd, nombres] = R[k];
    return { id: `demo-${k}`, nombre: nombres[col], precio: precio(usd), foto: foto(n) };
  });
}
