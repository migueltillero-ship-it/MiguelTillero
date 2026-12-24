-- Almacén público «voz»: los audios de las frases del material, con voz
-- de Gemini. Los escribe solo la función «voz» (con la clave de
-- servicio); cualquiera puede escucharlos, como cualquier audio del sitio.
-- Solo contiene frases de ejercicios, nada de alumnos.
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('voz', 'voz', true, 15728640, array['audio/wav', 'audio/mpeg'])
on conflict (id) do update set public = true, file_size_limit = 15728640, allowed_mime_types = array['audio/wav', 'audio/mpeg'];
