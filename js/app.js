// =========================================================
// app.js — punto de arranque de Brote
// =========================================================
// Orden de arranque: primero cargar los datos, luego conectar las piezas,
// preparar las pantallas y, al final, las rutas (que deciden qué se ve).

import * as estado from './datos/estado.js';
import { iniciarTema } from './ui/tema.js';
import { iniciarPantallaHabitos, enganches } from './ui/pantalla-habitos.js';
import { iniciarMenuPrincipal, opcionesExtra } from './ui/menu-principal.js';
import { exportar, importar } from './ui/copia-seguridad.js';
import { iniciarFormulario } from './ui/formulario-habito.js';
import { iniciarFicha } from './ui/ficha-habito.js';
import { iniciarPantallaMascota } from './ui/pantalla-mascota.js';
import { iniciarJuegoUi } from './ui/juego-ui.js';
import { iniciarRecordatorios } from './ui/recordatorios.js';
import { esNativo, complemento } from './plataforma.js';
import { cambiarGuardarArchivo } from './ui/copia-seguridad.js';
import { iniciarRutas, irA } from './ui/rutas.js';
import { puntuacionActual } from './logica/puntuacion.js';
import { hoy } from './logica/fechas.js';

async function arrancar() {
  await estado.iniciar();   // leer los datos guardados

  // Conectar piezas de la pantalla principal (antes de dibujarla).
  // Tocar el nombre de un hábito → abrir su ficha con estadísticas
  enganches.alPulsarHabito = (habito) => irA('habito', habito.id);
  // El anillo de cada hábito muestra su puntuación actual
  enganches.puntuacion = (habito) => {
    const datos = estado.obtener();
    return puntuacionActual(habito, datos.registros[habito.id], hoy(datos.ajustes.horaCorte));
  };

  // Opciones del menu ⋮
  opcionesExtra.push(
    { texto: 'Exportar copia de seguridad', accion: exportar },
    { texto: 'Importar copia de seguridad', accion: importar },
    { texto: 'Mi mascota', accion: () => irA('mascota') },
  );

  iniciarTema();
  iniciarMenuPrincipal();
  iniciarPantallaHabitos();
  iniciarFormulario();
  iniciarFicha();
  iniciarPantallaMascota();
  iniciarJuegoUi();

  // Botón + → crear hábito
  document.getElementById('boton-anadir').addEventListener('click', () => irA('nuevo'));

  iniciarRutas();

  if (esNativo()) prepararAppAndroid();
  else registrarServiceWorker();
}

// Solo en la app Android (Capacitor)
function prepararAppAndroid() {
  iniciarRecordatorios();

  // Exportar la copia: se guarda en un archivo temporal y se abre el menú "Compartir"
  // de Android (para guardarla en Drive, enviarla por correo, a Archivos…).
  cambiarGuardarArchivo(async (nombre, texto) => {
    const archivo = await complemento('Filesystem').writeFile({
      path: nombre, data: texto, directory: 'CACHE', encoding: 'utf8',
    });
    await complemento('Share').share({ title: 'Copia de seguridad de Brote', files: [archivo.uri] });
  });

  // Al volver a la app, releer los datos (un widget puede haberlos cambiado).
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) estado.recargar();
  });
}

// Instala el service worker (sw.js) para que la app funcione sin internet.
function registrarServiceWorker() {
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch((error) => {
      console.warn('No se pudo activar el modo sin conexión:', error);
    });
  }
}

arrancar();
