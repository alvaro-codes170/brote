// =========================================================
// copiar-web.js — copia la web a la carpeta www/ para la app Android
// =========================================================
// Capacitor mete en la app el contenido de UNA carpeta (webDir = "www").
// Nuestra web está en la raíz del proyecto (junto a node_modules, android…),
// así que antes de cada "sync" copiamos aquí solo lo que forma parte de la app.
//
// Uso:  npm run android:preparar   (copia y sincroniza)

import { rmSync, mkdirSync, cpSync } from 'node:fs';

const DESTINO = 'www';
const QUE_COPIAR = ['index.html', 'manifest.webmanifest', 'css', 'js', 'iconos'];

rmSync(DESTINO, { recursive: true, force: true });
mkdirSync(DESTINO);
for (const ruta of QUE_COPIAR) cpSync(ruta, `${DESTINO}/${ruta}`, { recursive: true });
console.log(`Web copiada a ${DESTINO}/ (${QUE_COPIAR.join(', ')})`);
