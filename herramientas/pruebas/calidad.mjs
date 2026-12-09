// Portada, accesibilidad (axe-core), teclado, rendimiento y revisión técnica y de seguridad de los archivos.
import { abrir, caso, noVerificado, afirmar, sleep, RAIZ } from './lib.mjs';
import { readFileSync, readdirSync, statSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function (URL) {
  // ---------- Portada 2.5D: foto por capas, puntos con tarjetas y parallax ----------
  {
    const b = await abrir({ url: URL });
    const enVista = s => b.ev(`(()=>{const r=document.querySelector(${JSON.stringify(s)}).getBoundingClientRect();return r.top>=0&&r.bottom<=innerHeight&&r.width>0})()`);
    await caso('Portada', 'Computadora: la foto carga en WebP, el texto a la izquierda y el perro a la derecha', async () => {
      const r = await b.ev(`(()=>{const i=document.querySelector('.h-foto img'),h=document.querySelector('.h-texto h1').getBoundingClientRect();return {ok:i.complete&&i.naturalWidth>0,src:i.currentSrc,der:h.right/innerWidth,video:!!document.querySelector('.hero video'),sw:document.documentElement.scrollWidth<=innerWidth}})()`);
      afirmar(r.ok && /\.webp$/.test(r.src), 'la foto no cargó en WebP: ' + r.src);
      afirmar(r.der < 0.56, 'el titular invade el lado del perro (llega al ' + Math.round(r.der * 100) + ' %)');
      afirmar(!r.video, 'la portada todavía tiene video'); afirmar(r.sw, 'hay scroll horizontal');
      afirmar(await enVista('.h-texto .btn'), 'el botón principal no se ve sin desplazarse');
      return r.src.split('/').pop();
    });
    await caso('Portada', 'Los 3 puntos se ven sobre la foto; la tarjeta abre, se cierra con Esc (vuelve el foco) y con un clic afuera', async () => {
      const n = await b.ev(`[...document.querySelectorAll('.por-spot')].filter(s=>!s.hidden&&s.getBoundingClientRect().right<=innerWidth&&s.getBoundingClientRect().left>=0).length`);
      afirmar(n === 3, `se ven ${n} de 3 puntos`);
      await b.clic('.por-spot[data-i="1"]'); await sleep(450);
      afirmar(!(await b.ev(`document.getElementById('por-c1').hidden`)), 'la tarjeta no abre');
      afirmar(await b.ev(`(()=>{const r=document.getElementById('por-c1').getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.top>=0})()`), 'la tarjeta se sale de la pantalla');
      await b.tecla('Escape'); await sleep(400);
      afirmar(await b.ev(`document.getElementById('por-c1').hidden`), 'Esc no cierra la tarjeta');
      afirmar(await b.ev(`document.activeElement===document.querySelector('.por-spot[data-i="1"]')`), 'el foco no vuelve al punto');
      await b.clic('.por-spot[data-i="0"]'); await sleep(450); await b.clic('.h-texto .h-k'); await sleep(450);
      afirmar(await b.ev(`document.getElementById('por-c0').hidden`), 'un clic afuera no cierra la tarjeta');
    });
    await caso('Portada', 'Con ratón, las capas siguen al cursor (la foto y las motas en sentidos opuestos)', async () => {
      for (const [x, y] of [[300, 300], [1300, 700]]) { await b.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); await sleep(60); }
      await sleep(900);
      const r = await b.ev(`(()=>{const m=s=>new DOMMatrix(getComputedStyle(document.querySelector(s)).transform).m41;return {mx:+getComputedStyle(document.querySelector('.hero')).getPropertyValue('--mx'),foto:m('.h-foto'),motas:m('.h-motas')}})()`);
      afirmar(r.mx > 0.3, 'no siguió al cursor (--mx=' + r.mx + ')');
      afirmar(r.foto < 0 && r.motas > 0, `las capas no se separan (foto ${r.foto.toFixed(1)} px, motas ${r.motas.toFixed(1)} px)`);
      return `foto ${r.foto.toFixed(1)} px, motas ${r.motas.toFixed(1)} px`;
    }, { prioridad: 'P2' });
    await caso('Portada', 'Botón principal lleva al configurador; el secundario a "Cómo funciona"', async () => {
      await b.ir(URL + '?cta', 2000);
      await b.clic('.h-texto .btn');
      let top = await b.quieto(`Math.round(document.getElementById('arma-su-plan').getBoundingClientRect().top)`); afirmar(Math.abs(top) < 200, 'configurador en y=' + top);
      await b.ir(URL + '?cta2', 2000); await b.clic('.h-texto .h-sec');
      top = await b.quieto(`Math.round(document.getElementById('como-funciona').getBoundingClientRect().top)`); afirmar(Math.abs(top) < 200, 'cómo funciona en y=' + top);
    });
    b.cerrar();
    for (const [W, H] of [[390, 844], [360, 740]]) {
      const c = await abrir({ W, H, url: URL });
      await caso('Portada', `Celular ${W} px: foto arriba y texto abajo, botón visible, sin seguir al cursor`, async () => {
        const r = await c.ev(`(()=>{const e=document.querySelector('.h-escena').getBoundingClientRect(),h=document.querySelector('.h-texto h1').getBoundingClientRect(),i=document.querySelector('.h-foto img');return {orden:e.top<h.top&&h.top>=e.bottom-60,src:i.currentSrc,ok:i.naturalWidth>0,sw:document.documentElement.scrollWidth<=innerWidth}})()`);
        afirmar(r.orden, 'el texto no queda debajo de la foto');
        afirmar(r.ok && /movil\.webp$/.test(r.src), 'no usa la foto vertical: ' + r.src);
        afirmar(r.sw, 'hay scroll horizontal');
        afirmar(await c.ev(`(()=>{const r=document.querySelector('.h-texto .btn').getBoundingClientRect();return r.bottom<=innerHeight&&r.height>=44})()`), 'el botón no se ve sin desplazarse o mide menos de 44 px');
        await c.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: 300, y: 200 }] }); await c.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await sleep(500);
        afirmar(+(await c.ev(`getComputedStyle(document.querySelector('.hero')).getPropertyValue('--mx')`)) === 0, 'con el dedo la foto sigue al toque');
      });
      if (W === 390) await caso('Portada', 'Celular: los puntos abren su tarjeta dentro de la pantalla', async () => {
        await c.ev(`scrollTo(0,0)`); await sleep(300);
        await c.clic('.por-spot[data-i="2"]'); await sleep(450);
        afirmar(await c.ev(`(()=>{const e=document.getElementById('por-c2');const r=e.getBoundingClientRect();return !e.hidden&&r.left>=0&&r.right<=innerWidth})()`), 'la tarjeta no abre o se sale');
        afirmar(await c.ev(`document.querySelector('.por-spot[data-i="2"]').getAttribute('aria-label')||document.querySelector('.por-spot[data-i="2"]').textContent.trim()`) === 'Alimentación por etapa', 'el punto perdió su nombre accesible');
      });
      c.cerrar();
    }
    {
      const c = await abrir({ url: URL, reducido: true });
      await caso('Portada', 'Menos movimiento: sin animaciones ni parallax', async () => {
        await c.send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: 1300, y: 700 }); await sleep(600);
        const r = await c.ev(`(()=>({anim:getComputedStyle(document.querySelector('.h-foto img')).animationName,mx:+getComputedStyle(document.querySelector('.hero')).getPropertyValue('--mx'),t:getComputedStyle(document.querySelector('.h-foto')).transform}))()`);
        afirmar(r.anim === 'none' && r.mx === 0 && r.t === 'none', JSON.stringify(r));
      });
      c.cerrar();
    }
    {
      const c = await abrir({});
      await c.send('Fetch.enable', { patterns: [{ urlPattern: '*media/portada/*' }] });
      c.on('Fetch.requestPaused', p => c.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' }));
      await c.ir(URL, 2000);
      await caso('Portada', 'Si la foto no carga: queda un fondo de amanecer, sin puntos, y el texto se lee', async () => {
        const r = await c.ev(`(()=>({sin:document.querySelector('.hero').classList.contains('sin-foto'),spots:getComputedStyle(document.querySelector('.por-spots')).display,h1:document.querySelector('.h-texto h1').getBoundingClientRect().width>0}))()`);
        afirmar(r.sin && r.spots === 'none' && r.h1, JSON.stringify(r));
      }, { prioridad: 'P2' });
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
      const r = await b.ev(`new Promise(res=>{let lcp=0;new PerformanceObserver(l=>{for(const e of l.getEntries())lcp=e.startTime}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>{const rs=performance.getEntriesByType('resource');const kb=Math.round((rs.reduce((t,e)=>t+(e.transferSize||e.encodedBodySize||0),0)+performance.getEntriesByType('navigation')[0].transferSize)/1024);const video=rs.filter(e=>/media\\/portada\\//.test(e.name)).reduce((t,e)=>t+(e.transferSize||0),0);res({kb,n:rs.length,lcp:Math.round(lcp),video:Math.round(video/1024),dom:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)})},300)})`);
      const nota = `${r.kb} KB en ${r.n} solicitudes (foto de portada ${r.video} KB), LCP ${r.lcp} ms, DOM listo ${r.dom} ms con red simulada de 16 Mb/s`;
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
