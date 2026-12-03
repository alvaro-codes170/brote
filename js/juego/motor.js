// =========================================================
// motor.js — calcula el estado de la mascota a partir del historial
// =========================================================
// La partida NO se guarda: se recalcula entera cada vez, día a día, desde
// el día en que nació la mascota (juego.inicio) hasta hoy. Así:
//   · si editas un día pasado, todo se recalcula sin trampas;
//   · si cambias config-juego.js, se aplica a toda la partida.
// Las fórmulas están explicadas en config-juego.js.

import { XP, NIVELES, ETAPAS, VIDA, DESMAYO, EXPRESIONES, ATRIBUTOS } from './config-juego.js';
import { CATEGORIAS } from '../datos/modelo.js';
import { oportunidades } from '../logica/eventos.js';
import { estaProgramado } from '../logica/frecuencia.js';
import { esJustificado } from '../logica/cumplimiento.js';
import { sumarDias, diasEntre } from '../logica/fechas.js';

/** XP necesaria para pasar del nivel n al n+1. */
export const costeNivel = (n) => Math.round(NIVELES.base * NIVELES.crecimiento ** (n - 1));

/** Índice de la etapa (0 = huevo … 4 = forma final) para un nivel. */
export function etapaDeNivel(nivel) {
  let indice = 0;
  ETAPAS.forEach((e, i) => { if (nivel >= e.nivel) indice = i; });
  return indice;
}

export function expresionDeVida(vida) {
  const porcentaje = (vida / VIDA.maxima) * 100;
  return EXPRESIONES.find((e) => porcentaje >= e.desde) || EXPRESIONES[EXPRESIONES.length - 1];
}

/** ¿Está ese día dentro de unas vacaciones? */
export function enVacaciones(juego, fecha) {
  return (juego.vacaciones || []).some((v) => fecha >= v.desde && (!v.hasta || fecha <= v.hasta));
}

const ATRIBUTO_DE_CATEGORIA = Object.fromEntries(CATEGORIAS.map((c) => [c.id, c.atributo]));

/**
 * Simula la partida completa. Devuelve el estado actual de la mascota.
 */
