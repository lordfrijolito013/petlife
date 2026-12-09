# Auditoría de solo lectura del Supabase de producción

- Fecha: 7/12/2026, 11:35:49 p.m. (hora de Hermosillo)
- Proyecto: `xwdanvbtxykuzrhyhkfj` (de petlife-config.produccion.js), con la clave publishable y sin sesión
- Resultado: 28 de 28 comprobaciones como se esperaba · lecturas repetidas por cortes de red: 0
- No se escribió nada: los PATCH van sobre un id inexistente y todos los negó el servidor; cotizar_caja no escribe.

| Comprobación | Esperado | Obtenido | |
|---|---|---|---|
| Leer products sin sesión | 11 filas | 11 filas | Aprobado |
| Leer plans sin sesión | 2 filas | 2 filas | Aprobado |
| Leer ajustes sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer customers sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer pets sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer orders sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer order_items sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer subscriptions sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer subscription_changes sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer notifications sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer notification_preferences sin sesión | negado (42501) | 401 42501 | Aprobado |
| Leer events sin sesión | negado (42501) | 401 42501 | Aprobado |
| Cambiar subscriptions sin sesión (PATCH) | negado (42501) | 401 42501 | Aprobado |
| Cambiar orders sin sesión (PATCH) | negado (42501) | 401 42501 | Aprobado |
| Cambiar order_items sin sesión (PATCH) | negado (42501) | 401 42501 | Aprobado |
| Cambiar pets sin sesión (PATCH) | negado (42501) | 401 42501 | Aprobado |
| Cambiar customers sin sesión (PATCH) | negado (42501) | 401 42501 | Aprobado |
| Llamar guardar_mascota sin sesión | negado (42501) | 401 42501 | Aprobado |
| Llamar responder_propuesta sin sesión | negado (42501) | 401 42501 | Aprobado |
| Llamar crear_pedido sin sesión | negado (42501) | 401 42501 | Aprobado |
| Llamar cambiar_suscripcion sin sesión | negado (42501) | 401 42501 | Aprobado |
| Llamar recotizar_suscripcion sin sesión | negado (42501) | 401 42501 | Aprobado |
| Llamar ajuste sin sesión | negado (42501) | 401 42501 | Aprobado |
| cotizar_caja con 60 kg | peso_invalido (máximo 38 kg) | 400 peso_invalido | Aprobado |
| Paridad sitio = servidor (cotizar_caja) | 504 iguales | 504 iguales | Aprobado |
| Auth: correo y contraseña activos | sí | sí | Aprobado |
| Auth: confirmación de correo obligatoria | sí (mailer_autoconfirm = false) | sí | Aprobado |
| Auth: otros proveedores | ninguno | ninguno | Aprobado |

Lo que esta auditoría no puede ver sin una sesión ni acceso al panel: el aislamiento entre dos cuentas (probado con el mismo SQL en el proyecto de prueba),
la configuración de SMTP, las URL de redirección, los límites de Auth, el plan y los respaldos.
