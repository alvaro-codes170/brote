// =========================================================
// generar-iconos.js — crea los iconos PNG de la app (pixel art)
// =========================================================
// Uso (desde la carpeta del proyecto):   node herramientas/generar-iconos.js
//
// El icono es un brote dibujado en una cuadrícula de 16×16 "píxeles".
// Cada letra del dibujo es un color (ver COLORES). Para cambiar el icono,
// edita el dibujo y vuelve a ejecutar el script.
// No usa librerías: escribe el formato PNG "a mano" con zlib (incluido en Node).

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync } from 'node:fs';

const DIBUJO = [
  '................',
  '................',
  '...LL......LL...',
  '..LLlL....LlLL..',
  '..LlllL..LlllL..',
  '...LlllLLlllL...',
  '....LLlLLlLL....',
  '.......LL.......',
  '.......Ll.......',
  '.......Ll.......',
  '...mmmmmmmmmm...',
  '...MMMMMMMMMM...',
  '....mMMMMMMm....',
  '....mmMMMMmm....',
  '.....mmmmmm.....',
  '................',
];

const COLORES = {
  '.': [244, 246, 241, 255],  // fondo crema
  L: [111, 207, 127, 255],    // verde claro
  l: [47, 143, 70, 255],      // verde oscuro
  M: [209, 133, 89, 255],     // maceta (terracota)
  m: [139, 78, 52, 255],      // sombra de la maceta
};

function crearPng(tamano) {
  const escala = tamano / DIBUJO.length;
  const filas = [];
  for (let y = 0; y < tamano; y++) {
    const fila = Buffer.alloc(1 + tamano * 4);   // 1 byte de "filtro" + RGBA por píxel
    for (let x = 0; x < tamano; x++) {
      const letra = DIBUJO[Math.floor(y / escala)][Math.floor(x / escala)];
      Buffer.from(COLORES[letra]).copy(fila, 1 + x * 4);
    }
    filas.push(fila);
  }

  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(tamano, 0);
  cabecera.writeUInt32BE(tamano, 4);
  cabecera[8] = 8;  // bits por canal
  cabecera[9] = 6;  // RGBA
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),   // firma PNG
    bloque('IHDR', cabecera),
    bloque('IDAT', deflateSync(Buffer.concat(filas))),
    bloque('IEND', Buffer.alloc(0)),
  ]);
}

// Cada bloque del PNG: longitud + tipo + datos + código de comprobación (CRC)
function bloque(tipo, datos) {
  const longitud = Buffer.alloc(4);
  longitud.writeUInt32BE(datos.length);
  const tipoYDatos = Buffer.concat([Buffer.from(tipo, 'ascii'), datos]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(tipoYDatos));
  return Buffer.concat([longitud, tipoYDatos, crc]);
}

function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) {
    c ^= byte;
    for (let k = 0; k < 8; k++) c = (c >>> 1) ^ (0xedb88320 & -(c & 1));
  }
  return (c ^ 0xffffffff) >>> 0;
}

mkdirSync('iconos', { recursive: true });
for (const tamano of [32, 192, 512]) {
  writeFileSync(`iconos/icono-${tamano}.png`, crearPng(tamano));
  console.log(`iconos/icono-${tamano}.png creado`);
}
