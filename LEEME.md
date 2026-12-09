# PetLife 2.0 · sitio web

Sitio estático (Netlify) con base de datos opcional (Supabase). Proyecto académico del TecNM, Instituto Tecnológico de Hermosillo.

## Qué funciona hoy y qué falta

| Parte | Estado | Detalle |
|---|---|---|
| Catálogo | Funciona | Búsqueda, filtros por categoría, marca, precio, etapa (cachorro o adulto) y "sensible a la res" (según la lista de ingredientes publicada; lo que se come sin dato queda fuera), orden, contador, estado vacío, ficha con cantidad, información de etiqueta, envío, relacionados y enlace directo `?producto=id`. 11 productos reales de `datos.js`. |
| Existencias | Honesto, sin inventario | PetLife no tiene almacén: se compra en la tienda indicada y se confirma antes de enviar. No se muestra "en existencia". |
| Configurador "Arma su plan" | Funciona | 5 etapas con nombre (Perfil, Físico, Alimentación, Resultados, Plan), foto opcional, sexo y objetivo opcionales (no cambian la porción; "bajar de peso" u "otra necesidad" remiten al veterinario), preferencias y restricciones con avisos honestos, resumen de la suscripción y "Continuar al pago". |
| Cobro por caja | Funciona | La caja sale cuando al perro se le acaba el bulto y se cobra al salir. Precio = (alimento a precio de revendedor + envío + consumibles de los días que dura) × 1.25 ÷ (1 − 0.0335). Se calcula en `nucleo.js` (`cotizar`) y en el servidor (`cotizar_caja`). Parámetros en `datos.js` → `modelo`. |
| Pedido | Funciona en 5 pasos | Tus datos, Dirección, Entrega, Pago, Listo. Resumen fijo con subtotal, envío, IVA incluido, total, frecuencia de cobro y de entrega. |
| Pagos | **Modo de desarrollo** | No hay pasarela conectada. Todo pedido queda **pendiente de pago** y no se cobra nada. El sitio nunca pide datos de tarjeta. |
| Mi PetLife | Funciona | Resumen, perros (con historial de cambios de cada uno, los últimos 20), suscripción (pausar, reanudar, cancelar, cambiar plan), pedidos, predicción del alimento, cuenta y avisos con consentimiento, borrar datos. |
| Cuentas | Listo para conectar | Sin Supabase: modo local (cada navegador guarda lo suyo, y así se dice en pantalla). Con Supabase: entrada por enlace al correo y datos en la cuenta. |
| Avisos por correo | Preferencias y cola listas; envío pendiente | Empiezan apagados. La tabla `notifications` guarda lo que habría que enviar; falta conectar un proveedor de correo. |
| Asistente con IA | Interfaz lista; apagado | Hoy responde por reglas (y lo dice). Con clave en Netlify, lo que no entienden las reglas va a un modelo de lenguaje. |
| Página de confianza | Funciona | `confianza.html`: quiénes somos, tabla de productos con tienda y fecha (sale de `datos.js`), qué es real hoy (sale de `petlife-config.js`), pagos y datos, envíos, opiniones (ninguna inventada), salud y contacto. |
| Analítica | Funciona | Eventos sin datos personales a `dataLayer` y, con Supabase, a la tabla `events`. Vistas de métricas en el esquema `analitica`. |

## Archivos nuevos o cambiados en la 2.0

- `base.css`: tokens del sistema de diseño (Ivory, Forest Green, Sand, Terracotta, Charcoal) y piezas comunes.
- `petlife-config.js`: configuración **pública** (URL y clave anon de Supabase, interruptor del asistente IA, modo de pagos).
- `nucleo.js`: datos del cliente, sesión, analítica, porción estimada y predicción de consumo. Lo usan todas las páginas.
- `mi-petlife.html`, `mi-petlife.js`, `mi-petlife.css`: el panel del cliente.
- `supabase/esquema.sql`, `supabase/semilla.sql`: base de datos con RLS, funciones y métricas. `supabase/migracion-2.2.sql`: recálculo de suscripciones en el servidor (se corre después de los dos).
- `netlify/functions/asistente.mjs`: puente al modelo de lenguaje (la clave vive en el servidor).
- `confianza.html`, `confianza.js`, `confianza.css`: página de confianza.
- `robots.txt`, `sitemap.xml`, datos estructurados (JSON-LD) en `index.html`.

## Publicar en Netlify

```
node herramientas/empaquetar.mjs               # petlife-netlify.zip, con petlife-config.js (proyecto de prueba)
node herramientas/empaquetar.mjs --produccion  # petlife-netlify-produccion.zip, con petlife-config.produccion.js
```

