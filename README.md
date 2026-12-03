# Brote 🌱

App personal de hábitos con una mascota pixel art que crece contigo. Inspirada en Loop Habit Tracker.

- Web instalable (PWA) hecha con HTML, CSS y JavaScript, sin frameworks.
- App Android con Capacitor (recordatorios y, más adelante, widgets).
- Los datos se guardan solo en tu dispositivo. Puedes exportarlos e importarlos en JSON.

**Versión web:** <https://alvaro-codes170.github.io/brote/>

## Cómo probarla en el ordenador

1. Abre esta carpeta en VS Code.
2. Haz clic derecho en `index.html` → **Open with Live Server**.
3. Pulsa F12 → icono de móvil para verla con tamaño de teléfono.
4. Menú ⋮ → **Cargar hábitos de ejemplo** para tener datos con los que jugar.

## Comandos

| Comando | Qué hace |
|---|---|
| `npm test` | Ejecuta las pruebas automáticas (fechas, puntuación, estadísticas, juego…). |
| `npm run iconos` | Vuelve a generar los iconos pixel art (web y Android). |
| `npm run android:preparar` | Copia la web al proyecto Android. |
| `npm run android:abrir` | Abre el proyecto en Android Studio. |

Para crear la app Android, sigue [docs/guia-android.md](docs/guia-android.md).

## Estructura

```
index.html, manifest.webmanifest, sw.js   → la página, su ficha de instalación y el modo sin conexión
css/        base (colores y temas) · componentes · pantallas
js/
  app.js              arranque
  plataforma.js       ¿navegador o app Android?
  datos/              almacen.js (el ÚNICO que guarda) · estado.js · modelo.js · ejemplos.js
  logica/             cálculos puros: fechas, frecuencia, cumplimiento, eventos, puntuación, estadísticas
  juego/              config-juego.js (todos los números) · motor.js · apariencia.js · mascota/sprites.js
  ui/                 pantallas y componentes
pruebas/    pruebas automáticas (npm test)
herramientas/  generar-iconos.js · copiar-web.js · galeria-mascota.html (ver todos los dibujos)
android/    proyecto Android generado por Capacitor
docs/       guías
```

## Las fórmulas

- **Puntuación (fuerza del hábito):** explicada en [js/logica/puntuacion.js](js/logica/puntuacion.js).
- **Qué días cuentan:** [js/logica/eventos.js](js/logica/eventos.js).
- **Juego (XP, niveles, vida, desmayo, atributos):** [js/juego/config-juego.js](js/juego/config-juego.js).

## Fases

1. ✅ Lo básico: lista, marcar días, crear/editar/ordenar, puntuación, PWA.
2. ✅ Ficha del hábito con estadísticas y copia de seguridad.
3. ✅ Modo juego: la mascota.
4. 🔧 App Android con Capacitor y recordatorios (código listo; falta compilar con Android Studio).
5. ⏳ Widgets.
