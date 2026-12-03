// =========================================================
// formulario-habito.js — crear y editar hábitos
// =========================================================
import * as estado from '../datos/estado.js';
import { crearHabito, CATEGORIAS, PALETA, colorCss } from '../datos/modelo.js';
import { hoy, DIAS_INICIAL, DIAS_LARGOS } from '../logica/fechas.js';
import { ICONOS, escapar } from './iconos.js';
import { confirmar, avisar } from './dialogos.js';
import { probarAviso } from './recordatorios.js';
import { registrarPantalla, volver } from './rutas.js';
import { esNativo } from '../plataforma.js';

const NOMBRES_COLOR = {
  rojo: 'Rojo', naranja: 'Naranja', ambar: 'Ámbar', lima: 'Lima', verde: 'Verde', turquesa: 'Turquesa',
  azul: 'Azul', indigo: 'Índigo', morado: 'Morado', rosa: 'Rosa', marron: 'Marrón', gris: 'Gris',
};

let seccion;

export function iniciarFormulario() {
  seccion = document.createElement('section');
  seccion.className = 'pantalla';
  seccion.hidden = true;
  document.body.append(seccion);

  registrarPantalla('nuevo', { mostrar: () => mostrar(null), ocultar });
  registrarPantalla('editar', { mostrar: (id) => mostrar(id), ocultar });
}

function ocultar() {
  seccion.hidden = true;
  seccion.innerHTML = '';
}

