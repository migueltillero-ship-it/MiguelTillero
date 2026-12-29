-- ===========================================================================
-- ÁLBUM DE LOGROS Y PROGRESIÓN DE COMPETENCIAS (MCER)
-- ===========================================================================
-- Cada éxito que un material felicita queda documentado, con fecha, nivel y
-- competencia, en el álbum del alumno: un álbum donde se coleccionan logros
-- en vez de barajitas. Al cierre de cada ciclo o paquete, Miguel genera a
-- partir de esos logros el descriptivo de competencias, que queda en el
-- histórico evaluativo personal del alumno.
--
-- Cómo llega un logro al álbum, sin tocar los materiales:
--   · Todo material que ya guarda su resultado en fichas_avance (fichas,
--     parcours, cartas, deberes inmersivos) genera o actualiza un logro con
--     el disparador logro_desde_ficha. Un material nuevo solo tiene que
--     guardar en fichas_avance, como ya hacen todos.
--   · Toda grabación que el alumno valida y sube (grabaciones) genera un
--     logro de voz; cuando Miguel la escucha y la marca «bien», el logro
--     recibe su sello de validación.
--   · Miguel puede añadir a mano un logro observado en clase.
--
-- Qué competencia certifica cada logro lo dice la tabla logros_mapa
-- (material → descriptores del MCER). Se resuelve al leer, así que corregir
-- el mapa corrige también los logros ya conseguidos.
--
-- Nada de esto borra ni reescribe datos existentes: crea tablas nuevas,
-- copia en ellas lo ya resuelto y añade disparadores que solo escriben en
-- las tablas nuevas. Si un disparador fallara, el guardado del alumno sigue
-- adelante igual (el error queda en el registro como aviso).
--
-- Dónde: https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new
-- Es seguro repetirlo.
-- ===========================================================================

-- ---------------------------------------------------------------------------
-- 1. Catálogo de descriptores, basado en el MCER (Volumen complementario 2020)
-- ---------------------------------------------------------------------------
create table if not exists public.descriptores_mcer (
  codigo    text primary key,
  nivel     text not null check (nivel in ('A1','A2','B1','B2','C1')),
  dominio   text not null check (dominio in (
              'comprension-oral','comprension-escrita','produccion-oral','produccion-escrita',
              'interaccion-oral','interaccion-escrita','mediacion',
              'fonologia','gramatica','lexico','ortografia','sociolinguistica')),
  escala    text not null,   -- escala del MCER de la que sale el descriptor
  yo_puedo  text not null,   -- como lo lee el alumno en su álbum
  es_capaz  text not null,   -- como lo dice el descriptivo de fin de ciclo
  orden     int  not null
);
comment on table public.descriptores_mcer is
  'Descriptores de competencia por nivel y dominio, redactados a partir del MCER (Volumen complementario, 2020). Se leen sin sesión porque son públicos, como el propio marco.';
alter table public.descriptores_mcer enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='descriptores_mcer' and policyname='descriptores: se leen') then
    create policy "descriptores: se leen" on public.descriptores_mcer for select to anon, authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='descriptores_mcer' and policyname='descriptores: los mantiene el docente') then
    create policy "descriptores: los mantiene el docente" on public.descriptores_mcer
      for all to authenticated using (public.es_docente() or public.es_admin()) with check (public.es_docente() or public.es_admin());
  end if;
end $$;
grant select on public.descriptores_mcer to anon, authenticated;

insert into public.descriptores_mcer (codigo, nivel, dominio, escala, yo_puedo, es_capaz, orden) values
-- A1 ------------------------------------------------------------------------
('A1-CO','A1','comprension-oral','Comprensión oral general',
 'Puedo comprender un discurso muy lento y bien articulado, con pausas, y reconocer palabras y expresiones conocidas sobre mí y mi entorno inmediato.',
 'Comprende un discurso muy lento y bien articulado, con pausas, y reconoce palabras y expresiones conocidas sobre sí y su entorno inmediato.',1),
('A1-CE','A1','comprension-escrita','Comprensión de lectura general',
 'Puedo comprender textos muy breves y sencillos, frase por frase, reconociendo nombres, palabras conocidas y expresiones básicas, y releyendo cuando lo necesito.',
 'Comprende textos muy breves y sencillos, frase por frase, reconociendo nombres, palabras conocidas y expresiones básicas, y relee cuando lo necesita.',2),
('A1-PO','A1','produccion-oral','Expresión oral general',
 'Puedo expresarme con frases sencillas y aisladas sobre personas, lugares y mi vida cotidiana.',
 'Se expresa con frases sencillas y aisladas sobre personas, lugares y su vida cotidiana.',3),
('A1-PE','A1','produccion-escrita','Expresión escrita general',
 'Puedo escribir frases y expresiones sencillas sobre mí y sobre temas cotidianos, por ejemplo en una tarjeta o un mensaje breve.',
 'Escribe frases y expresiones sencillas sobre sí y sobre temas cotidianos, por ejemplo en una tarjeta o un mensaje breve.',4),
('A1-IO','A1','interaccion-oral','Interacción oral general',
 'Puedo participar en intercambios sencillos, hacer y responder preguntas sobre temas muy habituales, si mi interlocutor habla despacio y me ayuda.',
 'Participa en intercambios sencillos y hace y responde preguntas sobre temas muy habituales, si su interlocutor habla despacio y le ayuda.',5),
('A1-IE','A1','interaccion-escrita','Interacción escrita general',
 'Puedo pedir o transmitir información personal por escrito en mensajes y tarjetas breves y sencillas.',
 'Pide o transmite información personal por escrito en mensajes y tarjetas breves y sencillas.',6),
('A1-MED','A1','mediacion','Mediación general',
 'Puedo transmitir información sencilla y previsible de textos muy breves, como avisos o letreros, ayudándome de gestos, palabras sueltas o mi lengua materna.',
 'Transmite información sencilla y previsible de textos muy breves, como avisos o letreros, ayudándose de gestos, palabras sueltas o su lengua materna.',7),
('A1-FON-ART','A1','fonologia','Control fonológico: articulación de los sonidos',
 'Puedo reproducir los sonidos del francés de forma comprensible en las palabras y expresiones que he aprendido, distinguiendo los que no existen en español.',
 'Reproduce los sonidos del francés de forma comprensible en las palabras y expresiones aprendidas, y distingue los que no existen en español.',8),
('A1-FON-PROS','A1','fonologia','Control fonológico: rasgos prosódicos',
 'Puedo leer y decir en voz alta frases aprendidas con el ritmo, el acento final y la entonación básicos del francés.',
 'Lee y dice en voz alta frases aprendidas con el ritmo, el acento final y la entonación básicos del francés.',9),
('A1-GRA','A1','gramatica','Corrección gramatical',
 'Puedo usar con cierto control estructuras gramaticales y formas verbales sencillas de un repertorio aprendido.',
 'Usa con cierto control estructuras gramaticales y formas verbales sencillas de un repertorio aprendido.',10),
('A1-LEX','A1','lexico','Alcance y dominio del vocabulario',
 'Puedo usar un repertorio básico de palabras y expresiones sobre datos personales, números, horas y situaciones concretas.',
 'Usa un repertorio básico de palabras y expresiones sobre datos personales, números, horas y situaciones concretas.',11),
