-- Almacén público «voz»: los audios de las frases del material, con voz
-- neuronal de Azure. Los escribe solo la función «voz» (con la clave de
-- servicio); cualquiera puede escucharlos, como cualquier audio del sitio.
-- Solo contiene frases de ejercicios, nada de alumnos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voz', 'voz', true, 5242880, array['audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = 5242880, allowed_mime_types = array['audio/mpeg'];
