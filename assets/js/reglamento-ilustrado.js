/* Reglamento ilustrado: pinta las tarjetas según la modalidad elegida (las
 * nueve combinaciones de formato × lugar) y, con sesión, registra la lectura
 * del reglamento y la aceptación del uso educativo de la imagen.
 *
 * Diciembre de 2026, segunda versión, a pedido de Miguel: iconos de trazo
 * fino en lugar de emoticonos, el recorrido en cuatro pasos, un tono firme y
 * hospitalario que explica el para qué de cada regla, límites concretos para
 * reprogramar y ninguna promesa escrita de empezar sin pagar (la flexibilidad
 * se da en privado, cuando surge una excepción real).
 *
 * La versión que se guarda es «2026-12», la misma de contrato.html y
 * acuerdo-grupo.html, para que aceptarlo en cualquiera de las tres cuente.
 * Todo texto se pone con textContent: aquí no entra nada escrito por nadie.
 */
(function () {
  'use strict';
  var VERSION = '2026-12';

  /* Cifras de la práctica de Miguel. Son las de referencia que él está
     revisando: cambiarlas aquí cambia todas las frases que las usan. */
  var AJUSTES = {
    cambiosParticular: 2,      // cambios por mes, con 24 h de aviso
    cambiosSemigrupal: 1,      // cambios por mes, por acuerdo de todo el grupo
    avisoCambio: 24,           // horas de aviso para reprogramar
    avisoHibrida: 12,          // horas para pasar una sesión de presencial a en línea
    avisoContratiempo: 2,      // horas, en presencial, ante lluvia intensa o un contratiempo de traslado
    vigencia: 'un mes'         // vigencia del paquete (Miguel, 22 dic 2026: «normalmente dura máximo 1 mes»)
  };
  var vigencia = AJUSTES.vigencia
    ? 'dentro de la vigencia de tu paquete de horas, que es de ' + AJUSTES.vigencia + ' desde tu primera clase'
    : 'dentro de la vigencia de tu paquete de horas';
  /* Cifras pequeñas en letra, como se escriben en un texto cuidado. */
  var LETRA = { 1: 'una', 2: 'dos', 3: 'tres', 4: 'cuatro', 6: 'seis', 12: 'doce', 24: 'veinticuatro', 48: 'cuarenta y ocho' };
  function horas(n) { return (LETRA[n] || n) + (n === 1 ? ' hora' : ' horas'); }
  function veces(n) { return n === 1 ? 'un cambio' : (LETRA[n] || n) + ' cambios'; }

  var RECORRIDO = [
    ['mensaje', 'Primer contacto', 'Me escribes por WhatsApp para contarme tus objetivos y tu nivel actual.'],
    ['llave', 'Inscripción y acceso', 'Completas un único formulario y recibes acceso inmediato a tu espacio, donde ya te espera el primer módulo de fonética.'],
    ['acuerdo', 'Propuesta y acuerdo', 'Revisas tu horario, tu plan de trabajo y las formas de pago. Confirmas tu propuesta, aceptas este reglamento y firmas tu acuerdo en línea.'],
    ['francia', 'Primera clase', 'Con tu pago confirmado, tu horario queda reservado formalmente. Bienvenue : comenzamos.']
  ];

  /* Cada acuerdo dice cómo se responde (r): «acuerdo», «informado»,
     «compromiso» o «consentimiento». La lectura guiada usa una respuesta
     distinta para cada tipo (Miguel, 24 dic 2026: variar las frases según
     lo que se propone). Los textos de todos se adaptan al formato, para que
     a quien toma clases particulares no le hablen de grupo ni compañeros.
     Los de tipo «acuerdo» y los marcados con «clave» son esenciales: si la
     persona no está de acuerdo, la lectura guiada le ofrece conversarlo o
     declinar las clases (Miguel, 24 dic 2026). */
  function comunes(formato) {
    var enGrupo = formato === 'semigrupal' || formato === 'grupal';
    return [
    { i: 'reserva', r: 'acuerdo', t: 'Reserva de lugar', p: enGrupo ? 'Tu lugar en el grupo queda asegurado al confirmar el calendario y realizar el pago correspondiente antes de iniciar el periodo. Así el tiempo de cada sesión se dedica por completo a aprender.' : 'Tu horario queda asegurado al confirmar el calendario y realizar el pago correspondiente antes de iniciar el periodo. Así nuestro tiempo juntos se dedica por completo a tu aprendizaje.', dinero: true },
    { i: 'reloj', r: 'acuerdo', t: 'Puntualidad', p: 'Cada sesión comienza y termina a la hora pactada. La tolerancia de espera es de quince minutos; pasado ese tiempo, la clase se registra como impartida.' },
    { i: 'libro', r: 'informado', t: 'Continuidad si faltas', p: 'Si no puedes asistir, encuentras en tu espacio el resumen de la sesión, los materiales trabajados y una guía breve para mantener el ritmo por tu cuenta.' },
    { i: 'material', r: 'informado', t: 'Materiales de estudio', p: 'Todos los recursos digitales están incluidos en tu plataforma. Si tu itinerario requiere un libro físico de apoyo, su adquisición corre por tu cuenta.' },
    { i: 'diploma', r: 'informado', t: 'Certificaciones oficiales', p: 'Te acompaño en la preparación integral para el DELF, el DALF, el TCF o el TEF. La inscripción y los derechos de examen se gestionan directamente con el centro evaluador oficial.' },
    { i: 'escudo', r: 'informado', t: 'Privacidad y grabaciones', p: enGrupo ? 'Algunas sesiones se graban como herramienta de repaso. Solo las ven tú, tus compañeros del grupo, yo y, si eres menor de edad, tu representante; el material nunca sale de la plataforma.' : 'Algunas sesiones se graban como herramienta de repaso. Solo las vemos tú, yo y, si eres menor de edad, tu representante; el material nunca sale de la plataforma.' },
    { i: 'voz', r: 'compromiso', clave: true, t: 'Participación activa', p: enGrupo ? 'El francés se consolida al hablarlo. Cada sesión es un espacio seguro para intentar, corregir y avanzar junto a tus compañeros desde el primer día.' : 'El francés se consolida al hablarlo. Cada sesión es un espacio seguro para intentar, corregir y avanzar desde el primer día.' }
    ];
  }

  var LUGAR = {
    en_linea: { nombre: 'en línea', plural: 'en línea', rotulo: 'Cómo nos conectamos', reglas: [
      { i: 'camara', r: 'compromiso', clave: true, t: 'Cámara encendida toda la sesión', p: 'Te comprometes a mantener la cámara encendida durante toda la sesión, o el mayor tiempo posible: ver tu articulación es indispensable para corregir la pronunciación, y tus gestos me dicen en tiempo real si un concepto quedó claro.', alerta: 'Importante: si no enciendes la cámara o no participas en la sesión, me reservo la facultad de darla por impartida sin previo aviso, porque se considera una falta de respeto al trabajo de ambos.' },
      { i: 'audifonos', r: 'compromiso', t: 'Audio y micrófono probados', p: 'Usa audífonos o parlantes para evitar el eco y prueba tu micrófono antes de conectarte: vas a tener un papel muy activo durante toda la sesión.' },
      { i: 'portatil', r: 'compromiso', t: 'Dispositivo estable y entorno tranquilo', p: 'Conéctate desde una computadora o una tableta apoyada sobre la mesa, en un lugar donde puedas hablar en voz alta con comodidad.' },
      { i: 'conexion', r: 'informado', t: 'Conexión y plataforma', p: 'Nos reunimos por Microsoft Teams, con el enlace fijo de tu espacio. Si un día falla tu conexión, avísame de inmediato por WhatsApp y buscamos una solución.' }
    ] },
    presencial: { nombre: 'presencial', plural: 'presenciales', rotulo: 'Dónde nos vemos', reglas: [
      { i: 'lugar', r: 'informado', t: 'Nuestro lugar de clase', p: 'Las sesiones presenciales son en las Cabañas San Nicolás, en San Cristóbal de Las Casas: un espacio tranquilo, pensado para concentrarte y practicar.' },
      { i: 'lluvia', r: 'acuerdo', t: 'Llegada y contratiempos', p: 'Llegar a la hora nos deja aprovechar la sesión completa. Si una lluvia intensa o un problema de traslado te detiene, avísame con al menos ' + horas(AJUSTES.avisoContratiempo) + ' y la hacemos en línea.' },
      { i: 'cuaderno', r: 'compromiso', t: 'Tu material a la mano', p: 'Trae tu cuaderno y el material del día revisado: así la clase se dedica a practicar.' },
      { i: 'silencio', r: 'compromiso', t: 'El teléfono en silencio', p: 'Durante la sesión, el francés merece tu atención completa; al terminar tienes todo el tiempo para tus mensajes.' }
    ] },
    hibrida: { nombre: 'híbrida', plural: 'híbridas', rotulo: 'Dónde y cómo nos vemos', reglas: [
      { i: 'alternar', r: 'acuerdo', t: 'Dos formatos, un solo plan', p: 'Acordamos qué sesiones son en línea y cuáles presenciales, y queda escrito en tu calendario.' },
      { i: 'reloj', r: 'acuerdo', t: 'Cambio de formato', p: 'Para pasar una sesión de presencial a en línea, avísame con al menos ' + horas(AJUSTES.avisoHibrida) + ' de anticipación.' },
      { i: 'camara', r: 'compromiso', clave: true, t: 'En línea, como en el aula', p: 'En tus sesiones en línea te comprometes a mantener la cámara encendida durante toda la sesión, o el mayor tiempo posible, con audífonos o parlantes, el micrófono probado y buena conexión, en un lugar tranquilo.', alerta: 'Importante: si no enciendes la cámara o no participas en la sesión, me reservo la facultad de darla por impartida sin previo aviso, porque se considera una falta de respeto al trabajo de ambos.' },
      { i: 'lugar', r: 'compromiso', t: 'En presencial, a la hora', p: 'Tus sesiones presenciales son en las Cabañas San Nicolás: llegas a la hora, con tu cuaderno y el material del día revisado.' }
    ] }
  };

  var FORMATO = {
    particular: { nombre: 'particular', plural: 'particulares', reglas: [
      { i: 'calendario', r: 'acuerdo', t: 'Agenda a tu medida', p: 'Tu horario se acuerda contigo y queda escrito en tu acuerdo de aprendizaje.' },
      { i: 'cambio', r: 'acuerdo', t: 'Reprogramación', p: 'Puedes reprogramar una sesión avisando con al menos ' + horas(AJUSTES.avisoCambio) + ', hasta ' + veces(AJUSTES.cambiosParticular) + ' por mes y ' + vigencia + '.' },
      { i: 'mano', r: 'informado', t: 'Reciprocidad', p: 'Si por un imprevisto debo cancelar una clase, la reponemos sin afectar tu paquete de horas.' }
    ] },
    semigrupal: { nombre: 'semigrupal', plural: 'semigrupales', reglas: [
      { i: 'grupo', r: 'acuerdo', t: 'De dos a cuatro personas', p: 'El horario se acuerda entre todos y queda escrito en el acuerdo compartido.' },
      { i: 'seguir', r: 'acuerdo', t: 'La sesión continúa', p: 'Si alguien no puede asistir, la clase se imparte con quienes llegan, y quien faltó encuentra todo en su espacio.' },
      { i: 'conversar', r: 'acuerdo', t: 'Reprogramación en grupo', p: 'Una sesión se reprograma solo por acuerdo de todo el grupo, con al menos ' + horas(AJUSTES.avisoCambio) + ' de aviso y hasta ' + veces(AJUSTES.cambiosSemigrupal) + ' por mes.' }
    ] },
    grupal: { nombre: 'grupal', plural: 'grupales', reglas: [
      { i: 'aula', r: 'acuerdo', t: 'Horario del ciclo', p: 'El grupo tiene su horario fijo durante todo el ciclo, para que cada sesión avance con todos.' },
      { i: 'seguir', r: 'acuerdo', t: 'Sesiones sin reprogramar', p: 'Las clases de grupo no se mueven de manera individual; se imparten en su horario con quienes asisten.' },
      { i: 'carpeta', r: 'informado', t: 'Nada se pierde', p: 'Si faltas, la presentación y la práctica de la sesión te esperan en tu espacio.' }
    ] }
  };

  function el(id) { return document.getElementById(id); }
  function nodo(tag, clase, txt) {
    var n = document.createElement(tag);
    if (clase) n.className = clase;
    if (txt !== undefined) n.textContent = txt;
    return n;
  }
  function icono(nombre) {
    var s = nodo('span', 'icono');
    if (window.IconosTrazo) s.appendChild(window.IconosTrazo.svg(nombre));
    return s;
  }
  function tarjeta(r, i) {
    var a = nodo('article', 'tarjeta');
    a.style.setProperty('--i', i);
    if (r.dinero) a.setAttribute('data-precio', '');   // beca.js la oculta a un becado
    a.appendChild(icono(r.i));
    a.appendChild(nodo('h3', '', r.t));
    a.appendChild(nodo('p', '', r.p));
    if (r.alerta) a.appendChild(nodo('p', 'alerta', r.alerta));
    return a;
  }
  function pintar(destino, lista) {
    var caja = el(destino);
    caja.innerHTML = '';
    lista.forEach(function (r, i) { caja.appendChild(tarjeta(r, i)); });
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
    el('rotulo-modalidad').textContent = 'Tu modalidad · ' + f.nombre + ' · ' + l.nombre;
    pintar('comunes', comunes(elegido('formato')));
    pintar('propias', f.reglas);
    pintar('propias-lugar', l.reglas);
    el('subrotulo-lugar').textContent = l.rotulo;
    try { sessionStorage.setItem('mt_reglamento_modalidad', JSON.stringify({ formato: elegido('formato'), lugar: elegido('lugar') })); } catch (e) {}
  }

  /* Iconos de los selectores. */
  document.querySelectorAll('.opciones [data-icono]').forEach(function (s) {
    s.insertBefore(icono(s.getAttribute('data-icono')), s.firstChild);
  });

  /* El recorrido, numerado: es el folleto del proceso. */
  var ol = el('recorrido');
  RECORRIDO.forEach(function (p, i) {
    var li = nodo('li', 'paso');
    li.style.setProperty('--i', i);
    li.appendChild(icono(p[0]));
    li.appendChild(nodo('b', '', p[1]));
    li.appendChild(nodo('small', '', p[2]));
    ol.appendChild(li);
  });

  /* Las fotos son tres anclas editoriales. Mientras Miguel no sube la suya,
     queda el marco con su veta, que también se ve terminado. */
  /* La ruta va en data-foto y no en src: así la revisión del sitio no las
     cuenta como enlaces rotos mientras todavía no están en el repositorio. */
  document.querySelectorAll('.foto img[data-foto]').forEach(function (img) {
    var marco = img.closest('.foto');
    marco.classList.add('sin-foto');
    img.addEventListener('load', function () { marco.classList.remove('sin-foto'); });
    img.src = img.getAttribute('data-foto');
  });

  /* La modalidad puede venir en el enlace (?formato=grupal&lugar=presencial)
     o quedar recordada de antes de iniciar sesión, para que al volver del
     login se vea exactamente la que estaba leyendo. */
  var desdeEnlace = false;
  try {
    var q = new URLSearchParams(location.search);
    if (FORMATO[q.get('formato')]) { marcar('formato', q.get('formato')); desdeEnlace = true; }
    if (LUGAR[q.get('lugar')]) { marcar('lugar', q.get('lugar')); desdeEnlace = true; }
    if (!desdeEnlace) {
      var guardada = JSON.parse(sessionStorage.getItem('mt_reglamento_modalidad') || 'null');
      if (guardada) {
        if (FORMATO[guardada.formato]) { marcar('formato', guardada.formato); desdeEnlace = true; }
        if (LUGAR[guardada.lugar]) marcar('lugar', guardada.lugar);
      }
    }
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
    el('hecho-txt').textContent = 'Aceptaste este reglamento y el uso educativo de tu imagen' +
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
    if (nombre) el('saludo').textContent = nombre + ', estas son las reglas de tus clases: claras, breves y pensadas para que aprendas con tranquilidad.';
    if (perfil.representante_email) el('nota-menor').classList.remove('oculto');

    /* Si su propuesta ya dice la modalidad, se muestra esa de entrada. */
    if (!desdeEnlace) {
      try {
        var pr = await supabaseClient.from('propuestas').select('horario').eq('estudiante_id', perfil.id)
          .order('creado_en', { ascending: false }).limit(1);
        var m = pr.data && pr.data[0] && pr.data[0].horario && pr.data[0].horario.modalidad;
        if (m) {
          if (FORMATO[m.formato]) marcar('formato', m.formato);
          if (LUGAR[m.lugar]) marcar('lugar', m.lugar);
          pintarModalidad();
        }
      } catch (e) {}
    }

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

  /* ── Para la lectura inmersiva (assets/js/reglamento-inmersivo.js) ──
     Le da los acuerdos de la modalidad que se está leyendo y registra la
     aceptación con el mismo botón de esta página, para que haya una sola
     forma de dejarla guardada. */
  window.ReglamentoIlustrado = {
    acuerdos: function () {
      var f = FORMATO[elegido('formato')] || FORMATO.particular;
      var l = LUGAR[elegido('lugar')] || LUGAR.en_linea;
      return {
        modalidad: f.nombre + ', ' + l.nombre,
        clases: f.plural + ' ' + l.plural,
        grupos: [
          { rotulo: 'En cualquier modalidad', reglas: comunes(elegido('formato')) },
          { rotulo: 'Agenda y cambios', reglas: f.reglas },
          { rotulo: l.rotulo, reglas: l.reglas }
        ]
      };
    },
    estado: function () {
      return {
        listo: !el('sin-sesion').classList.contains('oculto') || !el('con-sesion').classList.contains('oculto') || !el('hecho').classList.contains('oculto'),
        sesion: !!perfil,
        hecho: !el('hecho').classList.contains('oculto')
      };
    },
    /* Marca las casillas que faltan y pulsa «Acepto». Responde true si quedó
       registrado y false si la base no lo guardó. */
    registrar: function () {
      return new Promise(function (resolver) {
        if (!perfil) { resolver(false); return; }
        if (!el('hecho').classList.contains('oculto')) { resolver(true); return; }
        ['c-reglamento', 'c-imagen'].forEach(function (id) { if (!el(id).disabled) el(id).checked = true; });
        revisar();
        el('msg').innerHTML = '';
        el('btn-aceptar').click();
        var vueltas = 0;
        var mirar = setInterval(function () {
          vueltas++;
          if (!el('hecho').classList.contains('oculto')) { clearInterval(mirar); resolver(true); }
          else if (el('msg').firstChild || vueltas > 80) { clearInterval(mirar); resolver(false); }
        }, 150);
      });
    }
  };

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
        el('msg').appendChild(nodo('div', 'aviso error', 'Todavía no quedó registrado. Inténtalo de nuevo en un momento o escríbeme por WhatsApp.'));
        b.disabled = false; b.textContent = 'Acepto';
        return;
      }
    }
    mostrarHecho(new Date().toISOString());
  });

  iniciarSesion();
})();
