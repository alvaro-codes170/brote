// =========================================================
// app.js — punto de arranque de Brote
// =========================================================
// Orden de arranque: primero cargar los datos, luego preparar las pantallas.

import * as estado from './datos/estado.js';
import { iniciarTema } from './ui/tema.js';
import { iniciarPantallaHabitos } from './ui/pantalla-habitos.js';
import { iniciarMenuPrincipal } from './ui/menu-principal.js';

async function arrancar() {
  await estado.iniciar();   // leer los datos guardados
  iniciarTema();
  iniciarMenuPrincipal();
  iniciarPantallaHabitos();
}

arrancar();
