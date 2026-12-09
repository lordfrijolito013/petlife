// Responsive: 6 anchos × 4 páginas (scroll horizontal, texto cortado, errores) y hojas abiertas en celular y tableta.
import { abrir, caso, afirmar, sleep } from './lib.mjs';

const ANCHOS = [[1920, 1080], [1440, 900], [1024, 768], [768, 1024], [390, 844], [360, 740]];
const PAGINAS = ['index.html', 'mi-petlife.html', 'confianza.html', 'academico.html'];
// Texto que se sale de su caja y queda oculto (no cuenta lo que se oculta a propósito: carruseles, lectores de pantalla)
const CORTADOS = `[...document.querySelectorAll('body *')].filter(e=>{
  if(!e.childNodes.length||![...e.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))return false;
  if(e.closest('[aria-hidden="true"],.sr,.vitrina,[hidden],.hoja[hidden],.por-spots,.bands,.box'))return false;
  const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||e.offsetParent===null)return false;
  const corta=(s.overflowX!=='visible'||s.textOverflow==='ellipsis')&&e.scrollWidth>e.clientWidth+2;
  return corta}).slice(0,6).map(e=>e.tagName.toLowerCase()+(e.className&&typeof e.className==='string'?'.'+e.className.split(' ')[0]:'')+': '+e.textContent.trim().slice(0,40))`;

export default async function (URL) {
  for (const [W, H] of ANCHOS) {
    const b = await abrir({ W, H });
    for (const p of PAGINAS) {
      await b.ir(URL + p, 2800);
      await caso('Responsive', `${p} a ${W} px: sin scroll horizontal`, async () => {
        const sw = await b.ev('document.documentElement.scrollWidth');
        if (sw > W) { const culpables = await b.ev(`[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>${W}+1&&getComputedStyle(e).position!=='fixed').slice(0,4).map(e=>e.tagName+'.'+String(e.className).split(' ')[0])`); throw new Error(`ancho ${sw}: ${culpables}`); }
      }, { prioridad: 'P2' });
      await caso('Responsive', `${p} a ${W} px: sin texto cortado`, async () => {
        // Se recorre la página para que se arme lo que aparece al desplazarse
        await b.ev(`(async()=>{for(let y=0;y<document.body.scrollHeight;y+=innerHeight*0.9){scrollTo(0,y);await new Promise(r=>setTimeout(r,40))}scrollTo(0,0)})()`); await sleep(400);
        const c = await b.ev(CORTADOS);
        if (c.length) return { parcial: c.join(' · ') };
      }, { prioridad: 'P3' });
      if (W === 1440 || W === 390) await b.shot(`resp-${p.replace('.html', '')}-${W}`);
    }
    if (W <= 768) {
      await b.ir(URL, 2800);
      const hojas = [['carrito', `document.querySelector('.cart').click()`], ['producto', `document.querySelector('.caja-max [data-ficha="kong"]').click()`],
        ['pago', `(()=>{localStorage.setItem('petlife-carrito',JSON.stringify([{tipo:'producto',id:'kong',nombre:'KONG Classic',presentacion:'M',precio:349,cantidad:1}]));document.querySelector('.cart').click();setTimeout(()=>document.querySelector('#carrito .c-pagar').click(),300)})()`],
        ['menu', `document.querySelector('.btn-menu').click()`], ['terminos', `location.hash='';document.querySelector('a[href="#terminos"]').click()`]];
      for (const [id, abrirJs] of hojas) {
        await caso('Responsive', `Hoja "${id}" a ${W} px cabe en la pantalla`, async () => {
          await b.ir(URL, 2600); await b.ev(abrirJs); await sleep(900);
          const r = await b.ev(`(()=>{const h=document.getElementById('${id}');if(!h||h.hidden)return null;const q=h.getBoundingClientRect(),c=h.querySelector('.hoja-cuerpo')||h;return {der:Math.round(q.right),izq:Math.round(q.left),sw:c.scrollWidth,cw:c.clientWidth}})()`);
          afirmar(r, 'no se abrió');
          afirmar(r.izq >= -1 && r.der <= W + 1 && r.sw <= r.cw + 1, JSON.stringify(r));
          if (W === 360) await b.shot(`hoja-${id}-360`);
        }, { prioridad: 'P2' });
      }
    }
    await caso('Técnico', `Responsive a ${W} px: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.slice(0, 3).join(' | ')));
    b.cerrar();
  }
}
