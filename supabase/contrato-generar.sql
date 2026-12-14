-- ===========================================================================
-- REDACTAR EL CONTRATO DE APRENDIZAJE
-- ===========================================================================
-- El texto se arma aquí y se guarda ya redactado en «contratos.cuerpo». No se
-- genera al abrir la página a propósito: dentro de un año la plantilla habrá
-- cambiado y lo que vale es lo que la persona leyó el día que firmó.
--
-- CÓMO USAR: Supabase → SQL Editor → New query → pegar → Run.
-- Ejecutar DESPUÉS de contrataciones.sql y de fechas-en-espanol.sql, que es
-- de donde sale fecha_larga(). Es seguro repetirlo.
-- ===========================================================================

create or replace function public.crear_contrato(p_contratacion uuid)
returns uuid
language plpgsql security definer set search_path = public as $$
declare
  c          contrataciones%rowtype;
  v_alumno   text;
  v_docente  text;
  v_regalo   numeric;
  v_abonado  numeric;
  v_calend   text;
  v_numero   text;
  v_cuerpo   text;
  v_id       uuid;
begin
  if not es_docente() then
    raise exception 'Solo el docente puede emitir un contrato.';
  end if;

  select * into c from contrataciones where id = p_contratacion;
  if not found then raise exception 'La contratación no existe.'; end if;

  select id into v_id from contratos where contratacion_id = p_contratacion;
  if v_id is not null then return v_id; end if;   -- ya estaba emitido

  select nombre_completo into v_alumno  from profiles where id = c.estudiante_id;
  select nombre_completo into v_docente from profiles where id = c.docente_id;
  v_regalo := c.horas_totales - c.horas_pagadas;

  -- Lo que ya pagó, contando solo lo que Miguel dio por bueno.
  select coalesce(sum(cp.monto), 0) into v_abonado
    from comprobantes_pago cp
   where cp.contratacion_id = p_contratacion and cp.estado = 'verificado';

  -- El calendario, una línea por clase, en el orden en que ocurren. Las fechas
  -- pasan por fecha_larga() y no por to_char(…'TMDay'…): ese patrón se escribe
  -- en el idioma del servidor, que está en inglés.
  select coalesce(string_agg(
           '  · ' || fecha_larga(k.fecha, true) || ', de ' ||
           to_char(k.hora_inicio, 'HH24:MI') || ' a ' || to_char(k.hora_fin, 'HH24:MI'),
           E'\n' order by k.fecha, k.hora_inicio), '  (por acordar)')
    into v_calend
    from clases k
   where k.contratacion_id = p_contratacion and k.estado <> 'cancelada';

  v_numero := nuevo_numero_contrato();

  v_cuerpo :=
    'ACUERDO DE APRENDIZAJE — ' || v_numero || E'\n' ||
    'Clases particulares de francés con ' || coalesce(v_docente, 'Miguel Tillero') || E'\n\n' ||

    'Este acuerdo lo firmamos ' || coalesce(v_alumno, '—') || ' y ' ||
    coalesce(v_docente, 'Miguel David Tillero Álvarez') ||
    '. No es un trámite: es el mapa de lo que vamos a hacer juntos y de lo que ' ||
    'cada uno pone de su parte.' || E'\n\n' ||

    '1. NUESTRO OBJETIVO' || E'\n' ||
    'Trabajaremos el francés en clases particulares, adaptadas a tu nivel y a tus ' ||
    'metas. Yo preparo cada sesión a partir de lo que necesitas; tú llegas con ' ||
    'ganas de hablar, que es como de verdad se aprende un idioma.' || E'\n\n' ||

    case when coalesce(c.plan_pedagogico, '') <> '' then
      '2. NUESTRO PLAN' ||
      coalesce(' — ' || c.plan_nombre, '') || E'\n' || c.plan_pedagogico || E'\n\n'
    else '' end ||

    '3. LAS HORAS' || E'\n' ||
    case when coalesce(c.importe_total, 0) = 0 then
      'Tienes ' || horas_legibles(c.horas_totales) || ' horas de clase, todas en el ' ||
      'calendario que viene abajo.'
    else
    'Contratas ' || horas_legibles(c.horas_pagadas) || ' horas de clase.' ||
    case when v_regalo > 0 then
      ' A esas te añado ' || horas_legibles(v_regalo) ||
      ' horas MÁS, de manera excepcional y COMPLETAMENTE GRATUITAS: no se ' ||
      'cobran, no se descuentan de nada y no tienes que pedirlas. Son clase ' ||
      'igual que las demás, y van agendadas al final del ciclo, seguidas, ' ||
      'para cerrar el trabajo con calma.' || E'\n\n' ||
      'En total recibirás ' || horas_legibles(c.horas_totales) ||
      ' horas de clase, todas ellas en el calendario que viene abajo. ' ||
      'Pagas ' || horas_legibles(c.horas_pagadas) || ' y recibes ' ||
      horas_legibles(c.horas_totales) || '.'
    else '' end
    end || E'\n\n' ||

    '4. NUESTRO CALENDARIO' || E'\n' ||
    'Empezamos el ' || fecha_larga(c.fecha_inicio, true) ||
    coalesce(' y cerramos el ' || fecha_larga(c.fecha_fin, true), '') || '.' || E'\n\n' ||
    'Estas son las fechas y horarios que reservamos para tus ' ||
    horas_legibles(c.horas_totales) || ' horas de clase (hora de la ' ||
    'Ciudad de México):' || E'\n' || v_calend || E'\n\n' ||
    'Si a alguno de los dos se le cruza algo, lo movemos: basta con avisar al ' ||
    'otro con 24 horas de antelación. Una clase cancelada con menos aviso cuenta ' ||
    'como dada, salvo que ocurra algo de fuerza mayor — y esto vale para los dos: ' ||
    'si el que falla soy yo, la repongo sin descontarla.' || E'\n\n' ||

    '5. CÓMO TRABAJAREMOS' || E'\n' ||
    -- Diciembre de 2026: la cláusula depende de la modalidad (hay alumnos presenciales).
    (case when c.modalidad = 'presencial' then
    'Las clases son presenciales. Enseño francés por el método comunicativo: ' ||
    'hablamos desde el primer minuto, y tener tu gesto, tu boca y tu reacción ' ||
    'a la vista es parte de cómo corrijo la pronunciación. Solo te pido llegar ' ||
    'puntual y con el material de la clase revisado.'
  else
    'Las clases en línea se dan por videollamada, con la cámara encendida. No es ' ||
    'un capricho: enseño francés por el método comunicativo, y ver tu gesto, tu ' ||
    'boca y tu reacción es parte de cómo corrijo la pronunciación. Necesitarás un ' ||
    'lugar tranquilo, buena conexión y un equipo con cámara y micrófono que ' ||
    'funcionen.' end) || E'\n\n' ||

    '6. TU ESPACIO EN LA PLATAFORMA' || E'\n' ||
    'Desde el primer día tienes tu propio espacio, y no es un archivo muerto: ' ||
    'crece con el trabajo que hagamos juntos. Ahí vas a encontrar tu libro, los ' ||
    'materiales de cada clase, los ejercicios, tus evaluaciones y tus resultados, ' ||
    'y el registro de lo que vimos sesión a sesión, para que puedas volver sobre ' ||
    'ello cuando quieras.' || E'\n\n' ||
    'Lo voy alimentando yo según avanzamos y según lo que vaya viendo que ' ||
    'necesitas: si un sonido se te resiste o una estructura no termina de ' ||
    'asentarse, ahí aparecerá material pensado para eso. Tendrás también acceso ' ||
    'al club de conversación de los viernes, que es gratuito y sirve para soltar ' ||
    'la lengua con otras personas, no solo conmigo.' || E'\n\n' ||

    -- Beca: con importe 0 no se menciona ningún precio ni el pago. El alumno
    -- becado no debe ver cifras en ninguna parte (lo pidió Miguel).
    case when coalesce(c.importe_total, 0) = 0 then
      '7. SIN COSTO PARA TI' || E'\n' ||
      'Este curso no tiene ningún costo para ti. Lo único que te pido a cambio es ' ||
      'constancia: venir a clase, practicar en la plataforma y contarme cómo vas.' || E'\n\n'
    else
    '7. LA INVERSIÓN' || E'\n' ||
    'El precio es de ' || dinero_legible(c.precio_hora) || ' ' || c.moneda ||
    ' por hora. En total son ' || dinero_legible(c.importe_total) || ' ' || c.moneda ||
    ', por las ' || horas_legibles(c.horas_pagadas) || ' horas contratadas.' ||
    case when v_regalo > 0 then
      ' Las ' || horas_legibles(v_regalo) || ' horas que te añado son gratuitas '
      || 'y no suman nada a esa cifra.' else '' end || E'\n\n' ||
    -- Lo abonado se congela aquí con la fecha de la firma a propósito: es el
    -- estado de cuentas del día que se firmó. El saldo que va cambiando se
    -- mira en el espacio del estudiante, que sí está vivo.
    case when v_abonado > 0 then
      'A la fecha de este acuerdo llevas abonados ' || dinero_legible(v_abonado) ||
      ' ' || c.moneda || ', así que queda por liquidar ' ||
      dinero_legible(greatest(c.importe_total - v_abonado, 0)) || ' ' || c.moneda ||
      '. En tu espacio tienes siempre el saldo al día.'
    else
      'Todavía no hay ningún abono registrado: queda por liquidar el total.'
    end || E'\n\n' ||

    '8. EL PAGO' || E'\n' ||
    'El pago no condiciona nada: puedes entrar a la plataforma y empezar las ' ||
    'clases antes de pagar. En tu espacio tienes mis datos bancarios y, cuando te ' ||
    'venga bien, subes el comprobante o me lo mandas por WhatsApp.' || E'\n\n'
    end ||

    case when coalesce(c.importe_total, 0) = 0 then '8' else '9' end || '. EL REGLAMENTO' || E'\n' ||
    'El reglamento de las clases forma parte de este acuerdo. Ahí están, con más ' ||
    'detalle, nuestros compromisos sobre puntualidad, cámara, cancelaciones y uso ' ||
    'de los materiales. Lo confirmas aparte al aceptar.' || E'\n\n' ||

    case when coalesce(c.importe_total, 0) = 0 then '9' else '10' end || '. VIGENCIA' || E'\n' ||
    'Del ' || fecha_larga(c.fecha_inicio) ||
    coalesce(' al ' || fecha_larga(c.fecha_fin), '') ||
    '. Si al terminar quedaran horas sin usar, las reprogramamos entre los dos.' || E'\n\n' ||

    case when coalesce(c.importe_total, 0) = 0 then '10' else '11' end || '. LA FIRMA' || E'\n' ||
    'Este acuerdo se acepta en línea. Al marcar las casillas y escribir tu ' ||
    'nombre completo quedas firmando: se guarda la fecha, la hora y el ' ||
    'dispositivo desde el que lo aceptaste, con el mismo valor que una firma de ' ||
    'puño y letra.';

  insert into contratos (contratacion_id, numero, cuerpo)
  values (p_contratacion, v_numero, v_cuerpo)
  returning id into v_id;
  return v_id;
end;
$$;
grant execute on function public.crear_contrato(uuid) to authenticated;

comment on function public.crear_contrato(uuid) is
  'Redacta y guarda el contrato de una contratación. Si ya existe, devuelve el '
  'que hay: el texto firmado no se regenera nunca.';
