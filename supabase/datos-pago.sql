-- ===========================================================================
-- DATOS DE PAGO · las CLABE y el código de depósito, solo con sesión
-- ---------------------------------------------------------------------------
-- Antes estaban escritos en pagos.html, propuesta.html, panel-estudiante.html
-- y registro/inscripcion.html: el repositorio es público y cualquiera podía
-- leerlos junto al nombre completo del beneficiario. Ahora las páginas los
-- piden a esta tabla con assets/js/datos-pago.js, y la tabla solo responde a
-- quien entró con su cuenta. Los valores NO se escriben en este archivo: se
-- cargan desde el SQL Editor.
--   claves: clabe_albo, clabe_nu, codigo_nu
-- ===========================================================================
create table if not exists public.datos_pago (
  clave  text primary key,
  valor  text not null
);
alter table public.datos_pago enable row level security;
revoke all on public.datos_pago from public, anon;
grant select on public.datos_pago to authenticated;

drop policy if exists "datos_pago: quien tiene cuenta los ve" on public.datos_pago;
create policy "datos_pago: quien tiene cuenta los ve" on public.datos_pago
  for select to authenticated using (true);

drop policy if exists "datos_pago: el admin los cambia" on public.datos_pago;
create policy "datos_pago: el admin los cambia" on public.datos_pago
  for all to authenticated using (public.es_admin()) with check (public.es_admin());

-- Para cambiar una cuenta (desde el SQL Editor):
--   update public.datos_pago set valor = '<18 dígitos>' where clave = 'clabe_nu';
