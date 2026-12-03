// =========================================================
// generar-iconos.js — crea los iconos PNG de la app (pixel art)
// =========================================================
// Uso (desde la carpeta del proyecto):   npm run iconos
//
// El icono es un brote dibujado en una cuadrícula de 16×16 "píxeles".
// Cada letra del dibujo es un color (ver COLORES). Para cambiar el icono,
// edita el dibujo y vuelve a ejecutar el script.
//
// Crea:
//   · iconos/icono-32/192/512.png           → la web (PWA)
//   · android/…/mipmap-*/ic_launcher*.png   → el icono de la app Android
//   · android/…/drawable*/splash.png        → la pantalla de carga de Android
// No usa librerías: escribe el formato PNG "a mano" con zlib (incluido en Node).

import { deflateSync } from 'node:zlib';
import { writeFileSync, mkdirSync, existsSync, readFileSync, readdirSync } from 'node:fs';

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

const FONDO = [244, 246, 241, 255];   // crema
const COLORES = {
  L: [111, 207, 127, 255],    // verde claro
  l: [47, 143, 70, 255],      // verde oscuro
  M: [209, 133, 89, 255],     // maceta (terracota)
  m: [139, 78, 52, 255],      // sombra de la maceta
};

/**
 * Crea un PNG de ancho × alto con el dibujo centrado.
 * escala: tamaño en píxeles reales de cada "píxel" del dibujo.
 * fondo: color de fondo, o null para transparente.
 */
function crearPng(ancho, alto, escala, fondo = FONDO) {
  const lado = DIBUJO.length * escala;
  const x0 = Math.floor((ancho - lado) / 2);
  const y0 = Math.floor((alto - lado) / 2);
  const transparente = [0, 0, 0, 0];
  const filas = [];
  for (let y = 0; y < alto; y++) {
    const fila = Buffer.alloc(1 + ancho * 4);   // 1 byte de "filtro" + RGBA por píxel
    for (let x = 0; x < ancho; x++) {
      const dx = Math.floor((x - x0) / escala);
      const dy = Math.floor((y - y0) / escala);
      const letra = x >= x0 && y >= y0 && dx < 16 && dy < 16 ? DIBUJO[dy][dx] : '.';
      const color = COLORES[letra] || fondo || transparente;
      Buffer.from(color).copy(fila, 1 + x * 4);
    }
    filas.push(fila);
  }

  const cabecera = Buffer.alloc(13);
  cabecera.writeUInt32BE(ancho, 0);
  cabecera.writeUInt32BE(alto, 4);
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

/** Lee el ancho y alto de un PNG existente (están en la cabecera IHDR). */
function medidasPng(ruta) {
  const b = readFileSync(ruta);
  return [b.readUInt32BE(16), b.readUInt32BE(20)];
}

// ---- Web ----
mkdirSync('iconos', { recursive: true });
for (const tamano of [32, 192, 512]) {
  writeFileSync(`iconos/icono-${tamano}.png`, crearPng(tamano, tamano, tamano / 16));
  console.log(`iconos/icono-${tamano}.png`);
}

// ---- Android (solo si ya existe la carpeta android/) ----
const RES = 'android/app/src/main/res';
if (existsSync(RES)) {
  // Icono clásico (48 dp) y "adaptativo" (108 dp, con el dibujo en la zona segura central)
  const DENSIDADES = { mdpi: 1, hdpi: 1.5, xhdpi: 2, xxhdpi: 3, xxxhdpi: 4 };
  for (const [nombre, factor] of Object.entries(DENSIDADES)) {
    const carpeta = `${RES}/mipmap-${nombre}`;
    const icono = Math.round(48 * factor);
    const primerPlano = Math.round(108 * factor);
    writeFileSync(`${carpeta}/ic_launcher.png`, crearPng(icono, icono, icono / 16));
    writeFileSync(`${carpeta}/ic_launcher_round.png`, crearPng(icono, icono, icono / 16));
    // Primer plano transparente: el dibujo ocupa ~60 % (la zona que Android nunca recorta)
    writeFileSync(`${carpeta}/ic_launcher_foreground.png`,
      crearPng(primerPlano, primerPlano, Math.floor((primerPlano * 0.6) / 16), null));
  }
  writeFileSync(`${RES}/values/ic_launcher_background.xml`,
    '<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">#F4F6F1</color>\n</resources>\n');
  console.log('Iconos de Android creados');

  // Pantallas de carga: mismo tamaño que las de Capacitor, con nuestro dibujo en el centro
  for (const carpeta of readdirSync(RES).filter((c) => c.startsWith('drawable'))) {
    const ruta = `${RES}/${carpeta}/splash.png`;
    if (!existsSync(ruta)) continue;
    const [ancho, alto] = medidasPng(ruta);
    const escala = Math.max(1, Math.floor((Math.min(ancho, alto) * 0.35) / 16));
    writeFileSync(ruta, crearPng(ancho, alto, escala));
  }
  console.log('Pantallas de carga de Android creadas');
}
