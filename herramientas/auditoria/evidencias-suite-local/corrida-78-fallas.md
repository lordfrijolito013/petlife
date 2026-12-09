# Resultados de las pruebas de PetLife

7/12/2026, 7:44:07 p.m. · 542 s · 168 aprobadas, 0 parciales, 78 fallidas, 7 no verificadas

| Área | Prueba | Estado | Prioridad | Detalle |
|---|---|---|---|---|
| Navegación | index.html: enlaces a secciones de la misma página | APROBADO |  | 72 enlaces internos |
| Navegación | index.html: enlaces a otras páginas y archivos del sitio | APROBADO |  | 3 destinos |
| Técnico | index.html: sin errores de consola ni solicitudes fallidas al cargar | APROBADO |  |  |
| Navegación | confianza.html: enlaces a secciones de la misma página | APROBADO |  | 9 enlaces internos |
| Navegación | confianza.html: enlaces a otras páginas y archivos del sitio | APROBADO |  | 23 destinos |
| Técnico | confianza.html: sin errores de consola ni solicitudes fallidas al cargar | APROBADO |  |  |
| Navegación | mi-petlife.html: enlaces a secciones de la misma página | APROBADO |  | 12 enlaces internos |
| Navegación | mi-petlife.html: enlaces a otras páginas y archivos del sitio | APROBADO |  | 10 destinos |
| Técnico | mi-petlife.html: sin errores de consola ni solicitudes fallidas al cargar | APROBADO |  |  |
| Navegación | academico.html: enlaces a secciones de la misma página | APROBADO |  | 44 enlaces internos |
| Navegación | academico.html: enlaces a otras páginas y archivos del sitio | APROBADO |  | 23 destinos |
| Técnico | academico.html: sin errores de consola ni solicitudes fallidas al cargar | APROBADO |  |  |
| Navegación | Enlaces externos (Profeco, leyes, fuentes, redes) | NO VERIFICADO |  | No se abrieron uno por uno: dependen de sitios de terceros. |
| Navegación | Menú de escritorio: #como-funciona | APROBADO |  |  |
| Navegación | Menú de escritorio: #la-caja | APROBADO |  |  |
| Navegación | Menú de escritorio: #planes | FALLIDO | P1 | la sección quedó en y=-132 |
| Navegación | Menú de escritorio: Mi PetLife abre su página | APROBADO |  |  |
| Navegación | Botón Atrás del navegador regresa a la página anterior | APROBADO |  |  |
| Navegación | Celular: el botón Menú abre el menú | APROBADO |  |  |
| Navegación | Celular: Esc cierra el menú | APROBADO |  |  |
| Navegación | Celular, menú: #arma-su-plan | APROBADO |  |  |
| Navegación | Celular, menú: #la-caja | APROBADO |  |  |
| Navegación | Celular, menú: #planes | APROBADO |  |  |
| Navegación | Celular, menú: #como-funciona | APROBADO |  |  |
| Navegación | Celular, menú: #tranquilidad | APROBADO |  |  |
| Navegación | Celular, menú: #derechos | APROBADO |  |  |
| Navegación | Celular, menú: #preguntas | APROBADO |  |  |
| Navegación | Celular, menú: #encuesta | APROBADO |  |  |
| Navegación | Celular, menú: #blog | APROBADO |  |  |
| Navegación | Celular, menú: #aviso | APROBADO |  |  |
| Navegación | Ruta vieja ?ir=la-caja lleva a #la-caja | APROBADO |  |  |
| Navegación | Ruta vieja ?desde=landing lleva a #arma-su-plan | APROBADO |  |  |
| Navegación | Ruta vieja ?ir=derechos lleva a #derechos | APROBADO |  |  |
| Navegación | Ruta inexistente responde 404 | APROBADO |  |  |
| Navegación | Página 404 propia con estilos y regreso al sitio, también en una ruta anidada | APROBADO |  |  |
| Navegación | Redirecciones 301 de netlify.toml (/landing, /productos, /legal) | NO VERIFICADO |  | Solo funcionan en Netlify; en local se probaron los destinos (?ir=, ?desde=). |
| Navegación | Pantalla de carga se quita sola | APROBADO |  | oculta |
| Navegación | Celular (360 px): mi-petlife.html muestra sus 4 enlaces (con Arma su plan) sin tapar el contenido | APROBADO |  |  |
| Navegación | Celular (360 px): confianza.html muestra sus 4 enlaces (con Arma su plan) sin tapar el contenido | APROBADO |  |  |
| Catálogo | Carga los 11 productos con precio y foto | APROBADO |  |  |
| Catálogo | Todas las fotos del catálogo y de las fichas existen | APROBADO |  | 22 imágenes |
| Catálogo | Las fotos se ven al desplazarse (cargan de verdad) | APROBADO |  |  |
| Catálogo | Búsqueda por marca, sin acentos y por varias palabras | APROBADO |  |  |
| Catálogo | Sin resultados: mensaje y botón para limpiar | APROBADO |  |  |
| Catálogo | Categoría "alimento" | APROBADO |  |  |
| Catálogo | Categoría "premios" | APROBADO |  |  |
| Catálogo | Categoría "higiene" | APROBADO |  |  |
| Catálogo | Categoría "juguetes" | APROBADO |  |  |
| Catálogo | Categoría "paseo" | APROBADO |  |  |
| Catálogo | Filtro por marca | APROBADO |  |  |
| Catálogo | Filtro por precio | APROBADO |  |  |
| Catálogo | Filtros de etapa y "sensible a la res" | APROBADO |  |  |
| Catálogo | Ordenar por precio (asc) | APROBADO |  |  |
| Catálogo | Ordenar por precio (desc) | APROBADO |  |  |
| Catálogo | Ordenar por nombre | APROBADO |  |  |
| Catálogo | Ficha completa: abre, muestra etiqueta, envío, fuente y se cierra con Esc | FALLIDO | P1 | Esc no la cerró |
| Catálogo | Productos relacionados abren su ficha | APROBADO |  |  |
| Catálogo | Cantidad en la ficha: no acepta 0, negativos ni más de 20; el precio se actualiza | APROBADO |  |  |
| Catálogo | Enlace directo ?producto=kong abre su ficha | APROBADO |  |  |
| Catálogo | Enlace a un producto que no existe no rompe la página | APROBADO |  |  |
| Catálogo | Estados "cargando" y "error" del catálogo | NO VERIFICADO |  | El catálogo viene en datos.js con la página (no hay petición que pueda tardar o fallar). Con Supabase tampoco se lee de la base. |
| Catálogo | Selección de presentaciones | NO VERIFICADO |  | Cada producto tiene una sola presentación (la que vende la tienda); no hay selector que probar. |
| Catálogo | Producto no disponible: se explica cómo se confirma la existencia | APROBADO |  |  |
| Configurador computadora | 1. Nombre vacío: muestra el error y no avanza | APROBADO |  |  |
| Configurador computadora | 2. Nombre válido avanza a la raza | APROBADO |  |  |
| Configurador computadora | 3. Mestizo pide el tamaño antes de avanzar | APROBADO |  |  |
| Configurador computadora | 4. Fecha de nacimiento futura no deja avanzar | APROBADO |  |  |
| Configurador computadora | 5. Edad válida y sexo (opcional) | APROBADO |  |  |
| Configurador computadora | 6. Peso: el control no acepta valores fuera de 0.5 a 25 kg | APROBADO |  |  |
| Configurador computadora | 6b. Un solo progreso visible: etapas y "Pregunta n de 5"; el contador queda para lector de pantalla | APROBADO |  |  |
| Configurador computadora | 7. Actividad avanza sola al elegirla | APROBADO |  |  |
| Configurador computadora | 7b. El resumen lleva a cada pregunta: tocar "Peso" regresa a esa pregunta con el foco en ella | APROBADO |  |  |
| Configurador computadora | 8. Necesidades: exige contestar "no le cae bien" | APROBADO |  |  |
| Configurador computadora | 9. Preferencias, restricciones, objetivo y alimento actual se guardan | APROBADO |  |  |
| Configurador computadora | 10. Resultado: línea de tiempo y caja con su alimento de cachorro | APROBADO |  |  |
| Configurador computadora | 10b. La caja dice con qué datos se calculó la porción; tocar uno lo corrige y regresa a la caja | APROBADO |  |  |
| Configurador computadora | 11. Plan: exige elegir uno; el resumen dice cada cuánto llega y se cobra | APROBADO |  |  |
| Configurador computadora | 12. Pasaporte y guardar el perfil en Mi PetLife | APROBADO |  |  |
| Configurador computadora | 12b. Descargar el pasaporte genera un PNG de 1080 × 1350 con su nombre | APROBADO |  |  |
| Configurador computadora | 13. Al recargar la página sigue donde iba | APROBADO |  |  |
| Configurador computadora | 14. Editar: regresar a una etapa y cambiar el peso actualiza la porción | APROBADO |  |  |
| Configurador computadora | 15. Sin desborde horizontal | APROBADO |  |  |
| Técnico | Configurador computadora: sin errores de consola | APROBADO |  |  |
| Configurador celular | 1. Nombre vacío: muestra el error y no avanza | APROBADO |  |  |
| Configurador celular | 2. Nombre válido avanza a la raza | APROBADO |  |  |
| Configurador celular | 3. Mestizo pide el tamaño antes de avanzar | APROBADO |  |  |
| Configurador celular | 4. Fecha de nacimiento futura no deja avanzar | APROBADO |  |  |
| Configurador celular | 5. Edad válida y sexo (opcional) | APROBADO |  |  |
| Configurador celular | 6. Peso: el control no acepta valores fuera de 0.5 a 25 kg | APROBADO |  |  |
| Configurador celular | 6b. Un solo progreso visible: etapas y "Pregunta n de 5"; el contador queda para lector de pantalla | APROBADO |  |  |
| Configurador celular | 7. Actividad avanza sola al elegirla | APROBADO |  |  |
| Configurador celular | 7b. El resumen lleva a cada pregunta: tocar "Peso" regresa a esa pregunta con el foco en ella | APROBADO |  |  |
| Configurador celular | 8. Necesidades: exige contestar "no le cae bien" | APROBADO |  |  |
| Configurador celular | 9. Preferencias, restricciones, objetivo y alimento actual se guardan | APROBADO |  |  |
| Configurador celular | 10. Resultado: línea de tiempo y caja con su alimento de cachorro | APROBADO |  |  |
| Configurador celular | 10b. La caja dice con qué datos se calculó la porción; tocar uno lo corrige y regresa a la caja | APROBADO |  |  |
| Configurador celular | 11. Plan: exige elegir uno; el resumen dice cada cuánto llega y se cobra | APROBADO |  |  |
| Configurador celular | 12. Pasaporte y guardar el perfil en Mi PetLife | APROBADO |  |  |
| Configurador celular | 12b. Descargar el pasaporte genera un PNG de 1080 × 1350 con su nombre | APROBADO |  |  |
| Configurador celular | 13. Al recargar la página sigue donde iba | APROBADO |  |  |
| Configurador celular | 14. Editar: regresar a una etapa y cambiar el peso actualiza la porción | APROBADO |  |  |
| Configurador celular | 15. Sin desborde horizontal | APROBADO |  |  |
| Técnico | Configurador celular: sin errores de consola | APROBADO |  |  |
| Configurador reglas | Adulto sensible a la res: no se le ofrece un alimento con res sin decirlo | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Configurador reglas | Cachorro sensible a la res: su alimento no lleva res según su etiqueta | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| compra | La prueba se interrumpió | FALLIDO | P1 | Error: TypeError: Cannot read properties of undefined (reading 'alimento')     at Object.ev (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/lib.mjs:53:35)     at async Module.default (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/compra-y-panel.mjs:11:18)     at async file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/correr.mjs:18:11 |
| Responsive | index.html a 1920 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 1920 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 1920 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 1920 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 1920 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 1920 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 1920 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 1920 px: sin texto cortado | APROBADO |  |  |
| Técnico | Responsive a 1920 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 1440 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 1440 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 1440 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 1440 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 1440 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 1440 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 1440 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 1440 px: sin texto cortado | APROBADO |  |  |
| Técnico | Responsive a 1440 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 1024 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 1024 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 1024 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 1024 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 1024 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 1024 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 1024 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 1024 px: sin texto cortado | APROBADO |  |  |
| Técnico | Responsive a 1024 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 768 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 768 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 768 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 768 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 768 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 768 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 768 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 768 px: sin texto cortado | APROBADO |  |  |
| Responsive | Hoja "carrito" a 768 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "producto" a 768 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "pago" a 768 px cabe en la pantalla | FALLIDO | P2 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Responsive | Hoja "menu" a 768 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "terminos" a 768 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Técnico | Responsive a 768 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | Hoja "carrito" a 390 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "producto" a 390 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "pago" a 390 px cabe en la pantalla | FALLIDO | P2 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Responsive | Hoja "menu" a 390 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "terminos" a 390 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Técnico | Responsive a 390 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | Hoja "carrito" a 360 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "producto" a 360 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "pago" a 360 px cabe en la pantalla | FALLIDO | P2 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Responsive | Hoja "menu" a 360 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Responsive | Hoja "terminos" a 360 px cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'click') |
| Técnico | Responsive a 360 px: sin errores de consola | APROBADO |  |  |
| Portada | Computadora: la foto carga en WebP, el texto a la izquierda y el perro a la derecha | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Portada | Los 3 puntos se ven sobre la foto; la tarjeta abre, se cierra con Esc (vuelve el foco) y con un clic afuera | FALLIDO | P1 | se ven 0 de 3 puntos |
| Portada | Con ratón, las capas siguen al cursor (la foto y las motas en sentidos opuestos) | FALLIDO | P2 | TypeError: Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'. |
| Portada | Botón principal lleva al configurador; el secundario a "Cómo funciona" | FALLIDO | P1 | No existe .h-texto .btn |
| Portada | Celular 390 px: foto arriba y texto abajo, botón visible, sin seguir al cursor | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Portada | Celular: los puntos abren su tarjeta dentro de la pantalla | FALLIDO | P1 | No existe .por-spot[data-i="2"] |
| Portada | Celular 360 px: foto arriba y texto abajo, botón visible, sin seguir al cursor | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Portada | Menos movimiento: sin animaciones ni parallax | FALLIDO | P1 | TypeError: Failed to execute 'getComputedStyle' on 'Window': parameter 1 is not of type 'Element'. |
| Portada | Si la foto no carga: queda un fondo de amanecer, sin puntos, y el texto se lee | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'classList') |
| Accesibilidad | index.html (claro): sin fallas graves de axe (WCAG 2.1 AA) | FALLIDO | P2 | meta-viewport ×1 (meta[name="viewport"]) |
| calidad | La prueba se interrumpió | FALLIDO | P1 | Error: SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document.     at Object.ev (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/lib.mjs:53:35)     at async Module.default (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/calidad.mjs:93:21)     at async file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/correr. |
| Cuentas | Sin sesión el panel va primero: barra compacta y el resumen se ve sin desplazarse | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Cuentas | "Crear cuenta" abre el formulario y "Ahora no" lo cierra y devuelve el foco | FALLIDO | P1 | No existe .mp-sesion [data-acceso="crear"] |
| Cuentas | Modo local: ofrece crear cuenta y dice que la cuenta vive en este navegador | FALLIDO | P1 | no hay formulario de crear cuenta |
| Cuentas | Modo local: crear cuenta pide correo válido, 8 caracteres y aceptar el aviso | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'focus') |
| Cuentas | Modo local: con datos correctos crea la cuenta e inicia sesión | FALLIDO | P1 | No existe .mp-entrar [name=privacidad] |
| Cuentas | Modo local: la contraseña no se guarda en texto | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Cuentas | Modo local: la sesión sigue al recargar y aparece en el pago | FALLIDO | P1 | se perdió la sesión al recargar |
| Cuentas | Modo local: cerrar sesión, contraseña equivocada y volver a entrar | FALLIDO | P1 | No existe .mp-salir |
| Cuentas | Modo local: no deja crear dos cuentas con el mismo correo | FALLIDO | P1 | No existe .mp-salir |
| Cuentas | Modo local: "Borrar mis datos" también borra las cuentas de este navegador | FALLIDO | P1 | No existe .mp-borrar-b |
| Cuentas | Con conexión lenta, lo que escribió no se borra cuando termina de cargar Supabase | FALLIDO | P1 | el formulario no aparece mientras carga Supabase |
| Cuentas | Con base conectada aparece "Crear cuenta" con correo, contraseña y aviso de privacidad | FALLIDO | P1 | no apareció el formulario |
| Cuentas | Crear cuenta valida correo, 8 caracteres y aviso antes de llamar a Supabase | FALLIDO | P1 | No existe .mp-entrar .btn |
| Cuentas | Crear cuenta: Supabase recibe el registro y la página pide confirmar el correo | FALLIDO | P1 | No existe .mp-entrar [name=privacidad] |
| Cuentas | Crear cuenta con un correo ya registrado o una contraseña débil da un mensaje claro | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'focus') |
| Cuentas | Si Supabase no contesta al iniciar sesión, a los 20 s lo dice y el botón vuelve a funcionar | FALLIDO | P2 | No existe [data-acceso="entrar"] |
| Cuentas | Iniciar sesión: conserva el correo, rechaza la contraseña equivocada y entra con la correcta | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'focus') |
| Cuentas | La sesión sigue al recargar y "Cerrar sesión" regresa al formulario | FALLIDO | P1 | se perdió la sesión al recargar |
| Cuentas | Entrar con un enlace al correo (sirve si olvidó su contraseña) | FALLIDO | P1 | No existe .mp-sesion [data-acceso="entrar"] |
| Cuentas | El formulario cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Técnico | Cuentas: sin errores de consola | APROBADO |  |  |
| Cuentas (celular) | Con conexión lenta, lo que escribió no se borra cuando termina de cargar Supabase | FALLIDO | P1 | el formulario no aparece mientras carga Supabase |
| Cuentas (celular) | Con base conectada aparece "Crear cuenta" con correo, contraseña y aviso de privacidad | FALLIDO | P1 | no apareció el formulario |
| Cuentas (celular) | Crear cuenta valida correo, 8 caracteres y aviso antes de llamar a Supabase | FALLIDO | P1 | No existe .mp-entrar .btn |
| Cuentas (celular) | Crear cuenta: Supabase recibe el registro y la página pide confirmar el correo | FALLIDO | P1 | No existe .mp-entrar [name=privacidad] |
| Cuentas (celular) | Crear cuenta con un correo ya registrado o una contraseña débil da un mensaje claro | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'focus') |
| Cuentas (celular) | Iniciar sesión: conserva el correo, rechaza la contraseña equivocada y entra con la correcta | FALLIDO | P1 | TypeError: Cannot read properties of null (reading 'focus') |
| Cuentas (celular) | La sesión sigue al recargar y "Cerrar sesión" regresa al formulario | FALLIDO | P1 | se perdió la sesión al recargar |
| Cuentas (celular) | Entrar con un enlace al correo (sirve si olvidó su contraseña) | FALLIDO | P1 | No existe .mp-sesion [data-acceso="entrar"] |
| Cuentas (celular) | El formulario cabe en la pantalla | FALLIDO | P2 | TypeError: Cannot read properties of null (reading 'getBoundingClientRect') |
| Técnico | Cuentas (celular): sin errores de consola | APROBADO |  |  |
| Integridad computadora | A. El perro guardado desde el configurador aparece en Mis perros con la misma porción, sin pedir guardarlo otra vez | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | B. Editar el peso propone la cotización nueva y no la aplica hasta que se acepta (M1, decisión 2) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | B. "Mantener la actual" deja la suscripción como estaba | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | B. Eliminar un perro con suscripción lo advierte, y la suscripción lo dice después (M2) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | B. Una suscripción cotizada con el perro de ejemplo lo dice (no se muestra como si fuera de su perro) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | C. "Hoy" usa la hora local: la fecha del bulto no se corre al día siguiente (M3) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad computadora | C. Formulario de perro: dos grupos, nombre obligatorio y peso fuera de rango con su mensaje | FALLIDO | P1 | No existe .mp-nuevo |
| Integridad computadora | C. "Configurar avisos" lleva directo a los avisos | FALLIDO | P3 | No existe .mp-acciones a[data-avisos] |
| Integridad computadora | D. Sin desborde horizontal en Mi PetLife | APROBADO |  |  |
| Técnico | Integridad computadora: sin errores de consola | APROBADO |  |  |
| Integridad celular | A. El perro guardado desde el configurador aparece en Mis perros con la misma porción, sin pedir guardarlo otra vez | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | B. Editar el peso propone la cotización nueva y no la aplica hasta que se acepta (M1, decisión 2) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | B. "Mantener la actual" deja la suscripción como estaba | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | B. Eliminar un perro con suscripción lo advierte, y la suscripción lo dice después (M2) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | B. Una suscripción cotizada con el perro de ejemplo lo dice (no se muestra como si fuera de su perro) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | C. "Hoy" usa la hora local: la fecha del bulto no se corre al día siguiente (M3) | FALLIDO | P1 | SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document. |
| Integridad celular | C. Formulario de perro: dos grupos, nombre obligatorio y peso fuera de rango con su mensaje | FALLIDO | P1 | No existe .mp-nuevo |
| Integridad celular | C. "Configurar avisos" lleva directo a los avisos | FALLIDO | P3 | No existe .mp-acciones a[data-avisos] |
| Integridad celular | D. Sin desborde horizontal en Mi PetLife | APROBADO |  |  |
| integridad | La prueba se interrumpió | FALLIDO | P1 | Error: No existe .mp-nuevo     at Object.clic (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/lib.mjs:83:19)     at async Module.default (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/integridad.mjs:121:66)     at async file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/correr.mjs:18:11 |
| remoto | La prueba se interrumpió | FALLIDO | P1 | Error: SecurityError: Failed to read the 'localStorage' property from 'Window': Access is denied for this document.     at Object.ev (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/lib.mjs:53:35)     at async Module.default (file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/remoto.mjs:71:5)     at async file:///C:/Users/fraij/projects/petlife/herramientas/pruebas/correr.mj |
| Servidor (PGlite) | El esquema, la semilla y la migración 2.2 se instalan; la migración se puede correr dos veces | APROBADO |  |  |
| Servidor (PGlite) | Prueba 1 · Crear mascota y suscripción: el servidor cotiza con la mascota guardada, igual que nucleo.js | APROBADO |  | $3076, cada 58 días, 155 g · pedido PL-00001 |
| Servidor (PGlite) | Prueba 1 · Cambiar el peso deja una propuesta; el precio vigente no cambia hasta aceptarla | APROBADO |  | 155 → 230 g, 58 → 39 días, $3076 → $3076; el pedido sigue en $3076 |
| Servidor (PGlite) | "Mantener la actual" quita la propuesta y no cambia el precio | APROBADO |  |  |
| Servidor (PGlite) | Prueba 2 · Otro usuario no puede leer, editar ni recotizar la mascota ni la suscripción ajenas | APROBADO |  |  |
| Servidor (PGlite) | Prueba 2 · Nadie fija precios ni edita tablas directo: solo con las funciones | APROBADO |  |  |
| Servidor (PGlite) | Prueba 3 · Datos inválidos se rechazan y no se guarda nada | APROBADO |  | 9 casos rechazados |
| Servidor (PGlite) | Prueba 6 · Concurrencia: un cambio con una versión vieja se rechaza (conflicto) y no pisa al otro | APROBADO |  |  |
| Servidor (PGlite) | Repetir la misma solicitud no duplica la propuesta ni el historial | APROBADO |  |  |
| Servidor (PGlite) | Si el catálogo cambió desde la propuesta, aceptar no aplica números que la persona no vio | APROBADO |  |  |
| Servidor (PGlite) | Prueba 5 · Paridad: nucleo.js y cotizar_caja dan la misma porción, frecuencia, precio y kit | APROBADO |  | 504 combinaciones iguales |
| Servidor (PGlite) | La edad en meses del servidor (hora de Hermosillo) es la misma regla que nucleo.js | APROBADO |  |  |
| Servidor (PGlite) | Prueba 6 con dos sesiones reales a la vez | NO VERIFICADO |  | PGlite tiene una sola conexión: se probó el conflicto de versión, no dos transacciones simultáneas. Requiere un Supabase real. |
| Servidor (PGlite) | Prueba 7 · Cerrar sesión y volver a entrar | NO VERIFICADO |  | Requiere Supabase Auth real. |
| Servidor (PGlite) | PostgREST y supabase-js contra la base | NO VERIFICADO |  | Las funciones se llamaron con SQL, no por la API HTTP de Supabase. Requiere un proyecto real. |