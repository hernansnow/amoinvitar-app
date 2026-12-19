# Estado del sistema y novedades (para seguir trabajando)

Resumen para quien siga con el proyecto (por ejemplo, cambios de diseño). Actualizado al 15/11/2026, ronda 86.
Ver también `CLAUDE.md` (reglas y mapa), `README.md` (carpetas y cómo probar) y el resto de `docs/`.

## 1. Qué está publicado

- `amoinvitar.com` lo sirve el Worker `amoinvitar-app` (este repo). Rama de trabajo: `claude/login-tienda`, ya subida y
  publicada con `npx wrangler deploy` en cada ronda. Todo lo de este documento está **en producción**.
- Hostinger ya no sirve la web. Las invitaciones viejas de clientes siguen online desde R2 (no tocarlas).
- Albunear (otro Worker y otro repo) está conectado por service binding: ver `docs/albunear.md` y el `CLAUDE.md`
  del repo de Albunear.
- Después de cada publicación hay que **purgar la caché de Cloudflare** (lo hace el dueño): las invitaciones
  armadas, los js/css del panel (sin versión en la URL) y las páginas del sitio quedan en caché.

## 2. Reglas de trabajo (las que pidió el dueño)

- Respuestas al dueño en español rioplatense (vos). Textos para clientes en español neutro (tú/ustedes), y en los mails,
  impersonal.
- Comentarios en español con `README (ronda N)`; commits en español, describiendo lo que cambia para el usuario.
- **Nunca** pedir claves ni tokens por el chat. Los secretos los carga el dueño con `npx wrangler secret put …`.
- No poner mails personales en el código. El de avisos es `hola@amoinvitar.com`.
- No tocar en `hernansnow/amoinvitar-v2.0`: invitaciones de clientes, `+++TEST`, `++base-alternativa`, `panel/` ni
  testimonios.
- Todo cambio de textos va **en todos los idiomas** (panel: en, pt, fr, it, de, nl; invitaciones: es y variantes, en,
  pt, fr, it, de, nl, ca; mails nuevos: es, en, pt, fr, it, de, nl).
- Probar en la compu antes de publicar (ver §5). Reiniciar el servidor local sin `pkill -f`:
  `ps -eo pid,args | awk '/node scripts\/servidor-local/ && !/awk/ {print $1}' | xargs -r kill; (ADMINS=jefe@ejemplo.com nohup npm run local > srv.log 2>&1 &)`

## 3. Cómo están armadas las cosas (lo que más se toca en diseño)

### Modelos de invitación (`public/modelos/<modelo>/`)
- `modelo.json`: eventos, planes (`paquetes.basic|premium|deluxe.secciones`), paleta y banderas del diseño
  (`videoPortada`, `sepiaPortada`, `ciudadPortada`, `sinBienvenida`…).
- Plantillas: `index.html` (Deluxe), `index-premium.html`, `index-basic.html` (también Gratis) y por evento
  `index-<evento>[-premium|-basic].html` (15, cumple, bautismo, comunion…).
- Atributos que lee el motor (`src/motor/render.js`):
  - `data-t="clave"` (texto de `src/textos`) y `data-t-html`;
  - `data-campo` / `data-campo-html` (dato del evento);
  - `data-si` / `data-no` (mostrar según un dato);
  - `data-seccion` (sección que se puede apagar);
  - `data-attr` (atributos);
  - `data-fecha` (fecha con formato);
  - `data-componente="…"` (bloques de `src/componentes/bloques.js`: sobre, galería, playlist, rsvp-form, canciones,
    album-qr…).
- Los datos que ve la plantilla los arma `src/motor/datos.js` (`armarVista`).
- Diseño propio por cliente (colores, imágenes, a medida): `docs/diseno-propio.md`.
- Estilos comunes de las invitaciones:
  - `public/comun/css/modelo-comun.css`;
  - `modal.css` (ventanas, RSVP y pase de entrada);
  - `playlist.css`.

### Textos
- Invitaciones: `src/textos/index.js` (es y variantes) y `src/textos/idiomas/*.js`.
- Panel, Mi cuenta y Entrar: el español se escribe una vez en el JS/HTML y se traduce por texto exacto:
  1. `npm run panel:i18n` suma los nuevos a `scripts/sitio/i18n/js-fuente.json`.
  2. Se agrega la traducción con el mismo número en `js-<idioma>.json`.
  3. `npm run sitio` lo compila.
  - Ojo: los textos que empiezan con emoji o «·» no se extraen. Hay que separar el emoji en su propio `<span>`.
- Web por país: `scripts/sitio/` (`contenido.mjs`, `construir.mjs`, `i18n/<idioma>.json`), se genera con `npm run sitio`.
  Legales en `scripts/sitio/legales/` (una carpeta por idioma).

### Panel del cliente (`public/panel/`)
- `panel.js` (editor), `admin.js` (pestaña Administración), `panel.css`.
- El esquema de pasos y campos sale de `src/panel/esquemas.js`.

## 4. Novedades recientes (rondas 64 a 84)

### Fotos y panel
- Fotos achicadas a la medida de cada lugar.
- Zoom y reencuadre en todas las fotos y en la portada (una versión para el celular y otra para la computadora).
- Vista previa en la barra blanca y botón flotante en el celular.
- Lista de invitados en dos líneas cuando no entra.

### Agregar al calendario
- Las cuatro opciones siempre visibles, con íconos negros.
- Google abre la app en Android (como la página vieja).
- Apple usa `/api/agendar.ics`.

### Páginas de acceso, PIN y «Buscá tu mesa»
- Muestran «Acceso a la invitación», el tipo de evento en negrita («Boda de», «Fiesta de 15 de»…) y los nombres.
- Usan Abril Fatface y Jost en negro.
- La frase por idioma está en `src/textos/acceso-evento.js`.

### Administración
- **Llegadas y Mesas** cuentan solo confirmados y sus acompañantes.
  - Los que no van salen de las mesas.
  - Los que no respondieron cuentan como posibles hasta la fecha límite (o el día del evento) y después quedan en rojo.
- **Respuestas** muestra «Ingresos: N» en los que no respondieron: cuántas veces abrieron su link. No cuentan los
  dueños, quien tenga acceso al panel ni el administrador.
- **Canciones:**
  - los botones de Spotify son solo para Deluxe; en los otros planes se ven apagados, con un aviso;
  - «Actualizar la playlist de la invitación»;
  - «Pasar todas» con Spotlistr (TuneMyMusic queda como segunda opción).
- **Playlist de Spotify** en la invitación: se vuelve a leer sola, como mucho cada 30 minutos (`refrescarPlaylist` en
  `src/index.js`).

### Invitación (lo que ve el invitado)
- Si ya respondió, el botón dice «Cambiar mi respuesta».
- Si confirmó y el anfitrión activó el pase, la tarjeta con nombre, pases y mesa se vuelve su **pase**: al tocarla
  abre el QR (`public/comun/js/rsvp-pasos.js`).
- **Álbum QR:** la ventana ocupa casi toda la pantalla, el álbum se desplaza adentro y tiene una sola ✕ en una
  cabecera blanca (`.ai-modal-album` en `modal.js` y `modal.css`).
- **Mensaje de bienvenida:** el saludo que va en lugar de la historia.
  - Se edita en Panel → Portada, hasta 50 letras, sin título. Se ve solo con la Historia apagada (siempre en
    Gratis y Basic).
  - **Floral** no lleva saludo (`"sinBienvenida": true`).
  - Los modelos simples (Party, Civil, Compromiso, Pedida) no tienen historia ni saludo.

### Álbum QR gratis
Con plan Deluxe y la sección Álbum QR prendida, el botón «Activar álbum QR gratis» aparece en la página de gracias y
en el editor. Lleva a Administración → Álbum (`#album`).

### Para que terminen la compra (`src/borradores.js`)
1. **«Guardar mi invitación»** en el panel, para quien no tiene cuenta.
   - Deja su mail y, si quiere, marca recibir novedades (casilla sin marcar).
   - Le llega el link para volver.
   - Se guarda en `app_state['contacto:<id>']`.
2. **Recordatorios automáticos** (tarea diaria). Se prenden en Consola → Invitaciones: días y cupón.
   - El 1.º sale sin cupón; el 2.º con el cupón elegido.
   - Van en el idioma del cliente y con link de baja (`/baja`, firmado).
   - Las reglas para no insistir están en el código.
3. **Ayuda al volver:** quien vuelve al panel después de 2 días o más sin terminarla ve un aviso con WhatsApp.
4. **Consola → Invitaciones:**
   - «Último ingreso» del cliente;
   - el mail que dejó sin cuenta;
   - «✉ Mail» para escribirle a mano, con plantilla, prueba, cupón e historial.

- La **política de privacidad** explica los recordatorios y la casilla de novedades. A pedido del dueño, **no dice que el
  segundo trae cupón**, para que nadie espere el descuento: no agregarlo.

### Pagos, plan Gratis y lo que ven los invitados (rondas 85 y 86)
- **Los invitados ven solo lo pagado** (`recortarSinPagar` en `src/panel/esquemas.js`, aplicado en `publicada()` de
  `src/index.js`). En una invitación publicada, lo prendido después sin pagar se apaga en la copia que se muestra:
  secciones de un plan más alto, galería y cuenta regresiva en Gratis, idiomas adicionales, tarjetas, cambios de
  diseño y video. El dueño («Ver la invitación») ve todo, con el aviso «Lo agregado sin pagar solo lo ves tú» y un
  botón para pagar (`conAvisoDueno`). Lo pagado sale de `ev.paquete` y `ev.datos.extras`.
- **Gratis + complementos ya no pasa a Basic:** se cobra solo el complemento (`planNecesario`). Pasar a Gratis no
  apaga los complementos; los adicionales sueltos también se compran en Gratis.
- **Tope de Gratis: 35 personas confirmadas** (con acompañantes), con o sin lista de invitados (`topeConfirmaciones` y
  `rsvp` en `src/index.js`). La respuesta que pasaría el tope se rechaza («lleno»); los «no voy» siguen entrando.
  La lista de invitados de Gratis también tiene tope de 35 filas.
- **Una sola invitación Gratis activa por cliente** (`otraGratisActiva` en `src/rutas/tienda.js`). Cuenta como el
  mismo cliente:
  - el mismo mail (cuenta o pedido);
  - otra Gratis con los mismos nombres y la misma fecha (para que no alcance con usar otro mail).

  «Activa» quiere decir ya activada (paquete `gratis`), publicada o no, y sin vencer. Si ya tiene una, el panel le
  pide plan (`plan.otraGratis` + aviso) y la compra rechaza activarla gratis.
- **Panel → Administración:**
  - barra abajo con lo que falta pagar y el botón «Pagar» (`pintarBarraPago`);
  - sin activar, Enviar con los botones apagados y el aviso;
  - en Gratis, aviso de 35 confirmaciones en Enviar y Respuestas.
- **Avisos para subir de plan** (`.aviso-nivel` / `.ad-bloqueo-cinta`), con el color de cada plan: Basic verde, Premium
  violeta, Deluxe oro (fondo claro, texto y borde fuertes).
- **Complementos en el editor:** el interruptor dice «Agregar» y el precio va en verde a la derecha
  (`precioComplemento`); la Save The Date dice «desde» y el precio más bajo.
- La pestaña «Álbum de fotos» de Administración se llama **«Álbum QR»**. En el celular, la flecha para pasar de
  pestaña es negra con la flecha blanca.
- En local, los pagos se simulan (`DEV_FAKE_PAYMENTS`): un pedido «pagado» en la compu no es un regalo.

### Profesionales: tablero, panel de sus eventos, DEMO y créditos de complementos (ronda 87)
Detalle completo en `docs/empresas.md` §11. Resumen:
- **Tablero** (`public/empresa/index.html`): logo de Amo Invitar como en el panel, bandera de país/idioma antes de «Salir»
  (`window.AI_PAIS` de `selector-pais.js`), pestañas activas (el `el()` ahora escribe `aria-selected="true"`), celular en
  grilla sin desborde (tablas como tarjetas con `data-l`), «Nuevo evento» con dos nombres solo en bodas, Nombre de la
  marca desactivado si hay logo, color del pie y paleta del panel del cliente. Studio en negro y oro. Se traduce con
  `regional.js` (los textos del tablero entran en `npm run panel:i18n`).
- **Panel de eventos de empresa** (todo con `ev.empresaId` / `S.empresa`; los clientes directos no cambian): sin precios
  (`preciosExtras` vacío), video de portada sin costo, álbum QR solo con link propio, complementos con «Contactanos» si no
  hay crédito de complemento, Administración → Álbum QR con la propuesta de Albunear para profesionales.
- **Cliente final** (`S.empresa.cliente`): con el link `?k=` se ve como cliente aunque quien lo abra sea del equipo; no
  ve cambiar modelo, «Mis invitaciones», la pestaña Álbum QR ni lo apagado (secciones y complementos; vuelven solos si
  el profesional los prende); sin permiso, el botón solo guarda. Logo propio solo con Studio; el logo de la barra espera
  a saber de quién es el panel (`.marca.esperando`). El panel también se abre desde el dominio propio.
- **Studio** = marca blanca siempre (`marcaEfectiva`). **DEMO** y **créditos de complementos** en `app_state`
  `pro-extra:<empresaId>` (`src/pro/extras.js`), manejados desde /admin → Profesionales.
- Consola: pestaña «Cambios de diseño», pestañas activas, celular. Mail de aprobación Pro → «Ir a Mi panel» (/empresa/).
- Web: insignia «Regalo» (Save The Date y Álbum colaborativo QR) y el álbum en «Compara» después de Soporte prioritario.
- Hashtag de ejemplo con un nombre en eventos de una persona.
- **Ronda 88** (ver `docs/empresas.md` §12): tablero en la moneda del país y sin IVA fuera de la UE, DEMO que vuelve al
  nivel anterior, suspensión que bloquea paneles e invitaciones, cargador y «Powered by» en el panel del cliente,
  pie Pro con «Powered by», subir/bajar Studio desde /admin y el muestrario `/muestrario/<empresa>`.
- **Ronda 89** (ver `docs/empresas.md` §13): el link del cliente muestra la vista del cliente aunque entre el profesional
  o el admin, dominio Studio en links y miniatura, país por IP en paneles, cambiador de modelos Pro con «Solicitar» a
  medida, volver de a medida a catálogo, paleta violeta, barra verde fija en tablero y /admin, pase Studio de 12 meses,
  página `/diseno-a-medida`, menú Invitaciones nuevo y selector de país más fino.
- **Ronda 90** (ver `docs/empresas.md` §14): «Pagas al enviar a producción» y slideshow en Diseño a medida, Powered by
  centrado en el celular, los 5 corporativos viejos (Snow, AI Travel, Aquasalud, Liseth, Prave) como modelos de kit
  para «Diseño propio» y eventos empresariales sin sobre de apertura.
