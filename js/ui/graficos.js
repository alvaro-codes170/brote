// =========================================================
// graficos.js — gráficos de línea y de barras en SVG
// =========================================================
// Al final NO usamos Chart.js: estos gráficos son sencillos y dibujarlos
// nosotros con SVG nos ahorra descargar una librería de 200 KB, funciona
// sin internet y encaja exactamente con el estilo de la app.
//
// Cada gráfico se puede desplazar en horizontal para ver el pasado;
// al abrirse, se coloca al final (lo más reciente).
import { escapar } from './iconos.js';

const ALTO = 170;          // alto de la zona de dibujo
const MARGEN_ARRIBA = 18;  // espacio para los números encima de las barras
const ALTO_ETIQUETAS = 34; // espacio para las fechas de abajo

/**
 * puntos: [{ etiqueta: { arriba, abajo }, valor }]
 * Devuelve el HTML del gráfico de línea (valores de 0 a 1 → 0 % a 100 %).
 */
export function graficoLinea(puntos, anchoPunto = 40) {
  const ancho = Math.max(puntos.length * anchoPunto, anchoPunto);
  const y = (v) => MARGEN_ARRIBA + (1 - v) * (ALTO - MARGEN_ARRIBA);
  const x = (i) => i * anchoPunto + anchoPunto / 2;

  const linea = puntos.map((p, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)},${y(p.valor).toFixed(1)}`).join(' ');
  const circulos = puntos.map((p, i) =>
    `<circle cx="${x(i)}" cy="${y(p.valor)}" r="3.5"><title>${Math.round(p.valor * 100)} %</title></circle>`).join('');

  return envolver(ancho, `
    ${lineasGuia(ancho, [0, 0.2, 0.4, 0.6, 0.8, 1].map(y))}
    <path class="grafico__linea" d="${linea}"/>
    <g class="grafico__puntos">${circulos}</g>
    ${etiquetas(puntos, x)}`,
  [100, 80, 60, 40, 20, 0].map((v, i) => ({ texto: `${v} %`, y: y(1 - i * 0.2) })));
}

/**
 * Barras con el número encima.
 * puntos: [{ etiqueta, valor }]
 */
export function graficoBarras(puntos, anchoPunto = 40) {
  const ancho = Math.max(puntos.length * anchoPunto, anchoPunto);
  const maximo = Math.max(...puntos.map((p) => p.valor), 1);
  const y = (v) => MARGEN_ARRIBA + (1 - v / maximo) * (ALTO - MARGEN_ARRIBA);
  const anchoBarra = Math.min(anchoPunto * 0.55, 22);

  const barras = puntos.map((p, i) => {
    if (p.valor <= 0) return '';
    const cx = i * anchoPunto + anchoPunto / 2;
    const texto = Number.isInteger(p.valor) ? p.valor : p.valor.toLocaleString('es-ES', { maximumFractionDigits: 1 });
    return `
      <rect x="${cx - anchoBarra / 2}" y="${y(p.valor)}" width="${anchoBarra}" height="${ALTO - y(p.valor)}" rx="2"/>
      <text class="grafico__valor" x="${cx}" y="${y(p.valor) - 5}">${texto}</text>`;
  }).join('');

  return envolver(ancho, `
    ${lineasGuia(ancho, [0.25, 0.5, 0.75, 1].map((f) => y(maximo * f)))}
    <g class="grafico__barras">${barras}</g>
    ${etiquetas(puntos, (i) => i * anchoPunto + anchoPunto / 2)}`, []);
}

// ---- Piezas comunes ----
function lineasGuia(ancho, alturas) {
  return alturas.map((h) => `<line class="grafico__guia" x1="0" x2="${ancho}" y1="${h}" y2="${h}"/>`).join('')
    + `<line class="grafico__base" x1="0" x2="${ancho}" y1="${ALTO}" y2="${ALTO}"/>`;
}

function etiquetas(puntos, x) {
  return puntos.map((p, i) => `
    <text class="grafico__etiqueta" x="${x(i)}" y="${ALTO + 15}">${escapar(p.etiqueta.arriba)}</text>
    ${p.etiqueta.abajo ? `<text class="grafico__etiqueta grafico__etiqueta--fuerte" x="${x(i)}" y="${ALTO + 29}">${escapar(p.etiqueta.abajo)}</text>` : ''}`).join('');
}

function envolver(ancho, contenido, ejes) {
  return `
    <div class="grafico">
      <div class="grafico__scroll">
        <svg class="grafico__svg" width="${ancho}" height="${ALTO + ALTO_ETIQUETAS}"
             viewBox="0 0 ${ancho} ${ALTO + ALTO_ETIQUETAS}">${contenido}</svg>
      </div>
      ${ejes.length ? `<div class="grafico__ejes">${ejes.map((e) =>
        `<span style="top:${e.y}px">${e.texto}</span>`).join('')}</div>` : ''}
    </div>`;
}

/** Desplaza todos los gráficos (y calendarios) de un contenedor hasta el final (lo más reciente). */
export function irAlFinal(contenedor) {
  contenedor.querySelectorAll('.grafico__scroll, .calendario__scroll').forEach((el) => {
    el.scrollLeft = el.scrollWidth;
  });
}
