/* ===========================================================================
   BECA · a un alumno becado no se le muestra ningún precio ni ningún pago
   ---------------------------------------------------------------------------
   Miguel regala algunos cursos y no quiere que la persona lo note por la
   plataforma: ni el botón «Pagos», ni la sección «Mis pagos», ni los datos
   bancarios, ni cifras en el acuerdo. El docente marca profiles.becado y este
   archivo oculta todo lo relacionado con dinero en las páginas del alumno.

   Para que no aparezca ni un instante, la marca se recuerda en el navegador y
   se aplica antes de pintar; después se confirma con la base (y se quita si
   el docente la desmarcó). Se carga después de supabase-config.js.
   =========================================================================== */
(function () {
  'use strict';
  var CLAVE = 'mt_becado', html = document.documentElement;

  var css = document.createElement('style');
  css.textContent =
    'html.becado a[href$="pagos.html"], html.becado [data-sec="pagos"], html.becado #sec-pagos,' +
    'html.becado #panel-pagos, html.becado #bloque-pago, html.becado .cifra.dinero,' +
    'html.becado [data-precio], html.becado .wa-pago{display:none !important;}';
  (document.head || html).appendChild(css);

  function marcar(si) {
    html.classList.toggle('becado', !!si);
    try { if (si) localStorage.setItem(CLAVE, '1'); else localStorage.removeItem(CLAVE); } catch (e) { /* sin almacenamiento */ }
    window.alumnoBecado = !!si;
    if (si && /\/pagos\.html$/.test(location.pathname)) {
      // La página de pagos no tiene nada para él: a su espacio.
      location.replace(location.pathname.replace(/pagos\.html$/, 'estudiantes/mon-espace.html'));
    }
  }

  try { if (localStorage.getItem(CLAVE) === '1') marcar(true); } catch (e) { /* nada */ }

  var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
  if (!sb || !sb.auth) return;
  (async function () {
    try {
      var s = await sb.auth.getSession();
      if (!s || !s.data || !s.data.session) return;   // sin sesión no se decide nada
      var r = await sb.from('profiles').select('becado').eq('id', s.data.session.user.id).maybeSingle();
      if (!r.error && r.data) marcar(r.data.becado === true);
    } catch (e) { /* un fallo aquí no debe estorbar la página */ }
  })();
})();
