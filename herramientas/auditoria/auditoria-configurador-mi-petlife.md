# PetLife · Auditoría del configurador y Mi PetLife (fase 1)

6 de diciembre de 2026. Esta fase es solo diagnóstico: no se modificó ningún archivo del sitio.
Base: lectura del código (`recorrido.js`, `mi-petlife.js`, `nucleo.js`, `tienda.js`, `datos.js`) y un recorrido en Chrome
con datos de prueba (`salida/` y el script de verificación). Cada hallazgo marcado **[Chrome]** se reprodujo en el navegador;
**[código]** sale de leer el código. No hay datos de personas reales.

## 1.1 Inspección técnica

**Arquitectura.** Sitio estático sin compilación: JavaScript sin framework, cada módulo es una función autoejecutable.
No hay rutas, hooks ni componentes en el sentido de React; Mi PetLife usa el `#hash` para mostrar cada sección.
No se recomienda cambiar de tecnología: el sitio funciona, tiene 270+ pruebas y no hay un problema que lo exija.

| Pieza | Archivo | Papel |
|---|---|---|
| Configurador | `recorrido.js` / `recorrido.css` | 10 hojas en 5 etapas; estado en `localStorage['petlife-recorrido']` |
| Pasaporte | `pasaporte.js` | Dibuja la imagen descargable |
| Mi PetLife | `mi-petlife.html/js/css` | 6 secciones; lee y escribe con `nucleo.js` |
| Núcleo | `nucleo.js` | Porción, cotización, mascotas, pedidos, suscripción, sesión (local con PBKDF2 o Supabase), analítica |
| Tienda | `tienda.js` | Carrito, pago en 5 pasos; crea el pedido y la suscripción |
| Datos | `datos.js` | Productos, planes, razas, sexos, objetivos |

**Estado y formularios.** Cada módulo guarda un objeto en `localStorage` y vuelve a dibujar su HTML completo con plantillas.
Con Supabase (`N.remoto`), las mascotas y pedidos se copian a la base (RLS por usuario). Hoy `petlife-config.js` está vacío:
todo vive en el navegador.

**Dependencias entre módulos.**
- Configurador → carrito: agrega el plan con los datos del perro (`perroDatos`).
- Configurador → Mi PetLife: solo cuando se pulsa "Guardar en Mi PetLife", o desde el aviso "¿Lo guardamos aquí?".
- Pago → Mi PetLife: el pedido y la suscripción se guardan con una **copia** de los datos del perro en ese momento.
- Mi PetLife → configurador: ninguna. Editar un perro en Mi PetLife no cambia el configurador ni la suscripción.

**Duplicados y mantenimiento [código].**
1. **Dos paneles de suscripción**: `index.html#suscripcion` (en `tienda.js`) y `mi-petlife.html#suscripcion`. Hacen casi lo mismo,
   pero solo el de Mi PetLife permite cambiar de plan.
2. **Dos formularios para el mismo perro** con reglas distintas: el configurador acepta un peso de 0.5 a 25 kg y fechas desde
   enero de 2023. Mi PetLife acepta de 0.5 a 60 kg, sin fecha mínima.
3. Tablas repetidas en 3 archivos: actividad (`ACT`), restricciones (`RESTR`), `esc`, `pesos`, meses, contador del carrito,
   y la reducción de la foto a 320 px (en `recorrido.js` y en `mi-petlife.js`).

## 1.2 Configurador

**Lo que funciona bien.**
- Una pregunta a la vez, y el progreso se guarda.
- Cada pregunta dice para qué sirve el dato ("Nos dice de qué tamaño será de adulto…").
- El resumen lateral lleva a cada respuesta, y se puede volver a una etapa ya contestada.
- La porción dice "estimada" y "tu veterinario decide".
- Los avisos de la caja salen de la lista de ingredientes publicada.
- Al terminar hay tres salidas claras: "Continuar al pago", "Solo agregar al carrito" y "Ver su pasaporte".

