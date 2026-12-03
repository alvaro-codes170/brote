// =========================================================
// almacen.js — EL ÚNICO archivo que lee y escribe los datos
// =========================================================
// · En el navegador: localStorage (la pequeña memoria del navegador).
// · En la app Android: el complemento "Preferences" de Capacitor, que guarda
//   en el almacenamiento nativo del móvil (SharedPreferences). Es más fiable
//   y, además, los widgets de la pantalla de inicio (Fase 5) pueden leerlo.
//
// El resto de la app no sabe cuál se usa: solo llama a cargar() y guardar().
// Las funciones son "async" porque el almacenamiento nativo tarda un poquito.

import { complemento } from '../plataforma.js';

const CLAVE = 'brote-datos';

/** Devuelve los datos guardados, o null si no hay nada (primera vez). */
export async function cargar() {
  const preferencias = complemento('Preferences');
  let texto;
  if (preferencias) {
    texto = (await preferencias.get({ key: CLAVE })).value;
    // Por si la app guardó antes en localStorage, lo aprovechamos una vez.
    if (!texto) texto = localStorage.getItem(CLAVE);
  } else {
    texto = localStorage.getItem(CLAVE);
  }
  if (!texto) return null;

  try {
    return JSON.parse(texto);
  } catch (error) {
    console.error('Los datos guardados están dañados:', error);
    // Guardamos una copia del texto dañado por si hiciera falta rescatarlo.
    localStorage.setItem(`${CLAVE}-danados-${Date.now()}`, texto);
    return null;
  }
}

/** Guarda todos los datos. */
export async function guardar(datos) {
  const texto = JSON.stringify(datos);
  const preferencias = complemento('Preferences');
  if (preferencias) await preferencias.set({ key: CLAVE, value: texto });
  else localStorage.setItem(CLAVE, texto);
}

/** Guarda un dato suelto (p. ej. lo que necesitan los widgets). */
export async function guardarExtra(clave, valor) {
  const preferencias = complemento('Preferences');
  if (preferencias) await preferencias.set({ key: clave, value: valor });
}
