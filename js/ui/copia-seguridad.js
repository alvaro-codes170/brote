// =========================================================
// copia-seguridad.js — exportar e importar todos los datos (JSON)
// =========================================================
// La copia incluye TODO: hábitos, historial, ajustes y la partida del juego.
// Sirve para no perder nada al cambiar de móvil, al borrar el navegador
// o al pasar de la versión web a la app Android (Fase 4).
import * as estado from '../datos/estado.js';
import { hoy } from '../logica/fechas.js';
import { confirmar, avisar } from './dialogos.js';

/** Descarga un archivo .json con todos los datos. */
export function exportar() {
  const datos = estado.obtener();
  const copia = {
    app: 'brote',
    exportado: new Date().toISOString(),
    datos,
  };
  const texto = JSON.stringify(copia, null, 2);
  const nombre = `brote-copia-${hoy(datos.ajustes.horaCorte)}.json`;
  guardarArchivo(nombre, texto);
}

/**
 * Guarda un archivo de texto en el dispositivo.
 * En el navegador se hace con un enlace de descarga.
 * (En la app Android, Fase 4, cambiaremos esta función para usar el sistema de archivos del móvil.)
 */
export let guardarArchivo = (nombre, texto) => {
  const blob = new Blob([texto], { type: 'application/json' });
  const enlace = document.createElement('a');
  enlace.href = URL.createObjectURL(blob);
  enlace.download = nombre;
  document.body.append(enlace);
  enlace.click();
  enlace.remove();
  setTimeout(() => URL.revokeObjectURL(enlace.href), 1000);
};

/** Permite sustituir la forma de guardar archivos (la usará la app Android). */
export function cambiarGuardarArchivo(funcion) {
  guardarArchivo = funcion;
}

/** Abre el selector de archivos y restaura una copia. */
export function importar() {
  const selector = document.createElement('input');
  selector.type = 'file';
  selector.accept = '.json,application/json';
  selector.addEventListener('change', async () => {
    const archivo = selector.files[0];
    if (!archivo) return;
    let datos;
    try {
      datos = leerCopia(await archivo.text());
    } catch (error) {
      await avisar('No se pudo importar', error.message);
      return;
    }
    const seguro = await confirmar({
      titulo: '¿Restaurar esta copia?',
      mensaje: `Contiene ${datos.habitos.length} hábitos. Se SUSTITUIRÁN todos tus datos actuales `
        + '(hábitos, historial y mascota). Si no estás seguro, exporta antes una copia de lo que tienes ahora.',
      textoSi: 'Restaurar',
      peligroso: true,
    });
    if (!seguro) return;
    estado.reemplazar(datos);
    location.hash = '#/';
    await avisar('Copia restaurada', 'Tus datos se han importado correctamente.');
  });
  selector.click();
}

/** Comprueba que el texto es una copia válida y devuelve sus datos. */
export function leerCopia(texto) {
  let json;
  try {
    json = JSON.parse(texto);
  } catch {
    throw new Error('El archivo no es un JSON válido.');
  }
  // Aceptamos tanto el formato con envoltorio { app, datos } como los datos sueltos.
  const datos = json && json.app === 'brote' ? json.datos : json;
  if (!datos || !Array.isArray(datos.habitos) || typeof datos.registros !== 'object') {
    throw new Error('Este archivo no parece una copia de seguridad de Brote.');
  }
  return datos;
}
