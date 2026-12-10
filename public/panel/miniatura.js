// Miniatura para compartir el link (WhatsApp, Facebook…): 1200 × 630.
// Se arma en el navegador del cliente con un canvas y se sube como JPG,
// así el servidor no tiene que dibujar nada.
//   · con foto y "imagen sola": la foto recortada en su punto de interés
//   · con foto y "imagen y nombres": la foto con un degradé y los nombres
//   · sin ninguna foto: el fondo del diseño con los nombres

const ANCHO = 1200, ALTO = 630;

function cargar(src) {
  return new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
}

function cubrir(ctx, img, pos = '50% 50%') {
  const [px, py] = pos.split(' ').map((x) => parseFloat(x) / 100);
  const escala = Math.max(ANCHO / img.width, ALTO / img.height);
  const w = img.width * escala, h = img.height * escala;
  ctx.drawImage(img, (ANCHO - w) * (isNaN(px) ? 0.5 : px), (ALTO - h) * (isNaN(py) ? 0.5 : py), w, h);
}

// README (ronda 149): el tamaño se mide con el dibujo real de las letras (no con el ancho de avance): las tipografías
// con trazos largos (Dantina, Amsterdam…) quedaban enormes, salían del cuadro y pisaban la fecha
function medir(ctx, texto) {
  const m = ctx.measureText(texto);
  const ancho = (m.actualBoundingBoxLeft || 0) + (m.actualBoundingBoxRight || m.width);
  return { ancho: Math.max(ancho, m.width), corrida: ((m.actualBoundingBoxLeft || 0) - (m.actualBoundingBoxRight || m.width)) / 2, arriba: m.actualBoundingBoxAscent || 0, abajo: m.actualBoundingBoxDescent || 0 };
}
function textoQueEntre(ctx, texto, fuente, tam, maxAncho, maxAlto) {
  let t = tam, d;
  for (;;) { ctx.font = `${t}px ${fuente}`; d = medir(ctx, texto); if ((d.ancho <= maxAncho && d.arriba + d.abajo <= maxAlto) || t <= 30) return d; t -= 4; }
}

export async function armarMiniatura({ foto, pos, nombres, fecha, conTexto, estilo = {} }) {
  const fTit = `"${estilo.fuenteTitulos || 'Great Vibes'}"`, fTxt = `"${estilo.fuenteTexto || 'Jost'}"`;
  await Promise.all([document.fonts.load(`120px ${fTit}`, nombres), document.fonts.load(`34px ${fTxt}`)]).catch(() => {});
  const c = document.createElement('canvas');
  c.width = ANCHO; c.height = ALTO;
  const ctx = c.getContext('2d');
  const sinFoto = !foto;
  const conNombres = conTexto || sinFoto;
  // README (ronda 149): modelos oscuros (Black, Corporativo, Marino…): fondo oscuro con velo negro y letras claras
  const oscuro = !!estilo.oscuro;

  if (foto) cubrir(ctx, await cargar(foto), pos);
  else {
    ctx.fillStyle = estilo.colorFondo || '#86a388';
    ctx.fillRect(0, 0, ANCHO, ALTO);
    if (estilo.fondo) { try { cubrir(ctx, await cargar(estilo.fondo)); } catch { /* sin fondo */ } }
    ctx.fillStyle = oscuro ? 'rgba(0,0,0,.45)' : 'rgba(255,255,255,.55)';
    ctx.fillRect(0, 0, ANCHO, ALTO);
  }

  if (conNombres) {
    if (!sinFoto) {
      const g = ctx.createLinearGradient(0, ALTO * 0.35, 0, ALTO);
      g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.6)');
      ctx.fillStyle = g; ctx.fillRect(0, 0, ANCHO, ALTO);
    }
    const color = sinFoto ? (estilo.colorNombres || estilo.colorTitulos || '#a78977') : '#fff';
    ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic';
    ctx.fillStyle = color;
    ctx.shadowColor = sinFoto ? 'transparent' : 'rgba(0,0,0,.35)'; ctx.shadowBlur = 12;
    const d = textoQueEntre(ctx, nombres, fTit, 140, ANCHO - 160, sinFoto ? 230 : 190);
    const hFecha = fecha ? 34 : 0, aire = fecha ? 40 : 0;
    // El bloque (nombres + fecha) centrado; con foto, abajo
    const alto = d.arriba + d.abajo + aire + hFecha;
    const arriba = sinFoto ? (ALTO - alto) / 2 : ALTO - 60 - alto;
    const yNombres = arriba + d.arriba;
    ctx.fillText(nombres, ANCHO / 2 + (d.corrida || 0), yNombres); // centrado según el dibujo real
    if (fecha) {
      ctx.font = `500 34px ${fTxt}`;
      if ('letterSpacing' in ctx) ctx.letterSpacing = '6px';
      ctx.fillText(fecha, ANCHO / 2, yNombres + d.abajo + aire + 28);
    }
  }
  return new Promise((ok) => c.toBlob(ok, 'image/jpeg', 0.85));
}

// Achica una foto antes de subirla (más rápido para el cliente y para los invitados)
// README (ronda 146): con `alfa` (logos) un PNG o WebP conserva el fondo transparente, sin importar cómo se llame el archivo
export async function achicarFoto(archivo, lado = 1800, alfa = false) {
  if (!/^image\/(jpeg|png|webp)$/.test(archivo.type)) throw new Error('Formato no permitido');
  const bmp = await createImageBitmap(archivo);
  const escala = Math.min(1, lado / Math.max(bmp.width, bmp.height));
  // README (ronda 64): una foto ya chica y liviana se sube tal cual; si no, se achica y se recomprime
  if (escala === 1 && archivo.size < 300 * 1024 && archivo.type !== 'image/png') return archivo;
  if (alfa && escala === 1 && archivo.type !== 'image/jpeg' && archivo.size < 1.5 * 1024 * 1024) return archivo;
  // README (ronda 168): achicar de a mitades y con suavizado alto. De un salto (de 4000 a 1000 px) el navegador saltea
  // píxeles y la foto queda dentada y con ruido; Chrome además suaviza en «low» si no se le pide otra cosa.
  const W = Math.round(bmp.width * escala), H = Math.round(bmp.height * escala);
  let fuente = bmp, w = bmp.width, h = bmp.height;
  while (w / 2 >= W * 1.5) {
    const m = document.createElement('canvas'); m.width = Math.round(w / 2); m.height = Math.round(h / 2);
    const mx = m.getContext('2d'); mx.imageSmoothingEnabled = true; mx.imageSmoothingQuality = 'high'; mx.drawImage(fuente, 0, 0, m.width, m.height);
    fuente = m; w = m.width; h = m.height;
  }
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const cx = c.getContext('2d'); cx.imageSmoothingEnabled = true; cx.imageSmoothingQuality = 'high'; cx.drawImage(fuente, 0, 0, W, H);
  const tipo = archivo.type !== 'image/jpeg' && (alfa || (archivo.type === 'image/png' && /logo/i.test(archivo.name))) ? 'image/png' : 'image/jpeg';
  return new Promise((ok) => c.toBlob((b) => ok(new File([b], archivo.name.replace(/\.\w+$/, tipo === 'image/png' ? '.png' : '.jpg'), { type: tipo })), tipo, 0.85));
}
