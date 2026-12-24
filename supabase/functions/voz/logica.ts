// voz · lógica pura (sin red), compartida con la prueba.
// La normalización y la huella deben ser idénticas a las de
// assets/js/voz-natural.js: así la página sabe, sin preguntar, dónde
// estará guardado el audio de cada frase.

// Las 30 voces de Gemini; la página de muestras enseña las más adecuadas.
export const VOCES = [
  'Sulafat', 'Achernar', 'Vindemiatrix', 'Aoede', 'Despina', 'Gacrux', 'Schedar', 'Algieba', 'Charon', 'Iapetus',
  'Sadaltager', 'Erinome', 'Kore', 'Achird', 'Zephyr', 'Puck', 'Fenrir', 'Leda', 'Orus', 'Callirrhoe',
  'Autonoe', 'Enceladus', 'Umbriel', 'Rasalgethi', 'Algenib', 'Zubenelgenubi', 'Pulcherrima', 'Sadachbia', 'Laomedeia', 'Alnilam',
];

// Dos velocidades grabadas. La página ajusta el resto al reproducir.
export const ESTILOS: Record<string, string> = {
  normal: 'voix naturelle, chaleureuse et posée, en français standard de France, articulation claire',
  lento: 'voix naturelle et chaleureuse, en français standard de France, parle lentement et articule bien chaque syllabe, pour une personne qui apprend le français',
};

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
  return `gemini/${voz}/${ritmo}/${huella(voz, ritmo, texto)}.wav`;
}

export function origenPermitido(origen: string | null, referer: string | null): boolean {
  const de = origen || (referer ? (() => { try { return new URL(referer).origin; } catch { return ''; } })() : '');
  if (!de) return true; // el navegador a veces no dice de dónde viene
  return ORIGENES.some((o) => de === o || de.startsWith(o + ':'));
}

export type Pedido = { voz: string; ritmo: string; texto: string } | { error: string };

export function leerPedido(p: URLSearchParams): Pedido {
  const texto = normalizar(p.get('t'));
  const voz = p.get('v') || VOCES[0];
  const ritmo = p.get('r') || 'normal';
  if (!texto) return { error: 'sin_texto' };
  if (texto.length > MAX_CARACTERES) return { error: 'texto_largo' };
  if (!VOCES.includes(voz)) return { error: 'voz_desconocida' };
  if (!(ritmo in ESTILOS)) return { error: 'ritmo_desconocido' };
  return { voz, ritmo, texto };
}

// ── Pedidos a Gemini ───────────────────────────────────────────────
// API «interactions» (la actual) y, de respaldo, generateContent.
export function cuerpoInteractions(modelo: string, voz: string, ritmo: string, texto: string) {
  return {
    model: modelo,
    input: [{ type: 'user_input', content: [{ type: 'text', text: texto,
      annotations: [{ type: 'speech_metadata', style: ESTILOS[ritmo] }] }] }],
    response_format: { type: 'audio', mime_type: 'audio/wav', sample_rate: 24000 },
    generation_config: { speech_config: [{ voice: voz }] },
  };
}

export function cuerpoGenerateContent(voz: string, ritmo: string, texto: string) {
  return {
    contents: [{ parts: [{ text: `Lis ce texte, ${ESTILOS[ritmo]} : ${texto}` }] }],
    generationConfig: {
      responseModalities: ['AUDIO'],
      speechConfig: { voiceConfig: { prebuiltVoiceConfig: { voiceName: voz } } },
    },
  };
}

// Busca el audio en la respuesta, venga en la forma que venga.
export function audioDeRespuesta(r: unknown): { base64: string; mime: string } | null {
  let hallado: { base64: string; mime: string } | null = null;
  const ver = (o: unknown) => {
    if (!o || typeof o !== 'object' || hallado) return;
    const x = o as Record<string, unknown>;
    const inline = (x.inlineData || x.inline_data) as Record<string, unknown> | undefined;
    if (inline && typeof inline.data === 'string') {
      hallado = { base64: inline.data, mime: String(inline.mimeType || inline.mime_type || 'audio/l16') };
      return;
    }
    const mime = String(x.mime_type || x.mimeType || '');
    if (typeof x.data === 'string' && (x.type === 'audio' || mime.startsWith('audio'))) {
      hallado = { base64: x.data, mime: mime || 'audio/wav' };
      return;
    }
    for (const v of Object.values(x)) ver(v);
  };
  ver(r);
  return hallado;
}

// PCM 16 bits mono -> WAV (para la respuesta de generateContent, que no trae cabecera).
export function pcmAWav(pcm: Uint8Array, frecuencia = 24000): Uint8Array {
  const wav = new Uint8Array(44 + pcm.byteLength);
  const v = new DataView(wav.buffer);
  const txt = (o: number, s: string) => { for (let i = 0; i < s.length; i++) wav[o + i] = s.charCodeAt(i); };
  txt(0, 'RIFF'); v.setUint32(4, 36 + pcm.byteLength, true); txt(8, 'WAVE');
  txt(12, 'fmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true);
  v.setUint32(24, frecuencia, true); v.setUint32(28, frecuencia * 2, true); v.setUint16(32, 2, true);
  v.setUint16(34, 16, true); txt(36, 'data'); v.setUint32(40, pcm.byteLength, true);
  wav.set(pcm, 44);
  return wav;
}

export function frecuenciaDe(mime: string): number {
  const m = /rate=(\d+)/i.exec(mime);
  return m ? Number(m[1]) : 24000;
}

export function esWav(b: Uint8Array): boolean {
  return b.length > 12 && b[0] === 0x52 && b[1] === 0x49 && b[2] === 0x46 && b[3] === 0x46;
}
