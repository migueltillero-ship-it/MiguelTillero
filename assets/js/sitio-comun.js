/* ══════════════════════════════════════════════════════════════
   SCRIPT COMÚN DEL SITIO PÚBLICO
   Fondo 3D, menú, enrutador de páginas, formularios, modales, intro de la
   portada y carretes. Antes estaba copiado en línea en cada página; ahora
   vive solo aquí y cada página lo enlaza con
     <script src="assets/js/sitio-comun.js?v=1" defer></script>
   (con «../» delante en las carpetas cursos/, examenes/ y registro/).
   Al cambiar este archivo, sube el número de ?v= en todas las páginas para
   que nadie se quede con la versión vieja guardada en su navegador.

   Lo que solo hacen algunas páginas se pide con atributos en esa etiqueta,
   para que una mejora pensada para una página no cambie las demás:
     data-fondo3d        enciende la red Vanta.NET (solo la portada).
     data-subsecciones   los enlaces a un bloque interior (#imagen) abren la
                         sección que lo contiene (reglamento).
     data-prospectos     guarda cada solicitud en la tabla «prospectos» antes
                         de mandar el correo y escribe las fechas con el mes
                         en letra (inscribete).
   ══════════════════════════════════════════════════════════════ */
var SITIO_COMUN = (function () {
  /* currentScript existe también en los scripts con defer. */
  var s = document.currentScript, d = (s && s.dataset) || {};
  return {
    fondo3d:      'fondo3d' in d,
    subsecciones: 'subsecciones' in d,
    prospectos:   'prospectos' in d
  };
})();
/* ── VANTA 3D — red fina en esmeralda sobre marfil (Atelier) ──── */
function initVanta() {
  if (typeof VANTA === 'undefined' || typeof THREE === 'undefined') {
    /* CDN aún no cargó → reintentar o usar fallback */
    return false;
  }
  try {
    /* En móvil la red se dibuja más ligera para no saturar la pantalla;
       los paneles blancos casi opacos protegen la legibilidad del texto */
    var vMobile = window.innerWidth < 768;
    /* Atelier: la red queda como una trama fina sobre el marfil, en esmeralda
       hondo y con poca densidad; la opacidad del lienzo (0.4, en el <style> de
       esta página) la deja detrás del texto sin restarle contraste. */
    VANTA.NET({
      el: '#vanta-bg',
      THREE: window.THREE,
      mouseControls: true, touchControls: true, gyroControls: false,
      minHeight: 200, minWidth: 200, scale: 1.0, scaleMobile: 0.6,
      color: 0x164232,           /* esmeralda profundo: líneas y nodos */
      backgroundColor: 0xf6f2ea, /* marfil del sistema Atelier */
      points: vMobile ? 5 : 7,        /* geometría amplia y limpia */
      maxDistance: vMobile ? 17 : 21,
      spacing: vMobile ? 24 : 20,
      showDots: true
    });
    return true;
  } catch(e) {
    /* Fallback: gradiente esmeralda si Vanta falla */
    var vb = document.getElementById('vanta-bg');
    if (vb) vb.style.background = 'var(--bg-grad)';
    return true;
  }
}
/* El fondo 3D no se descarga ni se dibuja mientras suena el video de entrada:
   las dos librerías (~700 KB) competían con el video por la red y el WebGL
   por la tarjeta gráfica, y el video se entrecortaba. Arranca al cerrar la intro. */
/* El fondo 3D no se enciende en equipos modestos, con «ahorro de datos» o si se pidió menos movimiento: queda el degradado. */
function fondo3DPermitido() {
  try {
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    var c = navigator.connection;
    if (c && (c.saveData || /(^|-)2g$/.test(c.effectiveType || ''))) return false;
    if (navigator.hardwareConcurrency && navigator.hardwareConcurrency <= 2) return false;
    if (navigator.deviceMemory && navigator.deviceMemory <= 2) return false;
  } catch (e) {}
  return true;
}
var vantaArrancado = false;
function cargarScriptVanta(src, listo) {
  var s = document.createElement('script');
  s.src = src; s.onload = listo;
  document.head.appendChild(s);          /* si falla, queda el degradado del CSS */
}
/* Atelier: la red solo se enciende en la página que la pide (la portada);
   en las demás queda el fondo de terciopelo esmeralda. */
window.arrancarVanta = function () {
  if (!SITIO_COMUN.fondo3d) return;
  if (vantaArrancado || !fondo3DPermitido()) return;
  vantaArrancado = true;
  cargarScriptVanta('https://cdnjs.cloudflare.com/ajax/libs/three.js/r134/three.min.js', function () {
    cargarScriptVanta('https://cdn.jsdelivr.net/npm/vanta@latest/dist/vanta.net.min.js', initVanta);
  });
};
(function () {
  var introPendiente = true;
  try { introPendiente = (sessionStorage.getItem('introVisto') || localStorage.getItem('introVisto')) !== 'true'; } catch (e) {}
  if (!introPendiente) window.arrancarVanta();
})();

/* ── NAV ─────────────────────────────────── */
window.addEventListener('scroll', () => {
  document.getElementById('nav').classList.toggle('scrolled', scrollY > 60);
});

/* ── MOBILE ──────────────────────────────── */
/* El menú del teléfono ocupa toda la pantalla. Al abrirlo:
   - el icono de tres rayas pasa a una X (para que se vea cómo cerrarlo),
   - la página de fondo deja de desplazarse,
   - se cierra con Escape, con la X o al elegir una opción.
   En el teléfono la música se controla desde aquí, porque su botón
   flotante tapaba textos y formularios. */
function abrirCerrarMenu(abrir) {
  var menu = document.getElementById('mobile-menu');
  if (!menu) return;
  menu.classList.toggle('open', abrir);
  document.body.classList.toggle('menu-abierto', abrir);
  document.querySelectorAll('.hamburger').forEach(function (b) {
    b.setAttribute('aria-expanded', abrir ? 'true' : 'false');
    b.setAttribute('aria-label', abrir ? 'Cerrar menú' : 'Menú');
    var i = b.querySelector('i');
    if (i) { i.classList.toggle('fa-bars', !abrir); i.classList.toggle('fa-xmark', abrir); }
  });
  if (abrir) { reflejarMusica(); menu.scrollTop = 0; }
}
function toggleMob() {
  var menu = document.getElementById('mobile-menu');
  abrirCerrarMenu(!(menu && menu.classList.contains('open')));
}
function closeMob() { abrirCerrarMenu(false); }

function reflejarMusica() {
  var b = document.getElementById('menu-musica');
  var origen = document.getElementById('audio-btn');
  if (!b || !origen) return;
  var suena = origen.classList.contains('playing');
  b.setAttribute('aria-pressed', suena ? 'true' : 'false');
  var lang = 'es';
  try { lang = localStorage.getItem('preferenciaIdioma_MT') || 'es'; } catch (e) {}
  var textos = {
    es: ['Pausar música', 'Música de fondo'],
    fr: ['Couper la musique', 'Musique de fond'],
    en: ['Pause music', 'Background music']
  }[lang] || ['Pausar música', 'Música de fondo'];
  b.querySelector('span').textContent = suena ? textos[0] : textos[1];
}

(function prepararMenuMovil() {
  function preparar() {
    var menu = document.getElementById('mobile-menu');
    if (!menu) return;
    document.querySelectorAll('.hamburger').forEach(function (b) {
      b.setAttribute('aria-expanded', 'false');
      b.setAttribute('aria-controls', 'mobile-menu');
    });
    /* Cualquier enlace del menú lo cierra (algunos llevan a otra
       sección de la misma página y el menú se quedaba abierto). */
    menu.addEventListener('click', function (e) {
      if (e.target.closest('a')) abrirCerrarMenu(false);
    });
    var origen = document.getElementById('audio-btn');
    if (origen && !document.getElementById('menu-musica')) {
      var caja = document.createElement('div');
      caja.className = 'menu-extra';
      caja.innerHTML = '<button type="button" id="menu-musica" aria-pressed="false">' +
        '<i class="fa fa-music" aria-hidden="true"></i><span>Música de fondo</span></button>';
      menu.appendChild(caja);
      caja.querySelector('button').addEventListener('click', function () {
        origen.click();
        setTimeout(reflejarMusica, 60);
      });
    }
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', preparar);
  else preparar();
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') abrirCerrarMenu(false);
  });
})();

/* ── BOTONES FLOTANTES EN EL TELÉFONO ──
   Se apartan mientras la persona baja leyendo y vuelven en cuanto
   sube un poco o se detiene; también se apartan mientras escribe en
   un formulario, para no tapar el campo ni el botón de enviar. */
(function flotantesDiscretos() {
  var telefono = window.matchMedia('(max-width: 700px)');
  var ultimo = window.scrollY, espera = null;
  window.addEventListener('scroll', function () {
    if (!telefono.matches) return;
    var y = window.scrollY;
    if (y > ultimo + 8 && y > 200) document.body.classList.add('flotantes-ocultos');
    else if (y < ultimo - 8) document.body.classList.remove('flotantes-ocultos');
    ultimo = y;
    clearTimeout(espera);
    espera = setTimeout(function () { document.body.classList.remove('flotantes-ocultos'); }, 1200);
  }, { passive: true });
  function esCampo(el) {
    return el && el.matches && el.matches('input:not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]), textarea, select');
  }
  document.addEventListener('focusin', function (e) {
    if (esCampo(e.target)) document.body.classList.add('escribiendo');
  });
  document.addEventListener('focusout', function (e) {
    if (esCampo(e.target)) document.body.classList.remove('escribiendo');
  });
})();

/* ── LANG ────────────────────────────────── */
/* Sistema i18n cargado automáticamente desde i18n.js */
/* setLang es delegado al sistema i18n */
if (!window.setLang) {
  window.setLang = function(lang) {
    if (window.i18n) {
      window.i18n.setLanguage(lang);
    }
  };
}

/* ── ENRUTADOR DE PÁGINAS (sin recarga) ─────
   Cada sección declara data-page. Solo se muestra una página a la vez;
   la dirección del navegador cambia (#estudiantes) para poder compartir
   y usar el botón atrás. Los enlaces antiguos a secciones (#inscripcion,
   #niveles…) siguen funcionando: abren su página y bajan a la sección. */
