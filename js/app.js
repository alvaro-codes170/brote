// =========================================================
// app.js — punto de arranque de Brote
// =========================================================
// Orden de arranque: primero cargar los datos, luego preparar las pantallas
// y, al final, las rutas (que deciden qué pantalla se ve).

import * as estado from './datos/estado.js';
import { iniciarTema } from './ui/tema.js';
import { iniciarPantallaHabitos, enganches } from './ui/pantalla-habitos.js';
import { iniciarMenuPrincipal } from './ui/menu-principal.js';
import { iniciarFormulario } from './ui/formulario-habito.js';
import { iniciarRutas, irA } from './ui/rutas.js';

async function arrancar() {
  await estado.iniciar();   // leer los datos guardados
  iniciarTema();
  iniciarMenuPrincipal();
  iniciarPantallaHabitos();
  iniciarFormulario();

  // Botón + → crear hábito
  document.getElementById('boton-anadir').addEventListener('click', () => irA('nuevo'));
  // Tocar el nombre de un hábito → editarlo (en la Fase 2 abrirá su ficha)
  enganches.alPulsarHabito = (habito) => irA('editar', habito.id);

  iniciarRutas();
}

arrancar();
