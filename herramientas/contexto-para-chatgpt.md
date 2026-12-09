# Contexto del proyecto PetLife (para redactar prompts para Claude Code)

Usa este contexto para escribir prompts que yo le daré a **Claude Code**, un agente de programación que trabaja dentro de
la carpeta del proyecto: lee el código, lo edita, abre el sitio en Chrome y corre las pruebas. Los prompts deben pedir
cambios concretos y que se puedan comprobar, ajustados a este proyecto tal como es (no a uno genérico).

## Qué es PetLife

- Proyecto académico del TecNM–Instituto Tecnológico de Hermosillo (Mercadotecnia, grupo 5C, equipo 4).
- Plataforma de nutrición personalizada y suscripción de alimento **solo para perros** pequeños y medianos, en Hermosillo, Sonora.
- La persona arma el plan de su perro: nombre, raza, nacimiento, peso, actividad y sensibilidades. Recibe una porción
  estimada, una línea de tiempo de su primer año, una caja con productos reales y dos planes (Esencial y Compañía), cobrados por caja.
- Textos en español de México. Tono cálido y claro, usando el nombre del perro.

## Tecnología (importante para no pedir cosas que no aplican)

- **Sitio estático sin compilación**: HTML, CSS y JavaScript sin framework. Se publica en Netlify.
  **No hay** React, componentes, hooks, rutas, npm build ni TypeScript. No pedir migraciones de tecnología.
- Los datos se guardan en `localStorage`. Supabase es **opcional**: sin `petlife-config.js` lleno el sitio trabaja en "modo local". Hoy `petlife-config.js` apunta a un proyecto **de prueba**; existe un proyecto de **producción** aparte (`petlife-config.produccion.js`), migrado y auditado en solo lectura, todavía sin publicar.
  En ese modo las cuentas viven en el navegador, con contraseña cifrada (PBKDF2).
- Una función de Netlify para un asistente con IA existe, pero está **apagada**.

| Archivo | Qué hace |
|---|---|
| `index.html` + `inicio.js/css` | Página principal: portada, catálogo, configurador, planes, carrito y pago |
| `portada.js/css` | Portada cinematográfica 2.5D: foto por capas generada con IA, parallax con el cursor y tres puntos interactivos |
| `recorrido.js/css` | Configurador "Arma su plan": 10 hojas en 5 etapas (Perfil, Físico, Alimentación, Resultados, Plan) |
| `pasaporte.js` | Pasaporte descargable del perro (imagen PNG) |
| `tienda.js/css` | Carrito y pago en 5 pasos (datos, dirección, entrega, pago, listo) |
| `mi-petlife.html/js/css` | Panel del cliente: Resumen, Mis perros, Suscripción, Pedidos, Alimento, Cuenta y avisos |
| `nucleo.js` | Lógica compartida: porción, precio por caja, mascotas, pedidos, suscripción, sesión, analítica |
| `datos.js` | Productos, precios, planes y razas |
| `base.css` | Estilos y tokens de diseño (radios `--r-xs` a `--r-pill`, sombras `--sombra-1/2`), modo oscuro |
| `confianza.html`, `academico.html` | Páginas de confianza y de entrega académica |
| `herramientas/pruebas/` | Pruebas automáticas en Chrome: `node herramientas/pruebas/correr.mjs [área]` |
| `herramientas/auditoria/` | Auditorías UX/UI anteriores, con hallazgos y estado |
| `herramientas/empaquetar.mjs` | Arma el zip para Netlify |

## Reglas que todo prompt debe respetar

1. **No inventar** marcas, ingredientes, precios, existencias, testimonios, certificaciones, datos de analítica ni resultados de pruebas.
2. **Pagos en modo de desarrollo**: ningún pedido se marca como pagado; nunca pedir ni guardar datos de tarjeta.
3. Ninguna clave secreta en el frontend.
4. **No borrar funcionalidad que ya funciona** ni reemplazarla por simulaciones visuales.
5. **La porción es estimada y el veterinario decide**; el sitio debe decirlo.
6. No reconstruir desde cero: mejorar por módulos y comprobar cada cambio con pruebas y capturas.
7. No declarar 10/10 sin evidencia. Si algo necesita personas reales (pruebas de usabilidad), marcarlo como pendiente.
8. La portada 2.5D ya cumple su objetivo: no tocarla salvo que el prompt lo pida explícitamente.

## Estado actual (diciembre de 2026)