Crea `petlife-netlify.zip` con solo lo que el sitio necesita (sin pruebas, respaldos, SQL ni notas internas) y con `_redirects` y `_headers` generados desde `netlify.toml`. En Netlify: el sitio → **Deploys** → arrastra el zip al recuadro "Drag and drop". Con este método Netlify no publica funciones: el asistente con IA (apagado) necesitaría publicar desde Git o con la CLI de Netlify.

Si vas a conectar Supabase, llena `petlife-config.js` **antes** de empaquetar; el script avisa si el paquete sale en modo local (sin cuentas).
**Dos proyectos Supabase, siempre separados:** `petlife-config.js` apunta al proyecto **de prueba** (`fqduxwefliwqvlutiaij`), que usan el sitio local y las pruebas; `petlife-config.produccion.js` apunta al de **producción** (`xwdanvbtxykuzrhyhkfj`, con `esquema.sql`, `semilla.sql` y `migracion-2.2.sql` aplicados y verificados el 7/12/2026) y solo lo usa `--produccion`. El empaquetador se niega a armar el paquete de producción con el proyecto de prueba, copia el zip anterior a `herramientas/respaldos-zip/` antes de reemplazarlo y limita la CSP al proyecto del paquete. Antes de publicar: `node herramientas/pruebas/inventario-zip.mjs petlife-netlify-produccion.zip` (revisa el contenido de cada archivo), `node herramientas/pruebas/auditar-produccion.mjs` (solo lectura) y, sobre la vista previa, `node herramientas/pruebas/humo.mjs <url>` (solo lectura). El procedimiento completo, con la reversión, está en `herramientas/auditoria/preparacion-produccion/procedimiento-despliegue-y-reversion.md`. El zip de producción está publicado desde el 8/12/2026 en el sitio de Netlify `clever-figolla-deaa6d.netlify.app` (sin apertura comercial: falta la pasarela de pagos). supabase-js va dentro del sitio (`vendor/supabase-js-2.45.4.js`); para actualizarlo, reemplaza el archivo y la ruta en `nucleo.js`.
## Conectar Supabase (cuentas reales)

1. Crea un proyecto en supabase.com.
2. SQL Editor → pega `supabase/esquema.sql` → Run. Después pega `supabase/semilla.sql` → Run, y al final `supabase/migracion-2.2.sql` → Run. (El esquema está pensado para correrse una vez en un proyecto nuevo; la migración 2.2 se puede correr de nuevo sin dañar nada.)
3. Authentication → URL Configuration: Site URL y Redirect URLs con el dominio donde vive el sitio. La lista recomendada (sitio principal y vistas previas, sin comodines de más) está en `herramientas/auditoria/preparacion-produccion/pendientes-operativos.md`. El dominio definitivo es `https://petl1f3.netlify.app` (decidido el 8/12/2026).
4. Settings → API: copia **Project URL** y la clave **anon public** a `petlife-config.js`. Nunca pongas la clave `service_role` en el sitio.
5. Settings → API → Exposed schemas: deja solo `public` (las métricas viven en `analitica` y no deben salir por la API).
6. Authentication → Sign In / Providers → Email: deja activado **Email** y **Confirm email** (así nadie crea una cuenta con un correo ajeno). La contraseña mínima del sitio es de 8 caracteres; si en Supabase pides más, el sitio muestra su mensaje.
7. Publica en Netlify.

**Cuentas en Mi PetLife.** Con Supabase conectado, Mi PetLife ofrece tres caminos:
- **Crear cuenta** con correo y contraseña: pide aceptar el aviso de privacidad, Supabase manda un correo para confirmar y, al confirmar, se crea su ficha de cliente (disparador `al_registrarse` del esquema).
- **Iniciar sesión** con correo y contraseña.
- **Entrar con un enlace al correo**: sirve también si alguien olvidó su contraseña.

Al iniciar sesión, los perros que la persona guardó en el navegador se suben a su cuenta (sin la foto, que se queda en ese navegador); sus datos, pedidos y suscripción se leen de la cuenta. Sin Supabase conectado también se puede **crear cuenta, iniciar sesión y cerrarla**, pero la cuenta vive solo en ese navegador y la pantalla lo dice: no sirve en otro equipo, no separa los datos entre dos cuentas del mismo navegador y no protege los datos de quien use ese equipo (están en su almacenamiento local). La contraseña no se guarda: se guarda su derivación PBKDF2 con sal. No hay enlace al correo ni recuperación de contraseña; si alguien la olvida, "Borrar mis datos de este navegador" borra también la cuenta. Al conectar Supabase se usan las cuentas reales y estas dejan de usarse. Los correos de Supabase sin servidor SMTP propio tienen un límite de pocos correos por hora: para la presentación basta; para uso real, configura SMTP en Authentication → Emails.

