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
      s.src = 'https://accounts.google.com/gsi/client';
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

  /* Resuelve con { session, user }, con 'cancelado' si la persona cerró la
     ventana, o con null si la ventana no pudo mostrarse. */
  function entrarDirecto() {
    var c = cliente();
    if (!c || !c.auth || typeof c.auth.signInWithIdToken !== 'function' ||
        !window.crypto || !crypto.subtle || typeof TextEncoder === 'undefined') return Promise.resolve(null);
    var crudo = nonceNuevo();
    return Promise.all([cargarGIS(), sha256(crudo)]).then(function (r) {
      var hash = r[1];
      return new Promise(function (resolver, rechazar) {
        var cerrado = false;
        function fin(v) { if (!cerrado) { cerrado = true; resolver(v); } }
        function falla(e) { if (!cerrado) { cerrado = true; rechazar(e); } }
        google.accounts.id.initialize({
          client_id: GOOGLE_CLIENT_ID,
          nonce: hash,
          auto_select: false,
          cancel_on_tap_outside: true,
          context: 'signin',
          use_fedcm_for_prompt: true,
          itp_support: true,
          callback: function (resp) {
            if (!resp || !resp.credential) return fin(null);
            c.auth.signInWithIdToken({ provider: 'google', token: resp.credential, nonce: crudo })
              .then(function (x) {
                if (x && x.error) return falla(x.error);
                fin(x && x.data && x.data.session ? { session: x.data.session, user: x.data.user || x.data.session.user } : null);
              }, falla);
          }
        });
        google.accounts.id.prompt(function (n) {
          try {
            if (n.isNotDisplayed && n.isNotDisplayed()) return fin(null);
            if (n.isSkippedMoment && n.isSkippedMoment()) {
              var motivo = n.getSkippedReason ? n.getSkippedReason() : '';
              return fin(motivo === 'user_cancel' || motivo === 'tap_outside' ? 'cancelado' : null);
            }
            if (n.isDismissedMoment && n.isDismissedMoment() && n.getDismissedReason && n.getDismissedReason() !== 'credential_returned') fin('cancelado');
          } catch (e) { fin(null); }
        });
      });
    }).catch(function (e) {
      if (e && e.message && /ventana-google/.test(e.message)) return null;
      throw e;
    });
  }

  /* La puerta única para los botones: primero la ventana de Google y, si
     no se puede, la redirección. Resuelve con { sesion, user },
     { cancelado: true } o { redirige: true }. */
  function entrar(pagina) {
    return entrarDirecto().then(null, function (e) {
      console.warn('La ventana de Google no completó la entrada; se usa la redirección.', e);
      return null;
    }).then(function (r) {
      if (r === 'cancelado') return { cancelado: true };
      if (r && r.session) return { sesion: r.session, user: r.user };
      return iniciar(pagina).then(function () { return { redirige: true }; });
    });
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
    preparar: function () { cargarGIS().catch(function () {}); },
    entrar: entrar,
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
