// ¿Las fuentes de Google cambian el alto de la página y desvían el desplazamiento a #planes? y ¿explican el LCP lento?
import { servidor, abrir, sleep } from '../../../pruebas/lib.mjs';
const srv = await servidor(8799), URL = srv.url;
const medir = async (modo) => {
  const b = await abrir({ W: 1440, H: 900, supabase: true });
  const retenidas = [];
  {
    b.on('Fetch.requestPaused', p => { if (p.request.url.includes("/rest/v1/events")) return b.send('Fetch.failRequest', { requestId: p.requestId, errorReason: "Failed" }); if (/fonts\.(gstatic|googleapis)\.com/.test(p.request.url)) { if (modo === 'sin') return b.send('Fetch.failRequest', { requestId: p.requestId, errorReason: 'Failed' }); retenidas.push(p.requestId); return; } b.send('Fetch.continueRequest', { requestId: p.requestId }); });
    await b.send('Fetch.enable', { patterns: [{ urlPattern: '*' }] });
  }
  await b.ir(URL, 2500);
  const a = await b.ev(`({alto:document.documentElement.scrollHeight, planes:Math.round(document.getElementById('planes').getBoundingClientRect().top+scrollY), fuentes:document.fonts.status})`);
  let r = { modo, ...a };
  if (modo === 'tarde') {
    await b.ev('scrollTo(0,0)'); await sleep(300);
    await b.clic('.nav ul a[href="#planes"]'); await sleep(250);
    for (const id of retenidas) await b.send('Fetch.continueRequest', { requestId: id });   // las fuentes llegan a media animación
    const top = await b.quieto(`Math.round(document.getElementById('planes').getBoundingClientRect().top)`);
    await sleep(1500);
    r = { ...r, topTrasMenu: top, altoFinal: await b.ev('document.documentElement.scrollHeight'), fuentesFinal: await b.ev('document.fonts.status') };
  }
  const lcp = await b.ev(`new Promise(res=>{let e0=null;new PerformanceObserver(l=>{for(const e of l.getEntries())e0=e}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>res(Math.round(e0?.startTime||0)+' ms '+(e0?.element?.tagName||'')),300)})`);
  b.cerrar(); return { ...r, lcp };
};
for (const m of ['normal', 'sin', 'tarde', 'tarde', 'tarde']) console.log(JSON.stringify(await medir(m)));
srv.cerrar(); process.exit(0);
