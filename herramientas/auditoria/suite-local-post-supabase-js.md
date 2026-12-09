# Suite local después de servir supabase-js desde el sitio

Fecha: 7 de diciembre de 2026, de 19:35 a 22:16, hora de Hermosillo. Equipo: Windows 11 con Chrome sin interfaz y Node 24.

El cambio que se valida es `nucleo.js`: ahora carga `vendor/supabase-js-2.45.4.js` en lugar de `cdn.jsdelivr.net/npm/@supabase/supabase-js@2.45.4/+esm`.

Las evidencias están en [evidencias-suite-local/](evidencias-suite-local/):
- `corrida-78-fallas.*`: la corrida original, conservada sin cambios.
- `area-*.json` y `area-*.log`: cada área por separado.
- `completa-1` a `completa-4`: las cuatro corridas completas.

## Veredicto

**El cambio de supabase-js queda validado.**
- Las dos corridas completas finales (3 y 4) son idénticas: **336 aprobadas, 2 parciales, 0 fallidas y 14 sin verificar**, con las mismas 352 pruebas y el mismo estado en cada una.
- No hay fallas reproducibles y no se eliminó ni se desactivó ninguna prueba.
- Las 78 fallas no venían del cambio:
  - 76 vinieron de la infraestructura de pruebas: las pruebas hablaban con un servidor que no era suyo, y ese servidor dejó de responder.
  - 1 fue una carrera de tiempos en una prueba del catálogo.
  - 1 es intermitente y no se volvió a ver.

## 1. Causa de las 78 fallas

| Grupo | Cuántas | Causa | Estado |
|---|---|---|---|
| Desde "Configurador reglas" hasta el final de la corrida | 76 (72 pruebas y 4 áreas interrumpidas) | El servidor local dejó de responder a mitad de la corrida | Corregida en la infraestructura de pruebas |
| Catálogo · "Ficha completa… se cierra con Esc" | 1 | Carrera de tiempos en la prueba: la hoja tarda unos 570 ms en salir y la prueba revisaba a los ~700 ms | Corregida en la prueba |
| Navegación · "Menú de escritorio: #planes quedó en y=-132" | 1 | Intermitente; no se reprodujo en 5 corridas posteriores | Sin verificar la causa |

### Por qué el servidor dejó de responder

1. **Servidores huérfanos.**
   - `lib.mjs` cerraba el servidor con un `taskkill` lanzado sin esperarlo, y `correr.mjs` sale enseguida con `process.exit`. Así `serve` nunca se cerraba.
   - A las 20:50 había **20 servidores `serve` vivos**, el más antiguo de las 16:17. Cada uno era de una corrida anterior.
2. **Las pruebas aceptaban cualquier servidor.**
   - Si el puerto 8790 está ocupado, `serve` arranca en otro puerto sin avisar.
   - `servidor()` solo comprobaba que `localhost:8790` contestara, así que aceptaba a quien estuviera ahí.
   - En la corrida de las 78 fallas, el servidor propio quedó en el puerto 57351 (proceso 28124). Las pruebas hablaban con un proceso de otra corrida.
3. **Ese proceso desapareció a mitad de la corrida.**
   - A las 19:44, el servidor de la siguiente corrida sí obtuvo el 8790, así que el puerto se liberó entre las 19:35 y las 19:44.
   - Desde ese momento, cada navegación terminó en la página de error de Chrome. Esa página tiene un origen opaco: de ahí `SecurityError` al leer `localStorage`, "No existe .selector" y `getBoundingClientRect` de `null`.
   - Las pruebas que siguieron "aprobando", como sin desborde, sin errores de JavaScript y PGlite, son justamente las que no necesitan la página o no la miran.

**No se pudo identificar** qué proceso tenía el 8790 ni por qué terminó: ya no existía cuando se investigó. Hay una hipótesis compatible con la evidencia, pero no demostrada. `matar()` hacía `taskkill /T` sobre el PID de un Chrome que pudo haber terminado ya. Si Windows reutilizó ese PID, el comando cerró otro proceso. Se corrigió de todos modos (punto 4 de la sección 3).

### Evidencia

