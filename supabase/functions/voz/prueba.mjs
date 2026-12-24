// Prueba: la huella de la página y la del servidor coinciden, y el pedido se valida.
//   node --experimental-strip-types supabase/functions/voz/prueba.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { huella, normalizar, leerPedido, origenPermitido, audioDeRespuesta, pcmAWav, esWav, frecuenciaDe, cuerpoInteractions } from './logica.ts';

const codigo = fs.readFileSync(new URL('../../../assets/js/voz-natural.js', import.meta.url), 'utf8');
const ctx = { window: {}, document: { documentElement: { lang: 'fr' } }, location: { search: '' }, URLSearchParams };
ctx.window.speechSynthesis = { speak() {}, cancel() {} };
ctx.window.Audio = function () { return {}; };
ctx.speechSynthesis = ctx.window.speechSynthesis;
vm.createContext(ctx);
vm.runInContext(codigo.replace("var ss = window.speechSynthesis;", "var ss = window.speechSynthesis; var Audio = window.Audio;"), ctx);
const pagina = ctx.window.__vozNatural;
assert.ok(pagina, 'voz-natural.js no se cargó');

const frases = ['Maître Corbeau, sur un arbre perché,', '  Je  finis\u00a0mes devoirs. ', 'les‿enfants', 'Ça va ? Oui, très bien !', 'é'.normalize('NFD')];
for (const f of frases) {
  for (const r of ['lento', 'normal']) {
    assert.equal(pagina.normalizar(f), normalizar(f));
    assert.equal(pagina.huella('Sulafat', r, pagina.normalizar(f)), huella('Sulafat', r, normalizar(f)));
  }
}
assert.notEqual(huella('Sulafat', 'lento', 'a'), huella('Sulafat', 'normal', 'a'));
assert.equal(huella('Sulafat', 'normal', 'Bonjour').length, 28);

assert.deepEqual(leerPedido(new URLSearchParams('t=')), { error: 'sin_texto' });
assert.deepEqual(leerPedido(new URLSearchParams('t=hola&v=fr-FR-DeniseNeural')), { error: 'voz_desconocida' });
assert.deepEqual(leerPedido(new URLSearchParams('t=' + 'a'.repeat(1501))), { error: 'texto_largo' });
assert.equal(leerPedido(new URLSearchParams('t=Bonjour&r=lento')).ritmo, 'lento');
assert.ok(origenPermitido('https://migueltillero-ship-it.github.io', null));
assert.ok(origenPermitido(null, 'https://migueltillero-ship-it.github.io/MiguelTillero/estudiantes/a1.html'));
assert.ok(!origenPermitido('https://otro-sitio.com', null));
// Respuestas de Gemini en sus dos formas
assert.deepEqual(audioDeRespuesta({ steps: [{ type: 'model_output', content: [{ type: 'audio', mime_type: 'audio/wav', data: 'UklGRg==' }] }] }), { base64: 'UklGRg==', mime: 'audio/wav' });
assert.deepEqual(audioDeRespuesta({ candidates: [{ content: { parts: [{ inlineData: { mimeType: 'audio/L16;codec=pcm;rate=24000', data: 'AAAA' } }] } }] }), { base64: 'AAAA', mime: 'audio/L16;codec=pcm;rate=24000' });
assert.equal(audioDeRespuesta({ candidates: [{ content: { parts: [{ text: 'hola' }] } }] }), null);
assert.equal(frecuenciaDe('audio/L16;codec=pcm;rate=24000'), 24000);
const wav = pcmAWav(new Uint8Array(480), 24000);
assert.ok(esWav(wav) && wav.length === 524);
assert.equal(cuerpoInteractions('m', 'Kore', 'lento', 'Bonjour').input[0].content[0].text, 'Bonjour', 'el texto va tal cual, sin instrucciones');
console.log('voz: todo bien');
