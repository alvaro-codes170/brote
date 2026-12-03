// =========================================================
// calendario.js — calendario en cuadrícula (filas = días, columnas = semanas)
// =========================================================
import {
  sumarDias, inicioSemana, numeroDia, numeroMes, numeroAnio, MESES_CORTOS, DIAS_INICIAL, formatoLargo,
} from '../logica/fechas.js';
import { estaProgramado } from '../logica/frecuencia.js';
import { gradoCumplimiento, esJustificado } from '../logica/cumplimiento.js';
import { primerDia } from '../logica/eventos.js';

const SEMANAS_MINIMAS = 26;   // se muestra como mínimo medio año

/** HTML del calendario de un hábito. */
export function calendarioHtml(habito, registrosHabito = {}, claveHoy, editando) {
  const ultimaSemana = inicioSemana(claveHoy);
  const desdeHistorial = inicioSemana(primerDia(habito, registrosHabito, claveHoy));
  const desdeMinimo = sumarDias(ultimaSemana, -7 * (SEMANAS_MINIMAS - 1));
  const primeraSemana = desdeHistorial < desdeMinimo ? desdeHistorial : desdeMinimo;

  const columnas = [];
  let mesAnterior = null;
  for (let lunes = primeraSemana; lunes <= ultimaSemana; lunes = sumarDias(lunes, 7)) {
    // Nombre del mes encima de la primera semana de cada mes (y el año en enero).
    const mes = numeroMes(lunes);
    let cabecera = '';
    if (mes !== mesAnterior) {
      cabecera = mes === 0 || mesAnterior === null ? `${MESES_CORTOS[mes]} ${numeroAnio(lunes)}` : MESES_CORTOS[mes];
      mesAnterior = mes;
    }
    const dias = [];
    for (let i = 0; i < 7; i++) dias.push(celdaCalendario(habito, registrosHabito, sumarDias(lunes, i), claveHoy, editando));
    columnas.push(`<div class="calendario__semana"><span class="calendario__mes">${cabecera}</span>${dias.join('')}</div>`);
  }

  return `
    <div class="calendario ${editando ? 'esta-editando' : ''}">
      <div class="calendario__scroll">${columnas.join('')}</div>
      <div class="calendario__dias-semana" aria-hidden="true">
        <span></span>${DIAS_INICIAL.map((d) => `<span>${d}</span>`).join('')}
      </div>
    </div>`;
}

function celdaCalendario(habito, registrosHabito, clave, claveHoy, editando) {
  if (clave > claveHoy) return '<span class="calendario__dia es-futuro"></span>';
  const valor = registrosHabito[clave];
  let clase = '';
  if (esJustificado(valor)) clase = 'es-justificado';
  else if (valor !== undefined) {
    const grado = gradoCumplimiento(habito, valor);
    clase = grado >= 1 ? 'es-cumplido' : grado > 0 ? 'es-parcial' : '';
  }
  if (!estaProgramado(habito, clave)) clase += ' no-toca';
  if (clave === claveHoy) clase += ' es-hoy';
  const etiqueta = formatoLargo(clave);
  return editando
    ? `<button class="calendario__dia ${clase}" data-fecha="${clave}" aria-label="${etiqueta}">${numeroDia(clave)}</button>`
    : `<span class="calendario__dia ${clase}" title="${etiqueta}">${numeroDia(clave)}</span>`;
}
