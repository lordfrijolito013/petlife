# PetLife · Supabase y recálculo de suscripciones (entrega A: diagnóstico y diseño · entrega B al final: implementación y resultados)

6 de diciembre de 2026. Entrega A, solo análisis y diseño (en ese momento): **no se modificó código ni se crearon migraciones.**
Base: lectura de `nucleo.js`, `datos.js`, `mi-petlife.js`, `tienda.js`, `supabase/esquema.sql` y `supabase/semilla.sql`,
y cálculos con el `nucleo.js` actual en Node. **No hay un proyecto de Supabase conectado** (`petlife-config.js` está vacío)
ni Postgres instalado en este equipo: nada de lo que dice "servidor" se ha ejecutado contra una base real.

## Fase 1 · Diagnóstico

### Arquitectura actual
- **Modo local** (el que está publicado): `nucleo.js` calcula todo y guarda en `localStorage`.
  Desde la entrega anterior, `alinear()` recotiza la suscripción cuando cambia su perro.
- **Modo Supabase** (ya preparado, sin conectar):
  - supabase-js con la clave anon; `N.remoto` es verdadero si `petlife-config.js` tiene URL y clave.
  - Las mascotas se guardan con `upsert` directo a `pets`, permitido por RLS.
  - Pedidos y suscripciones solo se crean y cambian con funciones SQL `security definer`
    (`crear_pedido`, `cambiar_suscripcion`).
  - **Ya existe una copia de las reglas en el servidor**: `porcion_g()` y `cotizar_caja()`, que leen precios de
    `products` y parámetros de `ajustes`.
- **No hay Edge Functions.** `netlify/functions/asistente.mjs` es el asistente de IA, que está apagado y no tiene relación con esto.

### Reglas de negocio vigentes (las mismas en JS y SQL; no se inventa ninguna)

| Regla | `nucleo.js` | `esquema.sql` | Datos |
|---|---|---|---|
| Porción (g/día) | `porcion(kg, meses, act)` = máx(25, redondeo a 5 de 214 × (kg/12.4)^0.75 × act × 1.3 si < 4 meses) | `porcion_g()`, idéntica | act: baja 0.85, media 0.93, alta 1 |
| Alimento | por tamaño y edad: adulto desde `hastaMeses` (12) | por etapa, sin mirar el tamaño | Instinct cachorro o adulto, 9.07 kg |
| Alimento por caja | **siempre 1 bulto** | igual | — |
| Frecuencia (días) | piso(kg del bulto × 1000 / g), limitado a 14–120 | igual, con `ajustes` | `frecuenciaMin` 14, `frecuenciaMax` 120 |
| Precio por caja | (costo del alimento + envío 353 + [Compañía] 287 × días/30) × 1.25 ÷ (1 − 0.0335), redondeado | igual | costo: el de revendedor o el precio − 25 % |
| Kit (Compañía) | suma de Petco × 0.75 × factor, solo en la primera caja | igual | — |
| Consumibles entregados | máx(1, redondeo de porMes × días/30) por producto | **no se calcula** | — |

Números de `datos.js`, copiados a `semilla.sql` por `generar-semilla.js`: hoy coinciden.

### Cómo se guardan y se relacionan

| Dato | Local | Supabase |
|---|---|---|
| Mascotas | `petlife-mascotas` (id local; `remotoId` si se subió) | `pets` (RLS: solo las suyas, lectura y escritura) |
| Suscripción | `petlife-suscripcion`, con `mascotaId` y `perroDatos` | `subscriptions`; el cliente solo lee. `perro` jsonb con lo que se usó para cotizar |
| Relación | por `mascotaId` (o por nombre en suscripciones viejas) | **`pet_id` existe, pero `crear_pedido` nunca lo llena** |
| Pedidos | `petlife-historial` | `orders` + `order_items` con `precio_unitario` guardado: un pedido no cambia aunque cambie el perro |