('A1-ORT','A1','ortografia','Dominio ortográfico',
 'Puedo escribir palabras y frases cortas conocidas, mis datos, números y fechas, respetando los acentos y la ortografía trabajados.',
 'Escribe palabras y frases cortas conocidas, sus datos, números y fechas, respetando los acentos y la ortografía trabajados.',12),
('A1-SOC','A1','sociolinguistica','Adecuación sociolingüística',
 'Puedo establecer un contacto social básico con las fórmulas más sencillas de saludo, presentación, agradecimiento, despedida y buenos deseos.',
 'Establece un contacto social básico con las fórmulas más sencillas de saludo, presentación, agradecimiento, despedida y buenos deseos.',13),
-- A2 ------------------------------------------------------------------------
('A2-CO','A2','comprension-oral','Comprensión oral general',
 'Puedo comprender frases y expresiones frecuentes sobre temas cercanos, como la familia, las compras, el trabajo o el entorno, cuando se habla con claridad y despacio.',
 'Comprende frases y expresiones frecuentes sobre temas cercanos, como la familia, las compras, el trabajo o el entorno, cuando se habla con claridad y despacio.',1),
('A2-CE','A2','comprension-escrita','Comprensión de lectura general',
 'Puedo comprender textos breves y sencillos sobre temas concretos y cotidianos, escritos con un vocabulario frecuente.',
 'Comprende textos breves y sencillos sobre temas concretos y cotidianos, escritos con un vocabulario frecuente.',2),
('A2-PO','A2','produccion-oral','Expresión oral general',
 'Puedo describir con una serie de frases sencillas a personas, rutinas, gustos, condiciones de vida y experiencias.',
 'Describe con una serie de frases sencillas a personas, rutinas, gustos, condiciones de vida y experiencias.',3),
('A2-PE','A2','produccion-escrita','Expresión escrita general',
 'Puedo escribir una serie de frases sencillas enlazadas con conectores como et, mais o parce que sobre mi vida y mi entorno.',
 'Escribe una serie de frases sencillas enlazadas con conectores como et, mais o parce que sobre su vida y su entorno.',4),
('A2-IO','A2','interaccion-oral','Interacción oral general',
 'Puedo desenvolverme en intercambios breves y habituales que piden un intercambio sencillo y directo de información sobre actividades conocidas.',
 'Se desenvuelve en intercambios breves y habituales que piden un intercambio sencillo y directo de información sobre actividades conocidas.',5),
('A2-IE','A2','interaccion-escrita','Interacción escrita general',
 'Puedo escribir y responder notas y mensajes breves y sencillos sobre necesidades inmediatas.',
 'Escribe y responde notas y mensajes breves y sencillos sobre necesidades inmediatas.',6),
('A2-MED','A2','mediacion','Mediación general',
 'Puedo transmitir los puntos principales de textos breves y sencillos sobre temas cotidianos, siempre que estén expresados con claridad.',
 'Transmite los puntos principales de textos breves y sencillos sobre temas cotidianos, siempre que estén expresados con claridad.',7),
('A2-FON-ART','A2','fonologia','Control fonológico: articulación de los sonidos',
 'Mi pronunciación es en general lo bastante clara para que me comprendan, y articulo de forma inteligible la mayoría de los sonidos de los temas conocidos.',
 'Su pronunciación es en general lo bastante clara para ser comprendida, y articula de forma inteligible la mayoría de los sonidos de los temas conocidos.',8),
('A2-FON-PROS','A2','fonologia','Control fonológico: rasgos prosódicos',
 'Puedo usar el ritmo, el acento y la entonación de frases cotidianas de forma comprensible y cada vez más cercana a la del francés.',
 'Usa el ritmo, el acento y la entonación de frases cotidianas de forma comprensible y cada vez más cercana a la del francés.',9),
('A2-GRA','A2','gramatica','Corrección gramatical',
 'Puedo usar correctamente estructuras sencillas, como el presente de los tres grupos y el passé composé, aunque todavía cometa algunos errores básicos.',
 'Usa correctamente estructuras sencillas, como el presente de los tres grupos y el passé composé, aunque todavía cometa algunos errores básicos.',10),
('A2-LEX','A2','lexico','Alcance y dominio del vocabulario',
 'Tengo vocabulario suficiente para desenvolverme en actividades rutinarias y expresar necesidades básicas sobre temas cotidianos.',
 'Tiene vocabulario suficiente para desenvolverse en actividades rutinarias y expresar necesidades básicas sobre temas cotidianos.',11),
('A2-ORT','A2','ortografia','Dominio ortográfico',
 'Puedo escribir frases cortas sobre temas cotidianos con una ortografía razonablemente correcta.',
 'Escribe frases cortas sobre temas cotidianos con una ortografía razonablemente correcta.',12),
('A2-SOC','A2','sociolinguistica','Adecuación sociolingüística',
 'Puedo participar en intercambios sociales breves con las fórmulas cotidianas de cortesía, invitación, disculpa y agradecimiento, y reconozco algunas costumbres del mundo francófono.',
 'Participa en intercambios sociales breves con las fórmulas cotidianas de cortesía, invitación, disculpa y agradecimiento, y reconoce algunas costumbres del mundo francófono.',13),
-- B1 ------------------------------------------------------------------------
('B1-CO','B1','comprension-oral','Comprensión oral general',
 'Puedo comprender las ideas principales de un discurso claro en lengua estándar sobre temas cotidianos del trabajo, el estudio o el ocio.',
 'Comprende las ideas principales de un discurso claro en lengua estándar sobre temas cotidianos del trabajo, el estudio o el ocio.',1),
('B1-CE','B1','comprension-escrita','Comprensión de lectura general',
 'Puedo leer textos sencillos sobre hechos concretos relacionados con mis intereses con un nivel de comprensión satisfactorio.',
 'Lee textos sencillos sobre hechos concretos relacionados con sus intereses con un nivel de comprensión satisfactorio.',2),
('B1-PO','B1','produccion-oral','Expresión oral general',
 'Puedo describir con razonable fluidez temas de mi interés, presentándolos como una secuencia ordenada de ideas.',
 'Describe con razonable fluidez temas de su interés, presentándolos como una secuencia ordenada de ideas.',3),
('B1-PE','B1','produccion-escrita','Expresión escrita general',
 'Puedo escribir textos sencillos y cohesionados sobre temas cotidianos de mi interés, enlazando las ideas en una secuencia lineal.',
 'Escribe textos sencillos y cohesionados sobre temas cotidianos de su interés, enlazando las ideas en una secuencia lineal.',4),
('B1-IO','B1','interaccion-oral','Interacción oral general',
 'Puedo intercambiar, comprobar y confirmar información, afrontar situaciones menos habituales y explicar por qué algo es un problema.',
 'Intercambia, comprueba y confirma información, afronta situaciones menos habituales y explica por qué algo es un problema.',5),
('B1-IE','B1','interaccion-escrita','Interacción escrita general',
 'Puedo transmitir por escrito información e ideas sobre temas concretos y abstractos, y explicar un problema con razonable precisión.',
 'Transmite por escrito información e ideas sobre temas concretos y abstractos, y explica un problema con razonable precisión.',6),
('B1-MED','B1','mediacion','Mediación general',
 'Puedo presentar a otras personas la información principal de textos claros y bien estructurados sobre temas de interés personal o actual.',
 'Presenta a otras personas la información principal de textos claros y bien estructurados sobre temas de interés personal o actual.',7),
