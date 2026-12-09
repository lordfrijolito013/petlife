// Corre todas las pruebas de PetLife en Chrome real y escribe la matriz de resultados.
// Uso (desde la carpeta del proyecto): node herramientas/pruebas/correr.mjs [area ...]
//   áreas: navegacion catalogo configurador compra responsive calidad cuentas integridad remoto sql (sin argumentos: todas)
//   real: contra el Supabase de petlife-config.js, solo a pedido: node --env-file=pruebas.env herramientas/pruebas/correr.mjs real
// Salida: herramientas/pruebas/salida/resultados.md y .json, y capturas .png
import { servidor, resultados, SALIDA } from './lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';

const AREAS = { navegacion: './navegacion.mjs', catalogo: './catalogo.mjs', configurador: './configurador.mjs', compra: './compra-y-panel.mjs', responsive: './responsive.mjs', calidad: './calidad.mjs', cuentas: './cuentas.mjs', integridad: './integridad.mjs', remoto: './remoto.mjs', sql: './sql/probar.mjs', real: './supabase-real.mjs' };
// 'real' escribe en el proyecto Supabase de prueba: solo corre si se pide por nombre
const pedidas = process.argv.slice(2).length ? process.argv.slice(2) : Object.keys(AREAS).filter(a => a !== 'real');
const srv = await servidor();
const t0 = Date.now();
try {
  for (const [n, a] of pedidas.entries()) {
    // Si el servidor dejó de contestar, lo que siga fallaría en cadena con mensajes engañosos: se dice y se detiene
    if (a !== 'sql' && !(await srv.vivo())) {
      resultados.push({ area: 'Infraestructura', nombre: `El servidor local dejó de responder antes del área "${a}"`, estado: 'FALLIDO', nota: `${srv.url} sin respuesta en 5 s`, prioridad: 'P1' });
      for (const r of pedidas.slice(n)) resultados.push({ area: r, nombre: 'Área sin correr', estado: 'NO VERIFICADO', nota: 'El servidor local no respondía' });
      break;
    }
    process.stdout.write(`\n${a} `);
    try { await (await import(AREAS[a])).default(srv.url); }
    catch (e) { resultados.push({ area: a, nombre: 'La prueba se interrumpió', estado: 'FALLIDO', nota: String(e.stack || e).slice(0, 400), prioridad: 'P1' }); }
  }
} finally { srv.cerrar(); }

const cuenta = e => resultados.filter(r => r.estado === e).length;
const md = [`# Resultados de las pruebas de PetLife`, '', `${new Date().toLocaleString('es-MX')} · ${Math.round((Date.now() - t0) / 1000)} s · ` +
  `${cuenta('APROBADO')} aprobadas, ${cuenta('PARCIAL')} parciales, ${cuenta('FALLIDO')} fallidas, ${cuenta('NO VERIFICADO')} no verificadas`, '',
  '| Área | Prueba | Estado | Prioridad | Detalle |', '|---|---|---|---|---|',
  ...resultados.map(r => `| ${r.area} | ${r.nombre} | ${r.estado} | ${r.estado === 'APROBADO' || r.estado === 'NO VERIFICADO' ? '' : r.prioridad || ''} | ${String(r.nota).replace(/\|/g, '/').replace(/\n/g, ' ')} |`)].join('\n');
writeFileSync(join(SALIDA, 'resultados.md'), md);
writeFileSync(join(SALIDA, 'resultados.json'), JSON.stringify(resultados, null, 1));
console.log(`\n\n${cuenta('APROBADO')} aprobadas · ${cuenta('PARCIAL')} parciales · ${cuenta('FALLIDO')} fallidas · ${cuenta('NO VERIFICADO')} no verificadas`);
for (const r of resultados.filter(r => r.estado === 'FALLIDO')) console.log(`FALLIDO [${r.prioridad}] ${r.area} · ${r.nombre}: ${r.nota}`);
process.exit(cuenta('FALLIDO') ? 1 : 0);
