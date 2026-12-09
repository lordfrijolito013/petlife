/* Datos de PetLife: productos, precios y razas.
   Un solo archivo para el recorrido, el catálogo y el carrito, para que nunca se contradigan.
   Proveedor principal: Pet Markt (alimento, premios, dental y bolsas; precio de lista consultado el 2 nov 2026).
   Lo que Pet Markt no vende (kit de bienvenida) sale de Petco, con precio de tienda del 28 oct 2026 (investigación 1-2).
   Fotos: la imagen del producto en la tienda de cada enlace, bajada el 29 de octubre de 2026 y puesta en 800 × 800 sobre blanco. */
window.PETLIFE = {
  // Planes: el precio no es fijo. Se cobra por caja y la caja sale cuando a su perro se le está acabando el bulto,
  // así que cobro y entrega van al mismo ritmo. El precio de cada caja lo calcula nucleo.js (cotizar) con "modelo".
  planes: {
    esencial: { nombre: 'Esencial', apodo: 'Plato Lleno', linea: 'Su alimento, ajustado a su etapa, con envío incluido.' },
    compania: { nombre: 'Compañía', apodo: 'Día Completo', linea: 'Alimento, premios, cuidado dental y un kit de bienvenida.' }
  },

  // Cómo se calcula el precio de una caja (investigación del equipo, criterio 5 de la zona académica, 2 nov 2026):
  //   costo de la caja = alimento a precio de revendedor + envío + (Compañía) premios, dental y bolsas para los días que dura
  //   precio de la caja = costo × (1 + margen) ÷ (1 − comisión del cobro). Precios con IVA, como los de la tienda.
  //   Kit de bienvenida (Compañía): se cobra una sola vez, en la primera caja, con la misma fórmula.
  modelo: {
    margen: 0.25,
    comision: 0.0335,
    envio: 353,                       // FedEx Nacional Económico en Hermosillo, por caja (cotizado en oct 2026)
    costoAlimento: { 'instinct-cachorro': 2025 },   // precio de revendedor en el catálogo de Pet Markt (products.json), 2 nov 2026
    descuentoRevendedor: 0.25,        // para un alimento sin precio de revendedor registrado: el mismo 25 % que tiene el de cachorro ($2,700 → $2,025). Es una estimación
    consumiblesMes: 287,              // premios, spray dental y bolsas a precio de revendedor de Pet Markt, al mes
    descuentoKit: 0.25,               // kit de bienvenida: precio de Petco menos 25 % (supuesto del equipo)
    frecuenciaMin: 14, frecuenciaMax: 120,
    // Peso máximo para un plan (decisión del equipo, dic 2026): con un bulto por caja, el bulto debe durar al menos frecuenciaMin días.
    // Peor caso de la regla de porción (cachorro de menos de 4 meses, muy activo): 38.2 kg. Se redondea hacia abajo
    pesoMax: 38,
    fuente: 'Investigación del equipo con el catálogo de revendedor de Pet Markt y precios de Petco, 2 nov 2026'
  },
  // Perro de ejemplo para mostrar precios antes de llenar el configurador (Max: beagle, 12.4 kg, 8 meses, muy activo)
  ejemplo: { nombre: 'Max', raza: 'Beagle', peso: 12.4, meses: 8, actividad: 'alta', tam: 'mediano' },

  // Alimento por tamaño. Pet Markt (proveedor) tiene un solo alimento de cachorro para todas las tallas.
  // "comparar" es el precio de lista publicado, para la comparación honesta "si lo compraras tú".
  alimento: {
    mediano: {
      id: 'instinct-cachorro', cat: 'alimento', img: 'media/productos/instinct-cachorro.jpg', marca: 'Instinct', nombre: 'Raw Boost para cachorro, pollo y arroz integral', presentacion: 'Bulto de 9.07 kg',
      kg: 9.07, precio: 2700, comparar: 2700, compararNota: 'con el precio de lista de Pet Markt',
      hastaMeses: 12, paraQue: 'Croqueta para cachorro con trozos de pollo liofilizado. Se revisa su etiqueta antes de enviarla a un perro sensible a la res.',
      sinRes: null, ave: true, fecha: '2 nov 2026',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-pollo-con-granos-y-arroz-integral-para-cachorros-9-07-kg'
    },
    pequeno: {
      id: 'instinct-cachorro', cat: 'alimento', img: 'media/productos/instinct-cachorro.jpg', marca: 'Instinct', nombre: 'Raw Boost para cachorro, pollo y arroz integral', presentacion: 'Bulto de 9.07 kg',
      kg: 9.07, precio: 2700, comparar: 2700, compararNota: 'con el precio de lista de Pet Markt',
      hastaMeses: 12, paraQue: 'Croqueta para cachorro con trozos de pollo liofilizado. Se revisa su etiqueta antes de enviarla a un perro sensible a la res.',
      sinRes: null, ave: true, fecha: '2 nov 2026',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-pollo-con-granos-y-arroz-integral-para-cachorros-9-07-kg'
    }
  },
  adulto: {
    mediano: {
      id: 'instinct-adulto', cat: 'alimento', paraQue: 'Croqueta de adulto con cordero, para cuando cumple 12 meses.', img: 'media/productos/instinct-adulto.jpg', marca: 'Instinct', nombre: 'Raw Boost adulto, cordero y avena', presentacion: 'Bulto de 9.07 kg', kg: 9.07, precio: 2550, fecha: '2 nov 2026',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-cordero-con-granos-y-avena-para-perros-9-07-kg'
    },
    pequeno: {
      id: 'instinct-adulto', cat: 'alimento', paraQue: 'Croqueta de adulto con cordero, para cuando cumple 12 meses.', img: 'media/productos/instinct-adulto.jpg', marca: 'Instinct', nombre: 'Raw Boost adulto, cordero y avena', presentacion: 'Bulto de 9.07 kg', kg: 9.07, precio: 2550, fecha: '2 nov 2026',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/croquetas-instinct-raw-boost-de-cordero-con-granos-y-avena-para-perros-9-07-kg'
    }
  },

  // Compañía: llegan en cada entrega
  consumibles: [
    { id: 'jerky', cat: 'premios', img: 'media/productos/jerky.jpg', marca: 'Beefeaters', nombre: 'Chicken Jerky Strips, pollo', presentacion: 'Bolsa de 47 g', precio: 69, porMes: 2, fecha: '2 nov 2026',
      paraQue: 'Tiras de pollo para premiar en el entrenamiento.', pollo: true,
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/premios-para-perros-chicken-jerky-strips-1-65-oz' },
    { id: 'spray-dental', cat: 'premios', img: 'media/productos/spray-dental.jpg', marca: 'Arm & Hammer', nombre: 'Spray dental para perro, menta', presentacion: '1 pieza', precio: 120, porMes: 1, fecha: '2 nov 2026',
      paraQue: 'Ayuda a quitar el sarro y el mal aliento, sin cepillar.',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/arm-hammer-spray-dental-para-perro-elimina-el-sarro-y-mal-aliento-aliento-fresco-sabor-menta-1pz' },
    { id: 'earth-rated', cat: 'paseo', img: 'media/productos/earth-rated.jpg', marca: 'Earth Rated', nombre: 'Bolsas para desechos sin olor', presentacion: '120 bolsas en 8 rollos', precio: 165, porMes: 1, fecha: '2 nov 2026',
      paraQue: 'Para los paseos de todos los días.',
      fuente: 'Pet Markt', url: 'https://www.petmarkt.com.mx/products/earth-rated-caja-de-8-rollos-de-bolsas-para-popo-sin-olor' }
  ],

  // Compañía: kit de bienvenida, una sola vez en la primera entrega
  kit: [
    { id: 'tropiclean', cat: 'higiene', img: 'media/productos/tropiclean.jpg', marca: 'TropiClean', nombre: 'Shampoo No Más Lágrimas para cachorro', presentacion: '650 ml', precio: 219,
      paraQue: 'Baño suave para piel sensible.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/App/Mascotas/Gato/Pure-Tropiclean-Shampoo-No-M%C3%A1s-L%C3%A1grimas-para-Cachorros%2C-650-ml/p/149965' },
    { id: 'kong', cat: 'juguetes', img: 'media/productos/kong.jpg', marca: 'KONG', nombre: 'Classic', presentacion: 'Talla M', precio: 349,
      paraQue: 'Juguete resistente que se rellena con premios.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/App/Razas-Peque%C3%B1as/Kong-Panal-de-Caucho-Cl%C3%A1sico-Rojo-para-Perro/p/103050' },
    { id: 'cuerda', cat: 'juguetes', img: 'media/productos/cuerda.jpg', marca: 'Leaps & Bounds', nombre: 'Juguete de cuerda con nudos', presentacion: 'Grande', precio: 229,
      paraQue: 'Para jalar y morder.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/App/Mascotas/Perro/Leaps-%26-Bounds-Juguete-de-Cuerda-con-Nudos-para-Perro%2C-Grande/p/142646' },
    { id: 'slo-bowl', cat: 'paseo', img: 'media/productos/slo-bowl.jpg', marca: 'Outward Hound', nombre: 'Slo Bowl, comedero lento', presentacion: '2 tazas', precio: 399,
      paraQue: 'Para que coma más despacio.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/App/Mascotas/Perro/Outward-Hound-Slo-Bowl-Taz%C3%B3n-de-Alimentaci%C3%B3n-Lenta-Nivel-Intermedio-para-Perro%2C-2-Tazas/p/114896' },
    { id: 'easy-walk', cat: 'paseo', img: 'media/productos/easy-walk.jpg', marca: 'PetSafe', nombre: 'Arnés Easy Walk', presentacion: 'Mediano, 11 a 23 kg', precio: 599,
      paraQue: 'Paseos sin jalones.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/App/Arn%C3%A9s-y-Camisas/Petsafe-Arn%C3%A9s-Easy-Walk-Negro-para-Perro%2C-Mediano/p/102601' },
    { id: 'collar', cat: 'paseo', img: 'media/productos/collar.jpg', marca: 'Youly', nombre: 'Collar de nylon', presentacion: 'Mediano', precio: 299,
      paraQue: 'Para su placa de identificación.', fuente: 'Petco',
      url: 'https://www.petco.com.mx/MARCAS/Youly/Youly-Collar-de-Nylon-Verde-para-Perro%2C-Mediano/p/144106' }
  ],

  // Razas del nicho (perro pequeño o mediano) con un peso típico de cachorro para empezar el control
  razas: [
    { nombre: 'Beagle', tam: 'mediano', peso: 9 },
    { nombre: 'Chihuahua', tam: 'pequeno', peso: 1.5 },
    { nombre: 'Schnauzer miniatura', tam: 'pequeno', peso: 5 },
    { nombre: 'Poodle', tam: 'pequeno', peso: 3 },
    { nombre: 'Shih Tzu', tam: 'pequeno', peso: 4 },
    { nombre: 'Yorkshire', tam: 'pequeno', peso: 2 },
    { nombre: 'Pug', tam: 'pequeno', peso: 5 },
    { nombre: 'Salchicha', tam: 'pequeno', peso: 5 },
    { nombre: 'Bulldog francés', tam: 'mediano', peso: 8 },
    { nombre: 'Cocker spaniel', tam: 'mediano', peso: 9 },
    { nombre: 'Border collie', tam: 'mediano', peso: 12 },
    { nombre: 'Mestizo u otra', tam: null, peso: 6 }
  ],
  // Datos del perfil que no cambian la porción: se guardan y se muestran, nada más
  sexos: { macho: 'Macho', hembra: 'Hembra' },
  objetivos: { mantener: 'Mantener su peso', crecer: 'Que crezca bien', bajar: 'Bajar de peso', otra: 'Otra necesidad' },
  // Bajar de peso u otra necesidad: la porción que calculamos es de mantenimiento; el ajuste lo indica su veterinario
  objetivoVet: ['bajar', 'otra']
};

/* Ficha completa de cada producto. Todo sale de la descripción de la tienda de su enlace, consultada el 17 nov 2026,
   resumido con nuestras palabras. "resenas" es lo que la tienda publica de sus clientes (no son clientes de PetLife):
   n = 0 si la tienda no tiene reseñas; null si la tienda no muestra reseñas. Fotos extra: las de la misma tienda.
   res (solo lo que se come): 'no' o 'si' según su lista de ingredientes publicada; 'sin dato' si la tienda no la publica.
   Lo usa el filtro "Sensible a la res" del catálogo: lo que no se come no lleva el campo. */
window.PETLIFE.fichas = {
  'instinct-cachorro': {
    res: 'no',
    beneficios: ['Pollo de corral como primer ingrediente.', 'Trozos de pollo crudo liofilizado mezclados con la croqueta.', 'Cereales integrales (arroz integral, avena y cebada) que aportan fibra.', 'Sin maíz, trigo, soya, papa, chícharo, colorantes ni conservadores artificiales.', 'Lleva aceite de salmón y cultivos probióticos en su lista de ingredientes.'],
    datos: [['Proteína', 'mínimo 25.5 %'], ['Grasa', 'mínimo 18.5 %'], ['Fibra', 'máximo 4 %'], ['Humedad', 'máximo 10 %'], ['Primeros ingredientes', 'pollo, harina de pollo, arroz integral, avena, cebada'], ['Lleva res', 'no, según su lista de ingredientes']],
    fotos: ['instinct-cachorro-2', 'instinct-cachorro-3'], resenas: null
  },
  'instinct-adulto': {
    res: 'si',
    beneficios: ['Cordero alimentado con pasto como primer ingrediente.', 'Trozos de carne cruda liofilizada mezclados con la croqueta.', 'Cereales integrales (avena, cebada y mijo) que aportan fibra.', 'Sin maíz, trigo, soya, papa, chícharo, colorantes ni conservadores artificiales.'],
    datos: [['Proteína', 'mínimo 25.5 %'], ['Grasa', 'mínimo 15 %'], ['Fibra', 'máximo 6.5 %'], ['Humedad', 'máximo 10 %'], ['Primeros ingredientes', 'cordero, harina de pescado, avena, cebada, mijo'], ['Lleva res', 'sí: hígado, corazón, riñón y bazo de res liofilizados']],
    fotos: ['instinct-adulto-2', 'instinct-adulto-3'], resenas: null
  },
  jerky: {
    res: 'no',
    beneficios: ['Solo tres ingredientes: pollo, glicerina vegetal y sal.', 'Alto en proteína: mínimo 45 %.', 'La tienda sugiere 1 pieza al día en razas pequeñas y 2 en medianas.'],
    datos: [['Proteína', 'mínimo 45 %'], ['Grasa', 'mínimo 2.5 %'], ['Fibra', 'máximo 2 %'], ['Humedad', 'máximo 1 %']],
    nota: 'El texto de la tienda también menciona cuero de res, pero su lista de ingredientes dice solo pollo. Revisamos la etiqueta antes de enviarlo a un perro sensible a la res.',
    fotos: ['jerky-2'], resenas: null
  },
  'spray-dental': {
    res: 'sin dato',
    beneficios: ['Se rocía directo en los dientes, sin cepillar.', 'Bicarbonato de sodio para limpiar y quitar el olor.', 'Enzimas que ayudan a reducir el sarro y la placa.', 'Sabor menta para un aliento fresco.'],
    datos: [['Sabor', 'menta'], ['Uso', 'rociar en dientes y encías']],
    fotos: ['spray-dental-2', 'spray-dental-3'], resenas: null
  },
  'earth-rated': {
    beneficios: ['Bolsas sin aroma.', 'Vienen en rollos que rellenan un dispensador de correa.', '8 rollos de 15 bolsas: 120 bolsas en total.'],
    datos: [['Medida de cada bolsa', '33 × 22.8 cm'], ['Contenido', '8 rollos, 15 bolsas cada uno']],
    fotos: [], resenas: null
  },
  tropiclean: {
    beneficios: ['Hecho para cachorros: no irrita los ojos.', 'Avena, coco y aloe vera para limpiar e hidratar la piel y el pelo.', 'pH equilibrado.', 'Sin ftalatos, jabón, parabenos, silicona, gluten ni colorantes.'],
    datos: [['Contenido', '650 ml'], ['Desde', '12 semanas de edad']],
    fotos: [], resenas: { n: 0 }
  },
  kong: {
    beneficios: ['Caucho natural, hecho para perros que muerden con fuerza promedio.', 'Se rellena con premios o se congela para que el juego dure más.', 'Su rebote irregular sirve para jugar a buscar.', 'Le ayuda a cubrir su necesidad de morder y olfatear.'],
    datos: [['Material', 'caucho natural'], ['Talla en la caja', 'M']],
    fotos: [], resenas: { calif: 4.9, n: 79, cinco: 93 }
  },
  cuerda: {
    beneficios: ['Hecha con materiales reciclados.', 'Para buscar, jalar y morder.', 'Aguanta perros de hasta 45 kg.'],
    datos: [['Para perros de', 'hasta 45 kg'], ['Material', 'cuerda de materiales reciclados']],
    fotos: ['cuerda-2'], resenas: { n: 0 }
  },
  'slo-bowl': {
    beneficios: ['Sus crestas lo obligan a buscar la croqueta y comer más despacio.', 'Según el fabricante, comer despacio reduce el riesgo de atragantarse, regurgitar y subir de peso.', 'Libre de BPA y de PVC.'],
    datos: [['Capacidad', '2 tazas'], ['Nivel', 'intermedio'], ['Alto', '5.6 cm']],
    fotos: [], resenas: { n: 0 }
  },
  'easy-walk': {
    beneficios: ['La argolla va al frente, en el pecho: cuando jala, lo gira hacia ti.', 'No aprieta la garganta, así que no lo ahoga ni le da tos.', '4 puntos de ajuste y hebillas rápidas en el vientre.', 'Se puede usar desde las 8 semanas e incluye guía de entrenamiento.'],
    datos: [['Talla', 'mediana, 11 a 23 kg'], ['Contorno de pecho', '53 a 81 cm'], ['Material', 'nylon']],
    fotos: [], resenas: { calif: 4.1, n: 11 }
  },
  collar: {
    beneficios: ['Nylon resistente y cómodo.', 'Ajustable, con cierre de broche.', 'Anillo en D para colgar su placa de identificación.'],
    datos: [['Talla', 'mediana'], ['Material', 'nylon'], ['Color', 'verde']],
    fotos: ['collar-2'], resenas: { n: 0 }
  }
};
