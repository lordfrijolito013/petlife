// Comprobaciones de la infraestructura de pruebas (lib.mjs): puerto ocupado, servidor huérfano, servidor caído y página de error.
// Uso: node herramientas/pruebas/infraestructura.mjs   (no es un área de la suite; usa los puertos 8791, 8792 y 8794)
import { createServer } from 'node:http';
import { execSync, spawnSync } from 'node:child_process';
import { servidor, abrir } from './lib.mjs';
const escucha = p => { try { return /LISTENING/.test(execSync(`netstat -ano | findstr ":${p} "`).toString()); } catch { return false; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));
const ok = (c, m) => console.log((c ? 'OK   ' : 'FALLA') + ' ' + m);
const modo = process.argv[2];
if (modo === 'sin-cerrar') { const s = await servidor(8794); console.log('arrancó', s.url); process.exit(0); }   // sale sin llamar a cerrar()
// A: cerrar() y salir libera el puerto
{ const s = await servidor(8791); s.cerrar(); await sleep(1500); ok(!escucha(8791), 'A cerrar() libera el puerto (no queda serve huérfano)'); }
// A2: salir sin cerrar() también lo libera (manejador de exit)
{ spawnSync(process.execPath, [process.argv[1], 'sin-cerrar'], { stdio: 'inherit' }); await sleep(1500); ok(!escucha(8794), 'A2 salir sin cerrar() también libera el puerto'); }
// B: con el puerto ocupado, la corrida usa otro y contesta serve, no el proceso ajeno
{ const ajeno = createServer((q, r) => { r.setHeader('x-quien', 'ajeno'); r.end('otro'); }).listen(8792); await sleep(200);
  const s = await servidor(8792); const r = await fetch(s.url);
  ok(!s.url.includes(':8792/') && r.headers.get('x-quien') !== 'ajeno', `B puerto ocupado: usa ${s.url} y contesta serve`);
  // C: si el servidor muere, vivo() lo detecta
  ok(await s.vivo(), 'C vivo() con el servidor arriba');
  s.cerrar(); await sleep(1500); ok(!(await s.vivo()), 'C vivo() detecta el servidor caído');
  // D: navegar a un servidor caído da un error de infraestructura con nombre, no fallas en cadena
  const b = await abrir();
  const e = await b.ir(s.url + 'index.html', 0).then(() => 'sin error', x => x.message); b.cerrar();
  ok(/^\[infraestructura\] no cargó/.test(e), 'D ir() a un servidor caído: ' + e.slice(0, 90));
  ajeno.close(); }
process.exit(0);
