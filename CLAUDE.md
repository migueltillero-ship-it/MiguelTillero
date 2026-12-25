# Notas del proyecto

## Cómo entregar el trabajo

**Siempre, sin excepción, cuando algo requiera una acción de Miguel fuera de este
chat, hay que darle las dos cosas juntas:**

1. **La dirección web exacta** donde tiene que ir (enlace completo, no «ve al
   panel de X»).
2. **Lo que tiene que correr o pegar**, literal y completo.

Esto vale para SQL de Supabase, ajustes en EmailJS, cambios en GitHub y
cualquier otro panel. Nunca describir el camino de menús sin dar el enlace, y
nunca decir «ejecuta el archivo tal» sin decir dónde está y cómo copiarlo.

### Enlaces que se repiten

| Para qué | Dirección |
|---|---|
| SQL Editor de Supabase | https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/sql/new |
| Panel de EmailJS | https://dashboard.emailjs.com/admin |
| Plantilla del correo | https://dashboard.emailjs.com/admin/templates |
| Sitio publicado | https://migueltillero-ship-it.github.io/MiguelTillero/ |
| Archivos del repositorio | https://github.com/migueltillero-ship-it/MiguelTillero/blob/main/ |

Para que copie un archivo SQL largo, enlazar a su vista en GitHub, que trae
botón de copiar:
`https://github.com/migueltillero-ship-it/MiguelTillero/blob/main/supabase/<archivo>.sql`

## Contexto del sitio

- **Las clases son por Microsoft Teams** desde diciembre de 2026; Zoom ya no se
  usa. El enlace de cada grupo va en `grupo_enlaces.enlace_zoom` (la columna
  conserva el nombre antiguo para no romper las páginas; los botones dicen
  «Entrar a la clase»). La función `zoom-grabaciones` quedó apagada.
- Sitio estático en GitHub Pages. **Se publica desde `main`**: trabajar en otra
  rama no cambia nada de lo que ve el público.
- El repositorio es **público**. El gancho `.githooks/pre-commit` bloquea
  enlaces de reunión de Teams (y los antiguos de Zoom) e invitaciones de grupos de WhatsApp
  (van en `grupo_enlaces`), CLABE y códigos de depósito (van en `datos_pago`,
  solo visibles con sesión) y teléfonos o correos personales en SQL y notas.
  Nada de eso se escribe en un archivo. El gancho solo
  funciona tras `git config core.hooksPath .githooks`.
- Proyecto de Supabase en uso: `yfrdlzveleevkjqekdoq`
  («miguel-tillero-plataforma»). Hay otros tres en la cuenta, inactivos.
- Los formularios públicos envían por EmailJS (`service_uv779js`,
  `template_sp4hl5f`) **y además** guardan la solicitud en la tabla
  `prospectos` antes de intentar el correo, para que una caída del envío no
  pierda al prospecto.
- La **ficha exprés** (`registro/alta.html`) solo guarda el prospecto, sin
  cuenta. Al aprobarla en `admin.html` («Aprobar e invitar»), la función
  `supabase/functions/invitar-prospecto` le manda la invitación de Supabase
  Auth: la persona elige su contraseña en `restablecer.html?bienvenida=1` y
  entra a `mi-espacio.html` sin pasar por Inscríbete. La clave de servicio vive
  solo en la función, nunca en una página. Pruebas: `node
  --experimental-strip-types supabase/functions/invitar-prospecto/prueba.mjs`.

## Voz natural del material (Gemini)

- Toda página que lee frases en francés carga `assets/js/voz-natural.js` en el
  `<head>`. Las páginas siguen usando `speechSynthesis.speak(...)`; ese archivo
  lo intercepta y hace sonar una voz de Gemini guardada en el almacén público
  `voz` de Supabase. Si falla, suena la mejor voz francesa del navegador.
  **Una página nueva con audio también lleva esa línea.**
- La primera vez que se pide una frase la genera la función
  `supabase/functions/voz` (sin JWT) y la guarda; después carga directo.
