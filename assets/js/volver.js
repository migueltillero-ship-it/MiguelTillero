/* ===========================================================================
   VOLVER ATRÁS · una sola manera de regresar en todo el material de clase
   ---------------------------------------------------------------------------
   Miguel pidió (diciembre de 2026) que ninguna presentación, ejercicio ni
   recorrido avance sin poder regresar a lo anterior. Antes, muchas páginas
   solo retrocedían con la flecha del teclado, que en el teléfono no existe.
   Este archivo da a todas el mismo gesto, en el mismo sitio y con el mismo
   aspecto, para que el material nuevo lo traiga con dos líneas.

   Dos modos:

   1. Volver.presentacion({ anterior, siguiente, alInicio, alFinal })
      Para las presentaciones de diapositivas. Pone dos botones redondos
      (‹ y ›) a media altura en los bordes, abajo en el teléfono. Usan las mismas funciones que el teclado,
      así que también deshacen los pasos que se revelan dentro de una
      diapositiva. alInicio y alFinal (opcionales) esconden el botón que no
      lleva a ninguna parte.

   2. Volver.recorrido({ ir, contenedor, tarjeta, respaldo })
      Para los recorridos de práctica por pantallas (explicación, ejercicio,
      balance). Recuerda las pantallas visitadas y pone un botón «← Anterior»
      al principio de la tarjeta visible. También responde a la flecha
      izquierda y al gesto de volver del teléfono, sin salir de la página.
      Devuelve { paso(desde, hacia, esVuelta) }, que la página llama al
      principio de su función ir().
      Volver.local(fn, etiqueta) añade un paso previo dentro de una misma
      pantalla (la pregunta anterior de un ejercicio). Se borra solo al
      cambiar de pantalla.

   Nada de esto guarda resultados ni toca la sesión: solo llama a las
   funciones de navegación que cada página ya tenía.
   =========================================================================== */