function mostrar(id) {
  const existente = id ? estado.obtener().habitos.find((h) => h.id === id) : null;
  if (id && !existente) { volver(); return; }   // hábito que ya no existe
  const h = existente || crearHabito({ color: PALETA[Math.floor(Math.random() * PALETA.length)] });
  const f = h.frecuencia;

  seccion.style.setProperty('--color-habito', colorCss(h.color));
  seccion.innerHTML = `
    <header class="barra-superior barra-superior--pantalla">
      <button class="boton-icono" type="button" data-accion="volver" aria-label="Volver">${ICONOS.atras}</button>
      <h1 class="barra-superior__titulo barra-superior__titulo--pantalla">${existente ? 'Editar hábito' : 'Nuevo hábito'}</h1>
      <button class="boton boton--principal" type="submit" form="form-habito">Guardar</button>
    </header>

    <form id="form-habito" class="formulario contenido" novalidate>
      <fieldset class="campo">
        <legend class="campo__etiqueta">Tipo</legend>
        <div class="segmentado">
          <label><input type="radio" name="tipo" value="sino" ${h.tipo === 'sino' ? 'checked' : ''} ${existente ? 'disabled' : ''}>
            <span>Sí / No</span></label>
          <label><input type="radio" name="tipo" value="medible" ${h.tipo === 'medible' ? 'checked' : ''} ${existente ? 'disabled' : ''}>
            <span>Medible</span></label>
        </div>
        ${existente ? '<p class="campo__ayuda">El tipo no se puede cambiar una vez creado el hábito.</p>' : ''}
      </fieldset>

      <label class="campo">
        <span class="campo__etiqueta">Nombre</span>
        <input class="entrada" name="nombre" maxlength="40" required value="${escapar(h.nombre)}"
               placeholder="Ej.: Meditar" autocomplete="off">
        <span class="campo__error" data-error="nombre"></span>
      </label>

      <label class="campo">
        <span class="campo__etiqueta">Pregunta</span>
        <input class="entrada" name="pregunta" maxlength="100" value="${escapar(h.pregunta)}"
               placeholder="Ej.: ¿Has meditado al menos 10 minutos hoy?" autocomplete="off">
      </label>

      <fieldset class="campo">
        <legend class="campo__etiqueta">Color</legend>
        <div class="paleta">
          ${PALETA.map((c) => `
            <label class="paleta__color" style="--muestra:${colorCss(c)}" title="${NOMBRES_COLOR[c]}">
              <input type="radio" name="color" value="${c}" ${h.color === c ? 'checked' : ''} aria-label="${NOMBRES_COLOR[c]}">
            </label>`).join('')}
        </div>
      </fieldset>

      <label class="campo">
        <span class="campo__etiqueta">Categoría</span>
        <select class="entrada" name="categoria">
          ${CATEGORIAS.map((c) => `<option value="${c.id}" ${h.categoria === c.id ? 'selected' : ''}>${c.nombre}</option>`).join('')}
        </select>
      </label>

      <div class="solo-medible">
        <div class="campo-doble">
          <label class="campo">
            <span class="campo__etiqueta">Objetivo</span>
            <select class="entrada" name="tipoObjetivo">
              <option value="minimo" ${h.tipoObjetivo === 'minimo' ? 'selected' : ''}>Al menos</option>
              <option value="maximo" ${h.tipoObjetivo === 'maximo' ? 'selected' : ''}>Como máximo</option>
            </select>
          </label>
          <label class="campo">
            <span class="campo__etiqueta">Cantidad</span>
            <input class="entrada" name="objetivo" type="number" inputmode="decimal" min="0" step="any" value="${h.objetivo}">
            <span class="campo__error" data-error="objetivo"></span>
          </label>
          <label class="campo">
            <span class="campo__etiqueta">Unidad</span>
            <input class="entrada" name="unidad" maxlength="15" value="${escapar(h.unidad)}" placeholder="páginas, km…" autocomplete="off">
          </label>
        </div>
      </div>

      <fieldset class="campo">
        <legend class="campo__etiqueta">Frecuencia</legend>
        <select class="entrada" name="modo">
          <option value="diaria" ${f.modo === 'diaria' ? 'selected' : ''}>Todos los días</option>
          <option value="semanal" ${f.modo === 'semanal' ? 'selected' : ''}>Unas veces por semana</option>
          <option value="dias" ${f.modo === 'dias' ? 'selected' : ''}>Días concretos</option>
        </select>

        <div class="solo-semanal fila-veces">
          <input class="entrada entrada--corta" name="veces" type="number" inputmode="numeric" min="1" max="6"
                 value="${f.veces || 3}">
          <span>veces por semana (cualquier día)</span>
        </div>

        <div class="solo-dias dias-semana">
          ${DIAS_INICIAL.map((letra, i) => `
            <label class="dia-semana" title="${DIAS_LARGOS[i]}">
              <input type="checkbox" name="dias" value="${i}" ${(f.dias || [0, 1, 2, 3, 4]).includes(i) ? 'checked' : ''}
                     aria-label="${DIAS_LARGOS[i]}">
              <span>${letra}</span>
            </label>`).join('')}
        </div>
        <span class="campo__error" data-error="frecuencia"></span>
      </fieldset>

      <fieldset class="campo">
        <legend class="campo__etiqueta">Recordatorio</legend>
        <label class="interruptor">
          <span>Avisarme para hacerlo<br><small>${esNativo()
            ? 'Recibirás una notificación a esa hora.'
            : 'Las notificaciones funcionan en la app Android (Fase 4).'}</small></span>
          <input type="checkbox" name="conRecordatorio" ${h.recordatorio ? 'checked' : ''}>
        </label>
        <div class="solo-recordatorio">
          <div class="fila-veces">
            <span>A las</span>
            <input class="entrada entrada--hora" name="horaRecordatorio" type="time" value="${h.recordatorio?.hora || '20:00'}">
          </div>
          <div class="dias-semana">
            ${DIAS_INICIAL.map((letra, i) => `
              <label class="dia-semana" title="${DIAS_LARGOS[i]}">
                <input type="checkbox" name="diasRecordatorio" value="${i}"
                       ${(h.recordatorio?.dias || [0, 1, 2, 3, 4, 5, 6]).includes(i) ? 'checked' : ''}
                       aria-label="Avisar el ${DIAS_LARGOS[i]}">
                <span>${letra}</span>
              </label>`).join('')}
          </div>
          <span class="campo__error" data-error="recordatorio"></span>
          ${esNativo() ? `
            <button class="boton boton--texto" type="button" data-accion="probar-aviso">Probar aviso</button>
            <p class="campo__ayuda">Comprueba los permisos y manda una notificación de prueba en 10 segundos.
              Los cambios de hora se aplican al pulsar Guardar.</p>` : ''}
        </div>
      </fieldset>

      <label class="campo">
        <span class="campo__etiqueta">Notas (opcional)</span>
        <textarea class="entrada" name="notas" rows="3" maxlength="500">${escapar(h.notas)}</textarea>
      </label>

      ${existente ? `
        <div class="formulario__peligro">
          <button class="boton boton--texto" type="button" data-accion="archivar">
            ${existente.archivado ? 'Desarchivar' : 'Archivar'}</button>
          <button class="boton boton--texto boton--texto-peligro" type="button" data-accion="borrar">Borrar</button>
        </div>
        <p class="campo__ayuda">Archivar oculta el hábito pero conserva su historial (y lo que ganó tu mascota).
          Borrar lo elimina para siempre.</p>` : ''}
    </form>`;

  const form = seccion.querySelector('form');
  const actualizarVisibles = () => {
    const tipo = form.tipo.value || h.tipo;
    const modo = form.modo.value;
    seccion.dataset.tipo = tipo;
    seccion.dataset.modo = modo;
    seccion.dataset.recordatorio = form.conRecordatorio.checked ? 'si' : 'no';
    seccion.style.setProperty('--color-habito', colorCss(form.color.value));
  };
  form.addEventListener('change', actualizarVisibles);
  actualizarVisibles();

  form.addEventListener('submit', (e) => {
    e.preventDefault();
    guardar(form, existente);
  });

  seccion.onclick = async (e) => {
    const accion = e.target.closest('[data-accion]')?.dataset.accion;
    if (accion === 'volver') volver();
    if (accion === 'probar-aviso') avisar('Prueba de aviso', await probarAviso());
    if (accion === 'archivar') {
      estado.cambiar((d) => {
        const x = d.habitos.find((y) => y.id === existente.id);
        x.archivado = !x.archivado;
        x.archivadoDesde = x.archivado ? hoy(d.ajustes.horaCorte) : null;
      });
      volver();
    }
    if (accion === 'borrar') {
      const seguro = await confirmar({
        titulo: `¿Borrar «${existente.nombre}»?`,
        mensaje: 'Se borrará el hábito y todo su historial. Esto no se puede deshacer. '
          + 'Si solo quieres dejar de verlo, mejor archívalo.',
        textoSi: 'Borrar',
        peligroso: true,
      });
      if (!seguro) return;
      estado.cambiar((d) => {
        d.habitos = d.habitos.filter((y) => y.id !== existente.id);
        delete d.registros[existente.id];
      });
      location.replace('#/');
    }
  };

  seccion.hidden = false;
  if (!existente) form.nombre.focus();
}