- La clave vive solo en los secretos de Supabase (`GEMINI_API_KEY`), la pone
  Miguel en https://supabase.com/dashboard/project/yfrdlzveleevkjqekdoq/functions/secrets
  y nunca se pide ni se escribe en un archivo. Azure se descartó (dic 2026): el
  portal no le dejaba iniciar sesión.
- Plan gratuito de Gemini: unas 3 frases por minuto por modelo; la función
  pasa al siguiente modelo cuando uno llega al límite, y cada frase se genera
  una sola vez.
- Voz de todo el sitio: **Charon** (la eligió Miguel el 24 dic 2026), en
  `VOZ_POR_DEFECTO` de `voz-natural.js` (vacía = las
  páginas usan la mejor voz del aparato; solo las muestras piden Gemini). Muestras:
  `estudiantes/voces.html`. Pruebas: `node pruebas-navegador/voz-natural.js` y
  `node --experimental-strip-types supabase/functions/voz/prueba.mjs`.

## Sistema visual «Atelier Privé de Français»

### Sistema visual Atelier Privé

- Fuente única de verdad visual: `assets/css/atelier-tokens.css` (terciopelo esmeralda `#061A13`/`#0B2B20`, marfil `#F6F2EA`, oro champán `#C9A96E`, tinta oro sobre claro `#7D5F2F`, Cormorant Garamond + Plus Jakarta Sans, contornos redondeados).
- En `index.html` se conservan la distribución original del Hero, la fotografía personal de Miguel y Vanta.NET en esmeralda `#164232` sobre marfil `#F6F2EA` al 38 %.
- Prohibido reintroducir la paleta menta antigua (`#cfe6d9`), el lenguaje HUD (`.bracket`, `--scan`) o la cortinilla de vídeo `#page-transition`.

- **Fuente única de verdad: `assets/css/atelier-tokens.css`** (colores, tipos,
  radios). Un color nuevo se añade ahí, no suelto en una página. Viene de
  `propuesta.html`, la primera página hecha con este sistema.
- Zonas de lectura en **marfil** con tinta `#12211B`; zonas de presencia
  (portadas, bandas con foto, pie) en **terciopelo esmeralda**. El dorado de
  texto sobre marfil es `--at-gold-ink` (el champán `#C9A96E` sobre marfil no
  pasa AA); dentro de zonas oscuras `--gold` vuelve al champán.
- `sitio.css` conserva sus variables antiguas (`--void`, `--white`…) pero
  apuntan a los tokens; la capa «Atelier» va al final de `sitio.css`.
- Retirado en la fase 1 (diciembre de 2026): la cortinilla de vídeo
  `#page-transition`, el lenguaje HUD y Syne en las páginas públicas.
  **Vanta.NET vuelve solo en `index.html`**, a pedido de Miguel: red fina en
  esmeralda `#164232` sobre marfil, poca densidad y el lienzo al 38 %. En el
  resto de páginas sigue apagado (`arrancarVanta` sale al empezar).

## Decisiones del negocio

- **Ningún precio visible antes del primer contacto.** La cifra solo aparece
  en el paso de pago, después de enviar la inscripción. «Gratuito» sí se puede
  anunciar: no es un costo.
- **El pago nunca condiciona el acceso.** Inscribirse, entrar a la plataforma y
  aceptar el contrato funcionan sin haber pagado. El comprobante se envía
  después, subido o por WhatsApp, y lo verifica Miguel.
- El estudiante debe **aceptar el contrato y confirmar la lectura del
  reglamento** como dos actos separados, cada uno con su registro.
- **Becas: el becado no ve dinero en ninguna parte.** Se marca
  `profiles.becado = true` (lo hace el docente) y `assets/js/beca.js` oculta
  pagos, datos bancarios y cifras; su acuerdo se emite con `importe_total = 0`
  y `crear_contrato` lo redacta sin cláusulas de precio ni de pago. Al
  becado no se le hace propuesta. No se le dice que es una beca.