('B1-FON','B1','fonologia','Control fonológico general',
 'Mi pronunciación es en general inteligible; la entonación y el acento de frase no impiden la comprensión.',
 'Su pronunciación es en general inteligible; la entonación y el acento de frase no impiden la comprensión.',8),
('B1-GRA','B1','gramatica','Corrección gramatical',
 'Puedo usar con razonable corrección un repertorio de estructuras y fórmulas habituales en situaciones previsibles.',
 'Usa con razonable corrección un repertorio de estructuras y fórmulas habituales en situaciones previsibles.',10),
('B1-LEX','B1','lexico','Alcance y dominio del vocabulario',
 'Tengo vocabulario suficiente para expresarme, con algún rodeo, sobre la mayoría de los temas de mi vida cotidiana.',
 'Tiene vocabulario suficiente para expresarse, con algún rodeo, sobre la mayoría de los temas de su vida cotidiana.',11),
('B1-ORT','B1','ortografia','Dominio ortográfico',
 'Puedo escribir textos continuos que se comprenden en general, con una ortografía y una puntuación lo bastante correctas para seguirlos.',
 'Escribe textos continuos que se comprenden en general, con una ortografía y una puntuación lo bastante correctas para seguirlos.',12),
('B1-SOC','B1','sociolinguistica','Adecuación sociolingüística',
 'Puedo desenvolverme en un registro neutro con las expresiones más habituales y conozco las convenciones de cortesía más importantes.',
 'Se desenvuelve en un registro neutro con las expresiones más habituales y conoce las convenciones de cortesía más importantes.',13),
-- B2 ------------------------------------------------------------------------
('B2-CO','B2','comprension-oral','Comprensión oral general',
 'Puedo comprender las ideas principales de un discurso complejo en lengua estándar sobre temas concretos y abstractos, y seguir una argumentación.',
 'Comprende las ideas principales de un discurso complejo en lengua estándar sobre temas concretos y abstractos, y sigue una argumentación.',1),
('B2-CE','B2','comprension-escrita','Comprensión de lectura general',
 'Puedo leer con un alto grado de independencia, adaptando la lectura al texto y al propósito, y comprender artículos en los que el autor adopta una postura.',
 'Lee con un alto grado de independencia, adapta la lectura al texto y al propósito, y comprende artículos en los que el autor adopta una postura.',2),
('B2-PO','B2','produccion-oral','Expresión oral general',
 'Puedo hacer descripciones y presentaciones claras y ordenadas, destacando lo importante y apoyándolo con detalles y ejemplos pertinentes.',
 'Hace descripciones y presentaciones claras y ordenadas, destaca lo importante y lo apoya con detalles y ejemplos pertinentes.',3),
('B2-PE','B2','produccion-escrita','Expresión escrita general',
 'Puedo escribir textos claros y detallados sobre temas variados, sintetizando y valorando información y argumentos de distintas fuentes.',
 'Escribe textos claros y detallados sobre temas variados, sintetizando y valorando información y argumentos de distintas fuentes.',4),
('B2-IO','B2','interaccion-oral','Interacción oral general',
 'Puedo conversar con fluidez, espontaneidad y eficacia, explicando y defendiendo mis puntos de vista con argumentos pertinentes.',
 'Conversa con fluidez, espontaneidad y eficacia, explicando y defendiendo sus puntos de vista con argumentos pertinentes.',5),
('B2-IE','B2','interaccion-escrita','Interacción escrita general',
 'Puedo expresar por escrito noticias y puntos de vista con eficacia, cuidando el registro y las normas de la comunicación en línea.',
 'Expresa por escrito noticias y puntos de vista con eficacia, cuidando el registro y las normas de la comunicación en línea.',6),
('B2-MED','B2','mediacion','Mediación general',
 'Puedo tomar notas útiles de un discurso o de un texto complejo y transmitir con detalle sus ideas y argumentos principales.',
 'Toma notas útiles de un discurso o de un texto complejo y transmite con detalle sus ideas y argumentos principales.',7),
('B2-FON','B2','fonologia','Control fonológico general',
 'Mi pronunciación y mi entonación son claras y naturales, y varío la entonación y el acento de frase para expresar con precisión lo que quiero decir.',
 'Su pronunciación y su entonación son claras y naturales, y varía la entonación y el acento de frase para expresar con precisión lo que quiere decir.',8),
('B2-GRA','B2','gramatica','Corrección gramatical',
 'Tengo un control gramatical relativamente alto: no cometo errores que provoquen malentendidos y corrijo la mayoría de los míos.',
 'Tiene un control gramatical relativamente alto: no comete errores que provoquen malentendidos y corrige la mayoría de los suyos.',10),
('B2-LEX','B2','lexico','Alcance y dominio del vocabulario',
 'Tengo un buen dominio del vocabulario general y del de mis temas, y varío la formulación para evitar repeticiones.',
 'Tiene un buen dominio del vocabulario general y del de sus temas, y varía la formulación para evitar repeticiones.',11),
('B2-ORT','B2','ortografia','Dominio ortográfico',
 'Puedo escribir textos claros e inteligibles que respetan las normas de presentación y organización, con una ortografía y una puntuación correctas.',
 'Escribe textos claros e inteligibles que respetan las normas de presentación y organización, con una ortografía y una puntuación correctas.',12),
('B2-SOC','B2','sociolinguistica','Adecuación sociolingüística',
 'Puedo expresarme con seguridad y cortesía en el registro adecuado a cada situación, y reconozco las convenciones culturales de comportamiento del mundo francófono.',
 'Se expresa con seguridad y cortesía en el registro adecuado a cada situación, y reconoce las convenciones culturales de comportamiento del mundo francófono.',13)
on conflict (codigo) do update set nivel = excluded.nivel, dominio = excluded.dominio, escala = excluded.escala,
  yo_puedo = excluded.yo_puedo, es_capaz = excluded.es_capaz, orden = excluded.orden;

-- ---------------------------------------------------------------------------
-- 2. Mapa: qué descriptores certifica cada material, etapa o grabación
-- ---------------------------------------------------------------------------
-- clave: la clave del material en fichas_avance, o «voz:» + el ejercicio de
--   la grabación. «*» vale para cualquier material (sirve para las fichas
--   rn-1 a rn-9, que son las mismas en todos los espacios).
-- ficha / ejercicio: «*» para cualquiera. Manda la fila más concreta.
create table if not exists public.logros_mapa (
  clave       text not null,
  ficha       text not null default '*',
  ejercicio   text not null default '*',
  descriptores text[],
  material    text,          -- nombre del material, para el álbum
  etiqueta    text,          -- nombre de la etapa
  url         text,          -- para volver a hacerlo (relativa a /estudiantes/)
  umbral      numeric,       -- proporción de aciertos que cuenta como logro (0.8 si no se dice)
  primary key (clave, ficha, ejercicio)
);
alter table public.logros_mapa enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='logros_mapa' and policyname='mapa: se lee con sesión') then
    create policy "mapa: se lee con sesión" on public.logros_mapa for select to authenticated using (true);
  end if;
  if not exists (select 1 from pg_policies where tablename='logros_mapa' and policyname='mapa: lo mantiene el docente') then
    create policy "mapa: lo mantiene el docente" on public.logros_mapa
      for all to authenticated using (public.es_docente() or public.es_admin()) with check (public.es_docente() or public.es_admin());
  end if;
end $$;
grant select on public.logros_mapa to authenticated;

