/* ===========================================================================
   GRABADORA · grabarse, escucharse, repetir sin límite y validar la toma
   ---------------------------------------------------------------------------
   El mismo gesto que en «Le Corbeau et le Renard, frase a frase»: un botón
   redondo para grabar, el nivel de la voz mientras se graba, y después
   escucharse, repetir o quedarse con la toma. Solo la toma que el alumno
   valida sube a la plataforma (tabla y almacén «grabaciones»); la anterior de
   la misma frase se reemplaza mientras Miguel no la haya escuchado.

   Uso:
     Grabadora.montar(caja, {
       guardar: blob => Promise<bool>,   // sube la toma (o Grabadora.subir)
       alValidar: () => {},             // qué hacer después
       invitacion: 'texto inicial', textoValidar: 'Me gusta así'
     });
     Grabadora.subir({ sb, perfilId, ejercicio, item, blob, segundos, anterior })
       devuelve la fila nueva, o null si no se pudo.

   Sin iconos: los botones dicen lo que hacen, como pidió Miguel.
   =========================================================================== */
(function () {
  'use strict';
  if (window.Grabadora) return;

  var CSS =
    '.gb{margin:1.2rem auto 0;display:flex;flex-direction:column;align-items:center;gap:.85rem}' +
    '.gb-micro{width:104px;height:104px;border-radius:50%;border:none;cursor:pointer;background:var(--at-gold-brush,#C9A96E);' +
    'color:var(--at-emerald-950,#061A13);font:600 .95rem/1.2 var(--at-font-body,system-ui);letter-spacing:.02em;transition:transform .2s;' +
    'box-shadow:0 0 0 0 rgba(201,169,110,.55)}' +
    '.gb-micro:hover{transform:scale(1.04)}' +
    '.gb-micro.invita{animation:gbInvita 2s ease-in-out infinite}' +
    '@keyframes gbInvita{0%{box-shadow:0 0 0 0 rgba(201,169,110,.5)}70%{box-shadow:0 0 0 22px rgba(201,169,110,0)}100%{box-shadow:0 0 0 0 rgba(201,169,110,0)}}' +
    '.gb-micro.grabando{background:#C65B5B;color:#fff;animation:gbGraba 1.1s ease-in-out infinite}' +
    '@keyframes gbGraba{50%{box-shadow:0 0 0 14px rgba(198,91,91,.25)}}' +
    '.gb-nivel{display:flex;gap:4px;height:28px;align-items:center}' +
    '.gb-nivel span{width:5px;border-radius:3px;background:var(--at-gold,#C9A96E);height:4px;transition:height .08s}' +
    '.gb-estado{font-size:.95rem;color:var(--at-ink-on-dark-soft,#d8d2c4);min-height:1.4em;margin:0;max-width:46ch;text-align:center;text-wrap:balance}' +
    '.gb-botones{display:flex;gap:.6rem;flex-wrap:wrap;justify-content:center}' +
    '.gb-tomas{font-size:.8rem;color:var(--at-ink-on-dark-soft,#d8d2c4)}' +
    '.gb .oculto{display:none!important}' +
    '@media (prefers-reduced-motion:reduce){.gb-micro{animation:none!important}}';

  function estilos() {
    if (document.getElementById('gb-css')) return;
    var s = document.createElement('style'); s.id = 'gb-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }

  function montar(caja, o) {
    o = o || {};
    estilos();
    if (!navigator.mediaDevices || !window.MediaRecorder) {
      caja.innerHTML = '<p class="aviso">Este navegador no deja grabar audio. Ábrelo en Chrome o Safari actualizados; desde el teléfono también funciona.</p>';
      return;
    }
    var validar = o.textoValidar || 'Me gusta así, guardarla';
    caja.innerHTML =
      '<div class="gb">' +
      '<button type="button" class="gb-micro invita" aria-label="Grabar">Grabar</button>' +
      '<div class="gb-nivel oculto">' + new Array(15).join('<span></span>') + '</div>' +
      '<p class="gb-estado">' + (o.invitacion || 'Cuando quieras, toca «Grabar» y lee en voz alta.') + '</p>' +
      '<audio class="oculto"></audio>' +
      '<div class="gb-botones oculto">' +
      '<button type="button" class="btn fantasma gb-escuchar">Escucharme</button>' +
      '<button type="button" class="btn fantasma gb-repetir">Grabar otra vez</button>' +
      '<button type="button" class="btn gb-validar">' + validar + '</button>' +
      '</div><p class="gb-tomas"></p></div>';
    var micro = caja.querySelector('.gb-micro'), estado = caja.querySelector('.gb-estado'),
        audio = caja.querySelector('audio'), tras = caja.querySelector('.gb-botones'),
        nivel = caja.querySelector('.gb-nivel'), barras = nivel.querySelectorAll('span'),
        tomasEl = caja.querySelector('.gb-tomas'), btnValidar = caja.querySelector('.gb-validar');
    var rec = null, flujo = null, trozos = [], blob = null, inicio = 0, segundos = 0, tomas = 0, ctx = null, raf = 0;

    function medir() {
      try {
        ctx = new (window.AudioContext || window.webkitAudioContext)();
        var an = ctx.createAnalyser(); an.fftSize = 64; ctx.createMediaStreamSource(flujo).connect(an);
        var datos = new Uint8Array(an.frequencyBinCount);
        var pinta = function () {
          an.getByteFrequencyData(datos);
          for (var k = 0; k < barras.length; k++) barras[k].style.height = (4 + (datos[k + 2] || 0) / 255 * 24) + 'px';
          raf = requestAnimationFrame(pinta);
        };
        pinta();
      } catch (e) {}
    }

    micro.onclick = async function () {
      if (rec && rec.state === 'recording') { rec.stop(); return; }
      if ('speechSynthesis' in window) speechSynthesis.cancel();
      try { flujo = o.pedirMicro ? await o.pedirMicro() : await navigator.mediaDevices.getUserMedia({ audio: true }); }
      catch (e) { estado.textContent = 'No pude usar el micrófono. Revisa que el navegador tenga permiso y vuelve a tocar «Grabar».'; return; }
      trozos = []; inicio = Date.now();
      rec = new MediaRecorder(flujo);
      rec.ondataavailable = function (ev) { if (ev.data.size) trozos.push(ev.data); };
      rec.onstop = function () {
        flujo.getTracks().forEach(function (t) { t.stop(); });
        cancelAnimationFrame(raf); if (ctx) ctx.close();
        segundos = Math.round((Date.now() - inicio) / 100) / 10;
        blob = new Blob(trozos, { type: rec.mimeType || 'audio/webm' });
        audio.src = URL.createObjectURL(blob);
        tomas++;
        micro.classList.remove('grabando'); micro.textContent = 'Grabar'; micro.setAttribute('aria-label', 'Grabar otra vez');
        nivel.classList.add('oculto'); tras.classList.remove('oculto');
        estado.textContent = 'Escúchate. Si te convence, guárdala; si no, grábala otra vez las veces que quieras.';
        tomasEl.textContent = tomas > 1 ? 'Toma ' + tomas : '';
        audio.play().catch(function () {});
      };
      rec.start();
      micro.classList.remove('invita'); micro.classList.add('grabando');
      micro.textContent = 'Parar'; micro.setAttribute('aria-label', 'Parar');
      nivel.classList.remove('oculto'); tras.classList.add('oculto');
      estado.textContent = 'Grabando. Toca «Parar» cuando termines.';
      medir();
    };
    caja.querySelector('.gb-escuchar').onclick = function () { audio.currentTime = 0; audio.play().catch(function () {}); };
    caja.querySelector('.gb-repetir').onclick = function () { audio.pause(); micro.click(); };
    btnValidar.onclick = async function () {
      if (!blob) return;
      btnValidar.disabled = true; btnValidar.textContent = 'Guardando…';
      var ok = o.guardar ? await o.guardar(blob, segundos, estado) : true;
      btnValidar.disabled = false; btnValidar.textContent = validar;
      if (ok) { audio.pause(); if (o.alValidar) o.alValidar(); }
    };
  }

  async function subir(p) {
    var sb = p.sb, limpio = String(p.item).normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '');
    var ruta = p.perfilId + '/' + p.ejercicio + '/' + limpio + '-' + Date.now() + '.webm';
    var sub = await sb.storage.from('grabaciones').upload(ruta, p.blob, { contentType: p.blob.type || 'audio/webm' });
    if (sub.error) return null;
    var ins = await sb.from('grabaciones').insert({ estudiante_id: p.perfilId, ejercicio: p.ejercicio, item: p.item, archivo: ruta, segundos: p.segundos })
      .select().limit(1);
    if (ins.error) return null;
    var fila = (ins.data && ins.data[0]) || { archivo: ruta };
    var antes = p.anterior;
    if (antes && antes.id && !antes.escuchado_en) {
      await sb.from('grabaciones').delete().eq('id', antes.id);
      if (antes.archivo) await sb.storage.from('grabaciones').remove([antes.archivo]);
    }
    return fila;
  }

  window.Grabadora = { montar: montar, subir: subir };
})();
