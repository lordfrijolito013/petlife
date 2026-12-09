# PetLife · Pendientes operativos antes de integrar pagos

**Fecha:** 8 de diciembre de 2026
**Sitio publicado:** `https://clever-figolla-deaa6d.netlify.app`
**Supabase de producción:** `xwdanvbtxykuzrhyhkfj`

**Alcance:** todo lo que no depende de la pasarela de pagos.
- No se integró ningún pago.
- No se publicó nada nuevo en Netlify.
- No se cambió ninguna configuración de Supabase.
- No se crearon cuentas, pedidos ni envíos de formularios en producción.

**PetLife no está listo para clientes reales.** Falta la pasarela de pagos y lo marcado abajo como bloqueante.

**Cómo se lee cada punto:**

| Clasificación | Qué significa |
|---|---|
| Resuelto | Se cambió algo en local y se probó |
| Verificado | Se comprobó contra el sistema real sin cambiarlo |
| Pendiente de configuración externa | Alguien del equipo debe hacerlo en el panel de Netlify o de Supabase (yo no tengo acceso) |
| Pendiente de decisión del equipo | Hace falta que el equipo decida |
| Bloqueante para apertura comercial | Sin esto no se abre a clientes reales |

## Resumen

| # | Punto | Clasificación |
|---|---|---|
| 1 | El sitio publicado y el paquete apuntan a producción, sin rastro del proyecto de prueba | **Verificado** |
| 2 | Formularios `pedidos`, `aviso` y `encuesta`: declarados, detectados por Netlify y con los campos que envía el sitio | **Verificado** |
| 3 | El formulario `aviso` decía «Listo» aunque Netlify rechazara el envío | **Resuelto** en local; **no publicado** (requiere autorización) |
| 4 | Aviso por correo al equipo al llegar un formulario | **Pendiente de configuración externa** |
| 5 | Correo propio (SMTP) en Supabase | **Pendiente de configuración externa** · **Bloqueante para apertura comercial** |
| 6 | Site URL y Redirect URLs de Supabase | **Pendiente de configuración externa** · **Bloqueante para apertura comercial** |
| 7 | Cuenta de prueba controlada | **Pendiente de configuración externa** (la crea una persona) |
| 8 | Respaldos manuales (plan gratuito) | **Pendiente de decisión del equipo** (responsable y lugar) · **Bloqueante para apertura comercial** |
| 9 | Dominio definitivo y referencias a `petlify.netlify.app` | **Pendiente de decisión del equipo** · **Bloqueante para apertura comercial** |
| 10 | El código fuente no tiene control de versiones | **Pendiente de decisión del equipo** |
| 11 | Pasarela de pagos | **Bloqueante para apertura comercial** (fuera de esta tarea) |

---

## 1. Diagnóstico

### 1.1 Proyecto configurado · Verificado

| Archivo o lugar | Proyecto | Comentario |
|---|---|---|
| `petlife-config.produccion.js` | `xwdanvbtxykuzrhyhkfj` (producción) | Solo lo usa `empaquetar.mjs --produccion`, que lo publica como `petlife-config.js` |
| `petlife-config.js` del repositorio | `fqduxwefliwqvlutiaij` (prueba) | Es lo correcto: es el que usan el sitio local y las pruebas que escriben |
| `petlife-config.js` del zip publicado | producción | El inventario del zip lo comprueba (19/19, [inventario](inventario-petlife-netlify-produccion.md)) |
| CSP publicada en `clever-figolla-deaa6d` | solo `xwdanvbtxykuzrhyhkfj` | Comprobado con los encabezados del sitio el 8/12 |
| Referencias al proyecto de prueba en el repositorio | `petlife-config.js` y `LEEME.md` | Ninguna en el zip publicado |

- **Pruebas que escriben:** `supabase-real.mjs` se niega a correr si `petlife-config.js` apunta a producción.
- **Claves en el frontend:** solo la clave pública (anon). Este informe no reproduce ninguna clave.

### 1.2 Autenticación (`nucleo.js` y `mi-petlife.js`)

| Flujo | Llamada | A dónde regresa el correo |
|---|---|---|
| Crear cuenta | `signUp` con `emailRedirectTo` | La página donde está la persona, sin el `#` |
| Entrar con enlace por correo | `signInWithOtp` con `emailRedirectTo` | La página donde está la persona, sin el `#` |
| Entrar con contraseña | `signInWithPassword` | No manda correo |
| Cerrar sesión | `signOut` | Además borra del navegador los datos de la cuenta |
| Recuperar contraseña | **No existe en el sitio** | — |

- **Dónde se inicia sesión:** solo en `mi-petlife.html`. Las direcciones de regreso son `/mi-petlife.html` o `/mi-petlife` (Netlify sirve las dos), a veces con `?…`.
- **Recuperar contraseña:** el sitio no lo tiene. Quien olvide su contraseña puede entrar con el enlace por correo. No se agregó el flujo porque sería una función nueva.
- **Configuración pública de Auth en producción** (leída el 8/12 en `/auth/v1/settings`):
  - registro abierto;
  - confirmación de correo obligatoria (`mailer_autoconfirm = false`);
  - solo el proveedor `email`;
  - teléfono y SAML apagados.

### 1.3 Otros puntos revisados

