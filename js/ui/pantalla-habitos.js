// =========================================================
// pantalla-habitos.js — la pantalla principal (lista de hábitos)
// =========================================================
import * as estado from '../datos/estado.js';
import { colorCss, JUSTIFICADO } from '../datos/modelo.js';
import { hoy, ultimosDias, DIAS_CORTOS, diaSemana, numeroDia, formatoLargo } from '../logica/fechas.js';
import { estaProgramado } from '../logica/frecuencia.js';
import { valorDelDia, estaCumplido, gradoCumplimiento, esJustificado, formatoCantidad } from '../logica/cumplimiento.js';
import { ICONOS, escapar } from './iconos.js';
import { anilloSvg } from './anillo.js';
import { pedirCantidad } from './dialogos.js';

const NUM_DIAS = 5;              // columnas de días (hoy a la izquierda)
const DURACION_PULSACION = 500;  // ms para que un toque cuente como "pulsación larga"

let contenedor;
// Opciones de vista que cambian otros módulos (menú, ordenar…)
export const vista = { ordenando: false, verArchivados: false };

// Funciones que otras partes de la app pueden "enchufar" (para no depender entre sí).
export const enganches = {
  puntuacion: () => 0,           // la pone el paso 11
  alPulsarHabito: () => {},      // abrir la ficha / editar
  alMarcar: () => {},            // la usará el juego (+XP animado)
};

export function iniciarPantallaHabitos() {
  contenedor = document.getElementById('pantalla-habitos');
  contenedor.addEventListener('click', alHacerClic);
  prepararPulsacionLarga();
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
let ultimaPulsacionLarga = 0;

async function alHacerClic(evento) {
  const boton = evento.target.closest('[data-accion]');
  if (!boton) return;
  const accion = boton.dataset.accion;
  const tarjeta = boton.closest('.tarjeta-habito');
  const habito = tarjeta && estado.obtener().habitos.find((h) => h.id === tarjeta.dataset.id);

  if (accion === 'celda') {
    // Si acaba de haber una pulsación larga, ignorar el "clic" que viene detrás.
    if (Date.now() - ultimaPulsacionLarga < 600) return;
    await tocarCelda(habito, boton.dataset.fecha, boton);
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

/** Un toque: Sí/No alterna ✓/✗; medible abre la ventanita de cantidad. */
async function tocarCelda(habito, clave, botonCelda) {
  const valorAntes = valorDelDia(estado.obtener(), habito, clave);

  if (habito.tipo === 'sino') {
    guardarValor(habito, clave, valorAntes === 1 ? undefined : 1);
  } else {
    const respuesta = await pedirCantidad({
      titulo: habito.nombre,
      subtitulo: formatoLargo(clave),
      unidad: habito.unidad,
      valorActual: valorAntes,
      colorCss: colorCss(habito.color),
    });
    if (!respuesta) return;
    if (respuesta.accion === 'guardar') guardarValor(habito, clave, respuesta.cantidad);
    if (respuesta.accion === 'borrar') guardarValor(habito, clave, undefined);
    if (respuesta.accion === 'justificar') guardarValor(habito, clave, JUSTIFICADO);
  }

  const valorDespues = valorDelDia(estado.obtener(), habito, clave);
  enganches.alMarcar(habito, clave, valorAntes, valorDespues, botonCelda);
}

/** Guarda (o borra, si valor es undefined) lo que se hizo un día. */
export function guardarValor(habito, clave, valor) {
  estado.cambiar((d) => {
    d.registros[habito.id] ??= {};
    if (valor === undefined) delete d.registros[habito.id][clave];
    else d.registros[habito.id][clave] = valor;
  });
}

/**
 * Pulsación larga en una celda = marcar/desmarcar como "justificado"
 * (enfermo, viaje…). Ese día no cuenta ni a favor ni en contra.
 */
function prepararPulsacionLarga() {
  let temporizador = null;
  let inicioX = 0;
  let inicioY = 0;
  const cancelar = () => { clearTimeout(temporizador); temporizador = null; };

  contenedor.addEventListener('pointerdown', (e) => {
    const celdaPulsada = e.target.closest('.celda');
    if (!celdaPulsada) return;
    inicioX = e.clientX;
    inicioY = e.clientY;
    temporizador = setTimeout(() => {
      ultimaPulsacionLarga = Date.now();
      navigator.vibrate?.(30);
      const habito = estado.obtener().habitos.find((h) => h.id === celdaPulsada.closest('.tarjeta-habito').dataset.id);
      const clave = celdaPulsada.dataset.fecha;
      const valorAntes = valorDelDia(estado.obtener(), habito, clave);
      guardarValor(habito, clave, esJustificado(valorAntes) ? undefined : JUSTIFICADO);
    }, DURACION_PULSACION);
  });
  ['pointerup', 'pointerleave', 'pointercancel', 'pointermove'].forEach((tipo) =>
    contenedor.addEventListener(tipo, (e) => {
      // Un pequeño temblor del dedo no cancela; arrastrar (scroll) sí.
      if (tipo === 'pointermove' && Math.hypot(e.clientX - inicioX, e.clientY - inicioY) < 10) return;
      cancelar();
    }));
  // En Android, la pulsación larga abre un menú del navegador: lo evitamos en las celdas.
  contenedor.addEventListener('contextmenu', (e) => { if (e.target.closest('.celda')) e.preventDefault(); });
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
