# PetLife · Auditoría UX/UI (5 de diciembre de 2026)

Base de la auditoría: el código, 270+ pruebas automáticas en Chrome (`herramientas/pruebas/`), axe-core (WCAG 2.1 A/AA) en
claro y oscuro, y capturas de cada recorrido en 1440, 1024, 820, 390 y 360 px (`herramientas/pruebas/salida/`).
**No hay datos de personas reales**: todo lo que dice "medido" se midió con escenarios automáticos. Las pruebas con usuarios
están en la sección 7 como pendientes.

## 1. Mapa de recorridos

| Recorrido | Objetivo de la persona | Pasos hoy | Problemas | Propuesta |
|---|---|---|---|---|
| Descubrir PetLife | Entender qué es y si le sirve | Portada 2.5D → Cómo funciona (4 pasos) → Planes | Ninguno grave. La portada cumple su brief y no se toca. | Sin cambios. |
| Consultar productos | Ver qué trae una caja y cuánto cuesta | Vitrina por categoría (5 pantallas) → "Ver productos" o "Ver todo" → ficha | La vitrina ocupa 5 pantallas; para ver la lista hay que elegir "Ver todo". Hay búsqueda, filtros por categoría, etapa y necesidad, orden y relacionados. No hay comparación. | Comparar solo tiene sentido entre los 2 alimentos (cachorro y adulto); ya se ve en "Alimentación por etapa". **No se agrega un comparador** de 11 productos que no se parecen entre sí. |
| Registrar una mascota | Guardar los datos de su perro | Configurador (nombre → 6 preguntas) o Mi PetLife → Mis perros → Agregar | Dos caminos que llegan al mismo lugar: está bien, pero Mi PetLife no lo explica. | Botón "Traer el perro del configurador" (ya existe) y estado vacío con los dos caminos. |
| Configurar nutrición | Saber cuánto debe comer y qué alimento | 5 etapas, una pregunta a la vez, resumen a la derecha, progreso guardado en el navegador | El resumen lateral no se puede tocar para corregir una respuesta: hay que volver con las etapas. | **Cada renglón del resumen lleva a su pregunta.** |
| Consultar recomendaciones | Ver su porción, su año y su caja | Resultados: línea de tiempo → caja → plan → pasaporte | Claro. La porción dice "estimada" y "tu veterinario decide". | Sin cambios. |
| Agregar al carrito | Juntar productos o un plan | Ficha → cantidad → Agregar; aviso y contador | Bien: hay confirmación y el contador cambia. | Sin cambios. |
| Completar el pago | Registrar el pedido | 5 pasos con progreso, resumen fijo, validación por campo, revisión con "Cambiar" | Bien después de las correcciones anteriores (campos con solo espacios, teléfono, correo sin dominio). | Sin cambios. |
| Administrar la cuenta | Crear cuenta, entrar, cuidar sus datos | Mi PetLife → formulario arriba de todo | **El formulario de cuenta ocupa la primera pantalla** y empuja el resumen: en 1440 px el resumen empieza a 800 px; en celular no se ve. | **Acceso compacto**: una barra "Crear cuenta · Iniciar sesión" que abre el formulario; el panel primero. |
| Consultar pedidos | Ver sus pedidos y su estado | Mi PetLife → Pedidos | Llegar por enlace directo (#pedidos) deja el título debajo del menú fijo. | Margen de scroll del menú en las secciones. |
| Modificar la suscripción | Cambiar de plan, saltar una caja, pausar o cancelar | Mi PetLife → Suscripción | Las acciones existen y piden confirmación. Mismo problema del título cortado. | El mismo margen de scroll. |

## 2. Problemas encontrados y prioridad

**P1: estorban una tarea principal**
1. Mi PetLife: el formulario de cuenta tapa el panel (recorridos de cuenta, pedidos y suscripción).
2. Mi PetLife: con enlace directo a una sección, su título queda bajo el menú fijo.

**P2: hacen más difícil o menos clara una tarea**
3. Navegación distinta en cada página: el inicio tiene "Cómo funciona · Productos · Planes · Tus derechos · Blog · Mi PetLife" y el botón "Arma su plan"; Mi PetLife y Confianza tienen "Productos · Arma su plan · Confianza · Mi PetLife" sin botón. Se siente como dos sitios.
4. Menú del celular: 11 enlaces seguidos, sin separar las tareas (armar el plan, comprar, su cuenta) de la información (derechos, encuesta, blog).
5. Configurador: el resumen no se puede usar para corregir una respuesta.
6. Sistema de diseño sin escala: 15 radios distintos (8, 10, 12, 14, 16, 18, 20, 22, 24, 28, 32 px…) aunque existen `--radio` y `--radio-s`; 31 tamaños de letra; 14 puntos de quiebre (400 a 1180 px); tres "chips" (`.chip`, `.cf-chip`, `.mp-chip`).

**P3: detalle**
7. Mi PetLife saluda "Hola" sin nombre, aunque sepa el nombre de la persona o de su perro.
8. Botones deshabilitados ("Cambiar al plan elegido") solo se distinguen por el color gris; falta decir por qué.

**Lo que ya está bien (no se toca)**: portada 2.5D, catálogo con búsqueda y filtros, configurador de una pregunta a la vez
con progreso guardado, pago en 5 pasos con resumen fijo y validación por campo, modo oscuro, foco visible, objetivos de
44 px en celular, `prefers-reduced-motion` en todas las animaciones, axe sin errores en claro y oscuro.

## 3. Propuesta visual

La identidad no cambia: ya es editorial (Newsreader para títulos, Atkinson Hyperlegible para texto y datos), con
crema, verde bosque y el acento terracota de la nariz de Max. Lo que falta es **disciplina**, no estilo nuevo:
- Una sola escala de radios y sombras (sección 4), para que tarjetas, campos y hojas se sientan del mismo producto.
- Menos tarjetas apiladas en Mi PetLife: la cuenta deja de ser una tarjeta grande arriba del panel.
- Navegación idéntica en las cuatro páginas.

## 4. Sistema de diseño (tokens en `base.css`)

| Token | Valor | Uso |
|---|---|---|
| `--r-xs` | 8px | etiquetas pequeñas, sellos |
| `--r-sm` (`--radio-s`) | 12px | campos, miniaturas |
| `--r-md` | 16px | tarjetas internas, avisos |
| `--r-lg` (`--radio`) | 24px | tarjetas y paneles |
| `--r-xl` | 32px | hojas y modales |
| `--r-pill` | 999px | botones, chips |
| `--sombra-1` | sutil | tarjetas sobre el fondo |
| `--sombra-2` | elevada | hojas, menús, tarjetas emergentes |

Botones: `.btn` (principal), `.btn2` (secundario con borde), `.mp-link` (texto). Estados: hover, active, focus-visible
(anillo terracota), disabled (con texto que explica por qué), carga (`aria-busy` y texto "Guardando…").
Puntos de quiebre de referencia: 480, 768, 960, 1180 px.

## 5. Arquitectura UX propuesta

- **Navegación principal, igual en todas las páginas**: Cómo funciona · Productos · Planes · Mi PetLife, y el botón "Arma su plan".
  Lo informativo (derechos, preguntas, blog, encuesta, avísame) baja al pie de página y a la parte "Más" del menú.
- **Menú del celular en dos grupos**: "Para tu perro" (Arma su plan, Productos, Planes, Mi PetLife) y "Más de PetLife".
- **Mi PetLife**: el panel primero; la cuenta en una barra compacta; cada sección entra con su título visible.

## 6. Orden de implementación

1. Mi PetLife: acceso compacto y margen de scroll (P1).
2. Configurador: resumen que lleva a cada pregunta (P2).
3. Navegación: menú igual en todas las páginas y menú del celular agrupado (P2).
4. Sistema de diseño: escala de radios y sombras (P2).
5. Detalles P3.

Cada módulo termina con la suite completa, capturas en escritorio y celular, y axe.

## 7. Validación pendiente (no hay datos de personas)

No se inventan tasas de finalización ni tiempos. Para medirlos hace falta una prueba con 5 personas que no conozcan
PetLife, con estas tareas: (1) armar el plan de un perro, (2) encontrar el precio del KONG, (3) registrar un pedido,
(4) saltar la siguiente caja de su suscripción. Medir: si la terminan sin ayuda, tiempo, errores y dónde dudan.

## 8. Estado de la implementación

| # | Cambio | Estado | Cómo se comprobó |
|---|---|---|---|
| 1 | Mi PetLife: acceso compacto ("Crear cuenta · Iniciar sesión"); el formulario se abre al pedirlo y "Ahora no" lo cierra | Hecho | Pruebas `cuentas`: el resumen empieza en y < 520 px sin desplazarse (antes, 800 px en 1440); foco al abrir y al cerrar |
| 2 | Mi PetLife: el título de cada sección queda visible al entrar por enlace (`scroll-margin-top`) | Hecho | Captura de #suscripcion en 1440 |
| 3 | Navegación igual en inicio, Mi PetLife, Confianza y 404 (Cómo funciona · Productos · Planes · Mi PetLife + "Arma su plan"); lo informativo pasa al pie | Hecho | Pruebas `navegacion` y `responsive`; sin desborde de 360 a 1440 px |
| 4 | Menú del celular en dos grupos ("Para tu perro" y "Más de PetLife") | Hecho | Captura en 390; la prueba recorre cada enlace |
| 5 | Configurador: cada renglón contestado del resumen lleva a su pregunta (con foco en ella) | Hecho | Prueba 7b del configurador, en computadora y celular |
| 6 | Escala de radios (`--r-xs` a `--r-pill`) aplicada a todo el CSS; dos sombras (`--sombra-1`, `--sombra-2`) en lugar de 8 variantes | Hecho | Quedan fuera solo círculos (50 %), barras de 2–4 px y el radio interior de una foto |
| 7 | Una sola insignia de estado (`.insignia`; `.cf-chip` y `.mp-chip` la heredan) | Hecho | — |
| 8 | Botón "Cambiar al plan elegido" desactivado ahora dice por qué | Hecho | — |
| 9 | Saludo con el nombre de la persona si lo dio en el pago ("Hola, Ana") | Hecho | — |
| — | Escala tipográfica (31 tamaños) y puntos de quiebre (14) | **Pendiente** | Unificarlos mueve el tamaño del texto en todas las páginas; necesita revisión visual página por página |
| — | Comparador de productos | **No se hace** | Ver recorrido "Consultar productos" |
| — | Prueba con personas | **Pendiente** | Sección 7 |

Los tokens de la sección 4 quedaron así en `base.css`: `--r-xs` 8, `--r-sm` 12, `--r-md` 16, `--r-lg` 24, `--r-xl` 32,
`--r-pill` 999 px (`--radio` = `--r-lg`, `--radio-s` = `--r-sm`).