window.SitePages = (function () {
  var ORDER = ['inicio', 'perfil', 'servicios', 'estudiantes', 'galeria', 'contacto'];
  var current = null;

  function sections() { return document.querySelectorAll('section[data-page]'); }

  function pageOfSection(id) {
    /* El id puede ser de un bloque interior (p. ej. #imagen, el punto 7 que
       enlazan el contrato y el acuerdo): cuenta la sección que lo contiene. */
    var el = document.getElementById(id);
    if (!SITIO_COMUN.subsecciones) return el ? el.getAttribute('data-page') : null;
    var sec = el && el.closest('section[data-page]');
    return sec ? sec.getAttribute('data-page') : null;
  }

  /* Las animaciones de entrada no se disparan en secciones ocultas:
     al mostrar una página las reactivamos. */
  function revealPage(name) {
    document.querySelectorAll('section[data-page="' + name + '"] .reveal').forEach(function (el) {
      var r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 0.92) el.classList.add('on');
      else if (window.SiteReveal) window.SiteReveal.observe(el);
    });
  }

  function markActive(name) {
    document.querySelectorAll('[data-route]').forEach(function (a) {
      a.classList.toggle('active', a.getAttribute('data-route') === name);
    });
  }

  function show(name, sectionId, push) {
    if (ORDER.indexOf(name) === -1) name = 'inicio';
    var changed = name !== current;
    current = name;

    sections().forEach(function (s) {
      s.style.display = (s.getAttribute('data-page') === name) ? '' : 'none';
    });
    document.body.setAttribute('data-current-page', name);
    markActive(name);

    if (push !== false) {
      var target = sectionId || name;
      if (('#' + target) !== window.location.hash) {
        history.pushState({ page: name, section: sectionId || null }, '', '#' + target);
      }
    }

    if (sectionId) {
      var el = document.getElementById(sectionId);
      if (el) {
        /* Esperamos al reflow para medir la posición real */
        requestAnimationFrame(function () {
          var top = el.getBoundingClientRect().top + window.pageYOffset - 70;
          window.scrollTo({ top: top > 0 ? top : 0, behavior: changed ? 'auto' : 'smooth' });
        });
      }
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }

    revealPage(name);
    window.dispatchEvent(new CustomEvent('pagechange', { detail: { page: name } }));
  }

  /* Resuelve cualquier hash: nombre de página o id de sección */
  function go(hash, push) {
    var id = (hash || '').replace(/^#/, '');
    if (!id) { show('inicio', null, push); return; }
    if (ORDER.indexOf(id) !== -1) { show(id, null, push); return; }
    var pg = pageOfSection(id);
    if (pg) { show(pg, id, push); return; }
    show('inicio', null, push);   /* enlaces a modales u otros: portada */
  }

  /* El enlace de salto lleva al primer bloque de la página activa,
     sea cual sea, y le pasa el foco para que el teclado y el lector
     de pantalla continúen desde ahí y no desde el principio. */
  function saltarAlContenido(e) {
    e.preventDefault();
    var destino = document.querySelector('section[data-page="' + current + '"]');
    if (!destino) return;
    destino.setAttribute('tabindex', '-1');
    destino.focus({ preventScroll: true });
    window.scrollTo({ top: destino.getBoundingClientRect().top + window.pageYOffset - 70 });
  }

  function init() {
    var skip = document.getElementById('skip-link');
    if (skip) skip.addEventListener('click', saltarAlContenido);

    /* Interceptamos todos los enlaces internos de la página */
    document.addEventListener('click', function (e) {
      var a = e.target.closest ? e.target.closest('a[href^="#"]') : null;
      if (!a) return;
      var href = a.getAttribute('href');
      if (!href || href === '#') return;
      var id = href.slice(1);
      if (ORDER.indexOf(id) === -1 && !document.getElementById(id)) return;
      e.preventDefault();
      go(href, true);
      if (typeof closeMob === 'function') closeMob();
    });

    window.addEventListener('popstate', function () { go(window.location.hash, false); });
    go(window.location.hash, false);
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();

  return { go: go, show: show, pages: ORDER, currentPage: function () { return current; } };
})();

/* ── BARRA DE PESTAÑAS · ÁREA DE ESTUDIANTES ── */
(function () {
  var bar = document.getElementById('studybar');
  if (!bar) return;
  var links = Array.prototype.slice.call(bar.querySelectorAll('a'));
  var ids = ['modalidades', 'certificaciones', 'niveles', 'cultura', 'recursos'];
  var zone = ids.map(function (id) { return document.getElementById(id); }).filter(Boolean);
  if (!zone.length) return;

  function update() {
    /* Solo existe dentro de la página de estudiantes */
    if (document.body.getAttribute('data-current-page') !== 'estudiantes') {
      bar.classList.remove('on');
      return;
    }
    var first = zone[0].getBoundingClientRect();
    var last = zone[zone.length - 1].getBoundingClientRect();
    /* La barra vive mientras el bloque del estudiante ocupa la pantalla */
    bar.classList.toggle('on', first.top < 140 && last.bottom > 160);

    var active = null, mid = window.innerHeight * 0.38;
    zone.forEach(function (sec) {
      var r = sec.getBoundingClientRect();
      if (r.top <= mid && r.bottom > mid) active = sec.id;
    });
    links.forEach(function (a) {
      a.classList.toggle('active', active !== null && a.getAttribute('href') === '#' + active);
    });
  }

  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { update(); ticking = false; });
  }, { passive: true });
  window.addEventListener('resize', update, { passive: true });
  window.addEventListener('pagechange', function () { setTimeout(update, 60); });
  update();
})();

/* ── REVEAL ──────────────────────────────── */
const ro = new IntersectionObserver(entries => {
  entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('on'); ro.unobserve(e.target); } });
}, { threshold: 0.08 });
document.querySelectorAll('.reveal').forEach(el => ro.observe(el));
/* El enrutador lo reutiliza al mostrar una página nueva */
window.SiteReveal = ro;

/* ── SKILL BARS ──────────────────────────── */
const sro = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) {
      e.target.querySelectorAll('.skill-fill').forEach(f => f.classList.add('on'));
      sro.unobserve(e.target);
    }
  });
}, { threshold: 0.3 });
document.querySelectorAll('.skills-panel').forEach(el => sro.observe(el));

/* ── LIGHTBOX ────────────────────────────── */
function openLB(src, alt) {
  const lb  = document.getElementById('lightbox');
  const img = document.getElementById('lb-img');
  if (!lb || !img) return;
  img.src = src;
  img.alt = alt || '';
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
}
(function(){
  var lbClose = document.getElementById('lb-close');
  var lb      = document.getElementById('lightbox');
  if (lbClose) lbClose.onclick = function() {
    if (lb) lb.classList.remove('open');
    document.body.style.overflow = '';
  };
  if (lb) lb.onclick = function(e) {
    if (e.target === this) { this.classList.remove('open'); document.body.style.overflow = ''; }
  };
})();

/* ── MODALS ──────────────────────────────── */
function openModal(id)  { var m = document.getElementById(id); if (!m) return; m.classList.add('open'); document.body.style.overflow = 'hidden'; }
function closeModal(id) { var m = document.getElementById(id); if (!m) return; m.classList.remove('open'); document.body.style.overflow = ''; }
document.querySelectorAll('.modal-overlay').forEach(o => o.addEventListener('click', function(e) { if (e.target === this) closeModal(this.id); }));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') {
    document.querySelectorAll('.modal-overlay.open, #lightbox.open').forEach(m => {
      m.classList.remove('open'); document.body.style.overflow = '';
    });
  }
});

/* ── TIME SLOTS ──────────────────────────── */
function pickTime(btn, valId) {
  btn.closest('.time-grid').querySelectorAll('.time-slot').forEach(b => b.classList.remove('sel'));
  btn.classList.add('sel');
  document.getElementById(valId).value = btn.textContent.trim();
}

/* Set min date */
const today = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
/* Solo las fechas que miran al futuro: una cita o el inicio de las clases.
   La fecha de nacimiento es justo lo contrario, y con esta regla el
   formulario exigía haber nacido hoy o después. */
document.querySelectorAll('input[type="date"]:not([name="fecha_nacimiento"])')
  .forEach(d => d.min = today);

/* ══════════════════════════════════════════════════════
   SISTEMA DE EMAIL — 100% GRATUITO
   Motor: EmailJS (200 emails/mes gratis, para siempre)
   
   CONFIGURACIÓN (5 minutos, gratis):
   ──────────────────────────────────
   1. Ir a https://emailjs.com → "Sign Up Free"
   2. En "Email Services" → Add Service → Gmail → conectar migueltillero@gmail.com
      Copiar el SERVICE_ID (ej: service_abc123)
   3. En "Email Templates" → Create Template con este contenido:
      Subject: {{subject}}
      Body:
        De: {{from_name}} ({{from_email}})
        Teléfono: {{telefono}}
        Ciudad: {{ciudad}}
        Tipo: {{tipo}}
        Fecha/Hora: {{fecha}} {{horario}}
        Mensaje: {{message}}
      Copiar el TEMPLATE_ID (ej: template_xyz789)
   4. En "Account" → General → Public Key
      Copiar el PUBLIC_KEY (ej: user_AbCdEf)
   5. Reemplazar los 3 valores abajo:
══════════════════════════════════════════════════════ */
/* Los tres valores están puestos. Si alguna vez cambian, se cambian
   AQUÍ y en ningún otro sitio: todos los formularios los leen de estas
   constantes. */
const EMAILJS_SERVICE  = 'service_uv779js';
const EMAILJS_TEMPLATE = 'template_sp4hl5f';
const EMAILJS_KEY      = '7FPd-e34G4AgVK5YA';

/* Inicializar EmailJS */
/* La librería se carga en diferido para no frenar la intro: se inicializa al terminar de leer la página. */
function iniciarEmailJS() { if (EMAILJS_KEY && !EMAILJS_KEY.startsWith('TU_')) { try { emailjs.init(EMAILJS_KEY); } catch(e){} } }
if (window.emailjs) iniciarEmailJS(); else document.addEventListener('DOMContentLoaded', iniciarEmailJS);

/* Función de envío unificada */
/* Red de seguridad para todos los formularios públicos.
 *
 * El correo de EmailJS se cae: el 6 de septiembre de 2026 avisaron de que el
 * servicio llevaba tres intentos seguidos fallando, y durante ese tiempo cada
 * solicitud se perdió sin dejar rastro. Así que primero se deja la solicitud
 * en la base de datos y solo después se intenta el correo.
 *
 * Devuelve true si quedó guardada. Si la tabla todavía no existe (falta
 * ejecutar supabase/prospectos.sql) devuelve false sin romper nada: el envío
 * por correo sigue su curso igual que antes.
 */
async function guardarProspecto(origen, datos) {
  try {
    /* supabase-config.js lo declara con «let», así que vive en el ámbito
       global léxico y NO cuelga de window: hay que nombrarlo pelado. Si ese
       archivo no cargó, el nombre no existe y salta el catch de abajo. */
    if (typeof supabaseClient === 'undefined' || !supabaseClient) return false;
    var fila = {
      origen:   origen,
      nombre:   datos.nombre   || 'Sin nombre',
      email:    datos.email    || '',
      telefono: datos.telefono || null,
      ciudad:   datos.ciudad   || null,
      respuestas: datos
    };
    var r = await supabaseClient.from('prospectos').insert(fila);
    if (r && r.error) { console.error('No se pudo guardar el prospecto:', r.error.message); return false; }
    return true;
  } catch (err) {
    console.error('No se pudo guardar el prospecto:', err);
    return false;
  }
}

