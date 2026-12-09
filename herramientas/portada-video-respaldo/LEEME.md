# Portada de video (respaldo)

La portada en que el scroll avanzaba el video cuadro por cuadro y abría la caja. Se reemplazó el 4 de diciembre de 2026
por la portada cinematográfica 2.5D (foto por capas, `portada.js` y `portada.css` en la raíz).

Para volver a ella:
1. Copia `portada.js` y `portada.css` a la raíz y `media/*` a `media/`.
2. En `index.html`, cambia la `<section class="hero">` por el contenido de `portada.html`.
3. En `herramientas/empaquetar.mjs`, regresa `media/portada.mp4` a la lista `deben`.
4. Las pruebas de la portada de video están en `calidad-con-portada-video.mjs` (casos "Portada"): cópialas de vuelta a `herramientas/pruebas/calidad.mjs`.
Se prueba con `npx serve .` (acepta rangos de bytes); con `python -m http.server` el video no avanza con el scroll.