Dependen de `localStorage`: todo `nucleo.js` (`leer`/`guardar`), el configurador, el carrito, la sesión local y la copia
local de lo que viene de la nube (`sincronizar()`).

### Hallazgos

| # | Hallazgo | Evidencia | Riesgo |
|---|---|---|---|
| S1 | **Con Supabase, editar el perro no recotiza**: el cliente solo marca `perroCambio`. | `nucleo.js` `alinear()` | La suscripción cobra por un perro que ya no existe |
| S2 | **`subscriptions.pet_id` nunca se llena**; la suscripción no sabe cuál es su perro. | `crear_pedido` | No se puede recotizar "la suscripción de esta mascota" |
| S3 | **La edad (`meses`) y el peso de la cotización los manda el navegador** en `crear_pedido`. El precio sí lo calcula el servidor. | `p_items[].perro` | Alguien puede pedir con un peso inventado y obtener otra frecuencia; deberían salir de `pets` |
| S4 | En modo remoto, `guardarMascota` escribe primero en el navegador y después en la nube. | `nucleo.js` | Si la nube rechaza el cambio, el navegador ya lo muestra como guardado |
| S5 | Sin control de concurrencia en `pets`: dos ediciones a la vez, gana la última sin aviso. | `upsert` | Pérdida silenciosa de un cambio |
| S6 | El alimento se elige distinto: JS por tamaño, SQL por etapa (`order by id limit 1`). | — | Hoy da lo mismo (los dos tamaños usan los mismos productos); dejará de dar lo mismo si se agrega un alimento por tamaño |
| S7 | La edad se calcula por mes con la fecha del navegador (hora local); en el servidor sería en UTC. | — | El día 1 de cada mes, después de las 17:00 en Hermosillo, la edad cambia un mes antes: puede mover la porción (< 4 meses) o pasar a alimento de adulto |
| S8 | **Regla incompleta, perro grande**: el sitio acepta hasta 60 kg; a 60 kg y muy activo come 700 g al día y el bulto dura 13.0 días, pero la caja sale cada 14 (mínimo). | Cálculo con `nucleo.js` | Un día sin alimento en cada caja |
| S9 | **Regla incompleta, perro muy chico**: a 1.5 kg come 35 g al día y el bulto dura 259 días, pero la caja sale cada 120 (máximo). | Cálculo con `nucleo.js` | Se acumulan bultos, y se cobran |
| S10 | **El precio y lo entregado no usan la misma cuenta**: el precio suma 287 × días/30 de consumibles; lo entregado redondea piezas (mínimo 1). | `cotizar` | A 120 días se entregan 8 jerky, 4 sprays y 4 cajas de bolsas; ¿cuál manda? |
| S11 | `cambiar_suscripcion('cambiar')` cotiza con el `perro` guardado al contratar, no con el perro actual. | `esquema.sql` | Cambiar de plan reintroduce datos viejos |

**S8, S9 y S10 son reglas comerciales sin definir: no se resuelven sin una decisión del equipo** (ver "Decisiones").

## Fase 2 · Arquitectura propuesta

**Fuente de verdad:**
- *Números*: `datos.js`, que pasa a `products` y `ajustes` con `generar-semilla.js`.
- *Fórmulas*: dos implementaciones a propósito. `nucleo.js` (modo local y vista previa) y SQL (`porcion_g`, `cotizar_caja`),
  que **manda** en modo Supabase. No se pueden unir: el modo local funciona sin servidor y el servidor no puede confiar en el navegador.
  Se protegen con una **prueba de paridad** que compara las dos salidas en una cuadrícula de pesos, edades, actividades y planes.

**Recomendación: función SQL transaccional (RPC) en lugar de una Edge Function.**

