// =========================================================
// ejemplos.js — hábitos de ejemplo para probar la app
// =========================================================
// Crea unos hábitos con ~4 meses de historial inventado (al azar),
// para poder ver la lista, el anillo y las estadísticas sin esperar semanas.
import { crearHabito } from './modelo.js';
import { sumarDias } from '../logica/fechas.js';
import { estaProgramado } from '../logica/frecuencia.js';

export function crearEjemplos(claveHoy) {
  const inicio = sumarDias(claveHoy, -120);
  const habitos = [
    crearHabito({ nombre: 'Madrugar', pregunta: '¿Te has levantado antes de las 7:30?', color: 'azul', categoria: 'productividad' }),
    crearHabito({ nombre: 'Meditar', pregunta: '¿Has meditado al menos 10 minutos hoy?', color: 'rosa', categoria: 'bienestar' }),
    crearHabito({ nombre: 'Correr', pregunta: '¿Cuántos km has corrido hoy?', color: 'naranja', categoria: 'salud',
      tipo: 'medible', unidad: 'km', objetivo: 3, frecuencia: { modo: 'semanal', veces: 3 } }),
    crearHabito({ nombre: 'Leer', pregunta: '¿Cuántas páginas has leído hoy?', color: 'ambar', categoria: 'mente',
      tipo: 'medible', unidad: 'páginas', objetivo: 30 }),
    crearHabito({ nombre: 'Clase de inglés', pregunta: '¿Has ido a clase de inglés?', color: 'morado', categoria: 'mente',
      frecuencia: { modo: 'dias', dias: [0, 2] } }),
    crearHabito({ nombre: 'Llamar a un amigo', pregunta: '¿Has hablado con algún amigo?', color: 'turquesa', categoria: 'social',
      frecuencia: { modo: 'semanal', veces: 2 } }),
  ];

  // Probabilidad de cumplir cada hábito un día cualquiera.
  const probabilidades = [0.7, 0.8, 0.45, 0.75, 0.85, 0.3];
  const registros = {};

  habitos.forEach((habito, i) => {
    habito.orden = i;
    habito.creado = inicio;
    registros[habito.id] = {};
    for (let c = inicio; c < claveHoy; c = sumarDias(c, 1)) {
      if (!estaProgramado(habito, c) || Math.random() > probabilidades[i]) continue;
      if (habito.tipo === 'sino') {
        registros[habito.id][c] = 1;
      } else {
        // Una cantidad alrededor del objetivo (entre 40 % y 160 %).
        const cantidad = habito.objetivo * (0.4 + Math.random() * 1.2);
        registros[habito.id][c] = habito.unidad === 'km' ? Math.round(cantidad * 10) / 10 : Math.round(cantidad);
      }
    }
  });

  return { habitos, registros };
}