- **Cómo se llama a cada alumno:** `profiles.nombre_preferido` manda sobre el
  primer nombre en saludos y mensajes (p. ej. «José Ángel» cuando la persona
  usa los dos nombres). Se pone el nombre con el que se presenta, no un acortado.

## Al escribir a las familias

El registro con los padres y madres **no es el mismo** que con los estudiantes
ni el de un cobro. Es cercano, cálido y amable, y trata de lo que de verdad
importa: cómo va su hijo o su hija.

- **El dinero nunca es el asunto del mensaje.** Si hay una mensualidad
  pendiente, se menciona al final, de pasada y sin señalar: «quedó pendiente
  desde finales de octubre», no «tiene usted un pago vencido». Nunca se abre
  un mensaje con eso, nunca se pone en el asunto, y nunca se condiciona nada
  a que paguen.
- **El centro es el avance del representado**, y en concreto: qué ha
  trabajado, qué se le da bien, qué le cuesta.
- **Dar fechas concretas de los informes**, para que sepan cuándo esperar las
  apreciaciones del ciclo.
- **Nada de listas de tareas ni de tono administrativo.** Se escribe como se
  habla a la salida de clase.
- Si hace falta algo de ellos (un correo, una cuenta), se pide explicando
  para qué les sirve a ellos, no por qué lo necesita la plataforma.
- **Cuando algo falló de nuestro lado, se dice primero.** Si un recordatorio
  no llegó porque faltaba un dato, eso se cuenta antes de mencionar lo que
  quedó pendiente: una disculpa cambia por completo cómo se lee la frase
  siguiente, y además es verdad.

Esto vale para WhatsApp, para los avisos de la plataforma y para los correos.

## Fechas de clases y asistencia: se verifican, no se suponen

- **Nunca dar por dada una clase ni marcar asistencia** sin confirmarlo con
  Miguel o con el chat de la persona. Un SQL que siembra «clase del día X, con
  asistencia» a partir de lo que se creyó entender de un chat deja un dato
  falso que luego cuenta horas que no se dieron y se arrastra al acuerdo, al
  calendario y a los correos.
- **La fecha de la primera clase de cada estudiante se confirma antes de
  escribirla** en el acuerdo, el calendario, la asistencia o un correo, y se
  guarda en la propia plataforma (no en archivos del chat, que no sobreviven
  a un reinicio de la sesión y no se suben al repositorio).
- Si Miguel manda un chat, se lee ahí mismo y se anotan en la plataforma las
  fechas y horas **acordadas**, con el día exacto (no «el sábado»), antes de
  construir nada encima.
- Un cambio de fecha toca cuatro sitios a la vez: **asistencia**, **calendario
  de la plataforma**, **texto del acuerdo** y **invitaciones de Google
  Calendar**. Revisar los cuatro y también los borradores de correo pendientes.

## Cursos nuevos: siempre empiezan por el Módulo 1

- **Todo curso particular empieza por el módulo introductorio** de fonética:
  vocales una por una y compuestas, nasales, silbantes, lectoescritura, acento,
  ritmo y silabación. **También quien ya sabe francés.** En la base es el plan
  `modulo-introductorio` («Módulo 1 · Introducción: las bases del francés») y
  sus materiales son los de fonética (vocales y «Les sons et les voyelles»).
- **No se pone nivel (A1, B1…) a quien todavía no se ha ubicado**: el curso se
  llama «Curso particular de <nombre>» y queda sin nivel hasta la evaluación.
- **La puesta en marcha, en este orden**, y nada antes de que el estudiante
  confirme por escrito sus horas y su horario:
  1. Acuerdo con `crear_acuerdo_desde_prospecto`, con el plan del Módulo 1 ya
     asignado (después de emitido, el plan no se puede cambiar sin rehacerlo).
  2. Calendario del grupo (sesiones y horario) y enlace de Teams en
     `grupo_enlaces`.
  3. Evento en Google Calendar **creado sin invitados y con el enlace de Teams
     en la ubicación**; el invitado se añade después (si se invita al crearlo,
     Google le pega un Google Meet que no se usa).
  4. Un solo correo con fecha y hora, enlace de Teams, acceso a su espacio,
     acuerdo por aceptar y el pago (sin condicionar nada).
  5. Se anota la confirmación, con fecha y hora exactas, en las notas de su
     acuerdo y de su ficha de solicitud.

