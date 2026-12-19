// Prueba de la lógica de la invitación. Uso: node --experimental-strip-types prueba.mjs
// No llama a Supabase ni manda ningún correo: solo prueba las reglas.
import {
  leerPedido, elegirCorreo, metadatosDe, enlaceDeRegreso, esCuentaExistente,
  esLimiteDeEnvios, cabecerasCors, cambiosDelProspecto, correoValido,
} from './logica.ts';
let fallos = 0; const ok = (n, c) => { console.log((c ? '✓ ' : '✗ ') + n); if (!c) fallos++; };
const ID = '0b1c2d3e-4f50-4617-8899-aabbccddeeff';

ok('pedido normal', JSON.stringify(leerPedido({ prospecto: ID })) === JSON.stringify({ prospecto: ID, email: null }));
ok('correo del panel se normaliza', leerPedido({ prospecto: ID, email: ' Nombre@Correo.com ' }).email === 'nombre@correo.com');
ok('sin id se rechaza', 'error' in leerPedido({}));
ok('id que no es uuid se rechaza', 'error' in leerPedido({ prospecto: "1' or '1'='1" }));
ok('cuerpo vacío se rechaza', 'error' in leerPedido(null));
ok('correo raro se rechaza', 'error' in leerPedido({ prospecto: ID, email: 'no es correo' }));
ok('correo con dos @ se rechaza', !correoValido('a@b@correo.com'));
ok('correo con < se rechaza', !correoValido('<x>@correo.com'));

ok('manda el correo del panel', elegirCorreo('nuevo@correo.com', 'viejo@correo.com') === 'nuevo@correo.com');
ok('si el panel no trae, usa el del prospecto', elegirCorreo(null, 'Viejo@Correo.com') === 'viejo@correo.com');
ok('ficha con WhatsApp y sin correo: no hay a quién invitar', elegirCorreo(null, '') === null);
ok('un teléfono no pasa por correo', elegirCorreo(null, '+52 961 000 0000') === null);

const m = metadatosDe({ nombre: 'Persona Inventada', telefono: '961 000 0000', es_representante: true, grupo_id: ID });
ok('la cuenta nace con nombre y teléfono', m.nombre_completo === 'Persona Inventada' && m.telefono === '961 000 0000');
ok('nada de rol, grupo ni curso desde el formulario', !('es_representante' in m) && !('grupo_id' in m) && !('curso_id' in m));
ok('«Sin nombre» no se copia como nombre', !('nombre_completo' in metadatosDe({ nombre: 'Sin nombre' })));
ok('sin teléfono no se manda vacío', !('telefono' in metadatosDe({ nombre: 'X', telefono: null })));

ok('el enlace vuelve a la página de bienvenida', enlaceDeRegreso() === 'https://migueltillero-ship-it.github.io/MiguelTillero/restablecer.html?bienvenida=1');
ok('un sitio http no se acepta como destino', enlaceDeRegreso('http://otro.example').startsWith('https://migueltillero-ship-it.github.io/'));
ok('barra final sobrante se quita', enlaceDeRegreso('https://x.example/') === 'https://x.example/restablecer.html?bienvenida=1');

ok('cuenta existente por código', esCuentaExistente({ code: 'email_exists' }));
ok('cuenta existente por mensaje', esCuentaExistente({ message: 'A user with this email address has already been registered' }));
ok('otro error no es cuenta existente', !esCuentaExistente({ message: 'Error sending invite email' }));
ok('límite de correos', esLimiteDeEnvios({ code: 'over_email_send_rate_limit' }) && esLimiteDeEnvios({ status: 429 }));

ok('CORS abre solo al sitio publicado', cabecerasCors('https://migueltillero-ship-it.github.io')['Access-Control-Allow-Origin'] === 'https://migueltillero-ship-it.github.io');
ok('CORS cerrado a otro origen', !('Access-Control-Allow-Origin' in cabecerasCors('https://otro.example')));

const ahora = new Date('2026-12-14T18:00:00Z');
const c1 = cambiosDelProspecto('nuevo', 'a@correo.com', true, ahora);
ok('aprobar: nuevo pasa a validado y queda la fecha', c1.estado === 'validado' && c1.invitado_en === ahora.toISOString() && c1.email === 'a@correo.com');
ok('si ya iba más adelante no retrocede', !('estado' in cambiosDelProspecto('contrato', 'a@correo.com', true, ahora)));
ok('ya tenía cuenta: no se anota invitación', !('invitado_en' in cambiosDelProspecto('nuevo', 'a@correo.com', false, ahora)));

process.exit(fallos ? 1 : 0);
