/* Reglamento ilustrado: pinta las tarjetas según la modalidad elegida y, con
 * sesión, registra la lectura del reglamento y la autorización de imagen.
 *
 * Las reglas son las mismas de reglamento.html. La versión que se guarda es
 * la misma («2026-12») que usan contrato.html y acuerdo-grupo.html, para que
 * aceptarlo en cualquiera de las tres páginas cuente igual.
 *
 * Todo texto se pone con textContent: aquí no entra nada escrito por nadie.
 */
(function () {
  'use strict';
  var VERSION = '2026-12';

  var RECORRIDO = [
    ['💬', 'Me escribes', 'Por WhatsApp, y te respondo con todo lo que necesitas.'],
    ['📝', 'Te inscribes', 'Un solo formulario, para cualquier modalidad.'],
    ['🔑', 'Entras a tu espacio', 'Con el primer módulo de fonética ya abierto.'],
    ['📄', 'Recibes tu propuesta', 'Tu horario, tu plan y las formas de pago.'],
    ['✅', 'La confirmas', 'Con un clic, desde la misma página.'],
    ['📜', 'Lees este reglamento', 'Y lo aceptas aquí abajo.'],
    ['✍️', 'Firmas tu acuerdo', 'En línea, cuando lo hayas leído con calma.'],
    ['🇫🇷', 'Primera clase', 'Bienvenue : empezamos.']
  ];

  var COMUNES = [
    ['🤝', 'Tu lugar y el pago', 'Tu lugar queda reservado al acordar el calendario. Puedes entrar, firmar y empezar antes de pagar; si algo se complica, lo conversamos y lo acomodamos.'],
    ['⏰', 'Puntualidad', 'La clase empieza y termina a su hora. Te espero quince minutos; pasados esos, la clase cuenta como dada.'],
    ['📚', 'Si faltas, sigues al día', 'Te mando lo que vimos, los materiales y una guía para trabajarlo por tu cuenta.'],
    ['🎁', 'Material incluido', 'Todo el material digital está en tu espacio. Si tu itinerario pide un libro físico, ese lo compras tú.'],
    ['🎓', 'Exámenes oficiales', 'Te preparo para el DELF, el DALF, el TCF o el TEF; la inscripción y los derechos se gestionan con el centro oficial.'],
    ['🎥', 'Tu imagen, solo para aprender', 'Algunas clases se graban para que las repases. Solo las ven tú, tu grupo, tu representante y yo: nunca salen de la plataforma.'],
    ['🙋', 'Participación activa', 'El francés se aprende hablando: te equivocas, lo intentas otra vez y avanzas. Esa es la clase.']
  ];

  var LUGAR = {
    en_linea: { titulo: 'En línea', tarjetas: [
      ['📷', 'Cámara encendida', 'Toda la sesión: necesito ver tu boca para corregir la pronunciación y tu gesto para saber si entendiste.'],
      ['🎧', 'Audífonos o parlantes', 'Para escuchar bien cada sonido y que no haya eco.'],
      ['🎙️', 'Micrófono que funcione', 'Pruébalo antes de la clase: vas a hablar mucho.'],
      ['📶', 'Buena conexión', 'Una conexión estable a internet. Si un día falla, avísame al momento por WhatsApp.'],
      ['💻', 'Computadora o tableta', 'Apoyada sobre una mesa, no el teléfono en la mano mientras caminas.'],
      ['🤫', 'Un lugar tranquilo', 'Donde puedas hablar en voz alta sin ruido alrededor.'],
      ['🔗', 'Por Microsoft Teams', 'El botón para entrar a la clase está siempre en tu espacio.']
    ] },
    presencial: { titulo: 'Presencial', tarjetas: [
      ['📍', 'En San Cristóbal', 'En el lugar que acordemos para tus clases.'],
      ['🚶', 'Llegar a tiempo', 'Así aprovechamos la sesión completa.'],
      ['📓', 'Cuaderno y material', 'Trae tu cuaderno y el material del día revisado.'],
      ['📵', 'El teléfono, guardado', 'Durante la clase, el francés pide tu atención entera.']
    ] },
    hibrida: { titulo: 'Híbrida', tarjetas: [
      ['🔁', 'Dos formatos, un solo plan', 'Acordamos qué sesiones son en línea y cuáles presenciales, y te lo confirmo cada semana.'],
      ['📷', 'En línea, cámara encendida', 'Con audífonos o parlantes, micrófono que funcione y buena conexión.'],
      ['📍', 'En presencial, puntualidad', 'En San Cristóbal, con tu cuaderno y el material del día.'],
      ['🔗', 'Todo en tu espacio', 'El enlace de Teams y los materiales, siempre en el mismo lugar.']
    ] }
  };

  var FORMATO = {
    particular: { titulo: 'Particular', tarjetas: [
      ['🗓️', 'Horario a tu medida', 'Lo acordamos juntos y queda en tu acuerdo de aprendizaje.'],
      ['↔️', 'Mover una clase', 'Con veinticuatro horas de aviso, la movemos sin que cuente.'],
      ['🔄', 'Vale para los dos', 'Si el que falla soy yo, te repongo la clase sin descontarla de tu paquete.']
    ] },
    semigrupal: { titulo: 'Semigrupal', tarjetas: [
      ['👥', 'De dos a cuatro personas', 'El horario se acuerda entre todos y queda en el acuerdo.'],
      ['▶️', 'La clase sigue', 'Si alguien falta, la clase se da con quien llega.'],
      ['🗣️', 'Los cambios, entre todos', 'Mover una sesión se acuerda con el grupo, con veinticuatro horas de aviso.']
    ] },
    grupal: { titulo: 'Grupal', tarjetas: [
      ['🏫', 'Horario del grupo', 'Las clases tienen su horario fijo durante el ciclo.'],
      ['▶️', 'Sin reprogramar', 'Las clases de grupo no se mueven de manera individual.'],
      ['📂', 'Nada se pierde', 'Si faltas, la presentación y la práctica de la sesión te esperan en tu espacio.']
    ] }
  };

  function el(id) { return document.getElementById(id); }
  function nodo(tag, clase, txt) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }
  function tarjeta(t, i) {
    var a = nodo('article', 'tarjeta');
    a.style.setProperty('--i', i);
    a.appendChild(nodo('span', 'icono', t[0])).setAttribute('aria-hidden', 'true');
    a.appendChild(nodo('h3', '', t[1]));
    a.appendChild(nodo('p', '', t[2]));
    return a;
  }
  function pintar(destino, lista) {
    var caja = el(destino);
    caja.innerHTML = '';
    lista.forEach(function (t, i) { caja.appendChild(tarjeta(t, i)); });
  }
  function elegido(nombre) {
    var r = document.querySelector('input[name="' + nombre + '"]:checked');
    return r ? r.value : null;
  }
  function marcar(nombre, valor) {
    var r = document.querySelector('input[name="' + nombre + '"][value="' + valor + '"]');
    if (r) r.checked = true;
  }

  function pintarModalidad() {
    var f = FORMATO[elegido('formato')] || FORMATO.particular;
    var l = LUGAR[elegido('lugar')] || LUGAR.en_linea;
    el('rotulo-modalidad').textContent = 'En tus clases · ' + f.titulo.toLowerCase() + ' · ' + l.titulo.toLowerCase();
    el('titulo-modalidad').textContent = 'Lo propio de tu modalidad';
    pintar('propias', l.tarjetas.concat(f.tarjetas));
  }

  /* La secuencia de arriba, numerada: es el folleto del proceso. */
  var ol = el('recorrido');
  RECORRIDO.forEach(function (p, i) {
    var li = nodo('li', 'paso');
    li.style.setProperty('--i', i);
    li.appendChild(nodo('span', 'icono', p[0])).setAttribute('aria-hidden', 'true');
    li.appendChild(nodo('b', '', p[1]));
    li.appendChild(nodo('small', '', p[2]));
    ol.appendChild(li);
  });
  pintar('comunes', COMUNES);

  /* La modalidad puede venir en el enlace (?formato=grupal&lugar=presencial),
     que es como la mandan los mensajes de WhatsApp del protocolo. */
  try {
    var q = new URLSearchParams(location.search);
    if (FORMATO[q.get('formato')]) marcar('formato', q.get('formato'));
    if (LUGAR[q.get('lugar')]) marcar('lugar', q.get('lugar'));
  } catch (e) {}
  document.querySelectorAll('input[name="formato"], input[name="lugar"]').forEach(function (r) {
    r.addEventListener('change', pintarModalidad);
  });
  pintarModalidad();

  /* ── Aceptación ─────────────────────────────────────────────────────── */
  var perfil = null;

  function revisar() {
    el('btn-aceptar').disabled = !(el('c-reglamento').checked && el('c-imagen').checked);
  }
  function mostrarHecho(cuando) {
    el('con-sesion').classList.add('oculto');
    el('hecho-txt').textContent = 'Ya aceptaste el reglamento y el uso educativo de tu imagen' +
      (cuando ? ' el ' + new Date(cuando).toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' }) : '') +
      '. Merci ! Puedes volver a leerlo aquí cuando quieras.';
    el('hecho').classList.remove('oculto');
  }

  async function iniciarSesion() {
    if (typeof supabaseConfigurado === 'undefined' || !supabaseConfigurado || typeof obtenerPerfilActual !== 'function') {
      el('sin-sesion').classList.remove('oculto');
      return;
    }
    var ctx = null;
    try { ctx = await obtenerPerfilActual(); } catch (e) {}
    if (!ctx || !ctx.perfil) {
      el('sin-sesion').classList.remove('oculto');
      el('btn-entrar').addEventListener('click', function () {
        try { sessionStorage.setItem('mt_volver', 'reglamento-ilustrado.html'); } catch (e) {}
      });
      return;
    }
    perfil = ctx.perfil;
    var nombre = (perfil.nombre_preferido || '').trim() || (perfil.nombre_completo || '').trim().split(/\s+/)[0];
    if (nombre) el('saludo').textContent = nombre + ', estas son las reglas de tus clases: claras, cortas y pensadas para que aprendas con tranquilidad.';
    if (perfil.representante_email) el('nota-menor').classList.remove('oculto');

    /* Si su propuesta ya dice la modalidad, se muestra esa de entrada. */
    try {
      var pr = await supabaseClient.from('propuestas').select('horario').eq('estudiante_id', perfil.id)
        .order('creado_en', { ascending: false }).limit(1);
      var m = pr.data && pr.data[0] && pr.data[0].horario && pr.data[0].horario.modalidad;
      if (m && !location.search) {
        if (FORMATO[m.formato]) marcar('formato', m.formato);
        if (LUGAR[m.lugar]) marcar('lugar', m.lugar);
        pintarModalidad();
      }
    } catch (e) {}

    var r = await supabaseClient.from('consentimientos').select('tipo, aceptado_en').eq('estudiante_id', perfil.id);
    var hechos = (r && r.data) || [];
    var regl = hechos.find(function (x) { return x.tipo === 'reglamento'; });
    var img = hechos.find(function (x) { return x.tipo === 'imagen'; });
    if (regl && img) { mostrarHecho(regl.aceptado_en); return; }
    if (regl) { el('c-reglamento').checked = true; el('c-reglamento').disabled = true; }
    if (img) { el('c-imagen').checked = true; el('c-imagen').disabled = true; }
    el('con-sesion').classList.remove('oculto');
    revisar();
  }

  el('c-reglamento').addEventListener('change', revisar);
  el('c-imagen').addEventListener('change', revisar);
  el('btn-aceptar').addEventListener('click', async function () {
    var b = el('btn-aceptar');
    b.disabled = true; b.textContent = 'Un momento…';
    var actos = [];
    if (!el('c-reglamento').disabled) actos.push('reglamento');
    if (!el('c-imagen').disabled) actos.push('imagen');
    for (var i = 0; i < actos.length; i++) {
      var res = await supabaseClient.rpc('registrar_consentimiento', {
        p_tipo: actos[i], p_version: VERSION, p_nombre: perfil.nombre_completo || null,
        p_grupo: null, p_agente: navigator.userAgent
      });
      if (res.error) {
        el('msg').innerHTML = '';
        el('msg').appendChild(nodo('div', 'aviso error', 'No se pudo registrar todavía. Inténtalo de nuevo en un momento o escríbeme por WhatsApp.'));
        b.disabled = false; b.textContent = 'Acepto';
        return;
      }
    }
    mostrarHecho(new Date().toISOString());
  });

  iniciarSesion();
})();
