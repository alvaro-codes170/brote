// =========================================================
// marcar.js — anotar lo que hiciste un día (compartido por la lista y el calendario)
// =========================================================
import * as estado from '../datos/estado.js';
import { colorCss, JUSTIFICADO } from '../datos/modelo.js';
import { formatoLargo } from '../logica/fechas.js';
import { valorDelDia, esJustificado } from '../logica/cumplimiento.js';
import { pedirCantidad } from './dialogos.js';

const DURACION_PULSACION = 500;  // ms para que un toque cuente como "pulsación larga"

// El juego (Fase 3) se "engancha" aquí para mostrar el +XP al marcar.
export const alMarcar = { funcion: () => {} };

/** Guarda (o borra, si valor es undefined) lo que se hizo un día. */
export function guardarValor(habito, clave, valor) {
  estado.cambiar((d) => {
    d.registros[habito.id] ??= {};
    if (valor === undefined) delete d.registros[habito.id][clave];
    else d.registros[habito.id][clave] = valor;
  });
}

/**
 * Un toque normal en un día:
 *  · Sí/No → alterna ✓ / ✗.
 *  · Medible → abre la ventanita para escribir la cantidad.
 * elemento: la casilla tocada (para colocar la animación de +XP encima).
 */
export async function tocarDia(habito, clave, elemento) {
  // Guardamos dónde está la casilla ahora: al guardar, la lista se redibuja y la casilla se sustituye.
  const posicion = elemento?.getBoundingClientRect();
  const valorAntes = valorDelDia(estado.obtener(), habito, clave);

  if (habito.tipo === 'sino') {
    guardarValor(habito, clave, valorAntes === 1 ? undefined : 1);
  } else {
    const respuesta = await pedirCantidad({
      titulo: habito.nombre,
      subtitulo: formatoLargo(clave),
      unidad: habito.unidad,
      valorActual: valorAntes,
      colorCss: colorCss(habito.color),
    });
    if (!respuesta) return;
    if (respuesta.accion === 'guardar') guardarValor(habito, clave, respuesta.cantidad);
    if (respuesta.accion === 'borrar') guardarValor(habito, clave, undefined);
    if (respuesta.accion === 'justificar') guardarValor(habito, clave, JUSTIFICADO);
  }

  const valorDespues = valorDelDia(estado.obtener(), habito, clave);
  alMarcar.funcion({ habito, clave, valorAntes, valorDespues, posicion });
}

/** Pulsación larga: marcar / desmarcar el día como "justificado". */
export function alternarJustificado(habito, clave) {
  const valorAntes = valorDelDia(estado.obtener(), habito, clave);
  guardarValor(habito, clave, esJustificado(valorAntes) ? undefined : JUSTIFICADO);
}

/**
 * Detecta pulsaciones largas dentro de "contenedor" sobre elementos que encajen con "selector".
 * Devuelve una función que dice si acaba de haber una (para ignorar el clic que viene detrás).
 */
export function detectarPulsacionLarga(contenedor, selector, alPulsarLargo) {
  let temporizador = null;
  let inicioX = 0;
  let inicioY = 0;
  let ultima = 0;
  const cancelar = () => { clearTimeout(temporizador); temporizador = null; };

  contenedor.addEventListener('pointerdown', (e) => {
    const elemento = e.target.closest(selector);
    if (!elemento) return;
    inicioX = e.clientX;
    inicioY = e.clientY;
    temporizador = setTimeout(() => {
      ultima = Date.now();
      navigator.vibrate?.(30);
      alPulsarLargo(elemento);
    }, DURACION_PULSACION);
  });
  ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach((tipo) =>
    contenedor.addEventListener(tipo, (e) => {
      // Un pequeño temblor del dedo no cancela; arrastrar (scroll) sí.
      if (tipo === 'pointermove' && Math.hypot(e.clientX - inicioX, e.clientY - inicioY) < 10) return;
      cancelar();
    }));
  // En Android, la pulsación larga abre un menú del navegador: lo evitamos.
  contenedor.addEventListener('contextmenu', (e) => { if (e.target.closest(selector)) e.preventDefault(); });

  return () => Date.now() - ultima < 600;
}