| # | Hallazgo | Evidencia | Prioridad |
|---|---|---|---|
| C1 | **Tres contadores distintos a la vez.** La hoja dice "Pregunta 1 de 5", las etapas son 5 y el contador de abajo dice "Perfil · paso 2 de 10". | [Chrome] | P2 |
| C2 | **No dice qué datos no cambian la recomendación.** Sexo, proteína preferida y objetivo no cambian la porción (así lo dice `datos.js`), pero la persona no lo sabe. Tampoco ve cómo se calculó su porción: solo "con su peso, su edad y su actividad". | [código] | P2 |
| C3 | **La última pregunta son 5 preguntas.** "Pregunta 5 de 5" junta "no le cae bien", proteína, indicación, objetivo y "qué come hoy". En celular es la hoja más larga, y solo la primera es obligatoria. | [código], captura en 1440 | P2 |
| C4 | **El peso solo se elige con un deslizador** de 0.5 a 25 kg en pasos de 0.1: 245 posiciones, difícil de atinar con el dedo. No hay campo para escribirlo. Un perro de más de 25 kg no se puede registrar. | [Chrome] | P2 |
| C5 | **Fecha mínima de enero de 2023**: un perro de más de 3 años no se puede elegir en el calendario, aunque el catálogo tiene alimento de adulto. En Firefox de escritorio, `type="month"` se ve como texto libre, sin formato de ejemplo. | [Chrome] / [código] | P2 |
| C6 | **Avance automático** en raza y actividad (0.38 s). Va bien la primera vez. Pero al corregir desde el resumen, la persona vuelve a la pregunta, cambia la respuesta y el configurador avanza a la siguiente pregunta en lugar de regresarla a donde estaba. | [código] | P3 |
| C7 | El peso precargado (el típico de la raza) se acepta si se pulsa "Siguiente" sin moverlo, y nada indica que es un valor sugerido. | [código] | P3 |

## 1.3 Mi PetLife

Secciones reales: Resumen, Mis perros, Suscripción, Pedidos, Alimento, y **"Cuenta y avisos" en una sola sección**
(los avisos no tienen sección propia).

| # | Hallazgo | Evidencia | Prioridad |
|---|---|---|---|
| M1 | **Los datos del perro y los de su suscripción se separan.** Al cambiar el peso de Luna de 9 a 15 kg, "Mis perros" dice **230 g al día** y "Suscripción" sigue diciendo **155 g al día** al mismo precio. La caja seguiría llegando calculada para el perro de antes, y nada se lo dice a la persona. | [Chrome] | **P1** |
| M2 | **Se puede borrar un perro que tiene suscripción** sin ningún aviso. Después de borrarlo, la suscripción sigue diciendo "Para: Luna". | [Chrome] | **P1** |
| M3 | **Fecha de "hoy" en hora UTC.** En Hermosillo (UTC−7), a partir de las 17:00 el sitio cree que ya es mañana. Por ejemplo, el 5 de diciembre a las 18:30 la fecha del bulto se precarga como 6 de diciembre. Afecta el cálculo de "¿Cuándo se acaba su alimento?" y la validación del mes de nacimiento. | [Chrome], `mi-petlife.js:11` | **P1** |
| M4 | **El configurador y Mi PetLife no se hablan**: un perro editado en Mi PetLife no actualiza el configurador, y viceversa (solo se copia al pulsar "Guardar"). El aviso para traerlo compara por nombre, así que dos perros con el mismo nombre se confunden. | [código] | P2 |
| M5 | **El formulario de perro tiene 14 campos en una columna**, sin grupos ni explicación de para qué sirve cada uno. Solo el nombre es obligatorio. | [código] | P2 |
| M6 | Suscripción duplicada en el inicio (`index.html#suscripcion`) con menos funciones (ver 1.1). | [código] | P2 |
| M7 | "Avisos" vive dentro de "Cuenta". El enlace del resumen dice "Configurar avisos" y lleva a "Cuenta y avisos", donde los avisos quedan debajo de los datos y la dirección. | [código] | P3 |
| M8 | Pedidos: se ve el detalle y el estado, pero no se puede repetir un pedido. No se propone seguimiento de envío porque no existe uno real. | [código] | P3 |

