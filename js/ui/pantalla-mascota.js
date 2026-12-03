// =========================================================
// pantalla-mascota.js — la pantalla "Mi mascota"
// =========================================================
import * as estado from '../datos/estado.js';
import { hoy, sumarDias, formatoCorto } from '../logica/fechas.js';
import { ETAPAS, VIDA, ATRIBUTOS, XP } from '../juego/config-juego.js';
import { aparienciaDe } from '../juego/apariencia.js';
import { pintarMascota, ESPECIES } from '../juego/mascota/sprites.js';
import { ICONOS, escapar } from './iconos.js';
import { pedirTexto, confirmar } from './dialogos.js';
import { registrarPantalla, volver } from './rutas.js';
import { estadoJuego } from './juego-ui.js';

let seccion;
let visible = false;
let especieElegida = 'brote';
let animandoEvolucion = false;

export function iniciarPantallaMascota() {
  seccion = document.createElement('section');
  seccion.className = 'pantalla mascota';
  seccion.hidden = true;
  document.body.append(seccion);

  registrarPantalla('mascota', {
    mostrar: () => { visible = true; dibujar(); },
    ocultar: () => { visible = false; seccion.hidden = true; seccion.innerHTML = ''; },
  });
  estado.alCambiar(() => { if (visible && !animandoEvolucion) dibujar(); });
  seccion.addEventListener('click', alHacerClic);
}

function dibujar() {
  const datos = estado.obtener();
  const juego = datos.juego;
  const cabecera = `
    <header class="barra-superior barra-superior--pantalla">
      <button class="boton-icono" data-accion="volver" aria-label="Volver">${ICONOS.atras}</button>
      <h1 class="barra-superior__titulo barra-superior__titulo--pantalla">Mi mascota</h1>
      ${juego.especie ? `<button class="boton-icono" data-accion="renombrar" aria-label="Cambiar nombre">${ICONOS.editar}</button>` : ''}
    </header>`;

  seccion.innerHTML = cabecera + (juego.especie ? pantallaPartida(datos) : pantallaEleccion());
  seccion.hidden = false;

  // Pintar los lienzos
  seccion.querySelectorAll('canvas[data-especie]').forEach((c) =>
    pintarMascota(c, { especie: c.dataset.especie, etapa: 'cria', expresion: 'contenta' }));

  if (juego.especie) {
    const e = estadoJuego(datos);
    const lienzo = seccion.querySelector('.mascota__lienzo');
    if (e.indiceEtapa > juego.etapaVista) animarEvolucion(lienzo, e, juego);
    else pintarMascota(lienzo, aparienciaDe(e, juego));
  }
}

// ---------------------------------------------------------
// Elegir mascota (la primera vez)
// ---------------------------------------------------------
function pantallaEleccion() {
  return `
    <div class="contenido mascota__contenido">
      <section class="tarjeta bloque eleccion">
        <h2 class="bloque__titulo">¡Tienes un huevo!</h2>
        <p class="bloque__texto">Elige qué criatura quieres criar. Crecerá con cada hábito que cumplas.</p>
        <div class="eleccion__especies">
          ${Object.entries(ESPECIES).map(([id, e]) => `
            <label class="eleccion__especie">
              <input type="radio" name="especie" value="${id}" ${id === especieElegida ? 'checked' : ''}>
              <canvas class="pixel" data-especie="${id}" width="32" height="32"></canvas>
              <strong>${e.nombre}</strong>
              <span>${e.descripcion}</span>
            </label>`).join('')}
        </div>
        <label class="campo">
          <span class="campo__etiqueta">Su nombre</span>
          <input class="entrada" id="nombre-mascota" maxlength="16" placeholder="Ej.: Pipo" autocomplete="off">
        </label>
        <button class="boton boton--principal boton--ancho" data-accion="empezar">Empezar la aventura</button>
        <p class="bloque__ayuda">La partida empieza hoy: lo que hagas desde ahora le dará experiencia.</p>
      </section>
    </div>`;
}

