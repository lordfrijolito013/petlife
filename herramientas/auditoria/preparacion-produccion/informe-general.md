# PetLife · Preparación para producción

Fecha: 7 y 8 de diciembre de 2026, hora de Hermosillo.

## Veredicto

**PetLife no está listo para recibir clientes reales.** Técnicamente el sitio y la base de producción están en buen estado:
- 504 cotizaciones del servidor iguales a las del sitio.
- Nada privado accesible sin sesión.
- Suite local estable con la CSP de producción.
- Paquete revisado archivo por archivo.

Pero quedan **bloqueos que requieren decisiones o accesos humanos** (sección "Bloqueos"). No se publicó nada en Netlify y no se escribió nada en el Supabase de producción.

## Qué se auditó

- **Código del sitio:** `index.html`, `nucleo.js`, `datos.js`, `inicio.js`, `recorrido.js`, `tienda.js`, `mi-petlife.js`, la configuración y `vendor/`.
- **SQL:** esquema, semilla y migración 2.2. Se revisaron las políticas RLS, los permisos y las funciones `security definer`.
- **Despliegue y herramientas:** `netlify.toml`, la función de Netlify (apagada), el empaquetador, las herramientas de pruebas y la documentación.
- **Proyecto de producción** `xwdanvbtxykuzrhyhkfj`: auditoría de solo lectura y sin sesión, 28/28 ([auditoria-supabase-produccion.md](auditoria-supabase-produccion.md)).
  - La primera vez estaba vacío; la segunda faltaba la semilla.
  - El equipo aplicó las tres migraciones durante esta tarea.

## Qué se corrigió o se preparó

| Cambio | Archivo | Por qué |
|---|---|---|
| `*.env` en `.gitignore` | `.gitignore` | `pruebas.env`, con las contraseñas de las cuentas de prueba, no estaba ignorado |
| CSP, `X-Frame-Options`/`frame-ancestors` y `Permissions-Policy` | `netlify.toml` | Faltaban (era una parcial de la suite). Protegen del clickjacking y limitan orígenes |
| Configuración de producción separada | `petlife-config.produccion.js` (nuevo) | El proyecto de prueba sigue en `petlife-config.js` para el sitio local y las pruebas |
| `--produccion`, respaldo del zip anterior, aviso del proyecto que lleva el paquete, CSP limitada a ese proyecto y negativa a empaquetar el proyecto de prueba como producción | `herramientas/empaquetar.mjs` | Que el paquete de producción no pueda salir con el proyecto equivocado, y que no se pierda el zip anterior |
| Lector común de `netlify.toml` | `herramientas/netlify-toml.mjs` (nuevo) | Lo usan el empaquetador y el servidor de pruebas |
| El servidor de pruebas manda los encabezados de producción y las violaciones de la CSP cuentan como error | `herramientas/pruebas/lib.mjs` | La suite prueba el sitio con la misma CSP que tendrá publicado |
| El área `real` (escribe datos) se niega a correr contra producción | `herramientas/pruebas/supabase-real.mjs` | Mantener prueba y producción separados |
| Auditoría de solo lectura de producción | `herramientas/pruebas/auditar-produccion.mjs` (nuevo) | Repetible antes de cada publicación |
| Inventario del zip por contenido | `herramientas/pruebas/inventario-zip.mjs` (nuevo) | Requisitos, prohibidos, secretos y archivos idénticos al repositorio |
| Prueba de humo de solo lectura | `herramientas/pruebas/humo.mjs` (nuevo) | Para la vista previa: bloquea toda escritura y no envía analítica |
| Procedimiento de despliegue y reversión | [procedimiento-despliegue-y-reversion.md](procedimiento-despliegue-y-reversion.md) | — |
| Documentación | `LEEME.md`, `CLAUDE.md`, `herramientas/contexto-para-chatgpt.md` | Solo lo confirmado |

No se tocaron la portada 2.5D, la lógica comercial, los pedidos, los datos de clientes ni el SQL.

## Pruebas ejecutadas

