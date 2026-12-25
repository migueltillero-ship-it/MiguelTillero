// Prueba de assets/js/voz-natural.js sin navegador ni red: un <audio> de
// mentira que suena si la dirección «existe» y falla si no.
//   node pruebas-navegador/voz-natural.js
// Comprueba: audio guardado suena directo; si falta, lo pide a la función;
// sin servicio, suena la voz del navegador; onstart y onend llegan; la cola
// va en orden; cancel la corta; el español no se toca; el ritmo lento.
const fs = require('fs'); const path = require('path'); const vm = require('vm');
const codigo = fs.readFileSync(path.join(__dirname, '../assets/js/voz-natural.js'), 'utf8');
let fallos = 0; const ok = (c, m) => { console.log((c ? '✓ ' : '✗ ') + m); if (!c) fallos++; };
const espera = (ms) => new Promise((r) => setTimeout(r, ms));

function montar(modo, busqueda = '?voz=Sulafat') {
  const pedidos = []; const nativo = []; const elegidas = [];
  class Evento { constructor(t) { this.type = t; } }
  class Frase {
    constructor(t) { this.text = t; this.lang = ''; this.rate = 1; this.l = {}; }
    addEventListener(t, f) { (this.l[t] = this.l[t] || []).push(f); }
    dispatchEvent(e) { const f = this['on' + e.type]; if (f) f.call(this, e); (this.l[e.type] || []).forEach((g) => g(e)); }
  }
  class Audio {
    play() {
      const src = this.src; pedidos.push(src);
      const existe = (src.includes('/storage/') && modo.guardado) || (src.includes('/functions/') && modo.funcion);
      setTimeout(() => {
        if (this.src !== src) return;
        if (!existe) { this.onerror && this.onerror(); return; }
        this.onplaying && this.onplaying();
        setTimeout(() => { if (this.src === src && !this.pausado) this.onended && this.onended(); }, 40);
      }, modo.lento && src.includes('/functions/') ? 900 : 10);
      this.pausado = false;
      return existe ? Promise.resolve() : Promise.reject(Object.assign(new Error('x'), { name: 'NotSupportedError' }));
    }
    pause() { this.pausado = true; }
  }
  const ss = {
    speak(u) { nativo.push(u.text); elegidas.push(u.voice && u.voice.name); setTimeout(() => u.dispatchEvent(new Evento('end')), 20); },
    getVoices() { return [{ name: 'Microsoft Hortense - French (France)', lang: 'fr-FR' }, { name: 'Microsoft Denise Online (Natural) - French (France)', lang: 'fr-FR' }, { name: 'Google US English', lang: 'en-US' }]; },
    cancel() {},
  };
  const window = { speechSynthesis: ss, Audio };
  const ctx = { window, Audio, Event: Evento, SpeechSynthesisUtterance: Frase, speechSynthesis: ss,
    document: { documentElement: { lang: 'es' }, body: { hijos: [], appendChild(n) { this.hijos.push(n); } },
      createElement: () => ({ style: {}, setAttribute() {}, textContent: '' }) }, location: { search: busqueda }, URLSearchParams, setTimeout, clearTimeout, Promise };
  vm.createContext(ctx); vm.runInContext(codigo, ctx);
  const decir = (t, lang = 'fr-FR', rate = 0.9) => new Promise((res) => {
    const ev = []; const u = new Frase(t); u.lang = lang; u.rate = rate;
    u.onstart = () => ev.push('start'); u.onend = () => { ev.push('end'); res(ev); };
    ss.speak(u); setTimeout(() => res(ev.concat('tiempo')), 1500);
  });
  return { ss, Frase, pedidos, nativo, elegidas, decir, ctx };
}

