// Mediciones comparables: LCP de la portada a 1440 px (mismas condiciones que calidad.mjs) y posición final de #planes tras el menú.
import { servidor, abrir, sleep } from '../../../pruebas/lib.mjs';
const srv = await servidor(8798), URL = srv.url, N = +process.argv[2] || 10;
const lcp = [];
for (let i = 0; i < N; i++) {
  const b = await abrir({ W: 1440, H: 900 });
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 70, downloadThroughput: 1.6e6 / 8 * 10, uploadThroughput: 750e3 / 8 * 10 });
  await b.ir(URL, 6000);
  const r = await b.ev(`new Promise(res=>{let e0=null;new PerformanceObserver(l=>{for(const e of l.getEntries())e0=e}).observe({type:'largest-contentful-paint',buffered:true});setTimeout(()=>res({lcp:Math.round(e0?.startTime||0),el:e0?.element?(e0.element.tagName+'.'+(e0.element.className||'')).slice(0,40):'',url:(e0?.url||'').split('/').pop(),dom:Math.round(performance.getEntriesByType('navigation')[0].domContentLoadedEventEnd)}),300)})`);
  lcp.push(r); b.cerrar(); await sleep(500);
}
console.log('LCP 1440 (ms):', lcp.map(x => x.lcp).join(', '));
console.log('elemento LCP:', [...new Set(lcp.map(x => x.el + ' ' + x.url))].join(' | '), '· DOM listo:', lcp.map(x => x.dom).join(', '));
// #planes: igual que navegacion.mjs (cada enlace del menú en orden), registrando cambios de diseño durante el desplazamiento
const planes = [];
for (let i = 0; i < N; i++) {
  const b = await abrir({ url: URL });
  await b.ev(`window.__ls=[];new PerformanceObserver(l=>{for(const e of l.getEntries())window.__ls.push({t:Math.round(e.startTime),v:+e.value.toFixed(4),src:(e.sources||[]).map(s=>s.node?(s.node.id||s.node.className||s.node.tagName||'').toString().slice(0,30):'?').join('+')})}).observe({type:'layout-shift'})`);
  const items = await b.ev(`[...document.querySelectorAll('.nav ul a')].map(a=>a.getAttribute('href')).filter(h=>h.startsWith('#'))`);
  for (const h of items) {
    await b.ev(`scrollTo(0,0)`); await sleep(300);
    const antes = await b.ev(`({alto:document.documentElement.scrollHeight,t:Math.round(performance.now())})`);
    await b.clic(`.nav ul a[href="${h}"]`);
    const top = await b.quieto(`Math.round(document.querySelector('${h}').getBoundingClientRect().top)`);
    await sleep(1500);
    const despues = await b.ev(`({top:Math.round(document.querySelector('${h}').getBoundingClientRect().top),alto:document.documentElement.scrollHeight})`);
    if (h === '#planes') planes.push({ top, tras15s: despues.top, alto: `${antes.alto}→${despues.alto}`, cambios: (await b.ev(`window.__ls.filter(x=>x.t>=${antes.t})`)).map(x => `${x.v}@${x.src}`).join(' ') || '—' });
  }
  b.cerrar(); await sleep(300);
}
console.log('#planes:'); planes.forEach((p, i) => console.log(`  ${i + 1}: y=${p.top} (1.5 s después y=${p.tras15s}) · alto ${p.alto} · layout-shift: ${p.cambios}`));
srv.cerrar(); process.exit(0);
