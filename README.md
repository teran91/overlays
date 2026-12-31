# Overlays Live

Primera versión de una aplicación web estática para reunir varias páginas de overlays en una sola salida para OBS.

## Archivos
- `index.html`: panel de administración.
- `overlay.html`: salida transparente para OBS.
- `app.js`: gestión de URLs, activación, orden y transiciones.
- `output.js`: composición de overlays mediante iframes.
- `styles.css`, `output.css`: estilos.

## Publicar en GitHub Pages
1. Sube todos los archivos a la raíz de un repositorio GitHub.
2. En **Settings → Pages**, selecciona **Deploy from a branch**.
3. Selecciona la rama `main` y la carpeta `/ (root)`.
4. Guarda y espera a que GitHub Pages publique la web.

## Uso
1. Abre la dirección publicada y agrega tus URLs.
2. Activa los overlays que quieras mostrar.
3. Abre `overlay.html` desde el botón **Abrir salida OBS**.
4. En OBS agrega una fuente **Navegador** con la URL de `overlay.html`, en 1920 × 1080 o el tamaño de tu escena.

## Importante
- Las páginas externas deben permitir ser mostradas dentro de un iframe. Si el proveedor bloquea `iframe` mediante `X-Frame-Options` o `Content-Security-Policy`, no se podrá incrustar desde esta aplicación.
- Esta versión guarda la configuración en `localStorage` del navegador. Para controlar desde otro dispositivo o desde un navegador/perfil distinto, se necesitará añadir sincronización mediante una base de datos o servicio en tiempo real.
- El fade de salida espera a que termine la transición antes de retirar el iframe.
- Es una primera versión funcional de interfaz; todavía no incorpora usuarios, cuentas ni sincronización en la nube.
