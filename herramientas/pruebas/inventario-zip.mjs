// Inventario de un zip para Netlify, revisando el contenido de cada archivo (no solo los nombres).
// Uso: node herramientas/pruebas/inventario-zip.mjs petlife-netlify-produccion.zip   (escribe inventario-<nombre>.md en preparacion-produccion/)
import { mkdtempSync, readdirSync, readFileSync, statSync, existsSync, writeFileSync, mkdirSync } from 'node:fs';
import { join, resolve, relative, basename } from 'node:path';
import { tmpdir } from 'node:os';
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { RAIZ } from './lib.mjs';

const zip = resolve(process.argv[2] || 'petlife-netlify-produccion.zip'), dir = mkdtempSync(join(tmpdir(), 'petlife-inventario-'));
execFileSync(process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'unzip', process.platform === 'win32' ? ['-xf', zip, '-C', dir] : ['-q', zip, '-d', dir]);
const todos = d => readdirSync(d).flatMap(f => statSync(join(d, f)).isDirectory() ? todos(join(d, f)) : [join(d, f)]);
const archivos = todos(dir).map(f => relative(dir, f).replace(/\\/g, '/')).sort();
const sha = f => createHash('sha256').update(readFileSync(join(dir, f))).digest('hex').slice(0, 16);
const texto = f => /\.(html|js|mjs|css|json|txt|xml|svg|toml|md)$|^_headers$|^_redirects$/.test(f) ? readFileSync(join(dir, f), 'utf8') : '';
const host = t => (t.match(/supabaseUrl:\s*'https:\/\/([^'/.]+)/) || [])[1] || '';
const cfg = texto('petlife-config.js'), proyecto = host(cfg) || 'sin Supabase';
const prueba = host(readFileSync(join(RAIZ, 'petlife-config.js'), 'utf8'));
const prod = existsSync(join(RAIZ, 'petlife-config.produccion.js')) ? host(readFileSync(join(RAIZ, 'petlife-config.produccion.js'), 'utf8')) : '';
const chk = [], c = (que, ok, det = '') => chk.push({ que, ok, det });

for (const f of ['index.html', 'mi-petlife.html', 'confianza.html', 'academico.html', '404.html', 'petlife-config.js', 'vendor/supabase-js-2.45.4.js', '_headers', '_redirects', 'nucleo.js', 'tienda.js', 'datos.js'])
  c(`Incluye ${f}`, archivos.includes(f));
const prohibidos = archivos.filter(f => /^(herramientas|supabase|node_modules|netlify\/functions\/.*\.env)\b|\.env$|\.env\.|(^|\/)(LEEME|CLAUDE|AGENTS)\.md$|^netlify\.toml$|petlife-config\.produccion\.js$|\.zip$|\.sql$/i.test(f));
c('No incluye herramientas/, supabase/, .env, SQL, notas internas, netlify.toml, otros zip ni petlife-config.produccion.js', !prohibidos.length, prohibidos.join(', '));
// Secretos: se busca dentro de cada archivo de texto
const patrones = [[/sk-ant-[A-Za-z0-9_-]{10,}/, 'clave de Anthropic'], [/\bsk-[A-Za-z0-9]{20,}/, 'clave tipo sk-'], [/eyJhbGciOi[A-Za-z0-9_-]{20,}\.[A-Za-z0-9_-]{20,}/, 'JWT (¿service_role?)'],
  [/sb_secret_[A-Za-z0-9_-]+/, 'clave secreta de Supabase'], [/service_role['"]?\s*[:=]/, 'service_role asignada'], [/PL_[AB]_CLAVE|PL_HUMO_CLAVE/, 'variable de contraseña de prueba'], [/-----BEGIN [A-Z ]*PRIVATE KEY-----/, 'llave privada']];
const hallados = archivos.flatMap(f => { const t = texto(f); return patrones.filter(([p]) => p.test(t)).map(([, n]) => `${f}: ${n}`); });
c('Sin secretos dentro de los archivos', !hallados.length, hallados.join(' · '));
const conPrueba = archivos.filter(f => prueba && texto(f).includes(prueba));
c(`Sin referencias al proyecto de prueba (${prueba})`, !basename(zip).includes('produccion') || !conPrueba.length, conPrueba.join(', '));
if (basename(zip).includes('produccion')) c(`petlife-config.js apunta a producción (${prod})`, !!prod && proyecto === prod, proyecto);
const enc = texto('_headers');
c('_headers trae CSP, frame-ancestors, X-Frame-Options, nosniff y Permissions-Policy', ['Content-Security-Policy', 'frame-ancestors', 'X-Frame-Options', 'nosniff', 'Permissions-Policy'].every(h => enc.includes(h)));
c('La CSP solo permite el Supabase del paquete', proyecto === 'sin Supabase' || (enc.includes(`${proyecto}.supabase.co`) && !enc.includes('*.supabase.co')), (enc.match(/connect-src[^;]*/) || [''])[0]);
// Los archivos del sitio deben ser los del repositorio, byte a byte (salvo la configuración y los generados)
const distintos = archivos.filter(f => !['petlife-config.js', '_headers', '_redirects'].includes(f) && (!existsSync(join(RAIZ, f)) || sha(f) !== createHash('sha256').update(readFileSync(join(RAIZ, f))).digest('hex').slice(0, 16)));
c('Los demás archivos son idénticos a los del repositorio', !distintos.length, distintos.slice(0, 5).join(', '));

const total = archivos.reduce((s, f) => s + statSync(join(dir, f)).size, 0);
const md = [`# Inventario de ${basename(zip)}`, '', `- Revisado: ${new Date().toLocaleString('es-MX', { timeZone: 'America/Hermosillo' })} (hora de Hermosillo)`,
  `- Zip: ${(statSync(zip).size / 1048576).toFixed(2)} MB · ${archivos.length} archivos · ${(total / 1048576).toFixed(2)} MB sin comprimir`, `- Supabase del paquete: \`${proyecto}\``, '',
  '## Comprobaciones', '', '| Comprobación | Resultado | Detalle |', '|---|---|---|', ...chk.map(x => `| ${x.que} | ${x.ok ? 'Aprobado' : '**Fallido**'} | ${x.det.replace(/\|/g, '/')} |`), '',
  '## Archivos', '', '| Archivo | Tamaño | SHA-256 (16) |', '|---|---|---|', ...archivos.map(f => `| ${f} | ${statSync(join(dir, f)).size} | ${sha(f)} |`)].join('\n');
const sal = join(RAIZ, 'herramientas', 'auditoria', 'preparacion-produccion'); mkdirSync(sal, { recursive: true });
writeFileSync(join(sal, `inventario-${basename(zip, '.zip')}.md`), md + '\n');
console.log(`${basename(zip)}: ${archivos.length} archivos · Supabase ${proyecto} · ${chk.filter(x => x.ok).length}/${chk.length} comprobaciones`); chk.filter(x => !x.ok).forEach(x => console.log('FALLIDO', x.que, x.det));
process.exit(chk.every(x => x.ok) ? 0 : 1);
