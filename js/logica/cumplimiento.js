// =========================================================
// cumplimiento.js — ¿se cumplió el hábito un día concreto?
// =========================================================
import { JUSTIFICADO } from '../datos/modelo.js';

/** Lo que hay guardado ese día (undefined si nada). */
export function valorDelDia(datos, habito, clave) {
  return datos.registros[habito.id]?.[clave];
}

export const esJustificado = (valor) => valor === JUSTIFICADO;

/**
 * Grado de cumplimiento de 0 a 1.
 * - Sí/No: 1 si está marcado, 0 si no.
 * - Medible "al menos": proporción hecha (15 de 30 páginas = 0,5), máximo 1.
 * - Medible "como máximo": 1 si no se pasa del límite (un día sin anotar cuenta como 0), si no 0.
 */
export function gradoCumplimiento(habito, valor) {
  if (esJustificado(valor)) return 0;
  if (habito.tipo === 'sino') return valor === 1 ? 1 : 0;

  const cantidad = typeof valor === 'number' ? valor : 0;
  if (habito.tipoObjetivo === 'maximo') return cantidad <= habito.objetivo ? 1 : 0;
  if (habito.objetivo <= 0) return cantidad > 0 ? 1 : 0;
  return Math.min(cantidad / habito.objetivo, 1);
}

/** ¿Se cumplió del todo? */
export function estaCumplido(habito, valor) {
  return gradoCumplimiento(habito, valor) >= 1;
}

/** Formatea una cantidad sin decimales innecesarios: 2 → "2", 1.25 → "1,25". */
export function formatoCantidad(n) {
  return Number(n.toFixed(2)).toLocaleString('es-ES');
}
