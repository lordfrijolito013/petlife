# Golden de la portada

`media/golden.glb` no viene de ningún banco de modelos: lo genera `gen_golden.mjs` desde cero.

> La portada del sitio hoy es una foto 2.5D (ver LEEME.md → Portada). El modelo y `golden3d.js` se guardan en `herramientas/portada3d-respaldo/`; `gen_golden.mjs` sigue escribiendo en `media/golden.glb` por si se regresa a la portada 3D.

- Anatomía con campos de distancia (SDF): cuerpo, cabeza, orejas, cola y trufa, cada parte con su pivote para animarla.
- La superficie se saca con *surface nets*, se suaviza y se simplifica con meshoptimizer.
- Cada vértice lleva el color del pelaje, el largo del pelo, hacia dónde se peina y la oclusión ambiental
  (atributos `COLOR_0`, `_LARGO`, `_PEINE`, `_AO`). El pelo se acorta donde chocaría con otra parte o con el suelo.
- `golden3d.js` (en la raíz del sitio) le pone el pelo por capas en el navegador.

Para regenerarlo (Node 18 o más nuevo):

```
cd herramientas/golden
npm install
npm run golden
```

Tarda alrededor de medio minuto y escribe `media/golden.glb` (unos 730 KB).