insert into public.logros_mapa (clave, ficha, ejercicio, descriptores, material, etiqueta, url) values
-- Fichas de base (las mismas en mt-bases, mt-a1, mt-a2, mt-b2)
('*','rn-1','*','{A1-FON-ART,A1-ORT}',null,null,null),
('*','rn-2','*','{A1-FON-ART,A1-CO}',null,null,null),
('*','rn-3','*','{A1-LEX,A1-CO}',null,null,null),
('*','rn-4','*','{A1-LEX,A1-CE}',null,null,null),
('*','rn-5','*','{A1-GRA}',null,null,null),
('*','rn-6','*','{A1-GRA}',null,null,null),
('*','rn-7','*','{A1-GRA}',null,null,null),
('*','rn-8','*','{A1-GRA,A2-GRA}',null,null,null),
('*','rn-9','*','{A1-GRA,A1-LEX}',null,null,null),
('mt-bases','*','*',null,'Les bases du français',null,'espace-bases-exercices.html'),
-- Fichas A1
('mt-a1','*','*','{A1-GRA}','Fiches A1',null,'espace-a1-exercices.html'),
('mt-a1','genero-numero','*','{A1-GRA,A1-ORT}',null,null,null),
('mt-a1','numeros-escribir','*','{A1-LEX,A1-ORT}',null,null,null),
('mt-a1','numeros-oir','*','{A1-CO,A1-LEX}',null,null,null),
('mt-a1','passe-compose','*','{A2-GRA}',null,null,null),
('mt-a1','passe-compose','16','{A2-PE,A2-GRA}',null,null,null),
('mt-a1','dos-a1-mod1','*','{A1-IO,A1-SOC}',null,null,null),
('mt-a1','dos-a1-mod2','*','{A1-LEX,A1-PO}',null,null,null),
('mt-a1','dos-a1-mod3','*','{A1-LEX,A1-PE}',null,null,null),
('mt-a1','dos-a1-mod4','*','{A1-LEX,A1-CE}',null,null,null),
-- Fichas A2
('mt-a2','*','*','{A2-GRA}','Fiches A2',null,'espace-a2-exercices.html'),
('mt-a2','u5-p76','*','{A2-GRA,A2-LEX}',null,null,null),
('mt-a2','u5-p82','*','{A2-CE,A2-SOC}',null,null,null),
('mt-a2','u5-p84','*','{A2-CE,A2-LEX}',null,null,null),
('mt-a2','u5-p86','*','{A2-LEX}',null,null,null),
-- Fichas B2
('mt-b2','*','*','{B2-GRA}','Fiches B2',null,'espace-b2-exercices.html'),
('mt-b2','u1-p12','*','{B2-CE,B2-LEX}',null,null,null),
('mt-b2','u1-p14','*','{B2-LEX,B2-SOC}',null,null,null),
('mt-b2','u1-p16','*','{B2-LEX,B2-GRA}',null,null,null),
('mt-b2','savoir-vivre','*','{B2-SOC,B2-CE}',null,null,null),
('mt-b2','s5','*','{B2-CO,B2-LEX}',null,null,null),
('mt-b2','s7','*','{B2-MED,B2-CO}',null,null,null),
('mt-b2','s8','*','{B2-LEX,B2-SOC}',null,null,null),
('mt-b2','s10','*','{B2-GRA,B2-LEX}',null,null,null),
('mt-b2','s11','*','{B2-CE,B2-PE}',null,null,null),
('mt-b2','s12','*','{B2-PO,B2-IO}',null,null,null),
('mt-b2','netiquette','*','{B2-SOC,B2-IE}',null,null,null),
('mt-b2','dos-b2-mod6','*','{B2-LEX}',null,null,null),
('mt-b2','dos-b2-mod7','*','{B2-PO,B2-GRA}',null,null,null),
('mt-b2','dos-b2-mod8','*','{B2-PE,B2-GRA}',null,null,null),
-- Parcours de conjugación
('a1-les-verbes','*','*','{A1-GRA}','Les verbes',null,'parcours-les-verbes.html'),
('a1-les-verbes','*','base',null,null,'Base y terminación',null),
('a1-les-verbes','*','er',null,null,'La chanson -ER',null),
('a1-les-verbes','*','ge',null,null,'Manger y placer',null),
('a1-les-verbes','*','f1',null,null,'Familia 1 -IR',null),
('a1-les-verbes','*','f2',null,null,'Familia 2 -IR',null),
('a1-les-verbes','*','oreja','{A1-CO,A1-FON-ART}',null,'Lo que se oye',null),
('a1-les-verbes','*','defi',null,null,'El reto',null),
('a1-premier-groupe','*','*','{A1-GRA}','Le premier groupe',null,'parcours-premier-groupe.html'),
('a1-premier-groupe','*','regla',null,null,'La regla',null),
('a1-premier-groupe','*','son','{A1-FON-ART,A1-CO}',null,'El sonido',null),
('a1-premier-groupe','*','er',null,null,'Conjugar',null),
('a1-premier-groupe','*','gc','{A1-GRA,A1-ORT}',null,'Manger y placer',null),
('a1-premier-groupe','*','ctx',null,null,'En situación',null),
('a1-premier-groupe','*','routine','{A1-GRA,A1-PE}',null,'En acción',null),
('a2-deuxieme-groupe','*','*','{A1-GRA}','Le deuxième groupe',null,'parcours-deuxieme-groupe.html'),
('a2-deuxieme-groupe','*','rappel',null,null,'être y avoir',null),
('a2-deuxieme-groupe','*','fam',null,null,'¿Segundo grupo?',null),
('a2-deuxieme-groupe','*','term',null,null,'Las terminaciones',null),
('a2-deuxieme-groupe','*','conj',null,null,'Conjugar',null),
('a2-deuxieme-groupe','*','son','{A1-FON-ART,A1-CO}',null,'Cómo suena',null),
('a2-deuxieme-groupe','*','frases',null,null,'En frases',null),
('a2-deuxieme-groupe','*','routine','{A1-GRA,A1-PE}',null,'En acción',null),
('a1-accents-ir','*','*','{A1-GRA}','Les accents et les verbes en -IR',null,'parcours-accents-ir.html'),
('a1-accents-ir','*','acc','{A1-ORT}',null,'Los acentos',null),
('a1-accents-ir','*','circ','{A1-ORT}',null,'El circunflejo',null),
('a1-accents-ir','*','regla','{A1-ORT,A1-FON-ART}',null,'¿è o é?',null),
('a1-accents-ir','*','conj',null,null,'Conjugar',null),
('a1-accents-ir','*','fam',null,null,'Dos familias -IR',null),
('a1-accents-ir','*','ir',null,null,'Conjugar -IR',null),
('a1-accents-ir','*','routine','{A1-GRA,A1-PE}',null,'En acción',null),
('a2-present','*','*','{A2-GRA}','Le présent',null,'parcours-present.html'),
('a2-present','*','regla',null,null,'La regla',null),
('a2-present','*','er',null,null,'-ER',null),
('a2-present','*','ir',null,null,'-IR',null),
('a2-present','*','irr',null,null,'Irregulares',null),
('a2-present','*','con','{A2-PE,A2-GRA}',null,'Conectores',null),
('a2-present','*','routine','{A2-PE,A2-PO}',null,'Mi rutina',null),
('a1-troisieme-groupe','*','*','{A1-GRA}','Le troisième groupe',null,'parcours-le-troisieme-groupe.html'),
('a1-troisieme-groupe','*','mapa',null,null,'Reconocer la familia de cada verbo',null),
('a1-troisieme-groupe','*','partir',null,null,'Familia partir: -tir, -mir, -vir',null),
('a1-troisieme-groupe','*','attendre',null,null,'Familia attendre: -endre, -ondre, -erdre',null),
('a1-troisieme-groupe','*','prendre',null,null,'Familia prendre',null),
('a1-troisieme-groupe','*','oir',null,null,'Familia -OIR: pouvoir, vouloir, valoir, devoir',null),
('a1-troisieme-groupe','*','grands',null,null,'Los grandes: être, avoir, aller, faire, dire',null),
('a1-troisieme-groupe','*','ir',null,null,'Repaso: finir o partir',null),
('a1-troisieme-groupe','*','oreille','{A1-CO,A1-FON-ART}',null,'Lo que se oye',null),
('a1-troisieme-groupe','*','defi','{A1-GRA,A2-GRA}',null,'El reto',null),
('a1-ma-journee','*','*','{A1-GRA,A1-CE}','Ma journée',null,'ma-journee-troisieme-groupe.html'),
('a1-ma-journee','*','produccion','{A1-PE,A1-GRA}',null,'Et toi ? Mi propia journée',null),
-- Cartas
('a1-pere-noel','*','*','{A1-PE}','Ma lettre au Père Noël',null,'lettre-pere-noel.html'),
('a1-pere-noel','*','lire','{A1-CE}',null,'Leer una carta',null),
('a1-pere-noel','*','mots','{A1-LEX}',null,'Las palabras',null),
('a1-pere-noel','*','parties','{A1-CE,A1-SOC}',null,'Las partes',null),
('a1-pere-noel','*','articles','{A1-GRA}',null,'un, une, des',null),
('a1-pere-noel','*','sons','{A1-FON-ART}',null,'Los sonidos',null),
('a1-pere-noel','*','lettre','{A1-PE,A1-SOC}',null,'Mi carta',null),
('voeux-2027','*','*','{A1-PE}','Mes vœux 2027',null,'voeux-2027.html'),
('voeux-2027','*','lire','{A1-CE}',null,'Leer una carta',null),
('voeux-2027','*','mots','{A1-LEX}',null,'Las palabras',null),
('voeux-2027','*','formules','{A1-SOC}',null,'Las fórmulas',null),
('voeux-2027','*','possessifs','{A1-GRA}',null,'ma, mon, mes',null),
('voeux-2027','*','sons','{A1-FON-ART}',null,'Los sonidos',null),
('voeux-2027','*','lettre','{A1-PE,A1-SOC,A1-IE}',null,'Mi carta',null),
-- Le Corbeau et le Renard · lectura y decodificación (cada frase marcada y transcrita)
('corbeau-decodage','*','*','{A1-FON-ART,A1-CE}','Le Corbeau et le Renard, je décode',null,'corbeau-renard-decodage.html'),
('corbeau-decodage','frase-01','*',null,null,'Frase 1 decodificada',null),
('corbeau-decodage','frase-02','*',null,null,'Frase 2 decodificada',null),
('corbeau-decodage','frase-03','*',null,null,'Frase 3 decodificada',null),
('corbeau-decodage','frase-04','*',null,null,'Frase 4 decodificada',null),
('corbeau-decodage','frase-05','*',null,null,'Frase 5 decodificada',null),
('corbeau-decodage','frase-06','*',null,null,'Frase 6 decodificada',null),
('corbeau-decodage','frase-07','*',null,null,'Frase 7 decodificada',null),
('corbeau-decodage','frase-08','*',null,null,'Frase 8 decodificada',null),
('corbeau-decodage','frase-09','*',null,null,'Frase 9 decodificada',null),
('corbeau-decodage','frase-10','*',null,null,'Frase 10 decodificada',null),
('corbeau-decodage','frase-11','*',null,null,'Frase 11 decodificada',null),
('corbeau-decodage','frase-12','*',null,null,'Frase 12 decodificada',null),
-- Grabaciones
('voz:*','*','*','{A1-FON-ART}','Les sons à voix haute',null,'fonetica-vocales.html'),
('voz:portrait-sonore','*','*','{A1-PO,A1-FON-ART}','Mon portrait sonore',null,'portrait-sonore.html'),
('voz:corbeau-renard','*','*','{A1-FON-PROS,A1-FON-ART}','Le Corbeau et le Renard',null,'corbeau-renard.html'),
('voz:corbeau-renard-frases','*','*','{A1-FON-PROS,A1-FON-ART}','Le Corbeau et le Renard, phrase par phrase',null,'corbeau-renard-immersif.html'),
('voz:lettre-noel-frases','*','*','{A1-FON-PROS,A1-FON-ART}','Ma lettre de Noël à voix haute',null,'lettre-noel-voix.html'),
('voz:corbeau-decodage','*','*','{A1-FON-PROS,A1-FON-ART}','Le Corbeau et le Renard, je décode et je lis',null,'corbeau-renard-decodage.html'),
-- Logros que Miguel anota en clase
('clase','*','*',null,'En clase con Miguel',null,null)
on conflict (clave, ficha, ejercicio) do update set descriptores = excluded.descriptores, material = excluded.material,
  etiqueta = excluded.etiqueta, url = excluded.url;

