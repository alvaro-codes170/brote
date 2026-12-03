// =========================================================
// modelo.js — cómo son los datos de Brote
// =========================================================
// Aquí se define la "forma" de un hábito y de todos los datos,
// con sus valores por defecto. No guarda nada: de eso se encarga almacen.js.

/** Sube este número si algún día cambia el formato de los datos. */
export const VERSION_DATOS = 1;

/** Valor especial en el historial: "día justificado" (enfermo, viaje…). No cuenta ni a favor ni en contra. */
export const JUSTIFICADO = 'j';

/** Categorías y el atributo de la mascota que sube cada una (Fase 3). */
export const CATEGORIAS = [
  { id: 'salud',         nombre: 'Deporte y salud', atributo: 'fuerza' },
  { id: 'mente',         nombre: 'Estudio y mente', atributo: 'inteligencia' },
  { id: 'bienestar',     nombre: 'Bienestar',       atributo: 'espiritu' },
  { id: 'social',        nombre: 'Social',          atributo: 'carisma' },
  { id: 'productividad', nombre: 'Productividad',   atributo: 'disciplina' },
];

/** Colores disponibles. Cada uno corresponde a una variable --paleta-NOMBRE de base.css. */
export const PALETA = [
  'rojo', 'naranja', 'ambar', 'lima', 'verde', 'turquesa',
  'azul', 'indigo', 'morado', 'rosa', 'marron', 'gris',
];

/** El color de un hábito escrito como CSS, p. ej. "var(--paleta-azul)". */
export const colorCss = (color) => `var(--paleta-${color})`;

/** Genera un identificador único, p. ej. "h-lq2x9k-4f7a". */
export function generarId() {
  return `h-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
}

/** Datos de una instalación nueva. */
export function datosIniciales() {
  return {
    version: VERSION_DATOS,
    habitos: [],
    registros: {},       // { idHabito: { "2026-12-03": valor } }
    ajustes: {
      tema: 'auto',      // 'auto' | 'claro' | 'oscuro'
      horaCorte: 3,      // hasta las 3:00 cuenta como el día anterior
    },
    juego: {             // se usará en la Fase 3
      nombreMascota: null,
      especie: null,
      inicio: null,      // día en que nació la mascota (la partida cuenta desde ahí)
      etapaVista: 0,     // última etapa que has visto (para la animación de evolución)
      nivelVisto: 1,     // último nivel avisado
      vacaciones: [],    // [{ desde: "AAAA-MM-DD", hasta: "AAAA-MM-DD" | null }]
    },
  };
}

/**
 * Crea un hábito nuevo con todos sus campos.
 * Lo que venga en "campos" sustituye a los valores por defecto.
 */
export function crearHabito(campos = {}) {
  return {
    id: generarId(),
    nombre: '',
    pregunta: '',
    tipo: 'sino',              // 'sino' | 'medible'
    color: 'azul',
    categoria: 'bienestar',
    frecuencia: { modo: 'diaria' },
    //   { modo: 'diaria' }
    //   { modo: 'semanal', veces: 3 }        → 3 veces por semana, cualquier día
    //   { modo: 'dias', dias: [0, 2, 4] }    → lunes, miércoles y viernes (0 = lunes)
    unidad: '',                // solo medibles: "páginas", "km"…
    objetivo: 1,               // solo medibles
    tipoObjetivo: 'minimo',    // 'minimo' (al menos) | 'maximo' (como máximo)
    notas: '',
    recordatorio: null,        // Fase 4: { hora: "08:00", dias: [0..6] }
    archivado: false,
    archivadoDesde: null,      // día en que se archivó (desde ahí no cuenta para el juego)
    orden: 0,
    creado: null,              // clave del día en que se creó
    ...campos,
  };
}

/**
 * Completa datos antiguos o incompletos para que tengan todos los campos actuales.
 * Así, si añadimos campos nuevos en el futuro, los datos viejos siguen funcionando.
 */
export function normalizar(datos) {
  const base = datosIniciales();
  if (!datos || typeof datos !== 'object') return base;

  return {
    ...base,
    ...datos,
    version: VERSION_DATOS,
    habitos: (datos.habitos || []).map((h) => crearHabito(h)),
    registros: datos.registros || {},
    ajustes: { ...base.ajustes, ...datos.ajustes },
    juego: { ...base.juego, ...datos.juego },
  };
}
