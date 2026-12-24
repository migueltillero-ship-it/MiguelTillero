// voz · lógica pura (sin red), compartida con la prueba.
// La normalización y la huella deben ser idénticas a las de
// assets/js/voz-natural.js: así la página sabe, sin preguntar, dónde
// estará guardado el audio de cada frase.

export const VOCES = [
  'fr-FR-DeniseNeural', 'fr-FR-HenriNeural', 'fr-FR-VivienneMultilingualNeural',
  'fr-FR-RemyMultilingualNeural', 'fr-FR-EloiseNeural', 'fr-CA-SylvieNeural',
  'fr-CA-AntoineNeural', 'fr-BE-CharlineNeural', 'fr-CH-ArianeNeural',
];

// Dos velocidades grabadas. La página ajusta el resto al reproducir.
export const RITMOS: Record<string, string> = { lento: '-18%', normal: '-4%' };

export const MAX_CARACTERES = 1500;

export const ORIGENES = [
  'https://migueltillero-ship-it.github.io',
  'http://localhost', 'http://127.0.0.1',
];

export function normalizar(t: unknown): string {
  return String(t ?? '').normalize('NFC').replace(/[\u203F_]/g, ' ')
    .replace(/\s+/g, ' ').trim();
}

function cyrb53(str: string, seed: number): string {
  let h1 = 0xdeadbeef ^ seed, h2 = 0x41c6ce57 ^ seed;
  for (let i = 0; i < str.length; i++) {
    const ch = str.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  return (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
}

export function huella(voz: string, ritmo: string, texto: string): string {
  const s = voz + '|' + ritmo + '|' + texto;
  return cyrb53(s, 7) + cyrb53(s, 1789);
}

export function ruta(voz: string, ritmo: string, texto: string): string {
  return `${voz}/${ritmo}/${huella(voz, ritmo, texto)}.mp3`;
}

export function origenPermitido(origen: string | null, referer: string | null): boolean {
  const de = origen || (referer ? (() => { try { return new URL(referer).origin; } catch { return ''; } })() : '');
  if (!de) return true; // el navegador a veces no dice de dónde viene
  return ORIGENES.some((o) => de === o || de.startsWith(o + ':'));
}

function escapar(t: string): string {
  return t.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&apos;');
}

export function ssml(voz: string, ritmo: string, texto: string): string {
  const idioma = voz.slice(0, 5);
  return `<speak version="1.0" xmlns="http://www.w3.org/2001/10/synthesis" xml:lang="${idioma}">` +
    `<voice name="${voz}"><lang xml:lang="${idioma}"><prosody rate="${RITMOS[ritmo]}">` +
    `${escapar(texto)}</prosody></lang></voice></speak>`;
}

export type Pedido = { voz: string; ritmo: string; texto: string } | { error: string };

export function leerPedido(p: URLSearchParams): Pedido {
  const texto = normalizar(p.get('t'));
  const voz = p.get('v') || VOCES[0];
  const ritmo = p.get('r') || 'normal';
  if (!texto) return { error: 'sin_texto' };
  if (texto.length > MAX_CARACTERES) return { error: 'texto_largo' };
  if (!VOCES.includes(voz)) return { error: 'voz_desconocida' };
  if (!(ritmo in RITMOS)) return { error: 'ritmo_desconocido' };
  return { voz, ritmo, texto };
}
