-- ===========================================================================
-- RECORRIDO DE INSCRIPCIÓN HOMOLOGADO (diciembre de 2026)
-- ===========================================================================
-- Todo estudiante, en cualquier modalidad, recorre los mismos pasos:
--   inscripción única → cuenta → borrador de propuesta → Miguel lo valida →
--   correo → acepta → reglamento → acuerdo → primera clase.
--
-- Este guion añade lo que faltaba para que eso ocurra solo:
--   1. ajustes_plataforma: tarifas por formato y los interruptores de los
--      correos automáticos. Los que salen a alumnos empiezan APAGADOS: van a
--      nombre de Miguel y se encienden solo cuando él lo dice.
--   2. Propuestas en «borrador»: se arman solas con lo que la persona puso en
--      el formulario y nadie las ve hasta que Miguel pulsa Validar.
--   3. validar_propuesta(): la publica y, si el interruptor está encendido,
--      crea el aviso que le llega por correo a la persona.
--   4. pendientes_plataforma(): todo lo que sigue abierto, para el resumen
--      diario que le llega a Miguel (función recordatorios).
--
-- CÓMO USAR: Supabase → SQL Editor → New query → pegar → Run.
--   https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- Es seguro repetirlo.
-- ===========================================================================

-- 1 · Ajustes ----------------------------------------------------------------
create table if not exists public.ajustes_plataforma (
  clave          text primary key,
  valor          jsonb not null,
  nota           text,
  actualizado_en timestamptz not null default now()
);
alter table public.ajustes_plataforma enable row level security;

drop policy if exists "ajustes: solo el docente" on public.ajustes_plataforma;
create policy "ajustes: solo el docente" on public.ajustes_plataforma
  for all to authenticated using (public.es_docente()) with check (public.es_docente());

insert into public.ajustes_plataforma (clave, valor, nota) values
  ('tarifas_hora', '{"particular":350,"semigrupal":null,"grupal":null,"moneda":"MXN"}',
   'Tarifa por hora y por persona que usa el borrador automático. null = todavía sin definir: el borrador usa la de particular y lo avisa.'),
  ('horas_regalo_paquete', '2',
   'Horas de cortesía que se suman a un paquete de 10 horas o más, como en las propuestas hechas a mano.'),
  ('correo_propuesta_al_validar', 'false',
   'Al validar una propuesta, mandar el correo a la persona. Apagado hasta que Miguel diga que sí.'),
  ('recordatorios_alumnos', 'false',
   'Recordatorios semanales a los alumnos de lo que les falta. Apagado hasta que Miguel diga que sí.'),
  ('recordatorios_docente', 'true',
   'Resumen diario a Miguel con todo lo pendiente.')
on conflict (clave) do nothing;

create or replace function public.ajuste(p_clave text)
returns jsonb language sql stable security definer set search_path = public as $$
  select valor from ajustes_plataforma where clave = p_clave;
$$;
revoke all on function public.ajuste(text) from public, anon, authenticated;


-- 2 · Propuestas en borrador ---------------------------------------------------
alter table public.propuestas
  add column if not exists origen       text not null default 'manual',
  add column if not exists prospecto_id uuid references public.prospectos(id) on delete set null,
  add column if not exists validada_en  timestamptz,
  add column if not exists nota_docente text;   -- lo que Miguel debe revisar antes de validar

alter table public.propuestas drop constraint if exists propuestas_estado_check;
alter table public.propuestas add constraint propuestas_estado_check
  check (estado in ('borrador','enviada','aceptada','descartada'));

-- Un borrador no lo ve la persona: solo el docente.
drop policy if exists "propuestas: cada quien ve la suya" on public.propuestas;
create policy "propuestas: cada quien ve la suya"
  on public.propuestas for select to authenticated
  using ((estudiante_id = auth.uid() and estado <> 'borrador') or public.es_docente());

