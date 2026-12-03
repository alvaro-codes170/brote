// =========================================================
// sprites.js — dibuja la mascota en pixel art (32 × 32 píxeles), por capas
// =========================================================
// Este archivo SOLO dibuja. Recibe una "apariencia" (datos simples que
// calcula el juego) y pinta los píxeles en un <canvas>:
//
//   { especie: 'brote' | 'chispa' | 'gota',
//     etapa: 'huevo' | 'cria' | 'joven' | 'adulto' | 'final',
//     expresion: 'contenta' | 'normal' | 'cansada' | 'debil',
//     atributo: 'fuerza' | 'inteligencia' | 'espiritu' | 'carisma' | 'disciplina' | null,
//     grietas: true | false }      ← el huevo está a punto de abrirse
//
// Capas, de abajo arriba:
//   1. Cuerpo (forma + rasgos de la especie) con sombra y brillo
//   2. Contorno oscuro
//   3. Efectos de la especie (llama, burbujas, flores)
//   4. Cara (ojos y boca según la expresión)
//   5. Accesorio del atributo más alto
//
// Para cambiar el dibujo en el futuro basta con tocar este archivo:
// la lógica del juego no se entera.

export const TAM = 32;
const SUELO = 30;
const CX = 16;

export const ESPECIES = {
  brote: {
    nombre: 'Brotín',
    descripcion: 'Un brote travieso. Le encanta el sol y crecer contigo.',
    colores: { relleno: '#7ccf6b', sombra: '#4e9c45', luz: '#c2f2a8', borde: '#22502a', hoja: '#3f9a3a', hojaLuz: '#9be38a' },
    huevo: '#7ccf6b',
  },
  chispa: {
    nombre: 'Chispa',
    descripcion: 'Un zorrito de fuego con mucha energía.',
    colores: { relleno: '#ff9a4a', sombra: '#d9692a', luz: '#ffe0a8', borde: '#5e2410' },
    huevo: '#ff8a3d',
  },
  gota: {
    nombre: 'Gotín',
    descripcion: 'Una gotita tranquila que fluye a su ritmo.',
    colores: { relleno: '#62b6ff', sombra: '#3a7fd0', luz: '#d2ecff', borde: '#1b3a70' },
    huevo: '#4aa3f0',
  },
};

// Tamaño del cuerpo en cada etapa (radio horizontal y vertical).
const CUERPO = {
  cria: { rx: 6, ry: 5 },
  joven: { rx: 7, ry: 6 },
  adulto: { rx: 9, ry: 8 },
  final: { rx: 10, ry: 9 },
};
const NIVEL_ETAPA = { huevo: 0, cria: 1, joven: 2, adulto: 3, final: 4 };

const OSCURO = '#1e1e2a';
const BLANCO = '#ffffff';
const ROSA = '#ff8fb8';

// ---------------------------------------------------------
// Lienzo de píxeles: un mapa "x,y" → color
// ---------------------------------------------------------
class Lienzo {
  constructor() { this.pixeles = new Map(); }
  poner(x, y, color) {
    if (x >= 0 && y >= 0 && x < TAM && y < TAM) this.pixeles.set(`${x},${y}`, color);
  }
  hay(x, y) { return this.pixeles.has(`${x},${y}`); }
  color(x, y) { return this.pixeles.get(`${x},${y}`); }
  *todos() {
    for (const [clave, color] of this.pixeles) {
      const [x, y] = clave.split(',').map(Number);
      yield [x, y, color];
    }
  }
}

/** Mezcla un color con gris (para la expresión "débil", más pálida). */
function palidecer(hex, cantidad = 0.45) {
  const n = parseInt(hex.slice(1), 16);
  const canales = [n >> 16, (n >> 8) & 255, n & 255];
  const gris = canales.reduce((a, b) => a + b) / 3;
  return `#${canales.map((c) => Math.round(c + (gris - c) * cantidad).toString(16).padStart(2, '0')).join('')}`;
}

