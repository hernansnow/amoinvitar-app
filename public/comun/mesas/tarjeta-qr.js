// README (ronda 185): la tarjeta de «Busca tu mesa» (imagen 1200 × 1800 con el diseño y el QR). La usan el organizador de mesas
// y la pestaña Mesas de las invitaciones. Necesita window.qrcode (qrcode-generator).
export async function dibujarTarjetaQR({ estilo = {}, paletas, fuentes, titulo, subtitulo = '', fecha = '', link, tr }) {
  const m = { estilo }, p = paletas[estilo.paleta] || paletas.blanco, fuente = (fuentes.find((f) => f.id === estilo.fuente) || fuentes[0]);
  const titulo_ = titulo;
  const W = 1200, H = 1800;
  const cv = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const c = cv.getContext('2d');
  try { await Promise.all([document.fonts.load(`80px "${fuente.id}"`), document.fonts.load('600 40px Jost'), document.fonts.load('400 40px Jost')]); } catch { /* sigue con lo que haya */ }
  c.fillStyle = p.fondo; c.fillRect(0, 0, W, H);
  c.strokeStyle = p.borde; c.lineWidth = 4; c.strokeRect(46, 46, W - 92, H - 92);
  c.strokeStyle = p.acento; c.lineWidth = 2; c.strokeRect(62, 62, W - 124, H - 124);
  c.textAlign = 'center'; c.textBaseline = 'alphabetic';
  let y = 170;
  // Foto (redonda) o, sin foto, el dibujo de la mesa
  if (m.estilo?.foto) {
    try {
      const img = await new Promise((ok, mal) => { const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => ok(i); i.onerror = mal; i.src = m.estilo.foto; });
      const r = 150, cx = W / 2, cy = y + r;
      const [px, py] = (m.estilo.fotoPos || '50% 50%').split(' ').map((x) => (parseFloat(x) || 50) / 100), z = Number(m.estilo.fotoZoom) || 1;
      const lado = Math.min(img.width, img.height) / z, sx = (img.width - lado) * px, sy = (img.height - lado) * py;
      c.save(); c.beginPath(); c.arc(cx, cy, r, 0, Math.PI * 2); c.clip(); c.drawImage(img, sx, sy, lado, lado, cx - r, cy - r, r * 2, r * 2); c.restore();
      c.strokeStyle = p.tarjeta; c.lineWidth = 8; c.beginPath(); c.arc(cx, cy, r + 2, 0, Math.PI * 2); c.stroke();
      y += r * 2 + 70;
    } catch { y += 20; }
  } else {
    const cx = W / 2, cy = y + 90;
    c.strokeStyle = p.texto; c.lineWidth = 4;
    for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; c.save(); c.translate(cx + Math.cos(a) * 92, cy + Math.sin(a) * 92); c.rotate(a + Math.PI / 2); c.beginPath(); c.roundRect(-18, -12, 36, 24, 8); c.stroke(); c.restore(); }
    c.fillStyle = p.tarjeta; c.beginPath(); c.arc(cx, cy, 62, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = p.acento; c.font = '600 54px Jost'; c.fillText('♥', cx, cy + 18);
    y += 230;
  }
  const sub = subtitulo;
  if (sub) { c.fillStyle = p.suave; c.font = '600 40px Jost'; c.fillText(sub.toUpperCase(), W / 2, y); y += 40; }
  // Nombres con la tipografía elegida (se achica si no entra)
  let tam = Math.round(fuente.tam * 52);
  c.fillStyle = p.texto;
  do { c.font = `${tam}px "${fuente.id}"`; tam -= 4; } while (c.measureText(titulo_).width > W - 220 && tam > 40);
  y += tam + 20; c.fillText(titulo_, W / 2, y);
  if (fecha) { y += 70; c.fillStyle = p.suave; c.font = '400 42px Jost'; c.fillText(fecha, W / 2, y); }
  y += 110;
  c.fillStyle = p.texto; c.font = '700 58px Jost';
  const titBusca = tr('BUSCA TU MESA');
  c.save(); c.letterSpacing = '8px'; c.fillText(titBusca, W / 2, y); c.restore();
  y += 30; c.strokeStyle = p.acento; c.lineWidth = 3; c.beginPath(); c.moveTo(W / 2 - 180, y); c.lineTo(W / 2 + 180, y); c.stroke();
  // QR (oscuro sobre blanco, con aire)
  y += 50;
  const lado = 560, qx = (W - lado) / 2;
  c.fillStyle = '#ffffff'; c.beginPath(); c.roundRect(qx - 26, y - 26, lado + 52, lado + 52, 36); c.fill();
  c.strokeStyle = p.borde; c.lineWidth = 3; c.stroke();
  const q = window.qrcode(0, 'M'); q.addData(link); q.make();
  const n = q.getModuleCount(), cel = lado / n;
  c.fillStyle = '#1f2421';
  for (let yy = 0; yy < n; yy++) for (let xx = 0; xx < n; xx++) if (q.isDark(yy, xx)) c.fillRect(qx + xx * cel, y + yy * cel, Math.ceil(cel), Math.ceil(cel));
  y += lado + 100;
  c.fillStyle = p.texto; c.font = '400 40px Jost';
  c.fillText(tr('Escanea el código con la cámara del celular'), W / 2, y);
  y += 54; c.fillStyle = p.suave; c.font = '400 32px Jost';
  c.fillText(link.replace(/^https?:\/\//, ''), W / 2, y);
  return cv;
}