| | RPC `security definer` (recomendada) | Edge Function |
|---|---|---|
| Transacción | Toda la función es una transacción: o se guarda todo o nada | Necesita llamar de todos modos a una función SQL para ser atómica |
| Seguridad | `auth.uid()` dentro de la base; sin `service_role` | Valida el JWT y suele usar `service_role` en el servidor |
| Consistencia | Usa `cotizar_caja()`, que ya existe | Copiaría la regla una tercera vez (en TypeScript/Deno) |
| Despliegue | Un archivo `.sql` en el SQL Editor | Supabase CLI + Deno + despliegue aparte |
| Patrón del proyecto | Igual que `crear_pedido` y `cambiar_suscripcion` | Nuevo |

Una Edge Function solo se justificaría si el recálculo tuviera que llamar a un servicio externo, como la pasarela o un correo. Hoy no es el caso.

**Flujo propuesto en modo Supabase:**
1. Mi PetLife llama `rpc('guardar_mascota', { p_id, p_datos, p_version })`, donde `p_version` es el `actualizado` que leyó.
2. En una transacción, la función:
   1. Verifica la sesión.
   2. Bloquea la mascota (`for update`) y comprueba que es suya.
   3. Rechaza si `p_version` no coincide (`conflicto`).
   4. Valida los campos.
   5. Guarda la mascota.
   6. Si cambió peso, nacimiento, actividad o tamaño, y hay una suscripción viva con ese `pet_id`, la bloquea y la recotiza con
      `cotizar_caja()`, calculando la edad en el servidor en hora de Hermosillo.
   7. Guarda el antes y el después en `subscription_changes`.
   8. Devuelve la mascota y la suscripción **confirmadas**.
3. El navegador actualiza su copia local **solo con lo que devolvió el servidor**. Si hay error, no toca nada y ofrece reintentar.

**Lo que se queda igual en modo local:** cálculo en el navegador, `alinear()` y `localStorage`. No necesita conexión.

## Fase 3 · Base de datos (migración aditiva 2.2, sin borrar nada)

**Ya existe y se conserva:** `customers`, `pets`, `products`, `plans`, `ajustes`, `orders`, `order_items`, `subscriptions` y RLS en todas.

| Cambio | Por qué |
|---|---|
| `subscriptions`: + `porcion_g int`, + `alimento_id text references products`, + `actualizado timestamptz` | Guardan lo que el servidor confirmó y cobró. Se pueden volver a calcular, pero sirven para explicar el cobro si mañana cambian las reglas o los precios (redundancia justificada) |
| `crear_pedido`: recibe `pet_id`, valida que sea suyo y **toma peso, edad, actividad y tamaño de `pets`**, no del navegador | S2 y S3 |
| Nueva `subscription_changes` (`id`, `subscription_id`, `customer_id`, `creado`, `motivo`, `antes jsonb`, `despues jsonb`) | Explicar cuándo y por qué cambió la caja. RLS: el cliente solo lee las suyas; solo la escriben las funciones |
| Nueva función `guardar_mascota(p_id, p_datos, p_version)` | Única vía para crear o editar una mascota (S1, S4, S5) |
| Nueva función interna `recotizar_suscripcion(p_sub)` (sin `grant` a clientes) | La usan `guardar_mascota` y `cambiar_suscripcion` (S11) |
| `pets`: quitar a `authenticated` el permiso directo de `insert`/`update`; queda `select` y `delete` | Así nadie se salta el recálculo editando la tabla. El historial de cambios de la mascota lo escribe la función |
| Índice `subscriptions (pet_id)` | Buscar la suscripción del perro |

**RLS después del cambio:**
- *Mascotas*: leer y borrar las suyas; crear y editar solo con la función.
- *Suscripciones* y *cambios*: solo lectura de las suyas.
- *Precios y resultados*: nunca escribibles por el cliente.
- *`service_role`*: no se usa ni en el navegador ni en funciones.

## Decisiones que necesito antes de implementar

1. **Recálculo en SQL (RPC) en lugar de una Edge Function.** Cambia lo que sugiere el prompt (ver la tabla de la fase 2).
2. **¿El precio nuevo se aplica solo o se pide aceptación?** Hoy, en modo local, se aplica desde la siguiente caja con aviso.
   Con cobros reales conviene avisar antes del cobro; el sitio ya promete "te avisamos al menos 5 días antes de cada cobro".