(async () => {
  let m = montar({ guardado: true });
  let ev = await m.decir('Bonjour à tous');
  ok(ev.join() === 'start,end', 'audio guardado: suena y avisa start y end (' + ev + ')');
  ok(m.pedidos.length === 1 && m.pedidos[0].includes('/storage/v1/object/public/voz/gemini/Sulafat/normal/'), 'lo carga directo del almacén');
  ok(m.nativo.length === 0, 'no usa la voz del navegador');
  m.pedidos.length = 0; await m.decir('Lentement', 'fr-FR', 0.78);
  ok(m.pedidos[0].includes('/lento/'), 'ritmo lento para rate 0.78');
  await m.decir('Hola a todos', 'es-ES');
  ok(m.nativo.includes('Hola a todos'), 'una frase en español sigue con la voz del navegador');
  const fin = [];
  await new Promise((res) => { ['un', 'deux', 'trois'].forEach((t) => { const u = new m.Frase(t); u.lang = 'fr-FR'; u.onend = () => { fin.push(t); if (fin.length === 3) res(); }; m.ss.speak(u); }); setTimeout(res, 1500); });
  ok(fin.join() === 'un,deux,trois', 'varias frases seguidas suenan en orden (' + fin + ')');
  let cortadas = 0;
  ['a', 'b'].forEach((t) => { const u = new m.Frase(t); u.lang = 'fr-FR'; u.onend = () => cortadas++; m.ss.speak(u); });
  await espera(15); m.ss.cancel(); await espera(300);
  ok(cortadas === 0, 'cancel corta la frase y la cola');
  ev = await m.decir('Après le silence');
  ok(ev.join() === 'start,end', 'después de cancel vuelve a sonar');

  m = montar({ funcion: true });
  ev = await m.decir('Je finis mes devoirs.');
  ok(ev.join() === 'start,end', 'frase nueva: la genera la función y suena (' + ev + ')');
  ok(m.pedidos.length === 2 && m.pedidos[1].includes('/functions/v1/voz?v=Sulafat&r=normal&t=Je%20finis'), 'pide la frase a la función');
  ok(m.nativo.length === 0, 'sin voz del navegador');

  m = montar({ funcion: true, lento: true });
  const espera1 = m.decir('Une phrase qui tarde.');
  await espera(800);
  const av = m.ctx.document.body.hijos[0];
  ok(av && av.style.opacity === '1' && /Un momento/.test(av.textContent), 'si la frase tarda, aparece el aviso de espera');
  ev = await espera1;
  ok(ev.join() === 'start,end' && av.style.opacity === '0', 'el aviso se va cuando empieza a sonar');
  m = montar({ guardado: true });
  await m.decir('Rapide');
  ok(m.ctx.document.body.hijos.length === 0, 'una frase guardada suena sin aviso');

  m = montar({});
  ev = await m.decir('Maître Corbeau');
  ok(ev.includes('end') && m.nativo.includes('Maître Corbeau'), 'sin servicio: suena con la voz del navegador');
  ok(/Natural/.test(m.elegidas[0] || ''), 'y escoge la voz natural del aparato (' + m.elegidas[0] + ')');
  const u = new m.Frase('Henri lit'); u.lang = 'fr-FR'; u.vozNatural = 'Kore';
  m.pedidos.length = 0; m.ss.speak(u); await espera(30);
  ok(m.pedidos[0].includes('/voz/gemini/Kore/'), 'una frase puede pedir otra voz');
  m = montar({ guardado: true }, '');
  await m.decir('Voix par défaut');
  ok(m.pedidos.length === 1 && m.pedidos[0].includes('/voz/gemini/Charon/') && m.nativo.length === 0, 'sin ?voz, las páginas suenan con la voz elegida (Charon)');
  const w = new m.Frase('Muestra'); w.lang = 'fr-FR'; w.vozNatural = 'Achernar';
  m.pedidos.length = 0; m.ss.speak(w); await espera(30);
  ok(m.pedidos[0] && m.pedidos[0].includes('/voz/gemini/Achernar/'), 'y la página de muestras sí suena con Gemini');
  console.log(fallos ? `${fallos} con error` : 'Sin errores');
  process.exit(fallos ? 1 : 0);
})();