(function(){
  if (window.Volver) return;

  const CSS = `
.volver-nav{position:fixed;inset:0;z-index:22;pointer-events:none;transition:opacity .4s}
.volver-nav button{position:absolute;top:50%;width:52px;height:52px;margin-top:-26px;border-radius:50%;display:grid;place-items:center;cursor:pointer;
  pointer-events:auto;background:rgba(6,26,19,.66);color:#E3C891;border:1px solid rgba(201,169,110,.55);padding:0;
  -webkit-backdrop-filter:blur(6px);backdrop-filter:blur(6px);box-shadow:0 6px 18px rgba(0,0,0,.22);
  transition:background .25s,transform .25s,opacity .25s;-webkit-tap-highlight-color:transparent}
.volver-nav .v-ant{left:12px}.volver-nav .v-sig{right:12px}
.volver-nav svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.8;stroke-linecap:round;stroke-linejoin:round}
.volver-nav button:hover{background:rgba(20,92,69,.92);transform:scale(1.05)}
.volver-nav button:focus-visible{outline:2px solid #DFC798;outline-offset:3px}
.volver-nav button:disabled{opacity:0;pointer-events:none}
body.quiet .volver-nav{opacity:.25}
body.quiet .volver-nav:hover,body.quiet .volver-nav:focus-within{opacity:1}
@media (max-width:640px){.volver-nav button{width:44px;height:44px;margin-top:-22px;top:auto;bottom:54px}.volver-nav .v-ant{left:10px}.volver-nav .v-sig{right:10px}}
.volver-fila{display:flex;justify-content:flex-start;margin:0 0 1rem}
.volver-fila .volver-btn{font-size:.9rem;padding:.5rem 1.05rem}
@media print{.volver-nav,.volver-fila{display:none!important}}`;

  function estilos(){
    if (document.getElementById('volver-css')) return;
    const s = document.createElement('style'); s.id = 'volver-css'; s.textContent = CSS;
    document.head.appendChild(s);
  }
  /* El toque en un botón no debe llegar a la diapositiva: muchas avanzan con
     cualquier clic o deslizan con el dedo. */
  function aislar(el){
    ['click', 'pointerdown', 'mousedown', 'touchstart', 'touchend'].forEach(ev =>
      el.addEventListener(ev, e => e.stopPropagation()));
  }
  const enCampo = t => t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName));

  /* ── 1. Presentaciones ─────────────────────────────────────────────── */
  function presentacion(o){
    estilos();
    const nav = document.createElement('nav');
    nav.className = 'volver-nav'; nav.setAttribute('aria-label', 'Navegación de la presentación');
    const flecha = d => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + d + '"/></svg>';
    nav.innerHTML = '<button type="button" class="v-ant" aria-label="Anterior" title="Anterior">' + flecha('M15 5l-7 7 7 7') + '</button>'
      + (o.siguiente ? '<button type="button" class="v-sig" aria-label="Siguiente" title="Siguiente">' + flecha('M9 5l7 7-7 7') + '</button>' : '');
    aislar(nav);
    const bA = nav.querySelector('.v-ant'), bS = nav.querySelector('.v-sig');
    const refrescar = () => {
      try { bA.disabled = !!(o.alInicio && o.alInicio()); } catch(e){ bA.disabled = false; }
      if (bS) try { bS.disabled = !!(o.alFinal && o.alFinal()); } catch(e){ bS.disabled = false; }
    };
    bA.onclick = () => { o.anterior(); setTimeout(refrescar, 0); };
    if (bS) bS.onclick = () => { o.siguiente(); setTimeout(refrescar, 0); };
    /* La diapositiva también cambia por teclado, clic o gesto: se revisa el
       estado de los botones después de cada uno. */
    ['click', 'keydown', 'touchend', 'wheel'].forEach(ev =>
      addEventListener(ev, () => setTimeout(refrescar, 30), { passive: true }));
    const poner = () => { document.body.appendChild(nav); refrescar(); };
    if (document.body) poner(); else addEventListener('DOMContentLoaded', poner);
    return { refrescar };
  }

  /* ── 2. Recorridos por pantallas ───────────────────────────────────── */
  let rec = null, local = null;

  function clave(){ return 'volver:' + location.pathname + (rec && rec.clave ? ':' + rec.clave : ''); }
  /* La pila vive en la pestaña (sessionStorage) para sobrevivir a una recarga;
     si el navegador no la deja usar, se queda en memoria. */
  let memoria = [];
  function leePila(){ try { const v = JSON.parse(sessionStorage.getItem(clave()) || 'null'); if (Array.isArray(v)) return v; } catch(e){} return memoria.slice(); }
  function guardaPila(p){ memoria = p.slice(-60); try { sessionStorage.setItem(clave(), JSON.stringify(memoria)); } catch(e){} }

  function destino(){
    const p = leePila();
    if (p.length) return { tipo: 'pila' };
    const r = rec.respaldo && rec.respaldo();
    return r != null ? { tipo: 'respaldo', pos: r } : null;
  }
  function hayAtras(){ return !!(local || destino()); }

  /* Ejecuta el regreso. desdeHistorial: el teléfono o el navegador ya
     retrocedieron su propia entrada, así que no hay que pedírselo otra vez. */
  function atras(desdeHistorial){
    if (local && !desdeHistorial){ const f = local.fn; local = null; f(); return; }
    local = null;
    const p = leePila();
    if (p.length){
      const pos = p.pop(); guardaPila(p);
      rec.ir(pos);
      return;
    }
    const r = rec.respaldo && rec.respaldo();
    if (r != null) rec.ir(r);
  }
  function pulsar(){
    /* Si la pantalla anterior dejó una entrada en el historial del navegador,
       se retrocede por ahí: así el botón y el gesto del teléfono cuentan lo
       mismo. Si no, se vuelve directamente. */
    if (!local && history.state && history.state.volver && leePila().length) history.back();
    else atras(false);
  }

  function colocar(){
    if (!rec) return;
    const cont = document.querySelector(rec.contenedor); if (!cont) return;
    const tarjeta = cont.querySelector(rec.tarjeta); if (!tarjeta) return;
    let fila = tarjeta.querySelector(':scope > .volver-fila');
    if (!hayAtras()){ if (fila) fila.remove(); return; }
    const texto = '← ' + (local && local.etiqueta ? local.etiqueta : 'Anterior');
    if (!fila){
      fila = document.createElement('div'); fila.className = 'volver-fila';
      fila.innerHTML = '<button type="button" class="btn borde volver-btn"></button>';
      fila.firstChild.onclick = pulsar;
      tarjeta.insertBefore(fila, tarjeta.firstChild);
    }
    if (fila.firstChild.textContent !== texto) fila.firstChild.textContent = texto;
  }

  function recorrido(o){
    estilos();
    rec = Object.assign({ contenedor: '#wrap', tarjeta: '.card' }, o);
    const arrancar = () => {
      const cont = document.querySelector(rec.contenedor);
      if (cont) new MutationObserver(() => colocar()).observe(cont, { childList: true, subtree: true });
      colocar();
    };
    if (document.readyState === 'loading') addEventListener('DOMContentLoaded', arrancar); else arrancar();
    addEventListener('popstate', e => {
      if (!leePila().length) return;
      atras(true);
    });
    addEventListener('keydown', e => {
      if (e.key !== 'ArrowLeft' || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || enCampo(e.target)) return;
      if (!hayAtras()) return;
      e.preventDefault(); pulsar();
    });
    return {
      /* Se llama al empezar ir(): guarda la pantalla que se deja, salvo cuando
         el cambio es justamente un regreso. */
      paso(desde, hacia, esVuelta){
        local = null;
        if (esVuelta || desde == null || desde === hacia) { setTimeout(colocar, 0); return; }
        const p = leePila(); p.push(desde); guardaPila(p);
        try { history.pushState({ volver: p.length }, ''); } catch(e){}
        setTimeout(colocar, 0);
      },
      /* Empezar de cero: se olvidan las pantallas visitadas. */
      vaciar(){ guardaPila([]); setTimeout(colocar, 0); }
    };
  }

  window.Volver = {
    presentacion,
    recorrido,
    local(fn, etiqueta){ local = fn ? { fn, etiqueta } : null; setTimeout(colocar, 0); },
    /* Para las presentaciones que solo escuchan el teclado. */
    tecla(k){ return () => { const e = new KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }); (document.activeElement && document.activeElement !== document.body ? document.body : window).dispatchEvent(e); }; }
  };
})();