/* La plantilla de EmailJS evalúa como aritmética lo que parece una cuenta.
 * Una fecha «24/10/2026» llegaba al correo como 0.0011846001974333662, que
 * es 24÷10÷2026, y una de un campo <input type="date">, «2026-11-03», como
 * 2012. Escrita con el mes en letra ya no hay nada que operar.
 */
function fechaLegible(valor) {
  if (!valor) return '—';
  const texto = String(valor).trim();
  let d;
  const iso = texto.match(/^(\d{4})-(\d{2})-(\d{2})$/);          // 2026-11-03
  const dmy = texto.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);    // 3/11/2026
  if (iso)      d = new Date(+iso[1], +iso[2] - 1, +iso[3]);
  else if (dmy) d = new Date(+dmy[3], +dmy[2] - 1, +dmy[1]);
  else return texto;                                             // ya es texto
  if (isNaN(d)) return texto;
  return d.toLocaleDateString('es-MX', { day: 'numeric', month: 'long', year: 'numeric' });
}

async function sendEmail(params, successId, formEl) {
  /* Construir payload para la plantilla EmailJS */
  const payload = {
    subject:     params.subject    || 'Nuevo mensaje — MiguelTillero.com',
    from_name:   params.nombre     || params.name || 'Sin nombre',
    from_email:  params.email      || '',
    telefono:    params.telefono   || '—',
    ciudad:      params.ciudad     || '—',
    tipo:        params.tipo       || 'Contacto general',
    fecha:       SITIO_COMUN.prospectos ? fechaLegible(params.fecha) : (params.fecha || '—'),
    horario:     params.horario    || '—',
    message:     params.message    || params.mensaje || params.notas || '—',
    to_email:    'migueltillero@gmail.com'
  };

  /* Queda guardada antes de intentar el correo: si el envío falla, el
     prospecto sigue estando. */
  const guardado = SITIO_COMUN.prospectos
    ? await guardarProspecto(params.origen || 'contacto', params)
    : false;

  try {
    const result = await emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, payload);
    if (result.status === 200) {
      if (formEl) {
        formEl.reset();
        formEl.querySelectorAll('.time-slot').forEach(b => b.classList.remove('sel'));
      }
      document.getElementById(successId).classList.add('show');
    } else { throw new Error('EmailJS error'); }
  } catch(err) {
    /* El correo no salió, pero la solicitud está a salvo en la base: para
       quien la envió sí está recibida, y no hay nada que pedirle. */
    if (guardado) {
      console.warn('EmailJS falló; la solicitud quedó guardada en la base.', err);
      if (formEl) {
        formEl.reset();
        formEl.querySelectorAll('.time-slot').forEach(b => b.classList.remove('sel'));
      }
      document.getElementById(successId).classList.add('show');
      return;
    }
    console.error('EmailJS error:', err);
    /* Fallback: abrir WhatsApp con los datos */
    const msg = encodeURIComponent(
      'Hola Miguel, intenté usar tu formulario.\n' +
      'Nombre: ' + payload.from_name + '\n' +
      'Email: ' + payload.from_email + '\n' +
      'Asunto: ' + payload.tipo
    );
    if (confirm('Hubo un problema con el formulario.\n¿Te escribo por WhatsApp?')) {
      window.open('https://wa.me/529671836405?text=' + msg, '_blank');
    }
  }
}

/* ── FORMULARIO PRINCIPAL ─────────────────── */
var _cf = document.getElementById('contact-form');
if (_cf) _cf.addEventListener('submit', function(e) {
  e.preventDefault();
  let ok = true;
  ['e-name','e-email','e-msg'].forEach(id => document.getElementById(id).classList.remove('show'));
  if (!document.getElementById('f-name').value.trim())  { document.getElementById('e-name').classList.add('show'); ok = false; }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(document.getElementById('f-email').value)) { document.getElementById('e-email').classList.add('show'); ok = false; }
  if (!document.getElementById('f-msg').value.trim())   { document.getElementById('e-msg').classList.add('show'); ok = false; }
  if (!ok) return;

  const data = Object.fromEntries(new FormData(this));
  sendEmail({
    subject:  '📩 Nuevo mensaje — MiguelTillero.com',
    nombre:   data.name,
    email:    data.email,
    telefono: data.telefono,
    ciudad:   data.ciudad,
    tipo:     data.subject_sel || 'Mensaje general',
    message:  data.message
  }, 'form-success', this);
});

/* ── MODAL CITA ───────────────────────────── */
var _fc = document.getElementById('form-cita');
if (_fc) _fc.addEventListener('submit', function(e) {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(this));
  if (!d.nombre || !d.email || !d.fecha) { alert('Completa los campos obligatorios (*)'); return; }
  sendEmail({
    origen:   'cita',
    subject:  '📅 Solicitud de CITA — MiguelTillero.com',
    nombre:   d.nombre, email: d.email, telefono: d.telefono,
    ciudad:   d.ciudad, tipo: d.motivo || 'Cita/Consultoría',
    fecha:    d.fecha, horario: d.horario,
    message:  d.mensaje || '—'
  }, 'cita-ok', this);
});

/* ── MODAL CLASE DE PRUEBA ────────────────── */
var _fcl = document.getElementById('form-clase');
if (_fcl) _fcl.addEventListener('submit', function(e) {
  e.preventDefault();
  const d = Object.fromEntries(new FormData(this));
  if (!d.nombre || !d.email || !d.fecha) { alert('Completa los campos obligatorios (*)'); return; }
  sendEmail({
    origen:   'clase-prueba',
    subject:  '🎓 Clase de PRUEBA — MiguelTillero.com',
    nombre:   d.nombre, email: d.email, telefono: d.telefono,
    ciudad:   d.ciudad,
    tipo:     'Clase de prueba · Nivel: ' + (d.nivel||'?') + ' · Objetivo: ' + (d.objetivo||'?'),
    fecha:    d.fecha, horario: d.horario,
    message:  d.notas || '—'
  }, 'clase-ok', this);
});



/* ── COPY TO CLIPBOARD ───────────────────── */
function copyVal(elId, btn) {
  const text = document.getElementById(elId).textContent.replace(/\s/g, '');
  navigator.clipboard.writeText(text).then(() => {
    const orig = btn.innerHTML;
    btn.innerHTML = '<i class="fa fa-check"></i>';
    btn.classList.add('copied');
    setTimeout(() => { btn.innerHTML = orig; btn.classList.remove('copied'); }, 2000);
  }).catch(() => {
    /* Fallback for older browsers */
    const ta = document.createElement('textarea');
    ta.value = text; document.body.appendChild(ta);
    ta.select(); document.execCommand('copy');
    document.body.removeChild(ta);
    btn.innerHTML = '<i class="fa fa-check"></i>';
    btn.classList.add('copied');
    setTimeout(() => { btn.innerHTML = '<i class="fa fa-copy"></i>'; btn.classList.remove('copied'); }, 2000);
  });
}

/* ── CURSOR PERSONALIZADO ─────────────────── */
const curDot  = document.getElementById('cursor-dot');
const curRing = document.getElementById('cursor-ring');
let mouseX = 0, mouseY = 0;
let ringX = 0, ringY = 0;

window.addEventListener('mousemove', e => {
  mouseX = e.clientX; mouseY = e.clientY;
  if (curDot) { curDot.style.left = mouseX + 'px'; curDot.style.top = mouseY + 'px'; }
});

/* Smooth ring follow */
function animateCursor() {
  ringX += (mouseX - ringX) * 0.12;
  ringY += (mouseY - ringY) * 0.12;
  if (curRing) { curRing.style.left = ringX + 'px'; curRing.style.top = ringY + 'px'; }
  requestAnimationFrame(animateCursor);
}
animateCursor();

/* Hover states */
document.querySelectorAll('a, button, .svc-card, .g-item, .lang-pill, .stat-cell, .time-slot').forEach(el => {
  el.addEventListener('mouseenter', () => { if (curRing) curRing.classList.add('hover'); });
  el.addEventListener('mouseleave', () => { if (curRing) curRing.classList.remove('hover'); });
});
document.addEventListener('mousedown', () => { if (curRing) curRing.classList.add('click'); });
document.addEventListener('mouseup',   () => { if (curRing) curRing.classList.remove('click'); });

/* Hide on touch devices */
if ('ontouchstart' in window) {
  if (curDot)  curDot.style.display  = 'none';
  if (curRing) curRing.style.display = 'none';
}

/* ── SECTION TITLE UNDERLINE REVEAL ──────── */
const titleObs = new IntersectionObserver(entries => {
  entries.forEach(e => {
    if (e.isIntersecting) e.target.classList.add('visible-title');
  });
}, { threshold: 0.3 });
document.querySelectorAll('.sec-title').forEach(t => titleObs.observe(t));

/* ── MAGNETIC EFFECT ON BUTTONS ──────────── */
document.querySelectorAll('.btn-gold').forEach(btn => {
  btn.addEventListener('mousemove', function(e) {
    const r = this.getBoundingClientRect();
    const x = e.clientX - r.left - r.width/2;
    const y = e.clientY - r.top  - r.height/2;
    this.style.transform = `translate(${x*0.15}px, ${y*0.2}px)`;
  });
  btn.addEventListener('mouseleave', function() {
    this.style.transform = '';
  });
});

/* ── PARALLAX ON HUD CORNERS ─────────────── */
window.addEventListener('mousemove', e => {
  const cx = (e.clientX / window.innerWidth  - 0.5) * 12;
  const cy = (e.clientY / window.innerHeight - 0.5) * 8;
  document.querySelectorAll('.hud-corner').forEach((el, i) => {
    const dir = i % 2 === 0 ? 1 : -1;
    el.style.transform = `translate(${cx*dir*0.5}px, ${cy*dir*0.4}px)`;
  });
});

/* ── AUDIO ─────────────────────────────────
   La música de fondo vive ahora en assets/js/musica-fondo.js: suena una
   sola vez por visita (sin bucle, continuando entre páginas) y se corta
   en cuanto el visitante reproduce un vídeo. */
const bgAudio = document.getElementById('bg-audio');