export function simularJuego(datos, claveHoy) {
  const juego = datos.juego;
  const atributos = Object.fromEntries(ATRIBUTOS.map((a) => [a.id, 0]));
  const estado = {
    iniciado: Boolean(juego.inicio && juego.especie),
    nivel: 1,
    xpNivel: 0,               // XP dentro del nivel actual
    xpTotalGanada: 0,         // toda la XP ganada (sin restar desmayos): sirve para el "+XP"
    vida: VIDA.inicial,
    atributos,
    desmayos: 0,
    ultimoDesmayo: null,
    diario: [],               // [{ fecha, xp, cambioVida, vida, desmayo }]
  };
  if (!estado.iniciado) return completar(estado, juego, claveHoy);

  // 1) Reunir las oportunidades de todos los hábitos, agrupadas por día.
  const porDia = new Map();
  for (const habito of datos.habitos) {
    const reg = datos.registros[habito.id] || {};
    for (const ev of oportunidades(habito, reg, claveHoy, { parcialHoy: true })) {
      if (ev.fecha < juego.inicio) continue;
      // Un hábito archivado deja de contar desde que se archivó (lo ganado se conserva).
      if (habito.archivado && habito.archivadoDesde && ev.fecha >= habito.archivadoDesde) continue;
      if (!porDia.has(ev.fecha)) porDia.set(ev.fecha, []);
      porDia.get(ev.fecha).push({ habito, valor: ev.valor });
    }
  }

  // 2) Recorrer los días en orden.
  const rachas = new Map();   // id hábito → { inicio, premiados: Set }
  for (let dia = juego.inicio; dia <= claveHoy; dia = sumarDias(dia, 1)) {
    const eventos = porDia.get(dia) || [];
    const vacaciones = enVacaciones(juego, dia);
    const esHoy = dia === claveHoy;

    // Oportunidades del día para repartir daño y curación.
    // Hoy: los hábitos que tocan hoy (aunque aún no se hayan hecho).
    const contados = eventos.filter((e) => e.valor > 0 || !vacaciones);
    const total = esHoy
      ? Math.max(programadosHoy(datos, claveHoy, juego) + eventos.filter((e) => e.habito.frecuencia.modo === 'semanal').length, eventos.length, 1)
      : Math.max(contados.length, 1);

    let xpDia = 0;
    let cambioVida = 0;

    for (const { habito, valor } of eventos) {
      if (valor > 0) {
        // XP y atributo
        xpDia += XP.porHabito * valor;
        atributos[ATRIBUTO_DE_CATEGORIA[habito.categoria]] += valor;
        cambioVida += (VIDA.curacionDiaCompleto * valor) / total;
      }
      if (valor >= 1) {
        // Racha: bonus al llegar a 7, 30 y 100 días
        const racha = rachas.get(habito.id) || { inicio: dia, premiados: new Set() };
        rachas.set(habito.id, racha);
        const dias = diasEntre(racha.inicio, dia) + 1;
        for (const [umbral, bonus] of Object.entries(XP.bonusRacha)) {
          if (dias >= Number(umbral) && !racha.premiados.has(umbral)) {
            racha.premiados.add(umbral);
            xpDia += bonus;
          }
        }
      } else if (!vacaciones && !esHoy) {
        // Fallo (o cumplido a medias): rompe la racha. Hoy no: el día aún no ha terminado.
        rachas.delete(habito.id);
        if (valor === 0) cambioVida -= VIDA.danioDiaCompleto / total;
        else cambioVida -= (VIDA.danioDiaCompleto * (1 - valor)) / total;
      }
    }

    // Aplicar XP (subiendo de nivel las veces que haga falta)
    sumarXp(estado, xpDia);

    // Aplicar vida
    estado.vida = Math.min(VIDA.maxima, estado.vida + cambioVida);
    let desmayo = false;
    if (estado.vida <= 0) {
      desmayo = true;
      estado.desmayos++;
      estado.ultimoDesmayo = dia;
      estado.xpNivel = Math.floor(estado.xpNivel * (1 - DESMAYO.perdidaXp));
      estado.vida = VIDA.maxima * DESMAYO.vidaAlDespertar;
    }

    estado.diario.push({ fecha: dia, xp: xpDia, cambioVida, vida: estado.vida, desmayo });
  }

  return completar(estado, juego, claveHoy);
}

function sumarXp(estado, cantidad) {
  estado.xpNivel += cantidad;
  estado.xpTotalGanada += cantidad;
  while (estado.xpNivel >= costeNivel(estado.nivel)) {
    estado.xpNivel -= costeNivel(estado.nivel);
    estado.nivel++;
  }
}

/** Hábitos de días concretos o diarios que tocan hoy (sin justificar y sin archivar). */
function programadosHoy(datos, claveHoy, juego) {
  if (claveHoy < juego.inicio) return 0;
  return datos.habitos.filter((h) =>
    !h.archivado
    && h.frecuencia.modo !== 'semanal'
    && estaProgramado(h, claveHoy)
    && !esJustificado(datos.registros[h.id]?.[claveHoy])).length;
}

/** Añade los datos derivados (etapa, expresión, atributo dominante…). */
function completar(estado, juego, claveHoy) {
  const indiceEtapa = etapaDeNivel(estado.nivel);
  const dominante = Object.entries(estado.atributos).sort((a, b) => b[1] - a[1])[0];
  const ayer = estado.diario.find((d) => d.fecha === sumarDias(claveHoy, -1)) || null;
  const deHoy = estado.diario.find((d) => d.fecha === claveHoy) || null;
  return {
    ...estado,
    xpSiguiente: costeNivel(estado.nivel),
    indiceEtapa,
    etapa: ETAPAS[indiceEtapa],
    siguienteEtapa: ETAPAS[indiceEtapa + 1] || null,
    expresion: expresionDeVida(estado.vida),
    atributoDominante: dominante && dominante[1] > 0 ? ATRIBUTOS.find((a) => a.id === dominante[0]) : null,
    vacacionesActivas: enVacaciones(juego, claveHoy),
    hoy: deHoy,
    ayer,
  };
}
