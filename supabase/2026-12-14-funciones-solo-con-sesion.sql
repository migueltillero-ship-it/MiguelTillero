-- ===========================================================================
-- SEGURIDAD · funciones «security definer» que se podían llamar sin sesión
-- 14 de diciembre de 2026
-- ---------------------------------------------------------------------------
-- Supabase señalaba 59 funciones «security definer» que el rol anon (el
-- visitante sin sesión) podía ejecutar por /rest/v1/rpc/. Cada una se revisó
-- contra la base real y contra las llamadas .rpc( del sitio y del club:
--
--   · 31 se cierran al visitante (este archivo).
--   · 28 se quedan abiertas a propósito (lista al final, con el porqué).
--
-- Solo cambia QUIÉN puede llamar a cada función. No toca ningún dato ni el
-- código de ninguna función. Se puede ejecutar más de una vez.
-- Para deshacer una línea: grant execute on function <la misma> to anon;
-- ===========================================================================

begin;

-- 1 · Funciones de disparador (triggers). Se ejecutan solas al insertar o
--     actualizar una fila; Postgres no pide permiso de ejecución a quien
--     provoca el disparador, así que nadie necesita llamarlas por la API.
--     Se cierran también a los usuarios con sesión.
revoke all on function public.fn_grupo_cupo()                  from public, anon, authenticated;
revoke all on function public.handle_new_user()                from public, anon, authenticated;
revoke all on function public.proteger_rol()                   from public, anon, authenticated;
revoke all on function public.tr_opinion_rol()                 from public, anon, authenticated;
revoke all on function public.tr_perfil_curso_particular()     from public, anon, authenticated;
revoke all on function public.tr_prospecto_curso_particular()  from public, anon, authenticated;

-- 2 · Funciones que solo usan páginas que piden iniciar sesión (paneles del
--     alumno, del representante y del docente, contrato, propuesta,
--     desempeño, panel de exámenes) o que solo se usan desde el SQL Editor.
--     Se cierran al visitante y se mantienen para quien tiene sesión, igual
--     que hoy: cada una ya comprueba dentro quién la llama.
revoke all on function public.aceptar_contrato(uuid, text, boolean, text, text, text)                                  from public, anon;
revoke all on function public.admin_estudiantes()                                                                        from public, anon;
revoke all on function public.agendar_clase(uuid, date, time without time zone, time without time zone)                 from public, anon;
revoke all on function public.agendar_sesiones(uuid, integer[], time without time zone, integer)                        from public, anon;
revoke all on function public.asignar_estudiante_a_grupo(uuid, uuid, text)                                              from public, anon;
revoke all on function public.asignar_plan(uuid, text)                                                                  from public, anon;
revoke all on function public.buscar_estudiante(text)                                                                   from public, anon;
revoke all on function public.crear_acuerdo_desde_prospecto(uuid, uuid, numeric, numeric, numeric, date, jsonb, text, text, text) from public, anon;
revoke all on function public.crear_contrato(uuid)                                                                      from public, anon;
revoke all on function public.desempeno_competencias_de(uuid)                                                           from public, anon;
revoke all on function public.examen_cerrar_docente(uuid)                                                               from public, anon;
revoke all on function public.examen_recalificar(text)                                                                  from public, anon;
revoke all on function public.guardar_autoevaluacion(text, integer)                                                     from public, anon;
revoke all on function public.marcar_propuesta_vista(uuid)                                                              from public, anon;
revoke all on function public.mis_pagos()                                                                               from public, anon;
revoke all on function public.mis_representados(uuid)                                                                   from public, anon;
revoke all on function public.opinion_familia_guardar(text, jsonb)                                                      from public, anon;
revoke all on function public.panel_representante()                                                                     from public, anon;
revoke all on function public.panel_representante_como(uuid)                                                            from public, anon;
revoke all on function public.puede_leer_libro(text)                                                                    from public, anon;
revoke all on function public.puede_subir_libro(text)                                                                   from public, anon;
revoke all on function public.recalcular_desempeno(text)                                                                from public, anon;
revoke all on function public.recalcular_nota_ejercicios(text)                                                          from public, anon;
revoke all on function public.responder_propuesta(uuid, text, text)                                                     from public, anon;
revoke all on function public.votos_momento(text)                                                                       from public, anon;

grant execute on function public.aceptar_contrato(uuid, text, boolean, text, text, text)                                to authenticated;
grant execute on function public.admin_estudiantes()                                                                      to authenticated;
grant execute on function public.agendar_clase(uuid, date, time without time zone, time without time zone)               to authenticated;
grant execute on function public.agendar_sesiones(uuid, integer[], time without time zone, integer)                      to authenticated;
grant execute on function public.asignar_estudiante_a_grupo(uuid, uuid, text)                                            to authenticated;
grant execute on function public.asignar_plan(uuid, text)                                                                to authenticated;
grant execute on function public.buscar_estudiante(text)                                                                 to authenticated;
grant execute on function public.crear_acuerdo_desde_prospecto(uuid, uuid, numeric, numeric, numeric, date, jsonb, text, text, text) to authenticated;
grant execute on function public.crear_contrato(uuid)                                                                    to authenticated;
grant execute on function public.desempeno_competencias_de(uuid)                                                         to authenticated;
grant execute on function public.examen_cerrar_docente(uuid)                                                             to authenticated;
grant execute on function public.examen_recalificar(text)                                                                to authenticated;
grant execute on function public.guardar_autoevaluacion(text, integer)                                                   to authenticated;
grant execute on function public.marcar_propuesta_vista(uuid)                                                            to authenticated;
grant execute on function public.mis_pagos()                                                                             to authenticated;
grant execute on function public.mis_representados(uuid)                                                                 to authenticated;
grant execute on function public.opinion_familia_guardar(text, jsonb)                                                    to authenticated;
grant execute on function public.panel_representante()                                                                   to authenticated;
grant execute on function public.panel_representante_como(uuid)                                                          to authenticated;
-- Los dos de «libro» los usan las reglas del almacén de archivos (bucket
-- libros), que solo valen para usuarios con sesión.
grant execute on function public.puede_leer_libro(text)                                                                  to authenticated;
grant execute on function public.puede_subir_libro(text)                                                                 to authenticated;
grant execute on function public.recalcular_desempeno(text)                                                              to authenticated;
grant execute on function public.recalcular_nota_ejercicios(text)                                                        to authenticated;
grant execute on function public.responder_propuesta(uuid, text, text)                                                   to authenticated;
grant execute on function public.votos_momento(text)                                                                     to authenticated;

commit;

-- 3 · Lo que se queda abierto al visitante, y por qué (no se toca):
--
--   a) Llamadas directas desde páginas que funcionan sin iniciar sesión:
--      examen_iniciar, examen_guardar, examen_enviar, examen_estado
--          → evaluaciones/a1-4, a1-4-cierre y b2-cierre (entran con código).
--      opinion_enviar, opinion_familia_ver, votos_momento_ciclo
--          → opinion.html (las familias entran con su enlace).
--      ver_boletin        → evaluaciones/boletin.html (enlace con clave).
--      verificar_acuerdo  → verificar.html (comprobar un acuerdo firmado).
--      vea_carnet_por_telefono, vea_estudiante_por_telefono, vea_carnet_borrar
--          → sitio del club Vendredi entre Amis (assets/js/carnet.js).
--
--   b) Funciones de comprobación que usan las reglas de acceso (RLS) de
--      tablas que el visitante sí lee o escribe: eventos (avisos de
--      contacto, inscríbete, reservar…), prospectos (formularios de
--      inscripción), competencias_marco, v_grupos_disponibles, grupos.
--      Postgres exige poder ejecutar la función de cada regla aunque esa
--      regla no le aplique al visitante: si se le quita, la consulta entera
--      falla con «permission denied for function» y los formularios
--      públicos dejan de funcionar. Sin sesión todas devuelven «falso».
--      es_admin, es_docente, es_docente_de_la_evaluacion,
--      es_docente_de_la_inscripcion, es_docente_de_la_sesion,
--      es_docente_del_curso, es_docente_del_grupo, es_docente_del_pago,
--      es_dueno_del_pago, es_estudiante_de_mis_cursos, esta_inscrito_activo,
--      esta_inscrito_activo_en_grupo, esta_inscrito_en_curso,
--      esta_inscrito_en_grupo, curso_esta_abierto, inscripcion_abierta.

