// Portada, accesibilidad (axe-core), teclado, rendimiento y revisión técnica y de seguridad de los archivos.
import { abrir, caso, noVerificado, afirmar, sleep, RAIZ } from './lib.mjs';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function (URL) {
  // ---------- Portada ----------
  {
    const b = await abrir({ url: URL });
    const prog = async p => { await b.ev(`(()=>{const h=document.querySelector('.hero');scrollTo(0,${p}*(h.offsetHeight-innerHeight))})()`); await sleep(2000); };
    await caso('Portada', 'El scroll abre la caja y avanza el video', async () => {
      await prog(0.06); const op = await b.ev(`+document.querySelector('.flap.l').style.opacity||1`);
      await prog(0.6); const t = await b.ev(`document.querySelector('.film').currentTime`);
      afirmar(t > 0.5, 'el video no avanza (t=' + t + ')'); return `tapas ${op}, video ${t.toFixed(2)} s`;
    });
    await caso('Portada', 'Al final: titular, botones y 3 hotspots; la tarjeta abre y cierra', async () => {
      await prog(1);
      afirmar(await b.ev(`document.querySelector('.por-t').classList.contains('on')`), 'el final no aparece');
      await b.clic('.por-spot[data-i="1"]'); await sleep(400);
      afirmar(!(await b.ev(`document.getElementById('por-c1').hidden`)), 'la tarjeta no abre');
      await b.tecla('Escape'); await sleep(300);
      afirmar(await b.ev(`document.getElementById('por-c1').hidden`), 'Esc no cierra la tarjeta');
    });
    await caso('Portada', 'Botón principal lleva al configurador; el secundario a "Cómo funciona"', async () => {
      await b.clic('.por-t .btn'); await sleep(1300);
      let top = await b.ev(`Math.round(document.getElementById('arma-su-plan').getBoundingClientRect().top)`); afirmar(Math.abs(top) < 200, 'configurador en y=' + top);
      await prog(1); await b.clic('.por-t .acts a:not(.btn)'); await sleep(1300);
      top = await b.ev(`Math.round(document.getElementById('como-funciona').getBoundingClientRect().top)`); afirmar(Math.abs(top) < 200, 'cómo funciona en y=' + top);
    });
    await caso('Portada', 'Computadora: sin desplazarse hay un camino al configurador y el video no se descarga todavía', async () => {
      await b.ir(URL + '?entrada', 2500); // otra URL: que el navegador no restaure el scroll de la prueba anterior
      const r = await b.ev(`(()=>{const a=document.querySelector('.por-saltar'),q=a.getBoundingClientRect(),s=getComputedStyle(a);return {ve:s.visibility==='visible'&&+s.opacity>0.9&&q.top>=0&&q.bottom<=innerHeight,video:!!document.querySelector('.film').currentSrc}})()`);
      afirmar(r.ve, 'el atajo no se ve al entrar');
      afirmar(!r.video, 'descargó el video antes de que la persona se desplace');
      await b.clic('.por-saltar');
      // El scroll suave cruza las 5 pantallas de la portada: se espera a que se detenga
      const top = await b.quieto(`Math.round(document.getElementById('arma-su-plan').getBoundingClientRect().top)`); afirmar(Math.abs(top) < 200, 'configurador en y=' + top);
    }, { prioridad: 'P2' });
    await caso('Portada', 'El atajo se va cuando aparece el botón principal', async () => {
      await b.ir(URL, 1500); await prog(1);
      afirmar(await b.ev(`getComputedStyle(document.querySelector('.por-saltar')).visibility==='hidden'`), 'el atajo sigue junto al botón principal');
    }, { prioridad: 'P3' });
    b.cerrar();
    for (const [W, red] of [[390, false], [1440, true]]) {
      const c = await abrir({ W, H: W < 768 ? 844 : 900, url: URL, reducido: red });
      await caso('Portada', `${W < 768 ? 'Celular' : 'Menos movimiento'}: foto fija, sin descargar el video, botón visible`, async () => {
        afirmar(!(await c.ev(`document.querySelector('.film').currentSrc`)), 'descargó el video');
        afirmar(await c.ev(`(()=>{const r=document.querySelector('.por-t .btn').getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight})()`), 'el botón no se ve sin desplazarse');
        afirmar(await c.ev(`document.querySelector('.still img').complete && document.querySelector('.still img').naturalWidth>0`), 'la foto no cargó');
      });
      c.cerrar();
    }
  }

  // ---------- Accesibilidad: axe-core (WCAG 2.1 A y AA) en claro y oscuro ----------
  const AXE = 'https://cdn.jsdelivr.net/npm/axe-core@4.10.2/axe.min.js';
  for (const p of ['index.html', 'mi-petlife.html', 'confianza.html']) {
    for (const oscuro of [false, true]) {
      const b = await abrir({ url: URL + p, oscuro });
      if (oscuro) { await b.ev(`localStorage.setItem('petlife-tema','oscuro')`); await b.ir(URL + p, 2500); }
      await caso('Accesibilidad', `${p} (${oscuro ? 'oscuro' : 'claro'}): sin fallas graves de axe (WCAG 2.1 AA)`, async () => {
        await b.ev(`new Promise((r,x)=>{const s=document.createElement('script');s.src='${AXE}';s.onload=r;s.onerror=()=>x(new Error('no cargó axe'));document.head.appendChild(s)})`);
        const v = await b.ev(`axe.run(document,{runOnly:{type:'tag',values:['wcag2a','wcag2aa','wcag21a','wcag21aa']}}).then(r=>r.violations.map(v=>({id:v.id,imp:v.impact,n:v.nodes.length,ej:v.nodes[0]?.target?.join(' ')})))`);
        const graves = v.filter(x => ['serious', 'critical'].includes(x.imp)), leves = v.filter(x => !['serious', 'critical'].includes(x.imp));
        afirmar(!graves.length, graves.map(x => `${x.id} ×${x.n} (${x.ej})`).join('; '));
        if (leves.length) return { parcial: 'Leves: ' + leves.map(x => `${x.id} ×${x.n}`).join(', ') };
      }, { prioridad: 'P2' });
      b.cerrar();
    }
  }
  {
    const b = await abrir({ url: URL });
    await caso('Accesibilidad', 'Teclado: "Saltar al contenido" es lo primero y el foco se ve', async () => {
      await b.tecla('Tab');
      const r = await b.ev(`(()=>{const a=document.activeElement,s=getComputedStyle(a);return {txt:a.textContent.trim(),visible:a.getBoundingClientRect().height>0,borde:s.outlineStyle!=='none'||s.boxShadow!=='none'}})()`);
      afirmar(/saltar/i.test(r.txt) && r.visible && r.borde, JSON.stringify(r));
    }, { prioridad: 'P2' });
    await caso('Accesibilidad', 'Teclado: las hojas atrapan el foco y Esc regresa al botón que las abrió', async () => {
      await b.ev(`document.querySelector('.cart').focus()`); await b.tecla('Enter'); await sleep(500);
      const dentro = await b.ev(`document.getElementById('carrito').contains(document.activeElement)`);
      for (let i = 0; i < 12; i++) await b.tecla('Tab');
      const sigue = await b.ev(`document.getElementById('carrito').contains(document.activeElement)`);
      await b.tecla('Escape'); await sleep(400);
      const regreso = await b.ev(`document.activeElement.classList.contains('cart')`);
      afirmar(dentro && sigue && regreso, JSON.stringify({ dentro, sigue, regreso }));
    }, { prioridad: 'P2' });
    b.cerrar();
  }

  // ---------- Rendimiento (servidor local: sirve para comparar, no son tiempos reales de internet) ----------
  for (const W of [1440, 390]) {
    const b = await abrir({ W, H: W < 768 ? 844 : 900 });
    await b.send('Network.setCacheDisabled', { cacheDisabled: true });
    await b.send('Network.emulateNetworkConditions', { offline: false, latency: 70, downloadThroughput: 1.6e6 / 8 * 10, uploadThroughput: 750e3 / 8 * 10 });
    await b.ir(URL, 6000);
    await caso('Rendimiento', `Inicio a ${W} px: peso, solicitudes y LCP`, async () => {
      const r = await b.ev(`new Promise(res=>{let lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>{const rs=performance.getEntriesByType('resource');const kb=Math.round((rs.reduce((t,e)=>t+(e.transferSize||e.encodedBodySize||0),0)+performance.getEntriesByType('navigation')[0].transferSize)/1024);const video=rs.filter(e=>/\\.mp4/.test(e.name)).reduce((t,e)=>t+(e.transferSize||0),0);res({kb,n:rs.length,lcp:Math.round(lcp),video:Math.round(video/1024),dom:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)})},300)})`);
      const nota = `${r.kb} KB en ${r.n} solicitudes (video ${r.video} KB), LCP ${r.lcp} ms, DOM listo ${r.dom} ms con red simulada de 16 Mb/s`;
      if (r.lcp > 2500 || r.kb > 3000) return { parcial: nota };
      return nota;
    }, { prioridad: 'P2' });
    b.cerrar();
  }
  noVerificado('Rendimiento', 'Tiempos reales en Netlify y en un celular real', 'Se midió en local con red simulada; falta una medición con Lighthouse sobre el sitio publicado.');

  // ---------- Revisión técnica y de seguridad de los archivos ----------
  const archivos = readdirSync(RAIZ).filter(f => /\.(js|html|css|mjs|toml)$/.test(f)).concat(readdirSync(join(RAIZ, 'netlify/functions')).map(f => 'netlify/functions/' + f));
  const texto = Object.fromEntries(archivos.map(f => [f, readFileSync(join(RAIZ, f), 'utf8')]));
  await caso('Seguridad', 'Ninguna clave secreta en el sitio', () => {
    const pat = /service_role|sk-ant-[\w-]{10,}|sk-[A-Za-z0-9]{20,}|eyJ[A-Za-z0-9_-]{30,}\.[A-Za-z0-9_-]{20,}|AKIA[0-9A-Z]{16}|-----BEGIN [A-Z ]*PRIVATE KEY/;
    const con = archivos.filter(f => !f.startsWith('netlify/') && pat.test(texto[f].replace(/NUNCA pongas aquí la clave "service_role"|la clave `service_role`|clave "service_role"/g, '')));
    afirmar(!con.length, con.join(', '));
  }, { prioridad: 'P0' });
  await caso('Seguridad', 'La función del asistente lee su clave del servidor, no del sitio', () => {
    const f = texto['netlify/functions/asistente.mjs'];
    afirmar(/process\.env|Netlify\.env/.test(f) && !/sk-ant-/.test(f), 'no usa variables de entorno');
  }, { prioridad: 'P0' });
  await caso('Seguridad', 'El esquema de Supabase activa RLS en cada tabla con datos de clientes', () => {
    const sql = readFileSync(join(RAIZ, 'supabase/esquema.sql'), 'utf8');
    const tablas = [...sql.matchAll(/create table if not exists public\.(\w+)/g)].map(m => m[1]);
    const sinRls = tablas.filter(t => !new RegExp(`alter table public\\.${t}\\s+enable row level security`, 'i').test(sql));
    afirmar(!sinRls.length, 'sin RLS: ' + sinRls.join(', '));
    return `${tablas.length} tablas (revisión del archivo, no de una base en vivo)`;
  }, { prioridad: 'P0' });
  await caso('Seguridad', 'Encabezados de seguridad en Netlify', () => {
    const t = texto['netlify.toml'], faltan = ['Content-Security-Policy', 'X-Frame-Options|frame-ancestors', 'Permissions-Policy'].filter(h => !new RegExp(h).test(t));
    if (faltan.length) return { parcial: 'Tiene nosniff y Referrer-Policy; faltan ' + faltan.join(', ') };
  }, { prioridad: 'P3' });
  await caso('Técnico', 'Archivos sin uso publicados', () => {
    const todo = Object.values(texto).join('\n');
    const media = readdirSync(join(RAIZ, 'media')).filter(f => statSync(join(RAIZ, 'media', f)).isFile());
    const sinUso = media.filter(f => !todo.includes(f)).concat(['golden3d.js', 'planes3d.js'].filter(f => existsSync(join(RAIZ, f)) && !new RegExp(`['"/]${f.replace('.', '\\.')}`).test(Object.entries(texto).filter(([k]) => k !== f).map(([, v]) => v).join('\n'))));
    if (sinUso.length) return { parcial: sinUso.map(f => `${f} (${Math.round(statSync(join(RAIZ, f.endsWith('.js') ? f : 'media/' + f)).size / 1024)} KB)`).join(', ') };
  }, { prioridad: 'P3' });
  await caso('Técnico', 'Tamaño de los módulos', () => {
    const grandes = archivos.filter(f => f.endsWith('.js')).map(f => [f, texto[f].split('\n').length]).filter(([, n]) => n > 400).sort((a, c) => c[1] - a[1]);
    if (grandes.length) return { parcial: grandes.map(([f, n]) => `${f} ${n} líneas`).join(', ') };
  }, { prioridad: 'P3' });
}
