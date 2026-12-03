// =========================================================
// dialogos.js — ventanitas emergentes (confirmar, introducir cantidad…)
// =========================================================
// Usan la etiqueta <dialog> de HTML, que ya sabe ponerse encima de todo,
// oscurecer el fondo y cerrarse con el botón "atrás" o la tecla Esc.
// Cada función devuelve una promesa con la respuesta del usuario.
import { escapar } from './iconos.js';

/** Crea un <dialog>, lo muestra y lo borra al cerrarse. Devuelve el elemento. */
function crearDialogo(html) {
  const dialogo = document.createElement('dialog');
  dialogo.className = 'dialogo';
  dialogo.innerHTML = html;
  document.body.append(dialogo);
  dialogo.addEventListener('close', () => dialogo.remove());
  // Tocar fuera de la ventana la cierra (cancelar).
  dialogo.addEventListener('click', (e) => { if (e.target === dialogo) dialogo.close(''); });
  dialogo.showModal();
  return dialogo;
}

/** Pregunta sí/no. Devuelve true si el usuario confirma. */
export function confirmar({ titulo, mensaje = '', textoSi = 'Aceptar', peligroso = false }) {
  return new Promise((resolver) => {
    const d = crearDialogo(`
      <form method="dialog" class="dialogo__caja">
        <h2 class="dialogo__titulo">${escapar(titulo)}</h2>
        ${mensaje ? `<p class="dialogo__texto">${escapar(mensaje)}</p>` : ''}
        <div class="dialogo__botones">
          <button class="boton boton--texto" value="">Cancelar</button>
          <button class="boton ${peligroso ? 'boton--peligro' : 'boton--principal'}" value="si">${escapar(textoSi)}</button>
        </div>
      </form>`);
    d.addEventListener('close', () => resolver(d.returnValue === 'si'));
  });
}

/** Muestra un aviso con un solo botón. */
export function avisar(titulo, mensaje = '') {
  return new Promise((resolver) => {
    const d = crearDialogo(`
      <form method="dialog" class="dialogo__caja">
        <h2 class="dialogo__titulo">${escapar(titulo)}</h2>
        ${mensaje ? `<p class="dialogo__texto">${escapar(mensaje)}</p>` : ''}
        <div class="dialogo__botones"><button class="boton boton--principal" value="ok">Entendido</button></div>
      </form>`);
    d.addEventListener('close', () => resolver());
  });
}

/** Pide un texto corto (p. ej. el nombre de la mascota). Devuelve el texto o null. */
export function pedirTexto({ titulo, valor = '', placeholder = '', maximo = 20 }) {
  return new Promise((resolver) => {
    const d = crearDialogo(`
      <form method="dialog" class="dialogo__caja">
        <h2 class="dialogo__titulo">${escapar(titulo)}</h2>
        <input class="entrada" name="texto" maxlength="${maximo}" value="${escapar(valor)}"
               placeholder="${escapar(placeholder)}" autocomplete="off">
        <div class="dialogo__botones">
          <button class="boton boton--texto" value="">Cancelar</button>
          <button class="boton boton--principal" value="ok">Aceptar</button>
        </div>
      </form>`);
    const input = d.querySelector('input');
    input.focus();
    input.select();
    d.addEventListener('close', () => {
      const texto = input.value.trim();
      resolver(d.returnValue === 'ok' && texto ? texto : null);
    });
  });
}

/**
 * Pide una cantidad para un hábito medible.
 * Devuelve: { accion: 'guardar', cantidad } | { accion: 'justificar' } | { accion: 'borrar' } | null (cancelado)
 */
export function pedirCantidad({ titulo, subtitulo, unidad, valorActual, colorCss }) {
  return new Promise((resolver) => {
    const d = crearDialogo(`
      <form method="dialog" class="dialogo__caja" style="--color-habito:${colorCss}">
        <h2 class="dialogo__titulo dialogo__titulo--color">${escapar(titulo)}</h2>
        <p class="dialogo__texto">${escapar(subtitulo)}</p>
        <label class="campo-cantidad">
          <input class="campo-cantidad__input" name="cantidad" type="number" inputmode="decimal"
                 step="any" min="0" value="${typeof valorActual === 'number' ? valorActual : ''}" placeholder="0">
          <span class="campo-cantidad__unidad">${escapar(unidad)}</span>
        </label>
        <div class="dialogo__botones dialogo__botones--repartidos">
          <button class="boton boton--texto" value="justificar" type="submit" title="No cuenta ni a favor ni en contra">Justificar</button>
          <button class="boton boton--texto" value="borrar" type="submit">Borrar</button>
          <button class="boton boton--principal" value="guardar" type="submit">Guardar</button>
        </div>
      </form>`);
    const input = d.querySelector('input');
    input.focus();
    input.select();
    // Pulsar "Intro" en el teclado = Guardar (si no, el navegador usaría el primer botón: Justificar).
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') { e.preventDefault(); d.close('guardar'); }
    });
    d.addEventListener('close', () => {
      const accion = d.returnValue;
      if (accion === 'guardar') {
        const cantidad = parseFloat(String(input.value).replace(',', '.'));
        resolver(Number.isFinite(cantidad) && cantidad >= 0 ? { accion, cantidad } : { accion: 'borrar' });
      } else if (accion === 'justificar' || accion === 'borrar') {
        resolver({ accion });
      } else {
        resolver(null);
      }
    });
  });
}

/**
 * Menú desplegable anclado a un botón.
 * opciones: [{ texto, accion: () => {...} }]
 */
export function abrirMenu(botonAncla, opciones) {
  const d = crearDialogo(`
    <div class="menu">
      ${opciones.map((o, i) => `<button class="menu__opcion" data-i="${i}">${escapar(o.texto)}</button>`).join('')}
    </div>`);
  d.classList.add('dialogo--menu');
  const r = botonAncla.getBoundingClientRect();
  d.style.top = `${r.bottom + 4}px`;
  d.style.right = `${Math.max(window.innerWidth - r.right, 8)}px`;
  d.addEventListener('click', (e) => {
    const boton = e.target.closest('.menu__opcion');
    if (!boton) return;
    d.close();
    opciones[Number(boton.dataset.i)].accion();
  });
}
