-- Álbum de logros: «Cap sur le B2» (estudiantes/b2-reprise-janvier.html)
-- Cada etapa guarda en fichas_avance con clave «b2-reprise» y ficha «janvier».
-- Se corre una sola vez en el SQL Editor de Supabase.
insert into public.logros_mapa (clave, ficha, ejercicio, descriptores, material, etiqueta, url) values
('b2-reprise','janvier','*','{B2-CE}','Cap sur le B2',null,'b2-reprise-janvier.html'),
('b2-reprise','janvier','lecture','{B2-CE}',null,'Comprensión escrita: la moda al ritmo del scroll',null),
('b2-reprise','janvier','lexique','{B2-LEX}',null,'El léxico del debate',null),
('b2-reprise','janvier','nuance','{B2-GRA}',null,'Matizar y conceder',null),
('b2-reprise','janvier','oral','{B2-PO}',null,'Monólogo: preparar un punto de vista',null),
('b2-reprise','janvier','article','{B2-PE}',null,'Mi artículo de opinión, versión final',null)
on conflict do nothing;
