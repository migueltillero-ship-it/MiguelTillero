// Recordatorios de lo que sigue pendiente en el recorrido de cada estudiante.
//
// Quién la llama: el flujo de GitHub .github/workflows/recordatorios.yml, cada
// mañana a las 8 (hora de México). No recibe nada: todo lo decide aquí.
//
// Qué hace:
//   1. A Miguel: un solo resumen al día con todo lo abierto (borradores sin
//      validar, propuestas sin abrir, acuerdos sin firmar, reglamento, imagen,
//      perfil, comprobantes). Encendido con el ajuste «recordatorios_docente».
//   2. A los alumnos: un aviso cálido por semana con lo que les falta, que
//      sale por correo con el disparador de «avisos». APAGADO hasta que Miguel
//      encienda «recordatorios_alumnos». Nunca se le escribe a nadie por el
//      pago, y al becado no se le menciona nada de dinero.
//
// Por qué se puede llamar sin clave: no acepta destinatario ni texto, y como
// mucho manda un resumen al día a Miguel. Llamarla dos veces no duplica nada.
//
// Secretos: EMAILJS_PRIVATE_KEY (ya puesto para avisos-correo) y los de serie.

import { createClient } from 'npm:@supabase/supabase-js@2.45.4';

const SERVICIO = 'service_uv779js';
const PLANTILLA = 'template_440mdm9';      // «Avisos a alumnos» en EmailJS
const CLAVE_PUBLICA = '7FPd-e34G4AgVK5YA';
const SITIO = 'https://migueltillero-ship-it.github.io/MiguelTillero/';
const CORREO_DOCENTE = 'migueltillero@gmail.com';

type Fila = { estudiante_id: string; nombre: string | null; tema: string; detalle: string; desde: string | null; para: string; enlace: string };

const responder = (cuerpo: unknown, estado = 200) =>
  new Response(JSON.stringify(cuerpo), { status: estado, headers: { 'Content-Type': 'application/json' } });

const hoyMexico = () => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Mexico_City' }).format(new Date());
const fechaBonita = () => new Intl.DateTimeFormat('es-MX', { timeZone: 'America/Mexico_City', weekday: 'long', day: 'numeric', month: 'long' }).format(new Date());

// Lo que se le dice al alumno, en positivo y sin cifras.
const PARA_ALUMNO: Record<string, string> = {
  propuesta_sin_abrir: 'Tu propuesta de aprendizaje te espera, con tu horario y todo lo que incluye tu plan.',
  propuesta_sin_respuesta: 'Cuando quieras, confirma tu propuesta con un clic, o cuéntame si prefieres ajustar algo.',
  acuerdo_sin_firmar: 'Tu acuerdo de aprendizaje está listo para que lo leas con calma y lo aceptes.',
  reglamento: 'Te queda leer el reglamento de tus clases, que es corto e ilustrado.',
  imagen: 'Junto al reglamento, confirma el uso educativo de tu imagen en las grabaciones de clase.',
  perfil: 'Completa tu nombre y tu teléfono en tu perfil.',
};

async function enviar(to_email: string, nombre: string, asunto: string, mensaje: string, enlace: string) {
  const r = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      service_id: SERVICIO, template_id: PLANTILLA, user_id: CLAVE_PUBLICA,
      accessToken: Deno.env.get('EMAILJS_PRIVATE_KEY'),
      template_params: { to_email, nombre, asunto, mensaje, enlace },
    }),
  });
  if (!r.ok) throw new Error('EmailJS ' + r.status + ': ' + (await r.text()).slice(0, 200));
}

