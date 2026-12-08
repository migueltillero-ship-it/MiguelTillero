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
  where b.estudiante_id = auth.uid()
     or b.estudiante_id in (select t.estudiante_id from tutorias t where t.representante_id = auth.uid())
  order by b.creado_en desc;
$$;
revoke all on function public.mis_boletines() from public;
grant execute on function public.mis_boletines() to authenticated;