- **Ronda 91** (ver `docs/empresas.md` §14): modelo Corporativo general (reemplaza los 5 viejos), vista previa provisoria
- **Ronda 92** (ver `docs/empresas.md` §14b): entrega de la Save The Date a medida (tarjeta: imágenes que sube el admin en el panel; web: Diseño propio `<evento>std` en `/std/<evento>`), botón de envío en los paneles a medida, portada con foto/video en corporativo, título del relato opcional, bienvenida larga, foto en Instagram Wall/Álbum QR, título del cierre desactivado con logo.
- **Ronda 93** (ver `docs/empresas.md` §14c): enviado al equipo (a medida, corporativo, STD a medida, Cambios de diseño) el panel oculta los campos y muestra solo el estado (espera, aprobado, listo + WhatsApp); la consola puede volver a habilitar la edición.
- **Ronda 94** (ver `docs/empresas.md` §14d): ventana de bienvenida con música en los corporativos; imágenes nuevas del diseño propio a `img/`.
- **Ronda 95** (ver `docs/empresas.md` §14e): letra/color de los nombres por modelo en bloqueo, PIN, mesas y PDF; Recepción con logo; Administración con íconos; accesos con nombre y cargo; regalar Recuerdo; cobros adicionales con link de pago; «Ver como el cliente».
- **Ronda 96** (ver `docs/empresas.md` §14f): Buscá tu mesa arreglado, letras grandes ajustadas, Administración en dos filas, a medida abre todo menos la personalización, accesos desde la consola, caché de estáticos.
- **Ronda 97**: cuenta regresiva de las invitaciones hasta la ceremonia (si va aparte) o la fiesta, en la zona horaria que eligió el cliente: el motor manda el instante exacto (`INV.cuentaFin`, `msUTC` en `src/motor/datos.js`) y un script en la cabecera reescribe `INV.cuenta` en la hora del celular de quien mira, así todos los diseños (jQuery countdown, Graffiti, Travel) cuentan hasta el mismo momento. La fecha límite de confirmación nunca se cuenta en la invitación (solo cierra el botón); en el Resumen del panel queda solo la cuenta «Faltan para el evento» y el cierre va como aviso «Quedan N días para el cierre de la lista» (ronda 98: se quitó la segunda cuenta; los días se cuentan hasta las 23:59 de ese día en la zona del evento). El panel también usa la ceremonia y la zona del cliente.
- **Ronda 98**: (1) Álbum de Albunear solo con Deluxe **pagado** (`deluxePagada`: paquete `deluxe`, sin empresa): ni el administrador lo crea antes; el borrador que pide Deluxe ve «se crea y se vincula solo al publicar y pagar». Al publicar (y en la mejora a Deluxe de una publicada, y al abrir la pestaña si faltaba) `albumAutomatico` crea el Classic a nombre del dueño y lo vincula, salvo álbum propio o sección apagada. (2) Traducciones del panel: `tr(plantilla, datos)` en `panel.js`/`admin.js` para frases con datos («Recordar a {nombre}»); el extractor (`npm run panel:i18n`) toma frases con `{x}`, las cadenas dentro de `${…}`, textos de hasta 1500 caracteres, las opciones de Recuerdo (`RECUERDO` de `src/catalogo.js`) y la Recepción. Mensajes de WhatsApp por defecto, títulos `data-et` de la lista en el celular y ayudas en el idioma del panel. (3) PDF/Excel de respuestas, mesas, mensajes y canciones y el libro de mensajes en el idioma del panel (`idiomaPanel()` para fechas). (4) PIN, bloqueo, Buscá tu mesa y Recepción: idioma = selector (`?lang=`) → cookie `idioma` del panel → el de la invitación (`src/lib/idioma-pagina.js`), con selector arriba a la derecha; el PIN incorrecto conserva el idioma. Los textos sugeridos de las secciones (Instagram, álbum, canciones, regalos, hoteles, bus…) siguen en el idioma de la invitación, porque son los que ven los invitados.
- **Ronda 99**: tarjetas (Save The Date y agradecimiento) en el idioma de la invitación: `public/panel/tarjeta-i18n.js` (frases por evento, saludos, citas y textos fijos de los diseños; «Save the date» queda igual) y `varsTarjeta` en `panel.js` (meses y días con `Intl`); `rellenar` de `tarjeta.js` traduce el texto fijo con `vars.__tr`. Vista previa en el celular: botones con texto corto y recorte, sin salirse. «Plan:» traducido (Plan, Plano, Formule, Piano, Tarif, Pakket). En la web, todo producto de boda pide dos nombres (también la STD web). Civil, Compromiso y Pedida de mano traducidos. Pro «0» en la moneda del visitante (`data-precio="gratis"`). Pie con «Diseño a medida»; «Ideas y frases» solo en español (menú y pie: `data-solo-es`).
- **Ronda 100**: «Ideas y frases» (índice y las 5 notas) en todos los idiomas: sin `soloEspanol` en `construir.mjs`, `soloEspanol = () => false` en `src/sitio/nuevo.js` (antes mandaba /ideas a español), menú y pie otra vez en todos los idiomas. `npm run sitio:i18n` ahora también lee `public/sitio/t/es/ideas/`. Traducciones en `scripts/sitio/i18n/<idioma>.json` (ids 1119–1135 y 1536–1708).
- **Ronda 101**: los modelos simples (Civil, Party, Compromiso, Pedida de mano) ya no se cierran enteros al publicar: igual que las demás, solo quedan fijos nombres y fecha (`FIJOS_PUBLICADA`) y se cierran unos días después del evento (`edicionCerrada`). La Save The Date web sigue cerrada al publicar (`esquemaPanel` en `src/panel/esquemas.js` y el 403 de `src/index.js`).
- **Ronda 102**: los WhatsApp que el cliente manda desde el panel (ayuda, «Pedir el cambio» de nombres/fecha, modificar diseño o a medida, pedir complemento, extra de profesionales) salen en el idioma del panel con `tr()` (`whatsapp()`, `contactoCambios`, `linkContacto`, `solicitarMedida` en `panel.js`; nombres unidos con «&»). También «¡Reserva la fecha!» del link de la STD web. Textos 1921–1928 de `js-*.json`.
- **Ronda 103**: el formulario de confirmación salía vacío en los modelos simples (Civil, Party, Compromiso, Pedida): les faltaba `<div data-componente="acceso">`, que carga `rsvp-pasos.js` y la dirección del RSVP. Revisados todos los `public/modelos/*/index*.html`: los demás modelos y versiones (basic/premium) lo tenían. Prueba: crear, publicar y confirmar en civil, party, compromiso, pedida, cinema basic, garden 15 basic y garden premium.
- **Ronda 104**: la Save The Date web publicada también se edita (como los simples y las demás): solo quedan fijos nombres y fecha. El aviso de los campos fijos pasa a «Invitación publicada: solicitar cambio» seguido del link de siempre «Pedir el cambio por WhatsApp» (ronda 105: sin botón; texto 1929 de `js-*.json`).
- **Ronda 106**: (1) complementos de los productos (simples, STD web, a medida): `estadoProducto` en `src/rutas/tienda.js` ahora suma `complementos()` para todos (antes solo a medida) y manda `preciosExtras` completos; `precioComplemento` del panel ya no se oculta con `sinNiveles`. Así el cambio de diseño y el idioma adicional muestran el precio arriba a la derecha y se cobran. (2) STD web en pt/fr/it/de/nl/ca: `std.mensaje` (boda y 15) y `std.proximamente` en `STD_OTROS` de `src/textos/index.js` (antes caían en inglés). (3) Confirmaciones de los simples: sin «Título» y con «Texto» en lugar de «Texto de la sección» (`pasosSimple`).
- **Ronda 107**: (1) título de la historia opcional en todos los modelos y eventos: el campo trae el título por defecto, se puede cambiar o dejar vacío (`historia.sinTitulo`, antes solo en corporativo/a medida); vacío = `condiciones()` de `src/motor/render.js` quita el encabezado entero. (2) Saltos de línea del cliente (también renglones en blanco) en todos los párrafos: `conSaltos()` para `data-campo`/`data-t`, `\n`→`<br>` en `data-campo-html` y en el texto de confirmación (`rsvp-fecha-fin-evento.js`). (3) Cómo armar una invitación para un cliente del sistema anterior: crearla, consola → «Cambiar plan» al plan pagado (sin cobrar), publicar desde el panel, «Dar acceso» al mail del cliente y quitar el propio; lo que el cliente sume después (plan más alto o complementos) se cobra y los invitados no lo ven hasta pagar.
- **Ronda 108**:
- **Ronda 109–110**: ZIP del álbum más robusto (cada archivo entero, 3 intentos, se descarta el temporal si falla; `public/panel/albunear/zip.js` y su original en Albunear). En el celular, las filas que se deslizan de Álbum QR (botones y filtros) llevan la flecha «>» del menú del panel (`conFlecha` en `album-qr.js`, `.aq-flecha`).
- **Ronda 111**: las invitaciones **a medida y corporativas** (`producto: 'a-medida'`) pagadas en Deluxe también cuentan como «Deluxe con álbum incluido» (`deluxePagada` en `src/index.js`, lista `CON_PLANES`). Antes solo contaba `producto: 'invitacion'` y la pestaña Álbum QR de Degasa pedía activar un álbum que ya existía. **Regla:** toda condición por plan (`paquete`) tiene que contemplar los dos productos con planes, `invitacion` y `a-medida`. En Albunear, `/socio/qr` faltaba en `PAGES` (daba 404).
- **Ronda 112**: Resumen de confirmaciones vs. lista. El resumen cuenta **personas** (pases) y la lista **invitaciones**: un invitado con +1 que va solo suma 1 a «No asisten» del resumen, y una invitación sin respuesta con +1 suma 2 a «Sin respuesta». Ahora el resumen lo aclara debajo del número («incluye N pases sin usar», «N invitaciones»). `conteo()` en `public/panel/admin.js`.
- **Ronda 113**: Plan en la barra del panel (arriba en escritorio, abajo en el celular). Ya pagado, solo el nombre del plan, sin precio. Si suma algo pago, «Falta pagar $X». En el resumen, cuando no se debe nada, «Total 0 €» con la moneda del cliente (`plan.cero`, que manda `estadoPlan`/`estadoProducto` en `src/rutas/tienda.js`) en lugar de «Gratis» o «Pagado». `pintarPlan()` y `mostrarResumen()` en `public/panel/panel.js`.
- **Ronda 114**: Resumen del plan ya pagado: en lugar de «Se paga recién al obtener el link», dice «Tu invitación ya está pagada…» o, si agregó algo pago, «Lo que agregaste se paga con el botón Pagar…» (`mostrarResumen` en `public/panel/panel.js`).
- **Ronda 115**: Paneles viejos (panel.amoinvitar.com) sin íconos: cargan la fuente icomoon y los css de amoinvitar.com, y el navegador bloqueaba la fuente por CORS. `entregar()` en `src/sitio/legado.js` manda `access-control-allow-origin` para html, css, imágenes y fuentes, como el .htaccess de Hostinger («CORS para panel»). Además: `public/lore/` es una tarjeta de regalo personal del dueño (no enlazada, noindex); no tocar.
- **Ronda 116**: White y Black priorizan los nombres en una línea (portada y cierre): letra mínima 17 px (`UNA_LINEA` en `public/comun/js/invitacion.js`, cuarto y quinto valor). Corazón con aire a los lados. Si igual no entran, van en tres líneas con el corazón en la del medio sin pisar los nombres (`modelo-comun.css`). Los nombres se recortan (sin espacios de más) al armar la invitación (`src/motor/datos.js`).
- **Ronda 117**: vista previa con lista de invitados vacía: el invitado de ejemplo («Nombre del invitado») va en el idioma de la invitación (`vistaPrevia` en `src/index.js`). El resto de la tarjeta (pases extra, mesa) ya estaba traducido (`lista.*` en `src/textos`).
  - Save The Date (complemento): «A medida» es una ficha más al final de las opciones (`std.tipo`, opción con `medida: true`); se quitó el recuadro debajo de «Generar tarjeta».
  - **Álbum QR administrado desde Amo Invitar!** (Deluxe pagada, sección prendida y álbum creado): `public/panel/album-qr.js` (Fotos con filtros, orden, 3 vistas, selección masiva, vista grande con descargar/favorita/destacar/ocultar/borrar y refresco cada 20 s; QR en iframe de Albunear con descarga e impresión; Link + mensaje de WhatsApp; Moderar; Slideshow en vivo; ZIP armado en el navegador con `public/panel/albunear/zip.js`). Pide todo a `POST /api/panel/:id/albumqr`, que llama a `env.ALBUNEAR.album(eventoId, {accion…})` (Albunear ejecuta sus propias rutas del panel como dueño del álbum). Si Albunear no tiene esa puerta, quedan los botones de antes.
  - Pestaña Álbum QR: «Powered by Albunear» (link) a la derecha del título; Deluxe sin activar → banner + «Activar y crear el Álbum» (se crea y se vincula sin salir); Gratis/Basic/Premium → banner «Activa Deluxe…» + «Conocer Albunear». Profesionales, igual que antes.
  - Al crear el álbum se le pasa la foto de la sección (fotos.instagram) como portada (`crearAlbumIncluido`).
  - Sin link propio: la sección «Álbum de fotos QR» ya no tiene título «Álbum» ni selector; `album.url` solo con `album.regalo` (consola → «Agregar la sección Álbum QR», `POST /api/admin/eventos/:id/album-regalo`: no pide Deluxe ni recorta; el cliente pega el link) y en profesionales (`paraEmpresa`).
  - Celular: botones y filtros en una fila deslizable, grilla de 3, lote solo con íconos.
  - Miniatura (Link y miniatura): con foto propia + «Imagen y nombres», la vista previa muestra la miniatura armada con los nombres y «Ajustar encuadre» abre el recuadro (antes se veía solo la foto).
  - **Del lado de Albunear** (repo `albunear`, rama `claude/conexion-amoinvitar`): `Socios.album()`, `PEDIDOS_SOCIOS` en `src/lib/auth.js`, permiso temporal del QR (`src/lib/socio-qr.js`, `/socio/qr`, `/api/socio/qr`), impresión A4 1/2/4 y A3 4 (sin A6), portada en `crearAlbum`. **Lo publica el dueño** (`npx wrangler deploy` en ese repo) y para el ZIP y las descargas hay que sumar `https://amoinvitar.com` (y `app.`/`www.`) al CORS del bucket `albunear-media`.
  verde para a medida y corporativo, «Lista» activa el diseño propio, textos corporativos en todos los idiomas, panel
  corporativo con logo/texto en portada y cierre, consola con la idea completa del cliente, cuadro de galería arreglado.
- **Ronda 118**: recordatorios a borradores, cupones del sistema y mails en el idioma del cliente.
  - Romantic: la portada no tiene encuadre por dispositivo en el panel (`portadaSinEncuadre` en `modelo.json` → `sinEncuadre` en el esquema).
  - Consola → Invitaciones: columnas País (bandera; «~» si se estimó por la zona horaria) y Último ingreso (`app_state['ingreso:<ev>']`); «Ordenar por» actualización, creación, pago, último ingreso, estado, país o «listas para el 2.º mail». Se quitó «Limpieza antes de abrir» de Pedidos.
  - **1.er recordatorio automático** (`src/recordatorios.js`, corre cada hora en el cron de cada minuto, minuto 17): borradores de invitación sin publicar, con actividad en los últimos 30 días, 24 h sin entrar al panel, fecha del evento sin pasar y sin otro mail en 3 días. Idioma y variante del cliente (10 claves: es, es-vos, es-es, en, pt-br, pt-pt, fr, it, de, nl), plural en bodas o con dos nombres. Botón de WhatsApp con texto en su idioma. Se apaga desde la consola (tarjeta «Recordatorios automáticos»). Máximo 50 por hora.
  - **2.º mail manual** («✉ 2.º mail» en Invitaciones): aparece 3 días después del 1.º (o del último ingreso si volvió y sigue en borrador). Ventana con tipo, idioma (marca el del cliente), textos editables, porcentaje y días, y «Enviarme una prueba». Crea un cupón del sistema (`VUELVE{pct}XXXX`, 1 uso, vence a los 5 días, nota `[auto] …`). Historial en `app_state['mailborrador:<ev>']`; la consola marca 1.º y 2.º enviados.
  - Cupones: «Creados por ti» y «Del sistema»; los usados dicen «Usado»; los del sistema vencidos se borran en la tarea diaria (`limpiarCuponesSistema`).
  - **Mails al cliente en su idioma** (es, en, pt, fr, it, de, nl): textos en `src/lib/email-textos.js`; el idioma sale de `src/lib/idioma-mail.js` (`idiomaPara`: el guardado para ese mail en `idiomamail:<email>` al pedir el link, comprar, entrar al panel o pedir cuenta Pro → cookie/navegador de la petición → idioma del panel de la invitación → variante → español). Cubre link de acceso, compra, transferencia, factura, adicional, recuerdo, respuestas de invitados, aviso de cierre, nuevo acceso, a medida aprobada, Pro (solicitud, aprobada, rechazada, equipo, compras, créditos). El nombre del producto se traduce en el mail (`productoEn`); en el pedido y la factura queda en español. `mailAvisoInterno` (para el equipo) sigue en español.
  - Prueba local: `GET /__recordatorios?horas=N` corre los recordatorios con el reloj adelantado.
- **Ronda 119**: Álbum QR → Fotos con la barra armada como en Albunear (solo la disposición, no los colores). Compu: filtros en palabras · orden y «Seleccionar» · vista. Celular: filtros con íconos («Todas» en palabra) y la vista en la misma línea (si no entran, los filtros se deslizan); debajo, el orden y «Seleccionar» a lo ancho. El botón pasa de «Seleccionar» a «Seleccionar todo» y a «Desmarcar» (deja todo sin marcar). En el lote, «N seleccionadas» va chico arriba con Cancelar y los botones debajo. `public/panel/album-qr.js` (`tabFotos`, `pintarLote`) y el final de `public/panel/panel.css`.
- **Ronda 120**: Álbum QR → Fotos en el celular: 1.ª línea solo los filtros (a lo ancho, con lugar para números de 3 cifras); 2.ª línea orden + «Seleccionar» + vista, más chicos. Si no entran (pantalla angosta o idioma largo como alemán), la vista baja sola a una 3.ª línea. Si los filtros no entran (≤ 320 px con números grandes), se deslizan. Compu sin cambios. Final de `public/panel/panel.css`.
- **Ronda 121**: «Agendar» dentro de un modal (Civil, Party: «Día y horario») no se podía tocar: el modal es un `<dialog>` (capa superior del navegador) y el menú se agregaba al `body`, por detrás. Ahora el menú (y su fondo en el celular) se agrega dentro del mismo `<dialog>` y va fijo a la pantalla (`public/comun/js/invitacion.js`). Probado en la publicada de Khalil & Rahma (Civil, francés).
- **Ronda 122**: álbum sin salir de Amo Invitar!, pase a Platinum, precios nuevos de profesionales y **Duo**.
  - Álbum QR (Deluxe y Duo): pestañas nuevas **Diseño** (selector de Albunear en un iframe con permiso: `Socios.album` `diseno`) y **Ajustes** (título de portada, subtítulo del QR, bienvenida y borrar el álbum). «Cambiar diseño» del QR abre la pestaña Diseño. Sin el botón que llevaba al panel de Albunear. **Slideshow en vivo** en una página propia (`/panel/slideshow.html?ev=`) con la pantalla del álbum en un iframe a pantalla completa (sirve también en el dominio del profesional). Los administradores de la invitación ya administran el álbum desde acá (no hace falta copiarlos a Albunear).
  - Deluxe con álbum Classic: banner «Pasa tu álbum a Platinum» → `Socios.album` `mejora` (cupón de un uso del 5 % y link a la página de pago de Albunear, que muestra el precio tachado).
  - Marca del slideshow (`marcaAlbumDe` en `src/index.js`): Amo Invitar! para clientes y Pro; ninguna con Studio (pase vigente). Se ajusta sola al abrir la pestaña.
  - **Precios de profesionales** (`PROFESIONALES` en `src/catalogo.js`, sin IVA): crédito 30; Pro 5/10 = 140/260; Studio 99/año, 10/25/50/100 = 230/525/950/1.700. Configuración del dominio sin cargo desde el pack de 50 (`dominioSinCargoDesdePack`).
  - **Duo** = invitación Deluxe Pro + álbum QR Platinum Pro (sin nombrar a Albunear al profesional ni a su cliente). Pro Duo: packs 5/10 = 320/580. Event Studio Duo: pase 149/año (198 tachado, incluye Studio) y packs 10/25/50/100 = 560/1.250/2.250/4.000 (invitación + álbum −5 %, redondeado hacia abajo por crédito; álbum pro en `ALBUM_PRO`). Créditos Duo y pase Duo en `pro-extra:<empresa>` (`duo.saldo`, `duo.paseVence`, `src/pro/extras.js`). Ítems de compra `duo-N`, `sduo-N`, `pase-duo`.
  - Evento Duo: se elige al crearlo en el tablero o con la casilla del evento (`datos.empresa.duoPedido`); al publicar gasta 1 crédito Duo (`datos.empresa.duo`) y se crea el álbum Platinum a nombre del dueño de la empresa. Pro Duo: «Powered by Albunear» sin link; Event Studio Duo: sin nada. Sin links al panel de Albunear (ni a las tarjetas del QR).
  - Página /profesionales: tres niveles (Pro, Studio, Event Studio Duo), tablas Pro con crédito suelto, Studio, Pro Duo y Event Studio Duo, valor de reventa (`PVP_PRO`), sección del álbum QR con los ganchos por rubro, «Todo en un solo lugar / Funciones» sin insignias de planes (`funciones(E, { pro: true })`), comparativa de tres columnas y preguntas nuevas. «¿Cómo pago?» y «¿Cómo puedo pagar?» (resto del sitio) muestran los medios del país con el mismo texto de la nota de los planes (`[data-medios-faq]` en `sitio.js`).
  - Formulario de profesionales y consola: niveles Pro Duo y Event Studio Duo; la consola aprueba como Event Studio Duo, regala créditos Duo (origen «Créditos Duo») y sube/baja de nivel quitando o poniendo el pase Duo.
  - Depende de Albunear (rama `claude/conexion-amoinvitar`, commit «Slideshow con marca…»): hasta que se publique, Diseño, Platinum, borrar y la marca responden «no disponible» y los álbumes Duo salen Classic.