Deno.serve(async (req) => {
  if (req.method !== 'POST' && req.method !== 'GET') return responder({ error: 'método no admitido' }, 405);
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!);

  const { data: ajustes } = await sb.from('ajustes_plataforma').select('clave, valor')
    .in('clave', ['recordatorios_docente', 'recordatorios_alumnos', 'recordatorios_alumnos_excluir']);
  const ajuste = (k: string) => (ajustes || []).find((a) => a.clave === k)?.valor === true;
  // Personas a las que Miguel pidió no escribirles por pendientes (p. ej. quien solo va al club).
  const excluidos = new Set<string>(((ajustes || []).find((a) => a.clave === 'recordatorios_alumnos_excluir')?.valor as string[]) || []);

  const { data: filas, error } = await sb.rpc('pendientes_plataforma');
  if (error) return responder({ error: error.message }, 500);
  const pendientes = (filas || []) as Fila[];
  const salida: Record<string, unknown> = { pendientes: pendientes.length };

  // 1 · Resumen a Miguel, una vez al día.
  if (ajuste('recordatorios_docente') && pendientes.length) {
    const desdeHoy = new Date(hoyMexico() + 'T06:00:00Z').toISOString();
    const { count } = await sb.from('recordatorios_envios').select('id', { count: 'exact', head: true })
      .eq('destino', 'docente').eq('tema', 'resumen').gte('enviado_en', desdeHoy);
    if (!count) {
      const porAlumno = new Map<string, Fila[]>();
      pendientes.forEach((f) => porAlumno.set(f.nombre || 'Sin nombre', [...(porAlumno.get(f.nombre || 'Sin nombre') || []), f]));
      const cuerpo = [...porAlumno.entries()].sort((a, b) => a[0].localeCompare(b[0], 'es'))
        .map(([nombre, fs]) => nombre + '\n' + fs.map((f) => '  · ' + f.detalle).join('\n')).join('\n\n');
      const marca = await sb.from('recordatorios_envios').insert({ destino: 'docente', tema: 'resumen' }).select('id').single();
      try {
        await enviar(CORREO_DOCENTE, 'Miguel', 'Pendientes de la plataforma · ' + fechaBonita(),
          'Esto es lo que sigue abierto hoy en el recorrido de tus estudiantes (' + porAlumno.size + ' personas):\n\n' + cuerpo,
          SITIO + 'admin.html');
        salida.resumen = 'enviado';
      } catch (e) {
        if (marca.data) await sb.from('recordatorios_envios').delete().eq('id', marca.data.id);
        salida.resumen = String(e);
      }
    } else salida.resumen = 'ya enviado hoy';
  }

  // 2 · Avisos a los alumnos, solo con el interruptor encendido.
  if (ajuste('recordatorios_alumnos')) {
    const haceSemana = new Date(Date.now() - 7 * 864e5).toISOString();
    const { data: recientes } = await sb.from('recordatorios_envios').select('estudiante_id, tema')
      .eq('destino', 'alumno').gte('enviado_en', haceSemana);
    const ya = new Set((recientes || []).map((r) => r.estudiante_id + '|' + r.tema));
    const porAlumno = new Map<string, Fila[]>();
    pendientes.filter((f) => f.para === 'ambos' && PARA_ALUMNO[f.tema] && !excluidos.has(f.estudiante_id) && !ya.has(f.estudiante_id + '|' + f.tema))
      .forEach((f) => porAlumno.set(f.estudiante_id, [...(porAlumno.get(f.estudiante_id) || []), f]));
    let creados = 0;
    for (const [id, fs] of porAlumno) {
      const lineas = fs.map((f) => PARA_ALUMNO[f.tema] + '\n' + f.enlace);
      const { error: e } = await sb.from('avisos').insert({
        estudiante_id: id, titulo: 'Un paso más para tu espacio', tipo: 'info', desde: hoyMexico(),
        mensaje: 'Tu espacio está casi completo. Esto es lo que te queda:\n\n' + lineas.join('\n\n') +
          '\n\nSi algo no abre, mándame una captura por WhatsApp y lo resolvemos juntos.',
      });
      if (!e) {
        creados++;
        await sb.from('recordatorios_envios').insert(fs.map((f) => ({ destino: 'alumno', estudiante_id: id, tema: f.tema })));
      }
    }
    salida.avisos_alumnos = creados;
  } else salida.avisos_alumnos = 'apagado';

  return responder(salida);
});