**Lo que funciona bien:**
- Las acciones que no se pueden deshacer piden confirmación.
- Los estados vacíos dicen qué hacer.
- Hay historial de cambios de cada perro.
- La predicción del alimento deja cambiar todos los supuestos.
- La cuenta local funciona con contraseña cifrada.
- Ningún pedido se marca como pagado.

## Fase 2 · Diagnóstico y prioridad

Escala: **CRÍTICO** impide la tarea o compromete datos · **ALTO** fricción importante · **MEDIO** empeora la experiencia · **BAJO** comodidad.

| # | Módulo | Problema | Evidencia | Consecuencia | Solución | Prioridad |
|---|---|---|---|---|---|---|
| M1 | Mi PetLife | Editar el perro no actualiza su suscripción | [Chrome] 15 kg → Mis perros 230 g, Suscripción 155 g | La caja llegaría calculada para otro perro, sin aviso | Al guardar, recotizar la suscripción de ese perro desde la siguiente caja y avisarlo | CRÍTICO |
| M2 | Mi PetLife | Borrar un perro con suscripción, sin aviso | [Chrome] "Para: Luna" después de borrarla | Suscripción huérfana; la persona no sabe qué pasará | Avisar en la confirmación y en Suscripción | CRÍTICO |
| M3 | Mi PetLife | "Hoy" en UTC | [Chrome] 18:30 en Hermosillo → 6 dic | Fecha del bulto y cálculo de cuándo se acaba, un día corridos | Fecha local | CRÍTICO |
| M9 | Mi PetLife | Una suscripción comprada sin armar el plan se cotiza con el perro de ejemplo (12.4 kg) y se muestra como si fuera del suyo | [código] `ejemplo` se guarda y Mi PetLife no lo usa | Precio y porción que no son de su perro, sin aviso | Decirlo y ofrecer armar su plan | ALTO |
| M4 | Ambos | El configurador y Mi PetLife no se sincronizan; el aviso compara por nombre | [código] | Dos versiones del mismo perro | Un solo id (`mascotaId`) y copiar los cambios al configurador | ALTO |
| C4 | Configurador | Peso solo con deslizador, hasta 25 kg; Mi PetLife acepta hasta 60 kg | [Chrome] | Difícil de atinar con el dedo; perros grandes no caben; reglas distintas | Campo numérico junto al deslizador; límites compartidos en `nucleo.js` | ALTO |
| C5 | Configurador | Fecha mínima de enero de 2023; en Firefox un texto mal escrito deja avanzar | [Chrome]/[código] | Un perro de 3 años o más no se registra; edad "NaN" | Límite de 20 años compartido; validar el formato | ALTO |
| C2 | Configurador | No explica con qué datos se calcula la porción ni cuáles no la cambian | [código] | No entiende la recomendación | Línea "calculada con…" con cada dato editable | ALTO |
| C1 | Configurador | Tres contadores de progreso | [Chrome] | Confusión sobre cuánto falta | Etapas + "Pregunta n de 5"; el contador queda para lector de pantalla | MEDIO |
| C3 | Configurador | La pregunta 5 son 5 preguntas | [código] | Hoja pesada en celular | Opcionales en "Más detalles", abiertos si ya tienen respuesta | MEDIO |
| C6 | Configurador | Al corregir, avanza a la siguiente pregunta en lugar de regresar | [código] | Repetir pasos ya contestados | Volver a donde estaba ("Listo, volver") | MEDIO |
| M5 | Mi PetLife | Formulario de 14 campos en una columna | [código] | Pesado; no se sabe qué importa | Dos grupos: "Con esto calculamos su porción" y "Salud y gustos" | MEDIO |
| M6 | Tienda | Hoja rápida de suscripción en el inicio, además de Mi PetLife | [código] | — | **Se queda**: usa la misma lógica (`accionSuscripcion`), permite cancelar por el mismo medio en que se contrató y enlaza a Mi PetLife | — |
| C7 | Configurador | El peso sugerido parece elegido | [código] | Se acepta sin notarlo | Decir "peso típico de un cachorro Beagle" | BAJO |
| M7 | Mi PetLife | "Configurar avisos" lleva al principio de Cuenta | [código] | Hay que buscar los avisos | Enlace directo a los avisos | BAJO |
| M8 | Mi PetLife | No se puede repetir un pedido | [código] | — | Fuera de alcance: no se agrega sin pasarela | BAJO |