- **Funciones de Netlify:** `netlify/functions/asistente.mjs` está apagada (`asistenteIA: false`). Además, Netlify no publica funciones cuando se sube un zip arrastrándolo.
- **Redirecciones:** las 301 de `netlify.toml` salen como `_redirects` y ya se verificaron en la vista previa. `/supabase/*` y `/herramientas/*` dan 404.
- **Storage:** el sitio no usa Supabase Storage. Las fotos de los perros se quedan en el navegador.
- **Comentario viejo en `nucleo.js`:** tres comentarios dicen que supabase-js «viene de un CDN». Hoy viene de `vendor/`. No afecta el funcionamiento; no lo cambié.

## 2. Cambios realizados (solo en local)

| Archivo | Cambio | Por qué |
|---|---|---|
| `inicio.js` | El formulario `aviso` revisa la respuesta de Netlify. Si no es 2xx, muestra «No se pudo enviar…» y deja reintentar | Antes decía «Listo» aunque Netlify respondiera 404 (por ejemplo, con la detección de formularios apagada). La persona creía que se había registrado y el equipo nunca recibía su correo. `pedidos` y `encuesta` ya revisaban la respuesta |
| `herramientas/pruebas/navegacion.mjs` | Tres pruebas nuevas en «Formularios» | Comprueban que los campos que envía cada formulario estén declarados en `index.html` (Netlify descarta en silencio los que no lo están) y qué dice `aviso` con respuesta 200 y con 404 |
| `herramientas/auditoria/preparacion-produccion/redirect-urls.mjs` | Simulación de las reglas de comodines de Supabase | Muestra qué direcciones acepta la lista recomendada. Es una simulación, no una prueba contra Supabase |
| `LEEME.md` | Dos líneas desactualizadas | Decía que nada estaba publicado y mandaba poner `petlify.netlify.app` como Site URL |
| `herramientas/contexto-para-chatgpt.md` | Una línea de pendientes | Ahora dice que el sitio está publicado y remite a este informe |

**Lo que no cambió:** la lógica comercial, la portada, la arquitectura y los textos para clientes.

**El cambio de `inicio.js` no está publicado.**
- El sitio en Netlify sigue con la versión anterior.
- El zip `petlife-netlify-produccion.zip` en la carpeta del proyecto es el mismo que está publicado; lo dejé así a propósito.
- Por eso el inventario del zip contra el repositorio ahora da 18/19: la única diferencia es `inicio.js` ([inventario-tras-correccion-aviso.md](inventario-tras-correccion-aviso.md)).
- **Cuando haya autorización para publicar:**
  1. `node herramientas/empaquetar.mjs --produccion`
  2. `node herramientas/pruebas/inventario-zip.mjs petlife-netlify-produccion.zip`, que debe dar 19/19.
  3. Subir el zip siguiendo el [procedimiento](procedimiento-despliegue-y-reversion.md).

## 3. Configuraciones que requieren intervención humana

| # | Dónde | Qué | Quién | Sección |
|---|---|---|---|---|
| A | Netlify → Forms | Confirmar que aparecen `pedidos`, `aviso` y `encuesta` | Responsable de Netlify | 4 |
| B | Netlify → notificaciones de formularios | Agregar el correo del equipo | Responsable de Netlify | 4 |
| C | Proveedor de correo y Supabase → SMTP | Cuenta del proveedor, dominio verificado y datos SMTP | Responsable de Supabase | 5.1 |
| D | Supabase → Rate Limits | Ajustar el límite de correos después del SMTP | Responsable de Supabase | 5.1 |
| E | Supabase → URL Configuration | Site URL y Redirect URLs | Responsable de Supabase | 5.2 |
| F | Supabase → Authentication → Users, o el sitio | Crear la cuenta de prueba | Responsable de Supabase | 6 |
| G | Equipo | Decidir responsable y lugar de los respaldos; hacer el primero | Por decidir | 7 |
| H | Equipo | Decidir el dominio definitivo y qué hacer con `petlify.netlify.app` | Equipo | 8 |

Yo no tengo acceso a ninguno de los dos paneles. Nada de esto está hecho todavía.

## 4. Instrucciones de Netlify

### 4.1 Revisión de formularios · Verificado

| Formulario | Dónde | Cómo se envía | Campos que envía | ¿Todos declarados? |
|---|---|---|---|---|
| `aviso` | `index.html`, sección «aviso», visible | `inicio.js`, `fetch('/')` | `form-name`, `correo` y la trampa `sitio-web` | Sí |
| `pedidos` | `index.html`, oculto | `tienda.js`, al registrar un pedido | 16: `pedido`, `estado`, `nombre`, `correo`, `telefono`, `domicilio`, `referencias`, `metodo`, `cobro`, `entrega`, `productos`, `hoy`, `cada_mes`, `consentimiento_cobro`, `privacidad`, `fecha` | Sí |
| `encuesta` | `index.html`, oculto | `encuesta.js` | 11: las 7 preguntas, `comentario`, `version`, `fecha` y `sitio-web` | Sí |

**Cómo se comprobó:**
- **Detección:** en el sitio publicado, Netlify quitó `data-netlify` de los formularios y agregó el campo oculto `form-name`. Eso solo pasa cuando la detección está activa (revisado el 8/12).
- **Nombres:** los que usa el JavaScript coinciden con los `name` de los formularios. La prueba nueva de `navegacion.mjs` lo revisa campo por campo.
- **Antispam:** los tres usan `netlify-honeypot="sitio-web"`.
- **Validación:**
  - `aviso` exige un correo con formato válido.
  - El pago valida nombre, correo, teléfono de 10 dígitos, calle, colonia y C.P. de Hermosillo (`83xxx`) antes de enviar.
  - No encontré errores de validación.