-- La fila más concreta manda; cada campo se toma de la primera fila que lo tenga.
create or replace function public.logro_info(p_origen text, p_clave text, p_ficha text, p_ejercicio text)
returns jsonb language sql stable security invoker set search_path = public as $$
  with c as (
    select m.*, ((m.ejercicio <> '*')::int * 4 + (m.ficha <> '*')::int * 2 + (m.clave not in ('*','voz:*'))::int) as peso
      from logros_mapa m
     where (case when p_origen = 'voz' then m.clave in ('voz:' || p_clave, 'voz:*')
                 when p_origen = 'docente' then m.clave = 'clase'
                 else m.clave in (p_clave, '*') end)
       and m.ficha in (p_ficha, '*') and m.ejercicio in (p_ejercicio, '*')
  )
  select jsonb_build_object(
    'descriptores', (select to_jsonb(descriptores) from c where descriptores is not null order by peso desc limit 1),
    'material',     (select material  from c where material  is not null order by peso desc limit 1),
    'etiqueta',     (select etiqueta  from c where etiqueta  is not null order by peso desc limit 1),
    'url',          (select url       from c where url       is not null order by peso desc limit 1),
    'umbral',       coalesce((select umbral from c where umbral is not null order by peso desc limit 1), 0.8))
$$;

-- ---------------------------------------------------------------------------
-- 3. Los logros
-- ---------------------------------------------------------------------------
create table if not exists public.logros (
  id               uuid primary key default gen_random_uuid(),
  estudiante_id    uuid not null references public.profiles(id) on delete cascade,
  origen           text not null check (origen in ('ficha','voz','docente')),
  clave            text not null,
  ficha            text not null default '',
  ejercicio        text not null default '',
  bien             int  not null default 0,     -- del mejor intento
  total            int  not null default 0,
  primera          numeric,                     -- proporción en el primer intento
  mejor            numeric,
  ultima           numeric,
  intentos         int  not null default 0,
  conseguido       boolean not null default false,
  conseguido_en    timestamptz,                 -- la primera vez que se alcanzó
  primer_intento   timestamptz not null default now(),
  ultimo_intento   timestamptz not null default now(),
  historial        jsonb not null default '[]'::jsonb,   -- los últimos 40 intentos
  validado_docente boolean not null default false,
  a_refaire        boolean not null default false,
  nota_docente     text,
  titulo           text,                        -- solo en los logros que anota Miguel
  descriptores     text[],                      -- ídem; si no, manda logros_mapa
  unique (estudiante_id, origen, clave, ficha, ejercicio)
);
comment on table public.logros is
  'Álbum de logros: un registro por etapa, ficha, grabación o logro de clase. Guarda la fecha del primer éxito, el mejor resultado y el historial de intentos, base del descriptivo de competencias de fin de ciclo.';
