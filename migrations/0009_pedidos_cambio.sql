-- README (ronda 162): pedidos de cambio de lo que queda fijo al publicar (link, nombres, fechas): el cliente lo pide desde el
-- panel con el motivo, el equipo lo aplica o lo rechaza desde la consola (/admin, pestaña «Pedidos de cambio»)
CREATE TABLE IF NOT EXISTS pedidos_cambio (
  id         TEXT PRIMARY KEY,
  evento_id  TEXT NOT NULL,
  email      TEXT,                          -- quien lo pidió (para avisarle)
  datos      TEXT NOT NULL,                 -- JSON { campo: { de, a } }
  motivo     TEXT,
  estado     TEXT NOT NULL DEFAULT 'abierto', -- abierto | aplicado | rechazado | reemplazado
  nota       TEXT,                          -- lo que contesta el equipo (se ve en el panel y en el mail)
  creado     TEXT NOT NULL,
  resuelto   TEXT
);
CREATE INDEX IF NOT EXISTS pedidos_cambio_evento ON pedidos_cambio (evento_id);
CREATE INDEX IF NOT EXISTS pedidos_cambio_estado ON pedidos_cambio (estado);
-- Links que tuvo una invitación publicada antes de cambiarlo: siguen llevando a la invitación (301) y nadie más los usa
CREATE TABLE IF NOT EXISTS links_viejos (
  ruta       TEXT PRIMARY KEY,              -- '/juana-y-pedro' o '/boda/juana-y-pedro'
  evento_id  TEXT NOT NULL,
  creado     TEXT NOT NULL
);
