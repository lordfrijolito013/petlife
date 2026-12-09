# Procedimiento de despliegue y reversión de PetLife

Este procedimiento lo sigue **una persona del equipo con acceso a Netlify y a Supabase**. Claude no publica nada.

Datos que se usan:
- **Proyecto de producción:** `xwdanvbtxykuzrhyhkfj`, solo con su clave publishable.
- **Proyecto de prueba:** `fqduxwefliwqvlutiaij`. Es el único contra el que corren las pruebas que escriben.

## 0. Antes de empezar: decisiones que bloquean

Si alguna sigue sin responder, no se publica para clientes:

| Decisión | Responsable |
|---|---|
| Pedidos sin pasarela: se publican y el equipo cobra por fuera, o se espera la pasarela | Equipo |
| Dominio definitivo (hoy el sitio usa `https://petlify.netlify.app` en el canonical y los metadatos) | Equipo |
| SMTP propio en Supabase, para que los correos de confirmación lleguen a los clientes | Equipo |
| Plan de Supabase y respaldos (el plan gratuito no tiene respaldos descargables y se pausa tras una semana sin uso) | Equipo |
| S9: más de 120 días entre cajas | Equipo (sin esta decisión, el servidor rechaza esos casos) |

## 1. Respaldo y estado de producción

1. **Netlify:** en Deploys, anota cuál es el deploy publicado. Es el punto al que se regresa si algo falla.
2. **Supabase:**
   - **Plan Pro:** Database → Backups. Confirma que hay un respaldo de hoy.
   - **Plan gratuito:** respaldo manual con `pg_dump` y la contraseña de la base, desde el equipo de una persona del equipo. La contraseña nunca se pone en el repositorio.
3. **Zips:** el zip anterior queda en `herramientas/respaldos-zip/`; `empaquetar.mjs` lo copia solo.

## 2. Migraciones

Producción tiene aplicados `esquema.sql`, `semilla.sql` y `migracion-2.2.sql`. Se verificó el 7/12/2026 con lecturas sin sesión:
- 11 productos y 2 planes.
- Tablas privadas negadas.
- Funciones privadas negadas.
- 504 cotizaciones iguales al sitio.

Para volver a comprobarlo: `node herramientas/pruebas/auditar-produccion.mjs`. Solo lee y no escribe nada.

**Migraciones futuras:**
1. Primero en el proyecto de prueba.
2. Luego corre ahí `correr.mjs real`.
3. Después en producción, con respaldo previo.

## 3. Autenticación y RLS

1. En Supabase → Authentication → URL Configuration:
   - **Site URL** = dominio definitivo.
   - **Redirect URLs** = dominio definitivo y dominio de la vista previa.
2. **Email:** proveedor activo y confirmación de correo encendida. Así está hoy; se verificó con `/auth/v1/settings`.
3. **SMTP propio** configurado. Prueba: crea una cuenta con un correo del equipo y confirma que llega el correo.
4. **RLS:** `auditar-produccion.mjs` comprueba que una llamada sin sesión no lee ni escribe. El aislamiento entre dos cuentas se probó con el mismo SQL en el proyecto de prueba (`correr.mjs real`: la cuenta B tuvo 16 intentos, todos rechazados). En producción no se crean cuentas de prueba para eso.

## 4. Paquete y variables de entorno

1. Arma el paquete con `node herramientas/empaquetar.mjs --produccion`.
   - Se niega a armarlo si `petlife-config.produccion.js` apunta al proyecto de prueba.
   - Escribe en la consola el proyecto que lleva el paquete.
   - Limita la CSP a ese proyecto.
2. Revisa el inventario con `node herramientas/pruebas/inventario-zip.mjs petlife-netlify-produccion.zip`.
3. **Netlify, variables de entorno:** ninguna es necesaria hoy. El asistente de IA está apagado y, con el despliegue por zip, Netlify no publica funciones.
4. **Netlify, formularios:** activa la detección de formularios (Forms → Enable form detection) para que llegue el aviso de cada pedido al equipo.

## 5. Vista previa

1. Crea un **sitio aparte** en Netlify, por ejemplo `petlife-vista-previa`, y arrastra ahí `petlife-netlify-produccion.zip`.
2. Agrega su dominio a las Redirect URLs de Supabase (paso 3.1). Para los deploys de vista previa de Netlify sirve el comodín `https://*--<nombre-del-sitio>.netlify.app/**`.

## 6. Pruebas de humo, en la vista previa

1. Corre `node herramientas/pruebas/humo.mjs https://<vista-previa>.netlify.app/`.
   - Solo lee: bloquea en el navegador toda escritura que no sea iniciar o cerrar sesión.
   - Contesta ella misma los eventos de analítica para no enviarlos.
   - Recorre portada, menú, planes, catálogo, carrito (solo en el navegador), configurador, la cotización del sitio contra el servidor, Mi PetLife y "sin conexión", a 1440 y 390 px.
2. Para probar entrar, leer y salir, crea **una** cuenta controlada con datos ficticios y corre `PL_HUMO_CORREO=… PL_HUMO_CLAVE=… node herramientas/pruebas/humo.mjs <url>`.
3. Los resultados y las capturas quedan en `herramientas/auditoria/preparacion-produccion/humo/`.

## 7. Escritorio y celular

Además de las capturas de la prueba de humo, abre la vista previa en un celular real y en una computadora. Revisa:
- Portada, menú y "Arma su plan" hasta el pasaporte.
- Carrito sin pagar.
- Mi PetLife.

Mide con Lighthouse (móvil): es el caso 8 de los no verificados.

## 8. Registros y errores

- **Netlify:** Deploys → el deploy → Deploy log, sin advertencias de `_headers` ni `_redirects`.
- **Supabase:** Logs → API y Auth, sin errores 5xx tras las pruebas de humo.
- **Navegador:** consola sin errores ni violaciones de CSP; la prueba de humo las cuenta.

## 9. Publicación definitiva (solo con autorización explícita)

1. En el sitio de producción de Netlify, arrastra el **mismo** zip que pasó la vista previa.
2. Repite la prueba de humo contra el dominio definitivo.

## 10. Reversión

| Qué falló | Cómo se regresa | Tiempo |
|---|---|---|
| El sitio publicado | Netlify → Deploys → el deploy anotado en el paso 1 → **Publish deploy**. Netlify guarda todos los deploys | Inmediato |
| No hay deploy anterior en Netlify | Arrastra el zip de `herramientas/respaldos-zip/` | Minutos |
| Configuración de Auth | Regresa Site URL y Redirect URLs a los valores anotados | Minutos |
| Una migración futura | Restaura el respaldo del paso 1. Las migraciones de PetLife son aditivas y no borran datos, pero una restauración sí descarta lo escrito después del respaldo | Según el plan |
| Proyecto de producción equivocado en el paquete | `empaquetar.mjs --produccion` lo impide si es el de prueba. Si ya se publicó, regresa el deploy (primera fila) | Inmediato |

Después de revertir, corre la prueba de humo contra el sitio y anota en este archivo qué pasó y cuándo.
