-- ===========================================================================
-- SEGURIDAD · ruta de búsqueda fija en 12 funciones
-- 14 de diciembre de 2026
-- ---------------------------------------------------------------------------
-- Supabase avisaba de 17 funciones sin ruta de búsqueda fija (search_path).
-- Sin ella, una función busca tablas y funciones según la ruta de quien la
-- llama, y alguien podría colar un objeto con el mismo nombre en otro
-- esquema. Con «public, pg_temp» siempre busca en public y deja los objetos
-- temporales al final.
--
-- Se revisó el código de cada una antes de fijarla: ninguna usa nada de
-- otro esquema (auth, storage, extensions). Solo usan funciones básicas de
-- Postgres (now, to_char, extract, current_setting…), que siempre se
-- encuentran, y objetos de public escritos con su nombre completo
-- (public.hoy_mexico, public.solicitudes_ayuda, public.contratos_num_seq).
--
-- Las otras 5 del aviso NO van aquí: timerange(...) y timemultirange(...)
-- son los constructores automáticos del tipo de rango timerange, escritos
-- en C dentro de Postgres y propiedad de supabase_admin. No buscan nada por
-- nombre, así que no tienen riesgo, y el SQL Editor no tiene permiso para
-- cambiarlos (daría «must be owner of function» y frenaría todo el archivo).
--
-- No cambia lo que devuelve ninguna función. Se puede ejecutar más de una vez.
-- ===========================================================================

begin;

-- Fechas y textos legibles (las usan contratos, avisos y correos)
alter function public.hoy_mexico()                                                      set search_path = public, pg_temp;
alter function public.fecha_larga(date, boolean)                                        set search_path = public, pg_temp;
alter function public.horas_legibles(numeric)                                           set search_path = public, pg_temp;
alter function public.dinero_legible(numeric)                                           set search_path = public, pg_temp;
alter function public.horas_de_clase(time without time zone, time without time zone)   set search_path = public, pg_temp;
alter function public.aviso_vigente(date, date)                                         set search_path = public, pg_temp;
alter function public.nuevo_numero_contrato()                                           set search_path = public, pg_temp;
alter function public._examen_ip()                                                      set search_path = public, pg_temp;

-- Disparadores (se ejecutan solos al guardar filas)
alter function public.fn_touch_updated_at()                                             set search_path = public, pg_temp;
alter function public.fn_nota_devuelta()                                                set search_path = public, pg_temp;
alter function public.prospectos_sincronizar_atendido()                                 set search_path = public, pg_temp;
alter function public.limitar_solicitudes_ayuda()                                       set search_path = public, pg_temp;

commit;

-- Verificación: funciones de public que siguen sin ruta fija.
-- Deben salir solo las 5 de timerange / timemultirange (dueño supabase_admin).
select p.oid::regprocedure                  as funcion,
       pg_get_userbyid(p.proowner)          as dueno
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prokind = 'f'
  and not exists (select 1 from unnest(coalesce(p.proconfig, '{}')) c where c like 'search_path=%')
  and not exists (select 1 from pg_depend d where d.objid = p.oid and d.deptype = 'e')
order by 1;
