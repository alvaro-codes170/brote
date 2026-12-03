// =========================================================
// estadisticas.js — cálculos para la ficha del hábito
// =========================================================
import {
  sumarDias, inicioSemana, diaSemana, diasEntre, numeroDia, numeroMes, numeroAnio, MESES_CORTOS,
} from './fechas.js';
import { seriePuntuacion } from './puntuacion.js';
import { oportunidades, primerDia } from './eventos.js';
import { estaCumplido, esJustificado } from './cumplimiento.js';

// ---------------------------------------------------------
// Periodos: día, semana, mes, año
// ---------------------------------------------------------
export const PERIODOS = [
  { id: 'dia', nombre: 'Día' },
  { id: 'semana', nombre: 'Semana' },
  { id: 'mes', nombre: 'Mes' },
  { id: 'anio', nombre: 'Año' },
];

/** Clave del periodo al que pertenece un día. Semana → su lunes; mes → "2026-12"; año → "2026". */
export function clavePeriodo(clave, periodo) {
  if (periodo === 'semana') return inicioSemana(clave);
  if (periodo === 'mes') return clave.slice(0, 7);
  if (periodo === 'anio') return clave.slice(0, 4);
  return clave;
}

/** Primer día de un periodo a partir de su clave. */
function primerDiaPeriodo(clavePer, periodo) {
  if (periodo === 'mes') return `${clavePer}-01`;
  if (periodo === 'anio') return `${clavePer}-01-01`;
  return clavePer;
}

/** Periodo siguiente. */
function siguientePeriodo(clavePer, periodo) {
  if (periodo === 'dia') return sumarDias(clavePer, 1);
  if (periodo === 'semana') return sumarDias(clavePer, 7);
  if (periodo === 'mes') {
    let [a, m] = clavePer.split('-').map(Number);
    m += 1;
    if (m > 12) { m = 1; a += 1; }
    return `${a}-${String(m).padStart(2, '0')}`;
  }
  return String(Number(clavePer) + 1);
}

/** Lista de claves de periodo desde el día "desde" hasta "hasta". */
export function listaPeriodos(desde, hasta, periodo) {
  const lista = [];
  const ultimo = clavePeriodo(hasta, periodo);
  for (let p = clavePeriodo(desde, periodo); p <= ultimo; p = siguientePeriodo(p, periodo)) lista.push(p);
  return lista;
}

/**
 * Etiqueta corta para el eje: { arriba, abajo }.
 * "abajo" solo aparece cuando cambia el mes o el año, para no repetir.
 */
export function etiquetaPeriodo(clavePer, periodo, anterior) {
  const dia = primerDiaPeriodo(clavePer, periodo);
  const diaAnterior = anterior ? primerDiaPeriodo(anterior, periodo) : null;
  if (periodo === 'anio') return { arriba: clavePer, abajo: '' };
  if (periodo === 'mes') {
    return {
      arriba: MESES_CORTOS[numeroMes(dia)],
      abajo: !diaAnterior || numeroAnio(dia) !== numeroAnio(diaAnterior) ? String(numeroAnio(dia)) : '',
    };
  }
  const cambiaMes = !diaAnterior || numeroMes(dia) !== numeroMes(diaAnterior);
  return { arriba: String(numeroDia(dia)), abajo: cambiaMes ? MESES_CORTOS[numeroMes(dia)] : '' };
}

// ---------------------------------------------------------
// Resumen
// ---------------------------------------------------------
/** Puntuación actual, cambio respecto a hace un mes y un año, y total de veces cumplido. */
export function resumen(habito, registrosHabito = {}, claveHoy) {
  const serie = seriePuntuacion(habito, registrosHabito, claveHoy);
  const puntuacionEn = (clave) => {
    const i = serie.length - 1 - diasEntre(clave, claveHoy);
    return i >= 0 ? serie[i].puntuacion : 0;
  };
  const actual = puntuacionEn(claveHoy);
  const total = Object.entries(registrosHabito)
    .filter(([clave, valor]) => clave <= claveHoy && !esJustificado(valor) && valor !== undefined && estaCumplido(habito, valor))
    .length;

  return {
    actual,
    cambioMes: actual - puntuacionEn(sumarDias(claveHoy, -30)),
    cambioAnio: actual - puntuacionEn(sumarDias(claveHoy, -365)),
    total,
  };
}