3. **Reglas S8, S9 y S10** (no las invento):
   - Perro que se acaba el bulto en menos de 14 días: ¿2 bultos por caja, o un peso máximo?
   - Perro que tarda más de 120 días en acabarlo: ¿se acepta, o hay otro límite?
   - Consumibles: ¿manda el precio continuo o las piezas redondeadas?
4. **Pruebas del SQL sin Supabase:** usar PGlite (Postgres compilado a WebAssembly, se descarga solo para las pruebas con
   `npx`; no va en el sitio) para ejecutar la migración, RLS simulada y la paridad JS = SQL. Sin esto, las pruebas del servidor
   quedan NO VERIFICADAS.

## Archivos que cambiarían en la entrega B

| Archivo | Cambio |
|---|---|
| `supabase/migracion-2.2.sql` (nuevo) y `supabase/esquema.sql` | Lo de la fase 3 |
| `nucleo.js` | `guardarMascota` en modo remoto: primero el servidor y después el navegador, con conflicto y reintento. `crear_pedido` con `pet_id`. `sincronizar` lee los campos nuevos |
| `mi-petlife.js` / `.css` | Estado "Guardando…", error con "Reintentar" que conserva lo escrito, aviso con los valores confirmados |
| `tienda.js` | El plan del carrito lleva el id de la mascota |
| `herramientas/pruebas/integridad.mjs` | Modo Supabase con el simulador que ya usa `cuentas.mjs`: éxito, rechazo, error 500 y conflicto (verifica la interfaz, no el servidor) |
| `herramientas/pruebas/sql/` (nuevo, si se aprueba PGlite) | Migración, RLS, datos inválidos, paridad y concurrencia simulada |
| `herramientas/auditoria/` | Informe final y capturas |

**Qué se podrá verificar y qué no:**

| Prueba del prompt | Sin Supabase ni PGlite | Con PGlite | Solo con Supabase real |
|---|---|---|---|
| 1 Peso → porción, frecuencia y precio | interfaz con simulador | función SQL | extremo a extremo |
| 2 Otro usuario | — | RLS y función con `auth.uid()` simulado | Auth real |
| 3 Datos inválidos | interfaz | función SQL | — |
| 4 Error de servidor | interfaz con simulador | — | — |
| 5 Paridad local = servidor | — | sí | — |
| 6 Concurrencia | — | conflicto de versión (una conexión) | dos sesiones reales |
| 7 Cerrar y volver a entrar | — | — | sí |

---

# Entrega B · Implementación y resultados

6 de diciembre de 2026. Decisiones aprobadas: **1** recálculo en SQL (RPC); **2** la persona debe aceptar el cambio;
**3** S8 peso máximo (38 kg) y S10 consumibles por piezas redondeadas; **4** PGlite para probar el SQL.
S9 (más de 120 días entre cajas) no se respondió: **sigue como estaba** (la frecuencia se limita a 120 días) y queda PENDIENTE.

**Sigue sin haber un proyecto Supabase conectado.** El SQL se ejecutó en PGlite 0.6.1 (PostgreSQL 19 compilado a WebAssembly),
que es Postgres real pero no es Supabase: Auth y la API (PostgREST) se imitaron, y hay una sola conexión.
Por eso nada de esto se declara "integración completa".

## Qué se hizo, por módulo

