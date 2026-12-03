// =========================================================
// estado.js — los datos "vivos" de la app mientras está abierta
// =========================================================
// Flujo:
//   1. Al arrancar, iniciar() pide los datos a almacen.js.
//   2. Las pantallas los leen con obtener().
//   3. Para modificarlos se usa cambiar(...): aplica el cambio, lo guarda
//      y avisa a las pantallas para que se vuelvan a dibujar.

import * as almacen from './almacen.js';
import { normalizar } from './modelo.js';

let datos = null;
const oyentes = new Set();

export async function iniciar() {
  datos = normalizar(await almacen.cargar());
}

export const obtener = () => datos;

/**
 * Modifica los datos. Ejemplo:
 *   cambiar((d) => { d.ajustes.tema = 'oscuro'; });
 */
export function cambiar(funcion) {
  funcion(datos);
  almacen.guardar(datos);
  oyentes.forEach((oyente) => oyente(datos));
}

/** Como cambiar(), pero sin avisar a las pantallas (para datos internos que no se ven). */
export function cambiarEnSilencio(funcion) {
  funcion(datos);
  almacen.guardar(datos);
}

/** Sustituye TODOS los datos (se usará al importar una copia de seguridad). */
export function reemplazar(nuevos) {
  datos = normalizar(nuevos);
  almacen.guardar(datos);
  oyentes.forEach((oyente) => oyente(datos));
}

/**
 * Vuelve a leer los datos guardados (p. ej. al volver a la app: un widget
 * de la pantalla de inicio puede haber marcado un hábito mientras tanto).
 */
export async function recargar() {
  datos = normalizar(await almacen.cargar());
  oyentes.forEach((oyente) => oyente(datos));
}

/** Registra una función que se ejecutará cada vez que cambien los datos. */
export function alCambiar(oyente) {
  oyentes.add(oyente);
}
