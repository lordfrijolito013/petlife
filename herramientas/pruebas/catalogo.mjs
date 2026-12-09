// Catálogo: carga, búsqueda, filtros, orden, estado vacío, fichas, imágenes, relacionados, cantidad, enlace directo.
import { abrir, caso, noVerificado, afirmar, sleep } from './lib.mjs';

export default async function (URL) {
  const b = await abrir({ url: URL });
  const vis = () => b.ev(`[...document.querySelectorAll('.caja-max .cartas > :not([hidden]) [data-id]')].map(x=>x.dataset.id)`);
  const pon = (f, v) => b.ev(`(()=>{const s=document.querySelector('[data-f="${f}"]');s.value=${JSON.stringify(v)};s.dispatchEvent(new Event('input',{bubbles:true}))})()`);
  const limpiar = () => b.ev(`document.querySelector('.cat-vacio .cat-limpiar, .cat-quitar')?.click()`);
  const D = await b.ev(`(()=>{const D=window.PETLIFE;return [D.alimento.mediano,D.adulto.mediano,...D.consumibles,...D.kit].map(p=>({id:p.id,precio:p.precio,cat:p.cat,img:p.img,marca:p.marca,nombre:p.nombre}))})()`);

  await caso('Catálogo', 'Carga los 11 productos con precio y foto', async () => {
    const v = await vis(); afirmar(v.length === 11, `${v.length} productos`);
    const sinPrecio = await b.ev(`[...document.querySelectorAll('.caja-max .prod')].filter(p=>!/\\$\\d/.test(p.textContent)).length`);
    afirmar(!sinPrecio, `${sinPrecio} tarjetas sin precio`);
  });
  await caso('Catálogo', 'Todas las fotos del catálogo y de las fichas existen', async () => {
    const urls = [...new Set(await b.ev(`[...document.querySelectorAll('.caja-max img')].map(i=>i.getAttribute('src'))`))].concat(D.map(p => p.img));
    const malas = [];
    for (const u of urls) { const r = await fetch(URL + u); if (!r.ok) malas.push(u); }
    afirmar(!malas.length, malas.join(', ')); return `${urls.length} imágenes`;
  });
  await caso('Catálogo', 'Las fotos se ven al desplazarse (cargan de verdad)', async () => {
    await b.ev(`document.querySelector('.caja-max .cartas').scrollIntoView()`); await sleep(500);
    await b.ev(`(async()=>{for(const i of document.querySelectorAll('.caja-max img')){i.scrollIntoView({block:'center'});await new Promise(r=>setTimeout(r,60))}})()`); await sleep(1200);
    const rotas = await b.ev(`[...document.querySelectorAll('.caja-max img')].filter(i=>!i.complete||!i.naturalWidth).map(i=>i.src)`);
    afirmar(!rotas.length, rotas.join(', '));
  });
  await caso('Catálogo', 'Búsqueda por marca, sin acentos y por varias palabras', async () => {
    await pon('q', 'kong'); let v = await vis(); afirmar(v.length === 1 && v[0] === 'kong', 'kong → ' + v);
    await pon('q', 'arnes'); v = await vis(); afirmar(v.includes('easy-walk'), 'arnes (sin acento) → ' + v);
    await pon('q', 'instinct cordero'); v = await vis(); afirmar(v.length === 1 && v[0] === 'instinct-adulto', 'instinct cordero → ' + v);
    await pon('q', '');
  });
  await caso('Catálogo', 'Sin resultados: mensaje y botón para limpiar', async () => {
    await pon('q', 'zzzzzz');
    afirmar(!(await b.ev(`document.querySelector('.cat-vacio').hidden`)), 'no aparece el estado vacío');
    afirmar((await b.ev(`document.querySelector('.cat-cuenta').textContent`)).includes('0 de 11'), 'el contador no dice 0');
    await b.clic('.cat-vacio .cat-limpiar'); await sleep(300);
    afirmar((await vis()).length === 11, 'limpiar no regresó todo');
    afirmar(await b.ev(`document.activeElement.matches('[data-f="q"]')`), 'el foco no volvió al buscador');
  });
  for (const [cat] of Object.entries({ alimento: 1, premios: 1, higiene: 1, juguetes: 1, paseo: 1 })) {
    await caso('Catálogo', `Categoría "${cat}"`, async () => {
      await b.clic(`[data-filtro="${cat}"]`); await sleep(200);
      const v = await vis(), esperado = D.filter(p => p.cat === cat).map(p => p.id);
      afirmar(v.length === esperado.length && esperado.every(id => v.includes(id)), `${v} ≠ ${esperado}`);
      afirmar(await b.ev(`document.querySelector('[data-filtro="${cat}"]').getAttribute('aria-pressed')`) === 'true', 'el chip no queda marcado');
    });
  }
  await b.clic('[data-filtro="todos"]');
  await caso('Catálogo', 'Filtro por marca', async () => {
    await pon('marca', 'Instinct'); const v = await vis(); await pon('marca', '');
    afirmar(v.length === 2 && v.every(x => x.startsWith('instinct')), '' + v);
  });
  await caso('Catálogo', 'Filtro por precio', async () => {
    await pon('precio', '0-200'); const v = await vis(); await pon('precio', '');
    const esperado = D.filter(p => p.precio <= 200).map(p => p.id);
    afirmar(v.length === esperado.length, `${v} ≠ ${esperado}`);
  });
  await caso('Catálogo', 'Filtros de etapa y "sensible a la res"', async () => {
    await pon('etapa', 'cachorro'); let v = await vis(); afirmar(!v.includes('instinct-adulto') && v.length === 10, 'cachorro ' + v);
    await pon('etapa', 'adulto'); v = await vis(); afirmar(!v.includes('instinct-cachorro') && v.length === 10, 'adulto ' + v);
    await pon('etapa', ''); await pon('nec', 'res'); v = await vis();
    afirmar(!v.includes('instinct-adulto') && !v.includes('spray-dental') && v.length === 9, 'res ' + v);
    await pon('nec', '');
  });
  for (const [o, f] of [['asc', (a, c) => a.precio - c.precio], ['desc', (a, c) => c.precio - a.precio]]) {
    await caso('Catálogo', `Ordenar por precio (${o})`, async () => {
      await pon('orden', o); const v = await vis();
      const precios = v.map(id => D.find(p => p.id === id).precio);
      afirmar(precios.every((x, i) => !i || f({ precio: precios[i - 1] }, { precio: x }) <= 0), 'orden: ' + precios);
    });
  }
  await caso('Catálogo', 'Ordenar por nombre', async () => {
    await pon('orden', 'nombre'); const v = await vis();
    const nombres = v.map(id => { const p = D.find(x => x.id === id); return p.marca + p.nombre; });
    afirmar(nombres.every((x, i) => !i || nombres[i - 1].localeCompare(x, 'es') <= 0), nombres.join(' | '));
    await pon('orden', '');
  });
  await caso('Catálogo', 'Ficha completa: abre, muestra etiqueta, envío, fuente y se cierra con Esc', async () => {
    await b.clic('.caja-max [data-ficha="instinct-cachorro"]'); await sleep(700);
    const t = await b.ev(`document.getElementById('producto').textContent`);
    for (const x of ['Instinct', 'Proteína', 'mínimo 25.5 %', 'Envío:', 'Pet Markt', 'tu veterinario decide']) afirmar(t.includes(x), 'falta: ' + x);
    await b.tecla('Escape');
    afirmar(!(await b.ev(`document.querySelector('.velo').classList.contains('on')`)), 'Esc no la cerró (el velo sigue)');
    // La hoja sale con un resorte de ~570 ms y se oculta al terminar: con una espera fija de 400 ms fallaba a veces (7/12/2026)
    let oculta = false; for (let i = 0; i < 20 && !oculta; i++) { await sleep(100); oculta = await b.ev(`document.getElementById('producto').hidden`); }
    afirmar(oculta, 'Esc no la cerró (sigue visible 2 s después)');
  });
  await caso('Catálogo', 'Productos relacionados abren su ficha', async () => {
    await b.clic('.caja-max [data-ficha="kong"]'); await sleep(700);
    const otro = await b.ev(`document.querySelector('#producto .pr-rel-i')?.dataset.ficha`);
    afirmar(otro, 'no hay relacionados');
    await b.clic(`#producto .pr-rel-i[data-ficha="${otro}"]`); await sleep(600);
    afirmar(await b.ev(`document.querySelector('#producto .pr-agrega').dataset.id`) === otro, 'no cambió la ficha');
  });
  await caso('Catálogo', 'Cantidad en la ficha: no acepta 0, negativos ni más de 20; el precio se actualiza', async () => {
    const r = await b.ev(`(()=>{const i=document.querySelector('#producto .pr-cant input'),out=[];for(const v of ['0','-3','99','3']){i.value=v;i.dispatchEvent(new Event('change',{bubbles:true}));out.push(i.value)}return {vals:out,precio:document.querySelector('#producto .pr-agrega span').textContent}})()`);
    afirmar(r.vals.join() === '1,1,20,3', 'valores: ' + r.vals);
    const id = await b.ev(`document.querySelector('#producto .pr-agrega').dataset.id`), p = D.find(x => x.id === id).precio;
    afirmar(r.precio.replace(/\D/g, '') === String(p * 3), `precio ${r.precio} ≠ ${p * 3}`);
    await b.tecla('Escape');
  });
  await caso('Catálogo', 'Enlace directo ?producto=kong abre su ficha', async () => {
    await b.ir(URL + '?producto=kong', 3000);
    afirmar(!(await b.ev(`document.getElementById('producto').hidden`)) && await b.ev(`document.querySelector('#producto .pr-agrega').dataset.id`) === 'kong', 'no abrió');
  });
  await caso('Catálogo', 'Enlace a un producto que no existe no rompe la página', async () => {
    await b.ir(URL + '?producto=no-existe', 3000);
    afirmar(await b.ev(`document.getElementById('producto').hidden`), 'abrió una ficha vacía');
    afirmar(!b.errores.length, b.errores.join(' | '));
  });
  noVerificado('Catálogo', 'Estados "cargando" y "error" del catálogo', 'El catálogo viene en datos.js con la página (no hay petición que pueda tardar o fallar). Con Supabase tampoco se lee de la base.');
  noVerificado('Catálogo', 'Selección de presentaciones', 'Cada producto tiene una sola presentación (la que vende la tienda); no hay selector que probar.');
  await caso('Catálogo', 'Producto no disponible: se explica cómo se confirma la existencia', async () => {
    afirmar((await b.ev(`document.querySelector('.cat-exist').textContent`)).includes('confirmamos que haya'), 'no hay aviso de existencias');
  }, { prioridad: 'P2' });
  b.cerrar();
}
