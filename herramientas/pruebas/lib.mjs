// Herramientas de las pruebas: servidor local, Chrome sin ventana (DevTools Protocol) y registro de resultados.
// Sin dependencias: Node 22+ (fetch y WebSocket nativos) y Google Chrome instalado.
import { spawn, spawnSync } from 'node:child_process';
import { createServer } from 'node:net';
import { writeFileSync, mkdirSync, existsSync, readFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { leerNetlify } from '../netlify-toml.mjs';

export const RAIZ = join(dirname(fileURLToPath(import.meta.url)), '..', '..');
export const SALIDA = join(dirname(fileURLToPath(import.meta.url)), 'salida');
export const sleep = ms => new Promise(r => setTimeout(r, ms));
mkdirSync(SALIDA, { recursive: true });

const CHROME = [process.env.CHROME, 'C:/Program Files/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'].find(p => p && existsSync(p));
let puerto = 9400 + Math.floor(Math.random() * 400);

// Servidor estático que acepta rangos de bytes (el video de la portada lo necesita)
// Si el puerto está ocupado, serve se muda a otro sin avisar y las pruebas hablarían con el proceso ajeno
// (así salieron 78 fallas el 7/12/2026): por eso se elige antes un puerto libre.
const libre = port => new Promise(r => { const s = createServer().once('error', () => r(false)).listen(port, () => s.close(() => r(true))); });
const alAzar = () => new Promise(r => { const s = createServer().listen(0, () => { const { port } = s.address(); s.close(() => r(port)); }); });
// Encabezados como en Netlify: los de _headers si la carpeta lo trae (un paquete ya armado), si no los de netlify.toml.
// Así las pruebas corren con la misma CSP que el sitio publicado y una violación sale como error de consola.
function encabezados(dir) {
  const reglas = [];
  if (existsSync(join(dir, '_headers'))) {
    let r = null;
    for (const l of readFileSync(join(dir, '_headers'), 'utf8').split(/\r?\n/)) {
      if (!l.trim() || l.startsWith('#')) continue;
      if (!/^\s/.test(l)) { r = { for: l.trim(), h: [] }; reglas.push(r); } else if (r) { const i = l.indexOf(':'); r.h.push([l.slice(0, i).trim(), l.slice(i + 1).trim()]); }
    }
  } else for (const b of leerNetlify(readFileSync(join(RAIZ, 'netlify.toml'), 'utf8'))) if (b.tipo === 'headers') reglas.push({ for: b.v.for, h: b.h });
  const conf = join(tmpdir(), `petlife-serve-${process.pid}-${Date.now()}.json`);
  writeFileSync(conf, JSON.stringify({ headers: reglas.map(r => ({ source: r.for.replace(/\/\*$/, '/**'), headers: r.h.map(([key, value]) => ({ key, value })) })) }));
  return conf;
}
export async function servidor(port = 8790, dir = RAIZ) {
  if (!(await libre(port))) { const otro = await alAzar(); console.error(`\n[infraestructura] el puerto ${port} lo tiene otro proceso; el servidor de esta corrida usa el ${otro}`); port = otro; }
  const p = spawn('npx', ['-y', 'serve', '-l', String(port), '-c', `"${encabezados(dir)}"`, '.'], { cwd: dir, shell: true, stdio: 'ignore' });
  const url = `http://localhost:${port}/`;
  let cerrado = false;
  const cerrar = () => { if (cerrado) return; cerrado = true; matarSync(p); };
  process.once('exit', cerrar);   // también si una prueba lanza o se interrumpe
  for (let i = 0; i < 80; i++) { try { if ((await fetch(url)).ok && !(await libre(port))) return { url, cerrar, vivo: () => fetch(url, { signal: AbortSignal.timeout(5000) }).then(r => r.ok, () => false) }; } catch {} await sleep(250); }
  cerrar(); throw new Error('El servidor local no arrancó');
}
// Síncrono: si se lanza taskkill sin esperarlo y el proceso sale enseguida, serve queda huérfano
const matarSync = p => { try { process.platform === 'win32' ? spawnSync('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' }) : p.kill(); } catch {} };
// Chrome: solo si sigue vivo; un taskkill /T sobre un PID ya reciclado cerraría otro proceso
const matar = p => { if (p.exitCode !== null || p.signalCode !== null) return; try { process.platform === 'win32' ? spawn('taskkill', ['/pid', String(p.pid), '/T', '/F'], { stdio: 'ignore' }) : p.kill(); } catch {} };

