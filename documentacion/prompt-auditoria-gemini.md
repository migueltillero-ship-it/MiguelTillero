# Prompt de auditoría para Gemini

Cómo usarlo:

1. En Gemini, pulsa **+ → Más subidas → Importar código** y pega:
   `https://github.com/migueltillero-ship-it/MiguelTillero`
   (rama `main`, que es la que se publica; la rama de trabajo ya está fundida en ella).
2. Elige el modelo más potente que tengas y modo **Tarea** si está disponible
   (es un análisis largo). No uses Deep Research: ese modo investiga la web y
   no lee el código.
3. Pega el texto de abajo, desde «ROL» hasta el final.

---

ROL

Actúa como un equipo de auditoría formado por: un ingeniero de seguridad de
aplicaciones web especializado en Supabase y PostgreSQL (Row Level Security),
un desarrollador front-end sénior experto en JavaScript sin frameworks y
accesibilidad (WCAG 2.2 AA), un especialista en protección de datos de
menores (México: LFPDPPP; referencia europea: RGPD) y un diseñador
instruccional de lenguas extranjeras (MCER). Trabajáis juntos pero cada uno
firma sus hallazgos.

CONTEXTO DEL PROYECTO

El repositorio importado es la plataforma de una academia de francés de un
solo profesor. Datos clave:

- Sitio estático (HTML, CSS y JavaScript sin compilar) publicado en GitHub
  Pages desde la rama `main`. El repositorio es PÚBLICO: todo lo que contiene
  es visible para cualquiera.
- Back-end: Supabase. El navegador usa la clave pública (anon/publishable),
  así que TODA la seguridad descansa en las políticas RLS y en las funciones
  SQL. El esquema está en la carpeta `supabase/` (archivos .sql que se
  ejecutaron a mano, en momentos distintos; `TODO-EN-UNO.sql` intenta reunir
  el conjunto) y hay funciones Edge en `supabase/functions/`.
- Roles: `admin`, `docente`, `estudiante` y `representante` (madre o padre).
  Funciones auxiliares de permisos: `es_admin()`, `es_docente()`,
  `es_docente_del_grupo()`, `esta_inscrito_en_grupo()`.
- Muchos estudiantes son MENORES DE EDAD. Hay notas, boletines con enlace por
  token, grabaciones de voz (Storage), asistencia, pagos y comprobantes.
- Formularios públicos que envían por EmailJS y guardan además en la tabla
  `prospectos`.
- Reglas del negocio que el código debe respetar (si algo las contradice, es
  un hallazgo):
  a) ningún precio visible antes de enviar la inscripción;
  b) el pago nunca condiciona el acceso a la plataforma ni al contrato;
  c) aceptar el contrato y confirmar la lectura del reglamento son dos actos
     separados, cada uno con su registro;
  d) enlaces y contraseñas de Zoom/Teams e invitaciones de WhatsApp nunca en
     archivos, solo en la tabla `grupo_enlaces`;
  e) los textos para estudiantes y familias, en español (las actividades,
     en francés).
- Páginas principales: `panel-docente.html`, `panel-estudiante.html`,
  `panel-representante.html`, `admin.html`, `login.html`, `registro/`,
  `inscribete.html`, `contrato.html`, `pagos.html`, carpeta `estudiantes/`
  (actividades, presentaciones, clase invertida `seance.html`), carpeta
  `evaluaciones/` (boletines, grabaciones, seguimiento), y los scripts de
  `assets/js/` (en especial `supabase-config.js`, `exigir-sesion.js`,
  `auth-helpers.js`, `fichas-*.js`, `actividad.js`).
- Lo que NO puedes ver: el estado real de la base de datos. Analiza los .sql
  como la intención declarada e indica cuándo un hallazgo depende de que ese
  SQL se haya ejecutado o de que no lo haya sobrescrito otro archivo
  posterior.

MISIÓN

Revisa el repositorio de forma exhaustiva, archivo por archivo, buscando
todos los errores posibles. No te limites a una muestra: si por tamaño no
puedes leerlo todo, dilo explícitamente y enumera qué carpetas o archivos
quedaron sin revisar.

Áreas, por orden de prioridad:

