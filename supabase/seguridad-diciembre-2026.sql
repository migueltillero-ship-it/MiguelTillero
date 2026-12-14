-- ===========================================================================
-- SEGURIDAD · correcciones de la auditoría de diciembre de 2026
-- ---------------------------------------------------------------------------
-- Cada punto se comprobó contra la base real antes de escribirlo: no son
-- suposiciones sacadas de los .sql antiguos. Solo se CIERRAN accesos; no se
-- toca ningún dato (ni notas, ni pagos, ni inscripciones existentes).
-- Se puede ejecutar más de una vez sin efectos raros.
-- ===========================================================================

-- 1 · Funciones de administración que cualquiera podía ejecutar, incluso sin
--     cuenta: crear avisos en el panel de cualquier alumno (y borrar los
--     tuyos con el mismo título), anotarse como representante de cualquier
--     menor, crear cursos particulares o forzar emparejamientos.
--     Ninguna página las llama: solo se usan desde el SQL Editor (que entra
--     como postgres y no necesita estos permisos) y desde otras funciones
--     internas que ya corren con permisos propios (security definer).
revoke all on function public.anotar_representante(text, text, text)             from public, anon, authenticated;
revoke all on function public.crear_aviso(text, text, text, text, date, date)   from public, anon, authenticated;
revoke all on function public.crear_curso_particular(uuid)                       from public, anon, authenticated;
revoke all on function public.emparejar_representante(uuid)                      from public, anon, authenticated;
revoke all on function public.emparejar_estudiante(uuid)                         from public, anon, authenticated;

-- 2 · Inscripciones: un alumno con cuenta podía darse de alta él mismo, en
--     estado «activa», en cualquier grupo (y ver así su Zoom, su WhatsApp y
--     sus grabaciones). La inscripción ya la crea sola la función del alta
--     (handle_new_user), en estado «pendiente» y solo si el grupo está
--     abierto, así que esta política no la usa nadie de buena fe.
drop policy if exists "inscripciones: estudiante se autoinscribe" on public.inscripciones;

-- 3 · Vistas que saltaban la seguridad de sus tablas: sin cuenta se veían
--     los prospectos pendientes (nombres y datos de contacto) y los saldos
--     de los contratos. Pasan a respetar los permisos de quien consulta, y se
--     retiran del acceso público. Ninguna página las usa.
alter view public.v_prospectos_pendientes set (security_invoker = true);
alter view public.v_contrataciones_pago   set (security_invoker = true);
alter view public.v_contrataciones_saldo  set (security_invoker = true);
revoke all on public.v_prospectos_pendientes, public.v_contrataciones_pago, public.v_contrataciones_saldo from anon, public;
--     v_grupos_disponibles (la usa el formulario de inscripción), el
--     catálogo de ejercicios y el próximo evento público se dejan como están:
--     son información pensada para mostrarse.

-- 4 · Deberes en el almacén: al «cambiar» un archivo propio, faltaba
--     comprobar que el resultado siguiera en la carpeta del propio alumno.
drop policy if exists "deberes: el alumno cambia lo suyo" on storage.objects;
create policy "deberes: el alumno cambia lo suyo" on storage.objects
  for update to authenticated
  using      (bucket_id = 'deberes' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'deberes' and (storage.foldername(name))[1] = auth.uid()::text);

-- 5 · El correo del representante: el alumno podía cambiarlo él mismo y,
--     cuando alguien se registrara con ese correo, quedaría enlazado como
--     su familia. Ninguna página lo permite editar; ahora tampoco la base.
--     Lo cambian el docente o el administrador (o tú desde el SQL Editor).
create or replace function public.proteger_rol()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'No puedes cambiar tu propio rol';
  end if;
  if auth.uid() is not null and not (public.es_admin() or public.es_docente())
     and (new.representante_email      is distinct from old.representante_email
       or new.representante_parentesco is distinct from old.representante_parentesco) then
    raise exception 'El correo de tu representante lo cambia tu profesor';
  end if;
  return new;
end;
$$;

-- 14/12/2026 · El alumno puede AÑADIR a su representante desde su espacio
-- (estudiantes/mon-espace.html, paso «Completa tu perfil») cuando todavía no
-- tiene uno. Cambiar o quitar uno ya puesto sigue siendo cosa del profesor,
-- para que un menor no pueda desvincular a su familia.
create or replace function public.proteger_rol()
returns trigger language plpgsql security definer set search_path to 'public' as $f$
begin
  if new.role is distinct from old.role and auth.uid() is not null then
    raise exception 'No puedes cambiar tu propio rol';
  end if;
  if auth.uid() is not null and not (public.es_admin() or public.es_docente())
     and ((old.representante_email is not null and new.representante_email is distinct from old.representante_email)
       or (old.representante_parentesco is not null and new.representante_parentesco is distinct from old.representante_parentesco)) then
    raise exception 'El correo de tu representante lo cambia tu profesor';
  end if;
  return new;
end $f$;
