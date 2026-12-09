// Genera supabase/semilla.sql a partir de datos.js (la única fuente de productos, precios y del modelo de cobro).
// Uso, desde la carpeta del sitio: node supabase/generar-semilla.js .
const fs = require('fs'), vm = require('vm');
const dir = process.argv[2] || '.'; const ctx = { window: {} }; vm.runInNewContext(fs.readFileSync(dir + '/datos.js', 'utf8'), ctx);
const D = ctx.window.PETLIFE, M = D.modelo;
const q = v => v === null || v === undefined || v === '' ? 'null' : typeof v === 'number' ? String(v) : typeof v === 'boolean' ? String(v) : `'${String(v).replace(/'/g, "''")}'`;
const filas = [];
const agrega = (p, extra) => { if (!filas.some(f => f.id === p.id)) filas.push(Object.assign({}, p, extra)); };
Object.values(D.alimento).forEach(p => agrega(p, { grupo: 'alimento', etapa: 'cachorro' }));
Object.values(D.adulto).forEach(p => agrega(p, { grupo: 'alimento', etapa: 'adulto', hastaMeses: null }));
D.consumibles.forEach(p => agrega(p, { grupo: 'consumible' }));
D.kit.forEach(p => agrega(p, { grupo: 'kit' }));
const ajustes = [['margen', M.margen, 'Margen sobre el costo de cada caja'], ['comision', M.comision, 'Comisión del cobro'], ['envio_caja', M.envio, 'Envío por caja, incluido en el precio'],
  ['envio_suelto', M.envio, 'Envío de una compra suelta (FedEx Nacional Económico, oct 2026)'], ['consumibles_mes', M.consumiblesMes, 'Premios, dental y bolsas al mes, precio de revendedor'],
  ['descuento_revendedor', M.descuentoRevendedor, 'Estimación para alimentos sin precio de revendedor registrado'], ['descuento_kit', M.descuentoKit, 'Kit: precio de Petco menos este descuento'],
  ['frecuencia_min', M.frecuenciaMin, 'Días mínimos entre cajas'], ['frecuencia_max', M.frecuenciaMax, 'Días máximos entre cajas'], ['peso_max', M.pesoMax, 'Peso máximo para un plan: el bulto dura al menos frecuencia_min días']];
let s = `-- PetLife · datos iniciales. Generado desde datos.js (no editar a mano: cambia datos.js y vuelve a generarlo).\n-- Precios de tienda publicados, con IVA, con su fuente y fecha de consulta. ${M.fuente}.\n\n`;
s += `insert into public.ajustes (clave, valor, nota) values\n` + ajustes.map(a => `  (${q(a[0])}, ${a[1]}, ${q(a[2])})`).join(',\n') + `\n  on conflict (clave) do update set valor = excluded.valor, nota = excluded.nota;\n\n`;
s += `insert into public.plans (id, nombre, linea) values\n` + Object.entries(D.planes).map(([k, p]) => `  (${q(k)}, ${q(p.nombre)}, ${q(p.linea)})`).join(',\n') + `\n  on conflict (id) do update set nombre = excluded.nombre, linea = excluded.linea;\n\n`;
s += `insert into public.products (id, categoria, marca, nombre, presentacion, kg, precio, grupo, costo, costo_estimado, por_mes, hasta_meses, etapa, fuente, url, consultado) values\n` +
  filas.map(p => { const costo = M.costoAlimento[p.id]; return `  (${[p.id, p.cat, p.marca, p.nombre, p.presentacion, p.kg ?? null, p.precio, p.grupo, costo ?? null, p.grupo === 'alimento' && costo === undefined, p.porMes ?? null, p.hastaMeses ?? null, p.etapa ?? null, p.fuente, p.url, p.fecha || '28 oct 2026'].map(q).join(', ')})`; }).join(',\n') +
  `\n  on conflict (id) do update set categoria = excluded.categoria, marca = excluded.marca, nombre = excluded.nombre, presentacion = excluded.presentacion, kg = excluded.kg,\n    precio = excluded.precio, grupo = excluded.grupo, costo = excluded.costo, costo_estimado = excluded.costo_estimado, por_mes = excluded.por_mes,\n    hasta_meses = excluded.hasta_meses, etapa = excluded.etapa, fuente = excluded.fuente, url = excluded.url, consultado = excluded.consultado;\n`;
fs.writeFileSync(dir + '/supabase/semilla.sql', s);
console.log(filas.length, 'productos,', Object.keys(D.planes).length, 'planes,', ajustes.length, 'ajustes');
