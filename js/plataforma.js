// =========================================================
// plataforma.js — ¿estamos en el navegador o en la app Android?
// =========================================================
// Cuando la app se empaqueta con Capacitor (Fase 4), Capacitor añade a la
// página un objeto global "window.Capacitor" con los complementos nativos
// (notificaciones, almacenamiento…). En el navegador ese objeto no existe.
// Así el mismo código funciona en los dos sitios.

/** true si se está ejecutando dentro de la app Android. */
export function esNativo() {
  return Boolean(window.Capacitor?.isNativePlatform?.());
}

/** Devuelve un complemento nativo de Capacitor (p. ej. 'LocalNotifications'), o null en el navegador. */
export function complemento(nombre) {
  return esNativo() ? window.Capacitor.Plugins?.[nombre] || null : null;
}
