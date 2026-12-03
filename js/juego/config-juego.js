// =========================================================
// config-juego.js — TODOS los números del juego en un solo sitio
// =========================================================
// Cambia aquí cualquier valor para ajustar la dificultad. La partida se
// recalcula siempre desde el historial, así que los cambios se aplican
// también "hacia atrás" (como si siempre hubiera sido así).
//
// ---------------------------------------------------------------
// FÓRMULAS (explicadas)
// ---------------------------------------------------------------
// 1) XP POR CADA HÁBITO CUMPLIDO
//      xp = XP.porHabito × parte_cumplida
//    · Sí/No: parte_cumplida = 1 → 10 XP.
//    · Medible: la parte hecha (15 de 30 páginas = 0,5 → 5 XP). Como mucho 1.
//    · Solo cuentan los días en que el hábito tocaba (ver logica/eventos.js).
//
// 2) BONUS POR RACHA
//    Cuando la racha de un hábito llega a 7, 30 o 100 días, ganas un bonus
//    (una vez por racha). Si la racha se rompe y vuelves a llegar, lo ganas otra vez.
//
// 3) NIVELES: cada nivel cuesta un poco más que el anterior
//      XP para pasar del nivel n al n+1 = NIVELES.base × NIVELES.crecimiento^(n−1)
//    Con base 100 y crecimiento 1,15:
//      nivel 1→2: 100 · 2→3: 115 · 3→4: 132 · … · 10→11: 352 · 20→21: 1.423
//    Con 6 hábitos diarios bien cumplidos (~60 XP/día):
//      cría ≈ día 4 · joven ≈ 3 semanas · adulto ≈ 2 meses · forma final ≈ 10 meses.
//
// 4) VIDA (se calcula día a día, al terminar cada día)
//    El daño y la curación se reparten entre las "oportunidades" de ese día
//    (hábitos que tocaban), así da igual tener 2 o 10 hábitos:
//      daño por cada hábito fallado     = VIDA.danioDiaCompleto / oportunidades_del_día
//      curación por cada hábito cumplido = VIDA.curacionDiaCompleto × parte / oportunidades_del_día
//    Ejemplos con los valores de abajo:
//      · Día perfecto: +10 de vida.  · Día sin hacer nada: −25.
//      · Mitad sí, mitad no: +5 − 12,5 = −7,5.
//    Hoy solo se aplica la curación de lo que ya has hecho (el día no ha terminado).
//
// 5) DESMAYO: si la vida llega a 0, la mascota se desmaya:
//      · pierde DESMAYO.perdidaXp (la mitad) de la XP acumulada EN SU NIVEL ACTUAL
//        (nunca baja de nivel ni de etapa),
//      · y vuelve con DESMAYO.vidaAlDespertar (50 %) de vida.
//
// 6) ATRIBUTOS: cada hábito cumplido suma "parte_cumplida" puntos al atributo
//    de su categoría. El atributo más alto decide el accesorio y el aura.
//
// 7) MODO VACACIONES: los días de vacaciones los fallos no quitan vida
//    ni rompen rachas. Lo que hagas sí suma XP y cura.

export const XP = {
  porHabito: 10,
  bonusRacha: { 7: 50, 30: 200, 100: 1000 },   // días de racha → XP extra
};

export const NIVELES = {
  base: 100,
  crecimiento: 1.15,
};

/** Etapas de evolución y el nivel en que empieza cada una. */
export const ETAPAS = [
  { id: 'huevo',  nombre: 'Huevo',       nivel: 1 },
  { id: 'cria',   nombre: 'Cría',        nivel: 3 },
  { id: 'joven',  nombre: 'Joven',       nivel: 8 },
  { id: 'adulto', nombre: 'Adulto',      nivel: 15 },
  { id: 'final',  nombre: 'Forma final', nivel: 25 },
];

export const VIDA = {
  maxima: 100,
  inicial: 100,
  danioDiaCompleto: 25,
  curacionDiaCompleto: 10,
};

export const DESMAYO = {
  perdidaXp: 0.5,          // fracción de la XP del nivel actual que se pierde
  vidaAlDespertar: 0.5,    // fracción de la vida máxima con la que vuelve
};

/** Expresión según la vida (porcentaje mínimo para cada una, de mayor a menor). */
export const EXPRESIONES = [
  { id: 'contenta', nombre: 'Contenta', desde: 70 },
  { id: 'normal',   nombre: 'Normal',   desde: 40 },
  { id: 'cansada',  nombre: 'Cansada',  desde: 15 },
  { id: 'debil',    nombre: 'Débil',    desde: 0 },
];

/** Atributos (cada categoría de hábito sube uno; ver CATEGORIAS en modelo.js). */
export const ATRIBUTOS = [
  { id: 'fuerza',       nombre: 'Fuerza',       color: '#ff6b6b', accesorio: 'Cinta en la frente' },
  { id: 'inteligencia', nombre: 'Inteligencia', color: '#6cb6ff', accesorio: 'Gafas' },
  { id: 'espiritu',     nombre: 'Espíritu',     color: '#c69bff', accesorio: 'Halo' },
  { id: 'carisma',      nombre: 'Carisma',      color: '#ff7eb6', accesorio: 'Lazo' },
  { id: 'disciplina',   nombre: 'Disciplina',   color: '#f2cc60', accesorio: 'Bufanda' },
];