/* ── HERO ROTATIVO: 4 fotos en fundido, con puntos y pausa al pasar el mouse ── */
(function(){
  var bg = document.getElementById('heroBg'), dots = document.getElementById('heroDots');
  if (!bg || !dots) return;
  var slides = bg.querySelectorAll('.hero-slide'), cur = 0, timer = null;
  slides.forEach(function(sl, i){
    var b = document.createElement('button');
    b.type = 'button'; b.setAttribute('aria-label', 'Foto ' + (i + 1));
    if (i === 0) b.className = 'on';
    b.addEventListener('click', function(){ show(i); restart(); });
    dots.appendChild(b);
  });
  function load(i){ var sl = slides[i]; if (sl && sl.dataset.bg){ sl.style.backgroundImage = "url('" + sl.dataset.bg + "')"; delete sl.dataset.bg; var im = sl.querySelector('img[data-src]'); if (im){ im.src = im.dataset.src; im.removeAttribute('data-src'); } } }
  function show(i){
    load(i);
    slides[cur].classList.remove('on'); dots.children[cur].classList.remove('on');
    cur = i;
    slides[cur].classList.remove('on'); void slides[cur].offsetWidth;
    slides[cur].classList.add('on'); dots.children[cur].classList.add('on');
    load((cur + 1) % slides.length);
  }
  function restart(){ clearInterval(timer); timer = setInterval(function(){ if (document.body.classList.contains('intro-active')) return; show((cur + 1) % slides.length); }, 6500); }
  function cuandoLibre(fn){
    var h = document.documentElement;
    if (!h.classList.contains('intro-pendiente') || !window.MutationObserver) return fn();
    var o = new MutationObserver(function(){ if (!h.classList.contains('intro-pendiente')){ o.disconnect(); fn(); } });
    o.observe(h, { attributes: true, attributeFilter: ['class'] });
  }
  window.addEventListener('load', function(){ cuandoLibre(function(){ load(1); restart(); }); });
  var hero = document.getElementById('hero');
  if (hero){
    hero.addEventListener('mouseenter', function(){ clearInterval(timer); });
    hero.addEventListener('mouseleave', restart);
  }
})();


/* ── Fila de accesos: las flechas desplazan de a dos tarjetas y se ocultan en los extremos ── */
(function(){
  var g = document.querySelector('.portal-fila .portal-grid');
  if (!g) return;
  var izq = document.querySelector('.portal-flecha.izq'), der = document.querySelector('.portal-flecha.der');
  function paso(){ var c = g.querySelector('.portal-card'); return (c ? c.getBoundingClientRect().width : 300) + 19; }
  function estado(){
    izq.classList.toggle('off', g.scrollLeft < 8);
    der.classList.toggle('off', g.scrollLeft + g.clientWidth >= g.scrollWidth - 8);
  }
  izq.addEventListener('click', function(){ g.scrollBy({ left: -paso() * 2, behavior: 'smooth' }); });
  der.addEventListener('click', function(){ g.scrollBy({ left: paso() * 2, behavior: 'smooth' }); });
  g.addEventListener('scroll', estado, { passive: true });
  window.addEventListener('resize', estado);
  estado();
})();

/* ── PORTRAIT CAROUSEL ─────────────────────── */
(function(){
  var slides = document.querySelectorAll('.portrait-slide');
  if (slides.length < 2) return;
  var cur = 0;
  function next(){
    if (slides[cur]) slides[cur].classList.remove('active');
    cur = (cur + 1) % slides.length;
    /* Saltar slides ocultadas por onerror, máximo un ciclo completo */
    var attempts = 0;
    while (slides[cur] && getComputedStyle(slides[cur]).display === 'none'
           && attempts < slides.length) {
      cur = (cur + 1) % slides.length;
      attempts++;
    }
    if (slides[cur]) slides[cur].classList.add('active');
  }
  setInterval(next, 5500);
})();


/* ── VIDEO PLAYER — todos los reproductores de la sección ── */
function playVideo() {
  var overlay = document.getElementById('video-overlay');
  if (overlay) overlay.click();
}
document.addEventListener('DOMContentLoaded', function() {
  var vids = [];
  document.querySelectorAll('#video-reel .video-wrapper').forEach(function(w) {
    var vid = w.querySelector('video');
    var overlay = w.querySelector('.video-play-overlay');
    if (!vid || !overlay) return;
    vids.push(vid);
    var start = function() {
      /* pausa los demás vídeos para que no suenen a la vez */
      vids.forEach(function(v) { if (v !== vid) v.pause(); });
      vid.muted = false;
      vid.controls = true;
      vid.play().then(function() {
        overlay.classList.add('hidden');
      }).catch(function(e) {
        console.warn('Video autoplay blocked:', e);
      });
    };
    var stop = function() {
      overlay.classList.remove('hidden');
      vid.controls = false;
    };
    overlay.addEventListener('click', start);
    vid.addEventListener('pause', stop);
    vid.addEventListener('ended', stop);
  });
});


/* ══════════════════════════════════════════════
   VIDEO INTRO — 3 fases + patrón "Entrar"
   FASE 1: vídeo pantalla completa, brillo total
   FASE 2: aparece monograma → vídeo se atenúa
   FASE 3: clic en Entrar → vídeo brillo total + sonido
══════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', function() {

  var introEl   = document.getElementById('video-intro');
  var introVid  = document.getElementById('intro-video');
  var progressEl= document.getElementById('intro-progress');
  var monogramEl= document.getElementById('intro-monogram');
  var titleEl   = document.getElementById('intro-title');
  var subEl     = document.getElementById('intro-sub');
  var dividerEl = document.getElementById('intro-divider');
  var enterBtn  = document.getElementById('intro-enter-btn');
  var volHint   = document.getElementById('intro-vol-hint');
  var introDone = false;
  var rafId     = null;
  var safetyT1  = null;

  /* Bloquear scroll mientras el intro está activo */
  document.body.classList.add('intro-active');

  if (!introEl || !introVid) {
    document.body.classList.remove('intro-active');
    if (window.arrancarVanta) window.arrancarVanta();
    return;
  }

  /* Si el intro ya se vio en este dispositivo, la hoja de estilo de más arriba
     lo ha ocultado. Salimos antes de asignar el src: si no, el navegador
     descarga el vídeo entero para algo que nadie va a ver. */
  var yaVisto = false;
  try { yaVisto = (sessionStorage.getItem('introVisto') || localStorage.getItem('introVisto')) === 'true'; } catch (e) {}
  if (yaVisto) {
    if (introEl.parentNode) introEl.parentNode.removeChild(introEl);
    document.body.classList.remove('intro-active');
    document.documentElement.classList.remove('intro-pendiente');
    if (window.arrancarVanta) window.arrancarVanta();
    return;
  }

  /* ── SELECCIÓN DE FUENTE SEGÚN ORIENTACIÓN ──
     Móviles/tablets en vertical → versión vertical (sin recorte).
     Resto → versión horizontal original. */
  var srcH = introVid.getAttribute('data-src-h');
  var elegido = window.elegirFuenteIntro ? window.elegirFuenteIntro() : srcH;
  if (introVid.getAttribute('src') !== elegido) introVid.src = elegido;
  /* Si se gira el teléfono antes de pulsar Entrar, cambia a la versión que
     corresponde (vertical ↔ horizontal) y sigue desde el principio. */
  window.matchMedia('(orientation: portrait)').addEventListener('change', function() {
    if (introDone || !window.elegirFuenteIntro) return;
    var want = window.elegirFuenteIntro();
    if (want && introVid.src.indexOf(want) === -1) {
      introVid.poster = window.elegirPosterIntro();
      introVid.src = want;
      introVid.load();
      introVid.play().catch(function(){});
    }
  });

  /* ── REPRODUCCIÓN A PRUEBA DE FALLOS ──
     Se intenta reproducir en silencio (autoplay permitido) en
     varios eventos para máxima fiabilidad. */
  introVid.muted = true;          /* obligatorio para autoplay */
  introVid.setAttribute('muted', '');

  function attemptPlay() {
    var p = introVid.play();
    if (p && p.catch) {
      p.catch(function(err) {
        console.warn('Intro video play falló, reintentando:', err);
      });
    }
  }
  /* El vídeo no arranca hasta que el navegador calcula que puede llegar al
     final sin pararse (canplaythrough). Antes arrancaba con los primeros
     bytes y, con una conexión normal, se atascaba a mitad de camino. Mientras
     tanto se ve el póster. Si la red es muy lenta y esa señal no llega,
     arranca igual a los 6 s. */
  var arrancado = false;
  function arrancarMudo() {
    if (arrancado) return;
    arrancado = true;
    attemptPlay();
  }
  /* Ya no se espera a «canplaythrough»: el vídeo arranca con los primeros
     fotogramas (ver el script junto al <video>). Esto solo cubre el caso en
     que ese primer intento no llegó a dispararse. */
  if (introVid.readyState >= 2) arrancarMudo();
  else introVid.addEventListener('canplay', arrancarMudo, { once: true });
  setTimeout(arrancarMudo, 2500);

  /* ── FASE 2: atenuar el vídeo y mostrar el branding ──
     Cuenta desde que el vídeo EMPIEZA de verdad (no desde que se leyó la
     página), para que el logo no aparezca encima de una imagen congelada.
     Si el vídeo no arranca, a los 4 s se muestra igual. */
  var faseIniciada = false;
  function iniciarFase2() {
    if (faseIniciada) return;
    faseIniciada = true;
    setTimeout(function() {
      if (introEl) introEl.classList.add('dimmed');
      if (monogramEl) monogramEl.classList.add('show');
    }, 2600);
    setTimeout(function(){ if (titleEl)    titleEl.classList.add('show'); }, 3000);
    setTimeout(function(){ if (subEl)      subEl.classList.add('show'); }, 3300);
    setTimeout(function(){ if (dividerEl)  dividerEl.classList.add('show'); }, 3600);
    setTimeout(function(){ if (enterBtn)   enterBtn.classList.add('show'); }, 3900);
    setTimeout(function(){ if (volHint)    volHint.classList.add('show'); }, 4300);
  }
  if (!introVid.paused && introVid.currentTime > 0) iniciarFase2();
  else introVid.addEventListener('playing', iniciarFase2, { once: true });
  setTimeout(iniciarFase2, 4000);

  /* Barra de progreso (tras pulsar Entrar) */
  var progressStarted = false;
  function startProgress() {
    if (progressStarted) return;
    progressStarted = true;
    function tick() {
      if (introDone || !introVid || !progressEl) return;
      var dur = introVid.duration;
      if (dur && isFinite(dur) && dur > 0) {
        progressEl.style.transform = 'scaleX(' + Math.min(1, introVid.currentTime / dur) + ')';
      }
      rafId = requestAnimationFrame(tick);
    }
    rafId = requestAnimationFrame(tick);
  }

  /* Cerrar intro y entrar al sitio */
  function closeIntro() {
    if (introDone) return;
    introDone = true;
    if (rafId !== null) { cancelAnimationFrame(rafId); rafId = null; }
    if (safetyT1) clearTimeout(safetyT1);
    if (introEl) introEl.classList.add('fade-out');
    document.body.classList.remove('intro-active');
    document.documentElement.classList.remove('intro-pendiente');
    if (window.arrancarVanta) window.arrancarVanta();

    /* La música de fondo entra sola en cuanto termina el vídeo de intro. */
    if (typeof window.startBgMusic === 'function') window.startBgMusic();

    setTimeout(function() {
      if (introEl) {
        introEl.style.display = 'none';
        if (introVid) { introVid.pause(); introVid.removeAttribute('src'); introVid.load(); }
      }
    }, 1400);
  }

  /* ── FASE 3: BOTÓN ENTRAR — sonido del vídeo + audio de fondo ── */
  window.enterSite = function() {
    try { sessionStorage.setItem('introVisto', 'true'); localStorage.setItem('introVisto', 'true'); } catch (e) {}
    if (!introVid) { closeIntro(); return; }

    introVid.loop = false;
    if (introEl) { introEl.classList.remove('dimmed'); introEl.classList.add('entered'); }

    /* ACTIVAR SONIDO (funciona porque viene de un clic del usuario).
       Si el vídeo aún no está listo (conexión lenta) se espera a que lo esté
       en vez de arrancar a trompicones; a los 6 s se lanza igual. */
    var lanzado = false;
    function lanzar() {
      if (lanzado) return;
      lanzado = true;
      if (enterBtn) enterBtn.style.display = 'none';
      introVid.muted = false;
      introVid.removeAttribute('muted');
      introVid.volume = 1.0;
      if (introVid.currentTime > 0.3) introVid.currentTime = 0;
      /* Si el vídeo no arranca (códec no soportado, descarga fallida), entramos
         igual: antes la promesa se descartaba en silencio y el visitante se
         quedaba con la pantalla bloqueada hasta el tope de seguridad. */
      var playP = introVid.play();
      if (playP && playP.catch) playP.catch(closeIntro);
      startProgress();
    }
    /* Basta con que haya fotogramas para seguir (readyState 3): antes se
       esperaba a poder reproducirlo entero y el botón se quedaba en
       «Un instante…» hasta 6 s. */
    if (introVid.readyState >= 3 || introVid.currentTime > 0) lanzar();
    else {
      var txt = enterBtn && enterBtn.querySelector('.enter-txt');
      if (txt) txt.innerHTML = 'Un instante&hellip;';
      if (enterBtn) enterBtn.disabled = true;
      introVid.addEventListener('canplay', lanzar, { once: true });
      /* Si con una señal muy débil el vídeo sigue sin poder reproducirse a los
         4,5 s, no se retiene al visitante ni se le enseña a trompicones: se
         entra directo al sitio (el vídeo es decorativo). */
      setTimeout(function () {
        if (lanzado) return;
        if (introVid.readyState >= 2) lanzar(); else closeIntro();
      }, 4500);
    }

    /* Precargamos la música para que entre sin corte, pero solo cuando el
       vídeo ya está descargado entero: si las dos descargas corren a la vez,
       se disputan la conexión y el vídeo se atasca.
       (Solo si aún no se intentó reproducir: llamar a load() encima de un
       play() en curso lo interrumpe y deja el audio pausado para siempre.) */
    function precargarMusica() {
      if (bgAudio && bgAudio.readyState === 0) { bgAudio.preload = 'auto'; try { bgAudio.load(); } catch (e) {} }
    }
    function videoDescargado() {
      try {
        var r = introVid.buffered, d = introVid.duration;
        return !!(r.length && d && r.end(r.length - 1) >= d - 0.4);
      } catch (e) { return true; }
    }
    if (videoDescargado()) precargarMusica();
    else {
      var vigilar = function () {
        if (!videoDescargado()) return;
        introVid.removeEventListener('progress', vigilar);
        precargarMusica();
      };
      introVid.addEventListener('progress', vigilar);
    }

    /* Ocultar branding para ver el vídeo a pantalla completa */
    if (volHint)    volHint.style.display = 'none';
    if (monogramEl) { monogramEl.style.transition='opacity .6s'; monogramEl.style.opacity = '0'; }
    if (titleEl)    { titleEl.style.transition='opacity .6s'; titleEl.style.opacity = '0'; }
    if (subEl)      { subEl.style.transition='opacity .6s'; subEl.style.opacity = '0'; }
    if (dividerEl)  { dividerEl.style.transition='opacity .6s'; dividerEl.style.opacity = '0'; }

    /* Cuando el vídeo termina → cerrar intro */
    introVid.addEventListener('ended', closeIntro, { once: true });
    introVid.addEventListener('error', closeIntro, { once: true });

    /* Botón "Saltar" por si quiere entrar antes */
    var skip = document.createElement('button');
    skip.className = 'intro-skip show';
    skip.innerHTML = 'Saltar &nbsp;<i class="fas fa-chevron-right"></i>';
    skip.onclick = closeIntro;
    if (introEl) introEl.appendChild(skip);

    /* Seguridad: el vídeo dura 11 s, así que a los 25 algo ha ido mal y no
       tiene sentido seguir reteniendo la pantalla. */
    safetyT1 = setTimeout(closeIntro, 25000);
  };

}); /* fin DOMContentLoaded */