-- 4 · Verificación: lista SOLO las funciones que anon todavía puede
--     ejecutar. Deben salir 28 filas, todas con «esperada = sí».
--     Una fila con «esperada = NO» es una función que se escapó.
select p.proname                                   as funcion,
       pg_get_function_identity_arguments(p.oid)   as argumentos,
       case when p.proname in (
         'examen_iniciar','examen_guardar','examen_enviar','examen_estado',
         'opinion_enviar','opinion_familia_ver','votos_momento_ciclo',
         'ver_boletin','verificar_acuerdo',
         'vea_carnet_por_telefono','vea_estudiante_por_telefono','vea_carnet_borrar',
         'es_admin','es_docente','es_docente_de_la_evaluacion',
         'es_docente_de_la_inscripcion','es_docente_de_la_sesion',
         'es_docente_del_curso','es_docente_del_grupo','es_docente_del_pago',
         'es_dueno_del_pago','es_estudiante_de_mis_cursos','esta_inscrito_activo',
         'esta_inscrito_activo_en_grupo','esta_inscrito_en_curso',
         'esta_inscrito_en_grupo','curso_esta_abierto','inscripcion_abierta')
         then 'sí' else 'NO' end                   as esperada
from pg_proc p
join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.prosecdef
  and has_function_privilege('anon', p.oid, 'EXECUTE')
order by esperada, funcion;
