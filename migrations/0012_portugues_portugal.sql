-- README (ronda 180): portugués de Portugal («pt-pt») separado del de Brasil («pt»).
-- Las invitaciones que ya estaban en portugués pasan a la variante correcta según su país:
--   · Idioma principal: Portugal si el evento es en Portugal (zona horaria), si se eligió la bandera de Portugal o, sin zona,
--     si se creó desde Portugal. El resto sigue en portugués de Brasil.
--   · Idioma adicional: Portugal si se eligió la bandera de Portugal o, sin bandera elegida, si el evento es en Europa.
--     Sus traducciones y su bandera pasan a la clave «pt-pt».

UPDATE eventos SET datos = json_set(datos, '$.variante', 'pt-pt')
WHERE json_extract(datos, '$.variante') = 'pt' AND (
  json_extract(datos, '$.zonaHoraria') IN ('Europe/Lisbon', 'Atlantic/Azores', 'Atlantic/Madeira')
  OR json_extract(datos, '$.idiomas.banderas.pt') = 'pt'
  OR (json_extract(datos, '$.zonaHoraria') IS NULL AND json_extract(datos, '$.paisAlta') = 'PT'));

UPDATE eventos SET datos = json_set(datos,
  '$.idiomas.l2', 'pt-pt',
  '$.traducciones."pt-pt"', json(coalesce(json_extract(datos, '$.traducciones.pt'), '{}')),
  '$.idiomas.banderas."pt-pt"', 'pt')
WHERE json_extract(datos, '$.idiomas.l2') = 'pt' AND (
  json_extract(datos, '$.idiomas.banderas.pt') = 'pt'
  OR (json_extract(datos, '$.idiomas.banderas.pt') IS NULL AND (
    json_extract(datos, '$.zonaHoraria') LIKE 'Europe/%' OR json_extract(datos, '$.zonaHoraria') IN ('Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Canary')
    OR (json_extract(datos, '$.zonaHoraria') IS NULL AND json_extract(datos, '$.paisAlta') IN ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','GB','CH','AD')))));

UPDATE eventos SET datos = json_set(datos,
  '$.idiomas.l3', 'pt-pt',
  '$.traducciones."pt-pt"', json(coalesce(json_extract(datos, '$.traducciones.pt'), '{}')),
  '$.idiomas.banderas."pt-pt"', 'pt')
WHERE json_extract(datos, '$.idiomas.l3') = 'pt' AND (
  json_extract(datos, '$.idiomas.banderas.pt') = 'pt'
  OR (json_extract(datos, '$.idiomas.banderas.pt') IS NULL AND (
    json_extract(datos, '$.zonaHoraria') LIKE 'Europe/%' OR json_extract(datos, '$.zonaHoraria') IN ('Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Canary')
    OR (json_extract(datos, '$.zonaHoraria') IS NULL AND json_extract(datos, '$.paisAlta') IN ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','GB','CH','AD')))));

UPDATE eventos SET datos = json_set(datos,
  '$.idiomas.l4', 'pt-pt',
  '$.traducciones."pt-pt"', json(coalesce(json_extract(datos, '$.traducciones.pt'), '{}')),
  '$.idiomas.banderas."pt-pt"', 'pt')
WHERE json_extract(datos, '$.idiomas.l4') = 'pt' AND (
  json_extract(datos, '$.idiomas.banderas.pt') = 'pt'
  OR (json_extract(datos, '$.idiomas.banderas.pt') IS NULL AND (
    json_extract(datos, '$.zonaHoraria') LIKE 'Europe/%' OR json_extract(datos, '$.zonaHoraria') IN ('Atlantic/Azores', 'Atlantic/Madeira', 'Atlantic/Canary')
    OR (json_extract(datos, '$.zonaHoraria') IS NULL AND json_extract(datos, '$.paisAlta') IN ('AT','BE','BG','HR','CY','CZ','DK','EE','FI','FR','DE','GR','HU','IE','IT','LV','LT','LU','MT','NL','PL','PT','RO','SK','SI','ES','SE','GB','CH','AD')))));
