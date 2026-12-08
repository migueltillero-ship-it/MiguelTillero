-- ===========================================================================
-- FECHAS EN HORA DE MÉXICO · funciones que usaban la fecha UTC
-- ---------------------------------------------------------------------------
-- La base trabaja en UTC: a partir de las 18:00 de México, current_date ya es
-- «mañana». Eso hacía que agendar_clase rechazara una clase de hoy por la
-- noche («fecha pasada»), que mis_pendientes diera por terminado un grupo un
-- día antes, y que el 31 de diciembre por la tarde los contratos salieran con
-- el número del año siguiente. Se cambian por public.hoy_mexico().
-- Se puede ejecutar más de una vez: si ya está cambiado, no hace nada.
-- ===========================================================================
do $$
declare f record; def text; nuevo text;
begin
  for f in select p.oid from pg_proc p
            where p.pronamespace = 'public'::regnamespace
              and p.proname in ('agendar_clase', 'mis_pendientes', 'nuevo_numero_contrato')
  loop
    def := pg_get_functiondef(f.oid);
    nuevo := replace(def, 'current_date', 'public.hoy_mexico()');
    nuevo := replace(nuevo, 'to_char(now(), ''YYYY'')', 'to_char(public.hoy_mexico(), ''YYYY'')');
    if nuevo <> def then execute nuevo; end if;
  end loop;
end $$;
