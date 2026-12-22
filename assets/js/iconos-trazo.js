/* Iconos de trazo fino para las páginas del sistema Atelier.
 *
 * Miguel pidió quitar los emoticonos del sistema: cambian de aspecto en cada
 * teléfono y le restan seriedad a la página. Estos son dibujos propios en una
 * cuadrícula de 24 × 24, de trazo de 1.6 px, que toman el color del texto
 * (currentColor), así se ven dorados sobre esmeralda o tinta sobre marfil.
 *
 * Uso: IconosTrazo.svg('camara') devuelve un <svg> listo para insertar.
 */
(function () {
  'use strict';
  var D = {
    mensaje:    '<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9.5h8M8 12.5h5"/>',
    formulario: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M9 3.5h6v3H9zM8.5 11h7M8.5 14.5h7M8.5 18h4"/>',
    llave:      '<circle cx="8" cy="14" r="4"/><path d="M11 11l8-8M16 6l2 2M14 8l2 2"/>',
    acuerdo:    '<path d="M6 3h9l4 4v14H6z"/><path d="M15 3v4h4M9 12h7M9 15h5"/><path d="M9 18.5c1-1.2 2-1.2 3 0s2 1.2 3 0"/>',
    calendario: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/><path d="M8 14h2M12 14h2M16 14h0"/>',
    reloj:      '<circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3.5 2"/>',
    libro:      '<path d="M4 5.5C6.5 4 9.5 4 12 6c2.5-2 5.5-2 8-.5V19c-2.5-1.5-5.5-1.5-8 .5-2.5-2-5.5-2-8-.5z"/><path d="M12 6v13.5"/>',
    material:   '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18M12 9v11"/><path d="M12 9c-1.5-3-5-4-5-1.5S11 9 12 9zM12 9c1.5-3 5-4 5-1.5S13 9 12 9z"/>',
    diploma:    '<path d="M3 9l9-4 9 4-9 4z"/><path d="M7 11v4.5c2.5 2 7.5 2 10 0V11M21 9v5"/>',
    escudo:     '<path d="M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"/><path d="M9 12l2 2 4-4"/>',
    voz:        '<path d="M5 9a7 7 0 0 1 14 0c0 4-3 5-3 8a3 3 0 0 1-6 0"/><path d="M9 9a3 3 0 0 1 6 0"/>',
    camara:     '<rect x="3" y="7" width="13" height="10" rx="2"/><path d="M16 11l5-3v8l-5-3z"/>',
    audifonos:  '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3.5" y="14" width="4" height="6" rx="1.5"/><rect x="16.5" y="14" width="4" height="6" rx="1.5"/>',
    microfono:  '<rect x="9" y="3" width="6" height="11" rx="3"/><path d="M6 11a6 6 0 0 0 12 0M12 17v4M9 21h6"/>',
    conexion:   '<path d="M3 9.5a13 13 0 0 1 18 0M6 13a8.5 8.5 0 0 1 12 0M9 16.5a4 4 0 0 1 6 0"/><circle cx="12" cy="19.5" r=".8"/>',
    portatil:   '<rect x="5" y="5" width="14" height="10" rx="1.5"/><path d="M2.5 18.5h19l-1.5-3.5h-16z"/>',
    calma:      '<path d="M4 10v4h3l5 4V6L7 10z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    enlace:     '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    lugar:      '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
    cuaderno:   '<rect x="6" y="3" width="13" height="18" rx="1.5"/><path d="M4 7h4M4 12h4M4 17h4M10 8h6M10 11.5h4"/>',
    silencio:   '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2M4 4l16 16"/>',
    alternar:   '<path d="M4 8h13l-3-3M20 16H7l3 3"/>',
    persona:    '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c.8-4 3.5-6 7-6s6.2 2 7 6"/>',
    grupo:      '<circle cx="9" cy="8.5" r="3"/><circle cx="17" cy="9.5" r="2.3"/><path d="M3 19.5c.7-3.4 3-5.2 6-5.2s5.3 1.8 6 5.2M15.5 14.5c2.8-.4 4.8 1.2 5.5 4"/>',
    aula:       '<path d="M3 10l9-6 9 6"/><path d="M5 10v9h14v-9M3 19h18M10 19v-5h4v5"/>',
    seguir:     '<circle cx="12" cy="12" r="8.5"/><path d="M10 8.5l5 3.5-5 3.5z"/>',
    carpeta:    '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M8 13h8"/>',
    cambio:     '<path d="M4 12a8 8 0 0 1 14-5.3L20 9"/><path d="M20 4v5h-5M20 12a8 8 0 0 1-14 5.3L4 15"/><path d="M4 20v-5h5"/>',
    conversar:  '<path d="M3 6h12v8H8l-4 3z"/><path d="M15 9h6v8l-3-2.5h-6v-.5"/>',
    reserva:    '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4M9 15l2 2 4-4"/>',
    mano:       '<path d="M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v6M14 10V5.5a1.5 1.5 0 0 1 3 0V13"/><path d="M8 12.5L6.5 11a1.6 1.6 0 0 0-2.3 2.3L8 18c1.3 1.7 2.8 3 5.5 3H14a5 5 0 0 0 5-5v-3"/>',
    francia:    '<path d="M12 3l2 5.5L20 9l-4.5 4 1.2 6L12 16l-4.7 3 1.2-6L4 9l6-.5z"/>',
    lluvia:     '<path d="M7 15a4.5 4.5 0 0 1 .6-9 5.5 5.5 0 0 1 10.3 1.6A3.8 3.8 0 0 1 17 15z"/><path d="M8 18l-1 2.5M12 18l-1 2.5M16 18l-1 2.5"/>'
  };
  /* Se arma con el lector de SVG del navegador, no con innerHTML sobre un
     elemento svg: algunos visores de Android no dibujaban los trazos así. */
  var NS = 'http://www.w3.org/2000/svg';
  function svg(nombre) {
    var marca = '<svg xmlns="' + NS + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"' +
      ' stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' +
      (D[nombre] || D.francia) + '</svg>';   // dibujos propios, fijos en este archivo
    try {
      var doc = new DOMParser().parseFromString(marca, 'image/svg+xml');
      var raiz = doc.documentElement;
      if (raiz && raiz.namespaceURI === NS && !doc.getElementsByTagName('parsererror').length) {
        return document.importNode(raiz, true);
      }
    } catch (e) {}
    var caja = document.createElement('span');
    caja.innerHTML = marca;
    return caja.firstChild;
  }
  window.IconosTrazo = { svg: svg, nombres: Object.keys(D) };
})();
