# Pruebas contra Supabase real

- Fecha: 7/12/2026, 11:38:39 p.m. (hora de Hermosillo)
- Entorno: proyecto de prueba `fqduxwefliwqvlutiaij`, sitio servido en local y Chrome sin interfaz; dos cuentas de prueba (A y B), sin datos de clientes
- Cortes de red hacia Supabase durante la corrida (lecturas repetidas): 7 (UND_ERR_CONNECT_TIMEOUT)
- Inicios de sesión que el sitio tuvo que repetir porque el servidor tardó más de 20 s: 0
- Resultado: 23 aprobadas, 1 fallidas, 0 no verificadas

| Escenario | Resultado | Evidencia o error |
|---|---|---|
| API · Fase 4 · Las dos cuentas de prueba inician sesión con Supabase Auth y la misma cuenta abre dos sesiones independientes | APROBADO |  |
| API · Fase 6 · Luna (9 kg) y su suscripción Esencial: el servidor cotiza igual que el sitio | APROBADO | 155 g al día, cada 58 días, $3076 por caja |
| API · Fase 6 · 9 → 15 kg deja una propuesta igual a la del sitio; "Mantener" no cambia nada | APROBADO | propuesta 155 → 230 g, 58 → 39 días; rechazada |
| API · Fase 6 · Cambio de edad: nueva propuesta; al aceptarla aplica desde la siguiente caja y el pedido ya hecho no cambia | APROBADO | 15 kg, 14 meses: 230 g, cada 39 días, $2930; el pedido sigue en $3076 |
| API · Fase 6 · Plan Compañía: el servidor cobra lo mismo que el sitio (con consumibles por piezas) y vuelve a Esencial | APROBADO | Compañía $3362 (kit $2031) |
| API · Fase 6 · Paridad en el servidor real: las 504 combinaciones de cotizar_caja coinciden con el sitio | APROBADO | 504 iguales |
| API · Fase 5 · La cuenta B no ve, no edita ni acepta nada de la cuenta A | APROBADO | 16 intentos rechazados (400, 404, 403) |
| API · Fase 5 · El servidor ignora el precio que manda el navegador y rechaza cantidades inválidas | APROBADO | jerky × 2 a $69 (el navegador mandó $1) · pedido PL-00068 en estado pendiente_pago |
| API · Fase 3/8 · Datos inválidos y sesión inválida se rechazan; el perro no cambia | APROBADO | token alterado: 401 PGRST301; sin sesión: 401 |
| API · Fase 7 · Concurrencia real: dos sesiones de A guardan a la vez con la misma versión; gana una y la otra recibe conflicto | APROBADO | ganó la primera (10 kg); ganó la primera (10 kg) |
| navegador · Fase 4 · Iniciar sesión con la cuenta A en el sitio real y ver los datos de Supabase | APROBADO | 1 perro(s); $3076, 155 g |
| navegador · Fase 6 · Editar el peso en el sitio deja la propuesta en Supabase; aceptarla la aplica | APROBADO | 155 → 230 g |
| navegador · Fase 7 · Dos navegadores con la cuenta A: el segundo en guardar recibe conflicto, no pisa al primero y puede reintentar | APROBADO | 16 se conservó; 17 entró al reintentar · 18 se conservó; 19 entró al reintentar |
| navegador · Fase 8 · Sin conexión: el sitio lo dice, conserva lo escrito y "Reintentar" guarda al volver la red | APROBADO | No hay conexión con el servidor |
| navegador · Fase 4 · Sesión inválida: el servidor rechaza el cambio, el sitio pide volver a entrar y no finge que guardó | APROBADO | Tu sesión terminó. Vuelve a entrar en Mi PetLife. No se guardó ningún cambio. Reintentar |
| navegador · Fase 4/8 · Cerrar sesión borra los datos de la cuenta de este navegador; al volver a entrar se recuperan sin duplicados | APROBADO | recuperados 1 perro(s) y la suscripción; B no vio nada de A |
| Técnico · Supabase real · navegador: sin errores de JavaScript | APROBADO |  |
| navegador (celular) · Fase 4 · Iniciar sesión con la cuenta A en el sitio real y ver los datos de Supabase | APROBADO | 1 perro(s); $3076, 155 g |
| navegador (celular) · Fase 6 · Editar el peso en el sitio deja la propuesta en Supabase; aceptarla la aplica | APROBADO | 155 → 230 g |
| navegador (celular) · Fase 7 · Dos navegadores con la cuenta A: el segundo en guardar recibe conflicto, no pisa al primero y puede reintentar | APROBADO | 16 se conservó; 17 entró al reintentar · 18 se conservó; 19 entró al reintentar |
| navegador (celular) · Fase 8 · Sin conexión: el sitio lo dice, conserva lo escrito y "Reintentar" guarda al volver la red | APROBADO | No hay conexión con el servidor |
| navegador (celular) · Fase 4 · Sesión inválida: el servidor rechaza el cambio, el sitio pide volver a entrar y no finge que guardó | APROBADO | Tu sesión terminó. Vuelve a entrar en Mi PetLife. No se guardó ningún cambio. Reintentar |
| navegador (celular) · Fase 4/8 · Cerrar sesión borra los datos de la cuenta de este navegador; al volver a entrar se recuperan sin duplicados | FALLIDO | red: UND_ERR_CONNECT_TIMEOUT en GET /rest/v1/pets |
| Técnico · Supabase real · navegador (celular): sin errores de JavaScript | APROBADO |  |