| Prueba | Resultado |
|---|---|
| Suite local completa con la CSP de producción, dos corridas sin cambios entre ellas | 337 aprobadas · 1 parcial (tamaño de módulos) · 0 fallidas · 14 sin verificar, **idénticas** ([suite-local-con-csp.md](suite-local-con-csp.md)) |
| Autocomprobación de la infraestructura de pruebas | 6/6 |
| Área `real` contra el Supabase **de prueba**, con la CSP | 23/24. La falla fue un corte de red entre Node y Supabase (`UND_ERR_CONNECT_TIMEOUT`, 7 cortes). Repetida a 390 px: 17/17 sin cortes ([real-con-csp-corrida1.md](real-con-csp-corrida1.md), [real-con-csp-corrida2-390.md](real-con-csp-corrida2-390.md)) |
| Auditoría de producción, solo lectura | 28/28: catálogo 11 y 2; 10 tablas privadas negadas; 5 PATCH negados; 6 funciones privadas negadas; 60 kg rechazado; **504/504 cotizaciones iguales al sitio**; Auth con correo y confirmación obligatoria |
| Inventario del zip de producción | 19/19 ([inventario-petlife-netlify-produccion.md](inventario-petlife-netlify-produccion.md)) |
| Prueba de humo del zip de producción, servido en local, hablando solo para leer con el Supabase de producción | 21 aprobadas · 0 fallidas · 2 sin verificar (iniciar sesión: falta una cuenta controlada). Ninguna escritura salió; 6 eventos de analítica se contestaron sin enviarse ([humo/resultados.md](humo/resultados.md), capturas a 1440 y 390 px en [humo/](humo/)) |
| Mediciones de LCP y de `#planes` | [rendimiento.md](rendimiento.md) |
| Revisión de los 14 casos sin verificar | [casos-sin-verificar.md](casos-sin-verificar.md) |

**Sobre el entorno:** la conexión de este equipo a internet tuvo cortes intermitentes durante toda la jornada (Supabase y Google Fonts). Explica la falla de red del área `real` y la variación del LCP. Ninguna prueba se dio por buena sin repetirla.

## Tabla de preparación

| Área | Estado | Evidencia | Acción pendiente |
|---|---|---|---|
| Seguridad | Aprobado con observaciones | Sin secretos en el zip; encabezados nuevos sin violaciones en dos corridas completas y en la prueba de humo; `.gitignore` corregido | Quitar `'unsafe-inline'` con hashes. Limitar inserciones anónimas en `events` |
| Supabase | Aprobado con observaciones | Producción migrada; auditoría 28/28 | Confirmar el plan, los respaldos y la pausa por inactividad del plan gratuito |
| Autenticación | **Pendiente** | Producción: correo activo y confirmación obligatoria. Prueba: entrar, salir, recargar y sesión inválida con Auth real | **SMTP propio.** Site URL y Redirect URLs. Probar el registro real. Una cuenta controlada para la prueba de humo |
| RLS | Aprobado con observaciones | Producción: todo negado sin sesión. Prueba: la cuenta B tuvo 16 intentos y todos se rechazaron, con el mismo SQL | Aislamiento entre dos cuentas en producción, solo si el equipo lo autoriza |
| Integridad comercial | Aprobado con observaciones | 504/504 en producción; propuesta, aceptar, rechazar, edad, Compañía, histórico intacto y concurrencia en `real`; precio del navegador ignorado | S9 (más de 120 días) sin decisión. **Pagos: ver bloqueos** |
| Navegación | Aprobado | Suite sin fallas; `#planes` sin reproducirse en 10 mediciones más 8 corridas | Redirecciones 301 en la vista previa |
| Rendimiento | Aprobado con observaciones | LCP de 1.3 s en el primer candidato; la variación la causa Google Fonts | Lighthouse en la vista previa y en un celular real. Considerar servir las fuentes desde el sitio |
| Responsive | Aprobado | 6 anchos en la suite; prueba de humo a 1440 y 390 | Revisión en un celular real |
| ZIP | Aprobado | 19/19: producción, `vendor/`, sin `pruebas.env`, sin `herramientas/`, sin secretos, CSP limitada al proyecto | — |
| Netlify | **Pendiente** | No hay acceso | Sitio de vista previa. Activar la detección de formularios. Verificar encabezados y 301 publicados |
| Recuperación | Aprobado con observaciones | Procedimiento escrito; respaldo automático del zip; Netlify guarda cada deploy | Respaldos de la base según el plan de Supabase |

## Bloqueos (necesitan una persona)

1. **Pagos y pedidos.** No hay pasarela, así que los pedidos quedan en `pendiente_pago`. Hay que decidir si se publica así, con el equipo cobrando por fuera, o se espera la pasarela.
2. **El aviso del pedido al equipo** (caso 7). Hay que activar la detección de formularios de Netlify y comprobar, en la vista previa, que llega un pedido de prueba con datos ficticios. Requiere autorización, porque crea un aviso.
3. **SMTP propio en Supabase.** Sin él, que yo sepa, los clientes no recibirían el correo de confirmación y no podrían terminar su registro. Revisarlo en el panel.
4. **Dominio, Site URL y Redirect URLs.** El sitio usa `https://petlify.netlify.app`. Hay que confirmar si ese es el dominio definitivo.
5. **Vista previa en Netlify y prueba de humo con una cuenta controlada.** No tengo acceso a Netlify.
6. **Plan y respaldos de Supabase** antes de tener datos reales.
7. **Autorización explícita** para publicar en producción.

## Riesgos abiertos (no bloquean por sí solos)

