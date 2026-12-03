// =========================================================
// almacen.js — EL ÚNICO archivo que lee y escribe los datos
// =========================================================
// Ahora guarda en localStorage (la pequeña memoria del navegador).
// En la Fase 4 (app Android) cambiaremos SOLO este archivo para guardar
// en el almacenamiento nativo del móvil; el resto de la app no se enterará.
//
// Las funciones son "async" (devuelven una promesa) aunque localStorage
// es instantáneo: el almacenamiento de Android no lo es, y así no habrá
// que cambiar el resto del código cuando lo usemos.

const CLAVE = 'brote-datos';

/** Devuelve los datos guardados, o null si no hay nada (primera vez). */
export async function cargar() {
  const texto = localStorage.getItem(CLAVE);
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
  localStorage.setItem(CLAVE, JSON.stringify(datos));
}