// ---------------------------------------------------------
// Partida en marcha
// ---------------------------------------------------------
function pantallaPartida(datos) {
  const juego = datos.juego;
  const e = estadoJuego(datos);
  const claveHoy = hoy(datos.ajustes.horaCorte);
  const pVida = (e.vida / VIDA.maxima) * 100;
  const pXp = (e.xpNivel / e.xpSiguiente) * 100;
  const maxAtributo = Math.max(1, ...Object.values(e.atributos));
  const aura = e.indiceEtapa > 0 && e.atributoDominante ? e.atributoDominante.color : 'transparent';

  return `
    <div class="contenido mascota__contenido">
      <section class="tarjeta escena ${e.vacacionesActivas ? 'de-vacaciones' : ''}" style="--aura:${aura}">
        <div class="escena__mascota expresion-${e.expresion.id}">
          <canvas class="mascota__lienzo pixel" width="32" height="32"></canvas>
        </div>
        <div class="escena__suelo"></div>
        ${e.vacacionesActivas ? '<span class="escena__vacaciones">🏖️ De vacaciones</span>' : ''}
      </section>

      <section class="tarjeta bloque">
        <div class="ficha-mascota">
          <h2 class="ficha-mascota__nombre">${escapar(juego.nombreMascota)}</h2>
          <p class="ficha-mascota__detalle">
            Nivel <strong>${e.nivel}</strong> · ${e.etapa.nombre} · ${e.expresion.nombre}
          </p>
        </div>

        ${barra('Vida', `${Math.round(e.vida)} / ${VIDA.maxima}`, pVida, pVida < 30 ? 'baja' : pVida < 60 ? 'media' : 'alta')}
        ${barra('Experiencia', `${Math.floor(e.xpNivel)} / ${e.xpSiguiente} XP`, pXp, 'xp')}

        <p class="bloque__ayuda">
          ${e.siguienteEtapa
            ? `Evolucionará a <strong>${e.siguienteEtapa.nombre}</strong> en el nivel ${e.siguienteEtapa.nivel}.`
            : '¡Ha alcanzado su forma final!'}
        </p>
        <p class="ficha-mascota__hoy">
          <span>Hoy: <strong>+${Math.round(e.hoy?.xp || 0)} XP</strong></span>
          ${e.ayer ? `<span>Ayer: +${Math.round(e.ayer.xp)} XP, ${conSigno(e.ayer.cambioVida)} vida</span>` : ''}
        </p>
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Atributos</h2>
        <div class="atributos">
          ${ATRIBUTOS.map((a) => `
            <span class="atributos__nombre ${e.atributoDominante?.id === a.id ? 'es-dominante' : ''}">${a.nombre}</span>
            <span class="atributos__pista"><span style="width:${(e.atributos[a.id] / maxAtributo) * 100}%;background:${a.color}"></span></span>
            <span class="atributos__valor">${Math.floor(e.atributos[a.id])}</span>`).join('')}
        </div>
        <p class="bloque__ayuda">
          ${e.atributoDominante
            ? `Su atributo más alto es <strong>${e.atributoDominante.nombre}</strong>: lleva ${e.atributoDominante.accesorio.toLowerCase()} y un aura de ese color${e.indiceEtapa === 0 ? ' (se verá cuando salga del huevo)' : ''}.`
            : 'Cumple hábitos de cada categoría para subir sus atributos.'}
        </p>
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Modo vacaciones</h2>
        <label class="interruptor">
          <span>
            <strong>${e.vacacionesActivas ? 'Activado' : 'Desactivado'}</strong><br>
            <small>Mientras está activado, los hábitos que no cumplas no le quitan vida ni rompen rachas.</small>
          </span>
          <input type="checkbox" data-accion="vacaciones" ${e.vacacionesActivas ? 'checked' : ''}>
        </label>
      </section>

      <section class="tarjeta bloque">
        <h2 class="bloque__titulo">Historia</h2>
        <p class="bloque__texto">
          Nació el ${formatoCorto(juego.inicio)}.
          Experiencia total ganada: <strong>${Math.round(e.xpTotalGanada)} XP</strong>.<br>
          ${e.desmayos ? `Se ha desmayado ${e.desmayos} ${e.desmayos === 1 ? 'vez' : 'veces'} (la última, el ${formatoCorto(e.ultimoDesmayo)}).` : 'Nunca se ha desmayado. ¡Bien cuidada!'}
        </p>
        <details class="como-funciona">
          <summary>¿Cómo funciona?</summary>
          <ul>
            <li>Cada hábito cumplido da <strong>${XP.porHabito} XP</strong> (los medibles, la parte proporcional).</li>
            <li>Rachas de ${Object.keys(XP.bonusRacha).join(', ')} días dan un bonus de ${Object.values(XP.bonusRacha).join(', ')} XP.</li>
            <li>Al acabar el día, los hábitos que tocaban y no hiciste le quitan vida; los que hiciste la recuperan un poco.</li>
            <li>Si la vida llega a 0 se desmaya: pierde la mitad de la XP de su nivel y vuelve con la mitad de vida.</li>
            <li>Evoluciona en los niveles ${ETAPAS.slice(1).map((x) => `${x.nivel} (${x.nombre.toLowerCase()})`).join(', ')}.</li>
            <li>Todo se calcula con tu historial: si corriges un día pasado, se recalcula.</li>
          </ul>
        </details>
      </section>
    </div>`;
}

