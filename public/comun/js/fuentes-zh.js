/* README (ronda 185) · Invitaciones vistas en chino simplificado: las letras de énfasis del diseño (manuscritas, de títulos)
   no tienen caracteres chinos. A cada texto con caracteres chinos se le suma, después de su letra, una de respaldo con un
   estilo parecido: caligrafía (Ma Shan Zheng) para las manuscritas y serif (Noto Serif SC) para las de títulos con serif.
   Las letras latinas (por ejemplo, los nombres) se siguen viendo con la letra original del diseño. El resto del texto usa
   la letra china del celular. Las fuentes están en /comun/fonts/zh/zh.css (se baja solo lo que se usa). */
(function () {
  'use strict';
  var CJK = /[\u3400-\u9fff\uf900-\ufaff\u3000-\u303f\uff00-\uffef]/;
  // Letras de títulos con serif (aunque el diseño las declare «cursive», como Abril Fatface)
  var SERIF = /abril|cinzel|playfair|bodoni|cormorant|marcellus|prata|baskerville|garamond|didot|lora|merriweather|forum|bellefair|italiana/i;
  var MANUSCRITA = /cursive|great vibes|dantina|amsterdam|sacramento|fleur de leah|passions conflict|ruthie|montez|molle|allura|parisienne|alex brush|pinyon|square peg|sedgwick|magneto|monoton|shrikhand|chewy|tangerine|dancing|satisfy|cookie|lobster|pacifico|italianno|kaushan|yellowtail|moonbeam|beth ellen|whisper/i;
  var hechos = new WeakSet();
  function respaldo(fam) {
    if (/AI ZH/.test(fam)) return '';
    var primera = String(fam).split(',')[0];
    if (SERIF.test(primera)) return "'AI ZH Serif'";
    if (MANUSCRITA.test(fam)) return "'AI ZH Caligrafia'";
    if (/serif/i.test(fam) && !/sans-serif/i.test(fam)) return "'AI ZH Serif'";
    return '';
  }
  function revisar(raiz) {
    var w = document.createTreeWalker(raiz || document.body, NodeFilter.SHOW_TEXT), n;
    while ((n = w.nextNode())) {
      var el = n.parentElement;
      if (!el || hechos.has(el) || !CJK.test(n.nodeValue) || /^(SCRIPT|STYLE|TEXTAREA)$/.test(el.nodeName)) continue;
      hechos.add(el);
      var fam = getComputedStyle(el).fontFamily, r = respaldo(fam);
      if (r) el.style.fontFamily = fam + ', ' + r;
    }
  }
  function todo() { try { revisar(document.body); } catch (e) { /* sin acceso al estilo */ } }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', todo); else todo();
  window.addEventListener('load', todo);
  // Lo que se agrega después (formulario de confirmación, ventanas)
  try {
    new MutationObserver(function (ms) { ms.forEach(function (m) { m.addedNodes.forEach(function (x) { if (x.nodeType === 1) revisar(x); else if (x.nodeType === 3 && x.parentElement) revisar(x.parentElement); }); }); })
      .observe(document.documentElement, { childList: true, subtree: true });
  } catch (e) { /* navegador viejo */ }
})();
