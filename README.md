# PetLife 2.0

Suscripción de alimento para perros: catálogo, configurador "Arma su plan", carrito y pedido en 5 pasos, panel del cliente "Mi PetLife". Proyecto académico del Equipo 4 · Mercadotecnia G5C · TecNM, Instituto Tecnológico de Hermosillo.

- **Portal:** https://petl1f3.netlify.app
- **Entregables (portal, documentación, indicadores, agente de IA y datos de prueba):** [ENTREGA.md](ENTREGA.md)
- **Detalle técnico:** [LEEME.md](LEEME.md)
- **Instrucciones para agentes de IA:** [llms.txt](llms.txt)

## Correr en local

Sitio estático, sin compilación ni dependencias:

```
npx serve .
```

o `python -m http.server 3000`, y abre http://localhost:3000. En local usa el proyecto Supabase de prueba (`petlife-config.js`).

Pagos en modo de desarrollo: todo pedido queda pendiente de pago y no se cobra nada.
