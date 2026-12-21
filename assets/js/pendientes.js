/* ===========================================================================
   PENDIENTES · el aviso que recibe al alumno cuando le falta algo por firmar
   ---------------------------------------------------------------------------
   Pregunta a la base (mis_pendientes_firma) qué le falta: completar su perfil,
   aceptar el acuerdo de su grupo o su contrato particular, confirmar el
   reglamento y autorizar el uso educativo de su imagen. Si le falta algo,
   muestra una tarjeta arriba de la página con un enlace a cada paso.

   Se pidió así porque nadie había firmado: el contrato estaba en la
   plataforma, pero ningún alumno lo encontraba por su cuenta. El aviso es una
   invitación y no bloquea nada (el acceso nunca depende de firmar ni de
   pagar). Se puede cerrar; vuelve a aparecer en la siguiente visita mientras
   quede algo pendiente.

   Se carga después de supabase-config.js. Si no hay sesión, no hace nada.
   =========================================================================== */
(function () {
  'use strict';
  var sb = typeof supabaseClient !== 'undefined' ? supabaseClient : null;
  if (!sb || !sb.auth) return;

  // Las páginas viven en la raíz o en estudiantes/: los enlaces se calculan
  // desde la dirección de este mismo archivo, que siempre está en assets/js/.
  var yo = document.currentScript && document.currentScript.src;
  var raiz = yo ? yo.replace(/assets\/js\/pendientes\.js.*$/, '') : '';
  var CLAVE = 'pendientes-cerrado';

  function nodo(tag, estilo, txt) {
    var n = document.createElement(tag);
    if (estilo) n.style.cssText = estilo;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }

  function pasos(p) {
    var l = [];
    if (!p.perfil) l.push(['Completar tu perfil', 'Tu nombre completo y un teléfono, para poder avisarte si cambia una clase.', 'perfil.html']);
    (p.grupos_sin_acuerdo || []).forEach(function (g) {
      l.push(['Aceptar el acuerdo de ' + (g.nombre || 'tu grupo'), 'Horario, ciclo y compromisos del grupo; incluye el reglamento y la autorización de imagen.', 'acuerdo-grupo.html?g=' + encodeURIComponent(g.id)]);
    });
    if (p.contrato_pendiente) l.push(['Aceptar tu acuerdo de aprendizaje', 'Tu plan de clases particulares; incluye el reglamento y la autorización de imagen.', 'contrato.html']);
    var cubiertos = (p.grupos_sin_acuerdo || []).length || p.contrato_pendiente;
    if (!cubiertos && (!p.reglamento || !p.imagen)) {
      l.push(['Confirmar el reglamento y el uso de tu imagen', 'Dos confirmaciones breves que se piden antes de empezar las clases.', 'reglamento-ilustrado.html']);
    }
    return l;
  }

  function pintar(p) {
    // mon-espace ya muestra los pasos en orden: allí no se repite el aviso.
    if (window.__sinAvisoPendientes) return;
    var l = pasos(p);
    if (!l.length) return;
    try { if (sessionStorage.getItem(CLAVE) === String(l.length)) return; } catch (e) { /* sin almacenamiento: se muestra */ }

    var caja = nodo('aside', 'position:relative;max-width:760px;margin:16px auto;padding:22px 24px 18px;border-radius:14px;'
      + 'background:linear-gradient(135deg,#0B3D2E,#145C45);color:#F4EFE4;border:1px solid rgba(201,169,110,.55);'
      + 'box-shadow:0 12px 30px rgba(8,28,21,.25);font:15px/1.55 Syne,Arial,sans-serif;z-index:50');
    caja.setAttribute('role', 'status');
    caja.id = 'aviso-pendientes';

    var cerrar = nodo('button', 'position:absolute;top:10px;right:12px;background:none;border:0;color:#C9A96E;font-size:22px;cursor:pointer;line-height:1', '×');
    cerrar.setAttribute('aria-label', 'Cerrar el aviso');
    cerrar.addEventListener('click', function () {
      try { sessionStorage.setItem(CLAVE, String(l.length)); } catch (e) { /* nada */ }
      caja.remove();
    });
    caja.appendChild(cerrar);

    caja.appendChild(nodo('p', 'margin:0 0 2px;font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:#C9A96E', 'Antes de seguir'));
    caja.appendChild(nodo('h2', 'margin:0 0 6px;font:500 26px/1.2 "Cormorant Garamond",Georgia,serif;color:#fff',
      'Hola' + (p.nombre ? ' ' + p.nombre : '') + ', te invitamos a completar ' + (l.length === 1 ? 'este paso' : 'estos pasos')));
    caja.appendChild(nodo('p', 'margin:0 0 12px;color:#D8E3DD;font-size:14px',
      'Son unos minutos y dejan todo en orden para tus clases. Nada de esto te impide entrar ni usar tu espacio.'));

    l.forEach(function (x) {
      var a = nodo('a', 'display:block;margin:8px 0 0;padding:11px 14px;border-radius:10px;background:rgba(255,255,255,.08);'
        + 'border:1px solid rgba(201,169,110,.35);color:#fff;text-decoration:none');
      a.href = raiz + x[2];
      a.appendChild(nodo('b', 'display:block;font-weight:600;color:#fff', x[0] + ' →'));
      a.appendChild(nodo('span', 'display:block;font-size:13px;color:#C9D3CE', x[1]));
      caja.appendChild(a);
    });

    var ancla = document.querySelector('main') || document.body;
    ancla.insertBefore(caja, ancla.firstChild);
  }

  async function iniciar() {
    try {
      var s = await sb.auth.getSession();
      if (!s || !s.data || !s.data.session) return;
      // Solo para alumnos: el docente también abre estas páginas para revisarlas.
      var yoP = await sb.from('profiles').select('role').eq('id', s.data.session.user.id).maybeSingle();
      if (!yoP.data || yoP.data.role !== 'estudiante') return;
      var r = await sb.rpc('mis_pendientes_firma');
      if (r.error || !r.data) return;
      pintar(r.data);
    } catch (e) { /* un fallo aquí no debe estorbar la página */ }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', iniciar);
  else iniciar();
})();
