// Manda por correo cada aviso nuevo de la tabla `avisos` al alumno, para que
// no dependa de que entre a la plataforma para enterarse.
//
// Quién la llama: el disparador `avisos_correo_al_crear` (supabase/avisos-correo.sql),
// justo después de que se guarda un aviso. Recibe solo { aviso_id }.
//
// Por qué es seguro que se pueda llamar con la clave pública: la función no
// acepta ni destinatario ni texto. Busca ella misma el aviso, solo lo manda si
// se creó hace menos de 15 minutos, si ya está vigente y si no se mandó antes,
// y lo marca como enviado. Lo peor que puede hacer alguien de fuera es mandar
// una vez un correo que de todos modos iba a salir.
//
// Secretos que usa: EMAILJS_PRIVATE_KEY (puesto por Miguel en el panel de
// Supabase) y los de serie SUPABASE_URL y SUPABASE_SERVICE_ROLE_KEY.

import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const SERVICIO = 'service_uv779js';
const PLANTILLA = 'template_440mdm9';      // «Avisos a alumnos» en EmailJS
const CLAVE_PUBLICA = '7FPd-e34G4AgVK5YA'; // la misma que usan los formularios del sitio
const SITIO = 'https://migueltillero-ship-it.github.io/MiguelTillero/';

const responder = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });

// Fecha de hoy en México, igual que hoy_mexico() en la base.
const hoyMexico = () =>
  new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());

Deno.serve(async (req) => {
  if (req.method !== 'POST') return responder({ error: 'solo POST' }, 405);

  let avisoId = '';
  try { avisoId = String((await req.json()).aviso_id || ''); } catch { /* cuerpo vacío */ }
  if (!/^[0-9a-f-]{36}$/i.test(avisoId)) return responder({ error: 'falta aviso_id' }, 400);

  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: aviso } = await sb.from('avisos')
    .select('id, estudiante_id, titulo, mensaje, desde, hasta, creado_en, correo_enviado_en')
    .eq('id', avisoId).maybeSingle();
  if (!aviso) return responder({ omitido: 'no existe' }, 404);
  if (aviso.correo_enviado_en) return responder({ omitido: 'ya enviado' });
  if (Date.now() - new Date(aviso.creado_en).getTime() > 15 * 60 * 1000)
    return responder({ omitido: 'aviso antiguo' });
  const hoy = hoyMexico();
  if ((aviso.desde && aviso.desde > hoy) || (aviso.hasta && aviso.hasta < hoy))
    return responder({ omitido: 'fuera de fechas' });

  // Se marca antes de enviar: si dos llamadas llegan juntas, solo una gana.
  const { data: marcado } = await sb.from('avisos')
    .update({ correo_enviado_en: new Date().toISOString() })
    .eq('id', avisoId).is('correo_enviado_en', null).select('id');
  if (!marcado?.length) return responder({ omitido: 'ya enviado' });

  const { data: usuario } = await sb.auth.admin.getUserById(aviso.estudiante_id);
  const correo = usuario?.user?.email;
  const { data: perfil } = await sb.from('profiles')
    .select('nombre_completo, nombre_preferido').eq('id', aviso.estudiante_id).maybeSingle();
  if (!correo) {
    await sb.from('avisos').update({ correo_enviado_en: null }).eq('id', avisoId);
    return responder({ omitido: 'sin correo' });
  }
  const nombre = perfil?.nombre_preferido || (perfil?.nombre_completo || '').split(' ')[0] || '';

  // Los alumnos particulares tienen su espacio en mon-espace; los de grupo, en su panel.
  const { count } = await sb.from('contrataciones').select('id', { count: 'exact', head: true })
    .eq('estudiante_id', aviso.estudiante_id).neq('estado', 'cancelada');
  const enlace = SITIO + (count ? 'estudiantes/mon-espace.html' : 'panel-estudiante.html');

  const envio = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: SERVICIO,
      template_id: PLANTILLA,
      user_id: CLAVE_PUBLICA,
      accessToken: Deno.env.get('EMAILJS_PRIVATE_KEY'),
      template_params: { to_email: correo, nombre, asunto: aviso.titulo, mensaje: aviso.mensaje, enlace },
    }),
  });

  if (!envio.ok) {
    // Se desmarca para que se pueda reintentar, y se guarda el motivo.
    const motivo = (await envio.text()).slice(0, 300);
    await sb.from('avisos').update({ correo_enviado_en: null, correo_error: motivo }).eq('id', avisoId);
    return responder({ error: 'EmailJS', estado: envio.status, motivo }, 502);
  }
  await sb.from('avisos').update({ correo_error: null }).eq('id', avisoId);
  return responder({ enviado: true });
});
