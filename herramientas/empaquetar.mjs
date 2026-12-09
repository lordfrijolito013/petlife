// Arma el zip para publicar arrastrándolo en Netlify (Deploys → "Drag and drop").
// Uso, desde la carpeta del proyecto:
//   node herramientas/empaquetar.mjs               → petlife-netlify.zip con petlife-config.js (proyecto de prueba)
//   node herramientas/empaquetar.mjs --produccion  → petlife-netlify-produccion.zip con petlife-config.produccion.js
// Lleva solo lo que el sitio necesita. Deja fuera pruebas, respaldos, SQL y notas internas.
// Con "arrastrar y soltar" Netlify no corre compilación: por eso se generan _redirects y _headers desde netlify.toml.
// Si ya había un zip con ese nombre, antes de reemplazarlo se copia a herramientas/respaldos-zip/.
import { cpSync, mkdirSync, rmSync, readdirSync, readFileSync, writeFileSync, statSync, existsSync, copyFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { leerNetlify } from './netlify-toml.mjs';

const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..');
const PROD = process.argv.includes('--produccion');
// netlify.toml tampoco: si va en el zip, Netlify aplica sus encabezados y no los de _headers (la CSP limitada al proyecto)
const FUERA = new Set(['herramientas', 'supabase', 'node_modules', '.git', '.netlify', 'AGENTS.md', 'CLAUDE.md', 'LEEME.md', 'ENTREGA.md', 'petlife-config.produccion.js', 'netlify.toml']);
const nombre = PROD ? 'petlife-netlify-produccion.zip' : 'petlife-netlify.zip';
const destino = join(RAIZ, nombre);
const host = t => (t.match(/supabaseUrl:\s*'https:\/\/([^'/]+)/) || [])[1] || '';
const cfgPrueba = readFileSync(join(RAIZ, 'petlife-config.js'), 'utf8');
let cfgProd = '';
if (PROD) {
  if (!existsSync(join(RAIZ, 'petlife-config.produccion.js'))) throw new Error('Falta petlife-config.produccion.js');
  cfgProd = readFileSync(join(RAIZ, 'petlife-config.produccion.js'), 'utf8');
  // El proyecto de prueba recibe escrituras de las pruebas automáticas: nunca debe salir en el paquete de producción
  if (!host(cfgProd)) throw new Error('petlife-config.produccion.js no tiene supabaseUrl');
  if (host(cfgProd) === host(cfgPrueba)) throw new Error(`petlife-config.produccion.js apunta al mismo proyecto que petlife-config.js (${host(cfgProd)}), que es el de prueba`);
}
const tmp = join(tmpdir(), 'petlife-netlify-' + Date.now());
mkdirSync(tmp);

for (const f of readdirSync(RAIZ)) if (!FUERA.has(f) && !f.startsWith('.') && !/\.env$|\.env\.|\.zip$/i.test(f))   // nunca un .env (credenciales de prueba) ni otro zip
   cpSync(join(RAIZ, f), join(tmp, f), { recursive: true });
if (PROD) writeFileSync(join(tmp, 'petlife-config.js'), cfgProd);

// netlify.toml → _headers y _redirects. La CSP de netlify.toml permite *.supabase.co (sirve a los dos proyectos en las pruebas);
// el paquete la limita al proyecto que lleva.
const bloques = leerNetlify(readFileSync(join(RAIZ, 'netlify.toml'), 'utf8'));
const proyecto = host(PROD ? cfgProd : cfgPrueba);
const enc = bloques.filter(x => x.tipo === 'headers' && !x.v.for.startsWith('/herramientas'))
  .map(x => `${x.v.for}\n${x.h.map(([k, v]) => `  ${k}: ${proyecto ? v.replaceAll('*.supabase.co', proyecto) : v}`).join('\n')}`).join('\n');
const red = bloques.filter(x => x.tipo === 'redirects').map(x => `${x.v.from}  ${x.v.to}  ${x.v.status || 301}${x.v.force === 'true' ? '!' : ''}`).join('\n');
writeFileSync(join(tmp, '_headers'), '# Generado por herramientas/empaquetar.mjs desde netlify.toml\n' + enc + '\n');
writeFileSync(join(tmp, '_redirects'), '# Generado por herramientas/empaquetar.mjs desde netlify.toml\n' + red + '\n');

// Revisión antes de comprimir: lo indispensable está y no se cuela nada que no deba publicarse
const deben = ['index.html', 'mi-petlife.html', 'confianza.html', 'academico.html', '404.html', 'petlife-config.js', 'media/portada/golden-2400.webp', 'media/portada/golden-movil.webp', '_redirects', '_headers'];
const faltan = deben.filter(f => !existsSync(join(tmp, f)));
if (faltan.length) throw new Error('Faltan en el paquete: ' + faltan.join(', '));
const cfg = readFileSync(join(tmp, 'petlife-config.js'), 'utf8');
if (/service_role|sk-ant-|sk-[A-Za-z0-9]{20,}/.test(cfg.replace(/NUNCA pongas aquí la clave "service_role"/, ''))) throw new Error('petlife-config.js parece tener una clave secreta');
if (!red.includes('/landing') || !enc.includes('nosniff') || !enc.includes('Content-Security-Policy') || !enc.includes('frame-ancestors')) throw new Error('No se generaron bien _redirects o _headers');

// tar de Windows (bsdtar) escribe rutas con "/"; el Compress-Archive de PowerShell 5.1 usa "\" y Netlify no las entiende
const tar = process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'zip';
if (existsSync(destino)) {
  const d = new Date(statSync(destino).mtime), f = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}-${String(d.getHours()).padStart(2, '0')}${String(d.getMinutes()).padStart(2, '0')}`;
  mkdirSync(join(RAIZ, 'herramientas', 'respaldos-zip'), { recursive: true });
  const r = join(RAIZ, 'herramientas', 'respaldos-zip', nombre.replace('.zip', `-${f}.zip`));
  copyFileSync(destino, r); console.log('Respaldo del zip anterior: ' + r.slice(RAIZ.length + 1));
}
rmSync(destino, { force: true });
// Nombres sueltos en vez de ".": así el zip no lleva el prefijo "./" en cada archivo
if (process.platform === 'win32') execFileSync(tar, ['-a', '-c', '-f', destino, '-C', tmp, ...readdirSync(tmp)]);
else execFileSync(tar, ['-r', '-q', destino, ...readdirSync(tmp)], { cwd: tmp });
rmSync(tmp, { recursive: true, force: true });

const remoto = /supabaseUrl:\s*'https?:/.test(cfg);
console.log(`Listo: ${nombre} (${(statSync(destino).size / 1048576).toFixed(1)} MB)`);
console.log(remoto ? `Supabase conectado al proyecto ${proyecto} (${PROD ? 'PRODUCCIÓN' : 'prueba'}): Mi PetLife ofrecerá crear cuenta e iniciar sesión.`
  : 'Modo local (petlife-config.js sin Supabase): el sitio funciona completo; las cuentas viven solo en el navegador de cada persona. Para cuentas en cualquier equipo, ver LEEME.md → Conectar Supabase.');
