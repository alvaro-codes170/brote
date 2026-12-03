// =========================================================
// puntuacion.js — la "fuerza del hábito" (0 % a 100 %)
// =========================================================
//
// LA FÓRMULA, EN SENCILLO
// -----------------------
// Es una "media móvil exponencial": cada oportunidad nueva pesa un poco,
// y las antiguas se van olvidando poco a poco.
//
//     puntuación_nueva = puntuación_anterior × f  +  valor × (1 − f)
//
//   · valor: 1 si cumpliste, 0 si fallaste (o la parte hecha, p. ej. 0,5).
//   · f ("factor de memoria"): un número algo menor que 1. Cuanto más cerca
//     de 1, más despacio sube y baja la puntuación.
//
// Ejemplo con f = 0,95 empezando en 0 %:
//   cumples → 0 × 0,95 + 1 × 0,05 = 5 %
//   cumples → 5 × 0,95 + 100 × 0,05 = 9,75 %
//   … tras muchos días cumpliendo se acerca al 100 %.
//   Si estás en 80 % y fallas: 80 × 0,95 + 0 = 76 % (baja poco a poco).
//
// ¿CUÁNTO VALE f?
//   Lo elegimos para que, si dejas un hábito diario, la puntuación se
//   reduzca a la MITAD en 13 días: f = 0,5^(1/13) ≈ 0,948.
//   Para hábitos menos frecuentes cada oportunidad pesa más (hay menos):
//       f = 0,5 ^ (1 / (13 × √vecesPorDía))
//   · Diario (1 vez/día):         f ≈ 0,948
//   · 3 veces por semana (0,43):   f ≈ 0,919
//   · 1 vez por semana (0,14):     f ≈ 0,857
//   Con √ los hábitos poco frecuentes "se olvidan" algo más despacio en
//   el tiempo que los diarios, que es lo natural (es la idea que usa Loop).
//
// QUÉ CUENTA COMO OPORTUNIDAD → ver eventos.js (solo días que tocaban,
// sin contar justificados, y hoy solo si ya lo has hecho).

import { oportunidades, primerDia } from './eventos.js';
import { vecesPorDia } from './frecuencia.js';
import { sumarDias } from './fechas.js';

export const DIAS_MEDIA_VIDA = 13;

/** Factor de memoria f para un hábito. */
export function factorMemoria(habito) {
  return 0.5 ** (1 / (DIAS_MEDIA_VIDA * Math.sqrt(vecesPorDia(habito))));
}

/**
 * Puntuación de cada día, desde el primer día hasta hoy.
 * Devuelve [{ fecha, puntuacion }] con puntuacion de 0 a 1.
 */
export function seriePuntuacion(habito, registrosHabito = {}, claveHoy) {
  const f = factorMemoria(habito);
  const eventos = oportunidades(habito, registrosHabito, claveHoy);
  const serie = [];
  let puntuacion = 0;
  let i = 0;

  for (let c = primerDia(habito, registrosHabito, claveHoy); c <= claveHoy; c = sumarDias(c, 1)) {
    while (i < eventos.length && eventos[i].fecha === c) {
      puntuacion = puntuacion * f + eventos[i].valor * (1 - f);
      i++;
    }
    serie.push({ fecha: c, puntuacion });
  }
  return serie;
}

/** Puntuación actual (de 0 a 1). */
export function puntuacionActual(habito, registrosHabito, claveHoy) {
  const serie = seriePuntuacion(habito, registrosHabito, claveHoy);
  return serie.length ? serie[serie.length - 1].puntuacion : 0;
}