| Módulo | Archivos | Qué cambia |
|---|---|---|
| A · Reglas | `datos.js`, `nucleo.js`, `supabase/semilla.sql`, `supabase/generar-semilla.js` | Peso máximo 38 kg (se deriva de una bolsa por caja y 14 días mínimo: cachorro muy activo de 38.2 kg). Consumibles por piezas redondeadas, iguales en JS y SQL. Ejemplo: Compañía para un perro de 9 kg pasa de $3,793 a $3,818 |
| B · Propuesta local | `nucleo.js`, `mi-petlife.js/.css` | Cambiar peso, edad, actividad o tamaño deja una propuesta; la suscripción no cambia hasta "Aceptar el cambio" (desde la siguiente caja) o se queda igual con "Mantener la actual" |
| C · Servidor | `supabase/migracion-2.2.sql` (nueva, aditiva, se puede correr dos veces) | `guardar_mascota` (valida, guarda y recotiza en una transacción, con control de versión), `responder_propuesta`, `cotizar_caja` con peso máximo y piezas, `crear_pedido` cotiza con la mascota guardada (`pet_id`), historial `subscription_changes`, y se quita al navegador el permiso de escribir directo en `pets` |
| D · Cliente remoto | `nucleo.js`, `mi-petlife.js` | Con sesión, primero el servidor y después el navegador: si falla, no se guarda nada y el formulario conserva lo escrito con "Reintentar". Conflicto de versión con mensaje. Si los precios cambiaron desde la propuesta, no se aplica y se muestra la nueva |
| E · Pruebas | `herramientas/pruebas/sql/probar.mjs` (área `sql`), `herramientas/pruebas/remoto.mjs` (área `remoto`), `integridad.mjs` | Ver abajo |

## Resultados de las pruebas del prompt

| Prueba | Dónde | Resultado |
|---|---|---|
| 1 Cambio de peso | `sql`, `remoto`, `integridad` | APROBADO. 9 → 15 kg: 155 → 230 g, 58 → 39 días, $3,076 por caja (una bolsa por caja: cambia la frecuencia). Queda como propuesta; al aceptar se aplica; el pedido ya hecho sigue en $3,076 |
| 2 Usuario no autorizado | `sql` | APROBADO en PGlite: otro usuario no ve ni edita la mascota ni la suscripción (RLS y funciones con `auth.uid()`); nadie actualiza `subscriptions` ni `pets` directo ni llama a la función interna de recotizar |
| 3 Datos inválidos | `sql`, `integridad` | APROBADO: peso −1, 39 y "abc", nombre vacío, actividad inexistente, nacimiento futuro, mascota y suscripción inexistentes, cotizar 60 kg. Nada se guarda |
| 4 Error del servidor | `remoto` | APROBADO: con un 500, el formulario conserva lo escrito, dice "No se guardó ningún cambio", la base y el navegador no cambian y "Reintentar" guarda |
| 5 Paridad local = servidor | `sql` | APROBADO: 504 combinaciones (12 pesos × 7 edades × 3 actividades × 2 planes) con la misma porción, frecuencia, precio y kit. La edad en meses usa la hora de Hermosillo en los dos |
| 6 Concurrencia | `sql`, `remoto` | APROBADO el conflicto de versión: la segunda escritura se rechaza y no pisa a la primera; aceptar una propuesta vieja se rechaza. NO VERIFICADO con dos transacciones reales a la vez (PGlite tiene una conexión) |
| 7 Cerrar sesión y volver a entrar | `remoto` | PARCIAL: con el navegador limpio y la misma cuenta, todo se vuelve a leer de la base. El inicio y cierre de sesión con Supabase Auth real: NO VERIFICADO |

Suite completa (`node herramientas/pruebas/correr.mjs`, todas las áreas): **333 aprobadas, 2 parciales, 0 fallidas, 14 no verificadas**. Las 2 parciales son las ya conocidas (encabezados de seguridad de Netlify y tamaño de los módulos). Área `sql`: 12/12; área `remoto`: 20/20, corrida dos veces seguidas.

Capturas (390 y 1440 px) en `herramientas/auditoria/evidencias-supabase/`: suscripción leída de la base, "Guardando…",
aviso con la propuesta, tarjeta de propuesta y error del servidor.

## Clasificación final

