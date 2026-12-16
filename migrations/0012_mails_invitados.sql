-- README (ronda 181): mails a los invitados con Amazon SES (preparado, sin publicar todavía)
--   · invitados.email: el mail de cada invitado (lista de invitados)
--   · envios: la cola. Una fila por mail (invitado o mail suelto, tipo de mail). La tarea de cada minuto manda de a lotes.
--   · mail_bajas: mails que se dieron de baja, rebotaron o marcaron como spam: nunca se les vuelve a escribir.
ALTER TABLE invitados ADD COLUMN email TEXT;

CREATE TABLE IF NOT EXISTS envios (
  id         TEXT PRIMARY KEY,
  evento_id  TEXT NOT NULL,
  tipo       TEXT NOT NULL,             -- invitacion | recordatorio | gracias | album
  codigo     TEXT,                      -- código del invitado (con lista); vacío = mail suelto (mismo link para todos)
  nombre     TEXT,
  email      TEXT NOT NULL,
  estado     TEXT NOT NULL DEFAULT 'pendiente', -- pendiente | enviado | error | baja | rebote | queja
  intentos   INTEGER NOT NULL DEFAULT 0,
  error      TEXT,
  mensaje_id TEXT,                      -- MessageId de SES (para cruzar los rebotes)
  creado     TEXT NOT NULL,
  enviado    TEXT
);
CREATE INDEX IF NOT EXISTS envios_cola ON envios (estado, creado);
CREATE INDEX IF NOT EXISTS envios_evento ON envios (evento_id, tipo);
CREATE INDEX IF NOT EXISTS envios_mensaje ON envios (mensaje_id);

CREATE TABLE IF NOT EXISTS mail_bajas (
  email   TEXT PRIMARY KEY,
  motivo  TEXT NOT NULL,                -- baja | rebote | queja
  evento_id TEXT,
  creado  TEXT NOT NULL
);