- `'unsafe-inline'` en la CSP.
- Inserciones anónimas sin límite en `events`.
- El vencimiento natural de la sesión (1 h) no se ha probado.
- Los errores 500 y de tiempo de espera solo se probaron con una API imitada.
- El LCP depende de Google Fonts.
- Las solicitudes de cancelación de datos (ARCO) se atienden a mano, porque los pedidos impiden borrar la cuenta.
- El zip de prueba `petlife-netlify.zip` (19:34) es anterior a los encabezados nuevos. Para publicar se usa el de producción.
- Las cuentas del proyecto de prueba tienen contraseñas débiles. No se usan en producción.

## Actualización del 8 de diciembre de 2026

**Decisiones del equipo:**
- **Pagos:** se espera la pasarela. **La publicación para clientes queda en pausa hasta que exista.** Ningún pedido real se toma mientras tanto.
- **Supabase:** plan gratuito.
  - No hay respaldos descargables. Antes de tener datos reales hay que hacer respaldos manuales (`pg_dump` con la contraseña de la base) o cambiar de plan.
  - El proyecto se pausa tras 7 días sin uso. Se reanuda desde el panel sin perder datos.
- **Supabase Auth:** el equipo agregó el dominio en URL Configuration. No se puede verificar desde fuera: se comprobará al confirmar una cuenta en la vista previa.

**Vista previa en Netlify** (`6b184bb38f57cb1da24e2d5c--clever-figolla-deaa6d.netlify.app`):

| Comprobación | Resultado |
|---|---|
| Configuración publicada | Producción (`xwdanvbtxykuzrhyhkfj`), pagos en desarrollo |
| Encabezados | CSP, X-Frame-Options, Permissions-Policy, nosniff y Referrer-Policy; Netlify agrega HSTS |
| Redirecciones 301 (caso 2 de los sin verificar) | `/landing`, `/productos`, `/legal` y `/contacto` llevan a su sección: **verificado** |
| Archivos internos | `/supabase/…`, `/herramientas/…` y `/pruebas.env` dan 404 |
| Prueba de humo | 21 aprobadas · 0 fallidas · 2 sin verificar (iniciar sesión: falta la cuenta controlada) · ninguna escritura salió ([humo/resultados-vista-previa.md](humo/resultados-vista-previa.md)) |
| Detección de formularios | **Apagada**: los formularios siguen con `data-netlify`, que Netlify quita cuando la detección está activa |

**Corregido tras la vista previa:**
- **El problema:** la CSP publicada permitía `https://*.supabase.co`. El zip llevaba `netlify.toml`, y Netlify aplicó sus encabezados en lugar de los de `_headers` (limitados al proyecto).
- **La corrección:** `empaquetar.mjs` ya no incluye `netlify.toml` (`_headers` y `_redirects` salen de él), y el inventario lo revisa.
- **Resultado:** el zip rearmado pasa 19/19. El anterior quedó en `herramientas/respaldos-zip/`.
- **Pendiente:** volver a subirlo a la vista previa y comprobar la CSP publicada.

**Cambios en la tabla de preparación:**
- **Netlify:** pasa a **Aprobado con observaciones**. Falta subir el zip corregido y, cuando haya pasarela, la detección de formularios.
- **Pagos:** **Bloqueante** hasta la pasarela, por decisión del equipo.

**Segunda subida a Netlify** (sitio principal `clever-figolla-deaa6d.netlify.app`, 8 de diciembre):

| Comprobación | Resultado |
|---|---|
| CSP publicada | `connect-src 'self' https://xwdanvbtxykuzrhyhkfj.supabase.co wss://xwdanvbtxykuzrhyhkfj.supabase.co`: **limitada al proyecto de producción, verificado** |
| Detección de formularios | **Activa**: Netlify quitó `data-netlify` de los formularios y agregó el campo oculto `form-name` |
| Prueba de humo | 21 aprobadas · 0 fallidas · 2 sin verificar (iniciar sesión: falta la cuenta controlada) · sin violaciones de CSP ([humo/resultados-sitio-principal.md](humo/resultados-sitio-principal.md)) |

**Pendiente en Netlify:**
- Confirmar en Forms que aparecen `pedidos`, `aviso` y `encuesta`.
- Configurar el aviso por correo al equipo.
- La prueba real de aviso de pedido se hará cuando exista la pasarela, porque hoy no se toman pedidos reales.

**Pendientes operativos sin pagos** (8 de diciembre):
- **Qué cubren:** formularios, SMTP, Redirect URLs, cuenta de prueba, respaldos y dominio.
- **Dónde están:** en [pendientes-operativos.md](pendientes-operativos.md), con las instrucciones para quien tenga acceso a Netlify y Supabase.
- **Cambio en local, sin publicar:** el formulario `aviso` ya no dice «Listo» si Netlify rechaza el envío.
