# Vive el francés · Miguel Tillero

Sitio y plataforma de clases de francés (FLE) del profesor Miguel David Tillero
Álvarez: oferta de cursos, inscripción, espacio de cada estudiante, panel
docente, panel de familias, evaluaciones y materiales.

Publicado en https://migueltillero-ship-it.github.io/MiguelTillero/

## Cómo está hecho

- **Páginas estáticas**: HTML, CSS y JavaScript sin compilar. Lo común vive en
  `assets/css/` y `assets/js/`.
- **Datos**: Supabase (proyecto `miguel-tillero-plataforma`). Esquema y
  cambios en `supabase/`, un archivo por cambio, ejecutados en el SQL Editor.
- **Correo de los formularios**: EmailJS, con copia en la tabla `prospectos`.
- **Publicación**: GitHub Pages publica sola la rama `main` en cada cambio.
  Trabajar en otra rama no cambia el sitio que ve el público.

## Antes de publicar

```bash
python pruebas-navegador/revisar-sitio.py      # enlaces, imágenes, datos personales, peso
node pruebas-navegador/catalogo-al-dia.js      # fichas y nota de ejercicios
```

Las pruebas con navegador están descritas en `pruebas-navegador/LEEME.md`, y
las reglas para trabajar en el proyecto (también con IA) en `CLAUDE.md`.

## Licencia

MIT. Ver `LICENSE`.
