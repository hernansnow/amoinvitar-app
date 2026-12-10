// README (ronda 169): funciones nuevas que primero se prueban en algunas invitaciones (las del dueño) antes de abrirlas a todas.
// Para abrir una a todas: TODAS.add('<nombre>'). Las demos la muestran con ?prueba-<nombre>=1 mientras esté en prueba.
const EN_PRUEBA = {
  canciones: ['ev_46fc14a3ee'], // Laura & Pablo (Love Story): buscador de canciones, votos y «Las más pedidas»
};
const TODAS = new Set();
export const enPrueba = (eventoId, que) => TODAS.has(que) || (EN_PRUEBA[que] || []).includes(eventoId);
