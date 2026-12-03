// =========================================================
// pantalla-habitos.js — la pantalla principal (lista de hábitos)
// =========================================================
import * as estado from '../datos/estado.js';
import { colorCss } from '../datos/modelo.js';
import { hoy, ultimosDias, DIAS_CORTOS, diaSemana, numeroDia, formatoLargo } from '../logica/fechas.js';
import { estaProgramado } from '../logica/frecuencia.js';
import { valorDelDia, estaCumplido, gradoCumplimiento, esJustificado, formatoCantidad } from '../logica/cumplimiento.js';
import { ICONOS, escapar } from './iconos.js';
import { anilloSvg } from './anillo.js';
import { tocarDia, alternarJustificado, detectarPulsacionLarga } from './marcar.js';

const NUM_DIAS = 5;              // columnas de días (hoy a la izquierda)

let contenedor;
// Opciones de vista que cambian otros módulos (menú, ordenar…)
export const vista = { ordenando: false, verArchivados: false };

// Funciones que otras partes de la app pueden "enchufar" (para no depender entre sí).
export const enganches = {
  puntuacion: () => 0,           // la pone el paso 11
  alPulsarHabito: () => {},      // abrir la ficha / editar
};

export function iniciarPantallaHabitos() {
  contenedor = document.getElementById('pantalla-habitos');
  contenedor.addEventListener('click', alHacerClic);
  acabaDeHaberPulsacionLarga = detectarPulsacionLarga(contenedor, '.celda', (celda) => {
    const habito = estado.obtener().habitos.find((h) => h.id === celda.closest('.tarjeta-habito').dataset.id);
    alternarJustificado(habito, celda.dataset.fecha);
  });
  estado.alCambiar(dibujar);
  // Al volver a la app (p. ej. al día siguiente), redibujar con la fecha nueva.
  document.addEventListener('visibilitychange', () => { if (!document.hidden) dibujar(); });
  dibujar();
}

/** Hábitos que se ven ahora mismo, en su orden. */
export function habitosVisibles() {
  return estado.obtener().habitos
    .filter((h) => (vista.verArchivados ? h.archivado : !h.archivado))
    .sort((a, b) => a.orden - b.orden);
}

// ---------------------------------------------------------
// Dibujar
// ---------------------------------------------------------
export function dibujar() {
  const datos = estado.obtener();
  const claveHoy = hoy(datos.ajustes.horaCorte);
  const dias = ultimosDias(NUM_DIAS, claveHoy);
  const habitos = habitosVisibles();

  const cabecera = `
    <div class="cabecera-dias">
      <span class="cabecera-dias__titulo">${vista.verArchivados ? 'Archivados' : vista.ordenando ? 'Ordenar hábitos' : ''}</span>
      ${vista.ordenando
        ? '<button class="boton boton--texto cabecera-dias__listo" data-accion="terminar-orden">Listo</button>'
        : dias.map((c) => `
        <span class="cabecera-dias__dia ${c === claveHoy ? 'es-hoy' : ''}">
          <span>${DIAS_CORTOS[diaSemana(c)]}</span><span>${numeroDia(c)}</span>
        </span>`).join('')}
    </div>`;

  if (habitos.length === 0) {
    contenedor.innerHTML = `
      <p class="aviso-vacio">
        ${vista.verArchivados
          ? 'No tienes hábitos archivados.'
          : 'Aquí aparecerán tus hábitos.<br>Pulsa <strong>+</strong> para crear el primero.'}
      </p>
      ${vista.verArchivados ? '' : '<button class="boton boton--texto boton--centrado" data-accion="ejemplos">Cargar hábitos de ejemplo</button>'}`;
    return;
  }

  contenedor.innerHTML = cabecera + habitos.map((h, i) => tarjetaHabito(datos, h, dias, i, habitos.length)).join('');
}