-- «17:00» → «5:00 pm»; un rango en la misma mitad del día no repite el pm.
create or replace function public.rango_horas(p_desde time, p_hasta time)
returns text language sql immutable as $$
  select case
    when (extract(hour from p_desde) >= 12) = (extract(hour from p_hasta) >= 12)
      then to_char(p_desde, 'FMHH12:MI') || ' – ' || to_char(p_hasta, 'FMHH12:MI')
           || case when extract(hour from p_hasta) >= 12 then ' pm' else ' am' end
    else to_char(p_desde, 'FMHH12:MI') || case when extract(hour from p_desde) >= 12 then ' pm' else ' am' end
         || ' – ' || to_char(p_hasta, 'FMHH12:MI') || case when extract(hour from p_hasta) >= 12 then ' pm' else ' am' end
  end;
$$;

create or replace function public.generar_propuesta_borrador(p_prospecto uuid)
returns uuid language plpgsql security definer set search_path = public as $$
declare
  p          record;
  r          jsonb;
  v_est      uuid;
  v_becado   boolean;
  v_formato  text;
  v_lugar    text;
  v_tarifas  jsonb := coalesce(public.ajuste('tarifas_hora'), '{}'::jsonb);
  v_tarifa   numeric;
  v_nota     text[] := '{}';
  v_paquete  numeric;
  v_regalo   numeric;
  v_conf     jsonb := '[]'::jsonb;
  v_minutos  int;
  v_dia      record;
  v_desde    time;
  v_hasta    time;
  v_inicio   date;
  v_horario  jsonb;
  v_id       uuid;
begin
  select * into p from prospectos where id = p_prospecto;
  if not found or p.origen <> 'inscripcion' or coalesce(p.email, '') = '' then return null; end if;
  r := coalesce(p.respuestas, '{}'::jsonb);

  select u.id into v_est from auth.users u where lower(u.email) = lower(p.email) limit 1;
  if v_est is null then return null; end if;

  -- Una sola propuesta viva por persona; al becado no se le hace propuesta.
  if exists (select 1 from propuestas where estudiante_id = v_est and estado <> 'descartada') then return null; end if;
  select coalesce(becado, false) into v_becado from profiles where id = v_est;
  if v_becado then return null; end if;

  v_formato := lower(coalesce(nullif(r->>'formato', ''), 'particular'));
  if v_formato not in ('particular','semigrupal','grupal') then v_formato := 'particular'; end if;
  v_lugar := lower(coalesce(nullif(r->>'lugar', ''), 'en_linea'));

  v_tarifa := nullif(v_tarifas->>v_formato, '')::numeric;
  if v_tarifa is null then
    v_tarifa := coalesce(nullif(v_tarifas->>'particular', '')::numeric, 350);
    if v_formato <> 'particular' then
      v_nota := v_nota || ('Falta la tarifa de ' || v_formato || ': puse la de particular.');
    end if;
  end if;

  v_paquete := nullif(regexp_replace(coalesce(r->>'horas', ''), '[^0-9.]', '', 'g'), '')::numeric;
  if v_paquete is null or v_paquete <= 0 then
    v_paquete := 10;
    v_nota := v_nota || 'No eligió paquete: puse 10 horas.'::text;
  end if;
  v_regalo := case when v_paquete >= 10 then coalesce((public.ajuste('horas_regalo_paquete'))::text::numeric, 2) else 0 end;

  -- Los horarios arrancan de lo que pidió: Miguel los corrige, no los reescribe.
  for v_dia in select * from (values (1,'lun','Lunes'),(2,'mar','Martes'),(3,'mie','Miércoles'),
                                    (4,'jue','Jueves'),(5,'vie','Viernes'),(6,'sab','Sábado'),(7,'dom','Domingo')) d(n, k, nombre)
               order by n loop
    begin
      v_desde := nullif(r->'horario'->v_dia.k->>'desde', '')::time;
      v_hasta := nullif(r->'horario'->v_dia.k->>'hasta', '')::time;
    exception when others then v_desde := null; v_hasta := null;
    end;
    if v_desde is not null and v_hasta is not null and v_hasta > v_desde then
      v_conf := v_conf || jsonb_build_object('dia', v_dia.nombre, 'hora', public.rango_horas(v_desde, v_hasta));
      if v_minutos is null then v_minutos := (extract(epoch from (v_hasta - v_desde)) / 60)::int; end if;
    end if;
  end loop;
  if jsonb_array_length(v_conf) = 0 then
    v_nota := v_nota || 'No marcó horarios: hay que ponerlos antes de validar.'::text;
  end if;
  v_minutos := least(greatest(coalesce(v_minutos, 60), 30), 240);

  begin v_inicio := nullif(r->>'desde_cuando', '')::date; exception when others then v_inicio := null; end;
  v_horario := jsonb_build_object('confirmados', v_conf, 'alternativas', '[]'::jsonb, 'tentativo', true,
                                  'modalidad', jsonb_build_object('formato', v_formato, 'lugar', v_lugar));
  if v_inicio is not null and v_inicio >= hoy_mexico() then
    v_horario := v_horario || jsonb_build_object('inicio', 'Podemos empezar a partir del ' || fecha_larga(v_inicio, false) || '.');
  else
    v_horario := v_horario || jsonb_build_object('inicio', 'Dime qué día te conviene y empezamos.');
  end if;

  insert into propuestas (estudiante_id, mensaje, horario, duracion_minutos, tarifa, moneda, horas_paquete,
                          horas_regalo, incluye, nota_incluye, compromiso, estado, origen, prospecto_id, nota_docente)
  values (v_est,
    'Qué alegría que hayas decidido aprender francés. Esta propuesta reúne tu horario, lo que incluye tu plan y la inversión. Revísala con calma y, si te parece bien, deja tu horario asegurado con un solo clic.',
    v_horario, v_minutos, v_tarifa, coalesce(v_tarifas->>'moneda', 'MXN'), v_paquete, v_regalo,
    jsonb_build_array(
      'El Módulo 1 de fonética, ya abierto en tu espacio: vocales, vocales compuestas, nasales, sonidos que silban y sonidos que vibran.',
      'Acceso a la plataforma y a todo el material digital, sin ningún costo.',
      'Seguimiento cercano y personalizado desde la primera clase.'),
    'El libro físico, si tu nivel lo pide, es opcional y tiene un costo aparte.',
    'Cada clase parte de lo que necesitas. Tu espacio en la plataforma crece con el trabajo que hagamos juntos, y me comprometo a acompañarte de cerca desde la primera sesión.',
    'borrador', 'automatica', p.id,
    nullif(array_to_string(v_nota, ' '), ''))
  returning id into v_id;
  return v_id;
