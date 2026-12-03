// =========================================================
// recordatorios.js — notificaciones locales (solo en la app Android)
// =========================================================
// Cada hábito puede tener { hora: "08:30", dias: [0..6] } (0 = lunes).
// Programamos una notificación semanal por cada día elegido. Al tocarla,
// se abre la ficha de ese hábito.
//
// Se usan "notificaciones locales": las programa el propio móvil, sin
// internet ni servidores. En el navegador no hacen nada.
import * as estado from '../datos/estado.js';
import { complemento, esNativo } from '../plataforma.js';
import { irA } from './rutas.js';
import { mostrarAviso } from './avisos.js';

let firmaAnterior = '';

export function iniciarRecordatorios() {
  const notificaciones = complemento('LocalNotifications');
  if (!notificaciones) return;

  // Al tocar una notificación → abrir la ficha del hábito
  notificaciones.addListener('localNotificationActionPerformed', (accion) => {
    const id = accion.notification?.extra?.habitoId;
    if (id) irA('habito', id);
  });

  estado.alCambiar(reprogramarSiCambia);
  reprogramarSiCambia(estado.obtener());
}

/** Solo reprograma si ha cambiado algo de los recordatorios (no al marcar un día). */
function reprogramarSiCambia(datos) {
  const firma = JSON.stringify(datos.habitos
    .filter((h) => h.recordatorio && !h.archivado)
    .map((h) => [h.id, h.nombre, h.pregunta, h.recordatorio]));
  if (firma === firmaAnterior) return;
  firmaAnterior = firma;
  reprogramar(datos).catch((error) => {
    console.warn('No se pudieron programar los recordatorios:', error);
    mostrarAviso('No se pudieron programar los recordatorios: ' + (error?.message || error));
  });
}

async function reprogramar(datos) {
  const notificaciones = complemento('LocalNotifications');
  const conRecordatorio = datos.habitos.filter((h) => h.recordatorio && !h.archivado && h.recordatorio.dias.length);

  // Pedir permiso solo cuando hace falta (la primera vez que hay un recordatorio)
  if (conRecordatorio.length) {
    let permiso = await notificaciones.checkPermissions();
    if (permiso.display !== 'granted') permiso = await notificaciones.requestPermissions();
    if (permiso.display !== 'granted') return;
  }

  // Borrar todas las programadas y volver a crearlas
  const pendientes = await notificaciones.getPending();
  if (pendientes.notifications.length) {
    await notificaciones.cancel({ notifications: pendientes.notifications.map((n) => ({ id: n.id })) });
  }

  const lista = [];
  for (const h of conRecordatorio) {
    const [hora, minuto] = h.recordatorio.hora.split(':').map(Number);
    for (const dia of h.recordatorio.dias) {
      lista.push({
        id: idNumerico(h.id) * 10 + dia,
        title: h.nombre,
        body: h.pregunta || '¿Lo has hecho hoy?',
        // En Capacitor, weekday: 1 = domingo … 7 = sábado. Nuestro 0 = lunes.
        schedule: { on: { weekday: ((dia + 1) % 7) + 1, hour: hora, minute: minuto }, allowWhileIdle: true },
        extra: { habitoId: h.id },
      });
    }
  }
  if (lista.length) await notificaciones.schedule({ notifications: lista });
  return lista.length;
}

const ID_PRUEBA = 2000000000;   // fuera del rango de los ids de los hábitos

/**
 * Botón "Probar aviso": comprueba los permisos, vuelve a programar todos los
 * recordatorios y lanza una notificación de prueba dentro de 10 segundos.
 * Devuelve un texto con lo que ha pasado, para enseñarlo en pantalla.
 */
export async function probarAviso() {
  const notificaciones = complemento('LocalNotifications');
  if (!notificaciones) return 'Las notificaciones solo funcionan en la app Android.';
  try {
    let permiso = await notificaciones.checkPermissions();
    if (permiso.display !== 'granted') permiso = await notificaciones.requestPermissions();
    if (permiso.display !== 'granted') {
      return 'Brote no tiene permiso para mostrar notificaciones. Actívalo en Ajustes del móvil → Aplicaciones → Brote → Notificaciones y vuelve a probar.';
    }
    let exactas = 'granted';
    try { exactas = (await notificaciones.checkExactNotificationSetting()).exact_alarm; } catch { /* no disponible */ }

    // reprogramar() borra todas las pendientes, así que la de prueba va después
    const programados = (await reprogramar(estado.obtener())) || 0;
    await notificaciones.schedule({ notifications: [{
      id: ID_PRUEBA,
      title: 'Brote 🌱',
      body: '¡Las notificaciones funcionan!',
      schedule: { at: new Date(Date.now() + 10_000), allowWhileIdle: true },
    }] });

    let texto = 'Sal de la app y espera 10 segundos: debería llegar un aviso.\n\n'
      + `Recordatorios programados ahora mismo: ${programados}.`;
    if (exactas !== 'granted') {
      texto += '\n\nEl móvil no deja usar "alarmas exactas", así que los avisos pueden llegar con retraso. '
        + 'Actívalo en Ajustes → Aplicaciones → Brote → Alarmas y recordatorios.';
    }
    return texto;
  } catch (error) {
    return 'Error al programar la notificación: ' + (error?.message || error);
  }
}

/** Convierte el id de texto de un hábito en un número (las notificaciones necesitan ids numéricos). */
function idNumerico(texto) {
  let hash = 5381;
  for (const letra of texto) hash = ((hash * 33) ^ letra.charCodeAt(0)) >>> 0;
  return hash % 100000000;
}

export { esNativo };
