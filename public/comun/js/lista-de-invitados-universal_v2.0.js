console.log("Script universal cargado");
const params = new URLSearchParams(window.location.search);
const rawId  = (params.get("inv") || params.get("id") || "").trim();


// README (ronda 178): el bloque del invitado (nombre, pases, mesa) y su pase se ven como un ticket, igual en todos los modelos
// (fondo blanco y texto negro, para no depender de los colores de cada diseño). Se achica si solo va el nombre.
window.aiTicket = function (o) {
  var el = function (tag, cls, txt) { var x = document.createElement(tag); if (cls) x.className = cls; if (txt != null) x.textContent = txt; return x; };
  var ICONOS = {
    pases: '<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate(-40 12 12)"><path fill="currentColor" d="M1.5 7.5h21v3a1.6 1.6 0 0 0 0 3v3h-21v-3a1.6 1.6 0 0 0 0-3z"/><rect x="6.5" y="9.6" width="11" height="4.8" rx=".8" fill="none" stroke="#fff" stroke-width="1.4"/></g></svg>',
    mesa: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><circle cx="12" cy="12" r="5.2"/><rect x="9.5" y="2" width="5" height="2.4" rx=".6"/><rect x="9.5" y="19.6" width="5" height="2.4" rx=".6"/><rect x="2" y="9.5" width="2.4" height="5" rx=".6"/><rect x="19.6" y="9.5" width="2.4" height="5" rx=".6"/></svg>',
    qr: '<svg viewBox="0 0 48 48" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="3.2"><path d="M3 13V3h10M35 3h10v10M45 35v10H35M13 45H3V35"/><rect x="11" y="11" width="10" height="10"/><rect x="27" y="11" width="10" height="10"/><rect x="11" y="27" width="10" height="10"/><path d="M27 28h4v4M35 27v4M27 37h4M35 33v4h2" /></svg>'
  };
  // README (ronda 179): la forma se dibuja en SVG con el tamaño real (trazo limpio, sin las uniones que dejaban las máscaras)
  var SVG = "http://www.w3.org/2000/svg";
  var forma = function (w, h, g, m) {
    var i = g / 2, x0 = i, y0 = i, x1 = w - i, y1 = h - i, ym = h / 2, r = m.r, n = m.n, p = m.p, s = m.s;
    var A = function (rad, x, y) { return " A" + rad + " " + rad + " 0 0 0 " + x + " " + y; };
    var d = "M" + (x0 + r) + " " + y0;
    if (p) d += " L" + (x0 + p - n) + " " + y0 + A(n, x0 + p + n, y0);
    d += " L" + (x1 - r) + " " + y0 + A(r, x1, y0 + r);
    if (s) d += " L" + x1 + " " + (ym - s) + A(s, x1, ym + s);
    d += " L" + x1 + " " + (y1 - r) + A(r, x1 - r, y1);
    if (p) d += " L" + (x0 + p + n) + " " + y1 + A(n, x0 + p - n, y1);
    d += " L" + (x0 + r) + " " + y1 + A(r, x0, y1 - r);
    if (s) d += " L" + x0 + " " + (ym + s) + A(s, x0, ym - s);
    return d + " L" + x0 + " " + (y0 + r) + A(r, x0 + r, y0) + " Z";
  };
  var capa = function (cls, medidas, corte) {
    var c = el("div", "ai-tk-capa" + (cls ? " " + cls : ""));
    var sv = document.createElementNS(SVG, "svg"); sv.setAttribute("class", "ai-tk-svg"); sv.setAttribute("aria-hidden", "true");
    var ruta = document.createElementNS(SVG, "path"); sv.appendChild(ruta);
    var linea = corte ? document.createElementNS(SVG, "path") : null; if (linea) { linea.setAttribute("class", "ai-tk-corte"); sv.appendChild(linea); }
    var dibujar = function () {
      var w = c.offsetWidth, h = c.offsetHeight, g = 2.5; if (!w || !h) return;
      sv.setAttribute("viewBox", "0 0 " + w + " " + h);
      ruta.setAttribute("d", forma(w, h, g, medidas));
      if (linea) linea.setAttribute("d", "M" + medidas.p + " " + (medidas.n + 6) + " V" + (h - medidas.n - 6));
    };
    c.appendChild(sv);
    var f = el("div", "ai-tk-in"); c.appendChild(f);
    if (window.ResizeObserver) new ResizeObserver(dibujar).observe(c);
    else { window.addEventListener("resize", dibujar); setTimeout(dibujar, 0); }
    return [c, f];
  };
  var raiz = el("div", "ai-tk");
  var conDatos = !o.pase && (o.filas || []).some(function (f) { return f && f.texto; });
  var atras = capa("ai-tk-atras", { r: 13, n: 5, p: 30, s: 0 });
  raiz.appendChild(atras[0]);
  var frente = capa("ai-tk-frente", { r: 14, n: 6, p: o.pase ? 30 : 34, s: conDatos ? 10 : 0 }, !o.pase), cont = frente[1];
  raiz.appendChild(frente[0]);
  if (o.pase) {
    raiz.classList.add("ai-tk-pase");
    var q = el("span", "ai-tk-qr"); q.innerHTML = ICONOS.qr;
    var txt = el("span", "ai-tk-pase-txt");
    txt.appendChild(el("strong", "", o.titulo));
    txt.appendChild(el("span", "ai-tk-pase-nom", o.nombre));
    if (o.mesa) txt.appendChild(el("span", "ai-tk-pase-mesa", o.mesa)); // README (ronda 179): en el pase la mesa va siempre
    txt.appendChild(el("span", "ai-tk-boton", o.boton));
    cont.appendChild(q); cont.appendChild(txt);
    return raiz;
  }
  var filas = (o.filas || []).filter(function (f) { return f && f.texto; });
  raiz.classList.add(filas.length ? "ai-tk-datos" : "ai-tk-solo");
  var nom = el("p", "ai-tk-nombre", o.nombre); nom.id = "nombre";
  cont.appendChild(nom);
  filas.forEach(function (f) {
    var p = el("p", "ai-tk-fila"); if (f.id) p.id = f.id;
    var i = el("span", "ai-tk-ico"); i.innerHTML = ICONOS[f.icono] || "";
    p.appendChild(i); p.appendChild(el("span", "", f.texto));
    cont.appendChild(p);
  });
  return raiz;
};