// ---------------------------------------------------------
// Dibujo principal
// ---------------------------------------------------------
/** Devuelve el lienzo con la mascota dibujada. */
export function componerMascota(apariencia) {
  const { especie = 'brote', etapa = 'huevo' } = apariencia;
  const datosEspecie = ESPECIES[especie] || ESPECIES.brote;
  if (etapa === 'huevo') return dibujarHuevo(datosEspecie, apariencia.grietas);

  let colores = { ...datosEspecie.colores };
  if (apariencia.expresion === 'debil') {
    colores = Object.fromEntries(Object.entries(colores).map(([k, v]) => [k, palidecer(v)]));
  }

  const { rx, ry } = CUERPO[etapa];
  const nivel = NIVEL_ETAPA[etapa];
  const cy = SUELO - 1 - ry;
  const cuerpo = { rx, ry, cy, nivel, colores };

  // 1) Silueta: cuerpo + rasgos de la especie (con su color)
  const silueta = new Lienzo();
  dibujarCuerpo(silueta, cuerpo, especie);
  if (especie === 'brote') rasgosBrote(silueta, cuerpo);
  if (especie === 'chispa') rasgosChispa(silueta, cuerpo);
  if (especie === 'gota') rasgosGota(silueta, cuerpo);

  // 2) Contorno: cada hueco vacío que toca la silueta se pinta oscuro
  const final = new Lienzo();
  for (const [x, y] of silueta.todos()) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      if (!silueta.hay(x + dx, y + dy)) final.poner(x + dx, y + dy, colores.borde);
    }
  }
  for (const [x, y, c] of silueta.todos()) final.poner(x, y, c);

  // 3) Efectos sin contorno
  if (especie === 'chispa') llama(final, cuerpo);
  if (especie === 'gota' && nivel === 4) burbujas(final, cuerpo);
  if (especie === 'brote' && nivel === 4) flores(final, cuerpo);

  // 4) Cara y 5) accesorio (las gafas van antes que los ojos)
  const cara = posicionCara(cuerpo);
  if (apariencia.atributo === 'inteligencia') gafas(final, cara);
  dibujarCara(final, cara, apariencia.expresion || 'normal', cuerpo);
  if (apariencia.atributo && apariencia.atributo !== 'inteligencia') {
    ACCESORIOS[apariencia.atributo]?.(final, cuerpo, silueta);
  }
  return final;
}

/** Pinta la mascota en un <canvas> de 32 × 32. */
export function pintarMascota(canvas, apariencia) {
  canvas.width = TAM;
  canvas.height = TAM;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, TAM, TAM);
  for (const [x, y, color] of componerMascota(apariencia).todos()) {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, 1, 1);
  }
}

