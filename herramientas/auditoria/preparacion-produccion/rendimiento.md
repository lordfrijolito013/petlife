# Rendimiento y navegación: mediciones comparables

Fecha: 7 de diciembre de 2026, de 23:50 a 24:10 aproximadamente, hora de Hermosillo.

Condiciones:
- Mismo equipo, con Chrome sin interfaz y un perfil nuevo en cada carga.
- 1440 × 900 px.
- Servidor local con los encabezados de producción.
- Para el LCP, las mismas condiciones que `calidad.mjs`: caché desactivada y red simulada de 16 Mb/s con 70 ms de latencia.
- La red simulada se suma a la conexión real de este equipo para lo que viene de internet (Google Fonts y jsDelivr). Esa conexión mostró cortes intermitentes durante toda la jornada.

Scripts y salidas en [mediciones/](mediciones/).

## LCP de la portada a 1440 px

**Medición 1** (`lcp-y-planes.out`), 10 cargas: 4304, 1368, 1316, 5480, 1336, 6016, 1268, 5396, 1296 y 4572 ms.

**Medición 2** (`lcp.out`), 10 cargas, registrando el elemento LCP y los recursos:

| Carga | Candidatos de LCP (ms y elemento) | Llegada de la hoja de Google Fonts (ms) |
|---|---|---|
| 1 | 1360 logo → 2692 H1 | 2621 |
| 2 | 1308 logo → 4612 H1 | 4539 |
| 3 | 1304 logo → 6456 H1 | 6362 |
| 4 | 1300 logo → 6152 H1 | 6075 |
| 5 | 1312 logo | no llegó en 6 s |
| 6 | 1344 logo → 5912 H1 | 5854 |
| 7 | 1956 logo | no llegó en 6 s |
| 8 | 1292 enlace → 1340 logo | no llegó en 6 s |
| 9 | 1340 logo | no llegó en 6 s |
| 10 | 1324 logo | no llegó en 6 s |

**Conclusión.** La variación no viene de la portada 2.5D.
- El primer LCP siempre es el logo, a unos 1.3 s.
- Cuando llega la hoja de estilos de Google Fonts, el `H1` se vuelve a pintar con la fuente web y pasa a ser el LCP. En cada carga, ese momento coincide con la llegada de la hoja, con 58 a 94 ms de diferencia.
- Esa hoja llegó entre 2.6 y 6.4 s, o no llegó dentro de la ventana de medición.

Por eso la suite vio un LCP de 1884 ms en una corrida y de 6636 ms en otra.

- **Lo que no se cambió:** la portada, por instrucción y porque no es la causa.
- **Recomendación** (no implementada; es una decisión de diseño y de privacidad): servir las fuentes desde el propio sitio con `preload`. Quita la dependencia de un tercero, evita mandar la IP de cada visitante a Google y estabiliza el LCP.
- **Pendiente:** Lighthouse en la vista previa de Netlify y en un celular real.

## `#planes` en y=-132

La falla apareció una sola vez, en la corrida de las 78 fallas. Esa corrida tuvo 20 servidores huérfanos y un servidor que dejó de responder; ver `../suite-local-post-supabase-js.md`.

| Medición | Resultado |
|---|---|
| 10 cargas, recorriendo el menú de escritorio como `navegacion.mjs` y registrando los cambios de diseño (`layout-shift`) | 10 de 10 en y=0; 1.5 s después, igual; ningún cambio de diseño durante el desplazamiento |
| Fuentes bloqueadas, normales y llegando a media animación (3 veces) | Alto de la página igual (16 215 px); `#planes` en y=0 las 3 veces |
| Corridas completas de la suite desde entonces (6) y la prueba de humo (2 × 2 anchos) | Aprobada siempre |

**Conclusión: no hay evidencia de un defecto del sitio**, y la hipótesis de las fuentes quedó descartada.

**Una observación sin explicar:** el alto de la página varió entre cargas sin desplazamiento (16 041 o 16 215 px). No mueve `#planes` después del clic, pero queda anotado por si vuelve a aparecer la falla.

**Clasificación:** intermitente del entorno de prueba; sin verificar la causa exacta.