// Abre una pestaña en un Chrome nuevo. opciones: W, H, url, reducido (prefers-reduced-motion), sinCarga (salta la pantalla de carga)
// supabase: false (lo normal) sirve petlife-config.js sin URL ni clave, para que las pruebas locales nunca toquen la base real.
// Las que prueban Supabase pasan true y sirven su propia configuración.
export async function abrir({ W = 1440, H = 900, url, reducido = false, sinCarga = true, oscuro = false, supabase = false } = {}) {
  if (!CHROME) throw new Error('No encontré Google Chrome (ruta en la variable CHROME)');
  const port = puerto++;
  const perfil = join(tmpdir(), `petlife-prueba-${port}-${Date.now()}`);
  const chrome = spawn(CHROME, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${perfil}`, `--window-size=${W},${H}`, '--no-first-run', '--no-default-browser-check', 'about:blank'], { stdio: 'ignore' });
  let tabs;
  for (let i = 0; i < 60; i++) { try { tabs = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (tabs.some(t => t.type === 'page')) break; } catch {} await sleep(200); }
  const ws = new WebSocket(tabs.find(t => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = x; });
  let id = 0; const pend = new Map(), errores = [], fallidas = [], oyentes = {};
  ws.onmessage = e => {
    const m = JSON.parse(e.data);
    if (m.id && pend.has(m.id)) { pend.get(m.id)(m.result ?? { error: m.error }); pend.delete(m.id); }
    const p = m.params;
    for (const fn of oyentes[m.method] || []) fn(p);
    if (m.method === 'Runtime.exceptionThrown') errores.push(p.exceptionDetails.exception?.description?.split('\n')[0] || p.exceptionDetails.text);
    // Violaciones de la CSP (y otros avisos de seguridad del navegador): llegan por Log, no por la consola de la página
    if (m.method === 'Log.entryAdded' && p.entry.source === 'security') errores.push('seguridad: ' + p.entry.text.slice(0, 200));
    if (m.method === 'Runtime.consoleAPICalled' && p.type === 'error') errores.push('console.error: ' + p.args.map(a => a.value ?? a.description).join(' '));
    if (m.method === 'Network.responseReceived' && p.response.status >= 400 && !/favicon/.test(p.response.url)) fallidas.push(`${p.response.status} ${p.response.url}`);
    if (m.method === 'Network.loadingFailed' && !p.canceled && p.errorText !== 'net::ERR_ABORTED') fallidas.push(`${p.errorText} ${p.type}`);
  };
  // Sin límite, una respuesta perdida de DevTools colgaba la suite entera (7/12/2026): ahora es una falla con nombre
  const send = (method, params = {}) => new Promise(r => {
    const i = ++id;
    const t = setTimeout(() => { if (pend.delete(i)) { const m = `DevTools no respondió a ${method} en 120 s`; console.error(`\n[infraestructura] ${m}`); r({ error: { message: m } }); } }, 120000);
    t.unref();
    pend.set(i, x => { clearTimeout(t); r(x); });
    ws.send(JSON.stringify({ id: i, method, params }));
  });
  ws.onclose = () => { for (const [i, r] of pend) { pend.delete(i); r({ error: { message: 'Chrome cerró la conexión de DevTools' } }); } };
  const ev = async expr => {
    const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
    if (r.exceptionDetails) throw new Error((r.exceptionDetails.exception?.description || r.exceptionDetails.text).split('\n')[0]);
    if (r.error) throw new Error('DevTools: ' + r.error.message);
    // -0, NaN e Infinity no viajan como value sino como unserializableValue
    return r.result && 'unserializableValue' in r.result ? Number(r.result.unserializableValue) : r.result?.value;
  };
  await send('Runtime.enable'); await send('Page.enable'); await send('Network.enable'); await send('Log.enable');
  if (!supabase) {
    const local = readFileSync(join(RAIZ, 'petlife-config.js'), 'utf8').replace(/(supabaseUrl|supabaseAnonKey):\s*'[^']*'/g, "$1: ''");
    (oyentes['Fetch.requestPaused'] ||= []).push(p => send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 200,
      responseHeaders: [{ name: 'Content-Type', value: 'text/javascript' }], body: Buffer.from(local).toString('base64') }));
    await send('Fetch.enable', { patterns: [{ urlPattern: '*petlife-config.js*' }] });
  }
  await send('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: 1, mobile: W < 768 });
  if (W < 768) await send('Emulation.setTouchEmulationEnabled', { enabled: true });
  const media = [];
  if (reducido) media.push({ name: 'prefers-reduced-motion', value: 'reduce' });
  if (oscuro) media.push({ name: 'prefers-color-scheme', value: 'dark' });
  if (media.length) await send('Emulation.setEmulatedMedia', { features: media });
  if (sinCarga) await send('Page.addScriptToEvaluateOnNewDocument', { source: "try{sessionStorage.setItem('petlife-carga','1')}catch(e){}" });
  // Espera a que el documento termine de leerse (con una red lenta puede tardar más que la espera fija) y luego la espera pedida
  const ir = async (u, espera = 2500) => {
    await send('Page.navigate', { url: u }); await sleep(300);
    for (let i = 0; i < 120; i++) { try { if (await ev(`document.readyState!=='loading'&&!!document.body`)) break; } catch {} await sleep(250); }
    // Si el servidor no contestó, Chrome muestra su página de error (origen opaco: localStorage da SecurityError y no hay elementos)
    if (/^chrome-error:/.test(await ev('location.href').catch(() => ''))) { const m = `no cargó ${u}: Chrome mostró su página de error (el servidor local no respondió)`; console.error(`\n[infraestructura] ${m}`); throw new Error('[infraestructura] ' + m); }
    await sleep(espera);
  };
  if (url) await ir(url);
  const shot = async n => { const r = await send('Page.captureScreenshot', { format: 'png' }); writeFileSync(join(SALIDA, n + '.png'), Buffer.from(r.data, 'base64')); };
  // Clic real con el ratón (o toque en celular) en el centro del elemento, después de llevarlo a la vista
  const clic = async sel => {
    const c = await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});if(!e)return null;e.scrollIntoView({block:'center',behavior:'instant'});return 1})()`);
    if (!c) throw new Error('No existe ' + sel);
    // El sitio usa scroll suave: se espera a que el elemento deje de moverse antes de hacer clic
    const pos = `(()=>{const r=document.querySelector(${JSON.stringify(sel)}).getBoundingClientRect();return {x:Math.round(r.x+r.width/2),y:Math.round(r.y+r.height/2)}})()`;
    let c2 = await ev(pos);
    for (let i = 0; i < 20; i++) { await sleep(100); const n = await ev(pos); if (n.x === c2.x && n.y === c2.y) break; c2 = n; }
    for (const type of ['mousePressed', 'mouseReleased']) await send('Input.dispatchMouseEvent', { type, x: c2.x, y: c2.y, button: 'left', clickCount: 1 });
    await sleep(250);
  };
  const escribir = async (sel, texto) => { await ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.focus();e.value='';})()`); await send('Input.insertText', { text: texto }); await ev(`document.querySelector(${JSON.stringify(sel)}).dispatchEvent(new Event('change',{bubbles:true}))`); };
  // Enter necesita text '\r' para que Chrome lo convierta en clic sobre un botón
  const tecla = async key => { for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code: key, windowsVirtualKeyCode: { Escape: 27, Enter: 13, Tab: 9 }[key], ...(key === 'Enter' && type === 'keyDown' ? { text: '\r' } : {}) }); await sleep(150); };
  // Espera a que una expresión deje de cambiar (por ejemplo, la posición durante un scroll suave) y devuelve su valor
  const quieto = async (expr, max = 8000) => { let v = await ev(expr); for (let t = 0; t < max; t += 250) { await sleep(250); const n = await ev(expr); if (n === v) return n; v = n; } return v; };
  return { ev, send, ir, shot, clic, escribir, tecla, quieto, on: (metodo, fn) => (oyentes[metodo] ||= []).push(fn), errores, fallidas, W, cerrar: () => { try { ws.close(); } catch {} matar(chrome); } };
}

// Registro: cada comprobación queda APROBADO o FALLIDO con su motivo; NO VERIFICADO se declara a mano
export const resultados = [];
export async function caso(area, nombre, fn, { prioridad = 'P1' } = {}) {
  try {
    const nota = await fn();
    // Devolver { parcial: 'motivo' } marca PARCIAL: funciona, con una limitación comprobada
    if (nota && nota.parcial) { resultados.push({ area, nombre, estado: 'PARCIAL', nota: nota.parcial, prioridad }); process.stdout.write('p'); }
    else { resultados.push({ area, nombre, estado: 'APROBADO', nota: nota || '' }); process.stdout.write('.'); }
  }
  catch (e) { resultados.push({ area, nombre, estado: 'FALLIDO', nota: String(e.message || e).slice(0, 400), prioridad }); process.stdout.write('F'); }
}
export const noVerificado = (area, nombre, motivo) => resultados.push({ area, nombre, estado: 'NO VERIFICADO', nota: motivo });
export function afirmar(cond, msg) { if (!cond) throw new Error(msg); }