## Comentarios de las notas: el modelo de Miguel

Los comentarios de cada nota los leen el estudiante y su familia, y se tratan
como una carta, no como una nota al margen. Siempre en **prosa corrida, sin
listas ni viñetas**, de **más de cinco líneas**, con **párrafos bien separados**
por una línea en blanco, cordiales y pulidos. Estructura en cuatro bloques:

1. **Reconocimiento y validación afectiva.** Saludo cordial, mención explícita de
   la evaluación y felicitación sincera por la disposición, el compromiso y el
   esfuerzo.
2. **Recomendaciones técnicas prioritarias.** Dos aspectos esenciales a mejorar,
   explicados en prosa: por qué importan y cómo ejercitarlos de forma natural.
3. **Elevación discursiva.** Hacia dónde crecer (conectores, tiempos verbales,
   subordinación, léxico), adaptado al nivel de la persona.
4. **Cierre motivacional.** Confianza en sus capacidades, invitación a seguir
   practicando, tanto en la plataforma como en clase, y respaldo del docente.

Lo que dice cada comentario sale de lo que Miguel observó de esa persona; no se
rellena con generalidades ni se repite el mismo texto para dos estudiantes. En
las páginas se muestran con los saltos de párrafo respetados y justificados.

## Al escribir

- Comentarios y textos de cara al usuario **en español**, explicando el porqué
  de una decisión, no lo que ya dice el código.
- Verificar en un navegador real antes de dar algo por hecho, y decir qué se
  comprobó.
- **Sin guiones largos (—) en ningún texto**: ni en páginas, ni en mensajes,
  ni en correos, ni en estas notas. Se usan comas, paréntesis o dos puntos.

## Al escribir a los alumnos

- Mensajes **naturales, cariñosos y cercanos**, como se habla en clase. Sin
  horas exactas al minuto ni detalles técnicos de la plataforma.
- **Nada de lenguaje negativo** ni frases que insinúen desorden o confusión
  («para que no te enredes», «para evitar problemas»). Se dice lo que sí se
  hace, en positivo.
- El único WhatsApp de Miguel es **el que ya muestra el sitio**. Cualquier otro
  número que aparezca en chats o notas no es suyo y no se usa.

## Sobre Miguel

- Miguel **ya no es director de la Alianza Francesa**. No se le propone nada
  para la Alianza ni se usa ese título en ninguna parte; de ese tema solo se
  tocan los documentos que él mismo pida.

## Clases: libro, fonética y registro

- **La planificación y las presentaciones siguen la secuencia del libro**, en
  su orden, e incluyen todo texto, audio y vídeo que el libro trae para esa
  parte. No se saltan ni se reordenan actividades.
- **Regla nasal de Miguel:** AN, EN, IN y UN se enseñan y se pronuncian todas
  como «un» (una sola nasal abierta). No se favorece ninguna nasalidad
  regional ni se introduce la distinción entre ellas. Al hablar de las
  nasales no se menciona ON.
- **Todas las clases van en el Google Calendar del Gmail de Miguel.** Tras
  cada clase se registra, sin excepción: asistencia, si se dio o se postergó,
  cambios de fecha u hora, contenido trabajado y tarea. Ese registro sirve
  para preparar actividades complementarias; la planificación no se toca por
  eso.

## Club Vendredi entre amis

- **La temática del club es espontánea.** No se programan temas por adelantado
  ni hay tarea automática de los miércoles: al terminar cada club, Miguel dice
  lo que se hizo y lo del viernes siguiente, y eso es lo que se prepara.
- El sitio del club vive en otro repositorio (VendrediEntreAmis).

## Actividades: formato inmersivo, de diapositiva

