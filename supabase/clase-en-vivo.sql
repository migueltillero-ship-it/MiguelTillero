-- ===========================================================================
-- CLASE EN VIVO: lluvia de ideas, presentación que se sigue y mis informes
-- ===========================================================================
-- Ya aplicado en el proyecto el 7 de diciembre de 2026; se guarda aquí para
-- que el esquema quede en el repositorio. Es seguro repetirlo.
--
-- 1. lluvia_ideas + muro_lluvia(): los alumnos escriben ideas desde el atelier
--    y todo el grupo las ve en vivo, con el nombre de pila (nunca el correo).
-- 2. presentacion_estado: el profesor abre la presentación con ?presenter y
--    los alumnos, con ?suivre, ven la misma diapositiva.
-- 3. mis_boletines(): el panel del alumno (y el de su familia) enlaza el
--    informe de cada ciclo, sin depender de que se lo reenvíen.
-- ===========================================================================

create table if not exists public.lluvia_ideas (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  pregunta text not null,
  estudiante_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  texto text not null check (char_length(texto) between 2 and 280),
  creado_en timestamptz not null default now());
alter table public.lluvia_ideas enable row level security;
drop policy if exists "lluvia: el grupo la ve" on public.lluvia_ideas;
create policy "lluvia: el grupo la ve" on public.lluvia_ideas for select
  using (esta_inscrito_en_grupo(grupo_id) or es_admin() or es_docente_del_grupo(grupo_id));
drop policy if exists "lluvia: el alumno escribe la suya" on public.lluvia_ideas;
create policy "lluvia: el alumno escribe la suya" on public.lluvia_ideas for insert
  with check (estudiante_id = auth.uid() and (esta_inscrito_en_grupo(grupo_id) or es_docente_del_grupo(grupo_id)));
drop policy if exists "lluvia: cada uno borra la suya" on public.lluvia_ideas;
create policy "lluvia: cada uno borra la suya" on public.lluvia_ideas for delete
  using (estudiante_id = auth.uid() or es_admin() or es_docente_del_grupo(grupo_id));

create or replace function public.muro_lluvia(p_grupo uuid, p_pregunta text)
returns table(id uuid, nombre text, texto text, creado_en timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, split_part(coalesce(p.nombre_completo,'?'),' ',1), l.texto, l.creado_en
  from lluvia_ideas l left join profiles p on p.id = l.estudiante_id
  where l.grupo_id = p_grupo and l.pregunta = p_pregunta
    and (esta_inscrito_en_grupo(p_grupo) or es_admin() or es_docente_del_grupo(p_grupo))
  order by l.creado_en;
$$;
revoke all on function public.muro_lluvia(uuid,text) from public;
grant execute on function public.muro_lluvia(uuid,text) to authenticated;

create table if not exists public.presentacion_estado (
  clave text primary key,
  diapositiva integer not null default 0,
  paso integer not null default 0,
  actualizado_en timestamptz not null default now());
alter table public.presentacion_estado enable row level security;
drop policy if exists "presentacion: cualquiera con cuenta la sigue" on public.presentacion_estado;
create policy "presentacion: cualquiera con cuenta la sigue" on public.presentacion_estado for select to authenticated using (true);
drop policy if exists "presentacion: el docente la mueve" on public.presentacion_estado;
create policy "presentacion: el docente la mueve" on public.presentacion_estado for all to authenticated
  using (es_admin() or exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('docente','admin')))
  with check (es_admin() or exists (select 1 from profiles p where p.id = auth.uid() and p.role in ('docente','admin')));
insert into presentacion_estado (clave) values ('b2-tellement-genre-2') on conflict do nothing;

create or replace function public.mis_boletines()
returns table(token uuid, alumno text, grupo text, creado_en timestamptz)
language sql stable security definer set search_path = public as $$
  select b.token, b.alumno, b.grupo, b.creado_en from boletines b
  where (b.estudiante_id = auth.uid()
     or b.estudiante_id in (select t.estudiante_id from tutorias t where t.representante_id = auth.uid()))
    and exists (select 1 from boletin_notas n where n.boletin_id = b.id and n.nota is not null)
  order by b.creado_en desc;
$$;
revoke all on function public.mis_boletines() from public;
grant execute on function public.mis_boletines() to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Evaluaciones del ciclo: autoevaluación, coevaluación y evaluación del
--    profesor. Cada alumno ve solo las suyas; el docente, todas. La de un
--    compañero nunca la ve el compañero evaluado.
-- ---------------------------------------------------------------------------
create table if not exists public.evaluaciones_ciclo (
  id uuid primary key default gen_random_uuid(),
  grupo_id uuid not null references public.grupos(id) on delete cascade,
  ciclo text not null,
  autor_id uuid not null references public.profiles(id) on delete cascade,
  tipo text not null check (tipo in ('auto','co','docente')),
  sobre_id uuid references public.profiles(id) on delete cascade,
  respuestas jsonb not null default '{}'::jsonb,
  creado_en timestamptz not null default now(),
  actualizado_en timestamptz not null default now());
