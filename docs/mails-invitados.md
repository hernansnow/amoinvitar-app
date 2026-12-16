# Mails a los invitados con Amazon SES (ronda 181 · preparado, sin publicar)

Rama `claude/mails-ses` (sale de `claude/login-tienda`). **No está publicada**: hasta activarla, todo sigue igual.

## Qué hace
- **Panel → Administración → Enviar → «Enviar por email»** (solo con `MAILS_INVITADOS = "1"`).
  - Con lista de invitados: invitación (a quienes tienen email y todavía no la recibieron), recordatorio (solo a quienes no
    respondieron), agradecimiento y link del álbum (a quienes confirmaron). Cada uno con su link personal y su PIN.
  - Sin lista (mismo link para todos): la invitación a los mails que pega el anfitrión (hasta 1.000 por vez).
  - Mensaje propio opcional por tipo de mail (`datos.admin.textosMail`).
- **Email de cada invitado**: campo en «Cargar/Editar invitado», columna «email/correo/mail» en la planilla y EMAIL del .vcf
  (`invitados.email`).
- **Cola** (`envios`): la tarea de cada minuto manda de a 50 (`procesarEnvios` en `src/envios.js`); reintenta hasta 5 veces;
  si SES pide frenar, sigue el minuto siguiente. Marca `invitados.enviado` / `recordado` (los estados del panel).
- **Remitente**: «Ana & Juan» <invitaciones@envios.amoinvitar.com>; la respuesta va al titular de la invitación.
- **Marca blanca**: con Studio, el mail lleva el logo y el color del profesional y nada de Amo Invitar!; sin marca blanca, una
  línea chica «Enviado con Amo Invitar!». Links en el dominio propio si tiene.
- **Idioma**: el de la invitación (es, en, pt, pt-pt, fr, it, de, nl, ca), en `src/lib/mail-invitados.js`.
- **Bajas** (`mail_bajas`): link «No recibir más mails de esta invitación» + baja en un clic de Gmail/Yahoo (List-Unsubscribe).
  Los rebotes permanentes y las quejas de spam que avisa Amazon también pasan a bajas: nunca se les vuelve a escribir.
- Sin claves de SES (la compu), los mails se ven en la consola y en `/__mails`; `/__envios` corre la cola.

## Para activarlo (en este orden)
1. **Cuenta de AWS** (con tarjeta; sin costo fijo, ~0,10 USD cada 1.000 mails). Región **Irlanda (eu-west-1)**.
2. **SES → Identities → Create identity → Domain**: `envios.amoinvitar.com`, con DKIM fácil (Easy DKIM, RSA 2048) y
   «Custom MAIL FROM» `rebotes.envios.amoinvitar.com`. Copiar los registros DNS (3 CNAME de DKIM, MX y TXT del MAIL FROM) en
   Cloudflare (zona amoinvitar.com, **sin proxy**, nube gris). Sumar un DMARC: `_dmarc.envios` TXT `v=DMARC1; p=none;`.
3. **Configuration set** `invitados` → Event destinations → SNS: tipos **Bounce** y **Complaint** → tema nuevo
   (`ses-invitados`). En SNS, suscripción **HTTPS** a `https://amoinvitar.com/api/ses/avisos?k=<clave larga>`: la confirma sola.
4. **Salir del modo de prueba** (SES → Account dashboard → Request production access). Texto sugerido: «Transactional emails
   for a digital invitation platform: event hosts send invitations, reminders and thank-you notes to the guests on their own
   guest list. Each email has a one-click unsubscribe link; bounces and complaints are handled automatically through SNS and
   those addresses are never emailed again. Expected volume: up to 50,000 emails per month.»
5. **IAM → usuario** `amoinvitar-ses` con permiso solo para `ses:SendEmail` → Access key.
6. **Secretos** (los carga el dueño): `npx wrangler secret put SES_KEY_ID`, `SES_SECRET`, `SES_AVISOS_CLAVE` (la clave del
   paso 3) y, si se quiere validar el tema, la variable `SES_TOPIC` (ARN del tema SNS).
7. **Migración**: `npx wrangler d1 migrations apply amoinvitar --remote` (0012: `invitados.email`, `envios`, `mail_bajas`).
   **Antes de publicar el código**: guardar la lista de invitados usa la columna nueva.
8. Unir la rama a `claude/login-tienda`, poner `"MAILS_INVITADOS": "1"` en `wrangler.jsonc` y publicar.

## Topes y cuidados
- Solo invitaciones publicadas y pagas (Basic, Premium, Deluxe). Hasta 3.000 mails por tipo y por invitación.
- No se repite un mail del mismo tipo a la misma dirección (salvo `repetir`).
- Conviene mirar en SES la tasa de rebotes (< 2 %) y de quejas (< 0,1 %) las primeras semanas.

Código: `src/lib/ses.js` (firma SigV4 propia, probada contra aws4fetch), `src/lib/mail-invitados.js`, `src/envios.js`,
`ayudasEnvios` y la acción `envios` en `src/index.js`, `tarjetaMail` en `public/panel/admin.js`.