| Funcionalidad | Estado |
|---|---|
| Peso máximo 38 kg en configurador, Mis perros y servidor | IMPLEMENTADA Y VERIFICADA |
| Consumibles por piezas redondeadas (JS = SQL) | IMPLEMENTADA Y VERIFICADA |
| Propuesta que la persona acepta o rechaza, en modo local | IMPLEMENTADA Y VERIFICADA |
| Historial de pedidos sin cambios al recotizar | IMPLEMENTADA Y VERIFICADA (local y PGlite) |
| Migración 2.2: funciones, RLS, permisos, historial de cambios | IMPLEMENTADA SIN VERIFICACIÓN REAL (verificada en PGlite, no en Supabase) |
| Mi PetLife con base: servidor primero, error con reintento, conflicto, propuesta vencida | IMPLEMENTADA SIN VERIFICACIÓN REAL (supabase-js real contra el SQL en PGlite, con una API imitada) |
| Dos sesiones simultáneas | PARCIAL (conflicto de versión probado; concurrencia real no) |
| Cerrar sesión y volver a entrar con Supabase Auth | PENDIENTE de un proyecto real |
| S9: más de 120 días entre cajas | PENDIENTE (falta la decisión) |

## Para conectarlo de verdad

1. En el proyecto Supabase: correr `esquema.sql`, `semilla.sql` y `migracion-2.2.sql` (en ese orden).
2. Llenar `petlife-config.js` con la URL y la clave **anon** (nunca `service_role`).
3. Con dos cuentas de prueba, repetir a mano las pruebas 2, 6 (dos pestañas) y 7, y la prueba 1 de punta a punta.

---

# P1.1 · Integración real y validación con Supabase (7 de diciembre de 2026)

Entorno: proyecto **de prueba** `fqduxwefliwqvlutiaij` (sin datos de clientes), con `esquema.sql`, `semilla.sql` y `migracion-2.2.sql` aplicados por el equipo. Se probó con dos cuentas de prueba (A y B). Sus credenciales están en `pruebas.env`, que no se publica ni entra al zip. El sitio se sirvió en local y se abrió en Chrome sin interfaz, a 1440 y 390 px. Comando: `node --env-file=pruebas.env herramientas/pruebas/correr.mjs real`. No se volvió a correr ninguna migración y no se borró ningún dato.

## A · Estado de la integración

- **Conectado y funcionando contra Supabase real:** inicio y cierre de sesión con Supabase Auth, lectura de perros y suscripción, edición del perro con propuesta, aceptar y rechazar, conflicto de versión entre dos sesiones, RLS entre dos cuentas, precio calculado en el servidor.
- **Errores comprobados en el entorno real:** 400 (datos inválidos), 401 (token alterado y llamada sin sesión), 403 y 404 (intentos de la cuenta B), conflicto (dos sesiones a la vez) y sin conexión.
- **Errores comprobados solo con la API imitada (área `remoto`):** 500, tiempo de espera de 20 s y 409 del navegador. No se pueden provocar en el proyecto real sin dañarlo.
- **Fallas que la prueba real destapó y que ya están corregidas:**
  1. Al cerrar sesión, los datos de la cuenta quedaban en el navegador.
  2. Otra cuenta que entraba en el mismo navegador podía ver la suscripción de A.
  3. El aviso de conflicto ofrecía un "Reintentar" que no servía. Ahora ofrece "Cargar los datos nuevos".
  4. No había tiempo de espera. Ahora hay uno de 20 s en las funciones, en Auth y en la carga de supabase-js.
  5. Faltaban mensajes para sesión vencida, permiso denegado y servidor lento.

## B · Resultados

| Tipo | Aprobadas | Fallidas | Parciales | No verificadas |
|---|---|---|---|---|
| Locales (localStorage, sin base) | 271 | 0 | 2 | 10 |
| PGlite (SQL real en Postgres embebido, área `sql`) | 12 | 0 | 0 | 3 |
| Simuladas (supabase-js real contra una API imitada: `remoto`, y Auth imitado: `cuentas`) | 53 | 0 | 0 | 1 |
| **Supabase real (área `real`)** | **24** | **0** | **0** | **0** |

