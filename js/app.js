// =========================================================
// app.js — punto de arranque de Brote
// =========================================================
// Por ahora solo controla el tema (automático / claro / oscuro).
// En los próximos pasos irá arrancando el resto de la app.

// ---- Tema ----

// Los tres modos, en el orden en que se recorren al pulsar el botón.
const TEMAS = ['auto', 'claro', 'oscuro'];

// Dibujo (trazado SVG) y texto de ayuda de cada modo.
const ICONOS_TEMA = {
  auto:   { texto: 'Tema: automático', trazado: 'M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm0 18V4a8 8 0 0 1 0 16z' },
  claro:  { texto: 'Tema: claro',      trazado: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM2 13h2a1 1 0 0 0 0-2H2a1 1 0 0 0 0 2zm18 0h2a1 1 0 0 0 0-2h-2a1 1 0 0 0 0 2zM11 2v2a1 1 0 0 0 2 0V2a1 1 0 0 0-2 0zm0 18v2a1 1 0 0 0 2 0v-2a1 1 0 0 0-2 0zM5.99 4.58a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41L5.99 4.58zm12.37 12.37a1 1 0 0 0-1.41 1.41l1.06 1.06a1 1 0 0 0 1.41-1.41l-1.06-1.06zm1.06-10.96a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06zM7.05 18.36a1 1 0 0 0-1.41-1.41l-1.06 1.06a1 1 0 0 0 1.41 1.41l1.06-1.06z' },
  oscuro: { texto: 'Tema: oscuro',     trazado: 'M12 3a9 9 0 1 0 9 9c0-.46-.04-.92-.1-1.36a5.39 5.39 0 0 1-4.4 2.26 5.4 5.4 0 0 1-3.14-9.8c-.44-.06-.9-.1-1.36-.1z' },
};

// Tema actual. De momento empieza siempre en "auto";
// en el paso 4 lo guardaremos para que se recuerde al volver a abrir.
let temaActual = 'auto';

function aplicarTema(tema) {
  temaActual = tema;
  const raiz = document.documentElement; // la etiqueta <html>

  // "auto" = quitar el atributo y dejar que mande el móvil.
  if (tema === 'auto') {
    raiz.removeAttribute('data-tema');
  } else {
    raiz.setAttribute('data-tema', tema);
  }

  // Cambiar el icono y el texto de ayuda del botón.
  const { texto, trazado } = ICONOS_TEMA[tema];
  document.getElementById('icono-tema').setAttribute('d', trazado);
  const boton = document.getElementById('boton-tema');
  boton.setAttribute('aria-label', texto);
  boton.title = texto;

  actualizarColorBarraNavegador();
}

// Pinta la barra del navegador del móvil del mismo color que el fondo.
function actualizarColorBarraNavegador() {
  const colorFondo = getComputedStyle(document.body).backgroundColor;
  document.querySelector('meta[name="theme-color"]').setAttribute('content', colorFondo);
}

// Al pulsar el botón, pasar al siguiente tema de la lista (y volver al principio).
document.getElementById('boton-tema').addEventListener('click', () => {
  const siguiente = TEMAS[(TEMAS.indexOf(temaActual) + 1) % TEMAS.length];
  aplicarTema(siguiente);
});

// Si el tema es "auto" y el móvil cambia de modo, actualizar la barra.
window.matchMedia('(prefers-color-scheme: dark)')
  .addEventListener('change', actualizarColorBarraNavegador);

// ---- Arranque ----
aplicarTema(temaActual);
