// =========================================================
// iconos.js — los iconos de la app, dibujados en SVG
// =========================================================
// Cada icono es un texto SVG listo para meter en el HTML.
// Usan fill="currentColor": toman el color del texto que los rodea.

const svg = (trazado, extra = '') =>
  `<svg class="icono" viewBox="0 0 24 24" aria-hidden="true" ${extra}><path d="${trazado}"/></svg>`;

export const ICONOS = {
  hecho:      svg('M9 16.2 4.8 12l-1.4 1.4L9 19 21 7l-1.4-1.4z'),
  noHecho:    svg('M18.3 5.7 12 12l6.3 6.3-1.4 1.4L10.6 13.4 4.3 19.7l-1.4-1.4L9.2 12 2.9 5.7l1.4-1.4 6.3 6.3 6.3-6.3z', 'style="transform:scale(.7)"'),
  justificado: svg('M8 6h3v12H8zm5 0h3v12h-3z', 'style="transform:scale(.7)"'),
  noToca:     svg('M12 10a2 2 0 1 0 0 4 2 2 0 0 0 0-4z'),
  subir:      svg('M7.4 15.4 12 10.8l4.6 4.6L18 14l-6-6-6 6z'),
  bajar:      svg('M7.4 8.6 12 13.2l4.6-4.6L18 10l-6 6-6-6z'),
  atras:      svg('M20 11H7.8l5.6-5.6L12 4l-8 8 8 8 1.4-1.4L7.8 13H20z'),
  editar:     svg('M3 17.2V21h3.8l11-11-3.8-3.8zM20.7 7a1 1 0 0 0 0-1.4l-2.3-2.3a1 1 0 0 0-1.4 0l-1.8 1.8 3.8 3.8z'),
  cerrar:     svg('M19 6.4 17.6 5 12 10.6 6.4 5 5 6.4 10.6 12 5 17.6 6.4 19 12 13.4 17.6 19 19 17.6 13.4 12z'),
};

/** Evita que un texto escrito por el usuario (p. ej. "<b>") se interprete como HTML. */
export function escapar(texto) {
  return String(texto ?? '')
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
