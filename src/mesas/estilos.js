// README (ronda 172) · Organizador de mesas (producto independiente): paletas y tipografías de la página «Busca tu mesa» y
// del pase de entrada. Solo para este producto: las invitaciones siguen con su página de siempre (src/componentes/mesa.js).
// Cada paleta trae los colores de todo: fondo, textos, línea y botones, las tarjetas de resultado y el ícono.
export const PALETAS = {
  blanco: { nombre: 'Blanco', fondo: '#ffffff', texto: '#212529', suave: '#6c757d', acento: '#212529', tarjeta: '#ffffff', borde: '#dee2e6', boton: '#212529', textoBoton: '#ffffff', oscura: false },
  negro: { nombre: 'Negro', fondo: '#111112', texto: '#f4f1ea', suave: '#b5b0a6', acento: '#d6b35e', tarjeta: '#1b1b1d', borde: '#3b3a37', boton: '#d6b35e', textoBoton: '#111112', oscura: true },
  marfil: { nombre: 'Marfil y dorado', fondo: '#faf6ee', texto: '#3d3426', suave: '#8a7b62', acento: '#b08d48', tarjeta: '#fffdf8', borde: '#e6d8bc', boton: '#b08d48', textoBoton: '#ffffff', oscura: false },
  rosa: { nombre: 'Rosa empolvado', fondo: '#f8eded', texto: '#5a3b3f', suave: '#9c7b7f', acento: '#c27c86', tarjeta: '#fffafa', borde: '#ebd0d4', boton: '#c27c86', textoBoton: '#ffffff', oscura: false },
  salvia: { nombre: 'Verde salvia', fondo: '#eef2ec', texto: '#2f3d33', suave: '#6b7a6e', acento: '#6f8f72', tarjeta: '#fbfcfa', borde: '#d0dccf', boton: '#5f7f62', textoBoton: '#ffffff', oscura: false },
  noche: { nombre: 'Azul noche', fondo: '#0f1e33', texto: '#eef2f8', suave: '#a9b6c9', acento: '#c9a96e', tarjeta: '#16294a', borde: '#2b4067', boton: '#c9a96e', textoBoton: '#0f1e33', oscura: true },
  terracota: { nombre: 'Terracota', fondo: '#f6ece4', texto: '#4a2c22', suave: '#8f6a5c', acento: '#c0674a', tarjeta: '#fffaf6', borde: '#e6cfc2', boton: '#b85f43', textoBoton: '#ffffff', oscura: false },
  lavanda: { nombre: 'Lavanda', fondo: '#f1eef8', texto: '#3b3350', suave: '#7d7593', acento: '#8b78c2', tarjeta: '#fcfbff', borde: '#ddd6ee', boton: '#7c69b5', textoBoton: '#ffffff', oscura: false },
};
export const paletaDe = (id) => PALETAS[id] || PALETAS.blanco;

// Tipografías para el nombre del evento (todas en /comun/fonts/catalogo, sin cargar nada de Google)
export const FUENTES = [
  { id: 'Abril Fatface', nombre: 'Abril Fatface (la de siempre)', tam: 2.1 },
  { id: 'Great Vibes', nombre: 'Great Vibes', tam: 2.6 },
  { id: 'Cinzel Decorative', nombre: 'Cinzel Decorative', tam: 1.9 },
  { id: 'Playfair Display', nombre: 'Playfair Display', tam: 2.1 },
  { id: 'Bodoni Moda', nombre: 'Bodoni Moda', tam: 2.1 },
  { id: 'Parisienne', nombre: 'Parisienne', tam: 2.5 },
  { id: 'Allura', nombre: 'Allura', tam: 2.7 },
  { id: 'Josefin Sans', nombre: 'Josefin Sans', tam: 2 },
  { id: 'Montserrat', nombre: 'Montserrat', tam: 1.8 },
  { id: 'Poppins', nombre: 'Poppins', tam: 1.8 },
];
export const fuenteDe = (id) => FUENTES.find((f) => f.id === id) || FUENTES[0];

// Tipos de evento (solo cambia el texto chico de arriba, que el cliente puede reemplazar)
export const TIPOS = [['boda', 'Boda'], ['15', 'Fiesta de 15'], ['cumple', 'Cumpleaños'], ['bautismo', 'Bautismo'], ['comunion', 'Comunión'],
  ['graduacion', 'Graduación'], ['infantil', 'Cumpleaños infantil'], ['babyshower', 'Baby shower'], ['navidad', 'Navidad'], // README (ronda 185): todos los eventos de la web
  ['empresarial', 'Evento empresarial'], ['otro', 'Otro']];