**Migración 2.2 (recálculo de suscripciones).** Con la base conectada, el navegador ya no escribe directo en `pets` ni fija precios: guarda al perro con la función `guardar_mascota`, que en la misma transacción recotiza su suscripción con las reglas del servidor y deja el resultado como *propuesta*. La suscripción solo cambia cuando la persona la acepta en Mi PetLife (`responder_propuesta`), y aplica desde la siguiente caja; los pedidos ya hechos no cambian. Si dos sesiones editan al mismo perro, la segunda recibe un aviso de conflicto en lugar de pisar a la primera. Sin la migración, guardar un perro con sesión iniciada muestra "Falta actualizar la base de datos". Detalle y resultados: `herramientas/auditoria/supabase-recalculo.md`.

**Si tu proyecto ya tenía el esquema** de antes del 2 de diciembre de 2026, no lo vuelvas a correr completo: pega solo las tres líneas `alter table public.pets add column if not exists ...` (sexo, objetivo y cambios) que están justo después de la tabla `pets` en `supabase/esquema.sql`. Mientras no las corras, el sitio guarda al perro sin esos tres datos en la nube.

Si cambian productos, precios o el modelo de cobro (margen, comisión, envío, costos de revendedor): edita `datos.js` y corre `node supabase/generar-semilla.js .` para que el servidor cobre lo mismo que muestra el sitio.

## Activar el asistente con IA

1. Netlify → Site configuration → Environment variables: `ASISTENTE_API_KEY` (clave de la API de Anthropic) y `ASISTENTE_MODELO` (id del modelo, ver docs.claude.com).
2. En `petlife-config.js`, `asistenteIA: true`.
3. Las preguntas que el asistente por reglas no entiende van a `/api/asistente`. La respuesta se marca "generada con IA" y repite que el veterinario decide.

Sin esas variables, la función responde 503 y el sitio sigue con el asistente por reglas.

## Portada (cinematográfica 2.5D)

La portada es una foto por capas, sin video ni modelos 3D: un golden retriever en un campo al amanecer, a la derecha,
y el texto a la izquierda ("Cada perro tiene su propio mundo", el botón al configurador y "Descubrir PetLife").

- **La foto es una imagen generada con IA** (Higgsfield, modelo Nano Banana Pro, 2752×1536), y así lo dice la portada.
  La original está en `herramientas/portada-25d/golden-original.png`; `node herramientas/portada-25d/convertir.mjs`
  saca de ella `media/portada/golden-2400.webp`, `golden-1600.webp`, `golden-movil.webp` (recorte vertical para celular)
  y `golden-og.jpg` (la imagen al compartir en redes).
- Capas: foto, luz del amanecer, un velo del color del fondo para que el texto se lea (en claro y oscuro) y motas de polen
  al frente. Con ratón, la foto y las motas siguen al cursor en sentidos opuestos (parallax); con el scroll, la foto baja
  más despacio. `portada.js` solo calcula `--mx`, `--my` y `--sy`; el movimiento lo hace `portada.css`.
- Tres puntos sobre la foto (nutrición personalizada, alimentación por etapa, entregas programadas) abren su tarjeta.
  Sus coordenadas (`data-x`, `data-y`) están en pixeles de la foto original y se recalculan al cambiar el tamaño.
- Celular y tablet vertical: la foto arriba y el texto abajo, sin seguir el dedo. "Reducir movimiento": sin animaciones.
  Si la foto no carga queda un amanecer en degradado, sin puntos.

La portada de video (la caja que se abría con el scroll) está completa en `herramientas/portada-video-respaldo/`,
con instrucciones para volver a ella en su `LEEME.md`.

La portada 3D anterior quedó guardada completa en `herramientas/portada3d-respaldo/` (su `portada.js`, `portada.css`,
`index.html`, `golden3d.js`, `media/golden.glb` y `media/portada-golden.jpg`) por si se quiere regresar a ella: se copian
esos archivos a la raíz del sitio, cada uno en su lugar.

## Pagos (pendiente)

Para cobrar de verdad hace falta una pasarela (por ejemplo Stripe, Mercado Pago o Conekta) con:
- una función de servidor que cree el cobro con la clave secreta (variables de entorno, nunca en el navegador);
- un webhook que, al confirmarse el pago, cambie `orders.estado` a `pagado` y `subscriptions.pago_confirmado` a `true`;
- `pagos: 'produccion'` en `petlife-config.js` solo cuando lo anterior funcione.

Ninguna parte del sitio marca hoy un pedido como pagado.

## Eventos de analítica

