// =========================================================
// fechas.js — todo lo relacionado con días y fechas
// =========================================================
// IDEA CLAVE: dentro de la app un día se representa como un texto
// "AAAA-MM-DD" (por ejemplo "2026-12-03"). Lo llamamos "clave".
// Ventajas: se puede guardar tal cual, se ordena bien alfabéticamente
// y no sufre los líos de zonas horarias de los objetos Date.

export const DIAS_CORTOS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
export const DIAS_LARGOS = ['lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado', 'domingo'];
export const DIAS_INICIAL = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
export const MESES_CORTOS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
export const MESES_LARGOS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio',
  'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

// Añade un 0 delante si hace falta: 3 → "03"
const dosCifras = (n) => String(n).padStart(2, '0');

/** Convierte un objeto Date en clave "AAAA-MM-DD" (usando la hora local). */
export function claveDeFecha(fecha) {
  return `${fecha.getFullYear()}-${dosCifras(fecha.getMonth() + 1)}-${dosCifras(fecha.getDate())}`;
}

/** Convierte una clave en un objeto Date (a las 12:00, para evitar sustos con el horario de verano). */
export function fechaDeClave(clave) {
  const [a, m, d] = clave.split('-').map(Number);
  return new Date(a, m - 1, d, 12);
}

/**
 * La clave del día de "hoy".
 * horaCorte: hasta qué hora de la madrugada se sigue contando como el día anterior.
 * Con horaCorte = 3, a las 01:30 del jueves todavía es "miércoles".
 */
export function hoy(horaCorte = 3, ahora = new Date()) {
  const ajustada = new Date(ahora.getTime() - horaCorte * 60 * 60 * 1000);
  return claveDeFecha(ajustada);
}

/** Suma (o resta, si n es negativo) días a una clave. */
export function sumarDias(clave, n) {
  const f = fechaDeClave(clave);
  f.setDate(f.getDate() + n);
  return claveDeFecha(f);
}

/** Día de la semana empezando en lunes: 0 = lunes … 6 = domingo. */
export function diaSemana(clave) {
  return (fechaDeClave(clave).getDay() + 6) % 7;
}

/** Clave del lunes de la semana de esa fecha. */
export function inicioSemana(clave) {
  return sumarDias(clave, -diaSemana(clave));
}

/** Días que hay de "desde" a "hasta" (positivo si hasta es posterior). */
export function diasEntre(desde, hasta) {
  return Math.round((fechaDeClave(hasta) - fechaDeClave(desde)) / 86400000);
}

/** Lista de claves desde "desde" hasta "hasta", ambas incluidas. */
export function rangoDias(desde, hasta) {
  const lista = [];
  for (let c = desde; c <= hasta; c = sumarDias(c, 1)) lista.push(c);
  return lista;
}

/** Número del día del mes: "2026-12-03" → 3 */
export const numeroDia = (clave) => Number(clave.slice(8, 10));
/** Mes (0 = enero): "2026-12-03" → 11 */
export const numeroMes = (clave) => Number(clave.slice(5, 7)) - 1;
/** Año: "2026-12-03" → 2026 */
export const numeroAnio = (clave) => Number(clave.slice(0, 4));

/** "3 dic 2026" */
export function formatoCorto(clave) {
  return `${numeroDia(clave)} ${MESES_CORTOS[numeroMes(clave)]} ${numeroAnio(clave)}`;
}

/** "jueves, 3 de diciembre de 2026" */
export function formatoLargo(clave) {
  return `${DIAS_LARGOS[diaSemana(clave)]}, ${numeroDia(clave)} de ${MESES_LARGOS[numeroMes(clave)]} de ${numeroAnio(clave)}`;
}

/** Los últimos n días, empezando por hoy: [hoy, ayer, anteayer…] */
export function ultimosDias(n, claveHoy) {
  return Array.from({ length: n }, (_, i) => sumarDias(claveHoy, -i));
}
