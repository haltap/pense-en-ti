# Pensé en ti

Una libreta compartida para decir «pensé en ti», con un diorama en pixel art, una personita y su perrito autista. HTML, CSS y JavaScript (módulos ES), sin compilación.

Sin configurar Firebase funciona en **modo local**: cada teléfono guarda solo sus notas.

## 1. Crear Firebase

1. En [console.firebase.google.com](https://console.firebase.google.com), **Crear proyecto** (no necesitas Analytics).
2. **Firestore Database → Crear base de datos** → elige la región más cercana → **modo de producción**.
3. **⚙ Configuración del proyecto → Tus apps → Web `</>`** → registra la app (sin Hosting) y copia el objeto `firebaseConfig`.
4. Pega esos valores en [`js/firebase-config.js`](js/firebase-config.js).

## 2. Clave y reglas de seguridad

1. Inventa una clave larga y difícil de adivinar (16 caracteres o más, solo letras, números, `-` o `_`).
2. Abre **Firestore → Reglas**, pega [`firestore.rules`](firestore.rules), cambia `CAMBIA-ESTA-CLAVE` por tu clave y pulsa **Publicar**.
3. No escribas la clave real en ningún archivo del repositorio.

Quien tenga el enlace con la clave puede leer, escribir, reaccionar y despegar notas. Quien no la tenga no puede entrar al tablero. Es un candado sencillo, no un inicio de sesión: no guardes nada delicado.

Con `?key=` las notas viven en `boards/CLAVE/notes`; sin clave, en `notes` (estas reglas dejan esa colección cerrada).

## 3. Publicar en GitHub Pages

1. Crea un repositorio, por ejemplo `pense-en-ti` (con cuenta gratuita debe ser público).
2. Sube **el contenido** de esta carpeta a la raíz, con *Add file → Upload files* o con Git:

```bash
git init
git add .
git commit -m "Pensé en ti"
git branch -M main
git remote add origin https://github.com/TU-USUARIO/pense-en-ti.git
git push -u origin main
```

3. **Settings → Pages → Deploy from a branch** → `main`, carpeta `/ (root)` → **Save**.
4. En un par de minutos: `https://TU-USUARIO.github.io/pense-en-ti/`.

No hace falta `deploy.yml`: no hay nada que compilar.

## 4. Generar el código QR

Tu enlace final es:

```
https://TU-USUARIO.github.io/pense-en-ti/?key=TU-CLAVE
```

1. Ábrelo en **Chrome de escritorio**.
2. Menú ⋮ → **Transmitir, guardar y compartir → Crear código QR** → **Descargar**. El nombre del menú puede variar según la versión.
3. Imprímelo (mínimo 3 × 3 cm) o envíalo, y escanéalo con los dos teléfonos antes de regalarlo.

El QR de Chrome se genera en tu equipo, así que la clave no pasa por una web de terceros.

## Probar en tu computadora

```bash
python -m http.server 5178 --bind 127.0.0.1
```

Abre <http://localhost:5178> (con doble clic en `index.html` no funciona).

## Detalles

- **Ventana:** el momento del día sigue tu hora. El clima es inventado salvo que actives «Usar el clima real», que pide tu ubicación, la redondea y consulta [Open-Meteo](https://open-meteo.com).
- **Perrito:** tócalo. Usa orejeras cuando llueve o hay ruido.
- **Momento raro:** la estrella fugaz y la carta salen en la rotación normal; las notas guardadas entonces se pueden filtrar.
- **Exportar:** el botón de descarga guarda las notas en `.json`.

## Estructura

```
index.html
css/styles.css
js/
  firebase-config.js    tus credenciales
  storage.js            datos: modo local y selección
  storage-firestore.js  tiempo real con Firestore
  main.js               interfaz
  renderer.js           composición por capas
  raster.js             sombreado, contornos y luz
  activities.js         actividades base y batallas de aura
  character.js          el personaje
  dog.js                el perrito
  rooster.js            el gallo punk y su hamaca
  scenes.js             escenas con guion (rutina de aura y momentos tranquilos)
  pixeltext.js          letra pixelada de la escena
  scenery.js            habitación, exterior, baño y cielo
  pixel.js · sprites.js · board.js · weather.js · audio.js · config.js
firestore.rules
```