/* ── FORMULARIO DE INSCRIPCIÓN ─────────────── */
window.addEventListener('DOMContentLoaded', function() {
  var inscForm = document.getElementById('inscForm');
  if (!inscForm) return;

  /* Resaltar checkboxes seleccionados */
  inscForm.querySelectorAll('.dispo-option input').forEach(function(cb) {
    cb.addEventListener('change', function() {
      this.closest('.dispo-option').classList.toggle('checked', this.checked);
    });
  });

  /* El teléfono se arma con el código del país: «+52» y «961 000 0000» son
     dos cosas que la gente separa en su cabeza, y pedirlas juntas acaba en
     números sin código que luego no sirven para escribir por WhatsApp. */
  var selPais = inscForm.querySelector('[name="tel_pais"]');
  var inpNum  = inscForm.querySelector('[name="tel_numero"]');
  function telCompleto() {
    var pais = selPais ? selPais.value : '';
    var num  = (inpNum ? inpNum.value : '').replace(/[^0-9]/g, '');
    if (!num) return '';
    return (pais === 'otro' ? '+' : pais) + num;
  }

  /* Edad al vuelo: confirma que la fecha es la que la persona quería. Una
     fecha de nacimiento mal tecleada se nota enseguida si dice «3 años». */
  /* Menor de 18: aparece el bloque del tutor y sus campos pasan a ser obligatorios. */
  function marcarMenor(menor) {
    var b = document.getElementById('bloque-tutor');
    if (!b) return;
    b.hidden = !menor;
    ['f-tutor-nombre', 'f-tutor-parentesco', 'f-autoriza-tutor'].forEach(function (id) { document.getElementById(id).required = menor; });
  }
  var inpNac = inscForm.querySelector('[name="fecha_nacimiento"]');
  var avisoEdad = document.getElementById('edad-calculada');
  if (inpNac) {
    inpNac.max = new Date().toLocaleDateString('en-CA', { timeZone: 'America/Mexico_City' });
    inpNac.addEventListener('change', function () {
      if (!inpNac.value || !avisoEdad) { if (avisoEdad) avisoEdad.textContent = ''; return; }
      var n = new Date(inpNac.value), h = new Date();
      var e = h.getFullYear() - n.getFullYear();
      if (h.getMonth() < n.getMonth() || (h.getMonth() === n.getMonth() && h.getDate() < n.getDate())) e--;
      avisoEdad.textContent = (e >= 0 && e < 120) ? e + ' años' : 'Revisa la fecha';
      marcarMenor(e >= 0 && e < 18);
    });
  }

  /* Las horas de un día solo tienen sentido si ese día está marcado.
     El estado se recalcula entero a partir de las casillas en vez de ir
     arrastrándolo evento a evento: si por lo que sea se pierde un «change»
     —el formulario se reinicia, el navegador restaura valores al volver
     atrás, se pulsa dos veces seguidas— quedaba un campo oculto marcado
     como obligatorio, y entonces el asistente se negaba a avanzar pidiendo
     que se llenara un día que ni siquiera estaba elegido. */
  function sincronizarDias() {
    inscForm.querySelectorAll('input[name="dia"]').forEach(function (cb) {
      var caja = inscForm.querySelector('[data-horas="' + cb.value + '"]');
      if (!caja) return;
      caja.hidden = !cb.checked;
      caja.querySelectorAll('input[type="time"]').forEach(function (t) {
        t.required = cb.checked;
        if (!cb.checked) { t.value = ''; t.setCustomValidity(''); }
      });
      var fila = cb.closest('.dia-fila');
      if (fila) fila.classList.toggle('activa', cb.checked);
    });
    revisarHoras();
  }

  /* La hora de fin tiene que ir después de la de inicio. Sin esto se podía
     pedir «de 01:00 a 01:00», que son cero horas de clase. */
  function validarTramo(t) {
    var caja = t.closest('.dia-horas');
    if (!caja) return;
    var desde = caja.querySelector('input[name$="_desde"]');
    var hasta = caja.querySelector('input[name$="_hasta"]');
    if (!desde || !hasta) return;
    var mal = desde.value && hasta.value && hasta.value <= desde.value;
    hasta.setCustomValidity(mal ? 'La hora de fin tiene que ir después de la de inicio.' : '');
  }

  /* Cuántas horas suman los días elegidos, al lado de las que pidió. Así se
     ve de inmediato si una cosa no cuadra con la otra, en vez de descubrirlo
     cuando ya mandó el formulario. */
  function revisarHoras() {
    var total = 0;
    inscForm.querySelectorAll('input[name="dia"]:checked').forEach(function (cb) {
      var caja = inscForm.querySelector('[data-horas="' + cb.value + '"]');
      if (!caja) return;
      var a = caja.querySelector('input[name$="_desde"]').value;
      var z = caja.querySelector('input[name$="_hasta"]').value;
      if (a && z && z > a) {
        total += (new Date('1970-01-01T' + z) - new Date('1970-01-01T' + a)) / 3600000;
      }
    });
    var aviso = document.getElementById('horas-suman');
    if (!aviso) return;
    var pedidas = parseFloat(inscForm.querySelector('[name="horas_semana"]').value);
    if (!total) { aviso.textContent = ''; aviso.className = 'insc-nota'; return; }
    var txt = 'Los días que marcaste suman ' + (Math.round(total * 100) / 100) + ' h por semana';
    if (!isNaN(pedidas) && Math.abs(total - pedidas) > 0.01) {
      aviso.className = 'insc-nota desacuerdo';
      aviso.textContent = txt + ', y arriba pediste ' + pedidas + ' h. No pasa nada: lo afinamos al hablar.';
    } else {
      aviso.className = 'insc-nota';
      aviso.textContent = txt + '.';
    }
  }

  inscForm.querySelectorAll('input[name="dia"]').forEach(function (cb) {
    cb.addEventListener('change', sincronizarDias);
  });
  inscForm.querySelectorAll('.dia-horas input[type="time"]').forEach(function (t) {
    t.addEventListener('change', function () {
      validarTramo(t);
      var h = parseInt((t.value || '').split(':')[0], 10);
      var n = t.parentElement.querySelector('.hora-aviso');
      /* El campo se muestra en formato de 12 horas y es fácil poner «01:00
         a.m.» queriendo decir la una de la tarde. Se avisa, no se impide. */
      if (!isNaN(h) && (h < 6 || h >= 22)) {
        if (!n) { n = document.createElement('small'); n.className = 'hora-aviso';
                  t.parentElement.appendChild(n); }
        n.textContent = '¿Seguro? Son las ' + t.value + ' de la madrugada o de la noche.';
      } else if (n) { n.remove(); }
      revisarHoras();
    });
  });
  var selHoras = inscForm.querySelector('[name="horas_semana"]');
  if (selHoras) selHoras.addEventListener('change', revisarHoras);
  inscForm.addEventListener('reset', function () { setTimeout(sincronizarDias, 0); });
  sincronizarDias();

  /* Que las dos contraseñas coincidan se comprueba aquí y no al enviar:
     descubrirlo al final, después de seis pasos, es la peor manera. */
  var c1 = inscForm.querySelector('[name="clave"]');
  var c2 = inscForm.querySelector('[name="clave2"]');
  function revisarClave() {
    if (!c1 || !c2) return;
    var distintas = c2.value && c1.value !== c2.value;
    c2.setCustomValidity(distintas ? 'Las dos contraseñas tienen que ser iguales.' : '');
    var n = document.getElementById('clave-aviso');
    if (n) { n.textContent = distintas ? 'Las dos contraseñas no coinciden.' : '';
             n.className = 'insc-nota' + (distintas ? ' desacuerdo' : ''); }
  }
  if (c1) c1.addEventListener('input', revisarClave);
  if (c2) c2.addEventListener('input', revisarClave);

  inscForm.addEventListener('submit', function(e) {
    e.preventDefault();
    var d = {};
    var fd = new FormData(inscForm);
    for (var pair of fd.entries()) { d[pair[0]] = pair[1]; }
    d.telefono = telCompleto();
    delete d.tel_pais; delete d.tel_numero;

    /* Disponibilidad: cada día marcado con su hora concreta. */
    var NOMBRE_DIA = { lun:'Lunes', mar:'Martes', mie:'Miércoles', jue:'Jueves',
                       vie:'Viernes', sab:'Sábado', dom:'Domingo' };
    var horario = {}, dispos = [];
    inscForm.querySelectorAll('input[name="dia"]:checked').forEach(function (c) {
      var desde = (d[c.value + '_desde'] || '').trim();
      var hasta = (d[c.value + '_hasta'] || '').trim();
      horario[c.value] = { desde: desde, hasta: hasta };
      dispos.push(NOMBRE_DIA[c.value] + (desde ? ' de ' + desde + ' a ' + (hasta || '—') : ''));
    });
    d.horario = horario;
    /* Fuera el ruido antes de guardar: «dia» es el valor suelto de la última
       casilla marcada, que FormData entrega aunque no signifique nada, y los
       pares lun_desde/lun_hasta ya están recogidos y ordenados dentro de
       «horario». Guardar las tres formas del mismo dato invita a que un día
       se lean la que no es. */
    delete d.dia;
    /* La contraseña no se guarda en la base ni viaja en el correo: solo va a
       Supabase para crear la cuenta y se olvida aquí mismo. */
    var clave = d.clave || '';
    delete d.clave; delete d.clave2;
    Object.keys(d).forEach(function (k) {
      if (/_(desde|hasta)$/.test(k)) delete d[k];
      if (d[k] === '') delete d[k];
    });

    /* Validación mínima */
    if (!d.nombre || !d.email) {
      alert('Por favor completa al menos tu nombre y email.');
      return;
    }
    if (!d.acepta_privacidad) {
      alert('Para enviar la inscripción hay que aceptar el Aviso de privacidad.');
      return;
    }
    var bloqueTutor = document.getElementById('bloque-tutor');
    var esMenor = bloqueTutor && !bloqueTutor.hidden;
    if (esMenor && (!d.tutor_nombre || !d.tutor_parentesco || d.autoriza_tutor !== 'si')) {
      alert('El estudiante es menor de edad: su madre, padre o tutor tiene que escribir su nombre y marcar la casilla de autorización.');
      return;
    }
    d.privacidad_aceptada_en = new Date().toISOString();
    if (esMenor) d.tutor_autorizo_en = d.privacidad_aceptada_en;

    var btn = inscForm.querySelector('.insc-submit');
    btn.disabled = true;
    btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i>&nbsp; Enviando...';

    /* Mensaje formateado */
    var mensaje =
      'NUEVA INSCRIPCIÓN — Clases de Francés\n' +
      '═══════════════════════════════\n\n' +
      'DATOS PERSONALES\n' +
      'Nombre: ' + (d.nombre||'-') + '\n' +
      'Email: ' + (d.email||'-') + '\n' +
      'Teléfono: ' + (d.telefono||'-') + '\n' +
      'Fecha de nacimiento: ' + fechaLegible(d.fecha_nacimiento) + '\n' +
      'Ciudad/Zona: ' + (d.ciudad||'-') + '\n\n' +
      'NIVEL Y OBJETIVOS\n' +
      'Nivel actual: ' + (d.nivel||'-') + '\n' +
      'Horas a contratar: ' + (d.horas||'-') + '\n' +
      'Modalidad: ' + ({particular:'Particular', semigrupal:'Semigrupal', grupal:'En grupo'}[d.formato] || '-') +
        ' · ' + ({en_linea:'En línea', presencial:'Presencial', hibrida:'Híbrida'}[d.lugar] || '-') + '\n\n' +
      'DISPONIBILIDAD\n' + (dispos.length ? dispos.join('\n') : '-') + '\n' +
      'Horas por semana: ' + (d.horas_semana || '-') + '\n' +
      'Quiere empezar: ' + fechaLegible(d.desde_cuando) + '\n' +
      'Requerimientos de horario: ' + (d.requerimientos || '-') + '\n\n' +
      'CONSENTIMIENTO\n' +
      'Aviso de privacidad aceptado: sí (versión ' + d.acepta_privacidad + ')\n' +
      (d.tutor_nombre ? 'Menor de edad. Autoriza: ' + d.tutor_nombre + ' (' + (d.tutor_parentesco || '-') + ')\n' : '') + '\n' +
      'MOTIVACIÓN\n' + (d.motivacion||'-') + '\n\n' +
      'EXPECTATIVAS\n' + (d.expectativas||'-') + '\n\n' +
      'QUÉ NO LE GUSTARÍA\n' + (d.no_gusta||'-') + '\n\n' +
      'ENTREVISTA PREVIA: ' + (d.entrevista||'-') + '\n\n' +
      'COMENTARIOS\n' + (d.comentarios||'-');

    /* El estado de la cuenta se añade al mandar, no aquí: cuando se arma
       este texto todavía no se ha intentado crearla, y antes el correo
       llegaba siempre diciendo «-». */
    function lineaCuenta() {
      return '\n\nCUENTA EN LA PLATAFORMA: ' + ({
        'creada':     'creada, pendiente de que confirme el correo',
        'ya-existia': 'ya tenía cuenta',
        'fallo':      'NO se pudo crear — hay que dársela a mano',
        'sin-clave':  'no eligió contraseña',
        'google':     'creada con su cuenta de Google, ya puede entrar',
        'sin-cliente':'no se pudo contactar la plataforma'
      }[d.cuenta] || 'sin dato');
    }

    /* Acuse de recibo para quien se inscribe.
     *
     * Hasta ahora el correo salía solo para Miguel y la persona se quedaba con
     * la pantalla de «recibido» y nada más: si cerraba la pestaña, no le
     * quedaba constancia de lo que había pedido ni de qué venía después. Este
     * segundo envío le deja por escrito lo que mandó, lo que pasa a partir de
     * aquí y las coordenadas de pago.
     *
     * No lleva ninguna cifra: el precio depende de las horas que acordemos y
     * no se anuncia antes de hablarlo. Lo que se adelanta es el cómo, no el
     * cuánto, para que llegado el momento no haya que explicarlo de cero.
     */
    /* Lo que el correo dice del espacio depende de si la cuenta se creó. */
    function lineaEspacio() {
      if (d.cuenta === 'creada') return 'Tu espacio en la plataforma ya está abierto, con todo su material: ' +
        'confirma tu correo con el enlace que te llega aparte y entra. El acceso no depende del pago. ';
      if (d.cuenta === 'google') return 'Tu espacio en la plataforma ya está abierto, con todo su material: ' +
        'entra con tu cuenta de Google desde https://migueltillero-ship-it.github.io/MiguelTillero/login.html. El acceso no depende del pago. ';
      if (d.cuenta === 'ya-existia') return 'Ya tenías cuenta en la plataforma: entra con tu contraseña de siempre. ' +
        'El acceso no depende del pago. ';
      return 'Tu espacio en la plataforma te lo abro yo en estos días y te escribo con tu acceso. ' +
        'El acceso no depende del pago. ';
    }
    function correoAlEstudiante() {
      if (!d.email) return Promise.resolve();
      var nombre = (d.nombre || '').trim().split(/\s+/)[0] || '';
      var cuerpo =
        'Hola ' + nombre + ', recibí tu inscripción. Gracias por la confianza.\n\n' +
        'ESTO ES LO QUE ME MANDASTE\n' +
        'Nombre: ' + (d.nombre || '-') + '\n' +
        'Teléfono: ' + (d.telefono || '-') + '\n' +
        'Nivel: ' + (d.nivel || '-') + '\n' +
        'Horas que te interesan: ' + (d.horas || 'por definir') + '\n' +
        'Disponibilidad: ' + (dispos.length ? dispos.join(' · ') : '-') + '\n' +
        'Quieres empezar: ' + fechaLegible(d.desde_cuando) + '\n\n' +
        'QUÉ PASA AHORA\n' +
        '1. Reviso tu disponibilidad y la cruzo con mi agenda.\n' +
        '2. Te escribo por WhatsApp para confirmar días y horas contigo.\n' +
        '3. Te mando tu acuerdo de aprendizaje, con tu calendario y tu plan.\n' +
        '4. Lo lees con calma, lo firmas en línea y empezamos.\n\n' +
        lineaEspacio() +
        'Tu horario queda reservado ' +
        'formalmente con el pago confirmado, antes de la primera clase. ' +
        'Te dejo mis datos para que los tengas a mano.\n\n' +
        'DÓNDE PAGAR\n' +
        'Transferencia en México: las cuentas están en tu espacio, entrando con tu cuenta:\n' +
        'https://migueltillero-ship-it.github.io/MiguelTillero/pagos.html\n' +
        'Desde el exterior · Remitly: miguelt4540\n' +
        'https://remitly.com/pay/miguelt4540\n\n' +
        'El importe lo fijamos juntos cuando cerremos cuántas horas quieres: ' +
        'no te cobro nada antes de haberlo hablado contigo. El comprobante me ' +
        'lo subes a la plataforma o me lo mandas por WhatsApp, lo que prefieras.\n\n' +
        'Mientras tanto, échale un ojo al reglamento de las clases, que es ' +
        'corto y evita malentendidos:\n' +
        'https://migueltillero-ship-it.github.io/MiguelTillero/reglamento.html\n\n' +
        'Cualquier duda, respóndeme a este correo o escríbeme al ' +
        'WhatsApp +52 967 183 6405.\n\n' +
        'Un saludo,\nMiguel Tillero\nProfesor de francés — San Cristóbal de Las Casas';

      return emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
        subject: 'Recibí tu inscripción — Miguel Tillero',
        from_name: 'Miguel Tillero',
        from_email: 'migueltillero@gmail.com',
        telefono: '+52 967 183 6405',
        ciudad: d.ciudad || '-',
        tipo: 'Confirmación de inscripción',
        fecha: fechaLegible(new Date().toLocaleDateString('es-MX')),
        horario: dispos.join(', ') || '-',
        message: cuerpo,
        to_email: d.email
      });
    }

    /* Sin cuenta creada, «Entrar a mi espacio» lleva a un inicio de sesión
       que no puede funcionar: en su lugar, un WhatsApp para hablar conmigo. */
    function cuentaLista() { return d.cuenta === 'creada' || d.cuenta === 'ya-existia' || d.cuenta === 'google'; }
    function accionesFinales() {
      var reglamento = { texto: 'Ver mi reglamento', href: 'reglamento-ilustrado.html?inmersiva=1&formato=' + encodeURIComponent(d.formato || 'particular') + '&lugar=' + encodeURIComponent(d.lugar || 'en_linea') };
      if (d.cuenta === 'google') return [{ texto: 'Entrar a mi espacio', href: 'panel-estudiante.html' }, reglamento];
      if (cuentaLista()) return [{ texto: 'Entrar a mi espacio', href: 'login.html' }, reglamento];
      return [{ texto: 'Escribirme por WhatsApp', href: 'https://wa.me/529671836405?text=' + encodeURIComponent('Hola Miguel, acabo de enviar mi inscripción.') }, reglamento];
    }

    /* Enviar con EmailJS (service_uv779js) */
    function done() {
      /* Al terminar, la pantalla grande de bienvenida (assets/js/bienvenida-inmersiva.js):
         las gracias y la felicitación antes de cualquier otra cosa. */
      if (window.BienvenidaInmersiva) {
        try {
          window.BienvenidaInmersiva.abrir({
            nombre: (d.nombre || '').trim().split(/\s+/)[0],
            momento: 'inscripcion',
            cuenta: d.cuenta,
            acciones: accionesFinales()
          });
        } catch (e) { console.warn('Sin pantalla de bienvenida:', e); }
      }
      document.getElementById('inscFallo').classList.remove('show');
      document.getElementById('inscSuccess').classList.add('show');
      inscForm.reset();
      inscForm.querySelectorAll('.dispo-option').forEach(function(o){ o.classList.remove('checked'); });
      btn.style.display = 'none';
      document.getElementById('inscSuccess').scrollIntoView({behavior:'smooth', block:'center'});
    }

    /* Cuando no hay forma de registrar la solicitud hay que decirlo. Antes
       se llamaba a done() también aquí, así que la persona leía «¡Inscripción
       recibida!» y se marchaba tranquila mientras el formulario no había
       entregado nada. El mailto de respaldo tampoco servía: se abría desde
       dentro de un .catch asíncrono, fuera del gesto del usuario, y el
       navegador lo bloquea como ventana emergente. */
    function fallo() {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa fa-paper-plane"></i>&nbsp; Reintentar';
      var wa = document.getElementById('inscFalloWa');
      var ml = document.getElementById('inscFalloMail');
      if (wa) wa.href = 'https://wa.me/529671836405?text=' + encodeURIComponent(
        'Hola Miguel, el formulario de tu página no pudo registrar mi inscripción.\n\n' + mensaje);
      if (ml) ml.href = 'mailto:migueltillero@gmail.com?subject=' +
        encodeURIComponent('Nueva inscripción - ' + d.nombre) +
        '&body=' + encodeURIComponent(mensaje);
      var caja = document.getElementById('inscFallo');
      caja.classList.add('show');
      caja.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }

    d.dispo = dispos;
    /* Crear la cuenta de la plataforma.
     *
     * Va después de guardar el prospecto y antes del correo, y nunca puede
     * tumbar el envío: si el registro falla —correo ya usado, Supabase
     * caído— la solicitud sigue llegando igual. Perder un prospecto por un
     * problema de la cuenta sería el peor intercambio posible.
     */
    function crearCuenta() {
      /* Con Google la cuenta ya existe (se creó al volver de Google): solo
         falta dejarle el nombre y el teléfono de la inscripción. */
      if (window.InscripcionGoogle && window.InscripcionGoogle.activa()) {
        return window.InscripcionGoogle.completar(d);
      }
      if (!clave) return Promise.resolve('sin-clave');
      try {
        if (typeof supabaseClient === 'undefined' || !supabaseClient) return Promise.resolve('sin-cliente');
        return supabaseClient.auth.signUp({
          email: d.email,
          password: clave,
          options: {
            data: { nombre_completo: d.nombre, telefono: d.telefono },
            emailRedirectTo: new URL('login.html', window.location.href).href
          }
        }).then(function (r) {
          if (!r.error) return 'creada';
          var m = (r.error.message || '').toLowerCase();
          return (m.indexOf('already registered') >= 0 || m.indexOf('user already') >= 0)
            ? 'ya-existia' : 'fallo';
        }).catch(function () { return 'fallo'; });
      } catch (err) { return Promise.resolve('fallo'); }
    }

    /* El mensaje final cambia según lo que pasó con la cuenta: no es lo
       mismo «revisa tu correo» que «ya tenías cuenta, entra». */
    function contarCuenta(estado) {
      var caja = document.getElementById('cuenta-estado');
      if (!caja) return;
      var textos = {
        'creada':     'Te mandé un correo a ' + d.email + ' para confirmar tu cuenta. Ábrelo y ya podrás entrar a tu espacio.',
        'ya-existia': 'Ese correo ya tenía cuenta en la plataforma, así que entra con tu contraseña de siempre.',
        'fallo':      'Tu solicitud llegó, pero no pude crear tu cuenta en este momento. Te escribo yo para dártela.',
        'google':     'Tu espacio ya está abierto: entra cuando quieras con tu cuenta de Google.',
        'sin-clave':  '', 'sin-cliente': ''
      };
      caja.textContent = textos[estado] || '';
      caja.style.display = caja.textContent ? 'block' : 'none';
    }

    guardarProspecto('inscripcion', d).then(function (guardado) {
      return crearCuenta().then(function (estadoCuenta) {
        d.cuenta = estadoCuenta;
        contarCuenta(estadoCuenta);
        return guardado;
      });
    }).then(function (guardado) {
      return emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
        subject: '🎓 NUEVA INSCRIPCIÓN — ' + d.nombre,
        from_name: d.nombre,
        from_email: d.email,
        telefono: d.telefono || '-',
        ciudad: d.ciudad || '-',
        tipo: 'Inscripción a clases',
        fecha: fechaLegible(new Date().toLocaleDateString('es-MX')),
        horario: dispos.join(', ') || '-',
        message: mensaje + lineaCuenta(),
        to_email: 'migueltillero@gmail.com'
      }).then(function () {
        /* El acuse va después y aparte: si falla, la inscripción ya llegó y
           no hay por qué alarmar a nadie ni reintentar el formulario. */
        correoAlEstudiante().catch(function (err) {
          console.warn('No se pudo mandar el acuse de recibo al estudiante.', err);
        });
        done();
      }, function (err) {
        /* El correo falló. Si la solicitud quedó en la base, para quien la
           envió está recibida de verdad y no hay nada que pedirle. */
        if (guardado) {
          console.warn('EmailJS falló; queda guardada en la base.', err);
          correoAlEstudiante().catch(function (e) { console.warn('Acuse tampoco salió.', e); });
          done();
        }
        else { console.error('EmailJS falló y no se pudo guardar.', err); fallo(); }
      });
    }).catch(function (err) { console.error(err); fallo(); });
  });
});


