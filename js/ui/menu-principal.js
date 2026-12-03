// =========================================================
// menu-principal.js — el menú ⋮ de la barra superior
// =========================================================
import * as estado from '../datos/estado.js';
import { crearEjemplos } from '../datos/ejemplos.js';
import { hoy } from '../logica/fechas.js';
import { abrirMenu, confirmar } from './dialogos.js';
import { vista, dibujar } from './pantalla-habitos.js';

// Otras partes de la app pueden añadir opciones al menú (copia de seguridad, juego…).
export const opcionesExtra = [];

export function iniciarMenuPrincipal() {
  const boton = document.getElementById('boton-menu');
  boton.addEventListener('click', () => {
    const opciones = [
      {
        texto: vista.ordenando ? 'Terminar de ordenar' : 'Ordenar hábitos',
        accion: () => { vista.ordenando = !vista.ordenando; dibujar(); },
      },
      {
        texto: vista.verArchivados ? 'Ver hábitos activos' : 'Ver archivados',
        accion: () => { vista.verArchivados = !vista.verArchivados; dibujar(); },
      },
      ...opcionesExtra,
      { texto: 'Cargar hábitos de ejemplo', accion: cargarEjemplos },
    ];
    abrirMenu(boton, opciones);
  });
}

/** Añade hábitos de ejemplo con historial inventado. */
export async function cargarEjemplos() {
  const datos = estado.obtener();
  if (datos.habitos.length > 0) {
    const seguro = await confirmar({
      titulo: '¿Añadir hábitos de ejemplo?',
      mensaje: 'Se añadirán 6 hábitos con historial inventado junto a los tuyos. Podrás borrarlos después.',
      textoSi: 'Añadir',
    });
    if (!seguro) return;
  }
  const { habitos, registros } = crearEjemplos(hoy(datos.ajustes.horaCorte));
  estado.cambiar((d) => {
    const ordenInicial = d.habitos.length;
    habitos.forEach((h, i) => { h.orden = ordenInicial + i; });
    d.habitos.push(...habitos);
    Object.assign(d.registros, registros);
  });
}
