// Prueba de humo de SOLO LECTURA para un sitio publicado (preview de Netlify) o para un paquete ya armado.
// Uso:
//   node herramientas/pruebas/humo.mjs https://algo.netlify.app/          → contra un sitio publicado
//   node herramientas/pruebas/humo.mjs --paquete petlife-netlify-produccion.zip   → descomprime el zip y lo sirve en local con sus _headers
// Con una cuenta controlada de datos ficticios (nunca de un cliente) prueba también entrar, leer perros y suscripción y salir:
//   PL_HUMO_CORREO=... PL_HUMO_CLAVE=... node herramientas/pruebas/humo.mjs <url>
// No crea pedidos, perros, propuestas ni cuentas: toda escritura que no sea iniciar o cerrar sesión se bloquea en el navegador
// (y se informa si alguna lo intentó). Los eventos de analítica se contestan aquí mismo para no ensuciar la analítica real.
// Resultados y capturas: herramientas/auditoria/preparacion-produccion/humo/
import { mkdirSync, mkdtempSync, writeFileSync, copyFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { tmpdir } from 'node:os';
import { execFileSync } from 'node:child_process';
import { abrir, caso, afirmar, noVerificado, sleep, servidor, resultados, RAIZ, SALIDA } from './lib.mjs';

const args = process.argv.slice(2), SAL = join(RAIZ, 'herramientas', 'auditoria', 'preparacion-produccion', 'humo');
mkdirSync(SAL, { recursive: true });
let URL = args.find(a => /^https?:\/\//.test(a)), srv = null, origen = URL;
if (args.includes('--paquete')) {
  const zip = resolve(args[args.indexOf('--paquete') + 1]), dir = mkdtempSync(join(tmpdir(), 'petlife-humo-'));
  execFileSync(process.platform === 'win32' ? 'C:/Windows/System32/tar.exe' : 'unzip', process.platform === 'win32' ? ['-xf', zip, '-C', dir] : ['-q', zip, '-d', dir]);
  srv = await servidor(8797, dir); URL = srv.url; origen = 'paquete ' + zip.slice(RAIZ.length + 1);
}
if (!URL) { console.error('Falta la URL del sitio o --paquete <zip>'); process.exit(2); }
if (!URL.endsWith('/')) URL += '/';
const cfg = await (await fetch(URL + 'petlife-config.js')).text();
const SU = (cfg.match(/supabaseUrl:\s*'([^']*)'/) || [])[1] || '', KEY = (cfg.match(/supabaseAnonKey:\s*'([^']*)'/) || [])[1] || '';
const proyecto = (SU.match(/https:\/\/([^.]+)/) || [])[1] || 'sin Supabase (modo local)';
console.log(`Prueba de humo · ${origen} · Supabase: ${proyecto}`);
const correo = process.env.PL_HUMO_CORREO, clave = process.env.PL_HUMO_CLAVE;
const bloqueadas = [], eventos = { n: 0 };
// Lo único que puede escribir: iniciar y cerrar sesión, y cotizar (que es de solo lectura aunque vaya por POST)
const permitida = (m, u) => m === 'GET' || m === 'HEAD' || m === 'OPTIONS' || /\/auth\/v1\/(token|logout)/.test(u) || /\/rest\/v1\/rpc\/cotizar_caja$/.test(u);

for (const W of [1440, 390]) {
  const A = W < 768 ? 'Humo celular' : 'Humo computadora', H = W < 768 ? 844 : 900;
  const b = await abrir({ W, H, supabase: true });
  b.on('Fetch.requestPaused', p => {
    const { method: m, url: u } = p.request;
    if (permitida(m, u)) return b.send('Fetch.continueRequest', { requestId: p.requestId });
    if (/\/rest\/v1\/events/.test(u)) { eventos.n++; return b.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 201, body: '' }); }
    bloqueadas.push(`${m} ${u.replace(/\?.*/, '')}`);
    return b.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 403, responseHeaders: [{ name: 'Content-Type', value: 'application/json' }], body: Buffer.from('{"message":"bloqueado por la prueba de humo"}').toString('base64') });
  });
  await b.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  const shot = async n => { await b.shot('humo'); copyFileSync(join(SALIDA, 'humo.png'), join(SAL, `${n}-${W}.png`)); };
  const esperar = async (expr, ms = 15000) => { for (let t = 0; t < ms; t += 250) { if (await b.ev(expr).catch(() => false)) return true; await sleep(250); } return false; };

  await caso(A, 'Portada: carga con su foto y su botón principal', async () => {
    await b.ir(URL, 3000);
    const r = await b.ev(`({h1: !!document.querySelector('h1')?.offsetHeight, foto: [...document.images].some(i => i.currentSrc.includes('media/portada') && i.complete && i.naturalWidth > 0), boton: !!document.querySelector('.h-texto .btn')?.offsetHeight})`);
    await shot('portada');
    afirmar(r.h1 && r.foto && r.boton, JSON.stringify(r));
  });
  await caso(A, 'Navegación: el menú lleva a Planes', async () => {
    await b.ev('scrollTo(0,0)'); await sleep(300);
    if (W < 768) { await b.clic('.btn-menu'); await sleep(450); await b.clic('#menu a[href="#planes"]'); } else await b.clic('.nav ul a[href="#planes"]');
    const top = await b.quieto(`Math.round(document.getElementById('planes').getBoundingClientRect().top)`);
    afirmar(top > -40 && top < 300, `#planes quedó en y=${top}`);
  });
  await caso(A, 'Planes: Esencial y Compañía a la vista', async () => {
    const t = await b.ev(`document.getElementById('planes').textContent`);
    await shot('planes');
    afirmar(t.includes('Esencial') && t.includes('Compañía'), 'faltan planes');
  });
  await caso(A, 'Catálogo: la ficha de un producto abre y se cierra con Esc', async () => {
    await b.clic('.caja-max [data-ficha="kong"]'); await sleep(800);
    afirmar(!(await b.ev(`document.getElementById('producto').hidden`)), 'no abrió');
    await shot('catalogo-ficha');
    await b.tecla('Escape');
    afirmar(await esperar(`document.getElementById('producto').hidden`, 2000), 'no se cerró');
  });
  await caso(A, 'Carrito: agrega un producto (solo en este navegador) y lo muestra', async () => {
    await b.clic('.caja-max .agregar-prod[data-id="kong"]'); await sleep(600);
    afirmar((await b.ev(`JSON.parse(localStorage.getItem('petlife-carrito')||'[]')`)).some(x => x.id === 'kong'), 'no quedó en el carrito');
    if (await b.ev(`document.getElementById('carrito').hidden`)) await b.ev(`PetlifeCarrito.abrir()`);
    await sleep(700); await shot('carrito');
    afirmar((await b.ev(`document.getElementById('carrito').textContent`)).includes('KONG'), 'el carrito no lo muestra');
    await b.tecla('Escape'); await sleep(700);
  });
  await caso(A, 'Configurador: el primer paso valida y avanza', async () => {
    await b.ev(`document.getElementById('arma-su-plan').scrollIntoView()`); await sleep(600);
    await b.escribir(`#arma-su-plan [data-paso="nombre"] input[name=nombre]`, 'Prueba');
    await b.clic(`#arma-su-plan [data-paso="nombre"] button[type=submit]`); await sleep(800);
    await shot('configurador');
    afirmar((await b.ev(`JSON.parse(localStorage.getItem('petlife-recorrido')||'{}').paso`)) === 1, 'no avanzó a la raza');
  });
  await caso(A, 'Porción y precio: el sitio calcula igual que el servidor', async () => {
    if (!SU) return { parcial: 'sin Supabase: solo se comprobó que el sitio cotiza' };
    const r = await b.ev(`(async()=>{const out=[];for(const pl of ['esencial','compania'])for(const p of [{peso:3,meses:4,actividad:'media',tam:'pequeno'},{peso:9,meses:30,actividad:'baja',tam:'mediano'},{peso:22,meses:null,actividad:'alta',tam:'mediano'}]){
      const l=PetlifeNucleo.cotizar(pl,p);const s=await (await fetch(${JSON.stringify(SU)}+'/rest/v1/rpc/cotizar_caja',{method:'POST',headers:{apikey:${JSON.stringify(KEY)},Authorization:'Bearer '+${JSON.stringify(KEY)},'Content-Type':'application/json'},body:JSON.stringify({p_plan:pl,p_perro:p})})).json();
      out.push({pl,peso:p.peso,local:[l.g,l.dias,l.precio,l.kit?l.kit.precio:null].join('/'),servidor:[s.g,s.dias,+s.precio,s.kit==null?null:+s.kit].join('/')})}return out})()`);
    const mal = r.filter(x => x.local !== x.servidor);
    afirmar(!mal.length, JSON.stringify(mal));
    return `${r.length} cotizaciones iguales (${r.map(x => x.local).slice(0, 2).join(' · ')}…)`;
  });
  await caso(A, 'Mi PetLife: abre y ofrece iniciar sesión', async () => {
    await b.ir(URL + 'mi-petlife.html', 2500);
    afirmar(await esperar(`!!document.querySelector('.mp-sesion [data-acceso="entrar"]') || !!document.querySelector('.mp-salir')`), 'no aparece el acceso');
    await shot('mi-petlife');
  });
  if (correo && clave && SU) {
    await caso(A, 'Iniciar sesión, leer perros y suscripción, y cerrar sesión', async () => {
      await b.clic('.mp-sesion [data-acceso="entrar"]'); await sleep(200);
      await b.escribir('.mp-entrar [name=correo]', correo); await b.escribir('.mp-entrar [name=clave]', clave);
      await b.clic('.mp-entrar .btn');
      afirmar(await esperar(`!!document.querySelector('.mp-salir')`, 30000), 'no entró: ' + await b.ev(`document.querySelector('.mp-entrar .r-error')?.textContent||''`));
      await sleep(2500);
      const r = await b.ev(`({perros: JSON.parse(localStorage.getItem('petlife-mascotas')||'[]').length, sus: !!localStorage.getItem('petlife-suscripcion')})`);
      await b.ev(`document.querySelectorAll('input[type=email]').forEach(i=>i.value='cuenta-de-humo@prueba')`); await shot('sesion-iniciada');
      await b.clic('.mp-salir'); await sleep(2500);
      afirmar(await esperar(`!!document.querySelector('.mp-sesion [data-acceso="entrar"]')`), 'no regresó al acceso al salir');
      afirmar(!(await b.ev(`localStorage.getItem('petlife-mascotas')`)), 'quedaron datos de la cuenta en el navegador');
      return `${r.perros} perro(s); suscripción: ${r.sus ? 'sí' : 'no'}`;
    });
  } else noVerificado(A, 'Iniciar sesión, leer perros y suscripción, y cerrar sesión', SU ? 'Falta una cuenta controlada de datos ficticios (PL_HUMO_CORREO y PL_HUMO_CLAVE)' : 'El sitio no tiene Supabase');
  const errs = [...b.errores];
  await caso(A, 'Sin errores de JavaScript ni violaciones de seguridad (CSP)', () => { afirmar(!errs.length, errs.join(' · ')); });
  if (SU) await caso(A, 'Sin conexión: al intentar entrar lo dice y no finge', async () => {
    await b.ir(URL + 'mi-petlife.html', 2500);
    await esperar(`!!document.querySelector('.mp-sesion [data-acceso="entrar"]')`);
    await b.clic('.mp-sesion [data-acceso="entrar"]'); await sleep(200);
    await b.escribir('.mp-entrar [name=correo]', 'sin-red@ejemplo.invalid'); await b.escribir('.mp-entrar [name=clave]', 'no-es-una-clave-1');
    await b.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    await b.clic('.mp-entrar .btn');
    const ok = await esperar(`/conexión|internet/i.test(document.querySelector('.mp-entrar .r-error')?.textContent||'')`, 25000);
    await b.ev(`document.querySelectorAll('input[type=email]').forEach(i=>i.value='sin-red@ejemplo')`); await shot('sin-conexion');
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
    afirmar(ok && !(await b.ev(`!!document.querySelector('.mp-salir')`)), 'mensaje: ' + await b.ev(`document.querySelector('.mp-entrar .r-error')?.textContent||''`));
  });
  b.cerrar();
}
await caso('Humo', 'Ninguna escritura salió hacia el servidor', () => {
  afirmar(!bloqueadas.length, 'se bloquearon: ' + [...new Set(bloqueadas)].join(', '));
  return `${eventos.n} eventos de analítica contestados aquí, sin enviarse`;
});
if (srv) srv.cerrar();