/* ── BARRA DE PROGRESO + VOLVER ARRIBA ────── */
window.addEventListener('scroll', function() {
  var st = document.documentElement.scrollTop || document.body.scrollTop;
  var sh = (document.documentElement.scrollHeight || document.body.scrollHeight) - document.documentElement.clientHeight;
  var pct = sh > 0 ? (st / sh) * 100 : 0;
  var bar = document.getElementById('scroll-progress');
  if (bar) bar.style.width = pct + '%';
  var bt = document.getElementById('back-top');
  if (bt) bt.classList.toggle('show', st > 600);
}, { passive: true });


/* ── DEJAR TESTIMONIO (con validación previa) ── */
window.toggleTestiForm = function() {
  var p = document.getElementById('testi-form-panel');
  if (p) p.classList.toggle('open');
};
window.addEventListener('DOMContentLoaded', function() {
  var stars = document.querySelectorAll('#tf-stars .st');
  var rating = 5;
  stars.forEach(function(s) {
    s.addEventListener('click', function() {
      rating = parseInt(this.getAttribute('data-v'));
      stars.forEach(function(x) {
        x.classList.toggle('on', parseInt(x.getAttribute('data-v')) <= rating);
      });
    });
  });
  /* 5 estrellas por defecto */
  stars.forEach(function(x){ x.classList.add('on'); });
  window._tfRating = function(){ return rating; };
});

