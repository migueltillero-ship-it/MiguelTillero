-- ===========================================================================
-- SEGURIDAD · la vista «quién va por dónde» no debe verse sin sesión
-- ---------------------------------------------------------------------------
-- v_ejercicios_por_ficha junta el nombre completo de cada estudiante con su
-- avance ficha por ficha. Se creó como vista normal, y en Postgres una vista
-- normal consulta las tablas con los permisos de quien la creó (postgres),
-- no con los de quien la mira: se saltaba la seguridad (RLS) de profiles,
-- inscripciones y fichas_avance. Además tenía permiso de lectura para «anon»,
-- es decir, para cualquier visitante con la clave pública del sitio.
--
-- Comprobado el 14 de diciembre de 2026 contra la base real: con el rol
-- «anon» (sin sesión) la vista devolvía 190 filas. La auditoría del 8 de
-- diciembre la dejó abierta al tomarla por un catálogo público.
--
-- Ninguna página la usa: es para mirarla desde el SQL Editor, que entra como
-- postgres y la sigue viendo entera. Con sesión de docente o de alumno, cada
-- quien verá solo lo que ya le dejan ver las políticas de las tablas.
--
-- Solo CIERRA acceso. No cambia ningún dato. Se puede ejecutar más de una vez.
-- ===========================================================================

alter view public.v_ejercicios_por_ficha set (security_invoker = true);
revoke all on public.v_ejercicios_por_ficha from anon, public;
grant select on public.v_ejercicios_por_ficha to authenticated;

-- Comprobación: las dos columnas deben salir en «false».
select has_table_privilege('anon', 'public.v_ejercicios_por_ficha', 'select') as visitante_puede_leer,
       coalesce((select 'security_invoker=true' <> all(reloptions) from pg_class
                  where oid = 'public.v_ejercicios_por_ficha'::regclass), true) as salta_la_seguridad;
