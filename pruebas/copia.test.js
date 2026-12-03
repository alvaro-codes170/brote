// Pruebas de la copia de seguridad. Se ejecutan con:  npm test
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { leerCopia } from '../js/ui/copia-seguridad.js';
import { datosIniciales, crearHabito, normalizar } from '../js/datos/modelo.js';

test('una copia exportada se puede volver a leer sin perder nada', () => {
  const datos = datosIniciales();
  const h = crearHabito({ nombre: 'Leer', creado: '2026-12-01' });
  datos.habitos.push(h);
  datos.registros[h.id] = { '2026-12-01': 1 };
  datos.juego.nombreMascota = 'Pipo';
  const texto = JSON.stringify({ app: 'brote', exportado: 'x', datos });
  assert.deepEqual(normalizar(leerCopia(texto)), normalizar(datos));
});

test('rechaza archivos que no son copias de Brote', () => {
  assert.throws(() => leerCopia('hola'), /JSON válido/);
  assert.throws(() => leerCopia('{"a":1}'), /no parece una copia/);
});
