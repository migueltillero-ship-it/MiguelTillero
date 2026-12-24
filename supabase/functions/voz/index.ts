// voz · convierte una frase en francés en audio con una voz de Gemini
// (Google AI Studio) y la guarda en el almacén público «voz» de Supabase.
//
// La llama assets/js/voz-natural.js solo cuando la frase todavía no está
// guardada; después la página la carga directo del almacén. Cada frase se
// genera una única vez.
//
// La clave vive solo aquí, como secreto de Supabase: GEMINI_API_KEY.
// (Opcional: GEMINI_TTS_MODEL para cambiar de modelo.) Miguel la guarda él
// mismo en https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/functions/secrets
// Nunca se escribe en un archivo ni en una página.
//
// Se publica con la verificación de JWT apagada: la pide un elemento
// <audio>, que no manda sesión. Protecciones: solo voces de la lista, solo
// frases de hasta 1500 caracteres y solo desde el sitio.
//
// Publicar:
//   supabase functions deploy voz --project-ref yfrdlzveleevkjqekdoq --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  audioDeRespuesta, cuerpoGenerateContent, cuerpoInteractions, esWav, frecuenciaDe,
  leerPedido, origenPermitido, pcmAWav, ruta,
} from './logica.ts';

const URL_SB = Deno.env.get('SUPABASE_URL') ?? '';
const CLAVE_SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const CLAVE = (Deno.env.get('GEMINI_API_KEY') ?? '').trim();
const MODELOS = [
  (Deno.env.get('GEMINI_TTS_MODEL') ?? '').trim(),
  'gemini-3.8-flash-tts', 'gemini-3.8-flash-lite-tts',
  'gemini-3.1-flash-tts-preview', 'gemini-2.5-flash-preview-tts', 'gemini-2.5-pro-preview-tts',
].filter(Boolean);
const API = 'https://generativelanguage.googleapis.com/v1beta';
const ALMACEN = 'voz';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};
const AUDIO = { ...CORS, 'Content-Type': 'audio/wav', 'Cache-Control': 'public, max-age=31536000' };

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

function base64ABytes(b64: string): Uint8Array {
  const bin = atob(b64);
  const out = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
  return out;
}

// El modelo que funcionó la última vez, para no probarlos todos cada vez.
let modeloBueno = '';
let ultimoError = '';

async function generar(voz: string, ritmo: string, texto: string): Promise<Uint8Array | { estado: number }> {
  const cabeceras = { 'x-goog-api-key': CLAVE, 'Content-Type': 'application/json' };
  const lista = modeloBueno ? [modeloBueno, ...MODELOS.filter((m) => m !== modeloBueno)] : MODELOS;
  let estado = 502;
  let limitados = 0;
  for (const modelo of lista) {
    for (const via of ['interactions', 'generateContent']) {
      const url = via === 'interactions' ? `${API}/interactions` : `${API}/models/${modelo}:generateContent`;
      const cuerpo = via === 'interactions'
        ? cuerpoInteractions(modelo, voz, ritmo, texto) : cuerpoGenerateContent(voz, ritmo, texto);
      let r: Response;
      try { r = await fetch(url, { method: 'POST', headers: cabeceras, body: JSON.stringify(cuerpo) }); }
      catch (e) { ultimoError = `${modelo}/${via}: red ${e}`; continue; }
      if (!r.ok) {
        estado = r.status;
        ultimoError = `${modelo}/${via}: ${r.status} ${(await r.text()).slice(0, 300)}`;
        if (r.status === 401 || r.status === 403) return { estado: r.status };
        // 429: el plan gratuito da pocas frases por minuto a cada modelo; probamos el siguiente.
        if (r.status === 429) { limitados++; break; }
        continue;
      }
      const audio = audioDeRespuesta(await r.json());
      if (!audio) { ultimoError = `${modelo}/${via}: respuesta sin audio`; continue; }
      const bytes = base64ABytes(audio.base64);
      if (!modeloBueno) modeloBueno = modelo;
      return esWav(bytes) ? bytes : pcmAWav(bytes, frecuenciaDe(audio.mime));
    }
  }
  return { estado: limitados ? 429 : estado };
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'GET') return json({ error: 'solo_get' }, 405);
  const url = new URL(req.url);

  // Estado: comprueba que la clave está puesta (sin mostrarla) y qué modelos de voz hay.
  if (url.searchParams.has('estado')) {
    const estado: Record<string, unknown> = { clave: !!CLAVE, modelo: modeloBueno || null, ultimo_error: ultimoError || null };
    if (CLAVE) {
      const r = await fetch(`${API}/models?pageSize=1000`, { headers: { 'x-goog-api-key': CLAVE } });
      estado.google = r.status;
      if (r.ok) {
        const d = await r.json() as { models?: { name: string }[] };
        estado.modelos_tts = (d.models || []).map((m) => m.name).filter((n) => /tts/i.test(n));
      }
    }
    return json(estado);
  }

  if (!origenPermitido(req.headers.get('origin'), req.headers.get('referer'))) {
    return json({ error: 'origen' }, 403);
  }
  const pedido = leerPedido(url.searchParams);
  if ('error' in pedido) return json(pedido, 400);
  if (!URL_SB || !CLAVE_SERVICIO) return json({ error: 'sin_configurar' }, 500);
  if (!CLAVE) return json({ error: 'sin_clave' }, 503);

  const destino = ruta(pedido.voz, pedido.ritmo, pedido.texto);
  const servicio = createClient(URL_SB, CLAVE_SERVICIO, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // ¿Ya estaba? (dos alumnos pidiendo la misma frase a la vez)
  const ya = await servicio.storage.from(ALMACEN).download(destino);
  if (ya.data) return new Response(ya.data, { headers: AUDIO });

  const audio = await generar(pedido.voz, pedido.ritmo, pedido.texto);
  if (!(audio instanceof Uint8Array)) {
    // 429: límite del plan gratuito por hoy. La página usa la voz del navegador.
    return json({ error: 'gemini', estado: audio.estado }, audio.estado === 429 ? 429 : 502);
  }
  if (audio.byteLength < 1000) return json({ error: 'audio_vacio' }, 502);

  const { error: eSubir } = await servicio.storage.from(ALMACEN).upload(destino, audio, {
    contentType: 'audio/wav', cacheControl: '31536000', upsert: true,
  });
  if (eSubir) console.error('no se pudo guardar', destino, eSubir.message);

  return new Response(audio, { headers: AUDIO });
});
