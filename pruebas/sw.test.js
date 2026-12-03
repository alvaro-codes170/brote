// Comprueba que el service worker guarda TODOS los archivos de la app.
// Si creas un archivo nuevo en js/ o css/ y olvidas añadirlo a sw.js, esta prueba falla.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { join, sep } from 'node:path';

function archivos(carpeta) {
  return readdirSync(carpeta, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? archivos(join(carpeta, e.name)) : [join(carpeta, e.name).split(sep).join("/")]);
}

test('sw.js incluye todos los archivos de js/, css/ e iconos/', () => {
  const sw = readFileSync('sw.js', 'utf8');
  const faltan = [...archivos('js'), ...archivos('css'), ...archivos('iconos')]
    .filter((ruta) => !sw.includes(`'./${ruta}'`));
  assert.deepEqual(faltan, [], `Añade a ARCHIVOS en sw.js: ${faltan.join(', ')}`);
});