- **Datos que se piden:**
  - `aviso` pide solo el correo.
  - `encuesta` no pide datos personales.
  - `pedidos` pide nombre, contacto y domicilio, que hacen falta para entregar.
  - Ninguno pide datos de tarjeta; el método de pago se guarda solo como preferencia.
- **Privacidad:** el aviso de privacidad (marcado «Borrador») ya dice que los pedidos llegan al equipo por el formulario de Netlify. La revisión legal del borrador queda como decisión del equipo.
- **Envíos en local:** `pedidos` y `encuesta` no envían nada en `localhost`.
- **Envíos en producción:** no mandé ningún formulario a Netlify (no se simuló ninguna notificación).

### 4.2 Pasos para el responsable de Netlify · Pendiente de configuración externa

1. Entrar a app.netlify.com y abrir el sitio `clever-figolla-deaa6d`.
2. Abrir **Forms**.
   - Deben aparecer `aviso`, `pedidos` y `encuesta`.
   - Si no aparecen, revisar que **Form detection** esté activado y volver a subir el zip; Netlify registra los formularios al recibir un despliegue.
3. Abrir **Form notifications**.
   - Puede estar en el botón de la página Forms.
   - O en *Site configuration → Notifications → Emails and webhooks → Form submission notifications*.
   - El nombre exacto puede variar según la versión del panel.
4. Elegir **Add notification → Email notification**.
5. En «Form», elegir **pedidos**. El correo es la dirección del equipo. **Yo no la configuro ni la supongo:** la pone quien tenga acceso.
6. Repetir con **aviso**, y con **encuesta** si el equipo quiere aviso de cada respuesta.
7. Revisar **Usage** del plan de Netlify: el plan gratuito tiene un límite mensual de envíos de formularios.

**Cómo comprobar que funciona** (lo hace una persona; no está hecho):
1. Mandar desde el sitio publicado un `aviso` con un correo del equipo.
2. Comprobar que aparece en Forms → aviso.
3. Comprobar que llegó la notificación al correo del equipo.
4. Borrar ese envío de prueba en el panel.

**No probar con `pedidos`:** sin pasarela no se toman pedidos, y un pedido de prueba también crea un pedido en la base de producción si la persona tiene sesión iniciada.

## 5. Instrucciones de Supabase

### 5.1 Correo propio (SMTP) · Pendiente de configuración externa · Bloqueante

**Por qué es necesario.** El servicio de correo incluido en Supabase:
- solo manda a correos de miembros del equipo del proyecto;
- manda como máximo 2 correos por hora;
- no tiene garantía de servicio.

