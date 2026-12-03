// Pruebas de las estadísticas de la ficha. Se ejecutan con:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crearHabito, JUSTIFICADO } from '../js/datos/modelo.js';
import * as E from '../js/logica/estadisticas.js';
import { rangoDias } from '../js/logica/fechas.js';

const HOY = '2026-12-03';
const hechos = (dias) => Object.fromEntries(dias.map((d) => [d, 1]));

test('periodos y etiquetas', () => {
  assert.equal(E.clavePeriodo('2026-12-03', 'semana'), '2026-11-30');
  assert.equal(E.clavePeriodo('2026-12-03', 'mes'), '2026-12');
  assert.deepEqual(E.listaPeriodos('2026-11-15', HOY, 'mes'), ['2026-11', '2026-12']);
  assert.deepEqual(E.listaPeriodos('2025-12-31', '2026-01-01', 'anio'), ['2025', '2026']);
  assert.deepEqual(E.etiquetaPeriodo('2026-01', 'mes', '2025-12'), { arriba: 'ene', abajo: '2026' });
});

test('rachas: los justificados no las rompen; un fallo sí', () => {
  const h = crearHabito({ creado: '2026-11-20' });
  const reg = {
    ...hechos(rangoDias('2026-11-20', '2026-11-24')),   // 5 días
    '2026-11-25': JUSTIFICADO,                          // no rompe
    ...hechos(['2026-11-26', '2026-11-27']),            // la racha sigue: 20 → 27 (8 días)
    // 28 fallado → rompe
    ...hechos(rangoDias('2026-11-29', HOY)),            // 29 → 3 dic (5 días), en curso
  };
  const lista = E.rachas(h, reg, HOY);
  assert.deepEqual(lista.map((r) => [r.inicio, r.fin, r.dias]), [
    ['2026-11-29', HOY, 5],
    ['2026-11-20', '2026-11-27', 8],
  ]);
  assert.equal(E.rachaActual(h, reg, HOY), 5);
});

test('historial: cuenta días (Sí/No) o suma cantidades (medible)', () => {
  const h = crearHabito({ tipo: 'medible', objetivo: 10, creado: '2026-11-30' });
  const hist = E.historialPorPeriodo(h, { '2026-11-30': 4, '2026-12-01': 6, '2026-12-03': 2.5 }, HOY, 'semana');
  assert.deepEqual(hist, [{ periodo: '2026-11-30', valor: 12.5 }]);
});

test('resumen: total de veces cumplido', () => {
  const h = crearHabito({ creado: '2026-11-01' });
  const r = E.resumen(h, hechos(['2026-11-02', '2026-11-03', HOY]), HOY);
  assert.equal(r.total, 3);
  assert.ok(r.actual > 0 && r.actual < 1);
});
