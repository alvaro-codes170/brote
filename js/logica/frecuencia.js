// =========================================================
// frecuencia.js — ¿tocaba hacer este hábito este día?
// =========================================================
import { diaSemana, DIAS_INICIAL } from './fechas.js';

/**
 * ¿Estaba programado el hábito ese día?
 * - diaria: todos los días.
 * - dias concretos: solo esos días de la semana.
 * - X veces por semana: cualquier día vale (se comprueba al acabar la semana).
 */
export function estaProgramado(habito, clave) {
  const f = habito.frecuencia;
  if (f.modo === 'dias') return f.dias.includes(diaSemana(clave));
  return true;
}

/** Cuántas veces por día "toca" de media: diaria = 1, 3 por semana = 3/7… */
export function vecesPorDia(habito) {
  const f = habito.frecuencia;
  if (f.modo === 'semanal') return Math.min(f.veces, 7) / 7;
  if (f.modo === 'dias') return Math.max(f.dias.length, 1) / 7;
  return 1;
}

/** Texto para mostrar: "Todos los días", "3 veces por semana", "L, X, V". */
export function textoFrecuencia(habito) {
  const f = habito.frecuencia;
  if (f.modo === 'semanal') return f.veces === 1 ? '1 vez por semana' : `${f.veces} veces por semana`;
  if (f.modo === 'dias') {
    if (f.dias.length === 7) return 'Todos los días';
    return [...f.dias].sort().map((d) => DIAS_INICIAL[d]).join(', ');
  }
  return 'Todos los días';
}
