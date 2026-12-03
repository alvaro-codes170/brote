// Pruebas de las oportunidades y la puntuación. Se ejecutan con:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearHabito, JUSTIFICADO } from '../js/datos/modelo.js';
import { oportunidades } from '../js/logica/eventos.js';
import { factorMemoria, puntuacionActual } from '../js/logica/puntuacion.js';
import { rangoDias } from '../js/logica/fechas.js';

const HOY = '2026-12-03'; // jueves

/** Marca como hechos todos los días de una lista. */
const hechos = (dias) => Object.fromEntries(dias.map((d) => [d, 1]));

test('factor de memoria: un hábito diario se reduce a la mitad en 13 fallos', () => {
  const f = factorMemoria(crearHabito());
  assert.ok(Math.abs(f ** 13 - 0.5) < 1e-9);
});

test('hoy sin hacer no cuenta como fallo; hecho sí cuenta', () => {
  const h = crearHabito({ creado: '2026-12-01' });
  assert.equal(oportunidades(h, {}, HOY).length, 2);                    // 1 y 2 de dic: fallos
  assert.equal(oportunidades(h, { [HOY]: 1 }, HOY).length, 3);
});

test('los días justificados no cuentan', () => {
  const h = crearHabito({ creado: '2026-12-01' });
  const ev = oportunidades(h, { '2026-12-01': JUSTIFICADO }, HOY);
  assert.deepEqual(ev.map((e) => e.fecha), ['2026-12-02']);
});

test('días concretos: solo cuentan los días programados', () => {
  // lunes y miércoles; del lunes 23-nov al jueves 3-dic hay 4 programados
  const h = crearHabito({ creado: '2026-11-23', frecuencia: { modo: 'dias', dias: [0, 2] } });
  const ev = oportunidades(h, {}, HOY);
  assert.deepEqual(ev.map((e) => e.fecha), ['2026-11-23', '2026-11-25', '2026-11-30', '2026-12-02']);
});

test('X veces por semana: los fallos se cuentan al acabar la semana', () => {
  const h = crearHabito({ creado: '2026-11-23', frecuencia: { modo: 'semanal', veces: 3 } });
  // Semana del 23-nov: hecho 2 veces → 2 aciertos + 1 fallo el domingo 29.
  // Semana actual (30-nov a hoy): hecho 1 vez → 1 acierto, sin fallos todavía.
  const ev = oportunidades(h, hechos(['2026-11-24', '2026-11-26', '2026-12-01']), HOY);
  assert.deepEqual(ev, [
    { fecha: '2026-11-24', valor: 1 },
    { fecha: '2026-11-26', valor: 1 },
    { fecha: '2026-11-29', valor: 0 },
    { fecha: '2026-12-01', valor: 1 },
  ]);
});

test('medibles: cuentan la parte hecha', () => {
  const h = crearHabito({ tipo: 'medible', objetivo: 30, creado: '2026-12-02' });
  const ev = oportunidades(h, { '2026-12-02': 15, [HOY]: 45 }, HOY);
  assert.deepEqual(ev.map((e) => e.valor), [0.5, 1]);
});

test('la puntuación sube al cumplir y baja poco a poco al fallar', () => {
  const h = crearHabito({ creado: '2026-01-01' });
  const todoElAnio = hechos(rangoDias('2026-01-01', HOY));
  const alto = puntuacionActual(h, todoElAnio, HOY);
  assert.ok(alto > 0.99);

  // 13 días sin hacer (20-nov a 2-dic; hoy aún no cuenta) → aprox. la mitad
  const sinUltimos = hechos(rangoDias('2026-01-01', '2026-11-19'));
  const despues = puntuacionActual(h, sinUltimos, HOY);
  assert.ok(Math.abs(despues - alto / 2) < 0.01);
});
