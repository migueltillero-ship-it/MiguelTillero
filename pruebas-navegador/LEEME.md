# Pruebas de navegador de los espacios de ejercicios

Comprueban en un Chromium de verdad que las fichas se pintan, se corrigen, se
guardan y se ven bien en un teléfono. No tocan la base de datos: los espacios
de ejercicios son páginas sueltas, sin cuenta ni conexión.

## Cómo ejecutarlas

```bash
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node pruebas-navegador/ejercicios-b2.js
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node pruebas-navegador/ejercicios-a1.js
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node pruebas-navegador/filtro-de-ciclos.js
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node pruebas-navegador/paliers.js
PLAYWRIGHT_BROWSERS_PATH=/opt/pw-browsers node pruebas-navegador/sync-a1.js
node pruebas-navegador/catalogo-al-dia.js   # esta no necesita navegador
node pruebas-navegador/voz-natural.js      # tampoco: la voz natural y su respaldo
```

(En otra máquina, cambia la ruta de Playwright por la que tengas instalada.)

## Qué debe salir

Todas las líneas con ✓ y, al final, «Sin errores de JavaScript». Si alguna sale
con ✗, el número entre paréntesis dice lo que encontró en lugar de lo esperado.

| Archivo | Qué comprueba |
|---|---|
| `ejercicios-b2.js` | 17 comprobaciones: las nueve fichas, los cinco tipos de ejercicio que se autocorrigen, que la corrección perdona acentos, que el avance sobrevive a recargar, el borrador de la producción escrita, el móvil y el modo oscuro. |
| `ejercicios-a1.js` | Las mismas, sobre las fichas de A1. |
| `filtro-de-ciclos.js` | Que el filtro por ciclo no estorba cuando solo hay uno, que aparece al llegar el siguiente, que por defecto se ve el ciclo en curso, y que las direcciones del ciclo de octubre siguen redirigiendo. |
| `parcours-video.js` | El recorrido con vídeo: el reproductor pegado, los saltos por minuto al segundo exacto, las etapas, y el sello que solo valida con todo hecho y un 80 % de acierto. |
| `tipos-nuevos.js` | Los cuatro tipos que se juegan: el reto con reloj (que cuenta, corrige al vuelo y dice al final qué falló), la mesa en la que se señala, el orden del menú y la cena con decisiones. |
| `paliers.js` | Las etapas cerradas con llave de la ficha del passé composé: que al entrar solo se pinta la primera, que **las respuestas de una etapa cerrada no están en el HTML**, que con la anterior a medias no abre, que al superarla se abre sola sin recargar, y que el umbral es exactamente el 80 % (con 79 no, con 80 sí). |
| `sync-a1.js` | Que el espacio A1.4 está conectado a la plataforma como el B2: carga el SDK, `MT_SYNC` queda definido, al visitante sin cuenta se le dice cómo entrar, y sin cuenta **no** se escribe nada en la base. |
| `revisar-sitio.py` | Antes de publicar, sin navegador ni base: enlaces internos rotos, imágenes sin texto alternativo, teléfonos o correos que no son el contacto público, contradicciones entre `robots.txt` y `sitemap.xml`, páginas públicas sin `<h1>` o sin descripción, archivos de más de 8 MB y scripts copiados en varias páginas. Corre sola en GitHub con cada cambio (`.github/workflows/revisar.yml`). Se lanza con `python pruebas-navegador/revisar-sitio.py`. |
| `catalogo-al-dia.js` | Que el catálogo de fichas de `supabase/nota-de-ejercicios.sql` coincide con las fichas del sitio. Si no coinciden, la **nota** de los ejercicios sale mal y nadie se entera: una ficha que falte no cuenta para nadie, y una que creció reparte la nota sobre menos ejercicios de los que hay. No abre navegador. |
| `pedir-ayuda.sh` | El «pedir ayuda a Miguel»: que el estudiante no envía sin tema, que lo enviado lleva su propio id, que ve tu respuesta con un punto de aviso, y que tú ves lo pendiente, respondes y desaparece. Corre sobre copias de los paneles sin el guardián de sesión. |
| `ficha-estudiante.js` | La ficha del estudiante: que la asistencia avisada no resta, que distingue «falta poner» de «aún no toca», que no cuenta clases futuras, y que si una tabla no existe lo dice sin romper el resto. |
| `por-hacer.sh` | El bloque «Por hacer» del panel docente: que junta listas, notas, grabaciones y quien necesita atención, y sobre todo que NO avisa de lo que no es tarea (clase futura, examen futuro, ausencia avisada, notas automáticas). |
| `fichas-con-fecha.js` | Que una ficha con `desde` no se ve antes de tiempo —ni en el índice ni por enlace directo— y que aparece sola el día que toca. Finge el reloj del navegador para ver el antes y el después. |

## Por qué importan los dos últimos

El espacio de ejercicios es **del nivel**, no del ciclo. Cuando empiece el
ciclo siguiente se añaden fichas nuevas con su etiqueta `ciclo` y se cambia
`window.MT_CICLO_ACTUAL` en la página: nada más. `fichas-con-fecha.js` es la
prueba que vigila que eso siga funcionando.

Y `paliers.js` vigila lo otro: que una etapa cerrada esté **de verdad**
cerrada. Si un día alguien «optimiza» el motor pintando todas las secciones y
escondiéndolas con CSS, la ficha seguiría viéndose igual pero las respuestas
estarían en el código fuente, a un clic derecho de distancia. La comprobación
3 de esa prueba es la que se daría cuenta.

## panel-estudiante-capturas.js
Fotografía las seis pestañas del panel del estudiante (escritorio y móvil) con
datos inventados y un cliente de Supabase simulado: no lee ni escribe nada.
Uso: `node pruebas-navegador/panel-estudiante-capturas.js <carpeta-de-salida>`.
Avisa si hay errores de JavaScript. Sirve para revisar el aspecto tras tocar
estilos, sin necesitar una sesión real.

## panel-docente-capturas.js
Lo mismo para el panel del docente: Hoy, Cursos, Calendario y las cuatro pestañas
de un curso, en escritorio y móvil, con fechas relativas a hoy para que «Hoy» tenga
clases. `node pruebas-navegador/panel-docente-capturas.js <carpeta-de-salida>`.

## Tiempo en la plataforma
`supabase/pruebas/10-actividad-plataforma.sql` prueba en la base local quién puede
sumar y ver minutos de uso. El navegador avisa cada minuto (assets/js/actividad.js)
solo con la página a la vista y en uso; las capturas del panel del estudiante y la
prueba de `ficha-estudiante.js` ya incluyen la tarjeta de tiempo.
| `voz-natural.js` | La voz natural (Gemini) de todo el material: que el audio guardado suena directo, que una frase nueva se pide a la función `voz`, que sin servicio suena la mejor voz del navegador, y que los avisos de inicio y fin, la cola y el corte siguen funcionando. |