- **Suite por defecto** (`correr.mjs`, sin `real`): 336 aprobadas, 2 parciales, 0 fallidas, 14 no verificadas. Las 2 parciales son las ya conocidas: encabezados de seguridad de Netlify y tamaño de los módulos.
- **No verificadas.** La suite por defecto nunca toca la red, así que sigue marcando como no verificadas "RLS contra una base real", "Recotizar con Supabase real", "Supabase real (Auth, PostgREST…)", "dos sesiones reales" y "cerrar sesión y volver a entrar". Esos puntos quedaron cubiertos por el área `real`.
- **Corrida real.** La última fue el 7/12/2026 a las 7:28 p.m. (hora de Hermosillo), ya con supabase-js servido desde el propio sitio, y aprobó a 1440 y 390 px. Ningún inicio de sesión tuvo que repetirse; en la corrida anterior, todavía con el CDN, se repitieron 3. Hubo 6 cortes de red entre Node y Supabase (ECONNRESET y UND_ERR_CONNECT_TIMEOUT), que se resolvieron repitiendo la lectura. Corridas anteriores fallaron por esos mismos cortes intermitentes y no por la lógica.
- **Registro completo:** [evidencias-supabase-real/registro.md](evidencias-supabase-real/registro.md).
- **Cifras clave de la corrida real:**
  - Luna, 9 kg, plan Esencial: 155 g al día, una caja cada 58 días, $3,076.
  - Al subir a 15 kg queda una propuesta de 230 g cada 39 días. "Mantener" no cambia nada.
  - Con 15 kg y 14 meses: 230 g cada 39 días, $2,930. Al aceptarla aplica desde la siguiente caja, y el pedido ya hecho sigue en $3,076.
  - Plan Compañía: $3,362 (kit $2,031).
  - Las 504 combinaciones de `cotizar_caja` en el servidor coinciden con el sitio.
  - La cuenta B tuvo 16 intentos y todos se rechazaron (400, 404 y 403).
  - El navegador mandó un precio de $1; el servidor lo ignoró y cobró $69 por cada jerky.
  - En las dos sesiones simultáneas, en los dos órdenes, gana una y la otra recibe conflicto.
- **Capturas** en [evidencias-supabase-real/](evidencias-supabase-real/), a 1440 y 390 px: inicio de sesión, Mi PetLife conectado, edición, propuesta, propuesta aceptada, conflicto entre dos sesiones, error del servidor (sin conexión), sesión inválida y recuperación tras iniciar sesión.

## C · Seguridad

- En el frontend solo está la clave **publishable** (equivale a la anon). `service_role` solo aparece en `petlife-config.js` dentro del comentario que prohíbe ponerla.
- `pruebas.env` queda fuera del zip: `empaquetar.mjs` excluye cualquier `.env`. Las pruebas no imprimen correos, contraseñas ni tokens.
- En las capturas, los correos aparecen como `cuenta-a@prueba`, y el registro no contiene correos, contraseñas ni tokens. Esto se revisó.
- **RLS verificada en el entorno real:**
  - Una llamada sin sesión no lee perros ni llama a `guardar_mascota`.
  - B no ve, no edita ni acepta nada de A.
  - A no puede cambiar con PATCH el precio de su suscripción ni su perro.
  - Un token alterado recibe 401 (PGRST301).
- **Precio:** lo calcula el servidor. Se rechazan las cantidades inválidas y los productos desconocidos.
- **Pagos:** no hay pagos reales. El pedido de prueba queda en `pendiente_pago` y no se piden datos de tarjeta.
- **Riesgos que quedan:**
  - Las cuentas de prueba usan contraseñas débiles. Sirven en el proyecto de prueba y no deben repetirse en producción.
  - El proyecto real necesita sus propias reglas de Auth, como confirmar el correo y limitar los intentos.

## D · Archivos modificados y por qué