create index if not exists logros_estudiante_fecha on public.logros (estudiante_id, conseguido_en desc);
alter table public.logros enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='logros' and policyname='logros: los ve su dueño, su familia y el docente') then
    create policy "logros: los ve su dueño, su familia y el docente" on public.logros for select to authenticated
      using (estudiante_id = auth.uid() or public.es_docente() or public.es_admin()
             or exists (select 1 from tutorias t where t.representante_id = auth.uid() and t.estudiante_id = logros.estudiante_id));
  end if;
  if not exists (select 1 from pg_policies where tablename='logros' and policyname='logros: los gestiona el docente') then
    create policy "logros: los gestiona el docente" on public.logros for all to authenticated
      using (public.es_docente() or public.es_admin()) with check (public.es_docente() or public.es_admin());
  end if;
end $$;
-- El alumno no escribe aquí directamente: sus logros nacen de lo que guarda.
-- El docente valida, anota o retira (la política deja solo al docente).
grant select on public.logros to authenticated;
grant update, delete on public.logros to authenticated;

-- ---------------------------------------------------------------------------
-- 4. Disparadores: de lo que el alumno guarda, al álbum
-- ---------------------------------------------------------------------------
create or replace function public.logro_desde_ficha()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_r numeric; v_umbral numeric; v_t timestamptz := coalesce(new.actualizado, now()); v_ok boolean;
begin
  -- Al entrar, fichas-sync vuelve a subir lo ya resuelto: si nada cambió, no es un intento nuevo.
  if tg_op = 'UPDATE' and new.bien is not distinct from old.bien and new.total is not distinct from old.total
     and new.texto is not distinct from old.texto then
    return new;
  end if;
  if coalesce(new.total, 0) > 0 then
    v_r := least(1, greatest(0, coalesce(new.bien, 0)::numeric / new.total));
  elsif nullif(btrim(coalesce(new.texto, '')), '') is not null then
    v_r := 1;                       -- un texto escrito y enviado
  else
    return new;
  end if;
  v_umbral := (public.logro_info('ficha', new.clave, coalesce(new.ficha, ''), coalesce(new.ejercicio, ''))->>'umbral')::numeric;
  v_ok := v_r >= v_umbral;
  insert into logros as l (estudiante_id, origen, clave, ficha, ejercicio, bien, total, primera, mejor, ultima,
                           intentos, conseguido, conseguido_en, primer_intento, ultimo_intento, historial)
  values (new.estudiante_id, 'ficha', new.clave, coalesce(new.ficha, ''), coalesce(new.ejercicio, ''),
          coalesce(new.bien, 0), coalesce(new.total, 0), v_r, v_r, v_r, 1, v_ok, case when v_ok then v_t end, v_t, v_t,
          jsonb_build_array(jsonb_build_object('t', v_t, 'b', coalesce(new.bien, 0), 'n', coalesce(new.total, 0))))
  on conflict (estudiante_id, origen, clave, ficha, ejercicio) do update set
    bien  = case when excluded.mejor >= coalesce(l.mejor, 0) then excluded.bien  else l.bien  end,
    total = case when excluded.mejor >= coalesce(l.mejor, 0) then excluded.total else l.total end,
    mejor = greatest(coalesce(l.mejor, 0), excluded.mejor),
    ultima = excluded.ultima,
    intentos = l.intentos + 1,
    conseguido = l.conseguido or excluded.conseguido,
    conseguido_en = coalesce(l.conseguido_en, excluded.conseguido_en),
    ultimo_intento = excluded.ultimo_intento,
    historial = (case when jsonb_array_length(l.historial) >= 40 then l.historial - 0 else l.historial end) || excluded.historial;
  return new;
exception when others then
  raise warning 'logro_desde_ficha: %', sqlerrm;
  return new;
end $$;
revoke all on function public.logro_desde_ficha() from public, anon;

create or replace trigger logro_desde_ficha after insert or update on public.fichas_avance
  for each row execute function public.logro_desde_ficha();

create or replace function public.logro_desde_voz()
returns trigger language plpgsql security definer set search_path = public as $$
declare v_t timestamptz;
begin
  if tg_op = 'DELETE' then
    -- Las páginas suben la toma nueva antes de borrar la anterior: solo si no queda ninguna, deja de contar.
    if not exists (select 1 from grabaciones g where g.estudiante_id = old.estudiante_id and g.ejercicio = old.ejercicio
                     and coalesce(g.item, '') = coalesce(old.item, '')) then
      update logros set conseguido = false
       where estudiante_id = old.estudiante_id and origen = 'voz' and clave = old.ejercicio and ficha = coalesce(old.item, '');
    end if;
    return old;
  end if;
  if tg_op = 'UPDATE' then
    if new.valoracion is not distinct from old.valoracion then return new; end if;
    update logros set validado_docente = (validado_docente or new.valoracion = 'bien'),
                      a_refaire = (new.valoracion = 'repetir')
     where estudiante_id = new.estudiante_id and origen = 'voz' and clave = new.ejercicio and ficha = coalesce(new.item, '');
    return new;
  end if;
  v_t := coalesce(new.enviado_en, now());
  insert into logros as l (estudiante_id, origen, clave, ficha, ejercicio, bien, total, primera, mejor, ultima,
                           intentos, conseguido, conseguido_en, primer_intento, ultimo_intento, historial,
                           validado_docente, a_refaire)
  values (new.estudiante_id, 'voz', new.ejercicio, coalesce(new.item, ''), '', 1, 1, 1, 1, 1, 1, true, v_t, v_t, v_t,
          jsonb_build_array(jsonb_build_object('t', v_t, 's', new.segundos)),
          coalesce(new.valoracion = 'bien', false), coalesce(new.valoracion = 'repetir', false))
  on conflict (estudiante_id, origen, clave, ficha, ejercicio) do update set
    intentos = l.intentos + 1, conseguido = true, a_refaire = false,
    conseguido_en = coalesce(l.conseguido_en, excluded.conseguido_en),
    ultimo_intento = excluded.ultimo_intento,
    historial = (case when jsonb_array_length(l.historial) >= 40 then l.historial - 0 else l.historial end) || excluded.historial;
  return new;
exception when others then
  raise warning 'logro_desde_voz: %', sqlerrm;
  if tg_op = 'DELETE' then return old; end if;
  return new;
end $$;
revoke all on function public.logro_desde_voz() from public, anon;

create or replace trigger logro_desde_voz after insert or update of valoracion or delete on public.grabaciones
  for each row execute function public.logro_desde_voz();

-- ---------------------------------------------------------------------------
-- 5. Lo ya resuelto antes de hoy también entra al álbum (solo inserta)
-- ---------------------------------------------------------------------------
insert into public.logros (estudiante_id, origen, clave, ficha, ejercicio, bien, total, primera, mejor, ultima,
                           intentos, conseguido, conseguido_en, primer_intento, ultimo_intento, historial)
