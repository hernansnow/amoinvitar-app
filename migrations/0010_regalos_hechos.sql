-- README (ronda 166): «Ya hice mi regalo» de la lista simbólica. El invitado avisa (nombre, mensaje y email opcional) y los
-- anfitriones lo ven en el panel (Administración → Regalos) y pueden responderle. También cuenta cuántas veces se regaló cada
-- uno (o lo marca «Regalado» si es de un solo uso).
CREATE TABLE IF NOT EXISTS regalos_hechos (
  id         TEXT PRIMARY KEY,
  evento_id  TEXT NOT NULL,
  regalo     TEXT NOT NULL,                 -- id del regalo de la lista (o 'aporte')
  nombre     TEXT NOT NULL,
  mensaje    TEXT,
  email      TEXT,
  inv        TEXT,                          -- código del invitado (link personal), si lo tiene
  respuesta  TEXT,                          -- lo que contestaron los anfitriones
  respondido TEXT,
  creado     TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS regalos_hechos_evento ON regalos_hechos (evento_id);