- **Ronda 123**: retoques de /profesionales y del Álbum QR.
  - Créditos en una sola sección: título «Un crédito, una Invitación», línea en negrita «O un crédito, una invitación + un álbum QR.» y las cuatro tablas seguidas (Pro, Studio, Pro Duo, Event Studio Duo), cada una con el nombre y debajo «No requiere pase anual» / «Requiere pase anual activo» (`tabla(n, [nombre, sub], …)` en `construir.mjs`, `.comparar-sub`).
  - Títulos con la palabra en Dantina: «Cada crédito se paga *Solo*», «Las *Fotos* que nadie más puede tomar», «Tu equipo, tus *Clientes*».
  - Precios tachados: solo el número va tachado, no el símbolo de moneda (`soloNumero` en `sitio.js`, `eurTachado` en `construir.mjs`, `.tn` en `sitio.css`). Vale también para las promos de los planes y de crear-invitacion.
  - Panel → Álbum QR: «Slideshow en vivo» y «Descargar todo (ZIP)» solos en una línea, verdes y rellenos (`.aq-principales`, `.aq-tab-verde`); debajo las pestañas.
  - Si Albunear todavía no tiene publicada una acción nueva (diseno, borrar, mejora) responde `err.badData`: el panel muestra «Esta función estará disponible en unos minutos».
  - Albunear (commit «Arranque más liviano…»): el deploy fallaba con el error 10021 (arranque por encima del límite de CPU) porque las variantes de idioma se calculaban al cargar el Worker. Ahora se calculan al leerlas.
- **Ronda 124**: precios por crédito del dueño (`PROFESIONALES` en `src/catalogo.js`, sin IVA). Pro: suelto 32, pack 5 = 145 (29), pack 10 = 270 (27). Studio sin cambios (23/21/19/17). Pro Duo: 5 = 320 (64), 10 = 600 (60). Event Studio Duo: 10 = 530 (53), 25 = 1.175 (47), 50 = 2.100 (42), 100 = 3.700 (37). Los descuentos de las tablas se calculan solos (contra 32 € y contra 81 € = invitación + álbum sueltos).
  - Albunear: la pestaña Diseño suma la foto de portada (subir, encuadrar y borrar, solo Platinum) y ya no deja un hueco al final (el alto se mide sobre el contenido).
- **Ronda 125**:
  - **Diseño del álbum sin iframe** (`tabDiseno` en `public/panel/album-qr.js`): grilla de estilos con las miniaturas de Albunear y foto de portada (subir, encuadrar arrastrando y borrar; solo Platinum). Acciones nuevas de `/albumqr`: `estilos`, `estilo`, `encuadre`, `portada` (la foto se achica a 2400 px en el navegador y viaja en base64 por el enlace interno). La hoja de estilos, los fondos y las fuentes de los diseños se sirven desde este dominio en `/album-recursos/…` (fuera de `/panel/`, donde los .css no pasan por el Worker) (`recursoAlbum` en `src/index.js`, vía `env.ALBUNEAR.fetch`, caché de un día; en el CSS se reescriben las rutas `/themes/` y `/fonts/`).
  - **Tablero:** fichas de packs Duo con fondo dorado muy claro y botón dorado; el pase Event Studio Duo al revés que el de Studio (fondo dorado, botón negro).
  - **De Studio a Event Studio Duo pagando la diferencia** (`mejora-duo`: 149 − 99 = 50 € + IVA): con el pase Studio vigente y sin Duo se ofrece esto en lugar del pase Duo completo, con un banner «Pásate a Event Studio Duo» debajo de «Duo: invitación + álbum QR». El pase Duo vence el mismo día que el Studio (`pagarCompra` en `src/pro/compras.js`); al renovar se paga el pase Event Studio Duo completo.
  - Web: el recuadro «¿Organizas eventos todas las semanas?» (`empresas()` en `construir.mjs`) suma Duo y Event Studio Duo, y el «hasta X %» es el mayor descuento entre Studio y Event Studio Duo (hoy 54 %).
- **Ronda 126**:
  - **Álbum de los invitados con marca blanca (Event Studio Duo).** `/a/<slug>` lo sirve este Worker (`paginaAlbum` en `src/index.js`), en amoinvitar.com o en el dominio propio del profesional, con la página de Albunear sin nada de su marca. La página, sus archivos y su API pasan por `/album-recursos/…` (`recursoAlbum` / `pasarAAlbunear`, sin cookies: el invitado usa el encabezado `x-guest`). `sincronizarMarcaAlbum` le avisa a Albunear la marca y el link propio (`marca { marca: 'none', url }`), y deja ese link en la invitación, el panel y el QR. Pro Duo sigue con su link de albunear.com.
  - Para que los invitados suban fotos desde el dominio del profesional, el CORS del bucket `albunear-media` tiene que permitir PUT desde esos dominios (o `*`).
  - **Promos en hora de España** (`medianocheMadrid` en `src/lib/fx.js`): «desde» empieza a las 0:00 de España y «hasta» incluye el día entero (antes era UTC: arrancaban a la 1:00 en invierno y a las 2:00 en verano).
- **Ronda 127**: privacidad del álbum con marca blanca. `/a/<slug>/privacidad` (lo sirve este Worker y lo arma Albunear: página neutra en el idioma del invitado) indica al profesional como responsable de los datos; `sincronizarMarcaAlbum` manda `responsable { nombre, email }` (nombre de la marca o de la empresa y mail del dueño) y marca `datos.album.privacidad` cuando Albunear lo guardó. Términos y condiciones (sección 9, 7 idiomas): con Studio o Event Studio Duo el profesional es el responsable del tratamiento y Amo Invitar! el encargado.
- **Ronda 128**:
  - **Demo Event Studio Duo (prueba gratis de 7 días)** (`src/pro/demo.js`, botón «Demo Event Studio Duo (7 días)» en /admin): la cuenta queda en Studio + pase Duo hasta `demoHasta`, con 1 crédito Duo demo (`extras.duo.demo`). La primera invitación se publica con ese crédito (`datos.empresa = { credito: 'duo-demo', duo, demo, demoHasta }`): completa, con marca blanca y álbum QR Platinum con marca blanca; sin dominio propio. Las invitaciones demo publicadas llevan el cartel flotante «Invitación en modo Demo» (8 idiomas). En la demo solo se compran los pases (Studio o Event Studio Duo); al comprar uno, la cuenta deja de ser demo y el pase empieza ese día (`cerrarDemoPorCompra`). Tarea de cada hora (`tareasDemo`, en `admin.tareas` al minuto 17): cuenta vencida → Pro (o lo pagado que tenía antes); invitación demo vencida → borrador sin crédito (`demoFin`), el álbum pasa a Gratis en Albunear (acción `plan { nuevo: 'free' }`: vence a los 15 días y la limpieza diaria lo borra con todo); 30 días sin crédito → se borra la invitación. Al publicarla de nuevo con un crédito Duo, el álbum vuelve a Platinum (`plan { nuevo: 'platinum' }`) y deja de ser demo. Prueba local: `/__demo?dias=8`.
  - **Nombres y fecha fijos** (ya estaba para los paneles pro: solo el administrador de Amo Invitar! los cambia). Ahora también en una invitación de empresa que ya se publicó alguna vez y volvió a borrador (`nombresFijos` en `src/index.js`, `fijos` en `esquemaPanel`).
  - **Favicon del profesional** (`marca.icono`, `POST/DELETE /api/empresa/icono`; el tablero recorta la imagen al centro a 256 × 256): en el tablero, los paneles de sus eventos y sus invitaciones con su marca (`conIconoPro`). Sin ícono, uno genérico: sobre blanco sobre negro (`/comun/img/pro-icono.svg`).
  - **Colores libres del panel** (como el tablero de profesionales de Albunear): paleta `libre` con `marca.panelOscuro` (botones y barra) y `marca.panelClaro` (fondo). Las paletas se aplican al tablero y al panel de los clientes.
  - **Ayuda del tablero**: botón «?» en la barra con el manual (10 secciones, 7 idiomas).
  - **Consola**: «＋ Créditos Duo» (Pro Duo y Event Studio Duo) y «Cambiar nivel» (Pro, Studio o Event Studio Duo) en cada empresa, con los créditos Duo y el pase Duo a la vista.
  - Web de profesionales: Studio y Event Studio Duo con el botón «Prueba gratis» (ronda 129; antes «Prueba gratuita») y la nota «La prueba gratis incluye el plan Event Studio Duo, no requiere tarjeta y dura 7 días.»
- **Ronda 129** (tablero profesional rediseñado, `public/empresa/index.html`):
  - El tablero queda siempre verde y con el favicon de Amo Invitar!: los colores y el ícono del profesional son solo para el panel de sus clientes (y sus invitaciones).
  - Íconos en pestañas, títulos y botones; pestañas deslizantes en el celular con la flecha negra; «Salir» con ícono redondo; la insignia del nivel en la línea del logo y el nombre (el nombre termina con «…»). `?tab=<pestaña>` abre una pestaña.
  - **Eventos** en dos columnas (crear + catálogo | lista). El banner «Pasa a Studio. Marca blanca y más descuento…» solo en Eventos de Pro.
  - **Créditos y pedidos**: una ficha con los créditos (disponibles, Duo, vencimientos y lotes) y al lado la del nivel (Pro: pases Studio y Event Studio Duo; Studio: pase Duo pagando la diferencia y, si vence en 30 días, renovar; Event Studio Duo: renovar cuando vence; demo: los dos pases). **Comprar** por nivel con insignias (PRO, STUDIO, PRO DUO, EVENT STUDIO DUO), el descuento en rojo y candado en las de otro nivel (`tienda.catalogo` con `off` y `permitido`, `permitidoComprar` en `src/rutas/empresa.js`; Studio ya no compra Pro Duo).
  - **Vencimiento del pase**: banda fija bajo la barra cuando faltan 30 días o menos, y un mail al dueño un mes antes (`avisosPase` en `src/pro/avisos.js`, diario; uno por vencimiento; `proPase` en 7 idiomas).
  - **Dominio** en su propia pestaña: todos la ven; Pro y demo con candado y los banners para cambiar de nivel.
  - **Marca** en dos columnas (pie | colores del panel con vista previa + favicon). **Equipo** en dos columnas.
  - Panel del evento: con el álbum incluido (evento Duo o cuenta Event Studio Duo, también demo) la sección Álbum QR dice «Luego podrás configurar el álbum en la pestaña Administración.» (sin campo de link) (`albumIncluido` en `esquemaPanel`). Se quitó «Es la misma foto de Instagram Wall.» en todos los paneles.
- **Ronda 130**:
  - Álbum QR e Instagram Wall van uno u otro también en Duo. Con el álbum prendido (o con su álbum ya creado) el Instagram Wall queda apagado: al cargar el panel, al guardar (`sinInstagramSiAlbum` en `src/index.js`) y en la invitación (`paraMotor`).
  - El logo del profesional en la barra del panel (el que ve su cliente) va siempre en blanco; el del pie de la invitación conserva sus colores.
- **Ronda 131**: se volvió atrás la vista del panel de la ronda 130: el profesional y su equipo ven su panel completo (con manual y ayuda); el cliente final, el limpio (`limpio: !admin && (!rol || studio)`). En el tablero, debajo de los botones de cada evento: «A tu cliente debes enviarle el link de su panel, no el tuyo (la vista y el acceso son diferentes).»
- **Ronda 132**: «Powered by» más grande y alineado: en la barra del panel del cliente Pro el logo de Amo Invitar! pasa a 15 px (12 px en el celular) con menos espacio después de «by» (`.powered` en `panel.css`); en el pie de la invitación Pro, a 16 px y en la misma línea que «Powered by» (`bloques.js`).
  - Tablero: las fichas de compra ya no se salen de la pantalla en el celular.
- **Ronda 133**: la invitación web **a medida** y la **corporativa** se piden paso a paso en `/medida/<id>?k=` (`public/medida/index.html`), no en el panel. El STD a medida sigue como antes.
  - Al crear (`/api/tienda/empezar`) y al abrir `/panel/<id>` (`aMedidaEnPasos` en `src/index.js`) se va a `/medida/` mientras el diseño no esté «lista» (salvo eventos de profesionales y superadmin).
  - Pasos: 1) Ideas para el diseño (brief de siempre + **Portada** obligatoria: color, hasta 4 fotos o video ≤30 s sin recargo, y logo opcional; campos `brief.portada*` y `brief.logo` en `camposBrief`); 2) Secciones (switches; sin complementos ni secciones fijas; álbum QR e Instagram Wall uno u otro) con «Enviar al equipo de diseño» desactivado y la lista de lo que falta; 3) sin sesión pide entrar con Google o email (`/enviarMedida` responde 401 `cuenta`; el link del mail vuelve con `enviar=1` y envía solo) → «Gracias, recibimos tu proyecto» (sin poder editar); 4) aprobado (mail con link a `/medida/`) → página de pago (cotizar/comprar); 5) pagado → «¡Gracias por confiar en nosotros!»; 6) al marcar «Lista» en la consola se manda mail al cliente (`avisarMedidaLista`, `src/medida-avisos.js`) y desde ahí entra al panel completo, con Ideas para pedir cambios como siempre.
  - Los borradores a medida/corporativos que ya existían se adaptan solos: conservan sus datos y caen en el paso que corresponde a su estado.
  - Modal de creación: sin «(desde …)»; nota «Completa tu idea paso a paso…».
- **Ronda 134**: el panel viejo de a medida/corporativa ya no se muestra a nadie hasta que el diseño está «lista» (o la invitación publicada): `/panel/<id>` va siempre a `/medida/` (también desde «Editar» en Mis invitaciones y para los administradores), y `panel.js` hace lo mismo si se llega por otro camino. `/medida/` funciona también sin `?k=` con la sesión de la cuenta (si no hay acceso, manda a entrar). El administrador abre el panel completo solo desde la consola: los links «Panel» llevan `?admin=1`. Se quitó el texto «La portada, los lugares y la fecha… van siempre…» de Secciones.
  - Botones del administrador (solo los ve el superusuario): en `/medida/` «⚙ Entrar como administrador (panel completo)» → `/panel/<id>?admin=1`; en ese panel «👁 Ver como el cliente (pasos)» → `/medida/<id>`.
- **Ronda 136**: revisión de textos fijos en todos los modelos (auditoría con linkedom: texto visible sin `data-t`/`data-i`/`data-campo`).
  - Testigos/padrinos: nombre (`data-i="nombre"`) y subtítulo (`data-i="rol"`) en todos los modelos y variantes (Disco, Beach, Black, B&N, Armonía, Minimal —ahora con ítems repetibles—, Rockabilly —tenía el nombre puesto en el rol—, Romantic, White…); el subtítulo se ve en Lila/Romantic (tenía `hidden`) y en las versiones de 15, bautismo, comunión y cumple, con el estilo de la de boda.
  - Foto de testigo con zoom y borde (Celeste, Rosa…): `render.js` la pone en un marco con el borde del diseño (el `clip-path` se comía el borde).
  - Textos de Sugerir canción, Instagram Wall, Álbum QR, Hospedaje, Traslado y «Redes oficiales» con su clave; botones «VER FOTOS» con el link del hashtag; bienvenida con música (`bv.texto`) en 88 archivos.
  - Travel: «Plan de Vuelo» es el título del itinerario (editable; `textosTodos` en `modelo.json`, aplicado por `conTextosModelo`); etiquetas del diseño (BILLETE / FACTURACIÓN, CHECK-IN, ENTRETENIMIENTO A BORDO, NORMAS DURANTE EL VUELO) traducidas en `estaticos.js`; regalos centrado (`d-block`).
  - Minimal: Instagram Wall centrado. Cinema y Sky: Instagram Wall con el mismo fondo y separador superior que el Álbum QR.
  - `sinFotoLugar` en `modelo.json` (Disco, Esmeralda, Estilo, Marino, Minimal, Oro, Travel): el panel no pide fotos de los lugares.
  - Navidad: «Los Anfitriones» editables (paso «Anfitriones» en el panel, `CON_PADRINOS` incluye navidad) y regalos con título y texto propios (Premium y Deluxe).
  - Infantiles, baby shower y revelación: la sección de padrinos de ejemplo ya no aparece (`data-seccion="testigos"`). Passion Premium: el bloque de Instagram de ejemplo solo con la sección prendida.
  - Desde el panel, elegir «Diseño a medida» en una invitación de catálogo lleva a `/medida/`.
- **Ronda 140**: portada con 2 fotos: desde la segunda vuelta no había transición (la foto que volvía a entrar seguía visible como «saliendo»). `comun/js/slides.js` la deja invisible por detrás al terminar el fundido (2 s). Vale para todos los modelos.
- **Ronda 141**: **lugar libre** (tercer lugar, Deluxe) y Travel traducido.
  - Panel → Lugares: con «¿Hay ceremonia?» = «Sí, en otro lugar», switch «Agregar un tercer lugar libre» (en los eventos sin ceremonia, «Agregar otro lugar libre»). Datos en `datos.previo` (título libre, fecha, hora, lugar, mapa, foto). Lleva `paquete: 'deluxe'`: el plan pasa solo a Deluxe. Los modelos simples y la STD no lo tienen.
  - Motor (`src/motor/render.js`, `lugarPrevio`): copia la tarjeta (columna `.col-…` de la `.row`) de la celebración y la pone antes de la ceremonia (o de la celebración). Con el lugar libre ninguna tarjeta lleva ícono (`ICONO_LUGAR`), van juntas al centro y con tres, la tercera abajo. Los diseños que traen su propia tarjeta `previo` (Travel) la usan.
  - «Solo para un grupo» (Deluxe): lo ven los invitados marcados en la lista (columna «Lugar libre»; los códigos van en `datos.previo.grupo`, sin migración), quien abre el link del grupo (`?g=<datos.previo.clave>`), el dueño y la vista previa. Quien lo ve tiene en la confirmación la pregunta «¿Asistirás también a «…»?» (extra6).
  - Travel: los títulos de cada tarjeta y sus 3 letras salen del título del cliente (`codigo`), la salida es el destino de la tarjeta anterior; con una sola tarjeta, «Destino» + 3 letras del título. Con el lugar libre: Primera escala (avión aterrizando) → Segunda escala (avión en vuelo, `travel-avion-vuelo.png`) → Destino. «Despegamos en», escalas, Destino y Salida traducidos (`estaticos.js`). Los títulos de los lugares llevan `translate="no"` (la tabla de textos fijos no los cambia).
