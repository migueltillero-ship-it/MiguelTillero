// Lógica pura de la invitación a un prospecto, aparte del servidor para poder
// probarla sin red ni base de datos (ver prueba.mjs).
//
// Para qué sirve: la ficha exprés (registro/alta.html) guarda a la persona en
// «prospectos» pero no le crea cuenta. Cuando Miguel la aprueba en su panel,
// esta función le manda un correo de Supabase para que elija su contraseña.
// La cuenta nace en ese momento con el rol de estudiante (lo pone el disparador
// handle_new_user con los datos que se le pasan aquí), así que no tiene que
// volver a llenar Inscríbete.

/** Sitio publicado. El enlace del correo vuelve aquí. */
export const SITIO_POR_DEFECTO = 'https://migueltillero-ship-it.github.io/MiguelTillero';

/** Solo el sitio publicado puede llamar a la función desde un navegador. */
export const ORIGENES_PERMITIDOS = ['https://migueltillero-ship-it.github.io'];

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
// Sencillo a propósito: lo que de verdad comprueba el correo es Supabase al
// enviarlo. Aquí solo se descarta lo que no puede ser un correo.
const CORREO = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[^\s@<>()",;:]{2,}$/;

export function correoValido(c: unknown): boolean {
  return typeof c === 'string' && c.length <= 254 && CORREO.test(c.trim());
}

export type Pedido = { prospecto: string; email: string | null };

/** Lee y valida lo que manda el panel: el id del prospecto y, si Miguel lo
 *  escribió o corrigió, el correo al que va la invitación. */
export function leerPedido(cuerpo: unknown): Pedido | { error: string } {
  if (!cuerpo || typeof cuerpo !== 'object') return { error: 'pedido_vacio' };
  const c = cuerpo as Record<string, unknown>;
  const prospecto = typeof c.prospecto === 'string' ? c.prospecto.trim() : '';
  if (!UUID.test(prospecto)) return { error: 'prospecto_invalido' };
  let email: string | null = null;
  if (c.email !== undefined && c.email !== null && c.email !== '') {
    if (!correoValido(c.email)) return { error: 'correo_invalido' };
    email = (c.email as string).trim().toLowerCase();
  }
  return { prospecto, email };
}

/** El correo al que se invita: el que escribió Miguel en el panel o, si no
 *  escribió ninguno, el que dejó la persona. La ficha exprés acepta «WhatsApp
 *  o correo», así que puede no haber ninguno: entonces no se invita. */
export function elegirCorreo(delPanel: string | null, delProspecto: unknown): string | null {
  if (delPanel) return delPanel;
  if (correoValido(delProspecto)) return (delProspecto as string).trim().toLowerCase();
  return null;
}

/** Datos con los que nace la cuenta. Solo estos dos: handle_new_user lee
 *  también «es_representante», «grupo_id» o «curso_id», y ninguno de ellos
 *  debe salir de lo que escribió un visitante en un formulario público. */
export function metadatosDe(p: { nombre?: unknown; telefono?: unknown }): Record<string, string> {
  const nombre = typeof p.nombre === 'string' ? p.nombre.trim().slice(0, 120) : '';
  const tel = typeof p.telefono === 'string' ? p.telefono.trim().slice(0, 40) : '';
  const datos: Record<string, string> = {};
  if (nombre && nombre !== 'Sin nombre') datos.nombre_completo = nombre;
  if (tel) datos.telefono = tel;
  return datos;
}

/** Adónde lleva el botón del correo: la página para elegir contraseña, en su
 *  versión de bienvenida. */
export function enlaceDeRegreso(sitio?: string | null): string {
  const base = (sitio && /^https:\/\//.test(sitio) ? sitio : SITIO_POR_DEFECTO).replace(/\/+$/, '');
  return base + '/restablecer.html?bienvenida=1';
}

/** Supabase responde así cuando el correo ya tiene una cuenta con contraseña. */
export function esCuentaExistente(error: { code?: unknown; status?: unknown; message?: unknown } | null): boolean {
  if (!error) return false;
  if (error.code === 'email_exists' || error.code === 'user_already_exists') return true;
  return /already (been )?registered|already exists/i.test(String(error.message || ''));
}

/** Supabase limita los correos por hora; conviene decirlo tal cual. */
export function esLimiteDeEnvios(error: { code?: unknown; status?: unknown; message?: unknown } | null): boolean {
  if (!error) return false;
  return error.code === 'over_email_send_rate_limit' || error.status === 429 ||
    /rate limit/i.test(String(error.message || ''));
}

export function cabecerasCors(origen: string | null): Record<string, string> {
  const h: Record<string, string> = {
    'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
    'Access-Control-Allow-Methods': 'POST, OPTIONS',
    'Content-Type': 'application/json',
    'Vary': 'Origin',
  };
  if (origen && ORIGENES_PERMITIDOS.includes(origen)) h['Access-Control-Allow-Origin'] = origen;
  return h;
}

/** Qué se cambia en la fila del prospecto después de invitar. Aprobar es
 *  pasar de «nuevo» a «validado»; si ya iba más adelante no se le hace
 *  retroceder. */
export function cambiosDelProspecto(estadoActual: string, email: string, invitado: boolean,
                                    ahora = new Date()): Record<string, string> {
  const c: Record<string, string> = { email };
  if (estadoActual === 'nuevo') c.estado = 'validado';
  if (invitado) c.invitado_en = ahora.toISOString();
  return c;
}
