# PetLife 2.0 · contexto para Claude Code

Proyecto académico (TecNM–ITH, Mercadotecnia G5C, Equipo 4). Sitio estático para Netlify, sin paso de compilación.

## Estructura
- `index.html` + `inicio.js/css`: una sola página (portada 2.5D, catálogo, "Arma su plan", planes, carrito y pago).
- `portada.js/css`: portada cinematográfica 2.5D (foto por capas `media/portada/*.webp`, generada con IA; parallax con el cursor y tres hotspots). La portada de video está en `herramientas/portada-video-respaldo/`. La portada 3D anterior (golden, `golden3d.js` y `media/golden.glb`) está completa en `herramientas/portada3d-respaldo/`.
- `datos.js`: productos, planes y modelo de cobro por caja. `nucleo.js`: cotización, sesión, analítica, porción estimada.
- `recorrido.js`: configurador "Arma su plan" (`pasaporte.js` dibuja su pasaporte descargable). `tienda.js`: carrito y pedido en 5 pasos. `mi-petlife.*`: panel del cliente.
- `confianza.*`, `academico.html`: páginas de confianza y de entrega académica.
- `supabase/`: esquema con RLS y semilla (opcional). `netlify/functions/asistente.mjs`: puente a IA (apagado).
- `petlife-config.js`: configuración pública (sin claves secretas). Apunta al Supabase **de prueba**; el área de pruebas `real` escribe ahí y se niega a correr contra producción.
- `petlife-config.produccion.js`: la misma configuración para el Supabase **de producción**. Solo la usa `node herramientas/empaquetar.mjs --produccion`; nunca se usa en pruebas que escriban.
- `vendor/supabase-js-2.45.4.js`: copia local de supabase-js (UMD oficial de npm, sin editar).

## Probar en local
Cualquier servidor estático en la carpeta, por ejemplo `npx serve .` y abrir http://localhost:3000.
Por ejemplo `npx serve .` (también lo usan las pruebas automáticas).

## Reglas del proyecto
- No inventar marcas, ingredientes, precios, existencias, testimonios, certificaciones ni datos de analítica.
- Pagos en modo de desarrollo: ningún pedido se marca como pagado; nunca pedir ni guardar datos de tarjeta.
- Ninguna clave secreta en el frontend (solo la anon de Supabase).
- No borrar funcionalidad que ya funciona ni reemplazarla por simulaciones visuales.
- La porción es estimada; el veterinario decide. Textos en español de México.
