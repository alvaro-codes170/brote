// =========================================================
// juego-ui.js — une el juego con la app: mini mascota, +XP y avisos
// =========================================================
import * as estado from '../datos/estado.js';
import { colorCss } from '../datos/modelo.js';
import { hoy } from '../logica/fechas.js';
import { simularJuego } from '../juego/motor.js';
import { aparienciaDe } from '../juego/apariencia.js';
import { VIDA } from '../juego/config-juego.js';
import { pintarMascota } from '../juego/mascota/sprites.js';
import { alMarcar } from './marcar.js';
import { textoFlotante, mostrarAviso } from './avisos.js';
import { irA } from './rutas.js';

/** Estado actual del juego (se recalcula al cambiar los datos). */
export function estadoJuego(datos = estado.obtener()) {
  return simularJuego(datos, hoy(datos.ajustes.horaCorte));
}

export function iniciarJuegoUi() {
  const boton = document.getElementById('mini-mascota');
  boton.addEventListener('click', () => irA('mascota'));

  alMarcar.funcion = mostrarXpGanada;
  estado.alCambiar(actualizarMiniMascota);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) actualizarMiniMascota(); });
  actualizarMiniMascota();
}

// ---- Mini mascota de la barra superior ----
function actualizarMiniMascota() {
  const datos = estado.obtener();
  const boton = document.getElementById('mini-mascota');
  const lienzo = boton.querySelector('canvas');
  const barra = boton.querySelector('.mini-mascota__vida');

  if (!datos.juego.especie) {
    // Todavía no hay mascota: un huevo que invita a elegirla
    pintarMascota(lienzo, { especie: 'brote', etapa: 'huevo' });
    barra.style.setProperty('--vida', '100%');
    boton.classList.add('sin-mascota');
    boton.setAttribute('aria-label', 'Elegir mi mascota');
    return;
  }
  const e = estadoJuego(datos);
  pintarMascota(lienzo, aparienciaDe(e, datos.juego));
  barra.style.setProperty('--vida', `${(e.vida / VIDA.maxima) * 100}%`);
  barra.dataset.nivel = e.vida < 30 ? 'baja' : e.vida < 60 ? 'media' : 'alta';
  boton.classList.remove('sin-mascota');
  boton.classList.toggle('es-debil', e.expresion.id === 'debil');
  boton.setAttribute('aria-label',
    `${datos.juego.nombreMascota}: nivel ${e.nivel}, vida ${Math.round(e.vida)} de ${VIDA.maxima}`);

  avisarProgreso(e, datos);
}

// ---- "+XP" al marcar un hábito ----
function mostrarXpGanada({ habito, clave, valorAntes, posicion }) {
  const datos = estado.obtener();
  if (!datos.juego.especie) return;
  // XP con el valor de antes (copia de los datos con ese día como estaba)
  const regAntes = { ...(datos.registros[habito.id] || {}) };
  if (valorAntes === undefined) delete regAntes[clave];
  else regAntes[clave] = valorAntes;
  const antes = estadoJuego({ ...datos, registros: { ...datos.registros, [habito.id]: regAntes } });
  const ahora = estadoJuego(datos);
  const diferencia = Math.round(ahora.xpTotalGanada - antes.xpTotalGanada);
  if (diferencia > 0) textoFlotante(posicion, `+${diferencia} XP`, colorCss(habito.color));
  if (diferencia < 0) textoFlotante(posicion, `${diferencia} XP`, 'var(--texto-suave)');
}

// ---- Avisos de nivel y evolución ----
function avisarProgreso(e, datos) {
  const juego = datos.juego;
  const nombre = juego.nombreMascota;

  if (e.indiceEtapa > juego.etapaVista && location.hash !== '#/mascota') {
    mostrarAviso(`✨ ¡${nombre} está evolucionando! Toca para verlo`, { alTocar: () => irA('mascota'), duracion: 6000 });
  } else if (e.nivel > juego.nivelVisto) {
    mostrarAviso(`⭐ ¡${nombre} ha subido al nivel ${e.nivel}!`);
  }
  // Recordar lo ya avisado (sin volver a dibujar: solo se guarda).
  // La etapa vista la actualiza la pantalla de la mascota tras la animación.
  if (e.nivel !== juego.nivelVisto || e.indiceEtapa < juego.etapaVista) {
    estado.cambiarEnSilencio((d) => {
      d.juego.nivelVisto = e.nivel;
      if (e.indiceEtapa < d.juego.etapaVista) d.juego.etapaVista = e.indiceEtapa;
    });
  }
}
