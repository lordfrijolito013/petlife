-- PetLife · datos iniciales. Generado desde datos.js (no editar a mano: cambia datos.js y vuelve a generarlo).
-- Precios de tienda publicados, con IVA, con su fuente y fecha de consulta. Investigación del equipo con el catálogo de revendedor de Pet Markt y precios de Petco, 2 nov 2026.

insert into public.ajustes (clave, valor, nota) values
  ('margen', 0.25, 'Margen sobre el costo de cada caja'),
  ('comision', 0.0335, 'Comisión del cobro'),
  ('envio_caja', 353, 'Envío por caja, incluido en el precio'),
  ('envio_suelto', 353, 'Envío de una compra suelta (FedEx Nacional Económico, oct 2026)'),
  ('consumibles_mes', 287, 'Premios, dental y bolsas al mes, precio de revendedor'),
  ('descuento_revendedor', 0.25, 'Estimación para alimentos sin precio de revendedor registrado'),
  ('descuento_kit', 0.25, 'Kit: precio de Petco menos este descuento'),
  ('frecuencia_min', 14, 'Días mínimos entre cajas'),
  ('frecuencia_max', 120, 'Días máximos entre cajas'),
  ('peso_max', 38, 'Peso máximo para un plan: el bulto dura al menos frecuencia_min días')
  on conflict (clave) do update set valor = excluded.valor, nota = excluded.nota;

insert into public.plans (id, nombre, linea) values
  ('esencial', 'Esencial', 'Su alimento, ajustado a su etapa, con envío incluido.'),
  ('compania', 'Compañía', 'Alimento, premios, cuidado dental y un kit de bienvenida.')
  on conflict (id) do update set nombre = excluded.nombre, linea = excluded.linea;

insert into public.products (id, categoria, marca, nombre, presentacion, kg, precio, grupo, costo, costo_estimado, por_mes, hasta_meses, etapa, fuente, url, consultado) values
  ('instinct-cachorro', 'alimento', 'Instinct', 'Raw Boost para cachorro, pollo y arroz integral', 'Bulto de 9.07 kg', 9.07, 2700, 'alimento', 2025, false, null, 12, 'cachorro', 'Pet Markt', 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-pollo-con-granos-y-arroz-integral-para-cachorros-9-07-kg', '2 nov 2026'),
  ('instinct-adulto', 'alimento', 'Instinct', 'Raw Boost adulto, cordero y avena', 'Bulto de 9.07 kg', 9.07, 2550, 'alimento', null, true, null, null, 'adulto', 'Pet Markt', 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-cordero-con-granos-y-avena-para-perros-9-07-kg', '2 nov 2026'),
  ('jerky', 'premios', 'Beefeaters', 'Chicken Jerky Strips, pollo', 'Bolsa de 47 g', null, 69, 'consumible', null, false, 2, null, null, 'Pet Markt', 'https://www.petmarkt.com.mx/products/premios-para-perros-chicken-jerky-strips-1-65-oz', '2 nov 2026'),
  ('spray-dental', 'premios', 'Arm & Hammer', 'Spray dental para perro, menta', '1 pieza', null, 120, 'consumible', null, false, 1, null, null, 'Pet Markt', 'https://www.petmarkt.com.mx/products/arm-hammer-spray-dental-para-perro-elimina-el-sarro-y-mal-aliento-aliento-fresco-sabor-menta-1pz', '2 nov 2026'),
  ('earth-rated', 'paseo', 'Earth Rated', 'Bolsas para desechos sin olor', '120 bolsas en 8 rollos', null, 165, 'consumible', null, false, 1, null, null, 'Pet Markt', 'https://www.petmarkt.com.mx/products/earth-rated-caja-de-8-rollos-de-bolsas-para-popo-sin-olor', '2 nov 2026'),
  ('tropiclean', 'higiene', 'TropiClean', 'Shampoo No Más Lágrimas para cachorro', '650 ml', null, 219, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/App/Mascotas/Gato/Pure-Tropiclean-Shampoo-No-M%C3%A1s-L%C3%A1grimas-para-Cachorros%2C-650-ml/p/149965', '28 oct 2026'),
  ('kong', 'juguetes', 'KONG', 'Classic', 'Talla M', null, 349, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/App/Razas-Peque%C3%B1as/Kong-Panal-de-Caucho-Cl%C3%A1sico-Rojo-para-Perro/p/103050', '28 oct 2026'),
  ('cuerda', 'juguetes', 'Leaps & Bounds', 'Juguete de cuerda con nudos', 'Grande', null, 229, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/App/Mascotas/Perro/Leaps-%26-Bounds-Juguete-de-Cuerda-con-Nudos-para-Perro%2C-Grande/p/142646', '28 oct 2026'),
  ('slo-bowl', 'paseo', 'Outward Hound', 'Slo Bowl, comedero lento', '2 tazas', null, 399, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/App/Mascotas/Perro/Outward-Hound-Slo-Bowl-Taz%C3%B3n-de-Alimentaci%C3%B3n-Lenta-Nivel-Intermedio-para-Perro%2C-2-Tazas/p/114896', '28 oct 2026'),
  ('easy-walk', 'paseo', 'PetSafe', 'Arnés Easy Walk', 'Mediano, 11 a 23 kg', null, 599, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/App/Arn%C3%A9s-y-Camisas/Petsafe-Arn%C3%A9s-Easy-Walk-Negro-para-Perro%2C-Mediano/p/102601', '28 oct 2026'),
  ('collar', 'paseo', 'Youly', 'Collar de nylon', 'Mediano', null, 299, 'kit', null, false, null, null, null, 'Petco', 'https://www.petco.com.mx/MARCAS/Youly/Youly-Collar-de-Nylon-Verde-para-Perro%2C-Mediano/p/144106', '28 oct 2026')
  on conflict (id) do update set categoria = excluded.categoria, marca = excluded.marca, nombre = excluded.nombre, presentacion = excluded.presentacion, kg = excluded.kg,
    precio = excluded.precio, grupo = excluded.grupo, costo = excluded.costo, costo_estimado = excluded.costo_estimado, por_mes = excluded.por_mes,
    hasta_meses = excluded.hasta_meses, etapa = excluded.etapa, fuente = excluded.fuente, url = excluded.url, consultado = excluded.consultado;