end $$;
-- Solo la llaman los disparadores de abajo; nadie la llama desde una página.
revoke all on function public.generar_propuesta_borrador(uuid) from public, anon, authenticated;

-- El formulario guarda la solicitud y después crea la cuenta, así que el
-- borrador se intenta en los dos momentos. Nunca puede tumbar una
-- inscripción: cualquier error se traga.
create or replace function public.tr_prospecto_propuesta()
returns trigger language plpgsql security definer set search_path = public as $$
begin
  begin perform public.generar_propuesta_borrador(new.id); exception when others then null; end;
  return new;
end $$;
drop trigger if exists trg_prospecto_propuesta on public.prospectos;
create trigger trg_prospecto_propuesta after insert on public.prospectos
  for each row when (new.origen = 'inscripcion') execute function public.tr_prospecto_propuesta();

create or replace function public.tr_perfil_propuesta()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_email text; r record;
begin
  begin
    select email into v_email from auth.users where id = new.id;
    for r in select id from prospectos where lower(email) = lower(v_email) and origen = 'inscripcion'
             order by creado_en desc limit 1 loop
      perform public.generar_propuesta_borrador(r.id);
    end loop;
  exception when others then null;
  end;
  return new;
end $$;
drop trigger if exists trg_perfil_propuesta on public.profiles;
create trigger trg_perfil_propuesta after insert on public.profiles
  for each row when (new.role = 'estudiante') execute function public.tr_perfil_propuesta();