select f.estudiante_id, 'ficha', f.clave, coalesce(f.ficha, ''), coalesce(f.ejercicio, ''), f.bien, f.total, r, r, r, 1,
       r >= u, case when r >= u then f.actualizado end, f.actualizado, f.actualizado,
       jsonb_build_array(jsonb_build_object('t', f.actualizado, 'b', f.bien, 'n', f.total))
  from (select fa.*,
               case when coalesce(fa.total, 0) > 0 then least(1, greatest(0, coalesce(fa.bien, 0)::numeric / fa.total)) else 1 end as r,
               (public.logro_info('ficha', fa.clave, coalesce(fa.ficha, ''), coalesce(fa.ejercicio, ''))->>'umbral')::numeric as u
          from fichas_avance fa
         where coalesce(fa.total, 0) > 0 or nullif(btrim(coalesce(fa.texto, '')), '') is not null) f
on conflict (estudiante_id, origen, clave, ficha, ejercicio) do nothing;

insert into public.logros (estudiante_id, origen, clave, ficha, ejercicio, bien, total, primera, mejor, ultima,
                           intentos, conseguido, conseguido_en, primer_intento, ultimo_intento, historial,
                           validado_docente, a_refaire)
select g.estudiante_id, 'voz', g.ejercicio, coalesce(g.item, ''), '', 1, 1, 1, 1, 1, count(*), true,
       min(g.enviado_en), min(g.enviado_en), max(g.enviado_en),
       jsonb_agg(jsonb_build_object('t', g.enviado_en, 's', g.segundos) order by g.enviado_en),
       bool_or(g.valoracion = 'bien'), bool_and(coalesce(g.valoracion, '') = 'repetir')
  from grabaciones g
 group by g.estudiante_id, g.ejercicio, coalesce(g.item, '')
on conflict (estudiante_id, origen, clave, ficha, ejercicio) do nothing;

-- ---------------------------------------------------------------------------
-- 6. Descriptivos de competencias de fin de ciclo o de paquete
-- ---------------------------------------------------------------------------
create table if not exists public.descriptivos_ciclo (
  id            uuid primary key default gen_random_uuid(),
  estudiante_id uuid not null references public.profiles(id) on delete cascade,
  ciclo         text not null,           -- nombre del ciclo o del paquete
  nivel         text,
  desde         date not null,
  hasta         date not null,
  contenido     jsonb not null,          -- foto del estado de cada descriptor al cerrarlo
  sintesis      text,                    -- la carta de Miguel, en prosa
  publicado     boolean not null default false,
  creado_en     timestamptz not null default now(),
  actualizado_en timestamptz not null default now(),
  publicado_en  timestamptz
);
comment on table public.descriptivos_ciclo is
  'Descriptivo de competencias al cierre de cada ciclo o paquete. Nace sin publicar: el alumno y su familia lo ven cuando Miguel lo publica.';
create index if not exists descriptivos_estudiante on public.descriptivos_ciclo (estudiante_id, hasta desc);
alter table public.descriptivos_ciclo enable row level security;
do $$ begin
  if not exists (select 1 from pg_policies where tablename='descriptivos_ciclo' and policyname='descriptivos: los gestiona el docente') then
    create policy "descriptivos: los gestiona el docente" on public.descriptivos_ciclo for all to authenticated
      using (public.es_docente() or public.es_admin()) with check (public.es_docente() or public.es_admin());
  end if;
  if not exists (select 1 from pg_policies where tablename='descriptivos_ciclo' and policyname='descriptivos: los publicados los ve su dueño y su familia') then
    create policy "descriptivos: los publicados los ve su dueño y su familia" on public.descriptivos_ciclo for select to authenticated
      using (publicado and (estudiante_id = auth.uid()
             or exists (select 1 from tutorias t where t.representante_id = auth.uid() and t.estudiante_id = descriptivos_ciclo.estudiante_id)));
  end if;
end $$;
grant select on public.descriptivos_ciclo to authenticated;
grant insert, update, delete on public.descriptivos_ciclo to authenticated;  -- la política deja solo al docente

-- ---------------------------------------------------------------------------
-- 7. Lectura del álbum: el propio alumno, su familia o el docente
-- ---------------------------------------------------------------------------
create or replace function public.album_de(p_estudiante uuid default null)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_yo uuid := auth.uid(); v_est uuid; v_doc boolean; v_nombre text; v_pref text; v_nivel text; v_curso text; v_grupo jsonb;
begin
  if v_yo is null then return jsonb_build_object('error', 'sin sesión'); end if;
  v_est := coalesce(p_estudiante, v_yo);
  v_doc := public.es_docente() or public.es_admin();
  if not (v_est = v_yo or v_doc or exists (select 1 from tutorias t where t.representante_id = v_yo and t.estudiante_id = v_est)) then
    return jsonb_build_object('error', 'sin permiso');
  end if;
  select nombre_completo, nombre_preferido into v_nombre, v_pref from profiles where id = v_est;
  select c.nivel, c.nombre, jsonb_build_object('id', g.id, 'codigo', g.codigo, 'inicio', g.fecha_inicio, 'fin', g.fecha_fin)
    into v_nivel, v_curso, v_grupo
    from inscripciones i join grupos g on g.id = i.grupo_id join cursos c on c.id = g.curso_id
   where i.estudiante_id = v_est
   order by g.fecha_inicio desc nulls last, g.created_at desc limit 1;

  return jsonb_build_object(
    'estudiante', jsonb_build_object('id', v_est, 'nombre', v_nombre, 'preferido', v_pref,
                                     'nivel', case when v_nivel in ('A1','A2','B1','B2','C1') then v_nivel when v_nivel = 'A0' then 'A1' end,
                                     'curso', v_curso, 'grupo', v_grupo),
    'docente', v_doc,
    'descriptores', (select coalesce(jsonb_agg(to_jsonb(d) order by d.nivel, d.orden), '[]'::jsonb) from descriptores_mcer d),
    'logros', (
      select coalesce(jsonb_agg(x order by x->>'fecha' desc nulls last), '[]'::jsonb) from (
        select jsonb_build_object(
          'id', l.id, 'origen', l.origen, 'clave', l.clave, 'ficha', l.ficha, 'ejercicio', l.ejercicio,
          'bien', l.bien, 'total', l.total, 'primera', l.primera, 'mejor', l.mejor, 'intentos', l.intentos,
          'conseguido', l.conseguido and not l.a_refaire, 'a_refaire', l.a_refaire, 'validado', l.validado_docente,
          'fecha', coalesce(l.conseguido_en, l.ultimo_intento), 'conseguido_en', l.conseguido_en,
          'primer_intento', l.primer_intento, 'ultimo_intento', l.ultimo_intento,
          'nota', l.nota_docente,
          'titulo', coalesce(l.titulo, i->>'etiqueta',
                             (select fc.titulo from fichas_catalogo fc where fc.clave = l.clave and fc.ficha = l.ficha limit 1)),
          'material', coalesce(i->>'material',
                               (select fc.titulo from fichas_catalogo fc where fc.clave = l.clave and fc.ficha = l.ficha limit 1)),
          'ficha_titulo', (select fc.titulo from fichas_catalogo fc where fc.clave = l.clave and fc.ficha = l.ficha limit 1),
          'url', i->>'url',
          'descriptores', coalesce(to_jsonb(l.descriptores), i->'descriptores', '[]'::jsonb),
          'historial', case when v_doc then l.historial end) as x
          from logros l, lateral (select public.logro_info(l.origen, l.clave, l.ficha, l.ejercicio) as i) li
         where l.estudiante_id = v_est
      ) s),
    'descriptivos', (
      select coalesce(jsonb_agg(jsonb_build_object('id', d.id, 'ciclo', d.ciclo, 'nivel', d.nivel, 'desde', d.desde,
                                'hasta', d.hasta, 'publicado', d.publicado, 'publicado_en', d.publicado_en) order by d.hasta desc), '[]'::jsonb)
        from descriptivos_ciclo d where d.estudiante_id = v_est and (d.publicado or v_doc)));