- **Secuencia de la corrida de las 78 fallas** (`corrida-78-fallas.json`): solo hay 2 fallas aisladas antes de "Configurador reglas". Desde ahí, fallan todas las pruebas que necesitan la página.
- **Lista de procesos a las 20:50.** Los 20 `serve` estaban vivos, todos en puertos al azar (57062, 63476, 54287…). Eso prueba que el 8790 estuvo ocupado desde antes de las 16:17.
- **Reproducción A:** `servidor(8791)`, luego `cerrar()` y `process.exit(0)`. Después, el 8791 seguía escuchando (proceso 34040).
- **Reproducción B:** con un servidor ajeno en el 8792, `servidor(8792)` lo aceptó y la respuesta fue la del ajeno ("soy otro proceso").
- **Árbol de procesos durante una corrida:** node → cmd → npx → cmd → serve, intacto. Un `taskkill /T` síncrono sí lo cierra entero, pero matar solo al proceso padre no basta (el 8793 siguió vivo).

### La segunda corrida colgada (19:44, más de 65 minutos)

Esa corrida no fallaba: se quedó parada en la prueba de la página 404 de `navegacion`.
- Chrome tenía la página cargada (`readyState` complete y origen `http://localhost:8790`).
- Contestaba a DevTools y tomaba capturas.
- La prueba esperaba una respuesta de DevTools que nunca llegó, y `send()` no tenía límite de tiempo.

No se sabe qué comando perdió su respuesta. Ahora una espera así termina como una falla con nombre.

## 2. La carga local de supabase-js

| Comprobación | Resultado |
|---|---|
| `vendor/supabase-js-2.45.4.js` es el UMD oficial del paquete de npm (integridad sha512 verificada por `npm pack`), sin cambios salvo un comentario de origen | Aprobado |
| Se ejecuta con `import()` y deja `self.supabase` (el UMD usa `self`) | Aprobado: lo usan `cuentas` (Auth imitado) y `remoto` (API imitada) con la página real |
| Contra el Supabase real, con la copia local | Aprobado: área `real` 24/24 a las 19:28, con 0 inicios de sesión repetidos (antes 3 con el CDN) |
| La simulación de carga lenta (`cuentas`) intercepta la copia local | Aprobado (`*vendor/supabase-js*`) |
| El proyecto de prueba conserva su configuración | Aprobado: la URL y la clave publishable de `petlife-config.js` no cambiaron; `cotizar_caja` responde y rechaza 60 kg (`peso_invalido`); `pets` sin sesión da 401 (42501). Fue una sola consulta de lectura, sin escribir |

No se volvió a correr el área `real`: ningún cambio de esta tarea la afecta, porque solo se tocó la infraestructura de pruebas local y una prueba del catálogo.

## 3. Archivos modificados

| Archivo | Cambio |
|---|---|
| `herramientas/pruebas/lib.mjs` | 1) Antes de arrancar `serve` comprueba que el puerto esté libre; si no, usa uno libre y lo avisa. 2) Cierra el servidor con `taskkill` síncrono, también al salir del proceso. 3) `vivo()` para saber si el servidor contesta. 4) Mata a Chrome solo si sigue vivo, para no usar un PID reciclado. 5) `send()` con límite de 120 s, y respuesta de error si Chrome cierra la conexión. 6) `ir()` lanza `[infraestructura] no cargó …` si Chrome muestra su página de error |
| `herramientas/pruebas/correr.mjs` | Antes de cada área comprueba el servidor. Si no contesta, registra una falla de Infraestructura, marca el resto como "Área sin correr" (sin verificar) y se detiene |
| `herramientas/pruebas/catalogo.mjs` | La prueba de Esc exige que el velo se apague al instante (prueba que Esc se atendió) y espera hasta 2 s a que la hoja se oculte, en lugar de revisar a los 400 ms. Si Esc no cierra, sigue fallando |
| `herramientas/pruebas/infraestructura.mjs` (nuevo) | Autocomprobación de los mecanismos: puerto ocupado, huérfano al salir, servidor caído y página de error. 6/6 OK. No es un área de la suite |
| `LEEME.md` | Una frase sobre el puerto ocupado, la falla de Infraestructura y la autocomprobación |

No se tocaron la aplicación, la portada 2.5D, la lógica de negocio, `petlife-config.js` ni Supabase. No se cambió ningún comportamiento visual, así que no hacen falta capturas nuevas.

Los reintentos no se usaron para tapar fallas. El único cambio de espera es el de la prueba de Esc: espera una condición (la hoja oculta) con un tope de 2 s y conserva la falla si no se cumple.