-- 3 · Validar ------------------------------------------------------------------
create or replace function public.validar_propuesta(p_propuesta uuid)
returns json language plpgsql security definer set search_path = public as $$
declare v_est uuid; v_estado text; v_correo boolean := coalesce((public.ajuste('correo_propuesta_al_validar'))::text::boolean, false);
begin
  if not public.es_docente() then raise exception 'Solo el docente valida propuestas.'; end if;
  select estudiante_id, estado into v_est, v_estado from propuestas where id = p_propuesta;
  if v_est is null then raise exception 'Esa propuesta no existe.'; end if;
  if v_estado <> 'borrador' then return json_build_object('ya_estaba', v_estado); end if;

  update propuestas set estado = 'enviada', validada_en = now(), creado_en = now() where id = p_propuesta;

  if v_correo then
    insert into avisos (estudiante_id, titulo, mensaje, tipo, desde)
    values (v_est, 'Tu propuesta está lista',
      'Ya preparé tu propuesta de aprendizaje: tu horario, lo que incluye tu plan y las formas de pago. '
      || 'Revísala con calma y, si todo te parece bien, la confirmas con un clic: '
      || 'https://migueltillero-ship-it.github.io/MiguelTillero/propuesta.html',
      'importante', hoy_mexico());
  end if;
  return json_build_object('validada', true, 'correo', v_correo);
end $$;
revoke all on function public.validar_propuesta(uuid) from public, anon;
grant execute on function public.validar_propuesta(uuid) to authenticated;


-- 4 · Lo que sigue pendiente -----------------------------------------------------
-- Una fila por cosa abierta. «para» dice a quién se le recuerda: 'docente'
-- (solo el resumen de Miguel) o 'ambos' (también al alumno, si se enciende).
create or replace function public.pendientes_plataforma()
returns table (estudiante_id uuid, nombre text, tema text, detalle text, desde timestamptz, para text, enlace text)
language sql stable security definer set search_path = public as $$
  with sitio as (select 'https://migueltillero-ship-it.github.io/MiguelTillero/'::text u),
  activos as (
    select pr.id, coalesce(nullif(trim(pr.nombre_preferido), ''), pr.nombre_completo) nombre, pr.nombre_completo, pr.telefono,
           coalesce(pr.becado, false) becado
      from profiles pr
     where pr.role = 'estudiante'
       and (exists (select 1 from inscripciones i where i.estudiante_id = pr.id and i.estado = 'activa')
            or exists (select 1 from contrataciones t where t.estudiante_id = pr.id and t.estado in ('propuesta','aceptada','en_curso')))
  )
  -- Borradores sin validar (de cualquiera, aunque todavía no sea alumno activo).
  select pp.estudiante_id, pr.nombre_completo, 'propuesta_borrador',
         'Tiene un borrador de propuesta listo para revisar y validar' || coalesce(' (' || pp.nota_docente || ')', '') || '.',
         pp.creado_en, 'docente', (select u from sitio) || 'admin.html'
    from propuestas pp join profiles pr on pr.id = pp.estudiante_id
   where pp.estado = 'borrador' and pp.creado_en < now() - interval '1 day'
  union all
  select pp.estudiante_id, pr.nombre_completo, 'propuesta_sin_abrir', 'No ha abierto su propuesta.',
         coalesce(pp.validada_en, pp.creado_en), 'ambos', (select u from sitio) || 'propuesta.html'
    from propuestas pp join profiles pr on pr.id = pp.estudiante_id
   where pp.estado = 'enviada' and pp.visto_en is null and coalesce(pp.validada_en, pp.creado_en) < now() - interval '3 days'
  union all
  select pp.estudiante_id, pr.nombre_completo, 'propuesta_sin_respuesta', 'Abrió su propuesta y todavía no la confirma.',
         pp.visto_en, 'ambos', (select u from sitio) || 'propuesta.html'
    from propuestas pp join profiles pr on pr.id = pp.estudiante_id
   where pp.estado = 'enviada' and pp.visto_en < now() - interval '5 days'
     and not exists (select 1 from propuesta_respuestas x where x.propuesta_id = pp.id)
  union all
  select t.estudiante_id, a.nombre_completo, 'acuerdo_sin_firmar', 'No ha aceptado su acuerdo de aprendizaje ' || k.numero || '.',
         k.creado_en, 'ambos', (select u from sitio) || 'contrato.html'
    from contrataciones t join contratos k on k.contratacion_id = t.id join activos a on a.id = t.estudiante_id
   where t.estado <> 'cancelada' and k.aceptado_en is null and k.creado_en < now() - interval '3 days'
     and k.id = (select k2.id from contratos k2 join contrataciones t2 on t2.id = k2.contratacion_id
                  where t2.estudiante_id = t.estudiante_id and t2.estado <> 'cancelada'
                  order by t2.fecha_inicio desc, k2.creado_en desc limit 1)
  union all
  select a.id, a.nombre_completo, 'reglamento', 'No ha confirmado la lectura del reglamento.', null, 'ambos',
         (select u from sitio) || 'reglamento-ilustrado.html'
    from activos a
   where not exists (select 1 from consentimientos s where s.estudiante_id = a.id and s.tipo = 'reglamento')
     and not exists (select 1 from contrataciones t join contratos k on k.contratacion_id = t.id
                      where t.estudiante_id = a.id and k.reglamento_aceptado_en is not null)
  union all
  select a.id, a.nombre_completo, 'imagen', 'No ha respondido sobre el uso de su imagen en las grabaciones.', null, 'ambos',
         (select u from sitio) || 'reglamento-ilustrado.html'
    from activos a
   where not exists (select 1 from consentimientos s where s.estudiante_id = a.id and s.tipo = 'imagen')
  union all
  select a.id, a.nombre_completo, 'perfil', 'Le falta su nombre completo o su teléfono en el perfil.', null, 'ambos',
         (select u from sitio) || 'mi-espacio.html'
    from activos a
   where coalesce(array_length(regexp_split_to_array(trim(coalesce(a.nombre_completo, '')), '\s+'), 1), 0) < 2
      or length(regexp_replace(coalesce(a.telefono, ''), '\D', '', 'g')) < 8
  union all
  -- El pago solo se le recuerda a Miguel: al alumno nunca se le escribe por eso.
  select t.estudiante_id, a.nombre_completo, 'sin_comprobante',
         'Sin comprobante de pago desde que empezó (' || to_char(t.fecha_inicio, 'DD/MM') || ').',
         t.fecha_inicio::timestamptz, 'docente', (select u from sitio) || 'admin.html'
    from contrataciones t join activos a on a.id = t.estudiante_id
   where t.estado in ('aceptada','en_curso') and t.importe_total > 0 and not a.becado
     and t.fecha_inicio <= hoy_mexico() - 7
     and not exists (select 1 from comprobantes_pago c where c.contratacion_id = t.id and c.estado <> 'rechazado');