const conSigno = (n) => `${n >= 0 ? '+' : ''}${Math.round(n)}`;

function barra(nombre, texto, porcentaje, tipo) {
  return `
    <div class="barra-estado">
      <div class="barra-estado__textos"><span>${nombre}</span><span>${texto}</span></div>
      <div class="barra-estado__pista" role="progressbar" aria-label="${nombre}"
           aria-valuenow="${Math.round(porcentaje)}" aria-valuemin="0" aria-valuemax="100">
        <span class="barra-estado__relleno barra-estado__relleno--${tipo}" style="width:${Math.max(0, Math.min(100, porcentaje))}%"></span>
      </div>
    </div>`;
}

// ---------------------------------------------------------
// Animación de evolución
// ---------------------------------------------------------
function animarEvolucion(lienzo, e, juego) {
  animandoEvolucion = true;
  const anterior = { ...aparienciaDe(e, juego), etapa: ETAPAS[juego.etapaVista].id, grietas: false };
  if (anterior.etapa === 'huevo') anterior.atributo = null;
  pintarMascota(lienzo, anterior);

  const contenedor = lienzo.parentElement;
  contenedor.classList.add('evolucionando');
  setTimeout(() => pintarMascota(lienzo, aparienciaDe(e, juego)), 1500);
  setTimeout(() => {
    contenedor.classList.remove('evolucionando');
    contenedor.insertAdjacentHTML('beforeend',
      `<p class="escena__mensaje">¡${escapar(juego.nombreMascota)} ha evolucionado a ${e.etapa.nombre}!</p>`);
    animandoEvolucion = false;
    estado.cambiarEnSilencio((d) => { d.juego.etapaVista = e.indiceEtapa; });
  }, 2600);
}

// ---------------------------------------------------------
// Acciones
// ---------------------------------------------------------
async function alHacerClic(ev) {
  const radio = ev.target.closest('input[name="especie"]');
  if (radio) { especieElegida = radio.value; return; }

  const accion = ev.target.closest('[data-accion]')?.dataset.accion;
  if (accion === 'volver') volver();

  if (accion === 'empezar') {
    const input = seccion.querySelector('#nombre-mascota');
    const nombre = input.value.trim();
    if (!nombre) { input.focus(); input.placeholder = '¡Ponle un nombre!'; return; }
    estado.cambiar((d) => {
      Object.assign(d.juego, {
        especie: especieElegida,
        nombreMascota: nombre,
        inicio: hoy(d.ajustes.horaCorte),
        etapaVista: 0,
        nivelVisto: 1,
      });
    });
  }

  if (accion === 'renombrar') {
    const nombre = await pedirTexto({ titulo: 'Nuevo nombre', valor: estado.obtener().juego.nombreMascota, maximo: 16 });
    if (nombre) estado.cambiar((d) => { d.juego.nombreMascota = nombre; });
  }

  if (accion === 'vacaciones') {
    const activar = ev.target.checked;
    if (!activar) {
      const ok = await confirmar({ titulo: '¿Terminar las vacaciones?', mensaje: 'Desde hoy, los hábitos que no cumplas volverán a quitarle vida.', textoSi: 'Terminar' });
      if (!ok) { ev.target.checked = true; return; }
    }
    alternarVacaciones(activar);
  }
}

function alternarVacaciones(activar) {
  estado.cambiar((d) => {
    const claveHoy = hoy(d.ajustes.horaCorte);
    const lista = d.juego.vacaciones;
    const activas = lista.find((v) => v.desde <= claveHoy && (!v.hasta || v.hasta >= claveHoy));
    if (activar && !activas) {
      lista.push({ desde: claveHoy, hasta: null });
    } else if (!activar && activas) {
      // Si empezaron hoy, se borran; si no, terminan ayer (hoy ya cuenta normal).
      if (activas.desde === claveHoy) lista.splice(lista.indexOf(activas), 1);
      else activas.hasta = sumarDias(claveHoy, -1);
    }
  });
}
