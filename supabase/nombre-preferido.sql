-- ===========================================================================
-- NOMBRE PREFERIDO · cómo llamamos al alumno en el sitio
-- ---------------------------------------------------------------------------
-- El saludo tomaba la primera palabra del nombre completo, y no siempre es el
-- nombre con el que la persona se presenta (quien firma «José Ángel …» puede
-- ser Ángel para todos). Si este campo tiene valor, las páginas lo usan en
-- saludos y mensajes; si está vacío, siguen usando el primer nombre.
-- Lo pone el docente; el nombre completo sigue siendo el de los documentos.
--
-- CÓMO USAR: https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- Es seguro repetirlo.
-- ===========================================================================

alter table public.profiles add column if not exists nombre_preferido text;

comment on column public.profiles.nombre_preferido is
  'Nombre con el que se le llama en saludos y mensajes. Vacío: primer nombre de nombre_completo.';

-- El aviso de pendientes saluda con el mismo nombre.
create or replace function public.mis_pendientes_firma()
returns json language sql stable security definer set search_path = public as $$
  with yo as (select p.* from profiles p where p.id = auth.uid()),
  grupos_mios as (
    select g.id, g.codigo, g.formato, g.fecha_fin, c.nombre
      from inscripciones i join grupos g on g.id = i.grupo_id join cursos c on c.id = g.curso_id
     where i.estudiante_id = auth.uid() and i.estado = 'activa'),
  contrato as (
    select k.id, k.aceptado_en from contrataciones t join contratos k on k.contratacion_id = t.id
     where t.estudiante_id = auth.uid() and t.estado <> 'cancelada'
     order by t.fecha_inicio desc limit 1)
  select json_build_object(
    'nombre', (select coalesce(nullif(trim(nombre_preferido), ''), split_part(coalesce(nombre_completo, ''), ' ', 1)) from yo),
    'perfil', (select coalesce(array_length(regexp_split_to_array(trim(coalesce(nombre_completo, '')), '\s+'), 1), 0) >= 2
                      and length(regexp_replace(coalesce(telefono, ''), '\D', '', 'g')) >= 8 from yo),
    'grupos_sin_acuerdo', coalesce((select json_agg(json_build_object('id', g.id, 'nombre', g.nombre))
        from grupos_mios g where g.formato <> 'individual' and (g.fecha_fin is null or g.fecha_fin >= hoy_mexico())
         and not exists (select 1 from consentimientos s where s.estudiante_id = auth.uid() and s.tipo = 'acuerdo_grupo' and s.grupo_id = g.id)), '[]'::json),
    'contrato_pendiente', exists (select 1 from contrato where aceptado_en is null),
    'reglamento', exists (select 1 from consentimientos where estudiante_id = auth.uid() and tipo = 'reglamento')
                  or exists (select 1 from contrataciones t join contratos k on k.contratacion_id = t.id
                              where t.estudiante_id = auth.uid() and k.reglamento_aceptado_en is not null),
    'imagen', exists (select 1 from consentimientos where estudiante_id = auth.uid() and tipo = 'imagen')
  );
$$;

notify pgrst, 'reload schema';
