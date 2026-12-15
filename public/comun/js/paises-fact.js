// README (ronda 40): país de facturación. Junto con el de la IP define el IVA y los descuentos (no la moneda elegida).
(function () {
  var CODIGOS = 'AR BO BR CL CO CR CU DO EC SV GT HN MX NI PA PY PE PR UY VE US CA AG BS BB BZ DM GD GY HT JM KN VC LC SR TT ES PT FR DE IT GB IE NL BE AT CH AD AU NZ'.split(' ');
  window.AI_PAISES_FACT = function (select, actual) {
    var nombres; try { nombres = new Intl.DisplayNames(['es'], { type: 'region' }); } catch (e) { nombres = { of: function (c) { return c; } }; }
    var lista = CODIGOS.map(function (c) { return [c, nombres.of(c) || c]; }).sort(function (a, b) { return a[1].localeCompare(b[1], 'es'); });
    if (actual && CODIGOS.indexOf(actual) < 0) lista.unshift([actual, nombres.of(actual) || actual]);
    select.innerHTML = lista.map(function (x) { return '<option value="' + x[0] + '">' + x[1] + '</option>'; }).join('');
    if (actual) select.value = actual;
    select.dispatchEvent(new Event('pais-listo'));
    return select;
  };
  // README (ronda 176): el selector va escondido: «Facturación: España · Cambiar» (el país lo detecta la IP; se cambia solo si hace falta)
  window.AI_PAIS_COMPACTO = function (select) {
    if (!document.getElementById('pais-compacto-css')) { var st = document.createElement('style'); st.id = 'pais-compacto-css';
      st.textContent = '.pais-compacto-linea{margin:0;font-size:.9rem;color:#5f6b66}.pais-compacto-linea strong{color:inherit;font-weight:600}.pais-compacto-cambiar{border:0;background:none;padding:0;font:inherit;color:#3f8f78;text-decoration:underline;cursor:pointer}.pais-compacto select{width:100%;max-width:100%}';
      document.head.append(st); }
    var caja = document.createElement('div'); caja.className = 'pais-compacto';
    var linea = document.createElement('p'); linea.className = 'pais-compacto-linea';
    var et = document.createElement('span'); et.textContent = 'Facturación:';
    var nombre = document.createElement('strong');
    var btn = document.createElement('button'); btn.type = 'button'; btn.className = 'pais-compacto-cambiar'; btn.textContent = 'Cambiar';
    linea.append(et, ' ', nombre, ' · ', btn);
    var poner = function () { var o = select.options[select.selectedIndex]; nombre.textContent = o ? o.textContent : '…'; };
    select.hidden = true; select.setAttribute('aria-label', 'País de facturación');
    select.addEventListener('change', poner); select.addEventListener('pais-listo', poner);
    btn.addEventListener('click', function () { linea.hidden = true; select.hidden = false; try { select.focus(); select.showPicker && select.showPicker(); } catch (e) {} });
    caja.append(linea, select); poner();
    return caja;
  };
})();