$$;
revoke all on function public.pendientes_plataforma() from public, anon, authenticated;
-- Solo la llama la función «recordatorios» con la clave de servicio.

-- Lo que ya se mandó, para no repetir: un resumen por día a Miguel y un
-- recordatorio por tema y por semana a cada alumno.
create table if not exists public.recordatorios_envios (
  id            uuid primary key default gen_random_uuid(),
  destino       text not null check (destino in ('docente','alumno')),
  estudiante_id uuid references public.profiles(id) on delete cascade,
  tema          text not null,
  enviado_en    timestamptz not null default now()
);
alter table public.recordatorios_envios enable row level security;
drop policy if exists "recordatorios: el docente los ve" on public.recordatorios_envios;
create policy "recordatorios: el docente los ve" on public.recordatorios_envios
  for select to authenticated using (public.es_docente());
create index if not exists idx_recordatorios_envios on public.recordatorios_envios(destino, tema, enviado_en desc);

-- 5 · A quién no escribirle por pendientes (dic 2026) ----------------------------
-- Lista de estudiante_id que la función «recordatorios» salta al avisar a
-- alumnos. Miguel la llena: por ejemplo, quien solo participa en el club.
insert into public.ajustes_plataforma (clave, valor, nota) values
  ('recordatorios_alumnos_excluir', '[]',
   'Estudiantes a quienes no se les mandan recordatorios de pendientes, a pedido de Miguel.')
on conflict (clave) do nothing;