**Calificación antes (1–10)**. Es criterio experto con la evidencia de arriba y de las pruebas, no medición con personas.

| Criterio | Antes | Base |
|---|---:|---|
| Facilidad de uso | 7 | Flujo claro, pero peso difícil, pregunta 5 pesada, correcciones con pasos de más |
| Claridad de navegación | 7.5 | Etapas y menú claros; tres contadores |
| Diseño visual | 8 | Identidad consistente; formulario de perro plano |
| Accesibilidad | 8 | axe sin errores, foco visible, 44 px; no probado con lector de pantalla real |
| Experiencia móvil | 7.5 | Sin desbordes; deslizador y hoja larga |
| Retroalimentación del sistema | 7.5 | Confirmaciones y estados vacíos; sin aviso al cambiar datos que afectan la caja |
| Consistencia entre módulos | 5.5 | M1, M4, reglas de validación distintas |
| Confianza del usuario | 7 | Honesto en pagos y porción; datos de ejemplo y suscripción desactualizada sin aviso |

**Fase 7 · Supabase.** `supabase/esquema.sql` activa RLS en las 10 tablas. Mascotas, cuenta y preferencias quedan limitadas a
`auth.uid()`. Pedidos y suscripciones son de solo lectura para el cliente y se crean por RPC. `events` acepta inserciones
anónimas (analítica). **NO VERIFICADO en una base real**: el proyecto no tiene Supabase conectado, así que solo se revisó el esquema.

## Fases 3 a 9 · Lo que se implementó

| # | Cambio | Archivos | Cómo se comprobó |
|---|---|---|---|
| M1 | Al guardar un perro, su suscripción se recotiza desde la siguiente caja (porción, días y precio) y queda ligada por id. Mis perros y Suscripción lo avisan. Con Supabase solo se avisa, porque el precio lo fija el servidor. | `nucleo.js` (`alinear`), `mi-petlife.js` | `integridad` B: 9 kg → 15 kg cambia la suscripción, persiste al recargar |
| M2 | La confirmación de eliminar dice que el perro tiene suscripción y enlaza a cancelarla; después, Suscripción dice que el perro ya no está | `mi-petlife.js` | `integridad` B |
| M3 | "Hoy" en hora local | `mi-petlife.js` | `integridad` C, con una zona horaria donde la fecha local no es la de UTC |
| M9 | La suscripción cotizada con el perro de ejemplo lo dice y ofrece armar su plan | `mi-petlife.js` | `integridad` B (encontró un error de plantilla, ya corregido) |
| M4 | Mismo perro en los dos lados: al guardar en Mi PetLife se actualiza el configurador; el aviso de importar compara por id | `nucleo.js`, `mi-petlife.js` | `integridad` A y B |
| C1 | Un solo progreso visible (etapas + "Pregunta n de 5"); el contador queda para lector de pantalla | `recorrido.js` | `configurador` 6b |
| C2 | La caja dice "Calculada con su peso, su edad y su actividad", con cada dato como botón para corregirlo, y que sexo, preferencia y objetivo no cambian la porción | `recorrido.js/css` | `configurador` 10b |
| C3 | Lo opcional de la pregunta 5 en "Más detalles", abierto si ya tiene respuesta | `recorrido.js/css` | `configurador` 9 |
| C4/C7 | Peso escrito junto al deslizador (0.5 a 60 kg, límites compartidos en `N.LIM`), aviso arriba de 25 kg y "peso típico de un cachorro Beagle" | `recorrido.js/css`, `nucleo.js` | `configurador` 6 |
| C5 | Fecha de hasta 20 años atrás, validación del formato, la misma regla en Mi PetLife | `nucleo.js`, `recorrido.js`, `mi-petlife.js` | `configurador` 4–5 e `integridad` C |
| C6 | Al corregir una respuesta, el botón dice "Listo, volver" y regresa a donde estaba | `recorrido.js` | `configurador` 7b y 10b |
| M5 | Formulario de perro en dos grupos ("Lo básico" y "Salud y gustos"), con una línea de para qué sirve cada uno | `mi-petlife.js/css` | `integridad` C y captura en 390 y 1440 |
| M7 | "Configurar avisos" lleva directo a los avisos | `mi-petlife.js` | `integridad` C |
| — | En celular, el menú de secciones de Mi PetLife quedaba en parte debajo del encabezado y tapaba el título (ya pasaba antes) | `mi-petlife.js/css` | Captura de #suscripcion en 390 |

