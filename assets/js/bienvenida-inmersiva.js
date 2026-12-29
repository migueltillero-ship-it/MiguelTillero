/* Pantalla de bienvenida inmersiva.
 *
 * Miguel la pidió como «una pantalla grande, como si fuese un video»: al
 * terminar la inscripción y al confirmar la propuesta, la persona recibe las
 * gracias y la felicitación por la decisión que acaba de tomar. Son cuatro
 * escenas que avanzan solas, como un video corto, con su barra de progreso;
 * se pueden saltar en cualquier momento y los botones del final funcionan
 * desde el primer instante.
 *
 * Uso:
 *   BienvenidaInmersiva.abrir({
 *     nombre: 'Ana',
 *     momento: 'inscripcion' | 'propuesta',
 *     cuenta: 'creada' | 'ya-existia' | 'fallo' | …   (solo inscripción; opcional)
 *     acciones: [{ texto: 'Entrar a mi espacio', href: 'login.html' }, …]
 *   });
 *
 * Todo texto se pone con textContent.
 */
(function () {
  'use strict';
  var DURACION = 3800;

  function nodo(tag, clase, txt) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }

  /* La última escena dice lo que de verdad pasó con la cuenta. Antes decía
     siempre «Tu espacio ya está abierto», también cuando la plataforma no
     había podido crearla, y la persona se iba a entrar con una cuenta que no
     existía. Sin dato (páginas que no lo pasan) se queda el texto de siempre. */
  function finalInscripcion(cuenta) {
    if (cuenta === 'ya-existia') {
      return { kicker: 'Lo que sigue', titulo: 'Tu espacio te espera', texto: 'Ya tenías cuenta en la plataforma: entra con tu contraseña de siempre. En estos días te llega tu propuesta.', final: true };
    }
    if (cuenta === 'google') {
      return { kicker: 'Lo que sigue', titulo: 'Tu espacio ya está abierto', texto: 'Entra con tu cuenta de Google: el primer módulo de fonética te espera. En estos días te llega tu propuesta.', final: true };
    }
    if (cuenta && cuenta !== 'creada') {
      return { kicker: 'Lo que sigue', titulo: 'Tu inscripción ya me llegó', texto: 'Tu espacio en la plataforma te lo abro yo y te escribo en estos días con tu acceso y tu propuesta.', final: true };
    }
    return { kicker: 'Lo que sigue', titulo: 'Tu espacio ya está abierto', texto: 'Confirma tu correo y entra: el primer módulo de fonética te espera. En estos días te llega tu propuesta.', final: true };
  }

  function escenas(o) {
    var nombre = (o.nombre || '').trim();
    var primera = o.momento === 'propuesta'
      ? { kicker: 'Confirmado', titulo: nombre ? 'Merci, ' + nombre : 'Merci', texto: 'Tu horario quedó asegurado y tu plan ya está en marcha.' }
      : { kicker: 'Inscripción recibida', titulo: nombre ? 'Bienvenue, ' + nombre : 'Bienvenue', texto: 'Gracias por confiarme tu aprendizaje del francés.' };
    return [
      primera,
      { kicker: 'Una gran decisión', titulo: 'Aprender francés de la mano de un especialista', texto: 'Trece años enseñando francés, ahora contigo: cada clase pensada para ti.' },
      { kicker: 'Nuestro compromiso', titulo: 'Desde hoy, en las mejores condiciones', texto: 'Con la mejor disposición y de la manera más adaptada a lo que necesitas.' },
      o.momento === 'propuesta'
        ? { kicker: 'Lo que sigue', titulo: 'Tu reglamento y tu acuerdo', texto: 'Léelos con calma en tu espacio. Con tu pago confirmado, tu horario queda reservado formalmente y comenzamos.', final: true }
        : finalInscripcion(o.cuenta)
    ];
  }

  function abrir(o) {
    o = o || {};
    var menos = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var lista = escenas(o);
    var capa = nodo('div', 'bi-capa');
    capa.setAttribute('role', 'dialog');
    capa.setAttribute('aria-modal', 'true');
    capa.setAttribute('aria-label', 'Bienvenida');

    var brillo = nodo('div', 'bi-brillo'); brillo.setAttribute('aria-hidden', 'true');
    for (var k = 0; k < 18; k++) {
      var c = nodo('i');
      c.style.setProperty('--x', Math.round(Math.random() * 100) + '%');
      c.style.setProperty('--d', (6 + Math.random() * 8).toFixed(1) + 's');
      c.style.setProperty('--r', (Math.random() * 6).toFixed(1) + 's');
      brillo.appendChild(c);
    }
    capa.appendChild(brillo);

    var barras = nodo('div', 'bi-barras'); barras.setAttribute('aria-hidden', 'true');
    lista.forEach(function () { var b = nodo('span'); b.appendChild(nodo('i')); barras.appendChild(b); });
    capa.appendChild(barras);

    var escenario = nodo('div', 'bi-escenario');
    escenario.setAttribute('aria-live', 'polite');
    capa.appendChild(escenario);

    var saltar = nodo('button', 'bi-saltar', 'Saltar');
    saltar.type = 'button';
    capa.appendChild(saltar);

    var actual = -1, reloj = null;
    function mostrar(i) {
      actual = i;
      var e = lista[i];
      escenario.innerHTML = '';
      var caja = nodo('div', 'bi-escena');
      caja.appendChild(nodo('p', 'bi-kicker', e.kicker));
      caja.appendChild(nodo('h2', 'bi-titulo', e.titulo));
      caja.appendChild(nodo('p', 'bi-texto', e.texto));
      if (e.final) {
        var botones = nodo('div', 'bi-botones');
        (o.acciones || []).forEach(function (a, j) {
          var b = nodo('a', 'bi-btn' + (j ? ' linea' : ''), a.texto);
          b.href = a.href || '#';
          if (a.alHacerClic) b.addEventListener('click', a.alHacerClic);
          botones.appendChild(b);
        });
        var cerrarB = nodo('button', 'bi-btn linea', 'Cerrar');
        cerrarB.type = 'button';
        cerrarB.addEventListener('click', cerrar);
        botones.appendChild(cerrarB);
        caja.appendChild(botones);
        saltar.classList.add('bi-oculto');
      }
      escenario.appendChild(caja);
      Array.prototype.forEach.call(barras.children, function (b, j) {
        b.className = j < i ? 'hecha' : (j === i ? 'activa' : '');
        b.firstChild.style.animationDuration = DURACION + 'ms';
      });
      clearTimeout(reloj);
      if (!e.final && !menos) reloj = setTimeout(function () { mostrar(i + 1); }, DURACION);
      if (!e.final && menos) reloj = setTimeout(function () { mostrar(i + 1); }, DURACION * 1.4);
    }
    function cerrar() {
      clearTimeout(reloj);
      document.removeEventListener('keydown', teclas);
      capa.classList.add('bi-saliendo');
      setTimeout(function () { if (capa.parentNode) capa.parentNode.removeChild(capa); document.body.classList.remove('bi-abierta'); }, 350);
    }
    function teclas(ev) {
      if (ev.key === 'Escape') cerrar();
      if (ev.key === 'ArrowRight' && actual < lista.length - 1) mostrar(actual + 1);
    }
    saltar.addEventListener('click', function () { mostrar(lista.length - 1); });
    escenario.addEventListener('click', function (ev) {
      if (ev.target.closest('a, button')) return;
      if (actual < lista.length - 1) mostrar(actual + 1);
    });
    document.addEventListener('keydown', teclas);
    document.body.classList.add('bi-abierta');
    document.body.appendChild(capa);
    mostrar(0);
    saltar.focus();
    return { cerrar: cerrar };
  }

  window.BienvenidaInmersiva = { abrir: abrir };
})();