window.submitTesti = function(e) {
  e.preventDefault();
  var name  = document.getElementById('tf-name').value.trim();
  var email = document.getElementById('tf-email').value.trim();
  var role  = document.getElementById('tf-role').value.trim();
  var text  = document.getElementById('tf-text').value.trim();
  var stars = (window._tfRating ? window._tfRating() : 5);
  if (!name || !email || !text) { alert('Completa nombre, email y testimonio.'); return false; }

  var btn = document.getElementById('tf-submit');
  btn.disabled = true;
  btn.innerHTML = '<i class="fa fa-spinner fa-spin"></i>&nbsp; Enviando...';

  var msg = 'NUEVO TESTIMONIO — PENDIENTE DE VALIDACIÓN\n' +
            '═══════════════════════════════\n\n' +
            'Nombre: ' + name + '\nEmail: ' + email + '\n' +
            'Curso/servicio: ' + (role||'-') + '\n' +
            'Calificación: ' + '★'.repeat(stars) + ' (' + stars + '/5)\n\n' +
            'TESTIMONIO:\n' + text + '\n\n' +
            '— Para publicarlo: añadir una testi-card en la sección #testimonios del index.html —';

  function done() {
    document.getElementById('tf-success').classList.add('show');
    btn.style.display = 'none';
  }
  try {
    emailjs.send(EMAILJS_SERVICE, EMAILJS_TEMPLATE, {
      subject: '⭐ NUEVO TESTIMONIO — ' + name,
      from_name: name, from_email: email,
      tipo: 'Testimonio para validar',
      message: msg, to_email: 'migueltillero@gmail.com'
    }).then(done).catch(function() {
      window.open('mailto:migueltillero@gmail.com?subject=' + encodeURIComponent('Nuevo testimonio - ' + name) + '&body=' + encodeURIComponent(msg), '_blank');
      done();
    });
  } catch(err) {
    window.open('mailto:migueltillero@gmail.com?subject=' + encodeURIComponent('Nuevo testimonio - ' + name) + '&body=' + encodeURIComponent(msg), '_blank');
    done();
  }
  return false;
};


