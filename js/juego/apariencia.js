// =========================================================
// apariencia.js — traduce el estado del juego a "cómo se ve" la mascota
// =========================================================
// Es el puente entre la lógica (motor.js) y el dibujo (mascota/sprites.js).
import { ETAPAS } from './config-juego.js';

export function aparienciaDe(estadoJuego, juego) {
  const esHuevo = estadoJuego.etapa.id === 'huevo';
  return {
    especie: juego.especie || 'brote',
    etapa: estadoJuego.etapa.id,
    expresion: estadoJuego.expresion.id,
    // Los accesorios aparecen a partir de la etapa de cría.
    atributo: esHuevo ? null : estadoJuego.atributoDominante?.id || null,
    // El huevo se agrieta cuando le falta un nivel para abrirse.
    grietas: esHuevo && estadoJuego.nivel >= ETAPAS[1].nivel - 1,
  };
}
