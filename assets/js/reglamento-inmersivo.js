/* Lectura inmersiva del reglamento.
 *
 * Miguel, 23 de diciembre de 2026: la bienvenida inmersiva debía continuar
 * en el reglamento «para hacerlo una sola experiencia»: una lectura
 * progresiva en la que van apareciendo los acuerdos uno por uno y la persona
 * responde «Sí, estoy de acuerdo» o «No estoy de acuerdo», y con cada clic
 * avanza, con una sensación de ligereza.
 *
 * Mismo terciopelo, mismos destellos y misma tipografía que la bienvenida
 * (assets/js/bienvenida-inmersiva.js), para que al pasar de una a otra no se
 * note el cambio de página. Se abre sola con ?inmersiva=1 (así llegan los
 * botones de la bienvenida) o con el botón «Lectura guiada» de la portada.
 *
 * Siempre se puede volver atrás (botón, flecha izquierda del teclado) y
 * cambiar una respuesta. Las respuestas se recuerdan en esta pestaña mientras
 * dura la lectura. Al final, con todo aceptado, el registro se hace con el
 * mismo botón «Acepto» de la página (window.ReglamentoIlustrado.registrar).
 *
 * Todo texto se pone con textContent.
 */
(function () {
  'use strict';
  var CLAVE = 'mt_reglamento_inmersivo';
  var WHATSAPP = 'https://wa.me/529671836405?text=';

  /* Respuestas según lo que propone cada acuerdo (Miguel, 24 dic 2026:
     «estoy de acuerdo, me considero informado, doy mi consentimiento»).
     «Lo tengo claro» en lugar de «me considero informado» para que se lea
     bien sea quien sea la persona. */
  var RESPUESTAS = {
    acuerdo: ['Sí, estoy de acuerdo', 'No estoy de acuerdo'],
    informado: ['Lo tengo claro', 'Tengo una duda'],
    compromiso: ['Me comprometo', 'Prefiero conversarlo'],
    consentimiento: ['Doy mi consentimiento', 'No doy mi consentimiento']
  };

  function nodo(tag, clase, txt) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }
  function boton(clase, txt, accion) {
    var b = nodo('button', clase, txt);
    b.type = 'button';
    b.addEventListener('click', accion);
    return b;
  }
  /* Fondos fotográficos por tema (Miguel, 24 dic 2026: imágenes realistas
     de alto impacto en lugar de iconos). Cada acuerdo toma el fondo de su
     tema; mientras la foto no está en assets/img/reglamento/, queda el
     terciopelo de siempre, que también se ve terminado. */
  var CARPETA = 'assets/img/reglamento/';
  var FONDOS = {
    reserva: 'agenda', calendario: 'agenda', cambio: 'agenda',
    reloj: 'reloj', libro: 'cuaderno', cuaderno: 'cuaderno', carpeta: 'cuaderno',
    material: 'libros', diploma: 'diploma', escudo: 'privacidad',
    voz: 'conversacion', conversar: 'conversacion', grupo: 'conversacion',
    mano: 'acuerdo', aula: 'aula', seguir: 'aula',
    camara: 'camara', audifonos: 'audio', portatil: 'escritorio', conexion: 'escritorio', alternar: 'escritorio',
    lugar: 'cabanas', lluvia: 'lluvia', silencio: 'telefono'
  };
  var cargadas = {};
  function fondo(capa, tema) {
    var nombre = FONDOS[tema] || tema || 'portada';
    var ruta = CARPETA + nombre + '.webp';
    capa.setAttribute('data-tema', nombre);
    if (cargadas[ruta] === false) { capa.style.removeProperty('--ri-fondo'); capa.classList.remove('ri-con-foto'); return; }
    if (cargadas[ruta]) { capa.style.setProperty('--ri-fondo', 'url("' + ruta + '")'); capa.classList.add('ri-con-foto'); return; }
    capa.classList.remove('ri-con-foto');
    var img = new Image();
    img.onload = function () {
      cargadas[ruta] = true;
      if (capa.getAttribute('data-tema') === nombre) { capa.style.setProperty('--ri-fondo', 'url("' + ruta + '")'); capa.classList.add('ri-con-foto'); }
    };
    img.onerror = function () { cargadas[ruta] = false; };
    img.src = ruta;
  }

  function icono(nombre) {
    var s = nodo('span', 'ri-icono');
    s.setAttribute('aria-hidden', 'true');
    if (window.IconosTrazo && nombre) s.appendChild(window.IconosTrazo.svg(nombre));
    return s;
  }
  function flecha() {
    var ns = 'http://www.w3.org/2000/svg';
    var s = document.createElementNS(ns, 'svg');
    s.setAttribute('viewBox', '0 0 24 24');
    s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(ns, 'path');
    p.setAttribute('d', 'M15 5l-7 7 7 7');
    s.appendChild(p);
    return s;
  }
  function leer() {
    try { return JSON.parse(sessionStorage.getItem(CLAVE) || '{}') || {}; } catch (e) { return {}; }
  }
  function guardar(m) {
    try { sessionStorage.setItem(CLAVE, JSON.stringify(m)); } catch (e) {}
  }

  /* Los acuerdos, en el orden del folleto: primero los de todos, después los
     de su formato y los de su lugar. Al final, el uso educativo de la imagen,
     que también se acepta. Al becado no se le muestra la regla del pago. */
  function armarLista() {
    var datos = window.ReglamentoIlustrado.acuerdos();
    var becado = document.documentElement.classList.contains('becado');
    var lista = [];
    datos.grupos.forEach(function (g) {
      g.reglas.forEach(function (r) {
        if (r.dinero && becado) return;
        lista.push({ id: g.rotulo + '|' + r.t, rotulo: g.rotulo, i: r.i, t: r.t, p: r.p, alerta: r.alerta, r: RESPUESTAS[r.r] ? r.r : 'acuerdo', clave: r.r === 'acuerdo' || !!r.clave });
      });
    });
    lista.push({
      id: 'imagen', rotulo: 'Tu imagen y tu voz', i: 'escudo', t: 'Uso educativo de las grabaciones', r: 'consentimiento',
      p: 'Autorizo el uso educativo de mi imagen y mi voz en las grabaciones de clase, que solo se ven dentro de la plataforma.'
    });
    return { modalidad: datos.modalidad, clases: datos.clases || datos.modalidad, lista: lista };
  }

  function abrir() {
    if (!window.ReglamentoIlustrado || document.querySelector('.ri-capa')) {
      document.documentElement.classList.remove('ri-precarga');
      return;
    }
    var datos = armarLista();
    var lista = datos.lista;
    var memoria = leer();
    if (memoria.modalidad !== datos.modalidad) memoria = { modalidad: datos.modalidad, r: {} };
    var respuestas = memoria.r || {};
    var total = lista.length;
    var menos = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    var capa = nodo('div', 'ri-capa');
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Lectura guiada del reglamento');

    var brillo = nodo('div', 'ri-brillo');
    brillo.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 18; k++) {
      var c = nodo('i');
      c.style.setProperty('--x', Math.round(Math.random() * 100) + '%');
      c.style.setProperty('--d', (6 + Math.random() * 8).toFixed(1) + 's');
      c.style.setProperty('--r', (Math.random() * 6).toFixed(1) + 's');
      brillo.appendChild(c);
    }
    capa.appendChild(brillo);

    var cabeza = nodo('div', 'ri-cabeza');
    var atras = boton('ri-atras', '', function () { if (actual > 0) mostrar(actual - 1, -1); });
    atras.appendChild(flecha());
    atras.appendChild(nodo('span', '', 'Atrás'));
    atras.setAttribute('aria-label', 'Volver al acuerdo anterior');
    var barra = nodo('div', 'ri-barra');
    barra.setAttribute('aria-hidden', 'true');
    var relleno = nodo('i');
    barra.appendChild(relleno);
    var cuenta = nodo('span', 'ri-cuenta');
    var cerrarB = boton('ri-cerrar', 'Ver el folleto', function () { cerrar(); });
    cabeza.appendChild(atras);
    cabeza.appendChild(barra);
    cabeza.appendChild(cuenta);
    cabeza.appendChild(cerrarB);
    capa.appendChild(cabeza);

    var escenario = nodo('div', 'ri-escenario');
    escenario.setAttribute('aria-live', 'polite');
    capa.appendChild(escenario);

    /* Escenas: 0 es la entrada, de 1 a total los acuerdos, total + 1 el cierre. */
    var actual = 0;

    function progreso(i) {
      var hechos = Math.max(0, Math.min(i, total + 1) - 1);
      if (i > total) hechos = total;
      relleno.style.width = (hechos / total * 100) + '%';
      cuenta.textContent = i >= 1 && i <= total ? i + ' de ' + total : '';
      atras.classList.toggle('ri-oculto', i === 0);
    }

    function escena(sentido) {
      var caja = nodo('div', 'ri-escena' + (sentido < 0 ? ' ri-desde-izq' : ''));
      return caja;
    }

    function entrada() {
      var caja = escena(1);
      caja.appendChild(nodo('p', 'ri-kicker', 'Tu reglamento'));
      caja.appendChild(nodo('h2', 'ri-titulo', 'Lo que acordamos, con claridad'));
      caja.appendChild(nodo('p', 'ri-texto', 'Te muestro uno por uno los acuerdos de tus clases ' + datos.clases + '. Léelos con calma y respóndeme en cada uno; si quieres cambiar una respuesta, puedes volver atrás cuando quieras.'));
      var bs = nodo('div', 'ri-botones');
      bs.appendChild(boton('ri-btn', 'Comenzar', function () { mostrar(primeraSinResponder() || 1, 1); }));
      caja.appendChild(bs);
      return caja;
    }

    function primeraSinResponder() {
      for (var j = 0; j < total; j++) if (!respuestas[lista[j].id]) return j > 0 ? j + 1 : null;
      return null;
    }

    function acuerdo(i, sentido) {
      var a = lista[i - 1];
      var caja = escena(sentido);
      caja.appendChild(nodo('p', 'ri-kicker', a.rotulo));
      caja.appendChild(nodo('h2', 'ri-titulo ri-titulo-acuerdo', a.t));
      caja.appendChild(nodo('p', 'ri-texto', a.p));
      if (a.alerta) {
        var alerta = nodo('p', 'ri-alerta');
        alerta.setAttribute('role', 'note');
        alerta.appendChild(nodo('strong', '', 'Importante'));
        alerta.appendChild(nodo('span', '', a.alerta.replace(/^Importante:\s*/, '')));
        caja.appendChild(alerta);
      }
      var bs = nodo('div', 'ri-botones ri-respuesta');
      var textos = RESPUESTAS[a.r];
      var si = boton('ri-btn', textos[0], function () { responder(i, 'si'); });
      var no = boton('ri-btn linea', textos[1], function () { responder(i, 'no'); });
      var previa = respuestas[a.id];
      if (previa === 'si') si.classList.add('ri-elegido');
      if (previa === 'no') no.classList.add('ri-elegido');
      si.setAttribute('aria-pressed', previa === 'si' ? 'true' : 'false');
      no.setAttribute('aria-pressed', previa === 'no' ? 'true' : 'false');
      bs.appendChild(si);
      bs.appendChild(no);
      caja.appendChild(bs);
      return caja;
    }

    function responder(i, valor) {
      var a = lista[i - 1];
      respuestas[a.id] = valor;
      guardar({ modalidad: datos.modalidad, r: respuestas });
      var marca = escenario.querySelector(valor === 'si' ? '.ri-respuesta .ri-btn:not(.linea)' : '.ri-respuesta .ri-btn.linea');
      if (marca) marca.classList.add('ri-elegido');
      /* Un «no» a un acuerdo esencial no se deja para el final: en ese
         momento la persona elige conversarlo con Miguel o declinar las
         clases (Miguel, 24 dic 2026). */
      var siguiente = valor === 'no' && a.clave ? function () { pintar(esencial(a, i)); } : function () { mostrar(i + 1, 1); };
      setTimeout(siguiente, menos ? 0 : 260);
    }

    function pintar(caja) {
      escenario.innerHTML = '';
      escenario.appendChild(caja);
      var foco = caja.querySelector('.ri-btn');
      if (foco) foco.focus({ preventScroll: true });
    }

    function mensajeWhatsApp(texto) {
      var wa = enlace('ri-btn', '', WHATSAPP + encodeURIComponent(texto));
      wa.target = '_blank';
      wa.rel = 'noopener';
      return wa;
    }

    function esencial(a, i) {
      var caja = escena(1);
      caja.appendChild(nodo('p', 'ri-kicker', 'Un acuerdo esencial'));
      caja.appendChild(nodo('h2', 'ri-titulo ri-titulo-acuerdo', a.t));
      caja.appendChild(nodo('p', 'ri-texto', 'Este punto es parte esencial de cómo funcionan tus clases. Gracias por decírmelo con franqueza: si quieres, lo conversamos y buscamos juntos la mejor forma de trabajar; si prefieres no continuar, también puedes declinar las clases.'));
      var bs = nodo('div', 'ri-botones');
      var wa = mensajeWhatsApp('Hola Miguel, leí mi reglamento y me gustaría conversar contigo este punto: ' + a.t + '.');
      wa.textContent = 'Conversarlo con Miguel';
      bs.appendChild(wa);
      bs.appendChild(boton('ri-btn linea', 'Declinar las clases', function () { pintar(declinar(a, i)); }));
      bs.appendChild(boton('ri-btn linea', 'Volver a leerlo', function () { mostrar(i, -1); }));
      caja.appendChild(bs);
      var seguir = nodo('p', 'ri-nota');
      seguir.appendChild(boton('ri-enlace', 'Seguir leyendo el reglamento', function () { mostrar(i + 1, 1); }));
      caja.appendChild(seguir);
      return caja;
    }

    function declinar(a, i) {
      var caja = escena(1);
      caja.appendChild(nodo('p', 'ri-kicker', 'Tu decisión'));
      caja.appendChild(nodo('h2', 'ri-titulo', 'Entiendo y lo respeto'));
      caja.appendChild(nodo('p', 'ri-texto', 'Gracias por tomarte el tiempo de leerlo con atención. Para cerrar tu inscripción con claridad, avísame por WhatsApp; con tu mensaje lo dejo todo en orden. Si cambias de opinión, aquí te espera el reglamento.'));
      var bs = nodo('div', 'ri-botones');
      var wa = mensajeWhatsApp('Hola Miguel, leí mi reglamento y prefiero no continuar con las clases, porque no estoy de acuerdo con este punto: ' + a.t + '.');
      wa.textContent = 'Avisarle a Miguel';
      bs.appendChild(wa);
      bs.appendChild(boton('ri-btn linea', 'Cambié de opinión', function () { mostrar(i, -1); }));
      caja.appendChild(bs);
      return caja;
    }

    function pendientes() {
      return lista.filter(function (a) { return respuestas[a.id] !== 'si'; });
    }

    function cierre() {
      var caja = escena(1);
      var faltan = pendientes();
      var noAcuerdo = faltan.filter(function (a) { return respuestas[a.id] === 'no'; });
      var est = window.ReglamentoIlustrado.estado();

      if (!faltan.length) {
        caja.appendChild(nodo('p', 'ri-kicker', 'Todo claro'));
        caja.appendChild(nodo('h2', 'ri-titulo', est.hecho ? 'Ya lo tenías aceptado' : 'Merci, todo en orden'));
        var msg = nodo('p', 'ri-texto');
        var bs = nodo('div', 'ri-botones');
        if (est.hecho) {
          msg.textContent = 'Tu aceptación ya está registrada en la plataforma. Puedes volver a leer el reglamento cuando quieras.';
          bs.appendChild(enlace('ri-btn', 'Volver a mi espacio', 'panel-estudiante.html'));
        } else if (est.sesion) {
          msg.textContent = 'Recorriste los ' + total + ' puntos de tu reglamento y estás conforme con todos. Con un clic queda registrada tu aceptación.';
          var reg = boton('ri-btn', 'Registrar mi aceptación', async function () {
            reg.disabled = true;
            reg.textContent = 'Un momento…';
            var ok = await window.ReglamentoIlustrado.registrar();
            if (ok) {
              try { sessionStorage.removeItem(CLAVE); } catch (e) {}
              escenario.innerHTML = '';
              escenario.appendChild(registrado());
              progreso(total + 1);
            } else {
              reg.disabled = false;
              reg.textContent = 'Registrar mi aceptación';
              msg.textContent = 'Todavía no quedó registrado. Inténtalo de nuevo en un momento o escríbeme por WhatsApp.';
            }
          });
          bs.appendChild(reg);
        } else {
          msg.textContent = 'Recorriste los ' + total + ' puntos de tu reglamento y estás conforme con todos. Para dejarlo registrado, entra a tu espacio: vuelves directo aquí, con tus respuestas guardadas.';
          var entrar = enlace('ri-btn', 'Entrar a mi espacio', 'login.html');
          entrar.addEventListener('click', function () {
            try { sessionStorage.setItem('mt_volver', 'reglamento-ilustrado.html?inmersiva=1'); } catch (e) {}
          });
          bs.appendChild(entrar);
        }
        caja.appendChild(msg);
        caja.appendChild(bs);
        return caja;
      }

      if (noAcuerdo.length && noAcuerdo.length === faltan.length) {
        /* Lo que sigue cuando dice «No estoy de acuerdo» lo decide Miguel.
           Mientras tanto: nada queda registrado, la persona ve qué puntos
           marcó, puede revisarlos y escribirle para conversarlos. */
        caja.appendChild(nodo('p', 'ri-kicker', 'Lo conversamos'));
        caja.appendChild(nodo('h2', 'ri-titulo', noAcuerdo.length === 1 ? 'Un punto por conversar' : noAcuerdo.length + ' puntos por conversar'));
        caja.appendChild(nodo('p', 'ri-texto', 'Gracias por decírmelo con franqueza. Tu aceptación queda pendiente hasta que conversemos estos puntos y encontremos la mejor forma de trabajar.'));
        var ul = nodo('ul', 'ri-puntos');
        noAcuerdo.forEach(function (a) { ul.appendChild(nodo('li', '', a.t)); });
        caja.appendChild(ul);
        var bs2 = nodo('div', 'ri-botones');
        var texto = 'Hola Miguel, leí mi reglamento y quisiera conversar estos puntos: ' + noAcuerdo.map(function (a) { return a.t; }).join('; ') + '.';
        var wa = mensajeWhatsApp(texto);
        wa.textContent = 'Conversarlo con Miguel';
        bs2.appendChild(wa);
        var esenciales = noAcuerdo.filter(function (x) { return x.clave; });
        if (esenciales.length) {
          bs2.appendChild(boton('ri-btn linea', 'Declinar las clases', function () { pintar(declinar(esenciales[0], lista.indexOf(esenciales[0]) + 1)); }));
        }
        bs2.appendChild(boton('ri-btn linea', 'Revisar mis respuestas', function () { mostrar(lista.indexOf(noAcuerdo[0]) + 1, -1); }));
        caja.appendChild(bs2);
        return caja;
      }

      /* Quedó alguno sin responder (por ejemplo, si cerró y volvió). */
      caja.appendChild(nodo('p', 'ri-kicker', 'Casi listo'));
      caja.appendChild(nodo('h2', 'ri-titulo', 'Te falta responder un punto'));
      caja.appendChild(nodo('p', 'ri-texto', 'Para terminar tu lectura, responde los puntos que quedaron sin respuesta.'));
      var bs3 = nodo('div', 'ri-botones');
      bs3.appendChild(boton('ri-btn', 'Ir al primero', function () {
        var sin = lista.filter(function (a) { return !respuestas[a.id]; })[0] || faltan[0];
        mostrar(lista.indexOf(sin) + 1, -1);
      }));
      caja.appendChild(bs3);
      return caja;
    }

    function registrado() {
      var caja = escena(1);
      caja.appendChild(nodo('p', 'ri-kicker', 'Registrado'));
      caja.appendChild(nodo('h2', 'ri-titulo', 'Merci, quedó guardado'));
      caja.appendChild(nodo('p', 'ri-texto', 'Tu aceptación ya está en la plataforma. Puedes volver a leer el reglamento aquí cuando quieras.'));
      var bs = nodo('div', 'ri-botones');
      bs.appendChild(enlace('ri-btn', 'Volver a mi espacio', 'panel-estudiante.html'));
      bs.appendChild(boton('ri-btn linea', 'Ver el folleto', function () { cerrar(); }));
      caja.appendChild(bs);
      return caja;
    }

    function enlace(clase, txt, href) {
      var a = nodo('a', clase, txt);
      a.href = href;
      return a;
    }

    function mostrar(i, sentido) {
      actual = Math.max(0, Math.min(i, total + 1));
      escenario.innerHTML = '';
      fondo(capa, actual >= 1 && actual <= total ? lista[actual - 1].i : 'portada');
      var caja = actual === 0 ? entrada() : (actual <= total ? acuerdo(actual, sentido || 1) : cierre());
      escenario.appendChild(caja);
      progreso(actual);
      var foco = caja.querySelector('.ri-btn');
      if (foco) foco.focus({ preventScroll: true });
    }

    function cerrar() {
      document.removeEventListener('keydown', teclas);
      capa.classList.add('ri-saliendo');
      document.documentElement.classList.remove('ri-precarga');
      setTimeout(function () {
        if (capa.parentNode) capa.parentNode.removeChild(capa);
        document.body.classList.remove('ri-abierta');
        var destino = document.getElementById('aceptar');
        if (destino && actual > total) destino.scrollIntoView({ block: 'start' });
      }, 350);
    }

    function teclas(ev) {
      if (ev.key === 'Escape') cerrar();
      if (ev.key === 'ArrowLeft' && actual > 0) mostrar(actual - 1, -1);
      if (ev.key === 'ArrowRight' && actual >= 1 && actual <= total && respuestas[lista[actual - 1].id]) mostrar(actual + 1, 1);
    }

    document.addEventListener('keydown', teclas);
    document.body.classList.add('ri-abierta');
    document.body.appendChild(capa);
    document.documentElement.classList.remove('ri-precarga');
    mostrar(0, 1);
  }

  /* Botón de la portada para cualquier alumno que quiera la lectura guiada. */
  var lanzador = document.getElementById('btn-inmersiva');
  if (lanzador) lanzador.addEventListener('click', abrir);

  /* Llegando desde la bienvenida, la lectura se abre sola. Espera a saber si
     hay sesión, para que el cierre ofrezca el botón correcto. */
  var pedido = false;
  try { pedido = new URLSearchParams(location.search).get('inmersiva') === '1'; } catch (e) {}
  if (pedido) {
    var intentos = 0;
    (function esperar() {
      intentos++;
      var listo = window.ReglamentoIlustrado && window.ReglamentoIlustrado.estado().listo;
      if (listo || intentos > 40) abrir();
      else setTimeout(esperar, 100);
    })();
  }

  window.ReglamentoInmersivo = { abrir: abrir };
})();
