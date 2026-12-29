/* Inscríbete con Google.
 *
 * En el paso «Tu acceso» la persona puede elegir entre una contraseña y su
 * cuenta de Google. Si elige Google:
 *   1. Se guarda lo que ya escribió (sin contraseñas) y se va a Google.
 *   2. Al volver, se recupera todo, el correo queda fijado al de Google y el
 *      formulario avanza hasta donde estaba.
 *   3. Al enviar, el recorrido es el de siempre (prospecto, correo a Miguel,
 *      acuse al estudiante, pantalla de bienvenida). Lo único distinto es que
 *      la cuenta ya existe: solo se le deja el nombre y el teléfono.
 *
 * También recibe a quien entró con Google desde el inicio de sesión con una
 * cuenta nueva (login.html deja la marca «mt_google_completar»).
 *
 * Necesita supabase-config.js, entrar-con-google.js y wizard.js.
 */
(function () {
  'use strict';
  if (!window.EntrarConGoogle || typeof supabaseConfigurado === 'undefined' || !supabaseConfigurado) return;
  var form = document.getElementById('inscForm');
  var caja = document.getElementById('acceso-google');
  var listo = document.getElementById('acceso-google-listo');
  var bloqueClave = document.getElementById('acceso-clave');
  var boton = document.getElementById('btn-google-insc');
  var quitar = document.getElementById('btn-google-quitar');
  var correoEl = document.getElementById('google-correo');
  var aviso = document.getElementById('aviso-google');
  if (!form || !caja || !listo || !bloqueClave || !boton) return;

  var inpEmail = form.querySelector('[name="email"]');
  var inpNombre = form.querySelector('[name="nombre"]');
  var c1 = form.querySelector('[name="clave"]');
  var c2 = form.querySelector('[name="clave2"]');
  var cuenta = null;
  var hayGoogle = false;

  var nota = document.createElement('p');
  nota.className = 'insc-nota acceso-google-error';
  nota.setAttribute('role', 'alert');
  nota.hidden = true;
  caja.insertBefore(nota, caja.querySelector('.acceso-o'));
  function avisarError(texto) { nota.textContent = texto; nota.hidden = !texto; }

  function modoGoogle(user) {
    cuenta = user;
    caja.hidden = true;
    listo.hidden = false;
    bloqueClave.hidden = true;
    [c1, c2].forEach(function (c) { if (c) { c.required = false; c.value = ''; c.setCustomValidity(''); } });
    if (correoEl) correoEl.textContent = user.email || '';
    if (inpEmail) { inpEmail.value = user.email || ''; inpEmail.readOnly = true; inpEmail.classList.add('fijado-google'); }
    if (inpNombre && !inpNombre.value.trim()) inpNombre.value = EntrarConGoogle.nombreDeGoogle(user);
  }

  function modoClave() {
    cuenta = null;
    listo.hidden = true;
    bloqueClave.hidden = false;
    caja.hidden = !hayGoogle;
    [c1, c2].forEach(function (c) { if (c) c.required = true; });
    if (inpEmail) { inpEmail.readOnly = false; inpEmail.classList.remove('fijado-google'); }
  }

  /* Lo que usa sitio-comun.js al enviar la inscripción. */
  window.InscripcionGoogle = {
    activa: function () { return !!cuenta; },
    completar: function (d) {
      var id = cuenta && cuenta.id;
      if (!id) return Promise.resolve('fallo');
      return supabaseClient.from('profiles')
        .update({ nombre_completo: d.nombre, telefono: d.telefono || null })
        .eq('id', id)
        .then(function (r) {
          if (r && r.error) console.warn('No se pudo dejar el nombre y el teléfono en el perfil.', r.error);
          return 'google';
        }, function (e) { console.warn('Perfil sin actualizar.', e); return 'google'; });
    }
  };

  EntrarConGoogle.disponible().then(function (si) {
    hayGoogle = si;
    if (!si) return;
    if (!cuenta) caja.hidden = false;
    /* El botón oficial de Google abre su ventana encima del formulario: no
       se sale de la página, así que nada de lo escrito se pierde. */
    EntrarConGoogle.montarBoton(document.getElementById('google-gis-insc'), boton, function (r) {
      if (r.error) {
        console.warn('Conexión con Google sin completar.', r.error);
        avisarError('No se completó la conexión con Google. Vuelve a intentarlo, o elige una contraseña.');
        return;
      }
      avisarError('');
      modoGoogle(r.user);
    });
  });

  /* Respaldo si la librería de Google no carga: redirección, guardando antes lo escrito. */
  boton.addEventListener('click', function () {
    avisarError('');
    boton.disabled = true;
    EntrarConGoogle.guardarFormulario(form);
    EntrarConGoogle.iniciar('inscribete.html').catch(function () {
      boton.disabled = false;
      avisarError('No pude abrir la entrada con Google. Vuelve a intentarlo en un momento, o elige una contraseña.');
    });
  });

  if (quitar) quitar.addEventListener('click', function () {
    /* Cierra la sesión de Google solo en este navegador y vuelve a la contraseña. */
    supabaseClient.auth.signOut({ scope: 'local' }).catch(function () {}).then(modoClave);
  });

  function sesionGoogle(ms) {
    return EntrarConGoogle.esperarSesion(ms).then(function (s) {
      return s && s.user && EntrarConGoogle.usaGoogle(s.user) ? s.user : null;
    });
  }

  /* Vuelta de Google desde este mismo formulario. */
  if (EntrarConGoogle.volvioDeGoogle()) {
    var recuperado = EntrarConGoogle.restaurarFormulario(form);
    var fallo = EntrarConGoogle.errorDeVuelta();
    if (fallo) {
      EntrarConGoogle.terminarVuelta();
      avisarError(fallo);
      if (recuperado && window.InscWizard) window.InscWizard.avanzarHastaDondeSePueda();
      return;
    }
    sesionGoogle(8000).then(function (user) {
      EntrarConGoogle.terminarVuelta();
      if (user) modoGoogle(user);
      else avisarError('No se completó la conexión con Google. Vuelve a intentarlo, o elige una contraseña.');
      if (recuperado && window.InscWizard) window.InscWizard.avanzarHastaDondeSePueda();
    });
    return;
  }

  /* Llega desde el inicio de sesión con una cuenta de Google nueva. */
  var completar = null;
  try { completar = sessionStorage.getItem('mt_google_completar'); sessionStorage.removeItem('mt_google_completar'); } catch (e) {}
  if (completar === '1') {
    sesionGoogle(4000).then(function (user) {
      if (!user) return;
      modoGoogle(user);
      if (aviso) aviso.hidden = false;
    });
  }
})();
