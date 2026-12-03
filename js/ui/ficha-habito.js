// =========================================================
// ficha-habito.js — la pantalla de un hábito con sus estadísticas
// =========================================================
import * as estado from '../datos/estado.js';
import { colorCss, CATEGORIAS } from '../datos/modelo.js';
import { hoy, formatoCorto, MESES_CORTOS, DIAS_INICIAL, numeroMes } from '../logica/fechas.js';
import { textoFrecuencia } from '../logica/frecuencia.js';
import { formatoCantidad } from '../logica/cumplimiento.js';
import * as E from '../logica/estadisticas.js';
import { ICONOS, escapar } from './iconos.js';
import { anilloSvg } from './anillo.js';
import { graficoLinea, graficoBarras, irAlFinal } from './graficos.js';
import { calendarioHtml } from './calendario.js';
import { tocarDia, alternarJustificado, detectarPulsacionLarga } from './marcar.js';
import { registrarPantalla, volver, irA } from './rutas.js';

const ANCHO_PUNTO = { dia: 30, semana: 40, mes: 44, anio: 56 };

let seccion;
let idActual = null;
let editandoCalendario = false;
const periodoElegido = { puntuacion: 'semana', historial: 'semana' };

export function iniciarFicha() {
  seccion = document.createElement('section');
  seccion.className = 'pantalla ficha';
  seccion.hidden = true;
  document.body.append(seccion);

  registrarPantalla('habito', {
    mostrar: (id) => { idActual = id; editandoCalendario = false; dibujar(); },
    ocultar: () => { idActual = null; seccion.hidden = true; seccion.innerHTML = ''; },
  });

  // Si cambian los datos mientras la ficha está abierta (p. ej. al editar el calendario), redibujar.
  estado.alCambiar(() => { if (idActual) dibujar(); });

  seccion.addEventListener('click', alHacerClic);
  seccion.addEventListener('change', (e) => {
    const selector = e.target.closest('[data-periodo]');
    if (!selector) return;
    periodoElegido[selector.dataset.periodo] = selector.value;
    dibujar();
  });
  acabaDeHaberPulsacionLarga = detectarPulsacionLarga(seccion, '.esta-editando .calendario__dia[data-fecha]', (el) => {
    alternarJustificado(habitoActual(), el.dataset.fecha);
  });
}

let acabaDeHaberPulsacionLarga = () => false;

const habitoActual = () => estado.obtener().habitos.find((h) => h.id === idActual);

function dibujar() {
  const habito = habitoActual();
  if (!habito) { volver(); return; }
  const datos = estado.obtener();
  const reg = datos.registros[habito.id] || {};
  const claveHoy = hoy(datos.ajustes.horaCorte);
  const r = E.resumen(habito, reg, claveHoy);

  // Recordar dónde estaba el scroll horizontal de cada bloque, para no "saltar" al redibujar.
  const scrollPrevio = [...seccion.querySelectorAll('.grafico__scroll, .calendario__scroll')].map((el) => el.scrollLeft);
  const scrollVertical = seccion.scrollTop;
  const habiaContenido = seccion.innerHTML !== '';

  seccion.style.setProperty('--color-habito', colorCss(habito.color));
  seccion.innerHTML = `
    <header class="barra-superior barra-superior--pantalla ficha__barra">
      <button class="boton-icono" data-accion="volver" aria-label="Volver">${ICONOS.atras}</button>
      <h1 class="barra-superior__titulo barra-superior__titulo--pantalla">${escapar(habito.nombre)}</h1>
      <button class="boton-icono" data-accion="editar" aria-label="Editar hábito">${ICONOS.editar}</button>
    </header>

    <div class="ficha__info">
      ${habito.pregunta ? `<p class="ficha__pregunta">${escapar(habito.pregunta)}</p>` : ''}
      <p class="ficha__detalles">
        <span>📅 ${textoFrecuencia(habito)}</span>
        ${habito.tipo === 'medible' ? `<span>🎯 ${habito.tipoObjetivo === 'maximo' ? 'Máx.' : 'Mín.'} ${formatoCantidad(habito.objetivo)} ${escapar(habito.unidad)}</span>` : ''}
        <span>🏷️ ${CATEGORIAS.find((c) => c.id === habito.categoria)?.nombre || ''}</span>
        ${habito.recordatorio ? `<span>🔔 ${habito.recordatorio.hora}</span>` : ''}
      </p>
      ${habito.notas ? `<p class="ficha__notas">${escapar(habito.notas)}</p>` : ''}
    </div>

    <div class="contenido ficha__contenido">
      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Resumen</h2>
        <div class="resumen">
          ${anilloSvg(r.actual, 48, 7)}
          ${datoResumen(`${Math.round(r.actual * 100)} %`, 'Puntuación')}
          ${datoResumen(conSigno(r.cambioMes), 'Mes')}
          ${datoResumen(conSigno(r.cambioAnio), 'Año')}
          ${datoResumen(r.total, 'Total')}
        </div>
      </section>

      <section class="tarjeta bloque">
        <div class="bloque__cabecera">
          <h2 class="bloque__titulo">Puntuación</h2>${selectorPeriodo('puntuacion')}
        </div>
        ${graficoPuntuacion(habito, reg, claveHoy)}
      </section>

      <section class="tarjeta bloque">
        <div class="bloque__cabecera">
          <h2 class="bloque__titulo">Historial</h2>${selectorPeriodo('historial')}
        </div>
        ${graficoHistorial(habito, reg, claveHoy)}
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Calendario</h2>
        ${calendarioHtml(habito, reg, claveHoy, editandoCalendario)}
        ${editandoCalendario ? '<p class="bloque__ayuda">Toca un día para cambiarlo. Mantén pulsado para marcarlo como justificado.</p>' : ''}
        <button class="boton boton--texto boton--centrado" data-accion="editar-calendario">
          ${editandoCalendario ? 'Hecho' : 'Editar'}</button>
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Mejores rachas</h2>
        ${rachasHtml(E.mejoresRachas(habito, reg, claveHoy))}
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Frecuencia</h2>
        ${frecuenciaHtml(E.frecuenciaPorDiaSemana(habito, reg, claveHoy))}
      </section>
    </div>`;

  seccion.hidden = false;
  if (habiaContenido) {
    seccion.querySelectorAll('.grafico__scroll, .calendario__scroll').forEach((el, i) => { el.scrollLeft = scrollPrevio[i] ?? el.scrollWidth; });
    seccion.scrollTop = scrollVertical;
  } else {
    irAlFinal(seccion);
  }
}