`hero_cta`, `configurador_iniciado`, `configurador_paso`, `configurador_completado`, `producto_visto`, `busqueda_catalogo`, `agregado_carrito`, `checkout_iniciado`, `checkout_paso`, `pedido_registrado`, `suscripcion_creada`, `suscripcion_pausada`, `suscripcion_reanudada`, `suscripcion_cancelada`, `plan_cambiado`, `mascota_guardada`, `sesion_iniciada`.

Ninguno lleva nombre, correo, teléfono ni domicilio. Métricas (en Supabase, SQL Editor): `analitica.conversion`, `analitica.abandono_pedido`, `analitica.ticket_promedio`, `analitica.recompra`, `analitica.retencion_suscripciones`, `analitica.segmentos_crm`. Mientras los pagos estén en desarrollo, el ticket promedio es de pedidos pendientes, no de ventas.

## Avisos (notificaciones)

| Evento | Cuándo | Requiere |
|---|---|---|
| `pedido_registrado` | Al registrar un pedido | Es transaccional (confirma lo que la persona pidió) |
| `aviso_cobro` | 5 días antes de cada cobro | Que la persona lo active |
| `alimento_por_acabar` | En la fecha que calcula "Alimento" | Que la persona lo active |
| `suscripcion_cambiada` | Al pausar, reanudar, cancelar o cambiar plan | Transaccional |
| `novedades` | Como mucho una vez al mes | Consentimiento explícito; el segmento CRM lo marca en `acepta_novedades` |

## Pruebas

Se probaron con un navegador automatizado: catálogo y pedido, configurador en computadora y celular, Mi PetLife de punta a punta, modo nube contra el esquema real en Postgres (tablas, columnas y funciones), RLS (un cliente no ve ni toca lo de otro; un visitante solo ve el catálogo y registra eventos), accesibilidad con axe (WCAG 2.1 AA) en claro y oscuro, desborde horizontal de 360 a 1920 px y la portada (hoy con video).

### Correr las pruebas automáticas

Desde la carpeta del proyecto, con Node 22 o más reciente y Google Chrome instalados (no hay que instalar nada más):

```
node herramientas/pruebas/correr.mjs                 # todas (unos 10 minutos)
node herramientas/pruebas/correr.mjs catalogo compra # solo algunas áreas
```

Áreas: `navegacion`, `catalogo`, `configurador`, `compra` (carrito, pedido y Mi PetLife), `responsive` (6 anchos × 4 páginas) `calidad` (portada, accesibilidad con axe, teclado, rendimiento y revisión de seguridad de los archivos), `cuentas` (crear cuenta, entrar y salir, local y con un Supabase simulado) `integridad` (que el perro del configurador, Mis perros y su suscripción digan lo mismo; fecha local; errores de formulario), `sql` (el SQL de `supabase/` en PGlite, un Postgres real en WebAssembly: seguridad por usuario, datos inválidos, conflictos, propuestas y que el servidor calcule igual que `nucleo.js`) y `remoto` (Mi PetLife con supabase-js hablando con ese mismo SQL a través de un puente que imita la API de Supabase). **Pruebas contra un Supabase real (área `real`).** No corre con las demás: escribe en el proyecto de `petlife-config.js`, que debe ser **de prueba, sin datos de clientes**. Pon dos cuentas de prueba confirmadas en un archivo `pruebas.env` en la raíz (`PL_A_CORREO`, `PL_A_CLAVE`, `PL_B_CORREO`, `PL_B_CLAVE`; el empaquetador nunca lo incluye en el zip) y corre `node --env-file=pruebas.env herramientas/pruebas/correr.mjs real`. Prueba Auth, que una cuenta no vea ni cambie lo de la otra, el recálculo, dos sesiones a la vez, sin conexión, sesión inválida y cerrar sesión; deja el registro y las capturas (con los correos ocultos) en `herramientas/auditoria/evidencias-supabase-real/`. Las demás áreas siempre prueban el sitio en modo local, aunque `petlife-config.js` tenga Supabase. Las áreas `sql` y `remoto` necesitan instalar PGlite una vez: `cd herramientas/pruebas/sql && npm install` (sin él salen NO VERIFICADO; no entra al paquete del sitio). La matriz queda en `herramientas/pruebas/salida/resultados.md`, junto con las capturas. Cada prueba sale APROBADO, PARCIAL (funciona con una limitación comprobada), FALLIDO o NO VERIFICADO (lo que en local no se puede probar, con el motivo). Las pruebas de accesibilidad descargan axe-core de jsDelivr. Si el puerto 8790 está ocupado, la corrida usa otro libre y lo avisa; si el servidor deja de responder, la corrida se detiene con una falla de **Infraestructura** en lugar de fallas en cadena. `node herramientas/pruebas/infraestructura.mjs` comprueba esos mecanismos.
