// Lo que calcula nucleo.js (el sitio) para una lista de [plan, perro]; se corre en un proceso aparte porque simula un navegador.
// Uso: la lista JSON por la entrada estándar (o como argumento si es corta): [["esencial",{"peso":9,"nacimiento":"2026-06","actividad":"media","tam":"mediano"}]]
const N = require('./sql/cargar-nucleo.cjs');
const pedidos = JSON.parse(process.argv[2] || require('fs').readFileSync(0, 'utf8'));
process.stdout.write(JSON.stringify(pedidos.map(([plan, p]) => {
  const perro = Object.assign({}, p, p.nacimiento !== undefined ? { meses: N.edadMeses(p.nacimiento) } : {});
  const q = N.cotizar(plan, perro);
  return { g: q.g, dias: q.dias, precio: q.precio, kit: q.kit ? q.kit.precio : null, meses: perro.meses };
})));
