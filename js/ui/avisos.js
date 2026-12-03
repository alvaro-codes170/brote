// =========================================================
// avisos.js — mensajes breves y animaciones flotantes
// =========================================================

/** Texto que sube y se desvanece en una posición de la pantalla (p. ej. "+10 XP"). */
export function textoFlotante(r, texto, color) {
  if (!r) return;
  const span = document.createElement('span');
  span.className = 'texto-flotante';
  span.textContent = texto;
  span.style.left = `${r.left + r.width / 2}px`;
  span.style.top = `${r.top}px`;
  if (color) span.style.color = color;
  document.body.append(span);
  span.addEventListener('animationend', () => span.remove());
}

let avisoActual = null;

/**
 * Aviso en la parte de abajo durante unos segundos.
 * Si se pasa "alTocar", el aviso se puede pulsar.
 */
export function mostrarAviso(texto, { alTocar, duracion = 3500 } = {}) {
  avisoActual?.remove();
  const aviso = document.createElement(alTocar ? 'button' : 'div');
  aviso.className = 'aviso';
  aviso.textContent = texto;
  aviso.setAttribute('role', 'status');
  if (alTocar) aviso.addEventListener('click', () => { aviso.remove(); alTocar(); });
  document.body.append(aviso);
  avisoActual = aviso;
  setTimeout(() => aviso.classList.add('aviso--saliendo'), duracion);
  setTimeout(() => aviso.remove(), duracion + 400);
}