function tarjetaHabito(datos, habito, dias, posicion, total) {
  const puntuacion = enganches.puntuacion(habito);
  const columnas = vista.ordenando
    ? `<div class="ordenar">
         <button class="boton-icono" data-accion="subir" aria-label="Subir" ${posicion === 0 ? 'disabled' : ''}>${ICONOS.subir}</button>
         <button class="boton-icono" data-accion="bajar" aria-label="Bajar" ${posicion === total - 1 ? 'disabled' : ''}>${ICONOS.bajar}</button>
       </div>`
    : dias.map((c) => celda(datos, habito, c)).join('');

  return `
    <article class="tarjeta tarjeta-habito ${habito.archivado ? 'es-archivado' : ''}"
             style="--color-habito:${colorCss(habito.color)}" data-id="${habito.id}">
      <button class="tarjeta-habito__titulo" data-accion="abrir">
        ${anilloSvg(puntuacion)}
        <span class="tarjeta-habito__nombre">${escapar(habito.nombre)}</span>
      </button>
      ${columnas}
    </article>`;
}

function celda(datos, habito, clave) {
  const valor = valorDelDia(datos, habito, clave);
  const programado = estaProgramado(habito, clave);
  let contenido;
  let clase;

  if (esJustificado(valor)) {
    contenido = ICONOS.justificado;
    clase = 'celda--justificada';
  } else if (habito.tipo === 'sino') {
    const hecho = valor === 1;
    contenido = hecho ? ICONOS.hecho : programado ? ICONOS.noHecho : ICONOS.noToca;
    clase = hecho ? 'celda--hecha' : 'celda--vacia';
  } else {
    const anotado = typeof valor === 'number';
    const cantidad = anotado ? valor : 0;
    const grado = gradoCumplimiento(habito, valor);
    if (!anotado && !(programado && habito.tipoObjetivo === 'maximo')) clase = 'celda--vacia';
    else clase = grado >= 1 ? 'celda--hecha' : grado > 0 ? 'celda--parcial' : 'celda--vacia';
    contenido = `<span class="celda__numero">${formatoCantidad(cantidad)}</span>
                 <span class="celda__unidad">${escapar(habito.unidad)}</span>`;
  }

  return `<button class="celda ${clase} ${programado ? '' : 'celda--no-toca'}"
                  data-accion="celda" data-fecha="${clave}"
                  aria-label="${escapar(habito.nombre)}, ${formatoLargo(clave)}">${contenido}</button>`;
}

// ---------------------------------------------------------
// Tocar celdas
// ---------------------------------------------------------
let acabaDeHaberPulsacionLarga = () => false;

async function alHacerClic(evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  const tarjeta = boton.closest('.tarjeta-habito');
  const habito = tarjeta && estado.obtener().habitos.find((h) => h.id === tarjeta.dataset.id);

  if (accion === 'celda') {
    // Si acaba de haber una pulsación larga, ignorar el "clic" que viene detrás.
    if (acabaDeHaberPulsacionLarga()) return;
    await tocarDia(habito, boton.dataset.fecha, boton);
  } else if (accion === 'abrir') {
    enganches.alPulsarHabito(habito);
  } else if (accion === 'subir' || accion === 'bajar') {
    moverHabito(habito, accion === 'subir' ? -1 : 1);
  } else if (accion === 'terminar-orden') {
    vista.ordenando = false;
    dibujar();
  } else if (accion === 'ejemplos') {
    const { cargarEjemplos } = await import('./menu-principal.js');
    cargarEjemplos();
  }
}

// ---------------------------------------------------------
// Ordenar
// ---------------------------------------------------------
function moverHabito(habito, direccion) {
  const lista = habitosVisibles();
  const i = lista.indexOf(lista.find((h) => h.id === habito.id));
  const j = i + direccion;
  if (j < 0 || j >= lista.length) return;
  [lista[i], lista[j]] = [lista[j], lista[i]];
  estado.cambiar((d) => {
    lista.forEach((h, posicion) => { d.habitos.find((x) => x.id === h.id).orden = posicion; });
  });
}
