-- ===========================================================================
-- AVISOS TAMBIÉN POR CORREO
-- ===========================================================================
-- Cada aviso nuevo de la tabla `avisos` sale además por correo al alumno,
-- con la plantilla «Avisos a alumnos» de EmailJS. Lo manda la función
-- `avisos-correo` (supabase/functions/avisos-correo/index.ts), a la que este
-- disparador llama justo después de guardar el aviso.
--
-- Un aviso programado para más adelante (desde > hoy) no se manda al crearlo:
-- aparece en la plataforma cuando toca, sin correo.
--
-- CÓMO USAR: ejecútalo después de avisos.sql. Es seguro repetirlo.
-- Dónde: https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- ===========================================================================

-- pg_net hace la llamada a la función sin hacer esperar a quien guarda el aviso.
create extension if not exists pg_net;

alter table public.avisos add column if not exists correo_enviado_en timestamptz;
alter table public.avisos add column if not exists correo_error text;

comment on column public.avisos.correo_enviado_en is
  'Cuándo salió el correo de este aviso. Vacío: no se ha mandado.';
comment on column public.avisos.correo_error is
  'Respuesta de EmailJS si el envío falló, para poder revisarlo.';

create or replace function public.avisos_correo_al_crear()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- La función solo recibe el id: el destinatario y el texto los busca ella.
  perform net.http_post(
    url     := 'https://yfrdlzveleevkjqekdoq.supabase.co/functions/v1/avisos-correo',
    body    := jsonb_build_object('aviso_id', new.id),
    headers := '{"Content-Type": "application/json"}'::jsonb
  );
  return new;
exception when others then
  -- Si el correo no se puede encargar, el aviso se guarda igual.
  return new;
end;
$$;
revoke all on function public.avisos_correo_al_crear() from public, anon, authenticated;

drop trigger if exists avisos_correo_al_crear on public.avisos;
create trigger avisos_correo_al_crear
  after insert on public.avisos
  for each row execute function public.avisos_correo_al_crear();