/** Comprueba el formulario y guarda. */
function guardar(form, existente) {
  const valores = new FormData(form);
  const tipo = existente ? existente.tipo : valores.get('tipo');
  const modo = valores.get('modo');
  const errores = {};

  const nombre = valores.get('nombre').trim();
  if (!nombre) errores.nombre = 'Escribe un nombre.';

  const objetivo = parseFloat(String(valores.get('objetivo')).replace(',', '.'));
  if (tipo === 'medible' && !(objetivo > 0)) errores.objetivo = 'Pon una cantidad mayor que 0.';

  let frecuencia = { modo: 'diaria' };
  if (modo === 'semanal') {
    const veces = Math.round(Number(valores.get('veces')));
    if (!(veces >= 1 && veces <= 6)) errores.frecuencia = 'Elige entre 1 y 6 veces (7 sería "todos los días").';
    frecuencia = { modo, veces };
  } else if (modo === 'dias') {
    const dias = valores.getAll('dias').map(Number).sort();
    if (dias.length === 0) errores.frecuencia = 'Marca al menos un día.';
    frecuencia = dias.length === 7 ? { modo: 'diaria' } : { modo, dias };
  }

  let recordatorio = null;
  if (valores.get('conRecordatorio')) {
    const dias = valores.getAll('diasRecordatorio').map(Number).sort();
    const hora = valores.get('horaRecordatorio') || '20:00';
    if (dias.length === 0) errores.recordatorio = 'Marca al menos un día para el aviso.';
    recordatorio = { hora, dias };
  }

  // Mostrar (o limpiar) los mensajes de error.
  form.querySelectorAll('[data-error]').forEach((el) => { el.textContent = errores[el.dataset.error] || ''; });
  if (Object.keys(errores).length) return;

  const campos = {
    nombre,
    pregunta: valores.get('pregunta').trim(),
    color: valores.get('color'),
    categoria: valores.get('categoria'),
    frecuencia,
    notas: valores.get('notas').trim(),
    recordatorio,
  };
  if (tipo === 'medible') {
    Object.assign(campos, {
      objetivo,
      unidad: valores.get('unidad').trim(),
      tipoObjetivo: valores.get('tipoObjetivo'),
    });
  }

  estado.cambiar((d) => {
    if (existente) {
      Object.assign(d.habitos.find((x) => x.id === existente.id), campos);
    } else {
      const orden = d.habitos.reduce((max, x) => Math.max(max, x.orden + 1), 0);
      d.habitos.push(crearHabito({ ...campos, tipo, orden, creado: hoy(d.ajustes.horaCorte) }));
    }
  });
  volver();
}
