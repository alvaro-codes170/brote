// =========================================================
// rutas.js — navegar entre pantallas
// =========================================================
// Cada pantalla tiene una "ruta" en la dirección, después de la #:
//   #/                 → lista de hábitos (pantalla principal)
//   #/nuevo            → crear hábito
//   #/editar/ID        → editar hábito
//   #/habito/ID        → ficha con estadísticas (Fase 2)
//   #/mascota          → mi mascota (Fase 3)
// Ventaja: el botón "atrás" del móvil funciona solo, porque el navegador
// recuerda las direcciones visitadas.

const pantallas = {};   // nombre → { mostrar(parametro), ocultar() }
let pantallaActual = null;

/** Registra una pantalla secundaria. */
export function registrarPantalla(nombre, pantalla) {
  pantallas[nombre] = pantalla;
}

// ¿Hemos navegado dentro de la app? (si se abrió directamente en #/nuevo, "atrás" saldría de la app)
let navegadoDentro = false;

/** Ir a una ruta, p. ej. irA('editar', 'h-123'). */
export function irA(nombre, parametro) {
  navegadoDentro = true;
  location.hash = parametro ? `#/${nombre}/${parametro}` : `#/${nombre}`;
}

/** Volver atrás (o a la pantalla principal si no hay "atrás" dentro de la app). */
export function volver() {
  if (navegadoDentro) history.back();
  else location.replace('#/');
}

function alCambiarRuta() {
  const [, nombre = '', parametro] = location.hash.split('/');
  pantallaActual?.ocultar();
  pantallaActual = null;

  const pantalla = pantallas[nombre];
  document.body.classList.toggle('hay-pantalla-secundaria', Boolean(pantalla));
  // "inert" desactiva la lista de debajo mientras hay otra pantalla encima
  // (para que el teclado o un lector de pantalla no lleguen a ella).
  document.querySelectorAll('body > .barra-superior, #pantalla-habitos')
    .forEach((el) => { el.inert = Boolean(pantalla); });
  if (pantalla) {
    pantallaActual = pantalla;
    pantalla.mostrar(parametro);
    window.scrollTo(0, 0);
  }
}

export function iniciarRutas() {
  window.addEventListener('hashchange', alCambiarRuta);
  alCambiarRuta();
}
