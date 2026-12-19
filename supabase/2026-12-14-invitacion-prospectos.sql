-- ===========================================================================
-- INVITACIÓN A LOS PROSPECTOS DE LA FICHA EXPRÉS
-- 14 de diciembre de 2026
-- ---------------------------------------------------------------------------
-- La ficha exprés (registro/alta.html) guarda a la persona en «prospectos»
-- pero no le crea cuenta. Desde este cambio, cuando Miguel la aprueba en su
-- panel, la función del servidor «invitar-prospecto» le manda un correo para
-- elegir su contraseña y la cuenta nace en ese momento.
--
-- Este archivo solo añade una columna para saber cuándo salió la invitación
-- (así el panel muestra «Invitación enviada el…» y ofrece reenviarla).
-- No crea funciones ni cambia permisos: la fila la escribe la función del
-- servidor, y leerla sigue siendo cosa del docente y del admin, como hasta
-- ahora (política «prospectos: el docente los administra»). El visitante sin
-- sesión sigue pudiendo solo insertar.
--
-- CÓMO USAR: pegar en el SQL Editor y darle a Run. Es seguro repetirlo.
--   https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- ===========================================================================

alter table public.prospectos
  add column if not exists invitado_en timestamptz;

comment on column public.prospectos.invitado_en is
  'Cuándo se le mandó la invitación para crear su contraseña (ficha exprés '
  'aprobada en el panel). Vacío si nunca se le invitó o si ya tenía cuenta.';

-- Comprobación: tiene que devolver una fila con «invitado_en».
select column_name, data_type
  from information_schema.columns
 where table_schema = 'public' and table_name = 'prospectos' and column_name = 'invitado_en';
