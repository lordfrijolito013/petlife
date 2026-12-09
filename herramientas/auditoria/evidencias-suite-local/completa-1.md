# Resultados de las pruebas de PetLife

7/12/2026, 9:27:33 p.m. · 915 s · 335 aprobadas, 2 parciales, 1 fallidas, 14 no verificadas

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
| Navegación | Menú de escritorio: #planes | APROBADO |  |  |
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
| Configurador reglas | Adulto sensible a la res: no se le ofrece un alimento con res sin decirlo | APROBADO |  |  |
| Configurador reglas | Cachorro sensible a la res: su alimento no lleva res según su etiqueta | APROBADO |  |  |
| Carrito | Agregar el mismo producto dos veces suma cantidad (no duplica la línea) | APROBADO |  |  |
| Carrito | Subtotal, envío de $353 y total correctos | APROBADO |  |  |
| Carrito | Más, menos y quitar actualizan la cantidad y el total | APROBADO |  |  |
| Carrito | El carrito sigue ahí al recargar | APROBADO |  |  |
| Pedido | Paso 1 vacío: marca los campos y no avanza | APROBADO |  |  |
| Pedido | Correo y teléfono inválidos se rechazan | APROBADO |  |  |
| Pedido | Nombre de puros espacios se rechaza | APROBADO |  |  |
| Pedido | Teléfono de puros espacios se rechaza | APROBADO |  |  |
| Pedido | Paso 2: código postal fuera de Hermosillo se rechaza | APROBADO |  |  |
| Pedido | Paso 4: exige método y aceptar privacidad; nunca pide tarjeta | APROBADO |  |  |
| Pedido | Registrar: queda "pago pendiente", el total coincide y se vacía el carrito | APROBADO |  |  |
| Pedido | Plan Compañía: envío incluido, kit una vez y consentimiento de cobro obligatorio | APROBADO |  |  |
| Técnico | Carrito y pedido: sin errores de consola | APROBADO |  |  |
| Mi PetLife | Pestaña resumen abre su sección | APROBADO |  |  |
| Mi PetLife | Pestaña mascotas abre su sección | APROBADO |  |  |
| Mi PetLife | Pestaña suscripcion abre su sección | APROBADO |  |  |
| Mi PetLife | Pestaña pedidos abre su sección | APROBADO |  |  |
| Mi PetLife | Pestaña alimento abre su sección | APROBADO |  |  |
| Mi PetLife | Pestaña cuenta abre su sección | APROBADO |  |  |
| Mi PetLife | Pedidos: aparecen los dos pedidos con estado, importe y detalle | APROBADO |  |  |
| Mi PetLife | Suscripción: saltar caja, reanudar y cambiar de plan; persiste al recargar | APROBADO |  |  |
| Mi PetLife | Suscripción: cancelar pide confirmación y queda cancelada | APROBADO |  |  |
| Mi PetLife | Mis perros: validaciones de nombre, fecha y peso | APROBADO |  |  |
| Mi PetLife | Mis perros: crear, editar, recargar y eliminar | APROBADO |  |  |
| Mi PetLife | Alimento: calcula cuántos días le quedan | APROBADO |  |  |
| Mi PetLife | Cuenta: correo inválido se rechaza; datos válidos se guardan | APROBADO |  |  |
| Mi PetLife | Avisos: empiezan apagados y el cambio persiste | APROBADO |  |  |
| Mi PetLife | Borrar mis datos: pide confirmación y deja todo vacío | APROBADO |  |  |
| Técnico | Mi PetLife: sin errores de consola | APROBADO |  |  |
| Carrito (celular) | Agregar el mismo producto dos veces suma cantidad (no duplica la línea) | APROBADO |  |  |
| Carrito (celular) | Subtotal, envío de $353 y total correctos | APROBADO |  |  |
| Carrito (celular) | Más, menos y quitar actualizan la cantidad y el total | APROBADO |  |  |
| Carrito (celular) | El carrito sigue ahí al recargar | APROBADO |  |  |
| Pedido (celular) | Paso 1 vacío: marca los campos y no avanza | APROBADO |  |  |
| Pedido (celular) | Correo y teléfono inválidos se rechazan | APROBADO |  |  |
| Pedido (celular) | Nombre de puros espacios se rechaza | APROBADO |  |  |
| Pedido (celular) | Teléfono de puros espacios se rechaza | APROBADO |  |  |
| Pedido (celular) | Paso 2: código postal fuera de Hermosillo se rechaza | APROBADO |  |  |
| Pedido (celular) | Paso 4: exige método y aceptar privacidad; nunca pide tarjeta | APROBADO |  |  |
| Pedido (celular) | Registrar: queda "pago pendiente", el total coincide y se vacía el carrito | APROBADO |  |  |
| Pedido (celular) | Plan Compañía: envío incluido, kit una vez y consentimiento de cobro obligatorio | APROBADO |  |  |
| Técnico | Carrito y pedido (celular): sin errores de consola | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña resumen abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña mascotas abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña suscripcion abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña pedidos abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña alimento abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pestaña cuenta abre su sección | APROBADO |  |  |
| Mi PetLife (celular) | Pedidos: aparecen los dos pedidos con estado, importe y detalle | APROBADO |  |  |
| Mi PetLife (celular) | Suscripción: saltar caja, reanudar y cambiar de plan; persiste al recargar | APROBADO |  |  |
| Mi PetLife (celular) | Suscripción: cancelar pide confirmación y queda cancelada | APROBADO |  |  |
| Mi PetLife (celular) | Mis perros: validaciones de nombre, fecha y peso | APROBADO |  |  |
| Mi PetLife (celular) | Mis perros: crear, editar, recargar y eliminar | APROBADO |  |  |
| Mi PetLife (celular) | Alimento: calcula cuántos días le quedan | APROBADO |  |  |
| Mi PetLife (celular) | Cuenta: correo inválido se rechaza; datos válidos se guardan | APROBADO |  |  |
| Mi PetLife (celular) | Avisos: empiezan apagados y el cambio persiste | APROBADO |  |  |
| Mi PetLife (celular) | Borrar mis datos: pide confirmación y deja todo vacío | APROBADO |  |  |
| Técnico | Mi PetLife (celular): sin errores de consola | APROBADO |  |  |
| Mi PetLife | Datos en la cuenta en cualquier equipo | NO VERIFICADO |  | El sitio no tiene Supabase conectado (petlife-config.js vacío): la cuenta y los datos viven en el navegador (probado en Cuentas) y así se dice en pantalla. Con Supabase de prueba se prueba en Cuentas. |
| Seguridad | Políticas RLS funcionando contra una base real | NO VERIFICADO |  | No hay base conectada. Solo se revisó el esquema (supabase/esquema.sql); la prueba anterior del equipo contra Postgres no se pudo repetir aquí. |
| Pedido | Aviso del pedido al equipo (formulario de Netlify) | NO VERIFICADO |  | Solo funciona publicado en Netlify; en local el sitio lo omite a propósito. |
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
| Responsive | Hoja "carrito" a 768 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "producto" a 768 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "pago" a 768 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "menu" a 768 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "terminos" a 768 px cabe en la pantalla | APROBADO |  |  |
| Técnico | Responsive a 768 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 390 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 390 px: sin texto cortado | APROBADO |  |  |
| Responsive | Hoja "carrito" a 390 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "producto" a 390 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "pago" a 390 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "menu" a 390 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "terminos" a 390 px cabe en la pantalla | APROBADO |  |  |
| Técnico | Responsive a 390 px: sin errores de consola | APROBADO |  |  |
| Responsive | index.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | index.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | mi-petlife.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | mi-petlife.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | confianza.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | confianza.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | academico.html a 360 px: sin scroll horizontal | APROBADO |  |  |
| Responsive | academico.html a 360 px: sin texto cortado | APROBADO |  |  |
| Responsive | Hoja "carrito" a 360 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "producto" a 360 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "pago" a 360 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "menu" a 360 px cabe en la pantalla | APROBADO |  |  |
| Responsive | Hoja "terminos" a 360 px cabe en la pantalla | APROBADO |  |  |
| Técnico | Responsive a 360 px: sin errores de consola | APROBADO |  |  |
| Portada | Computadora: la foto carga en WebP, el texto a la izquierda y el perro a la derecha | APROBADO |  | golden-1600.webp |
| Portada | Los 3 puntos se ven sobre la foto; la tarjeta abre, se cierra con Esc (vuelve el foco) y con un clic afuera | APROBADO |  |  |
| Portada | Con ratón, las capas siguen al cursor (la foto y las motas en sentidos opuestos) | APROBADO |  | foto -11.4 px, motas 18.0 px |
| Portada | Botón principal lleva al configurador; el secundario a "Cómo funciona" | APROBADO |  |  |
| Portada | Celular 390 px: foto arriba y texto abajo, botón visible, sin seguir al cursor | APROBADO |  |  |
| Portada | Celular: los puntos abren su tarjeta dentro de la pantalla | APROBADO |  |  |
| Portada | Celular 360 px: foto arriba y texto abajo, botón visible, sin seguir al cursor | APROBADO |  |  |
| Portada | Menos movimiento: sin animaciones ni parallax | APROBADO |  |  |
| Portada | Si la foto no carga: queda un fondo de amanecer, sin puntos, y el texto se lee | APROBADO |  |  |
| Accesibilidad | index.html (claro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | index.html (oscuro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | mi-petlife.html (claro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | mi-petlife.html (oscuro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | confianza.html (claro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | confianza.html (oscuro): sin fallas graves de axe (WCAG 2.1 AA) | APROBADO |  |  |
| Accesibilidad | Teclado: "Saltar al contenido" es lo primero y el foco se ve | APROBADO |  |  |
| Accesibilidad | Teclado: las hojas atrapan el foco y Esc regresa al botón que las abrió | APROBADO |  |  |
| Rendimiento | Inicio a 1440 px: peso, solicitudes y LCP | APROBADO |  | 223 KB en 21 solicitudes (foto de portada 88 KB), LCP 1884 ms, DOM listo 446 ms con red simulada de 16 Mb/s |
| Rendimiento | Inicio a 390 px: peso, solicitudes y LCP | APROBADO |  | 245 KB en 21 solicitudes (foto de portada 110 KB), LCP 1196 ms, DOM listo 438 ms con red simulada de 16 Mb/s |
| Rendimiento | Tiempos reales en Netlify y en un celular real | NO VERIFICADO |  | Se midió en local con red simulada; falta una medición con Lighthouse sobre el sitio publicado. |
| Seguridad | Ninguna clave secreta en el sitio | APROBADO |  |  |
| Seguridad | La función del asistente lee su clave del servidor, no del sitio | APROBADO |  |  |
| Seguridad | El esquema de Supabase activa RLS en cada tabla con datos de clientes | APROBADO |  | 11 tablas (revisión del archivo, no de una base en vivo) |
| Seguridad | Encabezados de seguridad en Netlify | PARCIAL | P3 | Tiene nosniff y Referrer-Policy; faltan Content-Security-Policy, X-Frame-Options/frame-ancestors, Permissions-Policy |
| Técnico | Archivos sin uso publicados | APROBADO |  |  |
| Técnico | Tamaño de los módulos | PARCIAL | P3 | recorrido.js 766 líneas, mi-petlife.js 537 líneas, inicio.js 476 líneas, tienda.js 452 líneas, nucleo.js 403 líneas |
| Cuentas | Sin sesión el panel va primero: barra compacta y el resumen se ve sin desplazarse | APROBADO |  | resumen en y=291 |
| Cuentas | "Crear cuenta" abre el formulario y "Ahora no" lo cierra y devuelve el foco | APROBADO |  |  |
| Cuentas | Modo local: ofrece crear cuenta y dice que la cuenta vive en este navegador | APROBADO |  |  |
| Cuentas | Modo local: crear cuenta pide correo válido, 8 caracteres y aceptar el aviso | APROBADO |  |  |
| Cuentas | Modo local: con datos correctos crea la cuenta e inicia sesión | APROBADO |  |  |
| Cuentas | Modo local: la contraseña no se guarda en texto | APROBADO |  |  |
| Cuentas | Modo local: la sesión sigue al recargar y aparece en el pago | APROBADO |  |  |
| Cuentas | Modo local: cerrar sesión, contraseña equivocada y volver a entrar | APROBADO |  |  |
| Cuentas | Modo local: no deja crear dos cuentas con el mismo correo | APROBADO |  |  |
| Cuentas | Modo local: "Borrar mis datos" también borra las cuentas de este navegador | APROBADO |  |  |
| Cuentas | Con conexión lenta, lo que escribió no se borra cuando termina de cargar Supabase | APROBADO |  |  |
| Cuentas | Con base conectada aparece "Crear cuenta" con correo, contraseña y aviso de privacidad | APROBADO |  |  |
| Cuentas | Crear cuenta valida correo, 8 caracteres y aviso antes de llamar a Supabase | APROBADO |  |  |
| Cuentas | Crear cuenta: Supabase recibe el registro y la página pide confirmar el correo | APROBADO |  |  |
| Cuentas | Crear cuenta con un correo ya registrado o una contraseña débil da un mensaje claro | APROBADO |  |  |
| Cuentas | Si Supabase no contesta al iniciar sesión, a los 20 s lo dice y el botón vuelve a funcionar | APROBADO |  |  |
| Cuentas | Iniciar sesión: conserva el correo, rechaza la contraseña equivocada y entra con la correcta | APROBADO |  |  |
| Cuentas | La sesión sigue al recargar y "Cerrar sesión" regresa al formulario | APROBADO |  |  |
| Cuentas | Entrar con un enlace al correo (sirve si olvidó su contraseña) | APROBADO |  |  |
| Cuentas | El formulario cabe en la pantalla | APROBADO |  |  |
| Técnico | Cuentas: sin errores de consola | APROBADO |  |  |
| Cuentas (celular) | Con conexión lenta, lo que escribió no se borra cuando termina de cargar Supabase | APROBADO |  |  |
| Cuentas (celular) | Con base conectada aparece "Crear cuenta" con correo, contraseña y aviso de privacidad | APROBADO |  |  |
| Cuentas (celular) | Crear cuenta valida correo, 8 caracteres y aviso antes de llamar a Supabase | APROBADO |  |  |
| Cuentas (celular) | Crear cuenta: Supabase recibe el registro y la página pide confirmar el correo | APROBADO |  |  |
| Cuentas (celular) | Crear cuenta con un correo ya registrado o una contraseña débil da un mensaje claro | APROBADO |  |  |
| Cuentas (celular) | Iniciar sesión: conserva el correo, rechaza la contraseña equivocada y entra con la correcta | APROBADO |  |  |
| Cuentas (celular) | La sesión sigue al recargar y "Cerrar sesión" regresa al formulario | APROBADO |  |  |
| Cuentas (celular) | Entrar con un enlace al correo (sirve si olvidó su contraseña) | APROBADO |  |  |
| Cuentas (celular) | El formulario cabe en la pantalla | APROBADO |  |  |
| Técnico | Cuentas (celular): sin errores de consola | APROBADO |  |  |
| Integridad computadora | A. El perro guardado desde el configurador aparece en Mis perros con la misma porción, sin pedir guardarlo otra vez | APROBADO |  | 155 g al día en los dos |
| Integridad computadora | B. Editar el peso propone la cotización nueva y no la aplica hasta que se acepta (M1, decisión 2) | APROBADO |  | 155 → 230 g al día, 58 → 39 días, precio 3076 → 3076 |
| Integridad computadora | B. "Mantener la actual" deja la suscripción como estaba | APROBADO |  |  |
| Integridad computadora | B. Eliminar un perro con suscripción lo advierte, y la suscripción lo dice después (M2) | APROBADO |  |  |
| Integridad computadora | B. Una suscripción cotizada con el perro de ejemplo lo dice (no se muestra como si fuera de su perro) | APROBADO |  |  |
| Integridad computadora | C. "Hoy" usa la hora local: la fecha del bulto no se corre al día siguiente (M3) | APROBADO |  | Pacific/Pago_Pago: 2026-12-07 |
| Integridad computadora | C. Formulario de perro: dos grupos, nombre obligatorio y peso fuera de rango con su mensaje | APROBADO |  |  |
| Integridad computadora | C. "Configurar avisos" lleva directo a los avisos | APROBADO |  |  |
| Integridad computadora | D. Sin desborde horizontal en Mi PetLife | APROBADO |  |  |
| Técnico | Integridad computadora: sin errores de consola | APROBADO |  |  |
| Integridad celular | A. El perro guardado desde el configurador aparece en Mis perros con la misma porción, sin pedir guardarlo otra vez | APROBADO |  | 155 g al día en los dos |
| Integridad celular | B. Editar el peso propone la cotización nueva y no la aplica hasta que se acepta (M1, decisión 2) | APROBADO |  | 155 → 230 g al día, 58 → 39 días, precio 3076 → 3076 |
| Integridad celular | B. "Mantener la actual" deja la suscripción como estaba | APROBADO |  |  |
| Integridad celular | B. Eliminar un perro con suscripción lo advierte, y la suscripción lo dice después (M2) | APROBADO |  |  |
| Integridad celular | B. Una suscripción cotizada con el perro de ejemplo lo dice (no se muestra como si fuera de su perro) | APROBADO |  |  |
| Integridad celular | C. "Hoy" usa la hora local: la fecha del bulto no se corre al día siguiente (M3) | APROBADO |  | Pacific/Pago_Pago: 2026-12-07 |
| Integridad celular | C. Formulario de perro: dos grupos, nombre obligatorio y peso fuera de rango con su mensaje | APROBADO |  |  |
| Integridad celular | C. "Configurar avisos" lleva directo a los avisos | APROBADO |  |  |
| Integridad celular | D. Sin desborde horizontal en Mi PetLife | APROBADO |  |  |
| Técnico | Integridad celular: sin errores de consola | APROBADO |  |  |
| Integridad | C. Sesión expirada | NO VERIFICADO |  | Sin Supabase conectado no hay sesiones que expiren; las cuentas locales no caducan. Probarlo al conectar la base. |
| Integridad | Recotizar con Supabase real | NO VERIFICADO |  | El flujo con la base se prueba en el área remoto (SQL real en PGlite); falta correrlo contra un proyecto Supabase. |
| Mi PetLife con base | Al entrar, Mi PetLife muestra el perro y la suscripción que tiene la base | APROBADO |  | $3076.00, 155 g, cada 58 días |
| Mi PetLife con base | Prueba 1 · Cambiar el peso: el servidor guarda y propone; la página lo muestra y la caja sigue igual hasta aceptar | APROBADO |  | 155 → 230 g propuestos |
| Mi PetLife con base | Prueba 1 · Aceptar el cambio lo aplica en la base; el pedido ya hecho no cambia | APROBADO |  |  |
| Mi PetLife con base | Cada error del servidor tiene su mensaje, no revela detalles internos y no guarda nada | APROBADO |  | 6 códigos y tiempo agotado |
| Mi PetLife con base | Prueba 4 · Si el servidor falla, no se guarda nada, el formulario conserva lo escrito y "Reintentar" funciona | APROBADO |  |  |
| Mi PetLife con base | "Mantener la actual" con la base: quita la propuesta y la caja sigue igual | APROBADO |  |  |
| Mi PetLife con base | Prueba 6 · Si otra sesión cambió al perro antes, no se pisa: avisa y no guarda | APROBADO |  | Estos datos cambiaron en otra sesión |
| Mi PetLife con base | Si los precios cambiaron desde la propuesta, aceptar no aplica nada y muestra la nueva | APROBADO |  |  |
| Mi PetLife con base | Al volver a abrir Mi PetLife (navegador limpio, misma cuenta) todo sale de la base | APROBADO |  |  |
| Mi PetLife con base | Sin desborde horizontal con la base conectada | APROBADO |  |  |
| Técnico | Mi PetLife con base: sin errores de consola | APROBADO |  |  |
| Mi PetLife con base (celular) | Al entrar, Mi PetLife muestra el perro y la suscripción que tiene la base | APROBADO |  | $3076.00, 155 g, cada 58 días |
| Mi PetLife con base (celular) | Prueba 1 · Cambiar el peso: el servidor guarda y propone; la página lo muestra y la caja sigue igual hasta aceptar | APROBADO |  | 155 → 230 g propuestos |
| Mi PetLife con base (celular) | Prueba 1 · Aceptar el cambio lo aplica en la base; el pedido ya hecho no cambia | APROBADO |  |  |
| Mi PetLife con base (celular) | Cada error del servidor tiene su mensaje, no revela detalles internos y no guarda nada | APROBADO |  | 6 códigos |
| Mi PetLife con base (celular) | Prueba 4 · Si el servidor falla, no se guarda nada, el formulario conserva lo escrito y "Reintentar" funciona | APROBADO |  |  |
| Mi PetLife con base (celular) | "Mantener la actual" con la base: quita la propuesta y la caja sigue igual | APROBADO |  |  |
| Mi PetLife con base (celular) | Prueba 6 · Si otra sesión cambió al perro antes, no se pisa: avisa y no guarda | APROBADO |  | Estos datos cambiaron en otra sesión |
| Mi PetLife con base (celular) | Si los precios cambiaron desde la propuesta, aceptar no aplica nada y muestra la nueva | APROBADO |  |  |
| Mi PetLife con base (celular) | Al volver a abrir Mi PetLife (navegador limpio, misma cuenta) todo sale de la base | APROBADO |  |  |
| Mi PetLife con base (celular) | Sin desborde horizontal con la base conectada | APROBADO |  |  |
| Técnico | Mi PetLife con base (celular): sin errores de consola | APROBADO |  |  |
| Mi PetLife con base | Supabase real (Auth, PostgREST, RLS en la nube) | NO VERIFICADO |  | Se usó el SQL real en PGlite con un puente que imita PostgREST; falta correrlo contra un proyecto Supabase. |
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