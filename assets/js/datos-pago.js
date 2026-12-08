/* ===========================================================================
   DATOS DE PAGO · las CLABE y el código de depósito solo con sesión iniciada
   ---------------------------------------------------------------------------
   El repositorio es público: lo que esté escrito en el HTML lo lee cualquiera,
   y con una CLABE y el nombre completo es más fácil hacerse pasar por Miguel
   ante una familia. Por eso los números viven en la tabla datos_pago, que
   solo entrega a quien entró con su cuenta.

   Uso en la página:
     <b data-pago="clabe_albo"></b>                ← aquí se escribe la cifra
     <button data-pago-copiar="clabe_albo">…       ← su botón de copiar
   Para lo que se pinta después con JavaScript: rellenarDatosPago(contenedor).
   Sin sesión, en lugar de la cifra aparece un enlace para entrar.
   =========================================================================== */
(function () {
  'use strict';
  var aqui = document.currentScript ? document.currentScript.src : location.href;
  var LOGIN = new URL('../../login.html', aqui).href;

  var promesa = null;
  function cargar() {
    if (promesa) return promesa;
    promesa = (async function () {
      var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
      if (!sb) return null;
      try {
        var s = (await sb.auth.getSession()).data.session;
        if (!s) return null;
        var r = await sb.from('datos_pago').select('clave, valor');
        if (r.error || !r.data) return null;
        var d = {};
        r.data.forEach(function (x) { d[x.clave] = x.valor; });
        return d;
      } catch (e) { return null; }
    })();
    return promesa;
  }

  // 7211801000… → 7211 8010 00…, más fácil de dictar y de comparar
  function formato(v) { return String(v).replace(/(\d{4})(?=\d)/g, '$1 '); }

  async function rellenar(raiz) {
    raiz = raiz || document;
    var d = await cargar();
    raiz.querySelectorAll('[data-pago]').forEach(function (el) {
      var v = d && d[el.getAttribute('data-pago')];
      if (v) { el.textContent = formato(v); return; }
      el.textContent = '';
      var a = document.createElement('a');
      a.href = LOGIN;
      a.textContent = 'Entra a tu cuenta para verla';
      a.style.fontSize = '0.85em';
      el.appendChild(a);
    });
    raiz.querySelectorAll('[data-pago-copiar]').forEach(function (b) {
      var v = d && d[b.getAttribute('data-pago-copiar')];
      if (v) { b.setAttribute('data-copiar', v); b.hidden = false; }
      else b.hidden = true;
    });
  }

  window.rellenarDatosPago = rellenar;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', function () { rellenar(document); });
  else rellenar(document);
})();
