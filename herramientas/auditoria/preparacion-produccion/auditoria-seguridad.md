# Auditoría de seguridad

Fecha: 7 de diciembre de 2026, hora de Hermosillo.

## 1. Secretos y configuración

| Comprobación | Resultado | Evidencia |
|---|---|---|
| `service_role` en el frontend | Aprobado | Solo aparece en el comentario que prohíbe ponerla (`petlife-config.js` y `.produccion.js`) |
| Claves privadas en el repositorio publicado o en el zip | Aprobado | `inventario-zip.mjs` busca dentro de cada archivo `sk-ant-`, `sk-…`, JWT, `sb_secret_`, `service_role` asignada, `PL_*_CLAVE` y llaves PEM: ninguna |
| Clave del frontend | Aprobado | Producción usa la publishable `sb_publishable_-vt37…`, que es pública por diseño |
| Proyecto de prueba fuera del paquete de producción | Aprobado | `empaquetar.mjs --produccion` se niega si la URL es la de prueba. El inventario confirma que no hay ninguna referencia a `fqduxwefliwqvlutiaij` |
| Pruebas que escriben, nunca contra producción | Aprobado | `supabase-real.mjs` se detiene si `petlife-config.js` apunta a la URL de `petlife-config.produccion.js` |
| `pruebas.env`, con las contraseñas de las cuentas de prueba | **Corregido** | `.gitignore` solo ignoraba `.env` y `.env.*`; ahora también `*.env`. Nunca entró al zip (`empaquetar.mjs` excluye cualquier `.env`) |
| Variables de entorno de Netlify | No aplica | Ninguna es necesaria. El asistente de IA está apagado y, con el despliegue por zip, Netlify no publica funciones |

## 2. Encabezados HTTP

**Antes:** el sitio solo tenía `nosniff` y `Referrer-Policy`, y la suite marcaba la prueba como parcial.

**Ahora** están en `netlify.toml`, de donde salen `_headers` y los encabezados del servidor de pruebas:

| Encabezado | Valor y motivo |
|---|---|
| `X-Frame-Options: DENY` y `frame-ancestors 'none'` | Nadie puede incrustar el sitio: protege el inicio de sesión del clickjacking |
| `Permissions-Policy` | Cámara, micrófono, ubicación, pagos y USB apagados (el sitio no los usa) |
| `Content-Security-Policy` | `default-src 'self'`. Scripts: el sitio y jsDelivr (three.js de los planes 3D). Estilos y fuentes: Google Fonts. Conexiones: el sitio y **solo el proyecto Supabase del paquete** (el empaquetador cambia `*.supabase.co` por ese proyecto). Además `object-src 'none'`, `base-uri 'self'` y `form-action 'self'` |

**Cómo se verificó:**
- El servidor de las pruebas ahora manda estos mismos encabezados, y una violación de la CSP cuenta como error. Se comprobó con un script externo bloqueado.
- **Suite completa con la CSP:** 337 aprobadas, 1 parcial, 0 fallidas y 14 sin verificar. Ninguna violación en las 4 páginas ni en los 6 anchos, incluidos `cuentas`, `remoto` y `real`.
- **Prueba de humo del paquete de producción,** con su `_headers` exacto: ninguna violación.

**Observación:**
- La CSP todavía permite `'unsafe-inline'` en scripts y estilos. Cada página tiene scripts en línea y atributos `onload` y `style`.
- Quitarlo requiere hashes por página y mover dos atributos `onload` a archivos.
- Riesgo residual: un XSS podría ejecutar código en línea. Los datos que pinta el sitio son de la propia cuenta, así que no hay contenido de otros usuarios.

## 3. Supabase (análisis del SQL y verificación)

| Punto | Resultado |
|---|---|
| RLS activo en las 12 tablas; permisos revocados de `anon` y `authenticated` al inicio | Aprobado (SQL); producción niega todas las lecturas sin sesión (42501) |
| Cada política filtra por `auth.uid()`; ninguna usa `true` salvo el registro de eventos | Aprobado |
| Pedidos, partidas, suscripciones y propuestas: el cliente solo lee | Aprobado: no hay permisos de `insert`, `update` ni `delete`. En producción, los PATCH sin sesión se niegan |
| Precio calculado en el servidor | Aprobado: `crear_pedido` y `cotizar_caja` leen `products` y `ajustes`. En la prueba real, el precio de $1 que mandó el navegador se ignoró |
| Pedidos históricos inalterables | Aprobado: no hay permisos de escritura y `orders` tiene `on delete restrict`. Recotizar no toca pedidos (verificado en `real`: el pedido sigue en $3,076) |
| Funciones `security definer` | Aprobado: todas fijan `search_path`. Las privadas revocan `public` y `anon`; `recotizar_suscripcion` y `ajuste` no se pueden llamar desde la API (producción: 42501). Solo `cotizar_caja` es pública, y no escribe |
| `events`: cualquiera puede insertar | **Observación:** sin límite de frecuencia, alguien podría llenar la tabla. Cada fila está limitada (nombre con patrón y `props` de hasta 2 KB). Mitigación posible: un límite en la base o mover el registro a una función con límite |
| Borrar perros | El cliente puede borrar los suyos; la suscripción queda con `pet_id` vacío y la interfaz lo advierte |
| Borrar la cuenta de un cliente con pedidos | Falla por `restrict`. Las solicitudes de cancelación de datos (ARCO) tienen que atenderse a mano |

**Aislamiento entre dos cuentas:** verificado contra Supabase real en el proyecto de prueba, con el mismo SQL; la cuenta B tuvo 16 intentos y todos se rechazaron. En producción no se crearon cuentas, por la regla de no usar credenciales de producción en pruebas automatizadas.

## 4. Autenticación en producción

Esto es lo que se ve desde fuera, con `/auth/v1/settings`:
- Proveedor de correo activo.
- Registro abierto.
- **Confirmación de correo obligatoria.**
- Ningún otro proveedor.

**Pendiente** (requiere el panel o una cuenta controlada):
- SMTP propio. Hasta donde se sabe, el correo por defecto de Supabase solo llega a miembros del equipo y con un límite bajo por hora.
- Site URL y Redirect URLs.
- Límites de intentos.
- Un inicio de sesión real en producción.

En el proyecto de prueba ya se verificaron con Auth real: entrada, salida, persistencia al recargar, sesión inválida y errores. El **registro de cuentas nuevas** solo se probó con el Auth imitado de `cuentas`; contra Auth real queda pendiente, y depende del SMTP.
