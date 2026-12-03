// Pruebas del motor del juego. Se ejecutan con:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { datosIniciales, crearHabito, JUSTIFICADO } from '../js/datos/modelo.js';
import { simularJuego, costeNivel, etapaDeNivel } from '../js/juego/motor.js';
import { rangoDias } from '../js/logica/fechas.js';

const HOY = '2026-12-10';

function partida({ habitos, registros = {}, inicio = '2026-12-01', vacaciones = [] }) {
  const d = datosIniciales();
  d.habitos = habitos;
  d.registros = registros;
  Object.assign(d.juego, { inicio, especie: 'brote', nombreMascota: 'Pipo', vacaciones });
  return d;
}
const hechos = (dias) => Object.fromEntries(dias.map((x) => [x, 1]));

test('curva de niveles y etapas', () => {
  assert.equal(costeNivel(1), 100);
  assert.equal(costeNivel(2), 115);
  assert.equal(etapaDeNivel(1), 0);
  assert.equal(etapaDeNivel(3), 1);
  assert.equal(etapaDeNivel(25), 4);
});

test('sin mascota elegida no hay partida', () => {
  const d = datosIniciales();
  assert.equal(simularJuego(d, HOY).iniciado, false);
});

test('XP: 10 por hábito cumplido + bonus de racha a los 7 días', () => {
  const h = crearHabito({ creado: '2026-12-01', categoria: 'salud' });
  const d = partida({ habitos: [h], registros: { [h.id]: hechos(rangoDias('2026-12-01', HOY)) } });
  const e = simularJuego(d, HOY);
  assert.equal(e.xpTotalGanada, 10 * 10 + 50);   // 10 días + bonus de 7
  assert.equal(e.atributos.fuerza, 10);
  assert.equal(e.atributoDominante.id, 'fuerza');
  assert.equal(e.vida, 100);
  assert.equal(e.nivel, 2);                        // 150 XP: nivel 2 (100) + 50
  assert.equal(e.xpNivel, 50);
});

test('medibles dan XP proporcional', () => {
  const h = crearHabito({ tipo: 'medible', objetivo: 30, creado: HOY });
  const d = partida({ habitos: [h], registros: { [h.id]: { [HOY]: 15 } }, inicio: HOY });
  assert.equal(simularJuego(d, HOY).xpTotalGanada, 5);
});

test('vida: un día sin hacer nada quita 25; hoy sin hacer no quita', () => {
  const h = crearHabito({ creado: '2026-12-08' });
  const d = partida({ habitos: [h], inicio: '2026-12-08' });
  const e = simularJuego(d, HOY);   // 8 y 9 fallados (−50); hoy no cuenta
  assert.equal(e.vida, 50);
  assert.equal(e.expresion.id, 'normal');
});

test('el daño se reparte entre los hábitos del día', () => {
  const a = crearHabito({ creado: '2026-12-09' });
  const b = crearHabito({ creado: '2026-12-09' });
  const d = partida({ habitos: [a, b], registros: { [a.id]: { '2026-12-09': 1 } }, inicio: '2026-12-09' });
  // día 9: 1 de 2 → +5 −12,5 (pero la vida no pasa de 100 antes de restar: 100 + 5 − 12,5 = 92,5)
  assert.equal(simularJuego(d, HOY).vida, 92.5);
});

test('desmayo: pierde la mitad de la XP del nivel y vuelve con 50 de vida', () => {
  const h = crearHabito({ creado: '2026-12-01' });
  // 1 al 3 cumplidos (30 XP), luego 4 al 7 sin hacer: −100 → desmayo el día 7
  const d = partida({ habitos: [h], registros: { [h.id]: hechos(['2026-12-01', '2026-12-02', '2026-12-03']) } });
  const e = simularJuego(d, '2026-12-08');
  assert.equal(e.desmayos, 1);
  assert.equal(e.ultimoDesmayo, '2026-12-07');
  assert.equal(e.xpNivel, 15);
  assert.equal(e.nivel, 1);
  assert.equal(e.vida, 50);
});

test('vacaciones y días justificados no quitan vida', () => {
  const h = crearHabito({ creado: '2026-12-01' });
  const d = partida({
    habitos: [h],
    registros: { [h.id]: { '2026-12-01': JUSTIFICADO } },
    vacaciones: [{ desde: '2026-12-02', hasta: null }],
  });
  const e = simularJuego(d, HOY);
  assert.equal(e.vida, 100);
  assert.equal(e.vacacionesActivas, true);
});

test('editar un día pasado recalcula la partida', () => {
  const h = crearHabito({ creado: '2026-12-09' });
  const d = partida({ habitos: [h], inicio: '2026-12-09' });
  assert.equal(simularJuego(d, HOY).vida, 75);
  d.registros[h.id] = { '2026-12-09': 1 };
  assert.equal(simularJuego(d, HOY).vida, 100);
});
