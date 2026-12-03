// Pruebas automáticas del módulo de fechas. Se ejecutan con:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as F from '../js/logica/fechas.js';

test('claves y sumas de días', () => {
  assert.equal(F.sumarDias('2026-12-31', 1), '2027-01-01');
  assert.equal(F.sumarDias('2024-03-01', -1), '2024-02-29'); // año bisiesto
  assert.equal(F.sumarDias('2026-03-28', 2), '2026-03-30');  // cambio de hora
  assert.equal(F.diasEntre('2026-01-01', '2026-12-31'), 364);
});

test('la semana empieza en lunes', () => {
  assert.equal(F.diaSemana('2026-12-03'), 3);            // jueves
  assert.equal(F.diaSemana('2026-12-07'), 0);            // lunes
  assert.equal(F.diaSemana('2026-12-06'), 6);            // domingo
  assert.equal(F.inicioSemana('2026-12-06'), '2026-11-30');
  assert.equal(F.DIAS_CORTOS[F.diaSemana('2026-12-03')], 'JUE');
});

test('formatos en español', () => {
  assert.equal(F.formatoCorto('2026-12-03'), '3 dic 2026');
  assert.equal(F.formatoLargo('2026-12-03'), 'jueves, 3 de diciembre de 2026');
});

test('hasta las 3:00 sigue siendo el día anterior', () => {
  assert.equal(F.hoy(3, new Date(2026, 11, 4, 1, 30)), '2026-12-03');
  assert.equal(F.hoy(3, new Date(2026, 11, 4, 3, 5)), '2026-12-04');
  assert.equal(F.hoy(0, new Date(2026, 11, 4, 0, 5)), '2026-12-04');
});

test('últimos días y rangos', () => {
  assert.deepEqual(F.ultimosDias(3, '2026-12-01'), ['2026-12-01', '2026-11-30', '2026-11-29']);
  assert.equal(F.rangoDias('2026-01-01', '2026-01-31').length, 31);
});