Fuente: [documentación oficial de SMTP](https://supabase.com/docs/guides/auth/auth-smtp), consultada el 8/12/2026. Con eso, un cliente real no recibiría el correo para confirmar su cuenta.

**Proveedores:** la documentación menciona como ejemplos Resend, AWS SES, Postmark, Twilio SendGrid, ZeptoMail y Brevo. Elegir uno es **decisión del equipo**. Para un proyecto pequeño conviene uno con plan gratuito y verificación de dominio sencilla, como Resend o Brevo; revisar sus precios vigentes antes de decidir.

**Qué pide Supabase** (*Authentication → Emails → SMTP Settings*, «Enable custom SMTP»):

| Campo | De dónde sale | ¿Secreto? |
|---|---|---|
| Sender email (remitente) | Una dirección del dominio verificado, p. ej. `no-reply@<dominio>` | No |
| Sender name | «PetLife» | No |
| Host | Lo da el proveedor | No |
| Port | Lo da el proveedor (normalmente 465 o 587) | No |
| Username | Lo da el proveedor | No |
| Password | Lo da el proveedor (contraseña SMTP o clave de API) | **Sí** |

**Reglas para estos datos:**
- La contraseña SMTP va **solo** en el panel de Supabase.
- Nunca va en `petlife-config.js`, en el repositorio, en `LEEME.md` ni en este informe.
- El sitio no necesita ninguna variable nueva: el correo lo manda Supabase, no el frontend ni Netlify.

**Pasos:**
1. Crear la cuenta en el proveedor elegido.
2. **Verificar el dominio del remitente** con los registros SPF, DKIM y DMARC que pida el proveedor. Se agregan en el DNS del dominio.
   - Esto exige tener un dominio propio. `*.netlify.app` no sirve como remitente.
   - Por eso este paso depende de decidir el dominio (sección 8).
3. Apagar el **seguimiento de clics** (link tracking) en el proveedor. La documentación de plantillas advierte que reescribe los enlaces de los correos de Supabase y los deja sin funcionar.
4. En Supabase: **Authentication → Emails → SMTP Settings → Enable custom SMTP**. Llenar los campos de la tabla y guardar.
5. Ir a **Authentication → Rate Limits**.
   - Con SMTP propio, Supabase arranca en 30 correos por hora.
   - Subirlo según el volumen esperado y el límite del plan del proveedor (correos por día y por mes).
6. Revisar las plantillas en **Authentication → Emails → Templates** (ver abajo).
7. Comprobar: crear una cuenta de prueba desde el sitio (sección 6, pasos 1 y 2) con un correo que **no** sea de un miembro del equipo de Supabase. Si llega el correo de confirmación, el SMTP funciona.

**Plantillas que usa PetLife hoy:**

| Plantilla de Supabase | Cuándo la usa el sitio |
|---|---|
| Confirm sign up | Al crear cuenta con correo y contraseña (la confirmación es obligatoria) |
| Magic link | Al pedir «entrar con enlace por correo» |
| Reset password | **Nunca:** el sitio no tiene recuperación de contraseña |
| Invite user, Change email, Reauthentication | **Nunca:** el sitio no las usa |

**Sobre las plantillas:**
- No pude ver su texto actual: no tengo acceso al panel. Si siguen las de fábrica, están en inglés.
- Traducirlas al español es configuración, no código. Si el equipo decide hacerlo, se editan en el mismo panel.
- El botón de cada plantilla debe seguir usando `{{ .ConfirmationURL }}`.
- No sé con certeza qué plantilla recibe una persona **nueva** que pide el enlace por correo; la documentación no lo dice. Revisar ambas.

### 5.2 Site URL y Redirect URLs · Pendiente de configuración externa · Bloqueante

**Cómo funcionan** (según la [documentación oficial](https://supabase.com/docs/guides/auth/redirect-urls)):

| Concepto | Qué es | Valor para PetLife hoy |
|---|---|---|
| **Site URL** | Dirección por defecto cuando el código no indica a dónde regresar. Supabase dice que es clave para confirmaciones y recuperación de contraseña | `https://clever-figolla-deaa6d.netlify.app` |
| **Redirect URLs** | Lista de direcciones permitidas para `emailRedirectTo`. La que mande el sitio debe coincidir con alguna | Ver la lista recomendada abajo |
| URL del sitio principal | Donde está publicado el sitio | `https://clever-figolla-deaa6d.netlify.app` |
| URLs de vistas previas | Netlify publica cada despliegue también en `https://<id>--clever-figolla-deaa6d.netlify.app` | Las cubre el patrón `*--` |
| URL de confirmación de correo | La que manda `signUp`: la página actual sin `#` | `…/mi-petlife.html` o `…/mi-petlife` |
| URL del enlace para entrar | La que manda `signInWithOtp`: la página actual sin `#` | Igual que la anterior |
| URL de recuperación de contraseña | No aplica: el sitio no tiene ese flujo | — |

**Lista recomendada de Redirect URLs** (dos entradas, nada más):

```
https://clever-figolla-deaa6d.netlify.app/**
https://*--clever-figolla-deaa6d.netlify.app/**
```

**Evaluación del patrón que pidió el equipo, `https://*--clever-figolla-deaa6d.netlify.app/**`:**
- **El formato es válido.**
  - La documentación define `*` como «cualquier secuencia de caracteres sin separadores» y `**` como «cualquier secuencia».
  - Los separadores son `.` y `/`.
- **Cubre las vistas previas esperadas:**
  - `6b184bb38f57cb1da24e2d5c--…` (un despliegue);
  - `deploy-preview-12--…`;
  - `main--…`.
  - Ninguno de esos prefijos lleva `.` ni `/`.
- **No cubre el sitio principal**, porque exige `--`. Por eso hace falta la primera entrada.
- **Es más seguro que el ejemplo de la documentación.** La documentación de Supabase usa `https://**--mi_org.netlify.app/**`, que también acepta `https://evil.example/x--clever-figolla-deaa6d.netlify.app/`. Esa es una dirección ajena, y aceptarla permitiría redirigir el inicio de sesión a otro sitio. Con un solo `*` no pasa.
- **No hace falta** agregar `http://localhost…` en producción: las pruebas locales usan el proyecto de prueba.
- **No hace falta** agregar `petlify.netlify.app` hasta que el equipo decida el dominio.

**Simulación:** [redirect-urls.mjs](redirect-urls.mjs) aplica las reglas documentadas a 12 direcciones; la lista recomendada da lo esperado en las 12. **Es una simulación, no una prueba contra Supabase.**

**Lo que no está documentado:** la página de Supabase no explica cómo trata los `?…` de la dirección. La simulación supone que `**` también los cubre. Se confirma con la cuenta de prueba (sección 6, paso 2).

**Pasos para aplicarla:**
1. Supabase → proyecto `xwdanvbtxykuzrhyhkfj` → **Authentication → URL Configuration**.
2. **Site URL:** `https://clever-figolla-deaa6d.netlify.app`, sin `/` al final.
3. **Redirect URLs:** borrar lo que no sea de PetLife y dejar solo las dos entradas de arriba.
   - El equipo dijo que ya había agregado su dominio; no pude ver qué quedó.
4. Guardar.
5. Comprobar con la sección 6, paso 2: el enlace de confirmación debe regresar a `mi-petlife.html` con la sesión iniciada. Si regresa a la portada, la dirección no estaba en la lista y Supabase usó la Site URL.
6. **Cuando se decida el dominio definitivo:** cambiar la Site URL y agregar `https://<dominio>/**`. Quitar las entradas de `clever-figolla-deaa6d` solo cuando ese sitio deje de usarse.

## 6. Procedimiento de la cuenta de prueba · Pendiente de configuración externa

**Reglas:**
- El correo es de una bandeja que controla el equipo.
- Todos los datos son ficticios: nombre «Cuenta de prueba PetLife» y perro «Prueba».
- Ningún dato de clientes.
- La contraseña no se escribe en este informe, ni en el repositorio, ni en un archivo dentro de la carpeta del proyecto. Se guarda en el gestor de contraseñas del equipo.

**Cómo crearla.** Hay dos caminos:
- **Camino A, desde el sitio.** Verifica registro y confirmación. Necesita que el correo llegue, así que:
  - o el correo es de un **miembro del equipo** del proyecto en Supabase (el correo incluido solo manda a ellos, 2 por hora);
  - o ya está configurado el SMTP propio (sección 5.1).
- **Camino B, desde el panel.** Supabase → **Authentication → Users → Add user → Create new user**: correo, contraseña y **Auto Confirm User** marcado.
  - No manda correo.
  - La ficha de cliente se crea igual, por el disparador `al_registrarse`.
  - **No** verifica los pasos 1 y 2; esos quedan pendientes hasta tener SMTP.

**Para comprobar el aislamiento entre cuentas** hacen falta **dos** cuentas de prueba: A y B.

| Paso | Qué hacer | Resultado esperado |
|---|---|---|
| 1. Registro | Camino A: en `mi-petlife.html` → Crear cuenta → correo del equipo, contraseña de 8 o más caracteres, aceptar el aviso | Mensaje de que llegará un correo para confirmar; no entra todavía |
| 2. Confirmación | Abrir el correo «Confirm sign up» y su enlace | Regresa a `…/mi-petlife.html` **con la sesión iniciada**. Esto también comprueba las Redirect URLs |
| 3. Inicio de sesión | Cerrar sesión y entrar con correo y contraseña | Aparece el panel con «Salir» |
| 4. Persistencia | Recargar la página (F5) | Sigue con la sesión iniciada |
| 5. Mi PetLife | Recorrer resumen, mascotas, suscripción, pedidos, alimento y cuenta | Abren sin errores; sin suscripción ni pedidos |
| 6. Información propia | Agregar el perro ficticio «Prueba», recargar y abrir en otro navegador con la misma cuenta | El perro aparece en los dos (vive en la base, no solo en el navegador) |
| 7. Cierre de sesión | Pulsar «Salir» | Regresa al acceso; en el navegador ya no quedan perros ni datos de la cuenta |
| 8. Después de salir | Recargar y abrir `mi-petlife.html` | Pide iniciar sesión; no muestra datos de la cuenta |
| 9. Recuperar contraseña | — | **No aplica:** el sitio no tiene ese flujo. Probar en su lugar «entrar con enlace por correo» (plantilla Magic link) cuando haya SMTP |

**Suscripción de prueba: no recomendada en producción.**
- El flujo actual solo crea una suscripción al registrar un pedido (`crear_pedido`).
- Eso crea un pedido «pendiente de pago» en la base de producción y un envío al formulario `pedidos` de Netlify.
- No hay cobro, pero sí un pedido falso entre los datos reales.
- Ese flujo ya se verifica en el proyecto de prueba (área `real`).
- Si el equipo aun así lo quiere en producción, es **decisión del equipo**, y el pedido debe llevar «PRUEBA» en el nombre.

**Aislamiento entre cuentas** (con A y B; A ya tiene el perro «Prueba»):
1. Entrar como B en `mi-petlife.html`.
2. En la consola del navegador (F12), pegar:

   ```js
   const c = await PetlifeNucleo.sb(), yo = (await c.auth.getUser()).data.user.id;
   for (const t of ['customers', 'pets', 'subscriptions', 'orders', 'notifications', 'notification_preferences']) {
     const { data, error } = await c.from(t).select('*');
     console.log(t, error ? 'error ' + error.code : data.length + ' filas · ajenas: ' + data.filter(f => (f.customer_id || f.id) !== yo).length);
   }
   ```

3. **Esperado:** en todas las tablas, «ajenas: 0». B no ve el perro de A. `customers` y `notification_preferences` traen solo la fila de B.
4. Esto solo lee. Las políticas RLS ya se revisaron sin sesión (28/28 en [la auditoría](auditoria-supabase-produccion.md)); esta prueba las comprueba **con** sesión.

**Prueba de humo con la cuenta**, cuando exista:

```
PL_HUMO_CORREO=<correo> PL_HUMO_CLAVE=<contraseña> node herramientas/pruebas/humo.mjs https://clever-figolla-deaa6d.netlify.app/
```

- Las variables se escriben en la terminal en ese momento; no se guardan en un archivo.
- La prueba solo lee: bloquea en el navegador toda escritura que no sea iniciar o cerrar sesión.
- Con eso, los 2 casos «sin verificar» de la prueba de humo quedan cubiertos.

## 7. Procedimiento de respaldos · Pendiente de decisión del equipo · Bloqueante

**Situación.** En el plan gratuito, Supabase **no hace respaldos automáticos**. La documentación recomienda exportar con `supabase db dump` y guardar copias fuera de Supabase ([backups](https://supabase.com/docs/guides/platform/backups)).

**Hoy no existe ningún respaldo de la base de producción.** No generé ninguno: hace falta la contraseña de la base, que no tengo y no debe pasar por aquí.

### 7.1 Qué respaldar

| Qué | Cómo | ¿Datos personales? |
|---|---|---|
| **Base de datos**: esquema, políticas RLS, funciones, roles y datos (`public`, `analitica` y las cuentas de `auth`) | `supabase db dump` (abajo) | **Sí**, en cuanto haya clientes |
| **Storage** | No aplica: PetLife no usa Storage. Los respaldos de la base no incluyen archivos de Storage; si algún día se usa, hay que respaldarlo aparte | — |
| **Configuración de Supabase** que no está en la base (ver la lista de abajo) | Copiarla a mano en un documento del equipo | No (sin contraseñas) |
| **Código y configuración de Netlify** | La carpeta del proyecto, `netlify.toml` y los zips publicados (`herramientas/respaldos-zip/`) | No |

**Configuración de Supabase que hay que copiar a mano:**
- URL Configuration;
- proveedores y la opción Confirm email;
- largo mínimo de contraseña;
- plantillas de correo (copiar el texto);
- datos SMTP sin la contraseña;
- Rate Limits;
- Exposed schemas (solo `public`);
- región y plan.

**Del sitio de Netlify, anotar:**
- nombre del sitio;
- dominios;
- detección de formularios y sus notificaciones;
- nombres (no valores) de las variables de entorno.

### 7.2 Cómo generar el respaldo

**Dónde se hace:** en la computadora del responsable, **fuera de la carpeta del proyecto**. Si un `.sql` queda en la raíz del proyecto, `empaquetar.mjs` lo metería en el zip publicado.

**La cadena de conexión:**
- Está en Supabase → **Connect**.
- La documentación pide la conexión directa.
- Si la red no tiene IPv6, usar la del *Session pooler*.
- Lleva la contraseña de la base: escribirla solo en la terminal, nunca en un archivo del proyecto.

**Comandos** (tal como los da la [guía de respaldo y restauración](https://supabase.com/docs/guides/platform/migrating-within-supabase/backup-restore)):

```
supabase db dump --remote="<cadena de conexión>" -f roles.sql --role-only
supabase db dump --remote="<cadena de conexión>" -f schema.sql
supabase db dump --remote="<cadena de conexión>" -f data.sql --use-copy --data-only -x "storage.buckets_vectors" -x "storage.vector_indexes"
```

- Así escribe la guía la opción de conexión. En algunas versiones de la CLI se llama `--db-url`; revisar con `supabase db dump --help` antes del primer respaldo.
- La CLI usa Docker para correr `pg_dump`. Sin Docker, se puede usar `pg_dump` directamente, con una versión igual o mayor que la de la base.

**Verificación de integridad:**
1. Antes de respaldar, contar las filas en el SQL Editor de producción (solo lectura):
   ```sql
   select 'customers' t, count(*) from public.customers union all select 'pets', count(*) from public.pets
   union all select 'orders', count(*) from public.orders union all select 'order_items', count(*) from public.order_items
   union all select 'subscriptions', count(*) from public.subscriptions union all select 'subscription_changes', count(*) from public.subscription_changes
   union all select 'notifications', count(*) from public.notifications union all select 'products', count(*) from public.products
   union all select 'plans', count(*) from public.plans union all select 'auth.users', count(*) from auth.users;
   ```
2. Sacar la huella de cada archivo: `certutil -hashfile data.sql SHA256` en Windows, o `sha256sum data.sql`.
3. Anotar la fecha, las cuentas de filas y las huellas en el registro de respaldos del equipo.
4. **Restauración de prueba, nunca en producción:** restaurar en una base **local**. Por ejemplo, la de `supabase start`, que queda en `postgresql://postgres:postgres@127.0.0.1:54322/postgres`. Usar el comando de la guía:
   ```
   psql --single-transaction --variable ON_ERROR_STOP=1 --file roles.sql --file schema.sql --command "SET session_replication_role = replica" --file data.sql --dbname "<base local>"
   ```
   Luego repetir el conteo de filas en la base local. **Un respaldo cuenta como comprobado solo si las cuentas coinciden.**
5. **No restaurar en el proyecto de prueba:** pisaría los datos que usan las pruebas.

### 7.3 Dónde guardarlo, cada cuánto y quién

- **Dónde:**
  - Comprimir los tres `.sql` con cifrado (por ejemplo, 7-Zip con AES-256).
  - La contraseña del archivo va en el gestor de contraseñas del equipo.
  - Guardar dos copias en lugares distintos con acceso restringido, por ejemplo una unidad compartida del equipo y un disco externo.
  - Nunca en el repositorio, ni en la carpeta del proyecto, ni en un enlace público.
- **Cada cuánto:**
  - Uno **ahora**, como línea base: el esquema y los 11 productos y 2 planes.
  - Uno **antes y después** de cada migración.
  - **Antes de abrir al público**, uno el día anterior a la apertura.
  - Con clientes, al menos uno diario. Que sea diario o semanal lo decide el equipo según el volumen.
- **Quién:** **decisión del equipo**. Hace falta una persona responsable y otra de respaldo. No asigno nombres.

### 7.4 Riesgos de pérdida de datos

- Sin respaldo, un error al correr una migración, un borrado accidental o un problema del proyecto pierden todos los pedidos y cuentas. En el plan gratuito, Supabase no ofrece restaurar desde su panel.
- **Pausa por inactividad:** el plan gratuito pausa los proyectos que no se usan. La reanudación se hace desde el panel. El número de días no aparece en las páginas consultadas; revisar el aviso en el panel de Supabase.
- **Datos personales:** un respaldo mal guardado es una fuga de datos personales.
- Las contraseñas de las cuentas viajan en el respaldo solo como hash. Aun así, el archivo es sensible.

## 8. Inventario de referencias a `petlify.netlify.app` · Pendiente de decisión del equipo

**Conteo de hoy (8/12):**
- **98 apariciones en 10 archivos del repositorio.**
- **52 apariciones dentro del zip publicado.**

La cifra de «45» de informes anteriores no coincide con ninguna forma de contarlas que pude reproducir. Este conteo la reemplaza.

**Estado del dominio anterior:**
- `petlify.netlify.app` **sigue en línea** con una versión anterior de PetLife (responde 200).
- Esa versión no tiene `petlife-config.js`.
- Su `/media/portada/golden-og.jpg` da 404.
- **Efecto hoy:** quien comparta `clever-figolla-deaa6d.netlify.app` en redes ve una vista previa sin imagen (la imagen apunta a ese 404). Además, los buscadores reciben como dirección oficial (`canonical`) el sitio viejo.

| Archivo | Apariciones | Tipo | ¿Funcional? | ¿Cambiar al confirmar el dominio? |
|---|---|---|---|---|
| `index.html`, línea 11: `og:url` | 1 | Metadatos | Sí: enlace al compartir | **Sí** |
| `index.html`, línea 12: `og:image` | 1 | Metadatos | Sí: imagen al compartir (hoy da 404) | **Sí** |
| `index.html`, línea 16: `canonical` | 1 | Metadatos | Sí: dirección oficial para buscadores | **Sí** |
| `index.html`, línea 33: JSON-LD | 39 | Metadatos (datos estructurados) | Sí: lo leen los buscadores. Ids, enlaces e imágenes de la organización, el sitio y los 11 productos | **Sí** |
| `confianza.html`, líneas 8 y 11: `canonical` y `og:image` | 2 | Metadatos | Sí | **Sí** |
| `sitemap.xml` | 2 | Configuración para buscadores | Sí | **Sí** |
| `robots.txt` | 1 | Configuración para buscadores | Sí: dice dónde está el sitemap | **Sí** |
| `llms.txt` | 3 | Recurso estático (guía para asistentes de IA) | Sí: enlaces de ejemplo | **Sí** |
| `academico.html`, línea 38 | 2 | Enlace visible en la entrega académica | Sí: enlace | **Sí**, si la entrega debe apuntar al sitio vigente; si es texto histórico de lo entregado, lo decide el equipo |
| `LEEME.md` | 2 | Documentación | No | Ya no da instrucciones con ese dominio; queda como mención histórica |
| `herramientas/portada3d-respaldo/index.html` | 42 | Respaldo de la portada anterior | No se publica | **No:** es un respaldo histórico |
| `informe-general.md` y `procedimiento-despliegue-y-reversion.md` | 2 | Documentación de auditoría | No | **No:** registran lo que se encontró en su momento |

**Categorías sin apariciones:**
- **Código JavaScript:** el JavaScript no usa el dominio. Las direcciones de regreso de Auth se arman con la página actual.
- **Correos:** el sitio no tiene plantillas propias.
- **Pruebas:** ninguna prueba depende del dominio.

**Cuando el equipo confirme el dominio:**
1. Reemplazar solo las filas marcadas **Sí** (52 apariciones en 6 archivos publicados: todas las del zip). No hacer un reemplazo global, porque cambiaría también respaldos e informes históricos.
2. Actualizar la Site URL y las Redirect URLs (sección 5.2).
3. Decidir qué pasa con el sitio `petlify.netlify.app`: redirigirlo al nuevo, darlo de baja o dejarlo. Hoy publica una versión vieja del proyecto. **Decisión del equipo.**
4. Correr la suite, empaquetar y revisar con el inventario y la prueba de humo antes de publicar.

No reemplacé ninguna referencia: el dominio no está confirmado.

## 9. Pruebas realizadas y resultados

| Tipo | Prueba | Resultado |
|---|---|---|
| **Local** | Área `navegacion`, con las 3 pruebas nuevas de formularios | 40 aprobadas · 0 fallidas · 2 sin verificar (redirecciones 301, que solo existen en Netlify) |
| **Local** | Suite completa (todas las áreas menos `real`) | 340 aprobadas · 1 parcial · 0 fallidas · 14 sin verificar. Antes de esta tarea: 337/1/0/14; las 3 nuevas son las de formularios. El parcial es el de siempre (tamaño de los módulos, P3) |
| **Local** | Inventario del zip publicado contra el repositorio | 18/19: la única diferencia es `inicio.js`, la corrección sin publicar. Era lo esperado |
| **Simulado** | [redirect-urls.mjs](redirect-urls.mjs), reglas de comodines de Supabase | 12/12 casos como se esperaba. No es una prueba contra Supabase |
| **Simulado** | `aviso` con respuesta 200 y 404 (se reemplaza `fetch` dentro de la página) | Aprobado. No sale nada a Netlify |
| **Supabase real** | `/auth/v1/settings` de producción (lectura pública) | Registro abierto, confirmación obligatoria, solo correo |
| **Supabase real** | Auditoría de solo lectura (28/28) y prueba de humo (21/0/2) | Del 8/12, antes de esta tarea; no se repitieron porque nada de Supabase cambió |
| **Netlify real** | Encabezados y HTML del sitio publicado | CSP limitada a producción; detección de formularios activa |
| **Netlify real** | `petlify.netlify.app` | En línea con una versión anterior; su imagen para compartir da 404 |
| **No hecho** | Notificaciones de formularios, SMTP, Redirect URLs reales, cuenta de prueba, respaldo y restauración | Requieren a una persona con acceso (secciones 4 a 7) |

No hubo cambios visuales, así que no fue necesario revisar a 390 y 1440 px. El área `responsive` de la suite completa sí los revisa.

**Evidencia:**
- [suite-local-pendientes-operativos.log](suite-local-pendientes-operativos.log)
- [inventario-tras-correccion-aviso.md](inventario-tras-correccion-aviso.md)
- [humo/resultados-sitio-principal.md](humo/resultados-sitio-principal.md)

## 10. Riesgos que siguen abiertos

| Riesgo | Clasificación |
|---|---|
| Sin pasarela de pagos no se puede cobrar; ningún pedido se marca como pagado | **Bloqueante para apertura comercial** |
| Sin SMTP propio, los clientes no reciben el correo de confirmación y no pueden activar su cuenta | **Bloqueante para apertura comercial** · Pendiente de configuración externa |
| Si las Redirect URLs no incluyen el sitio, la confirmación regresa a la portada sin sesión, o falla | **Bloqueante para apertura comercial** · Pendiente de configuración externa |
| No existe ningún respaldo de la base de producción, y el plan gratuito no los hace | **Bloqueante para apertura comercial** · Pendiente de decisión del equipo |
| Dominio sin decidir: la `canonical`, el JSON-LD y las imágenes para compartir apuntan al sitio viejo (imagen 404) | **Bloqueante para apertura comercial** · Pendiente de decisión del equipo |
| El sitio viejo `petlify.netlify.app` sigue público con una versión anterior | Pendiente de decisión del equipo |
| Si nadie configura la notificación, un pedido o un aviso puede llegar sin que el equipo se entere | Pendiente de configuración externa |
| La corrección de `aviso` no está publicada; el sitio en línea todavía puede decir «Listo» si Netlify rechaza el envío. Hoy la detección está activa, así que el riesgo es bajo | Pendiente de autorización para publicar |
| El código no tiene control de versiones (la carpeta no es un repositorio Git); si se daña la carpeta, la única copia son los zips publicados | Pendiente de decisión del equipo |
| La sesión con cuenta real no se ha probado en producción (humo 2 sin verificar) | Pendiente de configuración externa (cuenta de prueba) |
| El aviso de privacidad sigue marcado «Borrador» | Pendiente de decisión del equipo |
| La pausa por inactividad del plan gratuito puede dejar el sitio sin cuentas hasta que alguien lo reanude | Pendiente de decisión del equipo (plan) |

---

## Actualización del 8 de diciembre (tarde)

### Lo que informó el equipo
- **Notificaciones de Netlify, URL Configuration y SMTP:** hechas.
  - No puedo verlas desde fuera de los paneles.
  - El SMTP y las Redirect URLs se comprueban con la cuenta de prueba (sección 6, pasos 1 y 2), creada desde el sitio con un correo que no sea de un miembro del equipo de Supabase.
- **Dominio definitivo:** `https://petl1f3.netlify.app`. Es decisión del equipo.

### Lo que encontré en `petl1f3.netlify.app` · Verificado
- **Es otro sitio de Netlify**, distinto de `clever-figolla-deaa6d`.
- **Tiene un paquete de producción anterior** (Supabase `xwdanvbtxykuzrhyhkfj`, pagos en desarrollo):
  - su CSP permite `https://*.supabase.co`, porque se subió el zip que todavía llevaba `netlify.toml`;
  - sus formularios siguen con `data-netlify` (4), es decir, **la detección de formularios está apagada en ese sitio**.
- **Las notificaciones configuradas en `clever-figolla-deaa6d` no se aplican a `petl1f3`.** Cada sitio de Netlify tiene sus propios formularios y notificaciones.
- **Lo que sí funciona allí:** las redirecciones 301 y la imagen para compartir (`/media/portada/golden-og.jpg` da 200).

### Cambios en local (no publicados)
- **Dominio:** cambié `petlify.netlify.app` por `petl1f3.netlify.app` en los 6 archivos publicados: 52 apariciones.
  - Archivos: `index.html` (metadatos y JSON-LD), `confianza.html`, `sitemap.xml`, `robots.txt`, `llms.txt` y `academico.html`.
  - El JSON-LD sigue siendo válido.
  - No toqué los respaldos ni los informes históricos.
- **Redirect URLs:** `redirect-urls.mjs` ahora revisa la lista con el dominio final; 17/17 casos como se esperaba (simulación).
- **Zip rearmado:** `petlife-netlify-produccion.zip` lleva el dominio nuevo y la corrección de `aviso`.
  - Inventario: 19/19.
  - El anterior, que es el publicado en `clever-figolla`, quedó en `herramientas/respaldos-zip/petlife-netlify-produccion-20261208-1132.zip`.
- **Pruebas:**
  - `navegacion`: 40 aprobadas, 0 fallidas.
  - `calidad`, primera corrida: 1 fallida («no cargó axe»: axe-core no se descargó del CDN).
  - `calidad`, segunda corrida: 24 aprobadas, 1 parcial, 0 fallidas.

### Para que `petl1f3.netlify.app` quede como sitio definitivo (requiere autorización y una persona con acceso)
1. Subir el zip nuevo **al sitio `petl1f3`**: *Deploys → Drag and drop*.
2. En ese sitio, activar **Form detection** y volver a subir el zip, o comprobar que aparecen los tres formularios.
3. Configurar en ese sitio las **notificaciones** de `pedidos` y `aviso` (sección 4.2).
4. En Supabase → URL Configuration:
   - **Site URL:** `https://petl1f3.netlify.app`.
   - **Redirect URLs:** agregar `https://petl1f3.netlify.app/**` y `https://*--petl1f3.netlify.app/**`.
   - Las de `clever-figolla-deaa6d` se quitan cuando ese sitio deje de usarse.
5. Decidir qué pasa con `clever-figolla-deaa6d` y con `petlify.netlify.app`: dejarlos como prueba, darlos de baja, o borrar su contenido y dejar solo una redirección.
6. Correr `node herramientas/pruebas/humo.mjs https://petl1f3.netlify.app/`, que solo lee.
