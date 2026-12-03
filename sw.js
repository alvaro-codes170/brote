// =========================================================
// sw.js — "service worker": permite usar Brote sin internet
// =========================================================
// Un service worker es un pequeño programa que el navegador ejecuta
// aparte de la página y que puede responder a sus peticiones de archivos.
//
// Estrategia "primero la red":
//   · Con internet → descarga siempre la versión más nueva (así, mientras
//     programamos, siempre ves tus últimos cambios) y guarda una copia.
//   · Sin internet → usa la última copia guardada.
//
// Si cambias la lista de archivos, sube VERSION para limpiar copias antiguas.

const VERSION = 'brote-v4';

// Archivos que se guardan nada más instalar, para que funcione sin conexión desde el principio.
const ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/base.css',
  './css/componentes.css',
  './css/pantallas.css',
  './iconos/icono-32.png',
  './iconos/icono-192.png',
  './iconos/icono-512.png',
  './js/app.js',
  './js/plataforma.js',
  './js/datos/almacen.js',
  './js/datos/ejemplos.js',
  './js/datos/estado.js',
  './js/datos/modelo.js',
  './js/juego/apariencia.js',
  './js/juego/config-juego.js',
  './js/juego/mascota/sprites.js',
  './js/juego/motor.js',
  './js/logica/cumplimiento.js',
  './js/logica/estadisticas.js',
  './js/logica/eventos.js',
  './js/logica/fechas.js',
  './js/logica/frecuencia.js',
  './js/logica/puntuacion.js',
  './js/ui/anillo.js',
  './js/ui/avisos.js',
  './js/ui/calendario.js',
  './js/ui/copia-seguridad.js',
  './js/ui/dialogos.js',
  './js/ui/ficha-habito.js',
  './js/ui/formulario-habito.js',
  './js/ui/graficos.js',
  './js/ui/iconos.js',
  './js/ui/juego-ui.js',
  './js/ui/marcar.js',
  './js/ui/menu-principal.js',
  './js/ui/pantalla-habitos.js',
  './js/ui/pantalla-mascota.js',
  './js/ui/recordatorios.js',
  './js/ui/rutas.js',
  './js/ui/tema.js',
];

// Instalar: guardar los archivos.
self.addEventListener('install', (evento) => {
  evento.waitUntil(
    caches.open(VERSION)
      .then((cache) => cache.addAll(ARCHIVOS))
      .then(() => self.skipWaiting()),
  );
});

// Activar: borrar copias de versiones anteriores.
self.addEventListener('activate', (evento) => {
  evento.waitUntil(
    caches.keys()
      .then((nombres) => Promise.all(nombres.filter((n) => n !== VERSION).map((n) => caches.delete(n))))
      .then(() => self.clients.claim()),
  );
});

// Cada petición: primero la red; si falla, la copia guardada.
self.addEventListener('fetch', (evento) => {
  if (evento.request.method !== 'GET' || !evento.request.url.startsWith(self.location.origin)) return;

  evento.respondWith(
    fetch(evento.request)
      .then((respuesta) => {
        if (respuesta.ok) {
          const copia = respuesta.clone();
          caches.open(VERSION).then((cache) => cache.put(evento.request, copia));
        }
        return respuesta;
      })
      .catch(() => caches.match(evento.request, { ignoreSearch: true })
        .then((guardada) => guardada || caches.match('./index.html'))),
  );
});