/* CV dropdown — cerrar al clic exterior */
document.addEventListener('click', function(e){
  var w = document.getElementById('cv-drop-wrap');
  var d = document.getElementById('cv-drop');
  if (w && d && !w.contains(e.target)) d.classList.remove('open');
});


/* ── Lightbox para imágenes (usa el modal existente #lightbox) ── */
window.openLBdrive = function(url, alt) {
  var lb = document.getElementById('lightbox');
  var img = document.getElementById('lb-img');
  if (!lb || !img) { window.open(url, '_blank', 'noopener'); return; }
  img.src = url;
  img.alt = alt || 'Galería Miguel Tillero';
  lb.classList.add('open');
  document.body.style.overflow = 'hidden';
};

/* ═══════════════════════════════════════════════════
   GALERÍA FILMSTRIP — Carrete horizontal arrastrable
   Recursos: Google Drive folder
   1ah9ZC4ZkAGj_PNxzMxRRsH0XnfSuab-Z
═══════════════════════════════════════════════════ */
window.addEventListener('DOMContentLoaded', function() {
  var track = document.getElementById('filmstripTrack');
  if (!track) return;

  /* IDs curados del folder de Drive — solo fotos donde el director
     es el protagonista (se retiraron grupales lejanas y duplicados) */
  var GALLERY_IDS = [
    '1nHMpKPvpZvhpxyQrDluo9sozD9xtRnA-','14SrCOErHmePOImKYgNWNTKIcTKdVzKZf',
    '1VhZBSAeZIAGSpqWdoXlInaqfapaJf7RF','1sDsRlHiS0FfOXPCGkHWrB8Ko5RQd_cNu',
    '1MfcV74qm8D9V7ReD2MNotTyL5EZ0SVnz','1KiKI1T_L0FhIb5CpOmItXqrZBQskS_io',
    '1RfKAm7Qcb4gFQsQeEMTpJs7C1ftKZQGL','170UXYtWSjfXzRa7ZQO1w_eFhVC_utYd9',
    '1jejddePJzIIfBucfeU2-EqEp6n0Pd5cw','1ogdOJy4E0BufCI0ypWRTbiaAVlSvMfFF',
    '150zYARzsWMXg7yrPN760sk0gueAoeRF-','17L2cZJUSaOWQbPDulxCh57HslAHDT51B',
    '1d_pv2jRccFxYcoogvynkF8Ki6O5d6QhB','1seB92AQhCCnX_Vg_rfp0yP8X77ZU1TF4',
    '1FHzihJC0NVrxTx3dTtpX7-bmW9F3cvAe','1i8n8tyX-PFx6CoAmrbo7DJTjdOCnTWPE',
    '1gObW3L9oI5KiuafL6GcutW13SwKfhxJo','1ANuazsbFfDGu983Xvl5Ha1QCmxXn7Yhj',
    '1WOODU25GiVxUuNJ7YxbfnWjmzlnvKvbq','1BrM3U6Y73ganlMIrYUBzVq7olCxDEaIT',
    '1MJjRZcpj8vJNmj0btyXvQWrKQpwTBmjM','1WAeC0pcNgqYjjjDj0FhB6TxR0yS3l1Cz'
  ];
  var thumb = function(id) { return 'https://drive.google.com/thumbnail?id=' + id + '&sz=w800'; };
  var full  = function(id) { return 'https://lh3.googleusercontent.com/d/' + id + '=w2400'; };

  /* Construcción del carrete — duplicado para loop infinito */
  track.innerHTML = '';
  var build = function(loopIdx) {
    GALLERY_IDS.forEach(function(id, i) {
      var item = document.createElement('div');
      item.className = 'g-item';
      item.setAttribute('data-full', full(id));
      item.setAttribute('data-idx', i);
      item.innerHTML =
        '<img loading="lazy" src="' + thumb(id) + '" alt="Miguel Tillero — foto ' + (i+1) + '"' +
        ' onload="this.classList.add(\'loaded\')"' +
        ' onerror="this.closest(\'.g-item\').style.display=\'none\'">' +
        '<div class="g-overlay"><i class="fa fa-expand"></i></div>';
      item.addEventListener('click', function(e) {
        if (track.classList.contains('was-dragging')) return;
        window.openLBdrive(full(id), 'Galería Miguel Tillero — foto ' + (i+1));
      });
      track.appendChild(item);
    });
  };
  build(0);
  build(1); /* duplicado para auto-scroll infinito */

  /* ── TECLADO ──
     La tira se movía solo con ratón o dedo, así que con el teclado no
     había forma de ver más allá de las primeras fotos. Además la
     animación no se detenía al recibir el foco: quien navega tabulando
     se encontraba el contenido huyendo. Las flechas la recorren y el
     foco la detiene, igual que ya hacía el ratón al pasar por encima. */
  track.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    e.preventDefault();
    track.classList.remove('animating');
    track.classList.add('paused');
    /* Se asigna scrollLeft en lugar de usar scrollBy con desplazamiento
       suave: sobre este contenedor el modo suave no llega a aplicarse
       —se queda en el punto de partida— y además el salto directo es lo
       que conviene a quien ha pedido menos movimiento en su sistema. */
    var paso = (track.querySelector('.g-item') || {}).offsetWidth || 240;
    var avance = (e.key === 'ArrowRight' ? 1 : -1) * (paso + 16);
    track.scrollLeft = Math.max(0, Math.min(track.scrollWidth - track.clientWidth,
                                            track.scrollLeft + avance));
  });
  track.addEventListener('focus', function () { track.classList.add('paused'); });
  track.addEventListener('blur',  function () { track.classList.remove('paused'); });

  /* ── DRAG / SWIPE (mouse + touch) ── */
  var isDown = false, startX = 0, startScroll = 0, moved = 0;
  var onDown = function(e) {
    isDown = true; moved = 0;
    track.classList.add('grabbing');
    track.classList.remove('animating');
    startX = (e.touches ? e.touches[0].pageX : e.pageX);
    startScroll = track.scrollLeft;
  };
  var onMove = function(e) {
    if (!isDown) return;
    var x = (e.touches ? e.touches[0].pageX : e.pageX);
    var dx = x - startX;
    moved = Math.abs(dx);
    track.scrollLeft = startScroll - dx;
    if (moved > 6) track.classList.add('was-dragging');
  };
  var onUp = function() {
    if (!isDown) return;
    isDown = false;
    track.classList.remove('grabbing');
    setTimeout(function(){ track.classList.remove('was-dragging'); }, 50);
  };
  track.addEventListener('mousedown', onDown);
  track.addEventListener('mousemove', onMove);
  track.addEventListener('mouseup', onUp);
  track.addEventListener('mouseleave', onUp);
  track.addEventListener('touchstart', onDown, { passive: true });
  track.addEventListener('touchmove',  onMove, { passive: true });
  track.addEventListener('touchend',   onUp);

  /* Rueda del ratón → scroll horizontal */
  track.addEventListener('wheel', function(e) {
    if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
      track.scrollLeft += e.deltaY;
      e.preventDefault();
    }
  }, { passive: false });

  /* Auto-scroll continuo (pausa al hover/drag) */
  var autoScroll = function() {
    if (isDown || document.body.classList.contains('intro-active')) return;
    track.scrollLeft += 0.4;
    if (track.scrollLeft >= track.scrollWidth / 2) {
      track.scrollLeft = 0;
    }
  };
  var autoId = setInterval(autoScroll, 16);
  track.addEventListener('mouseenter', function(){ clearInterval(autoId); });
  track.addEventListener('mouseleave', function(){
    clearInterval(autoId);
    autoId = setInterval(autoScroll, 16);
  });
});


/* ── ACCESOS RÁPIDOS AL PIE DE PÁGINA ──
   Al terminar de leer en el teléfono, lo natural es querer escribir,
   inscribirse o entrar al espacio de estudiante. El pie solo tenía el
   nombre y los avisos; aquí se añaden esos accesos en todas las páginas
   desde un único sitio (las rutas se calculan desde este archivo, así
   sirven igual en las páginas de subcarpetas como examenes/ o cursos/). */
(function accesosDelPie() {
  var base;
  try { base = new URL('../../', document.currentScript.src); } catch (e) { return; }
  function poner() {
    var pie = document.querySelector('#footer .footer-inner');
    if (!pie || document.getElementById('pie-accesos')) return;
    var enlaces = [
      ['mi-espacio.html', 'fa-user-graduate', 'Mi espacio', 'Mon espace', 'My space'],
      ['inscribete.html', 'fa-pen-to-square', 'Inscríbete', "S'inscrire", 'Enroll'],
      ['reservar.html', 'fa-calendar-check', 'Clase de prueba', "Cours d'essai", 'Trial class']
    ];
    var nav = document.createElement('nav');
    nav.id = 'pie-accesos';
    nav.className = 'pie-accesos';
    nav.setAttribute('aria-label', 'Accesos rápidos');
    enlaces.forEach(function (e) {
      var a = document.createElement('a');
      a.href = new URL(e[0], base).href;
      a.innerHTML = '<i class="fa ' + e[1] + '" aria-hidden="true"></i>';
      var t = document.createElement('span');
      t.textContent = e[2];
      t.setAttribute('data-es', e[2]); t.setAttribute('data-fr', e[3]); t.setAttribute('data-en', e[4]);
      a.appendChild(t);
      nav.appendChild(a);
    });
    var wa = document.createElement('a');
    wa.href = 'https://wa.me/529671836405?text=' + encodeURIComponent('Hola Miguel, vengo de tu sitio web.');
    wa.target = '_blank'; wa.rel = 'noopener';
    wa.innerHTML = '<i class="fab fa-whatsapp" aria-hidden="true"></i><span>WhatsApp</span>';
    nav.appendChild(wa);
    pie.insertBefore(nav, pie.children[1] || null);
    /* Si la página ya se tradujo antes de añadir los accesos, se traducen ahora. */
    var lang = 'es';
    try { lang = localStorage.getItem('preferenciaIdioma_MT') || 'es'; } catch (e) {}
    if (lang !== 'es') nav.querySelectorAll('[data-' + lang + ']').forEach(function (el) { el.textContent = el.getAttribute('data-' + lang); });
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', poner);
  else poner();
})();
