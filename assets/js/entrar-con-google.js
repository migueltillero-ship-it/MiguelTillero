/* Entrar con Google (inicio de sesión e Inscríbete).
 *
 * Qué hace: lleva a la persona a la pantalla de Google y, al volver, deja la
 * sesión lista con el mismo cliente de siempre (supabase-config.js). Google
 * devuelve la sesión en la dirección (#access_token=…) y el cliente la lee
 * solo, porque tiene detectSessionInUrl activado.
 *
 * El botón solo aparece cuando Google está activado en Supabase: antes de
 * mostrarlo se pregunta a /auth/v1/settings. Así el sitio puede publicarse
 * aunque el proveedor siga apagado, y nadie llega a una página de error.
 *
 * Se carga después de supabase-config.js. No guarda contraseñas ni claves:
 * el secreto de Google vive solo en Supabase.
 */
(function () {
  'use strict';

  var MARCA_EN_CURSO = 'mt_google_en_curso';
  var MARCA_FORMULARIO = 'mt_google_formulario';

  function cliente() {
    try { return (typeof supabaseClient !== 'undefined' && supabaseClient) ? supabaseClient : null; }
    catch (e) { return null; }
  }

  function leerMarca(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function ponerMarca(k, v) { try { sessionStorage.setItem(k, v); } catch (e) {} }
  function quitarMarca(k) { try { sessionStorage.removeItem(k); } catch (e) {} }

  /* ¿Está Google activado en Supabase? Una sola consulta por página. */
  var promesaDisponible = null;
  function disponible() {
    if (promesaDisponible) return promesaDisponible;
    if (!cliente() || typeof SUPABASE_URL === 'undefined' || typeof fetch !== 'function') {
      promesaDisponible = Promise.resolve(false);
      return promesaDisponible;
    }
    promesaDisponible = fetch(SUPABASE_URL + '/auth/v1/settings', { headers: { apikey: SUPABASE_ANON_KEY } })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return !!(j && j.external && j.external.google); })
      .catch(function () { return false; });
    return promesaDisponible;
  }

  /* Datos que Google pudo dejar en la dirección al volver. */
  function parametrosDeVuelta() {
    var p = {};
    [location.search.replace(/^\?/, ''), location.hash.replace(/^#/, '')].forEach(function (parte) {
      parte.split('&').forEach(function (par) {
        if (!par) return;
        var i = par.indexOf('=');
        var k = decodeURIComponent(i < 0 ? par : par.slice(0, i));
        var v = i < 0 ? '' : decodeURIComponent(par.slice(i + 1).replace(/\+/g, ' '));
        p[k] = v;
      });
    });
    return p;
  }

  function volvioDeGoogle() {
    var p = parametrosDeVuelta();
    return leerMarca(MARCA_EN_CURSO) === '1' || !!p.access_token || !!p.error_description;
  }

  /* Si la persona canceló en Google o algo falló, aquí viene el motivo. */
  function errorDeVuelta() {
    var p = parametrosDeVuelta();
    if (!p.error && !p.error_description) return null;
    if (p.error === 'access_denied') return 'Cancelaste la entrada con Google. Puedes intentarlo de nuevo cuando quieras.';
    return 'Google no pudo completar la entrada. Vuelve a intentarlo y, si se repite, avísame por WhatsApp.';
  }

  /* Quita de la dirección lo que dejó Google, para que recargar la página
     no repita nada ni deje el token a la vista. */
  function limpiarDireccion() {
    try {
      var limpia = location.pathname + location.search
        .replace(/([?&])(error|error_code|error_description)=[^&]*/g, '$1')
        .replace(/[?&]+$/, '').replace(/\?&+/, '?');
      if (location.hash || limpia !== location.pathname + location.search) {
        history.replaceState(null, '', limpia);
      }
    } catch (e) {}
  }

  /* Lleva a Google. «pagina» es adonde vuelve (login.html o inscribete.html). */
  function iniciar(pagina) {
    var c = cliente();
    if (!c) return Promise.reject(new Error('sin-cliente'));
    ponerMarca(MARCA_EN_CURSO, '1');
    var vuelta = new URL(pagina, location.href);
    vuelta.hash = ''; vuelta.search = '';
    return c.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: vuelta.href,
        /* Que Google pregunte qué cuenta usar: en casa suele haber varias. */
        queryParams: { prompt: 'select_account' }
      }
    }).then(function (r) {
      if (r && r.error) { quitarMarca(MARCA_EN_CURSO); throw r.error; }
      return r;
    });
  }

  /* ── Entrada en la misma página, con la ventana de Google ──────────────
     Por defecto, el recorrido por redirección pasa por Supabase y Google
     dice «continuar a yfrdlzveleevkjqekdoq.supabase.co». Con la ventana de
     Google (Google Identity Services) la entrada nace en el propio sitio, así
     que Google nombra el sitio de Miguel, y la sesión se crea sin salir de la
     página. Si el navegador no puede mostrar esa ventana, se usa la
     redirección de siempre. El ID de cliente es público: va en la dirección
     de Google en cada entrada. El secreto nunca está aquí. */
  var GOOGLE_CLIENT_ID = '818493088379-qd5o0vb3cv5ml7der4rb4tjlolufecua.apps.googleusercontent.com';
  var promesaGIS = null;
  function cargarGIS() {
    if (promesaGIS) return promesaGIS;
    promesaGIS = new Promise(function (ok, mal) {
      if (window.google && google.accounts && google.accounts.id) return ok();
      var s = document.createElement('script');
      s.src = 'https://accounts.google.com/gsi/client?hl=es';
      s.async = true;
      s.onload = function () { ok(); };
      s.onerror = function () { promesaGIS = null; mal(new Error('sin-ventana-google')); };
      document.head.appendChild(s);
      setTimeout(function () { mal(new Error('ventana-google-lenta')); }, 8000);
    });
    return promesaGIS;
  }
  function aHex(bytes) {
    return Array.prototype.map.call(bytes, function (b) { return ('0' + b.toString(16)).slice(-2); }).join('');
  }
  function nonceNuevo() { var a = new Uint8Array(32); crypto.getRandomValues(a); return aHex(a); }
  function sha256(texto) {
    return crypto.subtle.digest('SHA-256', new TextEncoder().encode(texto))
      .then(function (buf) { return aHex(new Uint8Array(buf)); });
  }

  /* Pone el botón oficial de Google dentro de «contenedor». Al pulsarlo se
     abre la ventana de Google encima del sitio y, al elegir la cuenta, se
     crea la sesión sin salir de la página. «alEntrar» recibe
     { sesion, user } o { error }. Si la librería de Google no carga, se
     deja el botón propio, que usa la redirección. Devuelve una promesa que
     dice si el botón de Google quedó puesto. */
  function montarBoton(contenedor, botonPropio, alEntrar) {
    var c = cliente();
    if (!contenedor || !c || !c.auth || typeof c.auth.signInWithIdToken !== 'function' ||
        !window.crypto || !crypto.subtle || typeof TextEncoder === 'undefined') return Promise.resolve(false);
    var crudo = nonceNuevo();
    return Promise.all([cargarGIS(), sha256(crudo)]).then(function (r) {
      google.accounts.id.initialize({
        client_id: GOOGLE_CLIENT_ID,
        nonce: r[1],
        ux_mode: 'popup',
        auto_select: false,
        context: 'signin',
        itp_support: true,
        callback: function (resp) {
          if (!resp || !resp.credential) return alEntrar({ error: new Error('sin-credencial') });
          c.auth.signInWithIdToken({ provider: 'google', token: resp.credential, nonce: crudo })
            .then(function (x) {
              if (x && x.error) return alEntrar({ error: x.error });
              var ses = x && x.data && x.data.session;
              if (!ses) return alEntrar({ error: new Error('sin-sesion') });
              alEntrar({ sesion: ses, user: x.data.user || ses.user });
            }, function (e) { alEntrar({ error: e }); });
        }
      });
      var ancho = Math.round(Math.min(400, Math.max(240, (contenedor.parentNode || contenedor).getBoundingClientRect().width || 360)));
      google.accounts.id.renderButton(contenedor, {
        type: 'standard', theme: 'outline', size: 'large', shape: 'pill',
        text: 'continue_with', logo_alignment: 'center', width: ancho, locale: 'es'
      });
      contenedor.hidden = false;
      if (botonPropio) botonPropio.hidden = true;
      return true;
    }).catch(function () { return false; });
  }

  /* Espera a que el cliente termine de leer la sesión que trajo Google. */
  function esperarSesion(ms) {
    var c = cliente();
    if (!c) return Promise.resolve(null);
    return new Promise(function (resolver) {
      var listo = false, sub = null;
      function terminar(s) {
        if (listo) return;
        listo = true;
        try { if (sub) sub.unsubscribe(); } catch (e) {}
        resolver(s || null);
      }
      try {
        var r = c.auth.onAuthStateChange(function (evento, sesion) {
          if (sesion && (evento === 'SIGNED_IN' || evento === 'INITIAL_SESSION' || evento === 'TOKEN_REFRESHED')) terminar(sesion);
        });
        sub = r && r.data && r.data.subscription;
      } catch (e) {}
      c.auth.getSession().then(function (r) {
        if (r && r.data && r.data.session) terminar(r.data.session);
      }).catch(function () {});
      setTimeout(function () {
        c.auth.getSession().then(function (r) { terminar(r && r.data && r.data.session); })
          .catch(function () { terminar(null); });
      }, ms || 8000);
    });
  }

  function terminarVuelta() { quitarMarca(MARCA_EN_CURSO); limpiarDireccion(); }

  /* Con qué entra la cuenta: si solo tiene Google, nunca eligió contraseña. */
  function proveedores(user) {
    var a = (user && user.app_metadata) || {};
    var lista = Array.isArray(a.providers) ? a.providers.slice() : [];
    if (!lista.length && a.provider) lista.push(a.provider);
    return lista;
  }
  function soloGoogle(user) {
    var l = proveedores(user);
    return l.length > 0 && l.every(function (p) { return p === 'google'; });
  }
  function usaGoogle(user) { return proveedores(user).indexOf('google') !== -1; }

  function nombreDeGoogle(user) {
    var m = (user && user.user_metadata) || {};
    return (m.full_name || m.name || '').trim();
  }

  /* Guardar y devolver lo que la persona ya escribió en un formulario, para
     que ir a Google y volver no le borre nada. La contraseña nunca se guarda. */
  function guardarFormulario(form) {
    if (!form) return;
    var datos = [];
    Array.prototype.forEach.call(form.elements, function (el) {
      if (!el.name || el.type === 'password' || el.type === 'file' || el.type === 'submit' || el.type === 'button') return;
      if (el.type === 'checkbox' || el.type === 'radio') {
        if (el.checked) datos.push({ n: el.name, v: el.value, c: 1 });
      } else if (el.value !== '') {
        datos.push({ n: el.name, v: el.value });
      }
    });
    ponerMarca(MARCA_FORMULARIO, JSON.stringify(datos));
  }

  function restaurarFormulario(form) {
    var crudo = leerMarca(MARCA_FORMULARIO);
    if (!form || !crudo) return false;
    quitarMarca(MARCA_FORMULARIO);
    var datos;
    try { datos = JSON.parse(crudo) || []; } catch (e) { return false; }
    function avisar(el) {
      ['input', 'change'].forEach(function (t) {
        try { el.dispatchEvent(new Event(t, { bubbles: true })); } catch (e) {}
      });
    }
    /* Primero las casillas (abren los campos que dependen de ellas), luego el resto. */
    datos.filter(function (d) { return d.c; }).forEach(function (d) {
      Array.prototype.forEach.call(form.querySelectorAll('[name="' + d.n.replace(/"/g, '') + '"]'), function (el) {
        if ((el.type === 'checkbox' || el.type === 'radio') && el.value === d.v && !el.checked) { el.checked = true; avisar(el); }
      });
    });
    datos.filter(function (d) { return !d.c; }).forEach(function (d) {
      var el = form.querySelector('[name="' + d.n.replace(/"/g, '') + '"]');
      if (el && el.type !== 'checkbox' && el.type !== 'radio') { el.value = d.v; avisar(el); }
    });
    return true;
  }

  window.EntrarConGoogle = {
    disponible: disponible,
    montarBoton: montarBoton,
    olvidarFormulario: function () { quitarMarca(MARCA_FORMULARIO); },
    iniciar: iniciar,
    volvioDeGoogle: volvioDeGoogle,
    errorDeVuelta: errorDeVuelta,
    esperarSesion: esperarSesion,
    terminarVuelta: terminarVuelta,
    soloGoogle: soloGoogle,
    usaGoogle: usaGoogle,
    nombreDeGoogle: nombreDeGoogle,
    guardarFormulario: guardarFormulario,
    restaurarFormulario: restaurarFormulario
  };
})();
