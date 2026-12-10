-- README (ronda 169): «me gusta» de las canciones sugeridas. Cada invitado (su código de invitado o un id de su navegador)
-- vota una vez cada canción. La canción es la clave «artista|título» normalizada (las sugerencias siguen en respuestas, tipo cancion).
CREATE TABLE IF NOT EXISTS canciones_votos (
  evento_id TEXT NOT NULL,
  clave     TEXT NOT NULL,
  votante   TEXT NOT NULL,
  creado    TEXT NOT NULL,
  PRIMARY KEY (evento_id, clave, votante)
);
