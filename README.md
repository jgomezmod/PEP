# PEP · Photo Ephemerides Planner

App web de planificación fotográfica: luna, sol, eclipses, Vía Láctea, meteoros, mapa, buscador de alineaciones, calendario del cielo y calculadoras (profundidad de campo, exposición, campo de visión, timelapse, trazas).

Web app de planificación fotográfica. Esta carpeta se puede publicar tal cual en cualquier hosting HTTPS. Así funciona como app instalable, también sin conexión, y con todas sus funciones: cámara y brújula del visor RA, búsqueda de puntos de interés en OpenStreetMap y altitud del terreno con Open-Meteo.

## Publicarla en GitHub Pages

1. Crea un repositorio, por ejemplo `pep`.
2. Sube todos los archivos de esta carpeta a la raíz del repositorio.
3. Ve a Settings → Pages → Source: rama `main`, carpeta `/ (root)`.
4. En un minuto estará en `https://<tu-usuario>.github.io/pep/`.

## Instalarla en el móvil

Abre esa dirección en Chrome y elige ⋮ → Añadir a pantalla de inicio (o Instalar app). Aparecerá con el icono de PEP y se abrirá a pantalla completa.

## Archivos

- `index.html`, `app.css`, `app.js`: la aplicación.
- `astronomy.browser.min.js`: Astronomy Engine 2.1.19 (MIT), para los cálculos astronómicos.
- `leaflet.js`, `leaflet.css`: Leaflet 1.9.4 (BSD-2), para el mapa.
- `manifest.webmanifest`, `sw.js`, `icon-*.png`: instalación y uso sin conexión.

Al publicar una versión nueva, cambia `CACHE` en `sw.js` para que los móviles la descarguen.