- Unas 280 pruebas automáticas, en computadora y celular (360 a 1440 px). Pasan casi todas.
  Fallan a ratos 2 por la red, y hay 2 avisos conocidos: encabezados de seguridad y tamaño de un archivo.
- Accesibilidad revisada con axe (WCAG 2.1 AA), sin errores en modo claro ni oscuro. Hay foco visible y `prefers-reduced-motion`.
- Ya hecho:
  - Navegación igual en todas las páginas, y menú del celular en dos grupos.
  - Acceso compacto a la cuenta en Mi PetLife.
  - El resumen del configurador lleva a cada pregunta.
  - Escala de radios y sombras.
  - Cuentas locales.

**Última auditoría** (`herramientas/auditoria/auditoria-configurador-mi-petlife.md`). Ya corregido:
- El perro, su suscripción y el configurador se mantienen al día entre sí.
- Aviso al borrar un perro que tiene suscripción.
- Fecha en hora local.
- Peso escrito, de 0.5 a 38 kg (el máximo que permiten las reglas de una bolsa por caja).
- Un solo progreso en el configurador.
- La caja explica con qué datos se calculó la porción.
- Lo opcional de la pregunta 5 va en "Más detalles".
- Al corregir una respuesta, "Listo, volver".
- Formulario de perro en dos grupos.
- Cambiar el peso o la edad de un perro con suscripción deja una *propuesta*: la caja cambia solo si la persona la acepta, desde la siguiente caja.
- Con Supabase: migración `supabase/migracion-2.2.sql` (funciones `guardar_mascota` y `responder_propuesta`; el servidor recotiza, el navegador no fija precios). Probada en PGlite (Postgres en WebAssembly), no en un Supabase real.

Sigue pendiente:
- Hay un proyecto Supabase **de prueba** conectado en `petlife-config.js`, con la migración 2.2; el área de pruebas `real` lo verifica (24/24 el 7 de diciembre de 2026). No es producción. Producción es otro proyecto (`xwdanvbtxykuzrhyhkfj`): `empaquetar.mjs --produccion` arma su zip; `auditar-produccion.mjs`, `inventario-zip.mjs` y `humo.mjs` lo revisan sin escribir. Encabezados de seguridad (CSP, frame-ancestors, Permissions-Policy) en `netlify.toml`; las pruebas corren con ellos. El zip de producción está publicado en `clever-figolla-deaa6d.netlify.app` (8/12/2026; humo 21/0/2, CSP limitada a producción, detección de formularios activa), sin apertura comercial. Pendientes para clientes reales: pasarela de pagos, SMTP propio en Supabase, Redirect URLs, cuenta de prueba controlada, respaldos manuales y publicar en el dominio definitivo `petl1f3.netlify.app` (ver `herramientas/auditoria/preparacion-produccion/pendientes-operativos.md`).
- supabase-js se sirve desde el propio sitio (`vendor/supabase-js-2.45.4.js`), no desde el CDN.
- Suscripciones con más de 120 días entre cajas (perros muy chicos): falta decidir la regla.
- Escala tipográfica (31 tamaños) y puntos de quiebre (14).
- Prueba con personas reales y con lector de pantalla.
- Probar una sesión que expira, cuando haya base de datos.

## Cómo deben ser los prompts que escribas

- En español. Un objetivo principal por prompt, o pocos y bien ordenados por prioridad.
- Nombrar archivos y comportamientos concretos de la tabla de arriba, no componentes imaginarios.
- Decir qué **no** se debe tocar.
- Pedir que se compruebe:
  - correr las pruebas del área (`navegacion`, `catalogo`, `configurador`, `compra`, `responsive`, `calidad`, `cuentas`, `integridad`, `remoto`, `sql`; `real` solo contra el Supabase de prueba);
  - agregar una prueba si el cambio tiene lógica nueva;
  - tomar capturas en celular (390 px) y computadora (1440 px).
- Pedir un informe final honesto: qué se hizo, cómo se comprobó, qué quedó pendiente y por qué.
- Si el trabajo es grande, pedir primero diagnóstico y plan, y después implementación por módulos.
- Evitar pedir "calidad 10/10" o "nivel Awwwards" sin criterios que se puedan medir.
- Mejor criterios observables, por ejemplo: "en 390 px el botón principal se ve sin desplazarse" o "al editar el peso,
  la suscripción muestra la nueva porción o avisa la diferencia".
