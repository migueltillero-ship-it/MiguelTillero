/* Voz natural para todo el material
   ------------------------------------------------------------------
   Las páginas siguen escribiendo, como siempre:
       speechSynthesis.speak(new SpeechSynthesisUtterance('Bonjour'))
   Este archivo intercepta esa llamada cuando la frase es en francés y la
   hace sonar con una voz natural de Gemini (Google), grabada una sola
   vez y guardada en la plataforma. La primera vez que alguien pide una
   frase, la función «voz» de Supabase la genera y la guarda; desde ahí
   carga directo del almacén, igual para todos los aparatos.

   Si algo falla (sin conexión, servicio en pausa, navegador antiguo), la
   frase suena con la mejor voz que traiga el navegador (las «Natural» de
   Edge, la de Google en Chrome, las mejoradas de Apple). Los eventos de la
   frase (onstart, onend, onerror) se disparan igual, para que botones,
   grabadoras y secuencias sigan funcionando.

   Mientras una frase nueva se prepara, aparece abajo un aviso discreto
   para que la persona espere un momento; se va en cuanto empieza a sonar.

   Cambiar la voz de todo el sitio: VOZ_POR_DEFECTO.
   Probar otra voz en una página: ?voz=Kore en la dirección,
   o en una sola frase: u.vozNatural = 'Kore'.
*/
(function () {
  'use strict';
  if (window.__vozNatural) return;
  var ss = window.speechSynthesis;
  if (!ss || typeof window.Audio !== 'function') return;

  var SB = 'https://yfrdlzveleevkjqekdoq.supabase.co';
  var ALMACEN = SB + '/storage/v1/object/public/voz/';
  var FUNCION = SB + '/functions/v1/voz';
  /* Elegida por Miguel el 24 de diciembre de 2026. Vacía = las páginas usan
     la mejor voz del aparato y solo la página de muestras pide Gemini. */
  var VOZ_POR_DEFECTO = 'Charon';
  var VOCES = ['Sulafat', 'Achernar', 'Vindemiatrix', 'Aoede', 'Despina', 'Gacrux', 'Schedar', 'Algieba', 'Charon', 'Iapetus', 'Sadaltager', 'Erinome', 'Kore', 'Achird', 'Zephyr', 'Puck', 'Fenrir', 'Leda', 'Orus', 'Callirrhoe', 'Autonoe', 'Enceladus', 'Umbriel', 'Rasalgethi', 'Algenib', 'Zubenelgenubi', 'Pulcherrima', 'Sadachbia', 'Laomedeia', 'Alnilam'];
  /* Dos velocidades grabadas; el resto se ajusta con suavidad al reproducir. */
  var BASE = { lento: 0.78, normal: 0.92 };

  function vozDe(u) {
    if (u && u.vozNatural && VOCES.indexOf(u.vozNatural) >= 0) return u.vozNatural;
    return vozElegida();
  }
  function vozElegida() {
    try {
      var q = new URLSearchParams(location.search).get('voz');
      if (q && VOCES.indexOf(q) >= 0) return q;
    } catch (e) {}
    return VOZ_POR_DEFECTO;
  }

  /* Misma normalización y misma huella que la función del servidor. */
  function normalizar(t) {
    return String(t == null ? '' : t).normalize('NFC').replace(/[\u203F_]/g, ' ')
      .replace(/\s+/g, ' ').trim();
  }
  function cyrb53(str, seed) {
    var h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
    for (var i = 0, ch; i < str.length; i++) {
      ch = str.charCodeAt(i);
      h1 = Math.imul(h1 ^ ch, 2654435761);
      h2 = Math.imul(h2 ^ ch, 1597334677);
    }
    h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
    h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
    return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  }
  function huella(voz, ritmo, texto) {
    var s = voz + '|' + ritmo + '|' + texto;
    return cyrb53(s, 7) + cyrb53(s, 1789);
  }

  var hablar = ss.speak.bind(ss);
  var callar = ss.cancel.bind(ss);
  var audio = new Audio();
  audio.preload = 'auto';
  try { audio.preservesPitch = true; audio.webkitPreservesPitch = true; } catch (e) {}
  var cola = [];
  var actual = null;
  var fallos = 0;            // si el servicio no responde varias veces, volvemos a la voz de siempre

  /* Aviso de espera: solo si la frase tarda más de un instante en sonar. */
  var aviso = null, relojAviso = 0;
  var TEXTO_AVISO = 'Un momento, la voz se está preparando. La primera vez puede tardar unos segundos.';
  function crearAviso() {
    if (aviso || !document.body || !document.createElement) return aviso;
    try {
      aviso = document.createElement('div');
      aviso.setAttribute('role', 'status');
      aviso.setAttribute('aria-live', 'polite');
      aviso.textContent = TEXTO_AVISO;
      aviso.style.cssText = 'position:fixed;left:50%;bottom:24px;z-index:2147483000;' +
        'max-width:min(88vw,420px);padding:14px 22px;border-radius:14px;' +
        'background:rgba(24,28,40,.92);color:#fff;font-size:15px;line-height:1.5;' +
        'font-family:inherit;font-weight:400;text-align:justify;text-align-last:center;hyphens:none;' +
        'box-shadow:0 10px 30px rgba(0,0,0,.25);pointer-events:none;' +
        'opacity:0;transform:translate(-50%,10px);transition:opacity .35s ease,transform .35s ease;';
      document.body.appendChild(aviso);
    } catch (e) { aviso = null; }
    return aviso;
  }
  function programarAviso() {
    clearTimeout(relojAviso);
    relojAviso = setTimeout(function () {
      var a = crearAviso(); if (!a) return;
      a.style.opacity = '1'; a.style.transform = 'translate(-50%,0)';
      window.__vozNatural && (window.__vozNatural.esperando = true);
    }, 700);
  }
  function quitarAviso() {
    clearTimeout(relojAviso);
    if (window.__vozNatural) window.__vozNatural.esperando = false;
    if (aviso) { aviso.style.opacity = '0'; aviso.style.transform = 'translate(-50%,10px)'; }
  }

  function avisar(u, tipo) {
    var ev;
    try { ev = new SpeechSynthesisEvent(tipo, { utterance: u }); }
    catch (e) { ev = new Event(tipo); }
    try { u.dispatchEvent(ev); } catch (e) {
      var fn = u['on' + tipo]; if (typeof fn === 'function') try { fn.call(u, ev); } catch (e2) {}
    }
  }

  function siguiente() {
    actual = null;
    if (!cola.length) return;
    sonar(cola.shift());
  }

  /* La mejor voz francesa del aparato, para cuando no hay audio guardado. */
  function mejorVoz() {
    var vs = [];
    try { vs = ss.getVoices().filter(function (v) { return /^fr/i.test(v.lang); }); } catch (e) {}
    if (!vs.length) return null;
    var puntos = function (v) {
      var n = v.name || '', p = 0;
      if (/natural|neural|online/i.test(n)) p += 8;
      if (/google/i.test(n)) p += 6;
      if (/enhanced|premium|améliorée|mejorada/i.test(n)) p += 5;
      if (/fr-FR/i.test(v.lang)) p += 2;
      if (/denise|vivienne|eloise|henri|remy|amélie|audrey|thomas/i.test(n)) p += 1;
      return p;
    };
    return vs.sort(function (a, b) { return puntos(b) - puntos(a); })[0];
  }
  function nativa(u) {
    if (esFrances(u)) { var v = mejorVoz(); if (v) { try { u.voice = v; } catch (e) {} } }
    return hablar(u);
  }
  function aLaVozDeSiempre(u) {
    /* El navegador dispara él mismo onstart/onend. */
    actual = null;
    quitarAviso();
    try { nativa(u); } catch (e) { avisar(u, 'error'); }
    /* Lo que quedaba en cola también pasa al navegador, en orden. */
    while (cola.length) { var otra = cola.shift(); try { nativa(otra); } catch (e) {} }
  }

  function sonar(u) {
    var texto = normalizar(u.text);
    var rate = Number(u.rate) || 1;
    var ritmo = rate < 0.85 ? 'lento' : 'normal';
    var voz = vozDe(u);
    var ruta = 'gemini/' + encodeURIComponent(voz) + '/' + ritmo + '/' + huella(voz, ritmo, texto) + '.wav';
    var directo = ALMACEN + ruta;
    var generar = FUNCION + '?v=' + encodeURIComponent(voz) + '&r=' + ritmo + '&t=' + encodeURIComponent(texto);
    var intento = 0;
    var empezo = false;
    var carga = 0;
    actual = { u: u };
    var yo = actual;

    function limpiar() { audio.onplaying = audio.onended = audio.onerror = null; }
    function cargar(src) {
      var mia = ++carga, cerrada = false;
      function vigente() { return actual === yo && mia === carga && !cerrada; }
      function fallo() {
        if (!vigente()) return;
        cerrada = true; limpiar();
        if (intento === 0) { intento = 1; cargar(generar); return; }
        fallos++;
        aLaVozDeSiempre(u);
      }
      audio.onplaying = function () {
        if (!vigente()) return;
        fallos = 0;
        quitarAviso();
        if (!empezo) { empezo = true; avisar(u, 'start'); }
      };
      audio.onended = function () {
        if (!vigente()) return;
        cerrada = true; limpiar(); avisar(u, 'end'); siguiente();
      };
      audio.onerror = fallo;
      var vel = Math.min(1.15, Math.max(0.85, rate / BASE[ritmo]));
      audio.defaultPlaybackRate = vel;   // al cambiar de audio, el navegador vuelve a este valor
      audio.src = src;
      audio.playbackRate = vel;
      var p;
      try { p = audio.play(); } catch (e) { fallo(); return; }
      if (p && typeof p.catch === 'function') p.catch(function (err) {
        if (!vigente()) return;
        if (err && err.name === 'AbortError') return;
        if (err && err.name === 'NotAllowedError') {
          /* El navegador no deja reproducir aquí: la voz de siempre toma el relevo. */
          cerrada = true; limpiar(); aLaVozDeSiempre(u); return;
        }
        fallo();
      });
    }
    programarAviso();
    cargar(directo);
  }

  function esFrances(u) {
    var l = String(u && u.lang || document.documentElement.lang || '').toLowerCase();
    return l.indexOf('fr') === 0;
  }

  ss.speak = function (u) {
    if (!u || !esFrances(u) || !normalizar(u.text) || fallos >= 3 || !vozDe(u)) return nativa(u);
    if (actual) { cola.push(u); return; }
    sonar(u);
  };
  ss.cancel = function () {
    cola = [];
    quitarAviso();
    if (actual) { actual = null; try { audio.pause(); } catch (e) {} audio.onplaying = audio.onended = audio.onerror = null; }
    try { callar(); } catch (e) {}
  };

  window.__vozNatural = { voces: VOCES, voz: vozElegida, huella: huella, normalizar: normalizar };
})();