- **Ronda 142**: lugar libre y panel en el celular.
  - «Solo para un grupo» sin insignia, arriba (debajo de «Lugar libre») y usa la lista de invitados: al prenderlo se activa la lista (panel y servidor); Abierta y Con PIN quedan bloqueadas. Sin link del grupo (con la lista, la invitación es cerrada). Columna «Lugar libre» alineada con su casilla.
  - Travel: con el lugar libre (sin íconos) el título tiene margen arriba (`travel/estilo.css`).
  - Panel: Editar / Administración es un interruptor (`.modos-switch`); en el celular va dentro de la barra verde. La barra de abajo es la misma en las dos vistas (fondo `--claro-panel` #e5f4f1, borde verde; «Falta activar la invitación» en rojo solo en Administración). Atrás (gris) y Siguiente (verde) son texto; en el último paso, «Obtener link →». En los paneles de profesionales `--claro-panel` sale de su color.
- **Ronda 151**: «Link y miniatura» suma `miniatura.fecha` («Fecha en la imagen», después de Nombres): viene escrita con la fecha de la celebración (`fechaMiniDefecto`, formato `dd • mm • aaaa`), es editable y si se borra (queda «-») solo se muestran los nombres (`fechaMiniatura` en `panel.js`; vacío = sigue a la de la invitación). Voseo: se completaron `VOS_PRESENTE` y `VOS_IMPERATIVO` (carga, quita, pega, inicia, usa, elimina, cópialo, actívalo, indícanos…) en `scripts/sitio/variantes.mjs` y `public/comun/js/regional.js` (las dos tablas deben quedar iguales). No se agregaron al imperativo las palabras que también son sustantivos (marca, cuenta, copia, incluye).
- **Ronda 150**: consola → Diseños a medida: botón **«Pedir más información»** (`POST /api/admin/medidas/<evento>/consulta` devuelve el texto base y `.../consultar` envía el mail; `consola.medida`). Ventana con idioma (es, en, pt, fr, it, de, nl: arranca en el del cliente, `idiomaPara`), asunto y mensaje editables con un texto base y preguntas numeradas para completar (`src/lib/medida-consulta.js`, `CONSULTA`). Al cambiar el idioma ofrece reemplazar el texto base. El mail (`mailConsultaMedida`, `email.js`) lleva el botón «Abrir mi proyecto» y el pie en ese idioma; las respuestas llegan a `SUPPORT_EMAIL` (reply-to por defecto). Se guarda en `datos.medida.consultas` (últimas 20) y la fila muestra «Última consulta al cliente». Los textos de la ventana de la consola siguen en español (es interna).
- **Ronda 149**: «Lugar libre» pasó a llamarse **«Lugar/fecha adicional»** (casilla de la lista de invitados, subtítulo de la sección Lugar y fecha, botón «Agregar un lugar/fecha adicional», foto y avisos), traducido a los 6 idiomas del panel. En los comentarios del código y en rondas anteriores de este documento sigue diciendo «lugar libre» (es el mismo concepto).
- **Ronda 148**: lista de invitados con «Solo para un grupo de invitados»: la casilla «Lugar libre» va en su propia línea, debajo de cada invitado y con el texto completo (antes quedaba como una columna angosta cortada en «Lug…»). Regla en el `@container (max-width: 620px)` de `panel.css`, así vale en el celular y en la columna del editor del escritorio.
- **Ronda 147**: traducciones del brief («Ideas para el diseño») de a medida, STD y corporativo. Los textos armados con `${…}` (aclaración del diseño, «Hasta N colores.», «Carga imágenes… (hasta N)») quedaban sin traducir porque el extractor de `npm run panel:i18n` los parte en trozos: ahora son textos completos (uno para invitación y otro para STD). «Temática o personaje (si es infantil)» pasó a «Temática». **Después de traducir hay que correr `npm run sitio`** (arma los diccionarios que sirve el panel); en la ronda 146 faltó ese paso y los textos nuevos del logo se veían en español.
- **Ronda 146**: logos con fondo transparente. Los campos de logo (Ideas para el diseño, paso del logo y cierre en corporativo) dicen que se suba un PNG o WebP con fondo transparente y no JPG. Además `achicarFoto(archivo, lado, alfa)` (`public/panel/miniatura.js`) conserva PNG/WebP en los campos `sinRecorte` (logos): antes un PNG solo seguía siendo PNG si el nombre del archivo tenía «logo»; con otro nombre se pasaba a JPG y perdía la transparencia. El selector de archivos sigue aceptando JPG (no se bloquea).
- **Ronda 145**: consola → Diseños a medida: botón «Volver a «Ideas para el diseño»» (`POST /api/admin/medidas/<evento>/reiniciar`, `consola.medida`). Para un cliente que ya envió el proyecto (o ya fue aprobado) y quiere cambiarlo: borra `enviado`, `aprobado` y `abierta` de `datos.medida` (o `datos.std.medida`), así su panel vuelve al primer paso y tiene que enviarlo de nuevo. No borra lo completado. No se puede si ya está «Listo» o publicada. El proyecto sale de la lista hasta que se reenvíe.
- **Ronda 139**: panel en el celular: Atrás y Siguiente arriba (`.nav-arriba`, debajo de «Paso X de N»); abajo, el plan con el precio anterior tachado y el botón «Pagar <precio con descuento>» / «Activar» (`#btn-pagar-mini`, mismo armado que la barra de Administración en `pintarBarraPago`). En Administración el botón usa el precio con la promo (`plan.promo.total`) y «Falta activar la invitación» va en rojo.
  - **Para seguir (ronda 139)**: (a) publicar **los dos Workers** (Albunear primero: sin él no hay detalle del plan, firmas ni sincronización de administradores) y purgar la caché; (b) probar en vivo: título «Álbum QR Classic/Platinum», pestaña Libro de firmas (ocultar, mostrar, borrar), Ajustes con el detalle del plan y un acceso nuevo que aparezca en Ajustes → Administradores de Albunear; (c) en Classic el tope es 3 administradores con el titular y Amo Invitar! permite pareja + 3: falta avisar al cliente cuando alguien queda afuera (`omitidos` de `Socios.album` `admins` hoy se ignora); (d) los textos de videos dicen «30 segundos» (los de Albunear), no «30 s»; (e) la rama de Albunear `claude/funny-dijkstra-r8bnrc` todavía no está unida a su `main`.
- **Ronda 139**: Álbum QR dentro de Administración. (1) El título de la tarjeta sigue al plan del álbum: «Álbum QR Classic» / «Álbum QR Platinum» (solo el título; las pestañas no cambian). (2) Pestaña nueva **Libro de firmas** (`tabFirmas` en `public/panel/album-qr.js`; acciones `firmas` y `firma` de `Socios.album`): ver, ocultar, mostrar y borrar las dedicatorias; en planes sin libro muestra el aviso. (3) **Accesos conectados**: la pareja y los administradores de la pestaña Accesos pasan a ser administradores del álbum (`sincronizarAdminsAlbum`, `Socios.album` `admins`): al crear o vincular el álbum, al dar o quitar un acceso y al abrir el álbum. No aplica a eventos Duo. El tope lo pone el plan del álbum (Classic 3, Platinum 5, el titular cuenta). (4) **Ajustes**: antes de «Ajustes del álbum» va el detalle del plan («Estado · Activo», «Plan Classic», fechas de subida y vencimiento, fotos y videos), que arma Albunear ya traducido (`info.plan`, `src/lib/plan-detail.js` allá); si Albunear suma características al plan, aparecen solas. Requiere publicar también Albunear (ronda 139).
- **Ronda 138**: subtítulo de testigos/padrinos en las demos solo en boda y 15/Sweet 16 (`src/datos/demos.js`; en los demás eventos el campo sigue en el panel, con un ejemplo según el evento: `EJEMPLO_ROL` en `esquemas.js`). Subtítulo vacío → `render.js` quita el renglón. `/medida/`: si la invitación venía de un modelo de catálogo (`datos.modeloAnterior`) y no se envió el proyecto, aviso «¿Prefieres un modelo de catálogo?» con «Volver a <modelo>» (guarda, `POST /modelo` y vuelve al panel con todo lo completado).
- **Ronda 137**: vuelven los padrinos de los infantiles, baby shower y revelación, ahora editables: «Los Papás» (Cars, Monster, Peppa; paso «Papás») y «Círculo de amor» (Celeste y Rosa en infantil y baby shower, Revelación; Celeste/Rosa infantil lo fijan con `porEvento.infantil.textosTodos`). `CON_PADRINOS` incluye infantil, babyshower y revelacion; la sección va en Deluxe. Títulos en todos los idiomas (`eventos-nuevos.js`, «Circle of Love» en inglés). Travel: textos de viaje por defecto en español para canciones e Instagram (`textosDemo`, con «Ayúdame/mi hashtag» en 15, cumple, bautismo y comunión).
- **Ronda 135**: regalos no acumulables entre Amo Invitar! y Albunear.
  - Invitación Basic que vino con un álbum Platinum (`datos.vinculo.albunear`) y pasa a Deluxe: no se crea el Classic incluido; `crearAlbumIncluido` llama a `ALBUNEAR.vincularAlbum` y ese mismo álbum Platinum queda como el de la invitación (sección Álbum QR, Administración → Álbum QR). Si Albunear no responde, no hay alternativa con código de regalo.
  - Classic de una Deluxe que el cliente pasa a Platinum en Albunear (o álbum de un evento Duo): Albunear ya no ofrece la invitación Basic de regalo; entra a la que tiene con `Socios.entrarInvitacion({ evento, email })` y `estadoInvitacion({ evento })` (`src/socios.js`).

### Ronda 185 (segunda parte)
- Organizador de mesas: plano fijo en el celular («Mover plano» / «Fijar plano»), «Busca tu mesa» en lugar de «QR», sin la casilla del
  dibujo, vista de administrador y «Ver como el cliente» (consola: `?cliente=1`, header `x-como-cliente`).
- Invitaciones → Mesas: sub-pestañas Organizar / Busca tu mesa / Estilo. El estilo se guarda en `datos.admin.estiloMesa` y la página
  `/mesa/<id>` usa entonces `paginaBuscar` del organizador. Módulos compartidos: `public/comun/mesas/estilo-editor.js`,
  `tarjeta-qr.js` y `estilo.css`; paletas y tipografías en `GET /api/mesas/estilos`.
- «Mi cuenta» (antes «Mi panel» / «Mis invitaciones»): nombre editable, foto de perfil (R2 `perfil/<usuario>/`, también la de Google)
  y cerrar la cuenta (`/api/cuenta/perfil`, `/api/cuenta/foto`, `/api/cuenta/cerrar`; los pedidos quedan, la cuenta queda anónima).
- Web: `/control-de-acceso` nueva, `/organizador-de-mesas` renovada (capturas en `public/sitio/web/img/mesas/`), menú «Recursos»,
  íconos en «Invitaciones», pie en 4 columnas y 4 notas nuevas en Ideas. Producto: «Organizador de mesas y control de acceso con QR».

### Ronda 186 · Álbum QR vendido en Amo Invitar! (Albunear detrás)
- **Producto `album`** (`PRODUCTOS['album-classic']` 25 y `['album-platinum']` 59 en `src/catalogo.js`, editables en la consola;
  promos con `album-classic` / `album-platinum`). Se crea con `POST /api/tienda/empezar { producto: 'album', tipo, nombres, fecha, plan }`
  (cuadro de la web: botones de `/album` con `data-producto="album"` y la tarjeta «Álbum QR» en «Adicional», `crear-invitacion.js`).
- **Prueba gratis:** al abrir el panel con un dueño (cuenta con acceso), `albumVenta` (`src/index.js`) llama a `Socios.ventaAlbum` de
  Albunear: crea el álbum en Gratis (30 fotos, 48 h, marca de agua), con `brand`/`seller = 'amoinvitar'`. Sin sesión, el panel pide entrar.
- **Pago:** el mismo de las invitaciones (`/api/tienda/cotizar` y `/comprar` con el borrador; `estadoProducto` cobra el plan elegido,
  `datos.albumPlan`; de Classic pagado a Platinum, la diferencia). `cumplirPedido` anota el plan pagado y `publicarEvento` deja
  `paquete = classic | platinum` y pasa el álbum de Albunear a ese plan (`album { accion: 'plan' }`).
- **Panel propio** `/album/panel/<id>` (`src/album-qr/pagina.js`, `public/comun/album/panel.js` + `panel.css`): Resumen (plan, anillo de días,
  contadores), el álbum completo (`vistaAlbumQr` en modo empresa, sin borrar ni links a Albunear), planes para activar o pasar a
  Platinum y datos del evento (editables hasta pagar; después, «Solicitar cambio»). API: `apiAlbum` (GET/PUT `/api/panel/<id>` y
  `/albumqr`). `/panel/<id>` redirige ahí. «Mi cuenta» lo lista («Álbum QR») y al eliminarlo se borra también en Albunear.
- La limpieza automática de vencidas (`src/purga.js`) no toca los Álbum QR: vencen con su plan en Albunear.
- **Aviso de vencimiento** (`avisarAlbumes` en `src/purga.js`, tarea de las 4): pide a Albunear el vencimiento real (`album info` →
  `expiresAt`) y manda `mailAlbumVence` 30, 15, 7 y 1 día antes (en la prueba gratis, además, invita a activarlo). Queda anotado en
  `datos.album.avisos`.
- **Venta oculta mientras se prueba:** `ALBUM_VENTA = false` en `scripts/sitio/construir.mjs` (la página /album lleva a Albunear) y en
  `crear-invitacion.js` la tarjeta «Álbum QR» de «Adicional» solo aparece con `?albumventa=1` (queda en ese navegador; `?albumventa=0` la
  oculta). Para abrirla al público: `ALBUM_VENTA = true` en construir.mjs y sacar la condición en crear-invitacion.js.
- El panel tiene su propia zona con scroll (`.ap-scroll`): el CSS del panel deja el body sin scroll.
- El manual del panel (`/ayuda/panel/`) sumaba espacios en una línea en cada `npm run sitio`: corregido (ronda 186).
- **Ronda 186 b · panel propio** (`public/comun/album/panel.js`): como el de las invitaciones (menú lateral / pestañas), Slideshow y ZIP arriba,
  Resumen igual a Albunear, QR y Link (tarjetas para imprimir, ver álbum y Momentos, slideshow para compartir: también en el álbum de las
  invitaciones Deluxe), Moderar con la clave, Ajustes con los datos del evento y los textos automáticos (`info.textos` de Albunear),
  Permisos (`accesosEvento`, los mismos accesos de las invitaciones, sincronizados con Albunear), avisos «Mejorar plan» y «Powered by».
  `album-qr.js` en modo `externo` devuelve sus piezas en vez de la caja.
- **Ronda 186 b · página /album nueva (vista previa):** `npm run sitio` arma `album` (la pública, con Albunear) y `album-venta` (fuera del
  sitemap). `src/sitio/nuevo.js` sirve `album-venta` en /album solo con `?albumventa=1` (cookie `ai_album_venta`; `?albumventa=0` la apaga).
  Sin logos de Albunear (portada, Mejor juntos, Momentos, miniatura `og/album-venta.jpg`), «Amo Invitar vs otras opciones», planes
  Gratis/Classic/Platinum con precios en la moneda del visitante, aviso para profesionales (a albunear.com/profesionales) y botón de la
  cabecera «Crear mi álbum».
- **Ronda 186 b · demo propio:** `/album/panel/demo` (`paginaDemoAlbum`, `public/comun/album/demo.js` + `demo.css`) con la tarjeta del QR
  primero (botones `data-demo-album`). `POST /api/album/demo` (`demoAlbumQr`) pide a Albunear `Socios.demoAlbum` (la copia de su demo,
  se borra a las 3 h) y crea un evento de demo acá (`datos.demo`; sin pagos ni accesos; se borra en la tarea de las 4).
- **Para abrir la venta al público:** `ALBUM_VENTA`/página: hacer que `album` sea la versión de venta (en construir.mjs, `paginaAlbum(true)`
  con slug `album`) y sacar la condición `?albumventa` de `crear-invitacion.js`.
- **Ronda 186 c · abierto al público:** /album es la página de venta (sin vista previa: `paginaAlbum(true)` con slug `album`, miniatura
  `og/album.jpg` solo con Amo Invitar!) y la tarjeta «Álbum QR» de «Adicional» se ve siempre (`ALBUM_VENTA = true` en los dos lados).
- **Marca de agua del plan Gratis:** en los álbumes vendidos acá (`events.seller = 'amoinvitar'` en Albunear) es el logo de Amo Invitar! y
  «amoinvitar.com» (Albunear manda `planFeatures.watermark = 'amoinvitar'`; la dibuja su `public/js/media.js`).

## 5. Probar en la compu

- `npm run local` levanta http://localhost:8787 con base en memoria.
- Ayudas que existen **solo** en `scripts/servidor-local.mjs`:
  - `/__publicar?id=&slug=&paquete=`: publicar sin pagar;
  - `/__mails`: los últimos mails;
  - `/__tareas`: correr la tarea diaria;
  - `/__borradores?dias=N`: recordatorios como si pasaran N días;
  - `/__ingreso?id=&dias=N`: simular un ingreso viejo;
  - `/__socios`: la puerta para Albunear.
- Superadministrador local: `ADMINS=jefe@ejemplo.com`. Se entra con `/auth/enlace` y el link que aparece en `/__mails`.
- El idioma del panel sale de la cookie `idioma` (por ejemplo `es-ar`, `en`); sin ella, por la IP (en la compu, inglés).
- Verificar con `node --check` los JS tocados y mirar capturas con Playwright (Chromium ya instalado).

## 6. Pendiente

- Traducciones viejas del panel: quedan unas 125 frases por idioma sin traducir. `npm run panel:i18n` muestra cuántas.
- Albunear: los pasos «para conectar todo» de su `CLAUDE.md` (links con país, moneda en `crearAlbum`, eventos nuevos).
- «Últimos mensajes» vacío que vio el dueño como administrador: no se pudo reproducir. Probablemente fue la caché
  (archivos del panel sin versión). Si vuelve a pasar, versionar los js/css del panel.
- **Ronda 143**: avisos flotantes (panel, tablero Pro, a medida, consola, editor de diseño) con puntas casi rectas (8px) en lugar de píldora; en el celular, arriba de la barra de pago.
- **Ronda 148**: en Administración (Resumen, Enviar y Respuestas), el aviso «El plan gratis solo permite recibir confirmaciones de hasta N invitados» sale de lo pagado (Gratis activada o borrador en Gratis: `enGratis` en `admin.js`), no del plan necesario: prender algo de Basic sin pagarlo no lo quita. El servidor ya cortaba las confirmaciones según lo pagado (`topeConfirmaciones`).
- **Ronda 149**: `/medida/` (a medida, corporativa y STD a medida) con selector de país/idioma (`selector-pais.js`) y el precio del producto en la barra; en el celular van en una segunda línea y el logo es el corto (a!). Black, Rockabilly y Vintage: el marco de la foto de cada lugar lleva el `data-si` (sin foto no queda el marco vacío). Miniatura al compartir (`miniatura.js`): el tamaño de los nombres se mide con el dibujo real de las letras (Dantina, Amsterdam), centrado del bloque con la fecha, y `miniatura.oscuro`/`colorNombres` en `modelo.json` para los modelos oscuros (Black negro con letras blancas, ByN, Disco, Corporativo, Marino, Esmeralda, Oro); la firma lleva 'r149' para que se vuelva a armar. Tarjetas STD/foto: el horario se pide solo si el diseño lo muestra (ninguno hoy). Motor (`secciones` en `render.js`): una `section`/`.site-section` que solo envolvía secciones (Música + Instagram Wall/Álbum QR en Black…) se quita si se apagaron todas las de adentro y no queda texto. Se borró `boda/ivan-y-rocio/` del bucket del sitio viejo (la copia viva sigue en Hostinger).
- **Ronda 150**: «Link y miniatura» tiene el campo `miniatura.nombres` («Nombres» en boda, «Nombre» en los demás), ya escrito con los de la invitación (`nombresInvitacion` en el panel: vacío = sigue a los de la invitación) y editable; es el texto de la imagen al compartir (el título del link sigue con los nombres de la invitación). Se ve solo con «Imagen y nombres» o sin ninguna foto (condición nueva `vacio` en `cumple`, panel y servidor).
- **Ronda 151**: bloqueo/PIN y Buscá tu mesa de Black con los nombres en negro (`COLOR_DE` en `estilo-nombres.js`). Con Dantina y dos nombres, ❤ en lugar de & (`conCorazon`): en bloqueo/PIN, mesa, portada del PDF de mensajes y la miniatura al compartir (`nombresMiniDefecto` en el panel; se vuelve a armar sola).
- **Ronda 152**: `/mi-cuenta` y `/entrar` pasan por el Worker con el país de la IP en `data-pais-ip` (no `data-pais`: `sitio.js` escribe texto dentro de los `[data-pais]`); `sitio.js` lo usa si todavía no hay cookie `ai_sede`. Miniatura al compartir: `web/img/og/mi-cuenta.jpg` (1200×630) con sus `og:*` en las dos páginas.
- **Ronda 153**: Administración → Enviar, arriba: las tarjetas complemento generadas y pagadas (Save The Date tarjeta/foto, también la a medida entregada; agradecimiento) con Descargar, Enviar por WhatsApp y Compartir… (`tarjetasParaEnviar` en `panel.js`, `ctx.tarjetasEnviar` en `admin.js`). No en los productos sueltos.
- **Ronda 160**: la web con el nombre de cada página en el idioma y el país de su carpeta (`src/sitio/slugs.js`, tabla revisada con el dueño): `/us/en/weddings`, `/br/casamentos`, `/fr/mariages`, `/ar/casamientos`, `/cl/matrimonios`, `/es/bautizo`, `/mx/mis-xv`, `/corporativa` (antes `/empresarial`, en todo el español), artículos de `/ideas/`, legales en otros idiomas, `invitation-<modelo>`, `create-invitation-<evento>`… El nombre interno sigue siendo el de siempre (archivos en `t/<clave>/<página>.html`). `nuevo.js`: cualquier nombre conocido (el viejo en español o el de otro idioma, como queda al cambiar de país) redirige con 301 al de la carpeta; canonical, hreflang, links internos (`href="{{R}}/…"`) y el sitemap usan `slugDe`. «Crear invitación» recibe el evento en `data-crear-evento` (la dirección ya no lo trae en español). Graduación: sin cambio de link; textos con graduados, egresados, egreso y promo/promoción (traducidos).
- **Ronda 161**: links cortos de las invitaciones: `amoinvitar.com/juana-y-pedro` (también en el dominio propio de un profesional Studio). Todo en `src/lib/links.js`.
  - Toda invitación que se guarda sin estar publicada lleva `datos.linkCorto = true` (`almacen.guardarEvento`). Las publicadas antes no tienen la marca y siguen con `/<tipo>/<link>`; no se les ofrece otro link.
  - `/<tipo>/<link>` sigue funcionando también para las nuevas (los dos caminos abren la misma invitación).
  - El link corto es único entre todas las invitaciones (`almacen.slugEnUso`, índice `migrations/0008_link_corto.sql`) y no puede ser un nombre reservado: rutas de la app, carpetas de `public/`, páginas de la web en todos los idiomas (`todosLosSlugsWeb()` en `src/sitio/slugs.js`) ni carpetas o páginas de la raíz del sitio viejo (bucket LEGADO).
  - Al publicar (`publicarEvento` o la consola), si el link de un borrador viejo ya no sirve corto, se publica con `/<tipo>/<link>` (`linkCorto = false`).
  - Propuesta (servidor: `/api/panel/<id>/slug?s=` vacío devuelve la primera libre): dos nombres con el «y» del idioma (y, and, e, et, und, en); una persona, con una palabra corta del evento (martina-15, martina-xv en México, mateo-bautismo / bautizo en España, sweet16, formatura…). En los cumpleaños va la edad, si está en la portada (juan-40, leo-5). Corporativo: el nombre del evento. Si está ocupado: con el año, el orden inverso, -2, -3…
  - Todo lo que arma el link usa `rutaInv` / `rutaDeFila`: panel (`rutaTipo()`), admin.js, Mis invitaciones, tablero profesional, consola, tienda, diseño propio, mails internos, PIN y entrada del dueño.
  - Los 404 de `/<algo>` salen sin caché, por si es un link que todavía no se publicó.
  - Albunear no cambia: identifica todo por el id del evento y sus links a la web de Amo pasan por las redirecciones de la ronda 160.
- **Ronda 162**: «Solicitar cambio» dentro del sistema (como Albunear), en lugar de WhatsApp.
  - Al publicar quedan fijos el link, los nombres y las fechas (estas dos últimas, como antes). En el panel, cada campo fijo tiene «Solicitar cambio»: abre una ventana con todos los campos fijos y lo que tienen ahora, más el motivo (obligatorio). Se envía con `POST /api/panel/<id>/cambio`; uno nuevo reemplaza al pendiente; hasta 3 por día. El campo muestra «Cambio pedido: «…» · Pendiente de revisión» y la ventana, los pedidos anteriores con la respuesta del equipo.
  - Al equipo le llega un mail (`ADMINS`, o `SUPPORT_EMAIL`) con lo que cambia, el motivo, el mail del cliente (responder = contestarle) y el link a la consola `/admin#pedidos-cambio`. La consola tiene la pestaña «Pedidos de cambio» (y el contador en Resumen): «Aplicar» o «Rechazar» con nota opcional y «Avisar al cliente por mail».
  - Aplicar: cambia la invitación (con la fecha recalcula `inicio`), el álbum de Albunear vinculado toma nombres y fecha (`Socios.album(…, { accion: 'datos' })`), queda en el registro de la consola y le llega al cliente un mail en su idioma (`mailCambioResuelto`, 7 idiomas). Con marca blanca de un profesional no se manda mail (lo ve en el panel).
  - Un link cambiado no se pierde: queda en `links_viejos` y lleva con 301 al de ahora (también `/<tipo>/<link>` y en el dominio propio). Nadie más lo puede usar. Lo mismo al cambiar el link desde la consola o desde el panel del administrador.
  - Tablas nuevas en `migrations/0009_pedidos_cambio.sql` (`pedidos_cambio`, `links_viejos`), aplicadas en producción con `d1 execute --file`.
- **Ronda 159**: /ejemplos-a-medida → «Invitación web a medida»: 13 ejemplos nuevos con su nombre (Dana y Euge, Sabri 40, Inés, Agus y Juli, Martina, Flor y Maxi, 60 años en la cancha, Alma, Mari y Ariel, Baltazar, Vanesa, Andrea y Juan, Faustina) dentro del mismo celular dorado que las Save The Date web (`web/img/ejemplos/inv-<nombre>-marco.webp`, 600 × 1248: la captura llena la pantalla del marco del dueño, arriba y centrada, y el marco va encima). Se borraron `inv-1/2/3.webp`.
- **Ronda 158**: Álbum QR. Pestañas en este orden: QR y Link · Fotos · Momentos · Libro de visitas · Diseño · Moderar · Ajustes. Libro de visitas: «Libro de mensajes (PDF)» y «Libro interactivo (HTML)», armados con el mismo código de Albunear (`FW.guestbookPdf` / `FW.guestbookHtml`, con el diseño del álbum) en una página oculta de este dominio, `public/panel/albunear/libro.html` (carga `/album-recursos/i18n|js|css`: nada de albunear.com ni su aviso de cookies; con profesionales, sin la marca de Albunear). «Descargar todo (ZIP)» es el ZIP maestro como en Albunear: Fotos, Videos (sin las de Momentos), Libro de visitas (PDF + HTML) y Mensajes de voz (MP3 + «Escuchar.html»); `zip.js` acepta archivos armados en el navegador (`{ blob, name }`). Los archivos de la página oculta se copian a la ventana del panel antes de entrar al ZIP (si no, client-zip no los reconoce: «Failed to fetch»). Después: el Álbum QR abre en «QR y Link»; el libro en PDF lleva logo + albunear.com debajo de la hoja (con aire) y el HTML también (marca blanca: nada); fuentes y logo de `/album-recursos` con su tipo y `access-control-allow-origin: *` (el HTML descargado las pide desde la compu); caché de `/album-recursos` con `?r=158` y scripts de `libro.html` con `?v=158` (subirlos si cambian los archivos de Albunear).
- **Ronda 157**: control flotante (música e idioma): arriba a la izquierda salvo en los modelos con `"flotante": "abajo"` en su `modelo.json` (Travel, Romantic, Celeste, Rosa y Monster: arriba pisaba texto o el marco/adornos y abajo queda libre); ahí va abajo a la izquierda y el menú de idiomas se abre hacia arriba (`flotante.css`, `bloques.js`, `datos.js` pasa `modelo.flotante`). Se revisaron los 14 modelos con algo debajo de la esquina (portada a 390 px); en los demás arriba estaba libre o abajo también pisaba.
- **Ronda 156**: Álbum QR → pestaña **Momentos** (después de Fotos), como en Albunear: contador «n de 400», texto según boda/otro, Cargar fotos (ventana: elegir momento o crear uno, fotos achicadas en el navegador a 1600 px + miniatura de 480, WebP o JPEG, de a 6), Ver álbum, compartir, Ajustes del álbum (visible para invitados, descarga, slideshow, fotos de invitados), filtros por momento, vista, y por momento cargar/renombrar/subir/bajar/borrar; en cada foto me gusta, fijar y borrar. Las fotos se suben siempre por el Worker (`destino.via` → `/album-recursos/api/up`), sin depender del CORS del bucket (`pasarAAlbunear` manda el cuerpo sin copiarlo, con `duplex: 'half'`). En Classic se ve todo desactivado con «🔒 El álbum Momentos está incluido en el álbum Platinum. Pasar a Platinum». Se quitó el botón «Álbum Momentos» de Fotos. Travel: el título del lugar/fecha adicional (sin avión arriba) vuelve a tener aire y no pisa la barra azul.
- **Ronda 156 (web)**: página `/album` al día con Albunear: 12 funciones (libro de visitas con voz, álbum de los invitados, Momentos, invitación web de regalo), sección «Álbum Momentos» con las fotos de muestra de Albunear (`web/img/momentos/`), comparativa con «Libro de visitas digital», «Mensajes de voz» y «Álbum de momentos ordenado», y preguntas nuevas (Momentos, clave del álbum). «Libro de firmas» pasó a «Libro de visitas» en toda la web (también /profesionales), traducido a los 6 idiomas.
- **Ronda 155**: Travel: los títulos con Amsterdam Four (escalas del boleto y títulos de sección; no los nombres) más chicos y con aire, y en el celular cada momento del itinerario entra en su recuadro (letra 16/15 px y corte de palabras largas). Va en `modelos/travel/estilo.css`, con `!important` porque `amsterdam-four-font.css` (compartido) fija los tamaños así.
- **Ronda 154**: Administración → Álbum QR igual que el panel nuevo de Albunear (`album-qr.js`).
  - Pestañas: Fotos · **QR y Link** (una sola: el QR a la izquierda y el link con el mensaje para WhatsApp a la derecha) · **Libro de visitas** (antes «Libro de firmas») · Moderar · Diseño · Ajustes. Sin «Ver álbum» en la línea del título. El banner «Pasa tu álbum a Platinum» va al final, dentro del marco blanco.
  - Fotos: «Álbum de los invitados» + contador, párrafo y Cargar fotos (página del invitado; en el celular solo el ícono) · Ver álbum (`/album/<slug>`, todas las fotos) · Álbum Momentos (Platinum) · compartir.
  - Diseño: estilos de 4 filas en 4 filas («Ver más estilos») y dos portadas con **encuadre por dispositivo** (computadora 16:9 y celular 9:19,5, `encuadrar()`): la del álbum (`encuadre { pos, posM }`) y la de Momentos (`momentos { que }`). En Classic, «Subir foto» desactivado con «🔒 La foto de portada está incluida en el álbum Platinum.».
  - Ajustes: **Clave del álbum** (Classic y Platinum, `ajustes { accessCode }`). Va en el mensaje para WhatsApp y en la invitación: `datos.album.clave` se actualiza al abrir el álbum y al guardar, y el componente `album-qr` la muestra arriba del álbum (`album.clave`, 7 idiomas).
  - Libro de visitas: «Permitir a los invitados enviar mensajes» (`guestbookOpen`), mensajes de voz con reproductor y «Mensajes de voz (ZIP)» en Platinum; en Classic, desactivado con «🔒 Los mensajes de voz están incluidos en el álbum Platinum.».
  - Si Albunear todavía no tiene la versión nueva, guardar la clave o el libro avisa «disponible en unos minutos» en lugar de «Guardado».
  - Marca blanca: este Worker sirve también `/album/<slug>` y `/momentos/<slug>` (y `/api/momentos/…`) por `Socios.fetch`; pasa solo las cookies `fw_*` del álbum (sesión del invitado, clave) y devuelve sus `set-cookie`; el cuerpo de las subidas va sin copiarlo (subida por el Worker si la red no llega a R2, `api/up`) y con `cf-connecting-ip` (tope de intentos de la clave por dirección).
  - Del lado de Albunear (rama `claude/amoinvitar-2-0-polish-crk8fn`): `Socios.album` suma `ajustes { accessCode, guestbookOpen }`, `encuadre { posM }` y `momentos`; Momentos y el álbum de los invitados aceptan el prefijo `x-socio-base`. Lo publica el dueño de Albunear.
- **Ronda 147**: el cliente ve en la vista previa todo lo que prende, en cualquier plan; los invitados, solo lo pagado.
  - `planVista` también para invitaciones publicadas/activadas (antes devolvía lo pagado): usa el mayor entre lo pagado y lo necesario. «gratis» del motor sale de ese plan (antes de `ev.paquete`: una Gratis activada con la cuenta regresiva prendida la cobraba y no la mostraba). Publicada con algo sin pagar: aviso «pendiente» (`conAvisoDueno`, fuera del panel). La página pública sigue con `recortarSinPagar`.
  - Sobre de apertura: al prenderlo, la vista previa se recarga esa vez con el sobre (`?sobre=1`, `verSobre` en el panel).
  - Condiciones anteriores de Gratis/Basic solo para invitaciones ya activadas: un borrador (`paquete === 'borrador'`) sin `reglas` pasa a las nuevas al abrir el panel o ir a pagar (`sellarReglas`).
  - El tope de invitados de la lista corre solo mientras el plan necesario sea Gratis (con la lista, que es Premium, carga sin tope).
- **Ronda 146**: cobros de Gratis/Basic corregidos y reglas nuevas de los planes.
  - Errores (nuevas y ya creadas): «Incluir fotos» de los lugares y la foto de la confirmación (`fotosOn.lugares`, `fotosOn.rsvp`) y el sobre de apertura (`portada.sobre`) son Premium (`paquete: 'premium'`, insignia y cobro al prenderlos; antes la vista previa mostraba la foto de muestra sin cobrar). Vienen apagados; si nunca se tocaron, `interruptoresPlan` (GET del panel) los deja como el plan pagado o necesario (prendidos en Premium/Deluxe o si ya hay fotos de lugares). En Gratis, la galería y la cuenta regresiva muestran «Basic» (`basicFijo`, `insigniaNivel(n, fijo)`). La Save The Date que se prende sola con lo Premium queda marcada (`std.auto`) y se apaga si ya no queda nada Premium (después, solo a mano). Las que se prendieron solas antes de esta ronda no tienen la marca.
  - Reglas nuevas, solo para invitaciones creadas desde esta ronda (`datos.reglas = 146`, `reglasNuevas`, `conReglas146`): Gratis hasta 20 invitados/confirmaciones (`limiteGratis`, `plan.topeGratis`, aforo máx. 20) y solo «¿asiste?»; restricciones, alcohol, niños y traslado son Basic (`planGratis`); «Pedir un mensaje» es Premium y viene apagado. Las anteriores siguen con 35 y todo como estaba. `planNecesario`/`recortarSinPagar` usan cualquier campo `planGratis` (antes solo la cuenta regresiva).
  - Travel sin «Subtítulo» en el panel (`sinSubtitulo` en su modelo.json). Web y catálogo: «Online desde hoy y hasta N posteriores al evento», 20 invitados, «Preguntas en la confirmación» (Basic) y «Libro de mensajes» (Premium) en planes, tabla, funciones y preguntas frecuentes.
- **Ronda 145**: /profesionales: botón «Prueba gratis» en la portada (va al formulario con Event Studio Duo elegido) y el nivel Pro dice «Empezar gratis». Tipografías del panel (cambiar diseño) y de /medida/: Dantina y Amsterdam más chicas (`ESCALA_FUENTE`, también en /medida/) y la muestra «Abc» con alto fijo y recortada, para que ninguna se salga del botón.
- **Ronda 144**: Save The Date con panel propio y tarjetas sin pagar bloqueadas.
  - Tarjetas sueltas (STD, foto, agradecimiento): ya no se cobran dos veces (`estadoProducto` saca el propio producto de los complementos). En el panel, sin pagar, «Generar tarjeta» queda desactivado y en lugar de descargar/compartir/link sale un aviso con «Ir a pagar» (`tarjetaPagada`, `avisoPagarTarjeta`). Los administradores siguen pudiendo generar.
  - STD tarjeta a medida y STD web a medida sueltas: paso a paso en `/medida/<id>` (sin el paso «Secciones»), como la invitación a medida; el panel aparece cuando el diseño está listo.
  - Como complemento (invitación de catálogo, a medida y corporativa): la STD web (catálogo) y las dos a medida ya no se cobran en la invitación. El paso STD muestra «Crear Save The Date» (campo `crearStd`): un modal con tipo de evento, nombres y fecha precargados (editables) crea el producto suelto (`/api/tienda/empezar`), lo vincula (`POST /api/panel/<id>/vincularStd` → `datos.std.vinculado`, y en la STD `datos.origen`) y lo abre en otra pestaña; queda en Mis invitaciones y se paga en su panel. Después el paso solo muestra «Editar / administrar Save The Date» (campo `stdVinculado`). Tarjeta y foto del catálogo siguen dentro de la invitación. Invitaciones que ya tenían pagada o enviada una STD web/a medida siguen como antes (`stdLegado`); los eventos de profesionales también.
  - «A medida» traducido en el panel.
- **Ronda 163** (Albunear y lo que toca acá): las páginas públicas de Albunear llevan el nombre en el idioma de su carpeta (`/us/pricing`, `/de/preise`; japonés y chino en inglés; `album-de-casamiento-qr` en AR, UY y PY), con 301 desde cualquier nombre conocido. El slideshow pasa a `/slideshow/` (`/pantalla/` sigue andando) y Momentos es `/momentos/` (álbumes en español, portugués o catalán) o `/moments/` (los demás). Acá: `/moments/<slug>` se sirve igual que `/momentos/` (marca blanca, `paginaAlbum`) y `moments`, `slideshow` y `pantalla` quedan reservados en los links cortos (`src/lib/links.js`). El slideshow del panel toma `screenUrl` de Albunear, así que se acomoda solo.
- **Ronda 164**:
  - **Cambios de diseño (colores y tipografía):** el pedido al equipo (`avisarDiseno`) sale solo si el complemento está prendido (`complementos()` del esquema) y pagado (`datos.extras` con `diseno`, `paleta` o `tipografia`, la misma regla que la consola). Antes alcanzaba con marcar «cambiar»: llegaban pedidos de clientes que lo apagaron o no lo pagaron. Si lo paga después de publicar (tienda, tipo `mejora`), el pedido llega con el pago (`opcionesTienda.avisarDiseno`). Recién ahí el paso queda cerrado como «enviado».
  - **Links de los mails:** `origenPublico(env, url)` usa `SITE_URL` cuando el pedido llega por `app.`, `www.`, `panel.amoinvitar.com` o `workers.dev` (por ejemplo, los webhooks de pago): los links de los avisos al equipo, del pedido de cambio, del diseño a medida y el que se devuelve al publicar ya no salen con app.amoinvitar.com. El dominio de un profesional y la compu se respetan.
  - **Selector de idioma de las pantallas sueltas** (PIN, lista de invitados, «Buscá tu mesa», recepción): no cambiaba el idioma porque en un `onchange` escrito en el HTML `URL` es `document.URL` (un texto) y `new URL()` fallaba. Ahora usa `window.URL` / `window.location` (`src/lib/idioma-pagina.js`).
  - **Diseño a medida en la consola:** «Aprobado · esperando pago» hasta que paga; recién pagado, «Aprobado · en diseño» (orden: por aprobar, en diseño, esperando pago, listos). Pagado = la invitación dejó de ser borrador; la Save The Date a medida dentro de una invitación, con su complemento en `datos.extras`. En el panel del cliente, esa Save The Date aprobada sin pagar pide «Completar el pago» (antes decía «ya estamos creando»).
- **Ronda 172 · Administración reorganizada (`public/panel/admin.js`):** Resumen nuevo (`vistaResumen`, estilos `.rs-*` en `panel.css`): anillo con los días que faltan; «Cierre de la lista» (fecha de cierre o, sin cierre, la del evento; con aforo muestra los lugares libres); conteo Invitados/Asisten/No asisten/Sin respuesta (sin lista: Respondieron a todo el ancho y las otras dos abajo); barras de Canciones, Mensajes y Recordatorios (candado si el plan no las trae, «Desactivado» si están apagadas; Recordatorios solo con lista); tarjeta Save the Date (solo si está incluida y activa) con WhatsApp, Compartir, Descargar JPG e Imprimir tarjeta (`imprimirTarjeta`: 10×15, A5, A4 o 4 por hoja); Organizador de mesas, Álbum QR y Recepción siempre, con candado si no están en el plan. La STD ya no sale en Enviar (`tarjetasEnviar({ sinStd: true })`). Pestaña «Accesos» → «Permisos». Recordatorios sale de Respuestas a su propia pestaña (solo con lista): texto, botones en tanda y una fila por invitado. Respuestas en escritorio: tarjetas en grilla (como en el celular) en lugar de la tabla que se salía del marco. Mesas: «Buscá tu mesa» primero. Música: ayuda para conseguir el MP3 (`nota.mp3` en `esquemas.js`).
- **Ronda 172 · Lista de regalos incluida desde el tablero:** en la ficha («Editar») de cada invitación, «Complementos incluidos (sin cobrar)» suma la casilla «Lista de regalos». Guarda `datos.regaloLista` (ruta `POST /api/admin/eventos/<id>/lista-regalos { activo }`; el guardado del cliente la conserva). Con la marca, `conReglasRegalos` (`esquemas.js`) no le pone Deluxe a la lista y la sección Regalos queda en nivel Basic: ni el plan necesario ni `recortarSinPagar` la cobran. Quitarla vuelve a pedir el plan.
- **Ronda 173 · Números de Respuestas y botones con ícono (`admin.js`):** `conteo()` separa invitados y pases con `usoDe()` (los integrantes van primero; lo que pasa de ellos son pases). «Invitados» (antes «Invitados + pases») con «N sin contar pases»; «Asisten» con «N sin contar pases» en verde; «No asisten» cuenta solo a los invitados que dijeron que no (sin sus pases) y debajo, en rojo, «Hay N pases sin usar» (de los que no van y de los que van con menos). Filtro nuevo «Pases sin usar» y la tarjeta de cada respuesta lo indica. El Resumen usa los mismos números. Íconos nuevos en `ICONOS`: Enviar, Compartir, Administrar, Activar, Pagar, Quitar/Borrar, Libro de mensajes (impresora), links externos.
- **Ronda 173 · Mesas y Recepción sin lista de invitados (siguen siendo Deluxe):** sin lista, cada confirmación con «Sí» es un invitado con sus acompañantes y niños (`datosMesas()` en `admin.js`; `confirmadosSinLista()` en `src/index.js`). La mesa y la llegada se guardan en la misma respuesta (`almacen.marcarRespuesta`; rutas `POST /api/panel/<id>/respuesta-mesa` y `POST /api/puerta` con código `r<id>`). Buscá tu mesa busca entre los confirmados y sus acompañantes; la recepción busca por nombre (sin lector de QR ni pase de entrada, que necesitan el link personal). Mesas cuenta lugares: invitado, acompañantes y niños (si dijo más personas que nombres, «Nombre +1»); el Resumen muestra las personas sin mesa (antes contaba invitaciones). Resumen: cuenta regresiva por días de calendario en la zona del evento, «Hoy es el gran día» y, 24 h después del inicio, «Evento finalizado»; con la lista cerrada, el botón pasa a «Cambiar fecha» (lleva a Editar → Confirmación, `ctx.irAPaso`) y se desactiva cuando el evento ya empezó.
- **Ronda 173 · Niños aparte y pase de entrada sin lista:** los niños no suman en ningún total (mesas, recepción `personasEsperadas`, Resumen); en Respuestas, si la confirmación pregunta por niños (`rsvp.preguntas.ninos` y no es solo para adultos), va un contador «Niños» aparte. Sin lista de invitados y con el pase activado, quien confirma «Sí» recibe su pase: `rsvp()` devuelve `pase` = `/mesa/<id>/pase/r<respuesta>.<firma>` (`firmaPase` en `acceso.js`; página `paseHTML` en `componentes/mesa.js`, con su QR, personas y mesa). La invitación lo muestra al confirmar y lo guarda en el celular (`localStorage ai-pase-<evento>`): queda arriba del formulario de confirmación. La recepción lee ese QR (`codigoDe` en `checkin.js`) y el panel tiene «Copiar pase» por confirmado (para los que confirmaron antes de activarlo). `VERSION_RENDER` 173-1 (rsvp-pasos.js y modal.css ?v=173).
- **Ronda 174 · Administración con menú lateral y lista de invitados nueva:** en la computadora, Administración tiene un menú lateral fijo con cada sección (ícono, nombre largo de `LARGO` y candado si el plan no la trae), como «Editar invitación»; en el celular, una barra blanca fija (`.ad-barra`, sticky dentro de `#admin`, que es el que se desplaza) con las pestañas deslizables, la flecha y un botón ☰ que abre el mismo menú a pantalla completa (`.ad-lateral.abierta`). «Ver la invitación» ya no está arriba: el Resumen empieza con tres accesos rápidos (Ver la invitación · Enviar invitación · Respuestas, `.rs-rapidos`). Pestaña nueva «Invitados» (siempre visible; título «Lista de invitados»): las tarjetas de «¿Quién puede entrar?» sin ventana (`ctx.cajaAcceso`, guarda y rearma la administración al cambiar) y la lista. En «Enviar» ya no se edita la lista (botón que lleva a «Invitados»). `campoInvitados()` (panel.js) se rehízo y lo comparten edición (con el aviso «Si aún no tienes la lista…»), «Invitados» y «Editar lista» de Mesas: filas con nombre/teléfono/familia, selectores de pases y mesa (con «Otra…» y «Mesa N (nueva)»), lápiz (ventana «Cargar/Editar invitado», `abrirDialogo`: un `<dialog>` propio que se puede abrir encima de `#modal`) y tacho; Agregar invitado, subir Excel/CSV/.vcf, elegir de contactos (sin la API de contactos abre la ayuda del .vcf), planilla modelo y «Ayuda» (guía).
- **Ronda 174 · Arreglos:** la barra fija del celular se llamaba `ad-barra`, el mismo nombre que ya usaban el buscador y los filtros de Respuestas y el formulario «Dar acceso» de Permisos: en la computadora quedaban ocultos. Ahora es `.ad-barra-movil` (antes de usar una clase nueva, buscarla en panel.css). «Enviar» ya no muestra el bloque de la lista; el aviso «🔒 Lista cerrada…» va debajo del ejemplo «Rosa recibe…» (`ejemploAcceso`, edición e «Invitados»). Las fotos que dependen de su interruptor «Incluir foto/s» no repiten la insignia del plan (solo el interruptor). Respuestas: las tarjetas ya no muestran el mensaje (está en «Mensajes»), y la mesa y la llegada guardadas en la respuesta (sin lista) no salen como columnas.
- **Ronda 174 · Dominio propio (profesionales):** `origenEvento()` (src/index.js) da el dominio propio activo del profesional (Studio, sin DEMO) para el link de la recepción, los pases sin lista (al confirmar y «Copiar pase») y el panel arma «Buscá tu mesa» con `S.empresa.host`. `/mesa/…` (Buscá tu mesa y pase) y `/puerta/…` ya estaban permitidos en el dominio propio (`PERMITIDO_EN_DOMINIO`). Probado en local con `x-host`.
- **Ronda 174 · Números de los contadores:** los números grandes del Resumen, Respuestas y Recepción (`.rs-anillo-num strong`, `.rs-grande strong`, `.rs-n strong`, `.rs-barra-num`, `.rs-dato strong`, `.ad-numero strong`) van en Playfair Display 700 (catalogo.css) con números alineados (`lnum`; por defecto Playfair baja algunos, como el 3). Se probó antes Cinzel Decorative (el 1 parecía una «I» y el 0 una «O») y Cinzel (muy fina). Los textos («Hoy es el gran día», «Cerrada») siguen con la letra del panel.
- **Ronda 174 · Save The Date:** el nombre se salía del círculo o del marco en Cinema, Sky y Lila (y quedaba justo en Garden): su `ancho` (el máximo antes de achicarse, con `ajustar`) era más grande que el círculo. Bajado en `tarjetas.std.tarjeta` y en cada `porEvento.<tipo>.tarjetas` (Cinema 1350, Sky 1400, Lila 1350, Garden 1250). Los modelos con tarjeta por tipo de evento tienen su propia `porEvento.<tipo>.tarjetas`: revisar las dos. Una tarjeta ya generada no cambia (se vuelve a abrir desde «Volver a editar (administración)»). Resumen: con la Save The Date activa y sin generar, se muestra su vista previa dibujada en el momento (`ctx.previaStd`, `stdPendiente` en panel.js) y «Generar tarjeta» (lleva a la sección `std`).
- **Ronda 174 · Fichas de tarjetas en el Resumen:** `tarjetasResumen()` (panel.js) arma una ficha por tarjeta activa: Save The Date (del modelo, con foto, web o a medida) y agradecimiento. Estados: lista (descargar, compartir, imprimir), pagar (generada sin pagar: «Ver tarjeta»), pendiente (vista previa con `previaTarjeta(clase)` y «Generar tarjeta», que lleva a su sección), web (con su panel vinculado: «Ver y editar Save The Date» en otra pestaña; sin vincular: «Crear Save The Date») y medida («Ver el estado»). Con una sola ficha va en la fila de Mesas/Álbum/Recepción; con dos, en su propia fila (`.rs-tarjetas`).
- **Ronda 175 · Save The Date con varias opciones a la vez:** en la invitación, la sección «Tarjeta Save The Date» ya no es una opción única (`std.tipo`): cada opción es una «oblea» con su interruptor (`tipo: 'stdOpcion'`, ids `std.activas.tarjeta|foto|web|medida`) y su contenido se despliega adentro (los campos que siguen con el mismo `grupo`; el panel los mueve a `.oblea-cuerpo`). La tarjeta del diseño (`std.tarjeta`, incluida en Premium y Deluxe) no se apaga al activar otra. La con foto se guarda aparte: `stdFoto` (`diseno`, `disenoOk`, `tarjeta`; clase de tarjeta `stdFoto`, en `/api/panel/<id>/tarjeta`, pagada con `std-foto`). La web a medida es la oblea Web con `std.webMedida`. Helpers en `esquemas.js`: `stdActivas`, `stdWebMedida`, `tipoMedidaStd`, `normalizarStd` (al abrir el panel, las invitaciones de antes pasan de `std.tipo` a `std.activas` y la con foto de `std.tarjeta` a `stdFoto`; se guarda). `complementos()` suma un complemento por opción activa. Al guardar, con la tarjeta del diseño generada solo queda fija esa tarjeta (antes se congelaba toda la Save The Date). Las Save The Date sueltas (productos `std-tarjeta`, `std-foto`) y el paso «Save The Date a medida» siguen con `std.tipo`. El Resumen muestra una ficha por opción activa.
- **Ronda 175 · vínculos por oblea y tarjeta fija en Premium/Deluxe:** la Save The Date con panel propio (web, web a medida o tarjeta a medida, de `/vincularStd`) se guarda en `std.vinculos.web|medida` (`{id, clave, producto}`; `tipoVinculo()`, `stdVinculo()`); el `std.vinculado` de antes pasa a `vinculos.web` con `normalizarStd`. Ya no reemplaza toda la sección: dentro de su oblea aparece «Editar / administrar Save The Date» (`tipo: 'stdVinculado'`, con `vinculo`) y las otras obleas siguen funcionando. En Premium y Deluxe pagos (`ev.paquete`), si el modelo trae la tarjeta del diseño para ese evento, el paso std lleva `fijo: true` (`tarjetaFija`): la sección y la oblea Tarjeta quedan prendidas y sin poder apagarse (el servidor lo fuerza al abrir y al guardar); el cliente decide si la genera. Un borrador que todavía no pagó Premium la tiene prendida pero puede apagarla.
- **Ronda 176 · textos, WhatsApp, modal de pago y Mis invitaciones:** ayudas más cortas (mapa, pases, canciones, hashtag del álbum, envío, recordatorios, accesos; «País de facturación» sin la explicación). Mensajes de WhatsApp por defecto (`admin.js`: `SALUDO_WA` por tipo de evento, `nos()` para el plural): el link va en la misma línea que la frase y en el recordatorio el saludo y la frase van juntos; antes, cualquier evento con dos nombres decía «Nos casamos». El editor del texto pone «Puedes editar el texto…» bajo el título, la explicación de las variables debajo y el campo crece con el texto. Modal de pago: `#modal-cuerpo` con columna `minmax(0, 1fr)` (un texto que no se parte, como el botón de administración con la letra del celular agrandada, estiraba todo el modal). Mis invitaciones: borradores en ocre; «Ver invitación» solo en invitaciones web (`VER` en `mi-cuenta`), «Ver Save The Date» en la STD web, nada en mesas ni tarjetas. Tarjeta STD White: día de la semana y mes a 52 (como la original).
- **Ronda 176 · país de facturación escondido y pruebas del país:** el selector de país va escondido en el panel, la tienda y a medida (`AI_PAIS_COMPACTO` en `public/comun/js/paises-fact.js`): se ve «Facturación: España · Cambiar» y el selector aparece solo al tocar «Cambiar». El cálculo del IVA no cambia (`paisFiscal`: si uno de los dos países es de Europa, gana el europeo). Cada pedido guarda en `detalle` el país de la IP (`paisIp`) y el declarado (`paisDeclarado`); al cobrar con Stripe (aviso o vuelta a «gracias») se suma el de la tarjeta (`paisTarjeta`, de `payment_intents/<id>?expand[]=latest_charge`). La consola muestra los tres en cada pedido.
- **Ronda 172 · Secciones prendidas y apagadas (todos los modelos):** dos pruebas en `scripts/pruebas/`: `marcas-secciones.mjs` (sin servidor: todo texto, foto o botón de una sección dentro de su marca) y `prendido-apagado.mjs` (con el servidor local y `BASE`: cada modelo × tipo × plan, todas las secciones con marcadores y cada una apagada de a una; lo suyo desaparece y lo demás queda). Arreglado: botón «Ver fotos» suelto (Cinema y 40 plantillas más), Hojas Deluxe sin marca de Instagram, foto de Instagram suelta en 8 modelos Premium, Navidad sin marca de Confirmación, foto de Historia con Historia apagada (`datos.js`), y en Aquarella (cumple), Minimal, Esmeralda, Estilo y Marino Premium apagar Dress code se llevaba Canciones e Instagram (`grupos.dress`). Correr las dos pruebas después de tocar plantillas.
- **Ronda 172 · Caché del armado:** `renderGuardado` guardaba la invitación armada 7 días con una clave sin la versión del código: los arreglos de `src/motor` no llegaban a las invitaciones que no cambiaban. Ahora la clave lleva `VERSION_RENDER` (subirla al cambiar el armado). Marco hexagonal de Black: crece con el contenido, sin ciclos (en iPhone, un ciclo de cambios cerraba la página: «Ocurrió un problema varias veces»).
- **Ronda 172 · Organizador de mesas independiente (en prueba, todavía no a la venta):** `src/mesas/` (rutas, API y páginas) y `public/comun/mesas/` (panel). Cada organizador es un evento con `producto: 'mesas'` (`tipo: 'mesas'`, `paquete: 'mesas'`, publicado) y su link vive en su carpeta: `/mesas/<link>` (`datos.mesas.slug`, no usa la columna slug ni el link corto, así no ocupa links de invitaciones; `mesas` va en `RUTAS` de `src/lib/links.js`). Alta de prueba: `/mesas/nuevo` (solo el equipo, `ADMINS`). Panel: `/mesas/panel/<id>` (dueño y coadministradores con su cuenta, el equipo o `?k=<clave>`): Resumen · Invitados (a mano, Excel/CSV/.vcf con `leerPlanilla`, agenda del celular) · Mesas (arrastrar, nombre y lugares por mesa, ubicar automáticamente, lista por mesa, alfabética, tarjetas de mesa, plano, Excel) · Diseño (8 paletas de `src/mesas/estilos.js`, 10 tipografías, foto redonda o ancha, mensaje, idioma) · Compartir (link editable, QR, cartel A4/A5 con la paleta, pases de entrada para imprimir o mandar por WhatsApp) · Recepción (la misma `/puerta/<id>?t=`; para este producto se espera a todos los de la lista) · Accesos (hasta 10, con mail). Pase de cada invitado: `/mesas/<link>/pase?inv=<código>` (el QR lo lee la recepción). Las invitaciones no cambian: su «Busca tu mesa» sigue en `/mesa/<id>`. Falta para venderlo: precio/compra, página en la web y traducciones del panel (las páginas para los invitados ya salen en el idioma elegido).
- **Ronda 172 · Íconos, «Ver datos», billeteras con texto, STD Romantic y Azahara & Edgar:** el paso de textos del render (`src/motor/render.js`) conserva el `<i class="icon-…">` de los botones (se perdía en todos los modelos) y «Ver en la app de Google Maps» siempre lleva el ícono del mapa. `regalos.botonCuenta` pasa a «Ver datos» en todos los idiomas. Billetera digital: el campo acepta link, número o alias; con solo billeteras (sin cuentas) el botón «Ver datos» y la ventana del diseño se quedan (`condiciones()` cambia su `data-si` a `regalos.cuentasOn`; antes salía el botón blanco genérico); si no es link se muestra el dato con botón Copiar (`esLink` en `datos.js`). PIN de la lista: 3 a 6 cifras, comparado como número (los PIN viejos importados de Excel perdieron el 0 inicial). STD Romantic: nombres, «&» (ahora texto, fondo `std-fondo.jpg` sin el &), día y título en Cinzel Decorative sin mayúsculas forzadas; evento, nombre del día, mes, año, «Próximamente la invitación formal» y texto adicional en Moonbeam (`/comun/fonts/catalogo/moonbeam.woff2`, clave `moonbeam` de `tarjetas.fuentes`), engrosada con `grosor` (trazo del mismo color, nuevo en `tarjeta.js`) porque viene en un solo peso. Azahara & Edgar (`ev_f7b001ec94`): importados 52 invitados con código y PIN del sistema anterior, 24 respuestas y 12 canciones (`importado: 'sistema-anterior'`); diseño propio (`propio/ev_f7b001ec94/index.html`) con Ceremonia y Celebración separadas, cada una con su foto. El link viejo `/boda/edgar-y-azahara/` sigue intacto. Álbum: vinculado el Platinum que el cliente ya tenía en Albunear (`14272f8c9b7292237a61`, albunear.com/a/azahara-y-edgar): en Albunear, el código de regalo `amoinvitar:ev_f7b001ec94` apunta a ese álbum y el del Classic creado solo quedó con la nota `amoinvitar-reemplazado:…` (el Classic `ba882b8c61473a60961a` sigue existiendo, sin vínculo). Mudanza (`MUDADAS` en `src/sitio/legado.js`): `/boda/edgar-y-azahara/?inv=…` lleva (302) a `/azahara-y-edgar?inv=…` y su panel viejo `panel.amoinvitar.com/es/boda/romantic/edgar-y-azahara` a `/mi-cuenta`; los archivos siguen en el bucket y se ven como respaldo en `…/edgar-y-azahara-respaldo/` (para reponer, borrar la línea). `datos.albumPropioCliente` hace que Amo Invitar! no le cambie la marca ni sincronice administradores (`sincronizarMarcaAlbum`, `sincronizarAdminsAlbum`). Panel → Respuestas: la columna «Pases» pasa a «Personas» (el invitado incluido; en la lista, los pases son los extra, «Pases extra» también en el celular) y el campo interno `importado` no se muestra.
- **Ronda 171 · Imágenes del diseño a medida:** miniaturas de celular de «Diseño a medida» en «Elige tu diseño» (`public/sitio/web/img/ci/p_a-medida-<evento>.jpg`: boda, 15, bautismo, comunion, cumple, graduacion, babyshower —también revelación—; el resto, `p_a-medida.jpg`; `MEDIDA_EV` en `crear-invitacion.js`). Save The Date web a medida: `p_std-web-a-medida.webp` (web) y `/comun/img/std-medida-web.webp` (panel). Todas con el marco del celular del dueño (300 × 624, la captura recortada a la pantalla del marco). Slideshow de los bloques «Invitación a medida» (precios, páginas de eventos y /diseno-a-medida): 16 ejemplos cuadrados (`web/img/medida/banner-a-medida-1..16.webp`, 1000 × 1000, `MEDIDA_SLIDES` en `construir.mjs`); el slider es cuadrado (`aspect-ratio: 1`).
- **Ronda 170 · Demos con lista de invitados:** las demos Premium y Deluxe se ven como el link personal de un invitado (`demo` en `src/index.js`, `NOMBRE_DEMO`): nombre y apellido según el idioma (Lucía Martínez, Emma Johnson, Ana Silva, Camille Martin, Giulia Rossi, Anna Müller, Emma de Vries, Laia Puig), 2 pases extras y, en Deluxe, la mesa 6. La confirmación y «Sugerir canciones» ya no piden el nombre. Basic sigue abierta (no incluye la lista); las miniaturas (`limpia=1`) tampoco llevan invitado; `&invitado=no` la muestra abierta.
- **Ronda 169:**
  - **Web:** funciones en el orden de prioridad del dueño (`FUNCIONES`, `scripts/sitio/contenido.mjs`), con títulos nuevos («Link personal por invitado + pases», «Organizador y buscador de mesas», «Control de llegadas con QR») y dos nuevas («Envío por WhatsApp + mensaje en un clic», «Playlist de Spotify»). Comparativa: «Lista de regalos simbólica y tienda» en Deluxe y «Sugerencias de canciones» en Premium; tarjetas: Premium suma canciones, Deluxe suma Playlist de Spotify y la lista de regalos (también `RESUMEN_PAQUETES`). Traducido a los 6 idiomas.
  - **Datos bancarios:** en las invitaciones con reglas ≥ 169 (`REGLAS_ACTUALES = 169`, `v.reglas` en la vista), el botón «Cuenta bancaria» del diseño abre la tarjeta de la lista simbólica (marcos, «Copiar», billeteras con «Enviar dinero»). Las ya activadas siguen con la ventana de su diseño.
  - **Confirmación (panel):** fecha límite y aforo en dos renglones; subtítulos (nota `estilo: 'subtitulo'`) Formulario · Ajustes · Saludo al completar el formulario. «Preguntar si necesita traslado» solo con la sección Traslado/Bus (las nuevas no la preguntan sin ella); «Preguntar si toma alcohol» ya no se ofrece (solo la ven, para apagarla, las que la tenían prendida; las nuevas no la preguntan). Nuevos: «Evento solo para adultos» (aviso editable, 180 caracteres; apaga y desactiva la de los niños), «El invitado debe pagar entrada a la celebración» (Premium: título, valor por persona —obligatorio—, detalle de 220 caracteres y datos bancarios propios) y los mensajes finales «si asiste» / «si no puede asistir» (160 caracteres, con el texto por defecto). Se aplican también a las ya creadas.
  - **Confirmación (invitación, `rsvp-pasos.js`):** después de «¿Asistirás?» (si va), un paso por «solo para adultos» y otro por el valor de la tarjeta (título, valor, detalle chico, datos con «Copiar»); los dos piden tildar «Entendido» para seguir. Demos sin la pregunta del alcohol (y sin estos dos pasos).
  - **Canciones con buscador.** Activo (después de probarlo en Laura & Pablo) para las invitaciones con reglas ≥ 169 (nuevas y borradores sin activar) y las demos: `conBuscador(id, datos)` en `src/lib/canciones.js`. Las activadas antes siguen con la ventana «Sugerir canción» de siempre; para pasarlas también, `TODAS.add('canciones')` en `src/lib/pruebas.js`. En la vista previa de un borrador se acepta el envío sin guardarlo (se ve en la página, como en la demo).
    - Invitación (`render.js` → `cancionesExtra`, `public/comun/js/canciones.js` y `.css`): sin ventana; buscador con espera de 350 ms y lista flotante de 5 (tapa, canción, artista, «Elegir»), nombre si la invitación no tiene lista de invitados (se recuerda), el botón del diseño pasa a «Enviar canción». Debajo, «Las más pedidas» (marco blanco del ancho de la playlist): 3 con más votos, quién la pidió primero, votos con corazón, total y cierre; «Ver todas» abre la lista completa para votar.
    - API (`src/rutas/canciones.js`): `GET /api/canciones/buscar?q=` (Deezer y, si no responde, iTunes; sin claves; 3 días en la caché de Cloudflare), `GET/POST /api/canciones/<evento>` (sugerir, votar). Una canción ya pedida no se repite: suma el voto. Sugerencias en `respuestas` (tipo `cancion`, con titulo, artista, tapa y clave) y votos en `canciones_votos` (`migrations/0011_canciones_votos.sql`). Tope 200 por día. En la de prueba se guardan también en borrador.
    - Panel: «Mostrar las más pedidas», «Votos» (atado al anterior) y «Hasta cuándo se reciben canciones» (día del evento, 1, 3 o 7 días antes; `src/lib/canciones.js`). Administración → Canciones: agrupadas con tapa, quién la pidió y votos, ordenadas por votos, con el botón de Spotify.
    - Confirmación: «Preguntar qué canción no puede faltar» (Premium) con el mismo buscador; se guarda con las de la sección. Prenderla prende «Sugerir canciones» y prender la sección prende la pregunta.
- **Ronda 168 · Calidad de las fotos:** `achicarFoto` (`public/panel/miniatura.js`) achica de a mitades con `imageSmoothingQuality = 'high'` (de un salto quedaba dentada; Chrome suaviza en «low» por defecto) y guarda el JPEG al 85 % (antes 80 %). `LADO_FOTO` (`panel.js`): portada, principal y extra a 2000 px (antes 1600) y galería a 1600 (antes 1000): una foto horizontal recortada en vertical o cuadrada en el celular usa solo parte del ancho y con 1000 px se veía pixelada (caso: invitación de Uruguay, Minimal). Las fotos ya subidas no cambian: hay que volver a subirlas.
- **Ronda 167 · Demos por plan:** la demo Basic o Premium muestra solo lo que incluye ese plan. `demo()` (`src/index.js`) pasa la demo por `recortarSinPagar` con el plan de la demo, como una invitación publicada sin pagar lo de más (los complementos cuentan como pagados, se compran aparte), con las reglas de hoy (`reglas: REGLAS_ACTUALES` en `eventoDemo`). Resultado: en Premium ya no sale el botón «Lista de regalos» (es Deluxe); en Basic no salen las fotos de los lugares ni la de la confirmación (son Premium). Las secciones de otro plan ya no estaban en las plantillas `index-basic` / `index-premium`.
- **Ronda 166 · Regalos rearmado (reemplaza la estructura de la 165):**
  - **Panel, paso Regalos** (`src/panel/esquemas.js`): título y texto; después dos interruptores independientes.
    - «Botón datos bancarios» (`regalos.cuentasOn`): apagado, el botón no sale en la invitación. Prendido, trae una fila vacía y la primera es obligatoria (`inicial: 1`, `requerido`). «+ Agregar dato bancario» y «+ Agregar billetera digital» (`regalos.billeteras`: nombre + link). En la ventana de la invitación cada billetera va con su nombre y «Enviar dinero» (abre el link).
    - «Lista de regalos» (`regalos.listaOn`, insignia Deluxe al lado del nombre) con dos casillas excluyentes (`regalos.listaTipo`, opciones `casillas: true`): «Lista de regalos simbólica» y «Lista de regalos de una tienda». Ninguna marcada de entrada; el contenido aparece al elegir una. Simbólica: regalos (`regalos.productos`, con `id` oculto), uso (`regalos.uso`: varias veces / una sola vez), `regalos.conteo`, `regalos.aporteLibre` (prendido de entrada) y, si el botón de datos bancarios está apagado, los datos para la transferencia ahí mismo. Tienda: `regalos.listas` («+ Agregar tienda», la primera obligatoria).
  - **Deluxe para las dos listas** desde la regla 166 (`REGLAS_ACTUALES = 166`, `reglas166`, `conReglasRegalos`). Las invitaciones con reglas anteriores conservan la tienda sin cobro y sus links. `normalizarRegalos` completa `cuentasOn`, `listaOn` y `listaTipo` con los datos viejos (también `regalos.simbolica` de la 165 y una sola tienda en `regalos.lista`); lo usan el panel (GET) y el motor.
  - **Invitación** (`src/motor/render.js`, `regalosExtra`): billeteras dentro de la ventana de datos bancarios del diseño; si el diseño no tiene botón de cuenta (Navidad), se agrega uno blanco sin relleno (`.ai-btn-claro`), igual que el de la lista. Lista simbólica: grilla con tarjeta «Aporte libre», detalle con valor, datos bancarios y billeteras, y **«Ya hice mi regalo»** (nombre, mensaje y email opcional).
  - **Avisos de regalos** (`migrations/0010_regalos_hechos.sql`, `src/rutas/regalos.js`, `/api/regalos/<evento>`, también en el dominio propio): GET da las cuentas por regalo y las respuestas del invitado; POST guarda el aviso (tope 300 por día, 409 si era de un solo uso y ya se regaló) y avisa por mail a los anfitriones (sin cuenta: al mail del borrador; con marca blanca no hay mail). En la grilla: «Regalado» (uso único, botón apagado) o «Regalado N veces» (con conteo). Administración → **Regalos recibidos**: lista, responder (llega por mail si dejó su email y se ve en la invitación, en ese regalo), quitar (libera el regalo de uso único) y CSV. Mails `mailRegaloAviso` y `mailRegaloRespuesta` en 7 idiomas.
  - **Demos**: la demo Deluxe muestra la lista simbólica con las fotos y nombres del demo viejo (`public/comun/img/demo-regalo1..12.jpg`), elegidos por tipo de evento (`src/datos/regalos-demo.js`, nombres en es, en, pt, fr, it, de, nl, ca), precio en dólares pasado a la moneda del país del visitante (`demo` en `index.js`), billetera (Mercado Pago en Argentina, PayPal en el resto) y aporte libre. Basic y Premium siguen con la tienda. Las fotos de stock no se pudieron bajar desde el entorno de trabajo (sitios bloqueados): para infantiles, baby shower, bautismo y comunión se reusaron las mismas 12 fotos con otros nombres.
  - Otros: Beach «Acceso rápido» traducido (`perdiste.acceso`); la ventana de «Vista previa y personalizar» centrada en Edge (`dialog.ci-dialogo[open]` con `position: fixed; inset: 0; margin: auto`); en el panel, las insignias de plan de los interruptores van al lado del nombre.
- **Ronda 165 · Lista de regalos simbólica (Deluxe):**
  - Panel, paso Regalos: interruptor «Lista de regalos simbólica» (`regalos.simbolica`, insignia Deluxe: prenderlo pasa el plan a Deluxe). Con él prendido se ocultan los campos de la lista de la tienda y aparecen el texto opcional (`regalos.simbolicaTexto`) y los regalos (`regalos.productos`: foto redonda y centrada sin encuadre —`circulo: true`, 640 px—, nombre y precio escrito con su moneda; hasta 40). Los datos bancarios son los de siempre (`regalos.cuentas`).
  - Invitación: el botón «Lista de regalos» del propio diseño abre una ventana a pantalla completa dentro de la invitación (sin salir; el «atrás» del celular la cierra). Tiene la grilla de regalos (2, 3 o 4 columnas), y «Regalar» muestra el valor y los datos para la transferencia, todo con «Copiar». Se arma en `src/motor/render.js` (`listaSimbolica`, antes de `textos`), con `public/comun/css/regalos.css` y `public/comun/js/regalos.js`. Toma las clases del título y del botón del diseño; si no contrastan sobre blanco (diseños oscuros), el JS usa un tono oscuro del mismo diseño. Los diseños sin ese botón (Navidad) reciben uno con el estilo de otro botón del diseño.
  - Prendida la simbólica, la lista de la tienda no se muestra aunque haya quedado cargada (`datos.js`). Sin Deluxe pagado, los invitados no la ven (`recortarSinPagar`) y ven lo que había antes.
  - Textos de la invitación (`regalos.regalar`, `valor`, `copiar`, `copiado`, `transferencia`, `concepto`, `volverLista`, `volverInvitacion`, `gracias`, `simbolicaTexto`) en todos los idiomas (voseo en es-ar); textos del panel en js-*.json.

### Ronda 185 (2) · Preguntas por momento y chino simplificado
- **Confirmación**: switch «Preguntar a qué momentos del evento asistirá» (`rsvp.preguntas.momentos`, apagado; se ve con la
  ceremonia en otro lugar o con el lugar libre). Una pregunta Sí/No por lugar con su título (`rsvp.momento`), en el orden
  de la invitación; el lugar libre solo a quienes lo ven. Campos fijos `momento_previo/ceremonia/celebracion` (mismas
  columnas en Respuestas para todos). Con el switch prendido no se repite la pregunta automática del lugar libre (ronda 141).
- **Chino simplificado (`zh`)** como idioma adicional: `src/textos/idiomas/zh.js`, `eventos-nuevos.js`, corporativo,
  acceso, textos fijos de los modelos (`estaticos.js`, columna 8 = `ZH`), fechas `zh-CN`, banderas `cn`/`sg`.
  Fuentes: `public/comun/fonts/zh/` (Ma Shan Zheng y Noto Serif SC en trozos por rango, OFL) + `public/comun/js/fuentes-zh.js`,
  que a cada texto con caracteres chinos le suma la de respaldo (caligrafía para las manuscritas, serif para las de títulos);
  solo se cargan en invitaciones vistas en chino (y «Busca tu mesa»/pase en chino). Las letras latinas siguen con la letra del diseño.
  «Busca tu mesa»: en chino alcanza con 2 caracteres y se busca dentro del nombre. Las demos de la web no tienen chino.

### Ronda 185 · Organizador de mesas en la web, bloqueado hasta pagar, y el mismo plano en las invitaciones
- **Web**: tarjeta «Organizador de mesas» en la pestaña «Adicional» de todos los eventos (`crear-invitacion.js`, imagen
  `img/ci/p_mesas.webp`): «Personalizar» y «Probar» abren el mismo cuadro (tipo, nombres, fecha). Página nueva
  `/organizador-de-mesas` (`paginaMesas()` en `construir.mjs`; capturas en `web/img/mesas/`), con nombre en cada idioma
  (`src/sitio/slugs.js`) y link en el pie («Recursos»). `AmoCrear.medida(slug, titulo, 'mesas')` abre el cuadro del organizador.
- **Sin pagar**: se arma y se ve todo, pero copiar links, WhatsApp, compartir, descargar e imprimir piden activar (candado
  ocre y ventana «Se habilita al activar»; `sinPagar()`/`data-pago` en `public/comun/mesas/panel.js`). Las páginas públicas,
  los pases y `/puerta` del organizador no abren sin pagar. El paso «Activar» del Resumen ya hecho queda sin botón.
- **Invitaciones**: la pestaña Mesas usa el mismo plano (`public/comun/mesas/plano.js` + `plano.css` + `iconos.js`), guardado en
  `datos.admin.plano/anfitriones/vistaPlano` (servidor: `limpiarPlano`). «Recepción» pasa a «Control de acceso», con el diseño
  del organizador (cifras, filtros, buscador, Excel) y el QR del link a la vista (también en el organizador).
- **Consola**: «Organizador de mesas y control de acceso» como complemento de regalo (`datos.mesasRegalo`, acción
  `mesas-regalo`): habilita Mesas y Control de acceso sin Deluxe. El precio (29 €) se edita en Precios y promos.
- Control de acceso: logo más chico; en Pro/Studio (barra blanca) el botón de ayuda se ve. Tipos nuevos del organizador:
  infantil, baby shower y Navidad.

### Ronda 184 · «Organizador de mesas y accesos» (producto independiente, a la venta)
- **Compra**: `/mesas/nuevo` (o `POST /api/tienda/empezar` con `producto: 'mesas'`): tipo de evento, nombres (dos en
  bodas) y fecha, como las invitaciones. Nace en borrador (`producto: 'mesas'`, `paquete: 'borrador'`); se arma todo y se
  paga con «Activar» (`PRODUCTOS.mesas`, 29 € de lista, editable en la consola → Precios). Al pagarlo `publicarEvento` lo
  deja `publicado`. Sin activar, «Busca tu mesa», los pases y el control de acceso no se abren (solo el dueño, con `?k=`).
  Activo, los nombres y la fecha quedan fijos: «Solicitar cambio» usa los mismos pedidos de cambio de la consola.
  `/panel/<id>` de un organizador redirige a `/mesas/panel/<id>` (así sirven los links de mails y pedidos).
- **Datos**: los nombres y la fecha van en `datos.nombres` y `datos.celebracion` (como las invitaciones; `normalizar` en
  `src/mesas/index.js` pasa los viejos). Plano en `datos.mesas.plano = { mesas: [{ n, nombre, forma, sillas, x, y, rot }],
  elementos: [{ tipo, etiqueta, x, y, w, h, rot }] }`; la mesa de cada invitado es `invitados.mesa = n`; los anfitriones
  (novios o agasajado, con los nombres del evento) en `datos.mesas.anfitriones = { a, b }`.
- **Panel** (`public/comun/mesas/panel.js` + `plano.js`, con `/panel/panel.css`): barra verde, menú lateral, pestañas
  deslizables con ☰ y flecha; Resumen (cuenta regresiva, invitados y mesas, paso a paso, compartir «Busca tu mesa», pases
  y control de acceso) · Invitados (la misma lista de las invitaciones) · Mesas (plano o lista; redonda, larga, principal,
  cuadrada, imperial y ovalada; elementos del salón; mover, girar, duplicar, nombre, insertar varias; asientos sin número
  que se pintan; arrastrar invitados; en el celular barra de abajo y «Sentar» + tocar la mesa; ubicar automáticamente;
  imprimir plano, invitados por mesa, lista alfabética y carteles) · Diseño y ajustes (datos del evento, idioma con pt-br
  y pt-pt, link, foto con encuadre y zoom, paletas, tipografía, vista previa) · QR (tarjeta con el diseño dibujada en
  canvas, WhatsApp, compartir, descargar, imprimir en 10×15, A5, A4, 2 o 4 por hoja, Carta) · Enviar pases (filtros,
  buscador, enviado/lo abrió, WhatsApp, copiar, ver QR, enviar a todos uno tras otro, imprimir en planchas de 4, 6 u 8) ·
  Control de acceso · Permisos (pareja y hasta 3 administradores con cargo).
- **Control de acceso** (`src/componentes/checkin.js`, también el de las invitaciones): el diseño del dueño: barra verde con
  logo, idioma y ayuda; tres cifras; buscador con «Escanear QR»; filtros; abajo «Actualizar», el botón grande del QR y
  «Excel de llegadas».
- Textos del panel en los 6 idiomas (`i18n-panel.mjs` ahora lee también `public/comun/mesas/`).

### Ronda 183 · Consola: filtro de vencimiento y email libre
- Invitaciones: filtro «Vencimiento» (vencen en 7/15/30/60/90 días, ya vencidas, con borrado programado) y orden
  «Vencimiento». La columna Vence muestra «Ilimitada» y, en rojo, «se borra dd/mm» con los avisos enviados.
- Consultas: «✉ Escribir un email» (a cualquier dirección) y «✉ Responder con la plantilla» en cada consulta
  (`ventanaLibre` en `public/admin/index.html`; `GET/POST /api/admin/mail-libre`, `mailLibreAdmin` en `superadmin.js`).
  Idioma de la plantilla (10 variantes, propone el de la consulta por su página o país), para, asunto, título, mensaje
  con barra de formato (`formatoLibre` en `src/lib/email.js`: **negrita**, *cursiva*, links, imágenes, colores,
  subtítulos, listas), botón con link, su mensaje al pie, vista previa, prueba a mi mail. Al enviar, la consulta queda
  respondida y el envío en el Registro.

### Ronda 182 · Avisos antes del borrado automático
- `src/purga.js` (`avisarYBorrar`, cron `0 4 * * *`): cada invitación publicada tiene su fecha de borrado en
  `datos.recuerdo.borrado = { fecha, avisos }`: el día siguiente al vencimiento, pero **nunca antes de 30 días desde el
  primer aviso** (las ya vencidas o que vencen pronto sin aviso se postergan). Mails 30, 15, 7 y 1 día antes
  (`mailBorradoAviso`, textos `borradoAviso` en `email-textos.js`, 7 idiomas) con las 3 formas de conservarla (PDF,
  página para descargar, permanencia ilimitada) y la recomendación de descargar las respuestas. Clientes: accesos y
  pedidos del evento; profesionales: los dueños de la cuenta (nunca el cliente final). Si cambia la fecha o el plan y el
  vencimiento se corre, vuelve a empezar. Reemplaza al aviso viejo «sale de línea» (`avisosVencimiento`, 30/7/1, solo
  clientes), que ya no se llama.
- No se tocan: permanencia ilimitada, borradores e invitaciones del sistema anterior mudadas (`MUDADAS` de
  `src/sitio/legado.js`, `datos.sistemaAnterior` o `datos.albumPropioCliente`). Las del sitio viejo (bucket LEGADO)
  no están en la base: el borrado no las ve.
- Probar en la compu: `/__purga?dias=N` (adelanta el reloj N días) y `/__sql` (POST con SQL) en `servidor-local.mjs`.
- El anexo de encargo de tratamiento y Términos §9 aplican a todas las cuentas profesionales (Pro, Studio y Event Studio Duo).

### Ronda 181 · Borrado automático al vencer, marca blanca hasta el vencimiento y anexo de encargo de tratamiento
- **Borrado automático** (`src/purga.js`, cron diario `0 4 * * *`): las invitaciones publicadas cuyo vencimiento
  (`venceEvento`, según el plan) pasó hace más de un día se borran del todo con `almacen.eliminarEvento` (respuestas,
  invitados, regalos, votos, pedidos de cambio, links viejos, envíos, claves de `app_state` y los archivos de R2 en
  `eventos/<id>/`, `propio/<id>/` y `propio/<id>std/`). Para clientes y profesionales por igual; las de permanencia
  ilimitada (2099) y los borradores no se tocan. Hasta 200 por día; cada una queda en `admin_log`
  (`evento.vencido.borrado`, admin «automático»). El borrado del tablero Pro y de las demos usa la misma función.
- **Marca blanca por invitación** (`datos.empresa.marcaBlanca`, ver `docs/empresas.md` §14g): si el profesional no
  renueva, las invitaciones publicadas con el pase vigente la conservan hasta vencer.
- **Anexo legal «Encargo de tratamiento»** (`/info/encargo-de-tratamiento`, 7 idiomas): el acuerdo con los profesionales
  (art. 28 RGPD), con Amazon SES (UE, Irlanda) como proveedor de los mails a invitados; enlazado desde Términos §9.

### Ronda 180 · Datos en la UE, textos legales, portugués de Portugal e IVA para profesionales
- **Fotos y archivos en la UE**: el bucket `amoinvitar-media` estaba en Norteamérica (ENAM). Se creó `amoinvitar-media-eu`
  con **jurisdicción UE** (`wrangler r2 bucket create … --jurisdiction eu`), se copiaron los 2.021 archivos con su tipo y
  caché (por la API de Cloudflare, `copiar.mjs` en el scratchpad de la sesión) y el binding `MEDIA` apunta al nuevo
  (`"jurisdiction": "eu"` en `wrangler.jsonc`). El bucket viejo queda como respaldo hasta confirmar que no falta nada.
  D1 (`amoinvitar` y `albunear`) corre en WEUR; `albunear-media` está en WEUR (sin jurisdicción); `amoinvitar-legado`
  (sitio viejo) sigue en ENAM.
- **Textos legales** (`scripts/sitio/legales/`, 7 idiomas): privacidad con proveedores por categoría (subencargados),
  dónde se guardan los datos, sección «Inteligencia artificial» (no se entrena IA con contenidos de clientes ni invitados)
  y «Eventos con menores» (el organizador es responsable, consentimiento de padres o tutores, borrado a pedido en un mes);
  cifrado en la sección de seguridad. RGPD: pedido de borrado de padres o tutores. Fechas `fechaPriv`/`fechaRgpd`.
- **Portugués de Portugal** (`pt-pt`) separado del de Brasil (`pt`): `src/lib/portugal.js` (`aPortugal`, la misma de la
  web, ahora compartida) arma los textos de las invitaciones (`diccionario('…','pt-pt')`, con `PT_FIJOS`), los textos fijos
  de los modelos y los mails a clientes de Portugal (`TEXTOS_MAIL['pt-pt']`). El panel ofrece «Portugués» (Portugal) y
  «Portugués (Brasil)», también como idioma adicional (bandera de Portugal o de Brasil). Una invitación nueva desde la web
  de Portugal nace en `pt-pt`; las demos de Europa usan `pt-pt`. Las invitaciones creadas antes del 17/12/2026 se leen con
  la variante correcta (`portuguesCorrecto` en `src/almacen.js`, sin tocar la base): Portugal por zona horaria, bandera
  elegida o país de alta; idiomas adicionales en portugués con bandera de Portugal o de eventos en Europa (con sus
  traducciones y su bandera). Al guardarse quedan con `ptRevisado` y desde ahí manda lo que elija el cliente.
- **/profesionales**: «¿Los precios incluyen IVA?» solo en las carpetas de países de la UE (`data-solo-ue`, lo quita
  `componer` en `src/sitio/nuevo.js`): sin IVA; España +21 %; otro país de la UE con IVA intracomunitario válido, sin IVA
  (inversión del sujeto pasivo); sin número, el IVA de su país.
- Panel: el ejemplo de lugar «Estancia La Soñada» con nombre propio en cada idioma; web: nombres de los ejemplos a medida
  con «&» y «60 años en la cancha» traducido.

### Ronda 179 · Ticket prolijo, «Mostrar número de mesa» e idiomas en las demos
- **Ticket del invitado**: la forma es un SVG dibujado con la medida real (`aiTicket` en
  `lista-de-invitados-universal_v2.0.js`, se redibuja con `ResizeObserver`): trazo limpio, sin las uniones de las máscaras.
  Menos margen, nombre más chico y textos cortos: «Pases extras: 2», «Mesa: N° 6» (`lista.*` en todos los idiomas).
- **Mostrar número de mesa** (casilla en la lista de invitados del panel, junto a familias y teléfonos; `acceso.verMesa`,
  por defecto prendida). Apagada, la mesa no llega a la invitación (ni al ticket, ni al RSVP, ni al CSV). Con el pase de
  entrada activo (`admin.checkin`), el pase muestra la mesa igual (ticket compacto y ventana del QR).
- **Demos de la web con 3 idiomas** (`idiomasDemo` en `src/index.js`): el de la web, inglés (español si la web está en
  inglés) y portugués (francés si está en portugués). Banderas: el principal con la del país de la carpeta; inglés con
  Reino Unido (países de Europa) o Estados Unidos; portugués con Portugal (Europa) o Brasil; español y francés con España
  y Francia. En las demos no se cambia solo el idioma por el del navegador (`data-sin-auto`).

### Ronda 178 · Ticket del invitado y fin de la cuenta regresiva
- **Ticket del invitado** (`lista-de-invitados-universal_v2.0.js` → `window.aiTicket`, estilos `.ai-tk*` en `comun/css/modal.css`):
  el bloque con nombre, pases y mesa ya no usa el HTML de cada modelo (`data-bloque-invitado-inner`): es un ticket blanco
  con borde y texto negros, igual en todos los diseños (letra Jost local). Con pases o mesa lleva muescas a los costados y
  una fila por dato; solo con el nombre es más bajo; los nombres largos pasan a dos renglones. La forma son dos capas con
  máscaras (`mask-composite`). Textos: «Pases extras reservados: 2» (`lista.pasesExtras` con mayúscula + número) y
  `lista.mesa`.
- **Pase**: si confirmó y el anfitrión activó el pase, el ticket pasa a la versión compacta (ícono QR, «Mi pase de
  entrada», nombre y botón «Abrir QR», texto nuevo `rsvp.form.abrirQR`). El botón no lleva borde, fondo ni sombra del
  diseño. `pintarTicket` no pisa el pase si ya está.
- **Fin de la cuenta regresiva** (`comun/js/invitacion.js`): al llegar a cero, o si ya pasó al abrir la invitación, se
  esconde el contador (`#clock-b`, `.flip-countdown` o la caja de `#days`…`#seconds`) y su título, y va un mensaje con el
  color y la letra del título: bodas «Felizmente casados» (`cuenta.finBoda`), el resto «Gracias por acompañarme»
  (`cuenta.finMe`) o «…acompañarnos» con dos nombres o en empresariales (`cuenta.finNos`). Se achica hasta que entra
  (como mucho 2 renglones en el alto del contador). Lo que se esconde lo marca el servidor con `data-ai-cuenta`
  (`data-t="cuenta.*"` y los `data-si="cuenta.activa"` sin frases, links ni fotos); el «falta» suelto de Minimal también.
- `VERSION_RENDER` `'178-1'`; `modal.css`, `rsvp-pasos.js` y la lista con `?v=178`.

### Ronda 177 · Títulos de secciones con letras manuscritas
- Con Dantina, Amsterdam Four, Great Vibes, Sacramento, Fleur De Leah, Passions Conflict, Ruthie o Montez (la del modelo o la
  que se le cambie), los títulos de las secciones van «tipo título» escriba como escriba el cliente: mayúscula en cada
  palabra principal y minúscula en los conectores de todos los idiomas (y, de, en, tus, and, of, da, et…): CONFIRMACIÓN →
  Confirmación, Dress code → Dress Code, COMPARTE TUS FOTOS → Comparte tus Fotos. En mayúsculas se salían de la pantalla. Los nombres y la portada
  se respetan como se escriban (Compromiso tiene los nombres con una ruta de título: quedan afuera).
- En todos los modelos, si un título igual no entra en el ancho (una palabra larga), se achica la letra (hasta 60 %); si
  achicar no lo arregla (líneas decorativas de «Save the date»), queda como estaba.
- `src/motor/render.js`: `textos()` marca los títulos (`data-ai-tit`) y un script chico mira la fuente real, cambia el texto
  (`.ai-tit-tc`) y ajusta el tamaño. Revisado modelo por modelo a 360 px con «CONFIRMACIÓN». `VERSION_RENDER` = '177-5'.

- **Nombres** (todas las fuentes): con la primera letra de cada nombre en mayúscula («paula» → «Paula», «Juan pablo» →
  «Juan Pablo»), menos las partículas en el medio (María de los Ángeles); escritos todo en mayúsculas se respetan y el resto
  de cada palabra no se toca (McDonald). `nombrePropio` en `src/lib/estilo-nombres.js` (en `armarVista` y `nombresDe` de
  `src/index.js`: invitación, acceso, mesas, pase) y su copia en `public/panel/panel.js` (tarjetas). No en empresariales.
- **Cinzel Decorative** (Romantic): la regla de las manuscritas en los títulos y en todos sus textos cortos, sin las mayúsculas
  forzadas del diseño (Date and Time, Add to Calendar, la cuenta regresiva: Days/Días); los nombres quedan afuera (`data-ai-nom`).

## Ronda 187 — Álbum QR más práctico en el celular, aviso del borrador y recordatorios
- **Panel del Álbum QR** (`public/comun/album/panel.js`, `.css`):
  - En el celular, «Slideshow en vivo» y «Descargar todo» van en la barra blanca del menú, en una segunda línea (siempre a mano). En la computadora siguen arriba del contenido.
  - Menú de acceso rápido abajo (celular), como el del organizador de mesas: Compartir (mensaje con el link), Slideshow, **Tomar foto** (botón verde: abre la página de los invitados con `?camara=1`, donde Albunear muestra un botón grande que abre la cámara), Ver álbum y Ver QR (modal con la tarjeta QR para escanearla desde la pantalla).
  - La barra verde va por encima de la barra blanca (`.barra { z-index: 40 }` en `public/panel/panel.css`) en **todos los paneles** (invitaciones, organizador de mesas y álbum): el selector de idioma abierto ya no queda tapado.
- «Descargar todo (ZIP)» pasó a **«Descargar todo»** (también en el panel de invitaciones y en Albunear). Sin fotos, videos ni mensajes, avisa «Nada para descargar aún» antes de abrir «Guardar como».
- **Aviso del borrador** (`avisoBorrador` en `public/panel/panel.js`): al volver a entrar a una invitación sin pagar, un aviso flotante explica que se puede activar hoy y seguir cambiándola hasta el día del evento («Activar ahora» / «Entendido»). Se cierra solo a los 14 s (se pausa si lo tocan), no sale en la primera visita y se repite como mucho cada 3 días en ese navegador.
- **Recordatorios** (`src/recordatorios.js`, `ACTIVAR`): el 1.º y el 2.º (con cupón) suman como segundo párrafo que se puede activar hoy y seguir modificándola hasta el día del evento, en los 10 idiomas de los mails, en plural o singular.
- **/album**: debajo de «Ver planes para profesionales», «Se gestiona desde» + logo de Albunear.
- Albunear (mismo día): marca de agua del plan Gratis más visible (70 %, más grande, sombra marcada; la miniatura lleva su propia marca, solo el logo), «Descargar todo» en el álbum de los invitados (`/album/<slug>`) y la hoja de «Tomar foto» (`?camara=1`).
- **Ronda 187 b:** «Slideshow en vivo» y «Descargar todo» volvieron arriba del contenido también en el celular (a pedido del dueño), sin
  salirse de la pantalla. En Albunear, los álbumes de Amo Invitar! (`brand = 'amoinvitar'`) muestran a los invitados la marca de Amo Invitar!
  (logo, ícono, amoinvitar.com y su política de privacidad) en la página del invitado, el álbum, Momentos, la tarjeta QR y el libro de visitas
  (ver `CLAUDE.md` de Albunear, ronda 187 b). El «Powered by Albunear» del panel del cliente y «Se gestiona desde» de /album siguen.
- **Ronda 187 c · invitados con Google en los álbumes de Amo Invitar!:** el botón «Continuar con Google» vuelve a aparecer en sus álbumes,
  ahora con la pantalla de Google de Amo Invitar!. `GET /auth/google/album?slug&back&code` (`googleAlbum` en `src/rutas/cuenta.js`) guarda
  la cookie `ai_gg` y va a Google con el mismo `/auth/google/vuelta` de «Mi cuenta» (no hay que registrar nada nuevo en Google). A la vuelta,
  `Socios.invitadoGoogle` de Albunear crea o encuentra al invitado (mismo `google_sub`) y se vuelve a la página del invitado con `#gt=<token>`.
  La vuelta solo puede ser una página `/a/…` de amoinvitar.com o albunear.com.
