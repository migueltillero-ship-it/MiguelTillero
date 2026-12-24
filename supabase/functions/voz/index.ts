// voz · convierte una frase en francés en audio con una voz neuronal de
// Microsoft Azure y la guarda en el almacén público «voz» de Supabase.
//
// La llama assets/js/voz-natural.js solo cuando la frase todavía no está
// guardada; después la página la carga directo del almacén. Cada frase se
// genera una única vez.
//
// La clave de Azure vive solo aquí, como secreto de Supabase:
//   AZURE_SPEECH_KEY     clave 1 del recurso de Voz
//   AZURE_SPEECH_REGION  región del recurso (p. ej. eastus)
// Miguel los guarda él mismo en
//   https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/functions/secrets
// Nunca se escriben en un archivo ni en una página.
//
// Se publica con la verificación de JWT apagada: la pide un elemento
// <audio>, que no manda sesión. Protecciones: solo voces de la lista, solo
// frases de hasta 1500 caracteres, solo desde el sitio, y el plan gratuito
// de Azure (F0) no cobra nunca: al llegar al límite del mes, se pausa.
//
// Publicar:
//   supabase functions deploy voz --project-ref yfrdlzveleevkjqekdoq --no-verify-jwt
import { createClient } from 'npm:@supabase/supabase-js@2';
import { leerPedido, origenPermitido, ruta, ssml, VOCES } from './logica.ts';

const URL_SB = Deno.env.get('SUPABASE_URL') ?? '';
const CLAVE_SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const CLAVE_AZURE = Deno.env.get('AZURE_SPEECH_KEY') ?? '';
const REGION = (Deno.env.get('AZURE_SPEECH_REGION') ?? '').trim().toLowerCase();
const ALMACEN = 'voz';

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

function json(cuerpo: unknown, estado = 200) {
  return new Response(JSON.stringify(cuerpo), {
    status: estado, headers: { ...CORS, 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: CORS });
  if (req.method !== 'GET') return json({ error: 'solo_get' }, 405);
  const url = new URL(req.url);

  // Estado: sirve para comprobar que los secretos están puestos, sin mostrarlos.
  if (url.searchParams.has('estado')) {
    const estado: Record<string, unknown> = { clave: !!CLAVE_AZURE, region: REGION || null };
    if (CLAVE_AZURE && REGION) {
      const r = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/voices/list`,
        { headers: { 'Ocp-Apim-Subscription-Key': CLAVE_AZURE } });
      estado.azure = r.status;
      if (r.ok) {
        const lista = await r.json() as { ShortName: string }[];
        const nombres = new Set(lista.map((v) => v.ShortName));
        estado.voces = VOCES.map((v) => ({ voz: v, existe: nombres.has(v) }));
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
  if (!CLAVE_AZURE || !REGION) return json({ error: 'sin_clave_azure' }, 503);

  const destino = ruta(pedido.voz, pedido.ritmo, pedido.texto);
  const servicio = createClient(URL_SB, CLAVE_SERVICIO, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });

  // ¿Ya estaba? (dos alumnos pidiendo la misma frase a la vez)
  const ya = await servicio.storage.from(ALMACEN).download(destino);
  if (ya.data) {
    return new Response(ya.data, { headers: { ...CORS, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000' } });
  }

  const r = await fetch(`https://${REGION}.tts.speech.microsoft.com/cognitiveservices/v1`, {
    method: 'POST',
    headers: {
      'Ocp-Apim-Subscription-Key': CLAVE_AZURE,
      'Content-Type': 'application/ssml+xml',
      'X-Microsoft-OutputFormat': 'audio-24khz-48kbitrate-mono-mp3',
      'User-Agent': 'voz-material-frances',
    },
    body: ssml(pedido.voz, pedido.ritmo, pedido.texto),
  });
  if (!r.ok) {
    // 429: límite del plan gratuito o demasiadas a la vez. La página usa la voz de siempre.
    return json({ error: 'azure', estado: r.status }, r.status === 429 ? 429 : 502);
  }
  const mp3 = new Uint8Array(await r.arrayBuffer());
  if (mp3.byteLength < 200) return json({ error: 'audio_vacio' }, 502);

  const { error: eSubir } = await servicio.storage.from(ALMACEN).upload(destino, mp3, {
    contentType: 'audio/mpeg', cacheControl: '31536000', upsert: true,
  });
  if (eSubir) console.error('no se pudo guardar', destino, eSubir.message);

  return new Response(mp3, {
    headers: { ...CORS, 'Content-Type': 'audio/mpeg', 'Cache-Control': 'public, max-age=31536000' },
  });
});