- **Toda actividad nueva sigue el estilo de la revisión autónoma de B2 y de
  las presentaciones**: pantalla completa, una idea por pantalla, explicación
  antes de práctica, progreso siempre a la vista, corrección inmediata y un
  balance final con recomendaciones. Las fichas de A1, A2 y B2 ya lo tienen
  con `assets/js/fichas-inmersivo.js` («Parcours immersif»).
- Los resultados se guardan en la plataforma, no solo en el navegador.

## Materiales: cada tema lleva su explicación

- **Todo tema de práctica, en cualquier curso (particulares, A1, A2.1, B2…),
  va precedido de su parte explicativa**: qué es, cómo funciona, ejemplos y
  errores típicos. Nunca ejercicios sueltos sin la explicación que los sostiene.
- En las fichas (`espace-*-fiches.js`) la explicación va en `rappels` de cada
  sección. Una sección que solo practica lo ya explicado en la misma ficha
  puede no repetirlo; una sección con un tema nuevo, nunca sin `rappels`.
- Los espacios individuales siguen la identidad de los espacios del sitio
  (cabecera de malaquita con veta y filete dorado, Cormorant Garamond y Syne,
  tonos de `assets/css/fichas-ejercicios.css`), no plantillas ajenas. Miguel
  pidió en noviembre de 2026 pasar de la identidad anterior (grafito con
  Playfair y Lato) a esta, la misma del resto del sitio. Los hubs, los
  paneles y el espacio B2 particular ya están migrados.
- **Ningún dato personal en las páginas de un alumno.** El repositorio es
  público: el HTML se lee aunque la página pida sesión. Un espacio individual
  es una plantilla sin nombre (`estudiantes/espace-b2-particulier.html`) y sus
  datos (sesiones, competencias, poemas, horario) van en `textos_estudiante`
  (tipo `espace` o `poema`), que solo lee el propio alumno con su sesión y el
  docente. Para cambiar el calendario se edita esa fila, no el archivo.
- **El espacio digital de cada alumno particular** es `estudiantes/mon-espace.html`
  (el enlace que se le manda): con su sesión muestra su nombre, su curso, el
  botón de la clase, sus clases y horas, su asistencia y los materiales. Los
  contenidos de base del Módulo 1 van en `materiales` **sin grupo**, para que
  los vean todos; lo propio de un alumno, con su `grupo_id`. La presentación de
  clase del Módulo 1 es `estudiantes/parcours-des-sons.html`.

## Cómo trabajamos con el código

- **Antes de cada commit**, correr `python pruebas-navegador/revisar-sitio.py`
  y no publicar con errores. La misma revisión corre sola en GitHub con cada
  cambio (`.github/workflows/revisar.yml`); si sale en rojo, se corrige en el
  siguiente commit.
- **Cambios pequeños y verificados** pueden ir directo a `main`. Lo que toca
  muchas páginas a la vez, la base de datos o el acceso de los alumnos va en
  una rama `claude/<tema>` con su pull request, para que la revisión corra
  antes de que llegue al público. Al fundir una rama, se borra.
- **Nada se copia en varias páginas.** Un bloque de JavaScript o CSS que sirve
  a más de una página va en `assets/js/` o `assets/css/` y se enlaza. Deuda
  conocida: el script común de ~41 KB (fondo 3D, menú, enrutador, formularios,
  intro) está copiado en 17 páginas; cuando haya que tocarlo, primero se
  extrae a `assets/js/sitio-comun.js`, página por página y probando cada una.
- **SQL nuevo, seguro por defecto.** Toda vista se crea
  `with (security_invoker = true)`, y toda función `security definer` lleva
  `revoke all ... from public, anon` y luego el `grant` justo que necesita. Si
  algo debe verse sin sesión, se dice en un comentario por qué.
- **Archivos pesados**: un vídeo de más de 8 MB se comprime antes de subirlo.
  El repositorio ronda los 300 MB y GitHub Pages admite hasta 1 GB.
- **Ejemplos en formularios**: teléfonos y correos de ejemplo claramente
  inventados (`961 000 0000`, `nombre@correo.com`), nunca uno que parezca real.