Nueva área de pruebas, `integridad` (`herramientas/pruebas/integridad.mjs`), en computadora y celular.
Archivos sin cambios: portada, catálogo, carrito, pago, cuentas.

**No se hizo, y por qué:**
- *Skeletons de carga*: en modo local no hay espera.
- *Repetir pedido*: no hay pasarela.
- *Escala tipográfica*: sigue pendiente de `auditoria-ux-ui.md`.
- *Recotizar con Supabase*: necesita una RPC en el servidor.
- *Sesión expirada*: NO VERIFICADO; sin base no hay sesiones que caduquen.
- *Lector de pantalla real*: NO VERIFICADO; solo axe y revisión de roles y etiquetas.

**Calificación antes y después.** Es criterio experto con la evidencia de esta auditoría y de las pruebas automáticas, no medición con personas.

| Criterio | Antes | Después | Por qué cambia |
|---|---:|---:|---|
| Facilidad de uso | 7 | 8 | Peso escrito, pregunta 5 más corta, corregir sin repetir pasos |
| Claridad | 7.5 | 8.5 | Un solo progreso; la porción dice con qué se calculó |
| Diseño visual | 8 | 8 | Cambios pequeños dentro de la misma identidad |
| Experiencia móvil | 7.5 | 8 | Campo numérico, hoja más corta, título visible en Mi PetLife |
| Accesibilidad | 8 | 8.5 | Alternativa escrita al deslizador (WCAG 2.2, 2.5.7 arrastre), foco al corregir; sin lector de pantalla real |
| Funcionalidad verificable | 7 | 8.5 | Tres errores de datos corregidos y 18 pruebas nuevas de integridad |
| Consistencia entre módulos | 5.5 | 8 | Un solo perro y las mismas reglas; falta la RPC con Supabase |
| Confianza del usuario | 7 | 8 | Avisa cuando cambia su caja o cuando el precio es de ejemplo |

No se califica 10: falta probar con personas (sección 7 de `auditoria-ux-ui.md`) y con una base real.

## Prioridad propuesta

1. **P1**: M1, M2, M3. Son errores de datos: la caja, o la fecha calculada, no corresponden a lo que la persona escribió.
2. **P2**: C1–C5 y M4–M6.
3. **P3**: C6, C7, M7, M8.

## Pendiente

- El prompt recibido termina en "1.3 … Comprueba": faltan las fases siguientes (propuesta e implementación), así que
  aquí no se cambió nada.
- La claridad para personas reales (por ejemplo, ¿entienden por qué se pide cada dato?) solo se mide con usuarios:
  ver la sección 7 de `auditoria-ux-ui.md`.