1. Seguridad y permisos (lo más importante)
   - Tablas sin RLS o con políticas demasiado amplias (`using (true)`,
     políticas para `anon`, `insert` sin `with check`).
   - ¿Puede un estudiante leer o modificar datos de otro estudiante (notas,
     grabaciones, pagos, comprobantes, asistencia)? ¿Puede alterar su propia
     nota, su asistencia o su estado de pago? ¿Puede un representante ver a
     menores que no son sus hijos?
   - Funciones `security definer`: `search_path` fijado, validación de
     `auth.uid()`, `grant`/`revoke` a `anon` y `public`.
   - Buckets de Storage y sus políticas (rutas por `uid`).
   - Enlaces por token (boletines): entropía, caducidad, qué datos exponen.
   - Secretos o datos personales en el repositorio o en su historial:
     claves de servicio (`service_role`), contraseñas, CLABE, teléfonos,
     correos, nombres completos de menores, enlaces de reuniones. La clave
     pública anon es esperable; señala cualquier otra.
   - XSS: `innerHTML` con datos que vienen de la base o de la URL sin
     escapar; redirecciones abiertas; parámetros de URL usados sin validar.
   - Funciones Edge: autenticación, CORS, validación de entrada.

2. Errores funcionales
   - JavaScript que falla (variables no definidas, promesas sin `await`,
     errores de Supabase que se ignoran y dejan al usuario creyendo que se
     guardó algo que no se guardó).
   - Fechas y zonas horarias: la academia trabaja en hora de México
     (America/Mexico_City); señala todo cálculo en UTC o en la hora del
     navegador que pueda desplazar un día.
   - Enlaces rotos entre páginas, rutas relativas incorrectas, recursos
     (audio, imágenes, scripts) que no existen en el repositorio.
   - Inconsistencias entre el SQL y el JavaScript (columnas, tablas o RPC que
     el front llama y que ningún .sql crea, o con otro nombre o firma).
   - Conflictos entre archivos .sql que redefinen la misma función o
     política de forma distinta.
   - Lógica que viole las reglas de negocio a)–e).

3. Datos de menores y cumplimiento
   - Qué datos personales se recogen, dónde se guardan y quién los ve;
     consentimiento de los representantes; aviso de privacidad.
   - Exposición en páginas públicas, en `sitemap.xml` o sin `noindex`.

4. Accesibilidad, rendimiento y compatibilidad
   - WCAG 2.2 AA: contraste, etiquetas de formulario, navegación con
     teclado, foco, textos alternativos, audio y vídeo sin alternativa.
   - Peso de páginas y vídeos en la raíz del repositorio, carga en móvil,
     dependencias de CDN sin versión fijada.
   - Safari/iOS: grabación de audio (MediaRecorder), síntesis de voz,
     reproducción automática.

5. Calidad pedagógica (solo lo verificable en el código)
   - Ejercicios con respuesta correcta mal marcada, errores de francés en
     consignas y soluciones, nivel MCER mal asignado, temas de práctica sin
     explicación previa.

FORMATO DEL INFORME

Escribe el informe en español, en este orden:

1. Resumen ejecutivo (máximo 15 líneas, para alguien que no programa):
   cuántos hallazgos por gravedad y los 5 más urgentes.
2. Alcance: qué se revisó, qué no y por qué.
3. Tabla de hallazgos con columnas: ID (SEG-01, FUN-01, DAT-01, ACC-01,
   PED-01…), gravedad (Crítica / Alta / Media / Baja / Mejora), archivo y
   línea, descripción, cómo reproducirlo o comprobarlo, impacto y corrección
   propuesta.
4. Detalle de cada hallazgo Crítico o Alto, con el fragmento de código
   afectado y el código o SQL corregido, listo para copiar.
5. Lista de comprobaciones que no pudiste hacer sin acceso a la base de
   datos real, redactadas como consultas SQL de solo lectura (`select`) que
   el propietario pueda ejecutar para confirmar o descartar el hallazgo.
6. Plan de corrección en tres tandas: hoy, esta semana, este mes.

REGLAS

- Cada hallazgo debe citar archivo y línea concretos. Si no puedes
  señalarlos, no es un hallazgo: muévelo a «sospechas por confirmar».
- Distingue lo comprobado de lo supuesto. No inventes archivos, tablas ni
  funciones: si dices que algo falta, indica dónde buscaste.
- No copies en el informe datos personales que encuentres (nombres de
  alumnos, correos, teléfonos, tokens, enlaces de reuniones): sustitúyelos
  por «Alumno A», «[TOKEN]», «[TELÉFONO]» e indica solo el archivo y la
  línea donde aparecen.
- No propongas cambiar de tecnología ni reescribir el sitio: las
  correcciones deben ser mínimas y compatibles con lo que ya existe.
- No marques como error la clave pública anon de Supabase en
  `supabase-config.js`: es pública por diseño. Sí lo es cualquier clave de
  servicio.
- Si el informe no cabe en una respuesta, divídelo en partes numeradas y
  avisa al final de cada parte de que hay más; cuando te escriba
  «continúa», sigue exactamente donde lo dejaste.
- Al terminar, ofrece el informe completo como documento descargable
  (Google Docs o Markdown).