| Archivo | Cambio |
|---|---|
| `petlife-config.js` | URL y clave publishable del proyecto de prueba |
| `nucleo.js` | Cierre de sesión borra los datos de la cuenta y guarda las fotos aparte; la suscripción no se mezcla entre cuentas; tiempo de espera de 20 s; mensajes para sesión vencida, permiso denegado, servidor lento y sin conexión |
| `mi-petlife.js` | Conflicto: botón "Cargar los datos nuevos" en lugar de "Reintentar"; ante un tiempo de espera no afirma "no se guardó"; "Borrar mis datos" también borra las fotos |
| `herramientas/empaquetar.mjs` | Nunca empaqueta archivos `.env` |
| `vendor/supabase-js-2.45.4.js` (nuevo) | Copia local de supabase-js; `nucleo.js` la carga en lugar del CDN |
| `herramientas/pruebas/supabase-real.mjs` (nuevo) | Área `real`: fases 4 a 8 contra Supabase, con registro y capturas |
| `herramientas/pruebas/esperado.cjs` (nuevo) | Cotización del sitio (`nucleo.js`) para comparar con el servidor |
| `herramientas/pruebas/lib.mjs`, `correr.mjs` | Las demás áreas corren siempre en modo local aunque la config tenga Supabase; `real` solo corre si se pide |
| `herramientas/pruebas/remoto.mjs`, `cuentas.mjs` | Casos 400, 401, 403, 404, 409, 500 y tiempo de espera; inicio de sesión sin respuesta; la carga lenta se simula sobre la copia local |
| `LEEME.md`, `herramientas/contexto-para-chatgpt.md` | Cómo correr el área `real` y estado de la conexión |

No se tocaron la portada 2.5D, las fórmulas comerciales, los pedidos históricos ni el SQL.

## E · Pendientes

1. **Vencimiento natural de la sesión** (1 h): no se probó. Sí se probó un token inválido, que da 401 y muestra el mensaje para volver a entrar.
2. **500 y tiempo de espera en el entorno real:** solo están verificados con la API imitada.
3. ~~supabase-js desde jsDelivr~~ **Resuelto:** ahora el sitio sirve su propia copia en `vendor/supabase-js-2.45.4.js` (el UMD oficial del paquete de npm, sin cambios). Para actualizarlo hay que reemplazar el archivo y la ruta en `nucleo.js`.
4. **S9** (más de 120 días entre cajas): falta la decisión.
5. **Cada corrida de `real` crea un pedido de prueba** de B en el proyecto, en estado `pendiente_pago`.
6. ~~El zip publicado~~ **Rearmado** el 7/12/2026, conectado al proyecto **de prueba**. Antes de usar un proyecto con clientes reales hay que cambiar `petlife-config.js` y volver a empaquetar.
7. **Edge Functions:** no se desplegó ninguna. El diseño usa funciones SQL (RPC).

## Clasificación P1.1

| Funcionalidad | Estado |
|---|---|
| Inicio y cierre de sesión con Supabase Auth (correo y contraseña) | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Aislamiento por RLS entre dos cuentas | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Recálculo: propuesta, rechazar, aceptar, cambio de edad, plan Compañía | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Paridad sitio = servidor (504 combinaciones) | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Pedidos históricos sin cambios al recotizar | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Precio calculado en el servidor | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Concurrencia (dos sesiones, los dos órdenes) | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Persistencia: cerrar sesión, otra cuenta en el mismo navegador, recuperar sin duplicados | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Errores 400, 401, 403, conflicto y sin conexión | IMPLEMENTADA Y VERIFICADA EN SUPABASE REAL |
| Errores 500 y tiempo de espera | IMPLEMENTADA Y VERIFICADA EN ENTORNO LOCAL (API imitada) |
| Vencimiento natural de la sesión | IMPLEMENTADA SIN VERIFICACIÓN REAL (verificado el token inválido) |
| Modo local con localStorage | IMPLEMENTADA Y VERIFICADA EN ENTORNO LOCAL |
| Enlace mágico por correo | IMPLEMENTADA SIN VERIFICACIÓN REAL (no se leyó ningún buzón) |
| S9: más de 120 días entre cajas | PENDIENTE |
