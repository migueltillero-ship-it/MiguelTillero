# Seguridad

Este repositorio es **público** y publica la plataforma de clases de francés de
Miguel Tillero. Muchas de las personas que la usan son menores de edad.

## Cómo avisar de un problema

Si encuentras una forma de ver o cambiar datos que no te corresponden
(calificaciones, grabaciones, datos de contacto, pagos), escribe a
**migueltillero@gmail.com** con el asunto «Seguridad del sitio». Por favor, no
abras un *issue* público ni lo compartas hasta que esté corregido.

Respuesta en un plazo de 3 días hábiles; cuando quede corregido te lo contamos.

## Cómo está protegido

- El navegador solo usa la clave pública de Supabase. Toda la protección está
  en las políticas RLS y en las funciones SQL de la carpeta `supabase/`.
- Enlaces de clase, invitaciones de WhatsApp, cuentas bancarias y teléfonos o
  correos de alumnos y familias nunca se escriben en un archivo: viven en la
  base y solo se ven con sesión. El gancho `.githooks/pre-commit` lo vigila
  (actívalo con `git config core.hooksPath .githooks`) y la revisión
  `pruebas-navegador/revisar-sitio.py` lo comprueba en cada cambio.
