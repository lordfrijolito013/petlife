import { servidor, abrir, sleep } from '../../../pruebas/lib.mjs';
const srv = await servidor(8800), URL = srv.url;
for (let i = 0; i < 10; i++) {
  const b = await abrir({ W: 1440, H: 900 });
  await b.send('Network.setCacheDisabled', { cacheDisabled: true });
  await b.send('Network.emulateNetworkConditions', { offline: false, latency: 70, downloadThroughput: 1.6e6 / 8 * 10, uploadThroughput: 750e3 / 8 * 10 });
  await b.ir(URL, 6000);
  const r = await b.ev(`new Promise(res=>{const L=[];new PerformanceObserver(l=>{for(const e of l.getEntries())L.push(Math.round(e.startTime)+' '+(e.element?.tagName||'?')+(e.url?' '+e.url.split('/').pop():''))}).observe({type:'largest-contentful-paint',buffered:true});
    setTimeout(()=>{const rs=performance.getEntriesByType('resource');const t=n=>{const e=rs.find(x=>x.name.includes(n));return e?Math.round(e.responseEnd):'-'};
    res({lcp:L.join(' → '),portada:t('media/portada/golden-2400'),fuenteCSS:t('fonts.googleapis'),fuentes:rs.filter(x=>x.name.includes('gstatic')).map(x=>Math.round(x.responseEnd)).join('/'),three:t('three.module'),fcp:Math.round(performance.getEntriesByName('first-contentful-paint')[0]?.startTime||0)})},300)})`);
  console.log(`${i + 1}: LCP ${r.lcp} | FCP ${r.fcp} | foto ${r.portada} | css fuentes ${r.fuenteCSS} | fuentes ${r.fuentes} | three ${r.three}`);
  b.cerrar(); await sleep(500);
}
srv.cerrar(); process.exit(0);
