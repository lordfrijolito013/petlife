// Navegación: enlaces internos de todas las páginas, menú de escritorio y de celular, rutas viejas, ruta inexistente, pantalla de carga.
import { abrir, caso, noVerificado, afirmar, sleep, RAIZ } from './lib.mjs';
import { readFileSync, existsSync } from 'node:fs';
import { join } from 'node:path';

export default async function (URL) {
  const PAGINAS = ['index.html', 'confianza.html', 'mi-petlife.html', 'academico.html'];
  const html = Object.fromEntries(PAGINAS.map(p => [p, readFileSync(join(RAIZ, p), 'utf8')]));
  const tieneId = (pag, id) => new RegExp(`id=["']${id}["']`).test(html[pag]);

  for (const pag of PAGINAS) {
    const b = await abrir({ url: URL + pag });
    // Los ids que crea el JavaScript (catálogo, configurador, paneles) se buscan en la página ya armada
    const enlaces = await b.ev(`[...document.querySelectorAll('a[href]')].map(a=>a.getAttribute('href'))`);
    const ids = new Set(await b.ev(`[...document.querySelectorAll('[id]')].map(e=>e.id)`));
    await caso('Navegación', `${pag}: enlaces a secciones de la misma página`, () => {
      const rotos = [...new Set(enlaces.filter(h => /^#./.test(h)).map(h => h.slice(1)))].filter(id => !ids.has(id));
      afirmar(!rotos.length, 'Sin destino: #' + rotos.join(', #'));
      return `${enlaces.filter(h => h.startsWith('#')).length} enlaces internos`;
    });
    await caso('Navegación', `${pag}: enlaces a otras páginas y archivos del sitio`, async () => {
      const locales = [...new Set(enlaces.filter(h => !/^(#|https?:|mailto:|tel:)/.test(h)))];
      const malos = [];
      for (const h of locales) {
        const [ruta, ancla] = h.split('#');
        const r = await fetch(URL + ruta.replace(/^\//, ''));
        if (!r.ok) { malos.push(`${h} (${r.status})`); continue; }
        if (ancla && PAGINAS.includes(ruta) && !tieneId(ruta, ancla) && !['arma-su-plan', 'la-caja'].includes(ancla)) malos.push(`${h} (sin #${ancla})`);
      }
      afirmar(!malos.length, malos.join('; '));
      return `${locales.length} destinos`;
    });
    await caso('Técnico', `${pag}: sin errores de consola ni solicitudes fallidas al cargar`, () => {
      afirmar(!b.errores.length && !b.fallidas.length, [...b.errores, ...b.fallidas].join(' | '));
    });
    b.cerrar();
  }
  noVerificado('Navegación', 'Enlaces externos (Profeco, leyes, fuentes, redes)', 'No se abrieron uno por uno: dependen de sitios de terceros.');

  // Menú de escritorio: cada enlace lleva a su sección
  {
    const b = await abrir({ url: URL });
    const items = await b.ev(`[...document.querySelectorAll('.nav ul a')].map(a=>a.getAttribute('href'))`);
    for (const h of items.filter(h => h.startsWith('#'))) {
      await caso('Navegación', `Menú de escritorio: ${h}`, async () => {
        await b.ev(`scrollTo(0,0)`); await sleep(300);
        await b.clic(`.nav ul a[href="${h}"]`);
        const top = await b.quieto(`Math.round(document.querySelector('${h}').getBoundingClientRect().top)`);
        afirmar(top > -40 && top < 260, `la sección quedó en y=${top}`);
      });
    }
    await caso('Navegación', 'Menú de escritorio: Mi PetLife abre su página', async () => {
      await b.clic(`.nav ul a[href="mi-petlife.html"]`); await sleep(2500);
      afirmar((await b.ev('location.pathname')).includes('mi-petlife'), await b.ev('location.href'));
    });
    await caso('Navegación', 'Botón Atrás del navegador regresa a la página anterior', async () => {
      await b.ev('history.back()'); await sleep(2500);
      afirmar(!(await b.ev('location.pathname')).includes('mi-petlife'), await b.ev('location.href'));
    });
    b.cerrar();
  }

  // Menú del celular
  {
    const b = await abrir({ W: 390, H: 844, url: URL });
    await caso('Navegación', 'Celular: el botón Menú abre el menú', async () => {
      await b.clic('.btn-menu'); await sleep(500);
      afirmar(!(await b.ev(`document.getElementById('menu').hidden`)), 'el menú sigue oculto');
    });
    await caso('Navegación', 'Celular: Esc cierra el menú', async () => {
      await b.tecla('Escape'); await sleep(400);
      afirmar(await b.ev(`document.getElementById('menu').hidden`), 'el menú sigue abierto');
    });
    const items = await b.ev(`[...document.querySelectorAll('#menu a')].map(a=>a.getAttribute('href'))`);
    for (const h of items.filter(h => h.startsWith('#'))) {
      await caso('Navegación', `Celular, menú: ${h}`, async () => {
        await b.ev(`scrollTo(0,0)`); await b.clic('.btn-menu'); await sleep(450);
        await b.clic(`#menu a[href="${h}"]`); await b.quieto(`Math.round(document.querySelector('${h}')?.getBoundingClientRect().top)`);
        const r = await b.ev(`({cerrado: document.getElementById('menu').hidden, top: Math.round(document.querySelector('${h}')?.getBoundingClientRect().top), hoja: !!document.querySelector('.hoja:not([hidden])')})`);
        afirmar(r.cerrado || r.hoja, 'el menú no se cerró');
        afirmar(r.hoja || (r.top > -40 && r.top < 300), `la sección quedó en y=${r.top}`);
        if (r.hoja) { await b.tecla('Escape'); await sleep(300); }
      });
    }
    b.cerrar();
  }

  // Rutas: viejas (?ir=, ?desde=landing), inexistente y redirecciones de Netlify
  {
    const b = await abrir({});
    for (const [q, id] of [['?ir=la-caja', 'la-caja'], ['?desde=landing', 'arma-su-plan'], ['?ir=derechos', 'derechos']]) {
      await caso('Navegación', `Ruta vieja ${q} lleva a #${id}`, async () => {
        await b.ir(URL + q, 3500);
        const top = await b.ev(`Math.round(document.getElementById('${id}').getBoundingClientRect().top)`);
        afirmar(top > -40 && top < 300, `#${id} quedó en y=${top}`);
      }, { prioridad: 'P2' });
    }
    b.cerrar();
  }
  await caso('Navegación', 'Ruta inexistente responde 404', async () => {
    const r = await fetch(URL + 'no-existe-esta-pagina');
    afirmar(r.status === 404, 'respondió ' + r.status);
  }, { prioridad: 'P3' });
  await caso('Navegación', 'Página 404 propia con estilos y regreso al sitio, también en una ruta anidada', async () => {
    afirmar(existsSync(join(RAIZ, '404.html')), 'No hay 404.html: en Netlify se ve la página genérica de Netlify, sin menú ni regreso al sitio');
    // Se abre el archivo en una ruta anidada, como lo sirve Netlify para /a/b/c
    const c = await abrir({ url: URL + 'a/b/no-existe' });
    const r = await c.ev(`(()=>{const a=document.querySelector('main a[href="/"]');return {css:getComputedStyle(document.querySelector('.nav')).display!=='inline'&&[...document.styleSheets].length>=5,regreso:!!a,logo:document.querySelector('.logo').complete&&document.querySelector('.logo').naturalWidth>0}})()`);
    await c.shot('pagina-404');
    c.cerrar();
    afirmar(r.css && r.regreso && r.logo, JSON.stringify(r));
  }, { prioridad: 'P3' });
  // Formularios de Netlify: Netlify solo guarda los campos declarados en el HTML; lo demás se pierde sin aviso
  await caso('Formularios', 'Cada campo que envían pedidos, encuesta y aviso está declarado en su formulario de index.html', async () => {
    const decl = n => { const m = html['index.html'].match(new RegExp(`<form name="${n}"[\\s\\S]*?</form>`)); afirmar(m, `no está el formulario ${n}`); return new Set([...m[0].matchAll(/name="([\w-]+)"/g)].map(x => x[1]).filter(x => x !== n)); };
    const tienda = readFileSync(join(RAIZ, 'tienda.js'), 'utf8').match(/'form-name': 'pedidos'[\s\S]*?\n\s*\};/)[0];
    const enviados = { pedidos: [...tienda.matchAll(/(?:^|[{,]\s*)'?([\w-]+)'?:\s/gm)].map(x => x[1]),
      encuesta: ['form-name', 'sitio-web', 'version', 'fecha', 'comentario', ...[...readFileSync(join(RAIZ, 'encuesta.js'), 'utf8').matchAll(/\{ id: '(\w+)'/g)].map(x => x[1])],
      aviso: ['form-name', 'sitio-web', 'correo'] };
    afirmar(enviados.pedidos.length >= 16, 'no se pudieron leer los campos de pedidos en tienda.js: ' + enviados.pedidos.join(','));
    const faltan = Object.entries(enviados).flatMap(([n, cs]) => cs.filter(c => c !== 'form-name' && !decl(n).has(c)).map(c => `${n}.${c}`));
    afirmar(!faltan.length, 'sin declarar: ' + faltan.join(', '));
    return Object.entries(enviados).map(([n, cs]) => `${n}: ${cs.length - 1}`).join(' · ');
  });
  {
    const b = await abrir({ url: URL });
    // fetch se reemplaza en la página: no sale nada; se prueba qué dice el sitio si Netlify acepta (200) o rechaza (404) el aviso
    const enviar = st => b.ev(`(async()=>{window.__cuerpo=null;window.fetch=async(u,o)=>{window.__cuerpo=o.body;return new Response('',{status:${st}})};
      const f=document.querySelector('.f-aviso'),ok=f.querySelector('.ok');ok.hidden=true;f.querySelector('button').disabled=false;f.correo.value='prueba@example.com';
      f.requestSubmit();for(let i=0;i<40&&ok.hidden;i++)await new Promise(r=>setTimeout(r,50));return {txt:ok.hidden?'':ok.textContent,cuerpo:window.__cuerpo,boton:f.querySelector('button').disabled}})()`);
    await caso('Formularios', 'Aviso: con respuesta 200 confirma, y manda form-name, correo y la trampa vacía', async () => {
      const r = await enviar(200);
      afirmar(/^Listo/.test(r.txt), 'dijo: ' + r.txt);
      const q = new URLSearchParams(r.cuerpo || '');
      afirmar(q.get('form-name') === 'aviso' && q.get('correo') === 'prueba@example.com' && q.get('sitio-web') === '', 'cuerpo: ' + r.cuerpo);
    });
    await caso('Formularios', 'Aviso: si Netlify responde 404 no dice "Listo" y deja reintentar', async () => {
      const r = await enviar(404);
      afirmar(/No se pudo enviar/.test(r.txt) && !r.boton, JSON.stringify(r));
    });
    b.cerrar();
  }
  noVerificado('Navegación', 'Redirecciones 301 de netlify.toml (/landing, /productos, /legal)', 'Solo funcionan en Netlify; en local se probaron los destinos (?ir=, ?desde=).');

  // Pantalla de carga: aparece la primera vez y se quita sola
  {
    const b = await abrir({ url: URL, sinCarga: false });
    await caso('Navegación', 'Pantalla de carga se quita sola', async () => {
      await sleep(3000);
      const v = await b.ev(`(()=>{const c=document.querySelector('.carga');if(!c)return 'quitada';const s=getComputedStyle(c);return s.display==='none'||s.visibility==='hidden'||+s.opacity===0||c.hidden?'oculta':'visible'})()`);
      afirmar(v !== 'visible', 'sigue tapando la página después de 3 s');
      return v;
    });
    b.cerrar();
  }
  // Páginas sin botón de menú: en celular sus enlaces deben seguir visibles y caber
  for (const p of ['mi-petlife.html', 'confianza.html']) {
    const c = await abrir({ W: 360, H: 740, url: URL + p });
    await caso('Navegación', `Celular (360 px): ${p} muestra sus 4 enlaces (con Arma su plan) sin tapar el contenido`, async () => {
      const r = await c.ev(`(()=>{const u=document.querySelector('.nav ul'),as=[...u.querySelectorAll('a')].filter(a=>getComputedStyle(a.parentElement).display!=='none');return {plan:as.some(a=>/#arma-su-plan$/.test(a.href)),ok:as.length===4&&as.every(a=>{const q=a.getBoundingClientRect();return q.width>0&&q.right<=innerWidth&&q.height>=24}),nav:document.querySelector('.nav').getBoundingClientRect().bottom,h1:document.querySelector('main h1').getBoundingClientRect().top}})()`);
      afirmar(r.ok, 'algún enlace no se ve, se sale o mide menos de 24 px de alto');
      afirmar(r.plan, 'en celular no hay camino a "Arma su plan"');
      afirmar(r.h1 > r.nav, `el encabezado tapa el título (${Math.round(r.nav)} > ${Math.round(r.h1)})`);
    }, { prioridad: 'P1' });
    c.cerrar();
  }
}