const fecha = new Date().toLocaleString('es-MX', { timeZone: 'America/Hermosillo' });
const cuenta = e => resultados.filter(r => r.estado === e).length;
const md = [`# Prueba de humo`, '', `- Fecha: ${fecha} (hora de Hermosillo)`, `- Sitio: ${origen}`, `- Supabase: ${proyecto}`,
  `- Resultado: ${cuenta('APROBADO')} aprobadas, ${cuenta('PARCIAL')} parciales, ${cuenta('FALLIDO')} fallidas, ${cuenta('NO VERIFICADO')} no verificadas`, '',
  '| Ancho | Prueba | Estado | Detalle |', '|---|---|---|---|', ...resultados.map(r => `| ${r.area} | ${r.nombre} | ${r.estado} | ${String(r.nota).replace(/\|/g, '/')} |`)].join('\n');
writeFileSync(join(SAL, 'resultados.md'), md + '\n');
console.log(`\n${cuenta('APROBADO')} aprobadas · ${cuenta('PARCIAL')} parciales · ${cuenta('FALLIDO')} fallidas · ${cuenta('NO VERIFICADO')} no verificadas`);
for (const r of resultados.filter(r => r.estado === 'FALLIDO')) console.log(`FALLIDO ${r.area} · ${r.nombre}: ${r.nota}`);
process.exit(cuenta('FALLIDO') ? 1 : 0);