// ---------------------------------------------------------
// Gráficos
// ---------------------------------------------------------
/** Puntuación al final de cada periodo: [{ periodo, valor (0-1) }] */
export function puntuacionPorPeriodo(habito, registrosHabito, claveHoy, periodo) {
  const serie = seriePuntuacion(habito, registrosHabito, claveHoy);
  const porPeriodo = new Map();
  for (const { fecha, puntuacion } of serie) porPeriodo.set(clavePeriodo(fecha, periodo), puntuacion);
  return [...porPeriodo].map(([p, valor]) => ({ periodo: p, valor }));
}

/**
 * Historial: cuánto se hizo en cada periodo.
 * Sí/No → número de días cumplidos; medible → suma de cantidades.
 */
export function historialPorPeriodo(habito, registrosHabito = {}, claveHoy, periodo) {
  const desde = primerDia(habito, registrosHabito, claveHoy);
  const sumas = new Map(listaPeriodos(desde, claveHoy, periodo).map((p) => [p, 0]));
  for (const [clave, valor] of Object.entries(registrosHabito)) {
    if (clave > claveHoy || typeof valor !== 'number') continue;
    const p = clavePeriodo(clave, periodo);
    if (!sumas.has(p)) continue;
    sumas.set(p, sumas.get(p) + (habito.tipo === 'sino' ? 1 : valor));
  }
  return [...sumas].map(([p, valor]) => ({ periodo: p, valor: Math.round(valor * 100) / 100 }));
}

// ---------------------------------------------------------
// Rachas
// ---------------------------------------------------------
/**
 * Rachas: tramos de oportunidades cumplidas seguidas, sin ningún fallo en medio.
 * Los días que no tocaban y los justificados no rompen la racha.
 * Devuelve [{ inicio, fin, dias }] ordenadas de la más reciente a la más antigua.
 */
export function rachas(habito, registrosHabito, claveHoy) {
  const lista = [];
  let actual = null;
  for (const { fecha, valor } of oportunidades(habito, registrosHabito, claveHoy)) {
    if (valor >= 1) {
      if (actual) actual.fin = fecha;
      else actual = { inicio: fecha, fin: fecha };
    } else if (actual) {
      lista.push(actual);
      actual = null;
    }
  }
  if (actual) lista.push(actual);
  return lista.map((r) => ({ ...r, dias: diasEntre(r.inicio, r.fin) + 1 })).reverse();
}

/** Racha en curso (en días), o 0. Sigue viva si su último día cumplido no ha sido seguido de un fallo. */
export function rachaActual(habito, registrosHabito, claveHoy) {
  const eventos = oportunidades(habito, registrosHabito, claveHoy);
  if (!eventos.length || eventos[eventos.length - 1].valor < 1) return 0;
  return rachas(habito, registrosHabito, claveHoy)[0]?.dias || 0;
}

/** Las mejores rachas (las más largas), mostradas por orden de fecha como en Loop. */
export function mejoresRachas(habito, registrosHabito, claveHoy, cuantas = 10) {
  return rachas(habito, registrosHabito, claveHoy)
    .sort((a, b) => b.dias - a.dias)
    .slice(0, cuantas)
    .sort((a, b) => (a.inicio < b.inicio ? 1 : -1));
}

// ---------------------------------------------------------
// Frecuencia por día de la semana
// ---------------------------------------------------------
/**
 * Cuántas veces se cumplió cada día de la semana, mes a mes (últimos "meses").
 * Devuelve { meses: ["2026-01", …], cuentas: [mes][diaSemana] }
 */
export function frecuenciaPorDiaSemana(habito, registrosHabito = {}, claveHoy, meses = 12) {
  const listaMeses = [];
  let p = clavePeriodo(claveHoy, 'mes');
  for (let i = 0; i < meses; i++) {
    listaMeses.unshift(p);
    const [a, m] = p.split('-').map(Number);
    p = m === 1 ? `${a - 1}-12` : `${a}-${String(m - 1).padStart(2, '0')}`;
  }
  const indice = new Map(listaMeses.map((mes, i) => [mes, i]));
  const cuentas = listaMeses.map(() => Array(7).fill(0));
  for (const [clave, valor] of Object.entries(registrosHabito)) {
    const i = indice.get(clave.slice(0, 7));
    if (i === undefined || clave > claveHoy || typeof valor !== 'number') continue;
    if (estaCumplido(habito, valor)) cuentas[i][diaSemana(clave)]++;
  }
  return { meses: listaMeses, cuentas };
}