// ---- Piezas ----
const datoResumen = (valor, texto) =>
  `<div class="resumen__dato"><strong>${valor}</strong><span>${texto}</span></div>`;

const conSigno = (cambio) => {
  const puntos = Math.round(cambio * 100);
  return `${puntos > 0 ? '+' : ''}${puntos} %`;
};

function selectorPeriodo(cual) {
  return `<select class="selector-periodo" data-periodo="${cual}" aria-label="Agrupar por">
    ${E.PERIODOS.map((p) => `<option value="${p.id}" ${periodoElegido[cual] === p.id ? 'selected' : ''}>${p.nombre}</option>`).join('')}
  </select>`;
}

function conEtiquetas(lista, periodo) {
  return lista.map((p, i) => ({ ...p, etiqueta: E.etiquetaPeriodo(p.periodo, periodo, lista[i - 1]?.periodo) }));
}

function graficoPuntuacion(habito, reg, claveHoy) {
  const periodo = periodoElegido.puntuacion;
  return graficoLinea(conEtiquetas(E.puntuacionPorPeriodo(habito, reg, claveHoy, periodo), periodo), ANCHO_PUNTO[periodo]);
}

function graficoHistorial(habito, reg, claveHoy) {
  const periodo = periodoElegido.historial;
  return graficoBarras(conEtiquetas(E.historialPorPeriodo(habito, reg, claveHoy, periodo), periodo), ANCHO_PUNTO[periodo]);
}

function rachasHtml(lista) {
  if (!lista.length) return '<p class="bloque__ayuda">Todavía no hay rachas. ¡Empieza hoy!</p>';
  const maximo = Math.max(...lista.map((r) => r.dias));
  return `<div class="rachas">${lista.map((r) => {
    const proporcion = r.dias / maximo;
    return `
      <span class="rachas__fecha rachas__fecha--inicio">${formatoCorto(r.inicio)}</span>
      <span class="rachas__pista">
        <span class="rachas__barra" style="width:${Math.max(proporcion * 100, 14)}%;
              --intensidad:${Math.round(35 + proporcion * 65)}%">${r.dias}</span>
      </span>
      <span class="rachas__fecha">${formatoCorto(r.fin)}</span>`;
  }).join('')}</div>`;
}

function frecuenciaHtml({ meses, cuentas }) {
  const maximo = Math.max(1, ...cuentas.flat());
  const celda = 26;
  const ancho = meses.length * celda + 24;
  const puntos = meses.map((mes, x) => cuentas[x].map((n, y) => {
    const radio = n ? 2 + Math.sqrt(n / maximo) * 8 : 1.5;
    return `<circle cx="${x * celda + celda / 2}" cy="${y * celda + celda / 2}" r="${radio.toFixed(1)}"
              class="${n ? 'con-valor' : ''}"><title>${n}</title></circle>`;
  }).join('')).join('');
  const etiquetasMes = meses.map((mes, x) =>
    `<text x="${x * celda + celda / 2}" y="${7 * celda + 14}">${MESES_CORTOS[numeroMes(`${mes}-01`)]}</text>`).join('');
  const etiquetasDia = DIAS_INICIAL.map((d, y) =>
    `<text x="${meses.length * celda + 12}" y="${y * celda + celda / 2 + 4}">${d}</text>`).join('');
  return `<svg class="frecuencia" viewBox="0 0 ${ancho} ${7 * celda + 20}" role="img"
              aria-label="Veces cumplido por día de la semana en los últimos 12 meses">
    ${puntos}${etiquetasMes}${etiquetasDia}</svg>`;
}

// ---- Acciones ----
async function alHacerClic(e) {
  const dia = e.target.closest('.esta-editando .calendario__dia[data-fecha]');
  if (dia) {
    if (acabaDeHaberPulsacionLarga()) return;
    await tocarDia(habitoActual(), dia.dataset.fecha, dia);
    return;
  }
  const accion = e.target.closest('[data-accion]')?.dataset.accion;
  if (accion === 'volver') volver();
  if (accion === 'editar') irA('editar', idActual);
  if (accion === 'editar-calendario') { editandoCalendario = !editandoCalendario; dibujar(); }
}