## 4. Resultado por área (en el orden pedido, una corrida cada una)

| Área | Aprobadas | Fallidas | Parciales | Sin verificar | Tiempo |
|---|---|---|---|---|---|
| navegacion | 37 | 0 | 0 | 2 | 99 s |
| catalogo (antes del ajuste de la prueba) | 22 | 0 | 0 | 2 | 23 s |
| catalogo (después; 3 corridas) | 22 · 22 · 22 | 0 | 0 | 2 | — |
| configurador | 42 | 0 | 0 | 0 | 83 s |
| compra | 58 | 0 | 0 | 3 | 157 s |
| responsive | 69 | 0 | 0 | 0 | 169 s |
| calidad | 23 | 0 | 2 | 1 | 84 s |
| cuentas | 31 | 0 | 0 | 0 | 74 s |
| integridad | 20 | 0 | 0 | 2 | 130 s |
| remoto | 22 | 0 | 0 | 1 | 111 s |

`sql` (PGlite) solo corre dentro de la suite completa: 12 aprobadas y 3 sin verificar.

## 5. Corridas completas

| Corrida | Archivos de prueba | Aprobadas | Fallidas | Parciales | Sin verificar | Tiempo |
|---|---|---|---|---|---|---|
| Original (19:35) | sin corregir | 168 | 78 | 0 | 7 | — |
| Segunda (19:44) | sin corregir | colgada más de 65 min, detenida | — | — | — | — |
| 1 | infraestructura corregida | 335 | 1 (Esc del catálogo) | 2 | 14 | 917 s |
| 2 | igual que la 1 | 335 | 0 | 3 (+ LCP 6636 ms) | 14 | 956 s |
| **3** | + prueba de Esc ajustada | **336** | **0** | **2** | **14** | 915 s |
| **4** | igual que la 3 | **336** | **0** | **2** | **14** | 916 s |

- **Corridas 3 y 4:** 352 pruebas cada una, con el mismo estado prueba por prueba (0 diferencias). Los nombres de las pruebas son los mismos que en la corrida 1: no se eliminó ninguna.
- **Comparación con antes del cambio:** la suite de las 17:00, todavía con el CDN, dio 336 · 2 · 0 · 14. Es el mismo resultado.
- **Parciales**, las mismas de siempre:
  - Encabezados de seguridad en Netlify: faltan CSP, X-Frame-Options y Permissions-Policy.
  - Tamaño de los módulos.
- **Las 14 sin verificar** son las de siempre. Varias, como RLS real, Auth real, dos sesiones y recálculo con Supabase, sí están cubiertas por el área `real`.

## 6. Fallos reales, intermitentes y sin verificar

| Prueba | Clasificación | Detalle |
|---|---|---|
| Las 76 de la corrida original | No eran fallas del sitio | El servidor no contestaba; en las corridas 1 a 4 aprueban |
| Catálogo · Esc cierra la ficha | Intermitente por la prueba; corregida | Falló 2 de 5 veces con la prueba vieja (original y corrida 1). Medido: 564–597 ms para ocultarse; Esc se atiende al instante. 5 de 5 aprobadas con la prueba nueva |
| Rendimiento · Inicio a 1440 px (LCP) | Intermitente del entorno | LCP 1884 ms en la corrida 1 y 6636 ms en la 2 (parcial), con el mismo peso (223 KB, 21 solicitudes). Depende de la carga de la máquina; el sitio no cambió |
| Navegación · #planes en y=-132 | Intermitente, sin verificar la causa | Solo en la corrida original; aprobó en la de área y en las corridas 1 a 4 |
| Corrida colgada de las 19:44 | Sin verificar la causa | Respuesta de DevTools perdida; ahora tiene límite y nombre |
| Fallos reales reproducibles | Ninguno | — |

## 7. Limitaciones

- La causa de la muerte del proceso que tenía el 8790 no está demostrada: se corrigieron los mecanismos que la hacían posible y dañina.
- La autocomprobación y las cuatro corridas se hicieron en esta misma máquina. Un servidor que se cae en otro equipo ahora se ve como "Infraestructura", pero no se ha visto ocurrir de forma natural después de la corrección.
- El área `real` no se repitió después de estos cambios. La última corrida real (19:28) ya usaba la copia local de supabase-js.
- Las pruebas de rendimiento usan red simulada y dependen de la carga del equipo, como antes.
