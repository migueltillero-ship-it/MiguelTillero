-- ===========================================================================
-- ACUERDOS DE GRUPO Y CONSENTIMIENTOS (diciembre de 2026)
-- ===========================================================================
-- Hasta ahora solo las clases particulares tenían acuerdo que firmar
-- (contrataciones + contratos + aceptar_contrato). Los alumnos de grupo no
-- firmaban nada, y nadie autorizaba el uso de su imagen en grabaciones.
--
-- Cada aceptación es un acto separado, con su propio registro (fecha, nombre
-- escrito, dispositivo y versión del texto):
--   · acuerdo_grupo : el acuerdo de su grupo (acuerdo-grupo.html)
--   · reglamento    : la lectura del reglamento
--   · imagen        : la autorización de uso de imagen y grabaciones de clase
-- Los particulares siguen firmando su acuerdo en contrato.html; ahí se suman
-- el reglamento y la imagen como actos aparte en esta misma tabla.
--
-- El alumno nunca escribe directamente: registrar_consentimiento() comprueba
-- que el registro sea suyo. mis_pendientes_firma() le dice qué le falta.
--
-- CÓMO USAR: https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- Es seguro repetirlo.
-- ===========================================================================

create table if not exists public.consentimientos (
  id            uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  tipo          text not null check (tipo in ('acuerdo_grupo','reglamento','imagen')),
  grupo_id      uuid references public.grupos(id) on delete set null,
  version       text not null default 'vigente',
  nombre        text,
  agente        text,
  aceptado_en   timestamptz not null default now()
);
create unique index if not exists consentimientos_unico
  on public.consentimientos (estudiante_id, tipo, coalesce(grupo_id, '00000000-0000-0000-0000-000000000000'::uuid), version);

alter table public.consentimientos enable row level security;
drop policy if exists "consentimientos: cada quien ve los suyos" on public.consentimientos;
create policy "consentimientos: cada quien ve los suyos" on public.consentimientos
  for select to authenticated using (estudiante_id = auth.uid() or public.es_docente() or public.es_admin());

create or replace function public.registrar_consentimiento(
  p_tipo text, p_version text default 'vigente', p_nombre text default null,
  p_grupo uuid default null, p_agente text default null)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null then raise exception 'Hace falta iniciar sesión.'; end if;
  if p_tipo not in ('acuerdo_grupo','reglamento','imagen') then raise exception 'Tipo no válido.'; end if;
  if p_tipo = 'acuerdo_grupo' and (p_grupo is null or not exists (
       select 1 from inscripciones where grupo_id = p_grupo and estudiante_id = auth.uid() and estado = 'activa')) then
    raise exception 'Solo puedes aceptar el acuerdo de un grupo en el que estás inscrito.';
  end if;
  if p_tipo = 'acuerdo_grupo' and coalesce(trim(p_nombre), '') = '' then
    raise exception 'Escribe tu nombre completo para firmar.';
  end if;
  insert into consentimientos (estudiante_id, tipo, grupo_id, version, nombre, agente)
  values (auth.uid(), p_tipo, p_grupo, coalesce(p_version, 'vigente'), nullif(trim(p_nombre), ''), left(p_agente, 300))
  on conflict do nothing;
end $$;
revoke all on function public.registrar_consentimiento(text, text, text, uuid, text) from public, anon;
grant execute on function public.registrar_consentimiento(text, text, text, uuid, text) to authenticated;

-- Lo que le falta al alumno que ha iniciado sesión, para el aviso de bienvenida.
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
    'nombre', (select split_part(coalesce(nombre_completo, ''), ' ', 1) from yo),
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
revoke all on function public.mis_pendientes_firma() from public, anon;
grant execute on function public.mis_pendientes_firma() to authenticated;

notify pgrst, 'reload schema';
