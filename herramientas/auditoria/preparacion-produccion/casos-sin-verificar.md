# Los 14 casos sin verificar de la suite local

La suite local nunca toca la red: se mantienen como "sin verificar" aunque otra herramienta los cubra.

Columna "Cubierto por" (todo del 7 de diciembre de 2026):
- **`real`:** pruebas contra el proyecto Supabase de prueba, 24/24 a las 17:23, 23/24 + 17/17 con la CSP a las 23:38 y 23:44.
- **Auditoría:** auditoría sin sesión del proyecto de producción, 28/28.
- **Humo:** prueba de humo del paquete de producción, 21 aprobadas y 2 sin verificar.

| # | Prueba | Qué intenta verificar | Por qué no se verificó en local | Cubierto por | Impacto si falla | ¿Bloquea? | Cómo verificarlo |
|---|---|---|---|---|---|---|---|
| 1 | Navegación · Enlaces externos | Que los enlaces a Profeco, leyes, fuentes y redes abran | Son sitios de terceros | — | Bajo: una fuente o ley que no abre | No | Revisar a mano o con un verificador de enlaces sobre la vista previa |
| 2 | Navegación · Redirecciones 301 | `/landing`, `/productos`, `/legal`… llevan a su sección | Solo las aplica Netlify | El zip trae `_redirects` (inventario) | Medio: enlaces viejos dan 404 | No | En la vista previa: `curl -I https://<vista-previa>/productos` debe dar 301 a `/?ir=la-caja` |
| 3 | Catálogo · Estados "cargando" y "error" | Mensajes si el catálogo tarda o falla | El catálogo viene en `datos.js`: no hay petición que pueda fallar | — | — | No aplica | — |
| 4 | Catálogo · Selección de presentaciones | Cambiar de presentación | Cada producto tiene una sola presentación | — | — | No aplica | — |
| 5 | Mi PetLife · Datos en cualquier equipo | Que la cuenta y los perros se vean en otro navegador | Sin Supabase no hay datos compartidos | `real`: otro navegador ve los datos, cerrar sesión y volver los recupera sin duplicados | Alto | No (verificado en prueba) | En producción, con la cuenta controlada: `humo.mjs` con `PL_HUMO_*` |
| 6 | Seguridad · RLS contra una base real | Que nadie lea ni cambie datos ajenos | No hay base local | `real`: la cuenta B tuvo 16 intentos y todos se rechazaron. Auditoría: sin sesión, todo negado | Crítico | No: mismo SQL en los dos proyectos | Aislamiento entre dos cuentas en producción: solo con dos cuentas controladas, si el equipo lo autoriza |
| 7 | Pedido · Aviso al equipo (formulario de Netlify) | Que el equipo reciba cada pedido | Solo funciona publicado en Netlify | — | **Alto: el equipo no se entera de un pedido** | **Sí, si se aceptan pedidos** | Activar la detección de formularios. Mandar en la vista previa **un** pedido de prueba marcado como tal, con datos ficticios, y borrarlo después. Requiere autorización |
| 8 | Rendimiento · Tiempos reales | LCP y peso en Netlify y en un celular | Local con red simulada | `rendimiento.md` (mediciones comparables) | Medio | No | Lighthouse móvil sobre la vista previa |
| 9 | Integridad · Sesión expirada | Que el sitio pida volver a entrar sin perder datos | Las cuentas locales no caducan | `real`: un token alterado da 401 y el sitio pide volver a entrar sin fingir que guardó | Medio | No | El vencimiento natural (1 h) no se ha probado. En el proyecto de prueba se puede acortar la duración del JWT y correr `real` |
| 10 | Integridad · Recotizar con Supabase real | Propuesta, aceptar y rechazar contra la base | No hay base local | `real` (fase 6) y paridad de 504 en producción | Alto | No | — |
| 11 | Mi PetLife con base · Supabase real | Auth, PostgREST y RLS en la nube | API imitada en local | `real` | Alto | No | — |
| 12 | PGlite · Dos sesiones reales a la vez | Concurrencia real | PGlite tiene una sola conexión | `real` (fase 7): las dos órdenes; gana una y la otra recibe conflicto | Alto | No | — |
| 13 | PGlite · Cerrar sesión y volver a entrar | Persistencia con Auth real | Requiere Supabase Auth | `real` | Alto | No | — |
| 14 | PGlite · PostgREST y supabase-js | Las funciones por la API HTTP | En PGlite se llaman con SQL | `real` | Alto | No | — |

## Resumen

| Situación | Casos |
|---|---|
| Cubiertos contra Supabase real (proyecto de prueba) | 5, 6, 9 (parcial), 10, 11, 12, 13, 14 |
| No aplican | 3, 4 |
| Necesitan Netlify publicado | 2, 7, 8 |
| Necesitan revisión manual | 1 |
| **Bloquea si se aceptan pedidos** | **7** |
