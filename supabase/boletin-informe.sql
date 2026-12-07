-- ===========================================================================
-- INFORME DE CICLO DENTRO DEL BOLETÍN
-- ===========================================================================
-- El boletín mostraba solo las notas. Las familias pedían algo más claro:
-- qué se vio en el ciclo, en qué parte del examen le fue bien o mal a su
-- hijo, qué hizo y qué dejó sin hacer en la plataforma, y con qué ejercicios
-- reforzar. Todo eso va ahora en un solo campo `informe` (jsonb) que el
-- profesor llena al cerrar el ciclo, y que boletin.html dibuja con gráficos.
--
-- Se guarda ya calculado, y no se arma en vivo, porque es la foto del cierre
-- del ciclo: si el alumno hace fichas después, el informe del ciclo pasado no
-- debe cambiar.
--
-- Forma esperada (todas las claves son opcionales):
--   ciclo        texto: «del 5 de octubre al 23 de noviembre de 2026»
--   competencias [{k, n, p, m}]          CO, CE, PE, PO con puntos y máximo
--   partes       [{s, n, p, m}]          cada ejercicio del examen
--   contenidos   [{f, t}] y gramatica [texto]
--   plataforma   {hecho:[{t,ok,nota}], fichas:{h,t}, deberes:{h,t}, minutos}
--   fortalezas   [{t, d}]
--   reforzar     [{t, d, como, ej:[{t, href}]}]
--   metas        [{t, hoy, meta}]
--
-- Dónde: Supabase → SQL Editor → pegar → Run. Es seguro repetirlo.
-- ===========================================================================

alter table public.boletines add column if not exists informe jsonb;

create or replace function public.ver_boletin(p_token uuid)
returns jsonb
language sql stable security definer set search_path = public
as $$
  select jsonb_build_object(
    'alumno', b.alumno,
    'grupo', b.grupo,
    'notas', coalesce((
      select jsonb_agg(jsonb_build_object(
               'prueba', n.prueba, 'titulo', n.titulo, 'nota', n.nota, 'maxima', n.maxima,
               'detalle', n.detalle, 'comentario', n.comentario, 'publicado_en', n.publicado_en)
             order by case n.prueba when 'escrita' then 1 else 2 end)
      from public.boletin_notas n where n.boletin_id = b.id), '[]'::jsonb),
    'actividad', case when b.estudiante_id is null then null
                      else public._resumen_actividad(b.estudiante_id, public.hoy_mexico()) end,
    'informe', b.informe)
  from public.boletines b
  where b.token = p_token;
$$;
revoke all on function public.ver_boletin(uuid) from public;
grant execute on function public.ver_boletin(uuid) to anon, authenticated;