end $$;
revoke all on function public.album_de(uuid) from public, anon;
grant execute on function public.album_de(uuid) to authenticated;

-- ---------------------------------------------------------------------------
-- 8. Herramientas del docente
-- ---------------------------------------------------------------------------
-- Lista de alumnos con su álbum, para el panel.
create or replace function public.album_alumnos()
returns jsonb language plpgsql stable security definer set search_path = public as $$
begin
  if not (public.es_docente() or public.es_admin()) then raise exception 'Solo el docente.'; end if;
  return (
    select coalesce(jsonb_agg(x order by x->>'nombre'), '[]'::jsonb) from (
      select jsonb_build_object('id', p.id, 'nombre', coalesce(p.nombre_completo, ''), 'preferido', p.nombre_preferido,
               'grupo', (select g.codigo from inscripciones i join grupos g on g.id = i.grupo_id
                          where i.estudiante_id = p.id order by g.fecha_inicio desc nulls last, g.created_at desc limit 1),
               'nivel', (select c.nivel from inscripciones i join grupos g on g.id = i.grupo_id join cursos c on c.id = g.curso_id
                          where i.estudiante_id = p.id order by g.fecha_inicio desc nulls last, g.created_at desc limit 1),
               'logros', (select count(*) from logros l where l.estudiante_id = p.id and l.conseguido and not l.a_refaire),
               'intentos', (select coalesce(sum(l.intentos), 0) from logros l where l.estudiante_id = p.id),
               'por_validar', (select count(*) from logros l where l.estudiante_id = p.id and l.origen = 'voz' and not l.validado_docente and not l.a_refaire),
               'ultimo', (select max(l.ultimo_intento) from logros l where l.estudiante_id = p.id),
               'descriptivos', (select count(*) from descriptivos_ciclo d where d.estudiante_id = p.id)) as x
        from profiles p
       where p.role = 'estudiante'
         and exists (select 1 from inscripciones i where i.estudiante_id = p.id)) s);
end $$;
revoke all on function public.album_alumnos() from public, anon;
grant execute on function public.album_alumnos() to authenticated;

-- Un logro observado en clase («leyó en voz alta tres estrofas de su carta»).
create or replace function public.logro_de_clase(p_estudiante uuid, p_titulo text, p_descriptores text[],
                                                 p_fecha date default current_date, p_nota text default null)
returns uuid language plpgsql security definer set search_path = public as $$
declare v_id uuid; v_t timestamptz := (coalesce(p_fecha, current_date)::timestamp + time '12:00') at time zone 'America/Mexico_City';
begin
  if not (public.es_docente() or public.es_admin()) then raise exception 'Solo el docente.'; end if;
  if nullif(btrim(p_titulo), '') is null then raise exception 'Falta el título del logro.'; end if;
  insert into logros (estudiante_id, origen, clave, ficha, ejercicio, bien, total, primera, mejor, ultima, intentos,
                      conseguido, conseguido_en, primer_intento, ultimo_intento, validado_docente, titulo, descriptores, nota_docente)
  values (p_estudiante, 'docente', 'clase', gen_random_uuid()::text, '', 1, 1, 1, 1, 1, 1, true, v_t, v_t, v_t, true,
          btrim(p_titulo), p_descriptores, nullif(btrim(coalesce(p_nota, '')), ''))
  returning id into v_id;
  return v_id;
end $$;
revoke all on function public.logro_de_clase(uuid, text, text[], date, text) from public, anon;
grant execute on function public.logro_de_clase(uuid, text, text[], date, text) to authenticated;

-- Estado de cada descriptor en un periodo: la base del descriptivo de fin de ciclo.
--   consolidado: al menos tres logros, con una media del mejor resultado de 85 % o más,
--                o al menos dos logros validados por el docente
--   adquirido:   al menos un logro conseguido
--   en curso:    intentos sin llegar todavía al logro
create or replace function public.descriptivo_calcular(p_estudiante uuid, p_desde date, p_hasta date)
returns jsonb language plpgsql stable security definer set search_path = public as $$
declare v_desde timestamptz; v_hasta timestamptz; v_res jsonb;
begin
  if not (public.es_docente() or public.es_admin()) then raise exception 'Solo el docente.'; end if;
  v_desde := (p_desde::timestamp) at time zone 'America/Mexico_City';
  v_hasta := ((p_hasta + 1)::timestamp) at time zone 'America/Mexico_City';
  with l as (
      select x.*, c.cod
        from logros x
        cross join lateral jsonb_array_elements_text(coalesce(to_jsonb(x.descriptores),
                     public.logro_info(x.origen, x.clave, x.ficha, x.ejercicio)->'descriptores', '[]'::jsonb)) as c(cod)
       where x.estudiante_id = p_estudiante
         and x.ultimo_intento >= v_desde and x.primer_intento < v_hasta
    ), r as (
      select cod,
             count(*) filter (where conseguido and not a_refaire) as logros,
             count(*) filter (where conseguido and not a_refaire and validado_docente) as validados,
             sum(intentos) as intentos,
             round(avg(mejor) filter (where conseguido and not a_refaire) * 100) as media,
             round(avg(primera) * 100) as primera,
             round(avg(mejor) * 100) as mejor,
             min(conseguido_en) as desde,
             max(coalesce(conseguido_en, ultimo_intento)) as hasta
        from l group by cod
    )
    select jsonb_build_object(
      'desde', p_desde, 'hasta', p_hasta,
      'totales', jsonb_build_object(
          'logros', (select count(*) from logros x where x.estudiante_id = p_estudiante and x.conseguido and not x.a_refaire
                       and x.conseguido_en >= v_desde and x.conseguido_en < v_hasta),
          'intentos', (select coalesce(sum(x.intentos), 0) from logros x where x.estudiante_id = p_estudiante
                       and x.ultimo_intento >= v_desde and x.primer_intento < v_hasta)),
      'descriptores', coalesce((
        select jsonb_agg(jsonb_build_object(
                 'codigo', d.codigo, 'nivel', d.nivel, 'dominio', d.dominio, 'escala', d.escala, 'es_capaz', d.es_capaz,
                 'logros', r.logros, 'validados', r.validados, 'intentos', r.intentos, 'media', r.media,
                 'primera', r.primera, 'mejor', r.mejor, 'desde', r.desde, 'hasta', r.hasta,
                 'estado', case when (r.logros >= 3 and r.media >= 85) or r.validados >= 2 then 'consolidado'
                                when r.logros >= 1 then 'adquirido' else 'en-curso' end)
               order by d.nivel, d.orden)
          from r join descriptores_mcer d on d.codigo = r.cod), '[]'::jsonb))
    into v_res;
  return v_res;
end $$;
revoke all on function public.descriptivo_calcular(uuid, date, date) from public, anon;
grant execute on function public.descriptivo_calcular(uuid, date, date) to authenticated;
