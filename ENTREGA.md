# PetLife · Entregables (9 de diciembre de 2026)

Equipo 4 · Mercadotecnia G5C · TecNM, Instituto Tecnológico de Hermosillo

## 1. Portal operativo

**https://petl1f3.netlify.app**

| Página | Para qué |
|---|---|
| [Inicio](https://petl1f3.netlify.app) | Catálogo, configurador "Arma su plan", planes, carrito y pedido en 5 pasos |
| [Mi PetLife](https://petl1f3.netlify.app/mi-petlife.html) | Panel del cliente: perros, suscripción, pedidos, cuándo se acaba el alimento, cuenta |
| [Por qué confiar](https://petl1f3.netlify.app/confianza.html) | Quiénes somos, origen y fecha de cada producto y precio, qué es real hoy |
| [Zona académica](https://petl1f3.netlify.app/academico.html) | Los 12 criterios de la rúbrica. Clave: `petlife2026` |

Cuentas y pedidos se guardan en una base de datos Supabase de producción. No hay pasarela de pago: todo pedido queda **pendiente de pago** y no se cobra nada.

## 2. Código fuente

Repositorio público: **https://github.com/lordfrijolito013/petlife** (también se puede bajar como zip con el botón "Code" → "Download ZIP"). No necesita compilación ni dependencias.

Para correrlo en una computadora:

1. Clona el repositorio (`git clone https://github.com/lordfrijolito013/petlife.git`) o descomprime el zip, y abre una terminal en la carpeta `petlife`.
2. Levanta un servidor estático, por ejemplo `npx serve .` o `python -m http.server 3000`.
3. Abre http://localhost:3000.

En local, el sitio usa el proyecto Supabase **de prueba** (`petlife-config.js`). El portal publicado usa el de producción (`petlife-config.produccion.js`). Las pruebas automáticas se corren con `node herramientas/pruebas/correr.mjs`. Para publicar se usa `node herramientas/empaquetar.mjs --produccion`. Todo se explica en `LEEME.md`.

## 3. Documentación comercial e indicadores

- **Zona académica** (clave `petlife2026`): problema y propuesta de valor, cliente objetivo, competencia, modelo de negocio, marca, normatividad, mercadotecnia digital y redes, datos e indicadores (apartado 10, con tablero) y evidencias del sitio.
- **Reporte "De los datos a la estrategia"**: [PDF](https://petl1f3.netlify.app/docs/PetLife-reporte-indicadores.pdf) y [anexo en Excel con fórmulas](https://petl1f3.netlify.app/docs/PetLife-anexo-indicadores.xlsx). Cubre conversión, CAC, ticket, ROAS, retención, CLV y margen de contribución. Las cifras son una proyección con supuestos del equipo, no ventas reales.
- **Por qué confiar**: tabla de productos con tienda, precio y fecha.

## 4. Agente de IA: acceso y datos de prueba

**Instrucciones para el agente:** https://petl1f3.netlify.app/llms.txt (públicas y enlazadas desde la portada). No hace falta API, clave ni cuenta: el agente usa el sitio con un navegador, como una persona.

Texto sugerido para darle al agente:

> Lee https://petl1f3.netlify.app/llms.txt y sigue sus instrucciones. Consulta el Plan Compañía y el KONG Classic, haz un pedido de prueba con el plan, 2 KONG y 1 jerky usando los datos de prueba, y verifica que el pedido aparezca en Mi PetLife. Dime el número de pedido y el total.

| Paso | Cómo |
|---|---|
| Consultar | `/?producto=kong` (ficha), `/#arma-su-plan` (plan para un perro), lista de ids y precios en `llms.txt` |
| Pedir | Abrir `https://petl1f3.netlify.app/?carrito=compania,kong:2,jerky` → "Finalizar pedido" → 5 pasos |
| Verificar | La pantalla "Listo" muestra el número (PL-…) y el total; "Ver en Mi PetLife" → Pedidos lo muestra con estado "Pago pendiente" |

**Datos de prueba (ficticios):**

| Campo | Valor |
|---|---|
| Nombre completo | PRUEBA Agente IA |
| Correo | prueba@example.com |
| Teléfono | 6620000000 |
| Calle y número | Av. de Prueba 100 |
| Colonia | Centro |
| Código postal | 83000 (debe empezar con 83: solo Hermosillo) |
| Forma de pago preferida | OXXO (no se cobra) |

Con esos datos, el pedido de ejemplo da **$6,305** (Plan Compañía para el perro de ejemplo, $3,507; kit de bienvenida, $2,031; 2 KONG, $698; jerky, $69; envío incluido).

Sin cuenta, el pedido queda guardado en el navegador del agente y el equipo recibe una copia en el panel de Netlify. Con una cuenta de Mi PetLife, queda en la base de datos.

**Prueba hecha el 8 dic 2026** con el agente del navegador de Claude, en una copia local del sitio: el enlace armó el carrito, se registró el pedido PL-0001 por $6,305 y apareció en Mi PetLife → Pedidos.
