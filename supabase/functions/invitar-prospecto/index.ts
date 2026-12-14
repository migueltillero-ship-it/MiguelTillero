// invitar-prospecto · aprobar a un prospecto de la ficha exprés y mandarle el
// correo para que cree su contraseña.
//
// La llama el panel del docente (admin.html) con la sesión de Miguel. La clave
// de servicio solo existe aquí, en el servidor de Supabase: la página nunca la
// ve. Quien no tenga sesión de docente o admin recibe un 401 o un 403.
//
// Publicar (después de revisar el pull request):
//   supabase functions deploy invitar-prospecto --project-ref yfrdlzveleevkjqekdoq
// Se publica con la verificación de JWT encendida (la opción por defecto).
import { createClient } from 'npm:@supabase/supabase-js@2';
import {
  cabecerasCors, cambiosDelProspecto, elegirCorreo, enlaceDeRegreso,
  esCuentaExistente, esLimiteDeEnvios, leerPedido, metadatosDe,
} from './logica.ts';

const URL_SB = Deno.env.get('SUPABASE_URL') ?? '';
const CLAVE_SERVICIO = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY') ?? '';
const SITIO = Deno.env.get('SITIO_URL');

Deno.serve(async (req) => {
  const cors = cabecerasCors(req.headers.get('origin'));
  const responder = (cuerpo: unknown, estado = 200) =>
    new Response(JSON.stringify(cuerpo), { status: estado, headers: cors });

  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return responder({ error: 'solo_post' }, 405);
  if (!URL_SB || !CLAVE_SERVICIO) return responder({ error: 'sin_configurar' }, 500);

  // 1 · Quién llama. Solo un docente o un admin con sesión.
  const token = (req.headers.get('authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return responder({ error: 'sin_sesion' }, 401);
  const servicio = createClient(URL_SB, CLAVE_SERVICIO, {
    auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
  });
  const { data: quien, error: eQuien } = await servicio.auth.getUser(token);
  if (eQuien || !quien?.user) return responder({ error: 'sin_sesion' }, 401);
  const { data: perfil } = await servicio.from('profiles')
    .select('role').eq('id', quien.user.id).maybeSingle();
  if (!perfil || !['docente', 'admin'].includes(perfil.role)) {
    return responder({ error: 'solo_docente' }, 403);
  }

  // 2 · Qué se pide.
  let cuerpo: unknown;
  try { cuerpo = await req.json(); } catch { return responder({ error: 'pedido_vacio' }, 400); }
  const pedido = leerPedido(cuerpo);
  if ('error' in pedido) return responder(pedido, 400);

  const { data: p, error: eP } = await servicio.from('prospectos')
    .select('id, nombre, email, telefono, estado').eq('id', pedido.prospecto).maybeSingle();
  if (eP) return responder({ error: 'no_se_pudo_leer' }, 500);
  if (!p) return responder({ error: 'no_existe' }, 404);
  if (p.estado === 'descartado') return responder({ error: 'descartado' }, 409);

  const email = elegirCorreo(pedido.email, p.email);
  if (!email) return responder({ error: 'falta_correo' }, 422);

  // 3 · La invitación. Crea la cuenta (sin contraseña todavía) y manda el
  //     correo. Si la persona ya tenía cuenta con contraseña, no se toca:
  //     solo se aprueba el prospecto.
  const { error: eInv } = await servicio.auth.admin.inviteUserByEmail(email, {
    data: metadatosDe(p),
    redirectTo: enlaceDeRegreso(SITIO),
  });
  let resultado: 'invitado' | 'ya_tenia_cuenta' = 'invitado';
  if (eInv) {
    if (esCuentaExistente(eInv)) resultado = 'ya_tenia_cuenta';
    else if (esLimiteDeEnvios(eInv)) return responder({ error: 'limite_de_correos' }, 429);
    else {
      console.error('invitar-prospecto: la invitación no salió', eInv.code ?? '', eInv.status ?? '');
      return responder({ error: 'no_salio', detalle: eInv.message }, 502);
    }
  }

  // 4 · Dejar constancia en el prospecto. Si todavía no se ejecutó el SQL que
  //     añade «invitado_en», se guarda lo demás igual.
  const cambios = cambiosDelProspecto(p.estado, email, resultado === 'invitado');
  let { error: eAct } = await servicio.from('prospectos').update(cambios).eq('id', p.id);
  let faltaSql = false;
  if (eAct && 'invitado_en' in cambios) {
    faltaSql = true;
    delete (cambios as Record<string, string>).invitado_en;
    ({ error: eAct } = await servicio.from('prospectos').update(cambios).eq('id', p.id));
  }

  return responder({ resultado, email, prospecto_al_dia: !eAct, falta_sql: faltaSql });
});
