/* ===========================================================================
   LOGROS · el aviso de «nuevo éxito en tu álbum», común a todos los materiales
   ---------------------------------------------------------------------------
   Cada material ya guarda su resultado en la plataforma (fichas_avance o
   grabaciones). Un disparador de la base convierte ese resultado en un logro
   del álbum, con su fecha, su nivel y la competencia del MCER que certifica
   (supabase/album-de-logros.sql). Este archivo solo se encarga de que el
   alumno lo vea en el momento: tras cada interacción mira si ha nacido un
   logro nuevo desde que abrió la página y, si lo hay, muestra un sello dorado
   con un enlace a su álbum. No guarda nada por su cuenta.

   Uso en un material nuevo: guardar en fichas_avance como los demás y añadir
   <script src="../assets/js/logros.js?v=1"></script> después de
   supabase-config.js. Si el material no tiene su propio guardado, puede
   llamar a MT_LOGROS.registrar(clave, ficha, ejercicio, bien, total, texto).
   =========================================================================== */
(function () {
  'use strict';
  if (window.MT_LOGROS) return;
  var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
  var script = document.currentScript;
  var ALBUM = (script && script.src) ? new URL('../../estudiantes/mon-album.html', script.src).href : new URL('mon-album.html', location.href).href;
  var desde = new Date(Date.now() - 5000).toISOString();
  var vistos = {};
  var usuario = null, espera = null, pidiendo = false, caja = null, cola = [];

  function estilos() {
    if (document.getElementById('mt-logros-css')) return;
    var st = document.createElement('style');
    st.id = 'mt-logros-css';
    st.textContent =
      '.mt-logro{position:fixed;right:18px;bottom:18px;z-index:2147483000;max-width:min(360px,calc(100vw - 36px));display:flex;gap:14px;align-items:center;' +
      'padding:14px 18px 14px 14px;border-radius:18px;color:#F6F2EA;font:500 15px/1.4 "Plus Jakarta Sans","Syne",system-ui,sans-serif;' +
      'background:linear-gradient(160deg,#0A2A1F 0%,#061A13 70%);border:1px solid rgba(201,169,110,.55);box-shadow:0 18px 44px rgba(4,17,12,.45);' +
      'transform:translateY(24px) scale(.96);opacity:0;transition:transform .45s cubic-bezier(.2,.9,.3,1.2),opacity .35s}' +
      '.mt-logro.on{transform:none;opacity:1}' +
      '.mt-logro .sello{flex:0 0 52px;height:52px;border-radius:50%;display:grid;place-items:center;font:600 26px/1 "Cormorant Garamond",Georgia,serif;color:#061A13;' +
      'background:linear-gradient(135deg,#E3C891 0%,#C9A96E 45%,#B48F52 100%);box-shadow:inset 0 0 0 3px rgba(255,255,255,.35),0 0 0 4px rgba(201,169,110,.18)}' +
      '.mt-logro b{display:block;font:600 1.25rem/1.15 "Cormorant Garamond",Georgia,serif;color:#DFC798}' +
      '.mt-logro span{display:block;color:rgba(246,242,234,.82);font-size:.86rem}' +
      '.mt-logro a{display:inline-block;margin-top:6px;color:#DFC798;font-weight:700;font-size:.85rem;text-decoration:none;border-bottom:1px solid rgba(223,199,152,.5)}' +
      '.mt-logro button{position:absolute;top:6px;right:10px;border:0;background:none;color:rgba(246,242,234,.6);font-size:18px;cursor:pointer;line-height:1}' +
      '@media print{.mt-logro{display:none}}';
    document.head.appendChild(st);
  }

  function mostrar(n, titulo) {
    estilos();
    if (caja) caja.remove();
    caja = document.createElement('div');
    caja.className = 'mt-logro';
    caja.setAttribute('role', 'status');
    var sello = document.createElement('div'); sello.className = 'sello'; sello.textContent = '✦';
    var txt = document.createElement('div');
    var b = document.createElement('b');
    b.textContent = n > 1 ? n + ' nouvelles réussites' : 'Nouvelle réussite';
    var s = document.createElement('span');
    s.textContent = titulo ? titulo + ' entra en tu álbum.' : (n > 1 ? 'Entran en tu álbum de logros.' : 'Entra en tu álbum de logros.');
    var a = document.createElement('a'); a.href = ALBUM; a.textContent = 'Ver mi álbum'; a.target = '_blank'; a.rel = 'noopener';
    var x = document.createElement('button'); x.type = 'button'; x.setAttribute('aria-label', 'Cerrar'); x.textContent = '×';
    x.addEventListener('click', function () { caja.remove(); caja = null; });
    txt.appendChild(b); txt.appendChild(s); txt.appendChild(a);
    caja.appendChild(sello); caja.appendChild(txt); caja.appendChild(x);
    document.body.appendChild(caja);
    requestAnimationFrame(function () { requestAnimationFrame(function () { caja && caja.classList.add('on'); }); });
    var esta = caja;
    setTimeout(function () { if (caja === esta) { esta.classList.remove('on'); setTimeout(function () { esta.remove(); if (caja === esta) caja = null; }, 400); } }, 7000);
  }

  async function revisar() {
    if (!sb || !usuario || pidiendo) return;
    pidiendo = true;
    try {
      var r = await sb.from('logros').select('id, titulo, conseguido_en')
        .eq('estudiante_id', usuario).eq('conseguido', true).gt('conseguido_en', desde)
        .order('conseguido_en', { ascending: true }).limit(50);
      var nuevos = (r.data || []).filter(function (l) { return !vistos[l.id]; });
      nuevos.forEach(function (l) { vistos[l.id] = true; });
      if (nuevos.length) mostrar(nuevos.length, nuevos.length === 1 ? nuevos[0].titulo : '');
    } catch (e) { /* el aviso es un extra: si falla, el material sigue igual */ }
    pidiendo = false;
  }

  // Una mirada poco después de la interacción y otra más tarde, porque subir una grabación tarda.
  var espera2 = null;
  function programar() {
    clearTimeout(espera); clearTimeout(espera2);
    espera = setTimeout(revisar, 2500);
    espera2 = setTimeout(revisar, 9000);
  }

  window.MT_LOGROS = {
    album: ALBUM,
    revisar: revisar,
    // Para materiales sin guardado propio: deja el resultado donde lo leen el álbum y el profesor.
    registrar: async function (clave, ficha, ejercicio, bien, total, texto) {
      if (!sb || !usuario) return false;
      var r = await sb.from('fichas_avance').upsert({
        estudiante_id: usuario, clave: clave, ficha: ficha || clave, ejercicio: String(ejercicio),
        bien: bien || 0, total: total || 0, texto: texto || null, actualizado: new Date().toISOString()
      }, { onConflict: 'estudiante_id,clave,ficha,ejercicio' });
      programar();
      return !r.error;
    }
  };

  if (!sb || !sb.auth) return;
  sb.auth.getSession().then(function (r) {
    var s = r && r.data && r.data.session;
    if (!s) return;
    usuario = s.user.id;
    ['click', 'keyup', 'change', 'pointerup'].forEach(function (ev) {
      document.addEventListener(ev, programar, { capture: true, passive: true });
    });
    document.addEventListener('visibilitychange', function () { if (!document.hidden) programar(); });
  });
})();
