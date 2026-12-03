// =========================================================
// eventos.js — convierte el historial en una lista de "oportunidades"
// =========================================================
// Una OPORTUNIDAD es un momento en que el hábito tocaba hacerse.
// Cada una tiene un valor de 0 a 1 (0 = fallo, 1 = cumplido del todo).
// La usan la puntuación (paso 11) y el juego (Fase 3), así ambos
// siguen exactamente las mismas reglas de justicia:
//
//   · Días que no tocaban → no cuentan.
//   · Días justificados   → no cuentan.
//   · Hoy                  → solo cuenta si ya lo has cumplido
//                            (el día no ha terminado: no se castiga todavía).
//   · "X veces por semana" → cada vez hecha cuenta como un acierto (hasta X);
//                            las que falten se cuentan como fallos el domingo,
//                            cuando la semana ha terminado.

import { sumarDias, inicioSemana } from './fechas.js';
import { estaProgramado } from './frecuencia.js';
import { gradoCumplimiento, esJustificado } from './cumplimiento.js';

/** Primer día que se tiene en cuenta: el de creación o el primer día anotado, el más antiguo. */
export function primerDia(habito, registrosHabito, claveHoy) {
  let primero = habito.creado || claveHoy;
  for (const clave of Object.keys(registrosHabito || {})) if (clave < primero) primero = clave;
  return primero;
}

/**
 * Lista de oportunidades por orden de fecha: [{ fecha, valor }]
 * registrosHabito: { "AAAA-MM-DD": valor } de ese hábito.
 * parcialHoy: si es true, lo hecho hoy a medias (medibles) también cuenta (el juego
 *             da la XP proporcional en el momento; la puntuación espera al final del día).
 */
export function oportunidades(habito, registrosHabito = {}, claveHoy, { parcialHoy = false } = {}) {
  const desde = primerDia(habito, registrosHabito, claveHoy);
  if (habito.frecuencia.modo === 'semanal') return oportunidadesSemanales(habito, registrosHabito, desde, claveHoy);

  const lista = [];
  for (let c = desde; c <= claveHoy; c = sumarDias(c, 1)) {
    if (!estaProgramado(habito, c)) continue;
    const valor = registrosHabito[c];
    if (esJustificado(valor)) continue;
    const grado = gradoCumplimiento(habito, valor);
    if (c === claveHoy && (parcialHoy ? grado <= 0 : grado < 1)) continue;   // hoy aún no ha terminado
    lista.push({ fecha: c, valor: grado });
  }
  return lista;
}

function oportunidadesSemanales(habito, registrosHabito, desde, claveHoy) {
  const lista = [];
  const veces = habito.frecuencia.veces;

  for (let lunes = inicioSemana(desde); lunes <= claveHoy; lunes = sumarDias(lunes, 7)) {
    const domingo = sumarDias(lunes, 6);
    let diasValidos = 0;      // días de la semana desde que existe el hábito
    let justificados = 0;
    const aciertos = [];

    for (let i = 0; i < 7; i++) {
      const c = sumarDias(lunes, i);
      if (c < desde || c > claveHoy) continue;
      diasValidos++;
      const valor = registrosHabito[c];
      if (esJustificado(valor)) { justificados++; continue; }
      const grado = gradoCumplimiento(habito, valor);
      // Para medibles "como máximo", un día sin anotar no suma como acierto en semanales.
      if (grado > 0 && (valor !== undefined || habito.tipo === 'sino')) aciertos.push({ fecha: c, valor: grado });
    }

    // Veces exigidas: en la primera semana (si el hábito empezó a mitad), la parte
    // proporcional; y una menos por cada día justificado.
    const primeraSemana = lunes < desde;
    const base = primeraSemana ? Math.round((veces * diasValidos) / 7) : veces;
    const exigidas = Math.max(0, base - justificados);

    // Se cuentan como mucho X aciertos por semana.
    const contados = aciertos.slice(0, veces);
    lista.push(...contados);

    // Si la semana ya terminó, las veces que faltan son fallos (con fecha del domingo).
    if (domingo < claveHoy) {
      for (let k = contados.length; k < exigidas; k++) lista.push({ fecha: domingo, valor: 0 });
    }
  }
  return lista;
}