document.addEventListener("DOMContentLoaded", () => {

  const config = window.INVITACION_CONFIG || {};
  const url    = config.csv || null;

  const txtFaltaCSV    = config.txtFaltaCSV    || "Falta configurar CSV";
  const txtErrorCSV    = config.txtErrorCSV    || "Error cargando datos. Actualizar la p\u00e1gina";
  const txtPasesPrefix = config.txtPasesPrefix || "";
  const txtPaseExtra   = config.txtPaseExtra   || "Pase extra";
  const txtPasesExtras = config.txtPasesExtras || "Pases extras";
  const txtMesaPrefix  = config.txtMesaPrefix  || "Mesa: N\u00b0";
  const txtPinError    = config.txtPinError    || "PIN incorrecto. Intent\u00e1 nuevamente.";

  // README (ronda 178): arma el ticket del invitado dentro de #bloque-invitado
  const mayus = (x) => String(x || "").charAt(0).toLocaleUpperCase() + String(x || "").slice(1);
  function pintarTicket(bi, nombre, cantidad, mesa) {
    if (!bi) return;
    if (bi.querySelector(".rp-pase-tarjeta")) { bi.style.display = "block"; return; } // ya confirmó: su pase va en lugar del ticket
    const filas = [];
    if (cantidad > 0) filas.push({ id: "pases", icono: "pases", texto: mayus(cantidad === 1 ? txtPaseExtra : txtPasesExtras) + ": " + cantidad });
    if (mesa) filas.push({ id: "mesa", icono: "mesa", texto: txtMesaPrefix + " " + mesa });
    bi.replaceChildren(window.aiTicket({ nombre, filas }));
    bi.style.display = "block";
  }

  function esperarBloques(callback) {
    const bi = document.getElementById("bloque-invitado");
    const bg = document.getElementById("bloque-general");
    if (bi || bg) { callback(bi, bg); return; }
    let intentos = 0;
    const intervalo = setInterval(() => {
      const bi = document.getElementById("bloque-invitado");
      const bg = document.getElementById("bloque-general");
      intentos++;
      if (bi || bg || intentos >= 20) {
        clearInterval(intervalo);
        callback(bi, bg);
      }
    }, 50);
  }

  // 🔒 Modo "solo invitados": bloquea invitacion libre para este evento puntual
  const soloInvitados = config.soloInvitados === true || config.soloInvitados === "true";

  // El gate cubre TODA la pagina (overlay fijo), no solo la seccion de confirmacion
  function mostrarGateOverlay() {
    const go = document.getElementById("gate-overlay");
    if (go) {
      go.style.transition = "";
      go.style.opacity    = "1";
      go.style.transform  = "none";
      go.style.display    = "flex";
    }
    document.body.style.overflow = "hidden";
  }

  // Transicion suave (fade + leve zoom) en vez de un display:none seco
  function ocultarGateOverlay() {
    const go = document.getElementById("gate-overlay");
    if (go) {
      go.style.transition = "opacity .5s ease, transform .5s ease";
      go.style.opacity    = "0";
      go.style.transform  = "scale(1.04)";
      setTimeout(() => {
        go.style.display    = "none";
        go.style.opacity    = "";
        go.style.transform  = "";
        go.style.transition = "";
      }, 500);
    }
    document.body.style.overflow = "";
  }

  function mostrarBloqueado() {
    esperarBloques((bi, bg) => {
      if (bi) bi.style.display = "none";
      if (bg) bg.style.display = "none";
    });
    mostrarGateOverlay();
    const gp = document.getElementById("gate-pin");
    const gb = document.getElementById("gate-bloqueado");
    if (gp) gp.style.display = "none";
    if (gb) gb.style.display = "block";
    window.dispatchEvent(new Event("invitado-bloqueado"));
  }

  // 🔒 PIN BÁSICO: para invitaciones SIN lista de invitados (paquete básico).
  // No está ligado a un invitado puntual — es un único PIN para todo el link
  // base. Comparte el mismo #gate-overlay/#gate-pin que el PIN por invitado
  // (mismo sistema, una sola pantalla), pero el PIN real NUNCA vive acá ni
  // en el HTML: se guarda del lado del servidor (Apps Script) y esta función
  // solo pregunta "¿es este el PIN correcto?", recibiendo sí/no. Totalmente
  // separado del PIN por invitado (config.requierePin + columna Pin del
  // CSV) — nunca se cruzan, cada uno vive en su propia rama de más abajo.
  function pedirPinBasico(pinKey) {
    mostrarGateOverlay();
    const gb = document.getElementById("gate-bloqueado");
    if (gb) gb.style.display = "none";

    const gp    = document.getElementById("gate-pin");
    const input = document.getElementById("input-pin");
    const btn   = document.getElementById("btn-validar-pin");
    const msg   = document.getElementById("msg-pin-error");
    if (gp) gp.style.display = "block";

    function intentarValidarPinBasico() {
      const valor = (input?.value || "").trim();
      if (!valor) return;
      if (msg) msg.style.display = "none";
      if (btn) btn.disabled = true;

      fetch(config.rsvp_url, {
        method: "POST",
        body: new URLSearchParams({
          action:   "verificar_pin_basico",
          event_id: config.event_id || "",
          pin:      valor
        })
      })
        .then(res => res.json())
        .then(data => {
          if (btn) btn.disabled = false;
          if (data.ok) {
            // Solo guardamos que este navegador ya paso el chequeo — nunca el PIN real.
            try { localStorage.setItem(pinKey, "ok"); } catch(_) {}
            if (gp) gp.style.display = "none";
            ocultarGateOverlay();
          } else {
            if (msg) {
              msg.innerText = data.bloqueado
                ? "Demasiados intentos. Prob\u00e1 de nuevo en unos minutos."
                : txtPinError;
              msg.style.display = "block";
            }
            if (input) input.value = "";
          }
        })
        .catch(() => {
          if (btn) btn.disabled = false;
          if (msg) { msg.innerText = txtErrorCSV; msg.style.display = "block"; }
        });
    }

    if (btn) btn.onclick = intentarValidarPinBasico;
    if (input) {
      input.onkeydown = (e) => {
        if (e.key === "Enter") {
          e.preventDefault();
          intentarValidarPinBasico();
        }
      };
    }
  }

  // El servidor ya resolvió quién es (link personal + PIN): su fila viene en la página
  if (config.invitado && config.invitado.nombre) {
    const iv = config.invitado;
    const cantidad = parseInt(iv.pases, 10) || 0;
    const mesa = String(iv.mesa == null ? "" : iv.mesa).trim();
    esperarBloques((bi) => pintarTicket(bi, iv.nombre, cantidad, iv.verMesa === false ? "" : mesa)); // README (ronda 179): mesa oculta hasta el pase
    window.INVITADO_DATA = Object.assign({}, iv, { pases: cantidad, mesa: mesa });
    window.dispatchEvent(new Event("invitado-ready"));
    return;
  }

  // SIN ?inv — bloqueGeneral visible, bloqueInvitado oculto
  if (!rawId) {
    const requierePinBasico = config.requierePinBasico === true || config.requierePinBasico === "true";
    if (requierePinBasico) {
      // Invitacion basica: un solo PIN para todo el link, sin lista de
      // invitados de por medio. Toma prioridad sobre soloInvitados porque
      // las dos cosas no tienen sentido juntas (soloInvitados necesita una
      // lista contra la cual matchear, y las basicas no tienen).
      const pinKey = "pinOk_" + (config.event_id || "evt") + "_basico";
      let pinYaValidado = false;
      try { pinYaValidado = localStorage.getItem(pinKey) === "ok"; } catch(_) {}

      if (pinYaValidado) {
        ocultarGateOverlay();
      } else {
        pedirPinBasico(pinKey);
      }
      return;
    }

    if (soloInvitados) {
      mostrarBloqueado();
      return;
    }
    esperarBloques((bi, bg) => {
      if (bi) bi.style.display = "none";
      // bg ya nace visible, no se toca
    });
    return;
  }

  if (!url) {
    esperarBloques(() => {
      const nombreEl = document.getElementById("nombre");
      if (nombreEl) nombreEl.innerText = txtFaltaCSV;
    });
    throw new Error("No CSV");
  }

  const normalize = (str) =>
    (str || "").toString().toLowerCase()
      .normalize("NFD").replace(/[\u0300-\u036f]/g, "")
      .replace(/\s+/g, "-").trim();

  const cleanId = normalize(rawId);

  fetch(url)
    .then(res => res.text())
    .then(text => {
      const filas = text
        .split("\n")
        .map(f => f.replace(/\r/g, "").trim())
        .filter(Boolean);

      const header    = filas[0].split(",").map(h => normalize(h));
      const idxNombre = header.findIndex(h => h === "nombre");
      const idxPases  = header.findIndex(h => h === "pases");
      const idxMesa   = header.findIndex(h => h.includes("mesa"));
      const idxPin    = header.findIndex(h => h === "pin");

      const datos = filas.slice(1);
      let encontrado = false;

      // Revela al invitado en pantalla (separado del chequeo de PIN)
      function revelarInvitado(nombre, cantidad, mesaRaw) {
        esperarBloques((bi) => pintarTicket(bi, nombre, cantidad, idxMesa >= 0 ? mesaRaw : ""));

        window.INVITADO_DATA = { nombre, pases: cantidad, mesa: mesaRaw };
        window.dispatchEvent(new Event("invitado-ready"));
        ocultarGateOverlay();
      }

      // 🔐 Requiere PIN antes de revelar al invitado y habilitar el RSVP
      const requierePin = config.requierePin === true || config.requierePin === "true";

      function pedirPin(nombre, cantidad, mesaRaw, pinEsperado, pinKey) {
        mostrarGateOverlay();
        const gb = document.getElementById("gate-bloqueado");
        if (gb) gb.style.display = "none";

        const gp    = document.getElementById("gate-pin");
        const input = document.getElementById("input-pin");
        const btn   = document.getElementById("btn-validar-pin");
        const msg   = document.getElementById("msg-pin-error");
        if (gp) gp.style.display = "block";

        function intentarValidarPin() {
          const valor = (input?.value || "").trim();
          if (valor === pinEsperado.trim()) {
            // Recordar el PIN validado, para no volver a pedirlo si recarga la pagina
            try { localStorage.setItem(pinKey, pinEsperado.trim()); } catch(_) {}
            if (gp) gp.style.display = "none";
            if (msg) msg.style.display = "none";
            revelarInvitado(nombre, cantidad, mesaRaw);
          } else {
            if (msg) { msg.innerText = txtPinError; msg.style.display = "block"; }
            if (input) input.value = "";
          }
        }

        if (btn) btn.onclick = intentarValidarPin;

        // Enter en el campo de PIN dispara la misma validacion que el boton
        if (input) {
          input.onkeydown = (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              intentarValidarPin();
            }
          };
        }
      }

      datos.forEach(fila => {
        const cols       = fila.split(",");
        const matchIndex = cols.findIndex(c => normalize(c).includes(cleanId));
        if (matchIndex === -1) return;

        encontrado = true;

        const nombre   = (idxNombre >= 0 ? cols[idxNombre] : cols[1])?.trim() || "";
        const pasesRaw = (idxPases  >= 0 ? cols[idxPases]  : cols[2])?.trim() || "";
        const mesaRaw  = (idxMesa   >= 0 ? cols[idxMesa]   : "")?.trim()      || "";
        const pinRaw   = (idxPin    >= 0 ? cols[idxPin]    : "")?.trim()      || "";
        const cantidad = parseInt(pasesRaw, 10) || 0;

        if (requierePin && pinRaw) {
          // Si ya valido este PIN antes (aunque haya recargado la pagina), no se lo volvemos a pedir.
          // Si el organizador cambia el PIN en la planilla, el valor guardado deja de coincidir y se vuelve a pedir.
          const pinKey = "pinOk_" + (config.event_id || "evt") + "_" + cleanId;
          let pinYaValidado = false;
          try { pinYaValidado = localStorage.getItem(pinKey) === pinRaw.trim(); } catch(_) {}

          if (pinYaValidado) {
            revelarInvitado(nombre, cantidad, mesaRaw);
          } else {
            pedirPin(nombre, cantidad, mesaRaw, pinRaw, pinKey);
          }
        } else {
          revelarInvitado(nombre, cantidad, mesaRaw);
        }
      });

      // ?inv pero no encontrado — bloqueInvitado oculto, bloqueGeneral ya visible
      if (!encontrado) {
        if (soloInvitados) {
          mostrarBloqueado();
          return;
        }
        esperarBloques((bi, bg) => {
          if (bi) bi.style.display = "none";
        });
        // Acceso libre: el RSVP general y el sobre se habilitan
        window.dispatchEvent(new Event("invitado-libre"));
      }
    })
    .catch(err => {
      console.error(err);
      esperarBloques(() => {
        const nombreEl = document.getElementById("nombre");
        if (nombreEl) nombreEl.innerText = txtErrorCSV;
      });
    });
});
