// Prueba: la huella de la página y la del servidor coinciden, y el pedido se valida.
//   node --experimental-strip-types supabase/functions/voz/prueba.mjs
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { huella, normalizar, leerPedido, origenPermitido, ssml } from './logica.ts';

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
    assert.equal(pagina.huella('fr-FR-DeniseNeural', r, pagina.normalizar(f)), huella('fr-FR-DeniseNeural', r, normalizar(f)));
  }
}
assert.notEqual(huella('fr-FR-DeniseNeural', 'lento', 'a'), huella('fr-FR-DeniseNeural', 'normal', 'a'));
assert.equal(huella('fr-FR-DeniseNeural', 'normal', 'Bonjour').length, 28);

assert.deepEqual(leerPedido(new URLSearchParams('t=')), { error: 'sin_texto' });
assert.deepEqual(leerPedido(new URLSearchParams('t=hola&v=en-US-Ana')), { error: 'voz_desconocida' });
assert.deepEqual(leerPedido(new URLSearchParams('t=' + 'a'.repeat(1501))), { error: 'texto_largo' });
assert.equal(leerPedido(new URLSearchParams('t=Bonjour&r=lento')).ritmo, 'lento');
assert.ok(origenPermitido('https://migueltillero-ship-it.github.io', null));
assert.ok(origenPermitido(null, 'https://migueltillero-ship-it.github.io/MiguelTillero/estudiantes/a1.html'));
assert.ok(!origenPermitido('https://otro-sitio.com', null));
assert.ok(ssml('fr-FR-DeniseNeural', 'normal', 'Tom & Léa <3').includes('Tom &amp; Léa &lt;3'));
console.log('voz: todo bien');