// ---------------------------------------------------------
// Capas
// ---------------------------------------------------------
function dibujarCuerpo(l, { rx, ry, cy, nivel, colores }) {
  // Elipse con sombra abajo a la derecha
  for (let y = -ry; y <= ry; y++) {
    for (let x = -rx; x <= rx; x++) {
      if ((x / (rx + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 > 1) continue;
      const sombra = x / rx + (y / ry) * 1.3 > 1.05;
      l.poner(CX + x, cy + y, sombra ? colores.sombra : colores.relleno);
    }
  }
  // Brillo arriba a la izquierda
  const bx = CX - Math.round(rx * 0.5);
  const by = cy - Math.round(ry * 0.55);
  l.poner(bx, by, colores.luz);
  l.poner(bx + 1, by, colores.luz);
  l.poner(bx, by + 1, colores.luz);
  // Pies
  const anchoPie = nivel >= 3 ? 3 : 2;
  for (const lado of [-1, 1]) {
    const px = CX + lado * Math.round(rx * 0.5) - (lado < 0 ? anchoPie - 1 : 0);
    for (let i = 0; i < anchoPie; i++) l.poner(px + i, cy + ry + 1, colores.sombra);
  }
  // Bracitos (joven en adelante)
  if (nivel >= 2) {
    for (const lado of [-1, 1]) {
      l.poner(CX + lado * (rx + 1), cy + 1, colores.relleno);
      l.poner(CX + lado * (rx + 1), cy + 2, colores.sombra);
      if (nivel >= 3) l.poner(CX + lado * (rx + 2), cy + 2, colores.sombra);
    }
  }
}

function rasgosBrote(l, { ry, cy, nivel, colores }) {
  const arriba = cy - ry - 1;
  const altoTallo = nivel >= 3 ? 3 : 2;
  for (let i = 0; i < altoTallo; i++) l.poner(CX, arriba - i, colores.hoja);
  const ay = arriba - altoTallo + 1;
  const hoja = nivel >= 3
    ? [[1, 0, 'h'], [2, 0, 'h'], [3, 0, 'l'], [2, -1, 'l'], [3, -1, 'h'], [4, -1, 'h'], [4, -2, 'l'], [5, -2, 'h']]
    : [[1, 0, 'h'], [2, 0, 'l'], [2, -1, 'h'], [3, -1, 'h']];
  for (const lado of [-1, 1]) {
    for (const [dx, dy, tono] of hoja) l.poner(CX + lado * dx, ay + dy, tono === 'l' ? colores.hojaLuz : colores.hoja);
  }
}

function rasgosChispa(l, { rx, ry, cy, nivel, colores }) {
  const arriba = cy - ry;
  const alto = [0, 2, 3, 3, 4][nivel];
  for (const lado of [-1, 1]) {
    const ex = CX + lado * Math.round(rx * 0.55);
    for (let k = 0; k < alto; k++) {
      const mitad = Math.max(0, Math.floor((alto - 1 - k) / 1.5));
      for (let x = ex - mitad; x <= ex + mitad; x++) l.poner(x, arriba - k, colores.relleno);
    }
    if (alto >= 3) l.poner(ex, arriba - 1, colores.luz);   // interior de la oreja
  }
  // Barriga clara
  const by = cy + Math.round(ry * 0.35);
  const brx = Math.round(rx * 0.45);
  const bry = Math.round(ry * 0.4);
  for (let y = -bry; y <= bry; y++) {
    for (let x = -brx; x <= brx; x++) {
      if ((x / (brx + 0.3)) ** 2 + (y / (bry + 0.3)) ** 2 <= 1) l.poner(CX + x, by + y, colores.luz);
    }
  }
}

function rasgosGota(l, { ry, cy, nivel, colores }) {
  // Punta de gota hacia arriba
  const alto = [0, 2, 3, 4, 5][nivel];
  const arriba = cy - ry;
  for (let k = 1; k <= alto; k++) {
    const mitad = Math.round((alto - k) * 0.6);
    for (let x = CX - mitad; x <= CX + mitad; x++) l.poner(x, arriba - k + 1, colores.relleno);
  }
}

function llama(l, { rx, ry, cy, nivel }) {
  // Cola de fuego a la derecha (más grande al crecer)
  const R = '#e2452b';
  const N = '#ff9a2e';
  const A = '#ffe066';
  const formas = {
    1: [[1, 0, R], [2, -1, N], [2, 0, R], [3, -2, A]],
    2: [[1, 0, R], [2, 0, R], [2, -1, N], [3, -1, N], [3, -2, A], [4, -3, A]],
    3: [[1, 0, R], [2, 0, R], [3, 0, R], [2, -1, N], [3, -1, N], [4, -1, N], [3, -2, A], [4, -2, N], [4, -3, A], [5, -4, A]],
    4: [[1, 0, R], [2, 0, R], [3, 0, R], [2, -1, N], [3, -1, N], [4, -1, R], [3, -2, A], [4, -2, N], [5, -2, N], [4, -3, A], [5, -3, A], [5, -4, A], [6, -5, A]],
  };
  const x0 = CX + rx;
  const y0 = cy + Math.round(ry * 0.5);
  for (const [dx, dy, c] of formas[nivel]) l.poner(x0 + dx, y0 + dy, c);
  // Cresta de fuego en la forma final
  if (nivel === 4) {
    const arriba = cy - ry - 1;
    for (const [dx, dy, c] of [[0, 0, R], [-1, 0, N], [1, 0, N], [0, -1, N], [0, -2, A], [-1, -1, A], [1, -2, A]]) {
      l.poner(CX + dx, arriba + dy, c);
    }
  }
}

function burbujas(l, { rx, ry, cy }) {
  const C = '#bfe4ff';
  for (const [bx, by] of [[CX - rx - 3, cy - ry + 3], [CX + rx + 3, cy - 3]]) {
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) l.poner(bx + dx, by + dy, C);
  }
  l.poner(CX + rx + 1, cy - ry - 2, C);
  l.poner(CX - rx, cy - ry - 3, C);
}

function flores(l, { ry, cy }) {
  const ay = cy - ry - 1 - 3 + 1 - 2;   // punta de las hojas grandes
  for (const lado of [-1, 1]) {
    const fx = CX + lado * 5;
    const fy = ay;
    for (const [dx, dy] of [[0, -1], [-1, 0], [1, 0], [0, 1]]) l.poner(fx + dx, fy + dy, ROSA);
    l.poner(fx, fy, '#ffe066');
  }
}

// ---------------------------------------------------------
// Cara
// ---------------------------------------------------------
function posicionCara({ rx, ry, cy, nivel }) {
  const separacion = Math.max(2, Math.round(rx * 0.4));
  return {
    ojoIzq: CX - separacion,
    ojoDer: CX + separacion,
    ojoY: cy - Math.round(ry * 0.15),
    bocaY: cy - Math.round(ry * 0.15) + (nivel >= 3 ? 3 : 2),
    grande: nivel >= 3,
  };
}

function dibujarCara(l, { ojoIzq, ojoDer, ojoY, bocaY, grande }, expresion, { rx, ry, cy }) {
  for (const [ex, lado] of [[ojoIzq, -1], [ojoDer, 1]]) {
    if (expresion === 'contenta') {
      l.poner(ex - 1, ojoY, OSCURO); l.poner(ex, ojoY - 1, OSCURO); l.poner(ex + 1, ojoY, OSCURO);
    } else if (expresion === 'cansada') {
      l.poner(ex - 1, ojoY, OSCURO); l.poner(ex, ojoY, OSCURO); l.poner(ex + 1, ojoY, OSCURO);
    } else if (expresion === 'debil') {
      // ojos > <
      const d = -lado;
      l.poner(ex - d, ojoY - 1, OSCURO); l.poner(ex, ojoY, OSCURO); l.poner(ex - d, ojoY + 1, OSCURO);
    } else if (grande) {
      l.poner(ex, ojoY - 1, BLANCO); l.poner(ex + 1, ojoY - 1, OSCURO);
      l.poner(ex, ojoY, OSCURO); l.poner(ex + 1, ojoY, OSCURO);
    } else {
      l.poner(ex, ojoY - 1, OSCURO); l.poner(ex, ojoY, OSCURO);
    }
  }

  // Boca
  if (expresion === 'contenta') {
    l.poner(CX - 1, bocaY, OSCURO); l.poner(CX, bocaY + 1, OSCURO); l.poner(CX + 1, bocaY, OSCURO);
    l.poner(ojoIzq - 1, ojoY + 2, ROSA); l.poner(ojoDer + 1, ojoY + 2, ROSA);   // coloretes
  } else if (expresion === 'normal') {
    l.poner(CX - 1, bocaY + 1, OSCURO); l.poner(CX, bocaY + 1, OSCURO); l.poner(CX + 1, bocaY + 1, OSCURO);
  } else if (expresion === 'cansada') {
    l.poner(CX, bocaY + 1, OSCURO);
    // gota de sudor
    l.poner(CX + rx - 1, cy - ry + 2, '#9fd8ff'); l.poner(CX + rx - 1, cy - ry + 3, '#9fd8ff');
  } else {
    l.poner(CX - 1, bocaY + 1, OSCURO); l.poner(CX, bocaY, OSCURO); l.poner(CX + 1, bocaY + 1, OSCURO);
  }
}

// ---------------------------------------------------------
// Accesorios (atributo más alto)
// ---------------------------------------------------------
function gafas(l, { ojoIzq, ojoDer, ojoY }) {
  const M = '#2d3350';
  for (const ex of [ojoIzq, ojoDer]) {
    for (let y = ojoY - 1; y <= ojoY + 1; y++) { l.poner(ex - 2, y, M); l.poner(ex + 2, y, M); }
    for (let x = ex - 1; x <= ex + 1; x++) { l.poner(x, ojoY - 2, M); l.poner(x, ojoY + 2, M); }
    l.poner(ex + 1, ojoY - 1, '#e8f4ff');   // reflejo
  }
  for (let x = ojoIzq + 3; x <= ojoDer - 3; x++) l.poner(x, ojoY - 1, M);
}

const ACCESORIOS = {
  fuerza(l, { rx, ry, cy }, silueta) {
    // Cinta roja en la frente con las puntas al viento
    const y = cy - ry + 2;
    for (let x = CX - rx; x <= CX + rx; x++) if (silueta.hay(x, y)) l.poner(x, y, '#e2452b');
    l.poner(CX + rx + 1, y, '#e2452b'); l.poner(CX + rx + 2, y + 1, '#b8321d'); l.poner(CX + rx + 2, y - 1, '#e2452b');
  },
  espiritu(l, _cuerpo, silueta) {
    // Halo dorado encima de lo más alto de la mascota
    let arriba = TAM;
    for (const [x, y] of silueta.todos()) if (Math.abs(x - CX) <= 2 && y < arriba) arriba = y;
    const y = Math.max(arriba - 4, 0);
    const D = '#ffe066';
    for (let x = CX - 2; x <= CX + 2; x++) { l.poner(x, y, D); l.poner(x, y + 2, D); }
    l.poner(CX - 3, y + 1, D); l.poner(CX + 3, y + 1, D);
  },
  carisma(l, { rx, ry, cy }) {
    // Lazo rosa en la cabeza
    const bx = CX - rx + 3;
    const by = cy - ry + 1;
    for (const [dx, dy] of [[-2, -1], [-2, 0], [-2, 1], [-1, 0], [1, 0], [2, -1], [2, 0], [2, 1]]) l.poner(bx + dx, by + dy, '#ff5fa2');
    l.poner(bx, by, '#c23a78');
  },
  disciplina(l, { rx, ry, cy }, silueta) {
    // Bufanda azul con raya dorada
    const y = cy + Math.round(ry * 0.45);
    for (let x = CX - rx - 1; x <= CX + rx + 1; x++) {
      if (silueta.hay(x, y) || silueta.hay(x, y - 1)) l.poner(x, y, x % 3 === 0 ? '#f2cc60' : '#3d7be0');
    }
    l.poner(CX - rx + 2, y + 1, '#3d7be0'); l.poner(CX - rx + 2, y + 2, '#2a5cb0');
  },
};

// ---------------------------------------------------------
// Huevo
// ---------------------------------------------------------
function dibujarHuevo(especie, grietas) {
  const l = new Lienzo();
  const rx = 6;
  const ry = 8;
  const cy = SUELO - 1 - ry;
  const relleno = '#f3ead7';
  const sombra = '#d9cbb0';
  const silueta = new Lienzo();
  for (let y = -ry; y <= ry; y++) {
    // Más estrecho arriba: forma de huevo
    const ancho = rx * (y < 0 ? 1 - (y / -ry) * 0.25 : 1);
    for (let x = -rx; x <= rx; x++) {
      if ((x / (ancho + 0.4)) ** 2 + (y / (ry + 0.4)) ** 2 > 1) continue;
      silueta.poner(CX + x, cy + y, x / rx + (y / ry) * 1.2 > 1 ? sombra : relleno);
    }
  }
  for (const [x, y] of silueta.todos()) {
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (!silueta.hay(x + dx, y + dy)) l.poner(x + dx, y + dy, '#6b5a45');
  }
  for (const [x, y, c] of silueta.todos()) l.poner(x, y, c);
  // Manchas del color de la especie
  for (const [dx, dy] of [[-3, -4], [-2, -4], [-3, -3], [2, -1], [3, -1], [3, 0], [-1, 4], [0, 4], [0, 3], [-4, 2], [4, 4]]) {
    l.poner(CX + dx, cy + dy, especie.huevo);
  }
  l.poner(CX - 3, cy - 6, '#ffffff'); l.poner(CX - 2, cy - 6, '#ffffff');
  if (grietas) {
    for (const [dx, dy] of [[-4, -1], [-3, 0], [-2, -1], [-1, 0], [0, -1], [1, 0], [2, -1], [3, 0], [4, -1]]) {
      l.poner(CX + dx, cy + dy, '#5a4836');
    }
  }
  return l;
}
