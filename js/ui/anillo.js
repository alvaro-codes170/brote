// =========================================================
// anillo.js — el anillo que muestra la puntuación (0 a 1)
// =========================================================
// Es un círculo SVG gris con otro círculo de color encima, del que solo
// se dibuja una parte del borde (con stroke-dasharray) según la puntuación.

export function anilloSvg(puntuacion, tamano = 22, grosor = 3.5) {
  const radio = (tamano - grosor) / 2;
  const perimetro = 2 * Math.PI * radio;
  const relleno = Math.max(0, Math.min(1, puntuacion)) * perimetro;
  const centro = tamano / 2;
  return `
    <svg class="anillo" width="${tamano}" height="${tamano}" viewBox="0 0 ${tamano} ${tamano}"
         role="img" aria-label="Puntuación ${Math.round(puntuacion * 100)} %">
      <circle cx="${centro}" cy="${centro}" r="${radio}" fill="none"
              stroke="var(--superficie-alta)" stroke-width="${grosor}"/>
      <circle cx="${centro}" cy="${centro}" r="${radio}" fill="none"
              stroke="var(--color-habito)" stroke-width="${grosor}"
              stroke-dasharray="${relleno} ${perimetro}"
              transform="rotate(-90 ${centro} ${centro})"/>
    </svg>`;
}
