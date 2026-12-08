// APAGADA en diciembre de 2026: las clases pasaron a Microsoft Teams y ya no
// llegan avisos de Zoom. Se deja respondiendo 410 («ya no existe») en lugar de
// la versión anterior, que tenía un fallo que permitía falsificar avisos.
// El código antiguo, corregido, queda en index-zoom-antiguo.ts por si algún
// día se vuelve a usar Zoom.
Deno.serve(() =>
  new Response(JSON.stringify({ error: 'servicio retirado: las clases ya no son por Zoom' }),
    { status: 410, headers: { 'Content-Type': 'application/json' } }));
