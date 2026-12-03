# Guía: de la web a la app Android (Fase 4)

Esta guía explica cómo convertir Brote en una app instalable en tu Android, **sin publicarla en Play Store** y usando solo herramientas gratuitas.

## Qué hay ya preparado

- **Capacitor** (la herramienta que "envuelve" la web en una app Android) ya está instalado en el proyecto (`node_modules/`), y la carpeta `android/` ya está creada.
- La app ya sabe si se está ejecutando en el navegador o en Android (`js/plataforma.js`):
  - En Android guarda los datos en el almacenamiento nativo del móvil (`js/datos/almacen.js`).
  - Programa los recordatorios como notificaciones locales (`js/ui/recordatorios.js`).
  - "Exportar copia" abre el menú **Compartir** de Android.

Solo falta lo que únicamente puedes hacer tú en tu ordenador: **instalar Android Studio** y **generar el APK** (el archivo instalable de una app Android).

---

## Paso 1 · Instalar Android Studio (una sola vez)

Android Studio es el programa oficial y gratuito de Google para crear apps Android. Incluye todo lo necesario: el SDK de Android y Java.

1. Entra en <https://developer.android.com/studio> y pulsa **Download Android Studio**.
2. Ejecuta el instalador y deja todas las opciones por defecto.
3. Ábrelo. Aparecerá el asistente **Setup Wizard**:
   - Elige **Standard**.
   - Acepta las licencias (*Accept* en cada una) y pulsa **Finish**.
   - Descargará unos 2–3 GB. Tarda un rato.
4. Cuando veas la pantalla *Welcome to Android Studio*, ya puedes cerrarlo.

## Paso 2 · Preparar y abrir el proyecto Android

Abre la terminal de VS Code en la carpeta del proyecto y ejecuta:

```powershell
npm install
```
Instala Capacitor y sus complementos (lo que aparece en `package.json`). Si ya lo hiciste, no pasa nada por repetirlo.

```powershell
npm run android:preparar
```
Copia la web (`index.html`, `css/`, `js/`, `iconos/`) a la carpeta `www/` y de ahí al proyecto Android. **Repítelo cada vez que cambies algo de la web.**

```powershell
npm run android:abrir
```
Abre el proyecto en Android Studio. Si da un error porque no encuentra Android Studio, ábrelo tú a mano: **File → Open** y elige la carpeta `android` de este proyecto.

La primera vez, Android Studio descargará más piezas ("Gradle sync"). Espera a que termine la barra de progreso de abajo.

## Paso 3 · Generar el APK

1. En Android Studio: menú **Build → Generate App Bundles or APKs → Generate APKs**.
2. Cuando termine, aparece un aviso abajo a la derecha. Pulsa **locate**: se abre la carpeta con el archivo `app-debug.apk`. La ruta es:
   `android/app/build/outputs/apk/debug/app-debug.apk`

Es un APK de **depuración** (*debug*). Para uso personal es perfecto.

## Paso 4 · Instalarlo en tu móvil

**Opción A: pasando el archivo (la más sencilla)**
1. Copia `app-debug.apk` al móvil (cable USB, Google Drive, correo…).
2. En el móvil, ábrelo desde la app *Archivos*.
3. Android avisará de que no permite instalar apps de origen desconocido. Pulsa **Ajustes**, activa **Permitir de esta fuente**, vuelve y pulsa **Instalar**.
4. Si aparece Google Play Protect, pulsa **Instalar de todas formas**. Es normal: la app no viene de Play Store.

**Opción B: con cable y el botón ▶ de Android Studio (cómoda para ir probando cambios)**
1. En el móvil: **Ajustes → Información del teléfono** y toca 7 veces **Número de compilación**. Se activan las *Opciones de desarrollador*.
2. En **Ajustes → Sistema → Opciones de desarrollador**, activa **Depuración USB**.
3. Conecta el móvil al PC con el cable y acepta el aviso "¿Permitir depuración USB?".
4. En Android Studio, elige tu móvil en la lista de dispositivos (arriba) y pulsa ▶ **Run**.

## Paso 5 · Pasar tus datos de la web a la app

La web y la app guardan los datos en sitios distintos. Para pasarlos:

1. En la **web** (Live Server o <https://alvaro-codes170.github.io/brote/>): menú ⋮ → **Exportar copia de seguridad**. Se descarga `brote-copia-AAAA-MM-DD.json`.
2. Pasa ese archivo al móvil (Drive, cable, correo…).
3. En la **app**: menú ⋮ → **Importar copia de seguridad** → elige el archivo → **Restaurar**.

Se copia todo: hábitos, historial, ajustes y tu mascota.

## Paso 6 · Que los recordatorios lleguen a su hora

1. La primera vez que actives un recordatorio, la app pedirá permiso para mostrar notificaciones: pulsa **Permitir**.
2. Muchos móviles (Xiaomi, Samsung, Huawei…) cierran las apps en segundo plano para ahorrar batería. Para que los avisos lleguen: **Ajustes → Aplicaciones → Brote → Batería → Sin restricciones**.

## Cuando cambies el código

1. `npm run android:preparar`
2. En Android Studio: ▶ **Run** (con cable), o vuelve a generar el APK e instálalo encima. Tus datos se conservan.

> **Importante:** el APK de depuración va firmado con una clave que Android Studio crea en tu PC. Para instalar una versión nueva *encima* de la anterior sin perder datos, genérala siempre desde el mismo ordenador. Si cambias de PC, exporta antes una copia de seguridad.

## Si algo falla

| Problema | Solución |
|---|---|
| `npm run android:abrir` no encuentra Android Studio | Ábrelo a mano: **File → Open** → carpeta `android`. |
| Gradle se queja de la versión de Java | **File → Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK**: elige *jbr-21* (el Java que trae Android Studio). |
| La app se ve en blanco | Ejecuta `npm run android:preparar` antes de compilar. |
| No llegan las notificaciones | Revisa el permiso de notificaciones y la batería "Sin restricciones" (paso 6). |