create unique index if not exists evaluaciones_ciclo_unica on public.evaluaciones_ciclo (autor_id, ciclo, tipo, coalesce(sobre_id, '00000000-0000-0000-0000-000000000000'::uuid));
alter table public.evaluaciones_ciclo enable row level security;
drop policy if exists "evaluaciones: cada uno ve las suyas, el docente todas" on public.evaluaciones_ciclo;
create policy "evaluaciones: cada uno ve las suyas, el docente todas" on public.evaluaciones_ciclo for select
  using (autor_id = auth.uid() or es_admin() or es_docente_del_grupo(grupo_id));

create or replace function public.guardar_evaluacion_ciclo(p_grupo uuid, p_ciclo text, p_tipo text, p_sobre uuid, p_respuestas jsonb)
returns void language plpgsql security definer set search_path = public as $$
begin
  if auth.uid() is null or not esta_inscrito_en_grupo(p_grupo) then raise exception 'No inscrito en este grupo'; end if;
  if p_tipo = 'co' and (p_sobre is null or p_sobre = auth.uid()
     or not exists (select 1 from inscripciones i where i.grupo_id = p_grupo and i.estudiante_id = p_sobre)) then
    raise exception 'Compañero no válido'; end if;
  insert into evaluaciones_ciclo (grupo_id, ciclo, autor_id, tipo, sobre_id, respuestas)
  values (p_grupo, p_ciclo, auth.uid(), p_tipo, case when p_tipo = 'co' then p_sobre end, p_respuestas)
  on conflict (autor_id, ciclo, tipo, coalesce(sobre_id, '00000000-0000-0000-0000-000000000000'::uuid))
  do update set respuestas = excluded.respuestas, actualizado_en = now();
end $$;
revoke all on function public.guardar_evaluacion_ciclo(uuid,text,text,uuid,jsonb) from public;
grant execute on function public.guardar_evaluacion_ciclo(uuid,text,text,uuid,jsonb) to authenticated;

create or replace function public.companeros_grupo(p_grupo uuid)
returns table(id uuid, nombre text) language sql stable security definer set search_path = public as $$
  select p.id, split_part(initcap(lower(p.nombre_completo)), ' ', 1)
  from inscripciones i join profiles p on p.id = i.estudiante_id
  where i.grupo_id = p_grupo and i.estado = 'activa' and p.id <> auth.uid() and esta_inscrito_en_grupo(p_grupo)
  order by 2;
$$;
revoke all on function public.companeros_grupo(uuid) from public;
grant execute on function public.companeros_grupo(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 5. Clase invertida: cada sesión guarda sus recursos (objetivos, antes de la
--    clase, teoría, en clase, después, autoevaluación) y estudiantes/seance.html
--    los dibuja. La autoevaluación de cada sesión se guarda por alumno.
--    Las preguntas y las tutorías llegan como solicitudes_ayuda.
-- ---------------------------------------------------------------------------
alter table public.sesiones add column if not exists recursos jsonb;
create table if not exists public.autoevaluacion_sesion (
  sesion_id uuid not null references public.sesiones(id) on delete cascade,
  estudiante_id uuid not null default auth.uid() references public.profiles(id) on delete cascade,
  respuestas jsonb not null default '{}'::jsonb,
  actualizado_en timestamptz not null default now(),
  primary key (sesion_id, estudiante_id));
alter table public.autoevaluacion_sesion enable row level security;
drop policy if exists "autoeval sesion: cada uno la suya" on public.autoevaluacion_sesion;
create policy "autoeval sesion: cada uno la suya" on public.autoevaluacion_sesion for all to authenticated
  using (estudiante_id = auth.uid() or public.es_docente() or public.es_admin())
  with check (estudiante_id = auth.uid());
grant select, insert, update on public.autoevaluacion_sesion to authenticated;

-- ---------------------------------------------------------------------------
-- 6. Supabase da EXECUTE a «anon» en las funciones nuevas: se retira en las
--    que solo tienen sentido con sesión (por dentro ya filtran por auth.uid()).
--    ver_boletin sigue abierta a propósito: es la que abre el informe por enlace.
-- ---------------------------------------------------------------------------
revoke execute on function public.muro_lluvia(uuid,text) from anon;
revoke execute on function public.companeros_grupo(uuid) from anon;
revoke execute on function public.guardar_evaluacion_ciclo(uuid,text,text,uuid,jsonb) from anon;
revoke execute on function public.mis_boletines() from anon;
