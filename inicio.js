/* Inicio: la caja de Max, planes, aviso por correo y apariciones al hacer scroll. */
(() => {
  const D = window.PETLIFE;
  if (!D) return;
  const CART = 'petlife-carrito';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');

  // Quien llega desde /landing (enlaces viejos) aterriza en el recorrido
  const q = new URLSearchParams(location.search);
  const destino = q.get('desde') === 'landing' ? 'arma-su-plan' : (q.get('ir') || '').replace(/[^a-z-]/g, '');
  if (destino && document.getElementById(destino)) {
    history.replaceState(null, '', location.pathname + '#' + destino);
    const ir = () => document.getElementById(destino)?.scrollIntoView({ behavior: 'instant', block: 'start' });
    // Ya de entrada, y otra vez cuando cargan las imágenes y las fuentes (cambian la altura de lo de arriba y moverían la sección),
    // salvo que la persona ya se haya movido por su cuenta
    let movio = false;
    ['wheel', 'touchstart', 'keydown', 'pointerdown'].forEach(ev => addEventListener(ev, () => { movio = true; }, { once: true, passive: true }));
    const otraVez = () => { if (!movio) ir(); };
    ir(); if (document.readyState !== 'complete') addEventListener('load', otraVez, { once: true });
    document.fonts?.addEventListener('loadingdone', otraVez); // las fuentes llegan después: su hoja se carga sin bloquear
  }

  // ---------- Productos: catálogo con filtro por categoría (mismas tarjetas que el recorrido) ----------
  function carta(p, extra) {
    const enlace = ` · fuente: ${esc(p.fuente)}`; // sin enlace dentro del botón que voltea (un control no puede llevar otro adentro); el enlace a la tienda está en la ficha completa
    return `<button class="carta revela" type="button" aria-pressed="false" aria-label="${esc(p.marca + ' ' + p.nombre)}, voltear">
      <span class="caras">
        <span class="cara">${p.img ? `<img class="foto-prod" src="${p.img}" alt="" loading="lazy" width="800" height="800">` : ''}
          <span class="marca">${esc(p.marca)}</span><span class="nom">${esc(p.nombre)}</span><span class="pres">${esc(p.presentacion)}${extra ? ' · ' + extra : ''}</span>
          <span class="precio">${pesos(p.precio)} en tienda</span><span class="voltea">Voltear</span></span>
        <span class="cara atras"><span class="marca" style="color:color-mix(in srgb,var(--on-accent) 75%,transparent)">Para qué</span>
          <p>${esc(p.paraQue || '')}</p>
          <span class="fuente">Precio de tienda ${pesos(p.precio)}, consultado el ${p.fecha || '28 oct 2026'}${enlace}.${p.img ? ' Foto de la tienda.' : ''}</span></span>
      </span></button>`;
  }
  // Cada tarjeta lleva debajo su botón para comprarlo suelto
  const CATS = { alimento: 'Alimento', premios: 'Premios y dental', higiene: 'Higiene', juguetes: 'Juguetes', paseo: 'Paseo y accesorios' };
  const todos = [D.alimento.mediano, D.adulto.mediano, ...D.consumibles, ...D.kit];
  // Tarjeta del catálogo: fija (sin voltear), con lo que se compara de un vistazo. Foto recortada y centrada (400 px, WebP, fondo transparente) para que todas se vean del mismo tamaño; la foto completa de la tienda está en la ficha
  const foto400 = img => img.replace('productos/', 'productos/400/').replace('.jpg', '.webp');
  const prod = p => `<article class="prod" data-cat="${p.cat}">
      <a class="prod-img" href="#producto" data-ficha="${p.id}" tabindex="-1" aria-hidden="true"><img src="${foto400(p.img)}" alt="" loading="lazy" decoding="async" width="400" height="400"></a>
      <div class="prod-txt"><p class="marca">${esc(p.marca)}</p><h3 class="nom"><a href="#producto" data-ficha="${p.id}">${esc(p.nombre)}</a></h3>
        <p class="pres">${esc(p.presentacion)} · ${esc(CATS[p.cat] || '')}</p><p class="para">${esc(p.paraQue || '')}</p></div>
      <div class="prod-pie"><p class="precio">${pesos(p.precio)} <small>precio de ${esc(p.fuente)}</small></p>
        <button class="btn2 agregar-prod" type="button" data-id="${p.id}">Agregar<span class="sr"> ${esc(p.marca + ' ' + p.nombre)} al carrito</span></button></div>
    </article>`;

  // ---------- Ficha completa: se llena antes de que tienda.js abra la hoja #producto (fase de captura) ----------
  const hp = document.querySelector('#producto .pr-cuerpo'), FI = D.fichas || {};
  function llenarFicha(id) {
    const p = todos.find(x => x.id === id), f = FI[id] || {}; if (!p || !hp) return;
    const fotos = [p.img, ...(f.fotos || []).map(n => `media/productos/galeria/${n}.jpg`)];
    const plan = D.kit.includes(p) ? 'Va en el plan Compañía, una sola vez, en el kit de bienvenida.'
      : p.porMes ? `Va en el plan Compañía, en cada entrega (${p.porMes} al mes).`
      : p.id === D.adulto.mediano.id ? `Va en Esencial y Compañía cuando cumple ${D.alimento.mediano.hastaMeses} meses: un bulto antes de que se le acabe.` : 'Va en Esencial y Compañía: un bulto antes de que se le acabe.';
    const rel = relacionados(p);
    const r = f.resenas, tienda = `<a href="${p.url}" target="_blank" rel="noopener">${esc(p.fuente)}</a>`;
    const op = !r ? `<p>${esc(p.fuente)} no muestra reseñas de clientes en este producto.</p>`
      : !r.n ? `<p>${esc(p.fuente)} todavía no tiene reseñas de este producto.</p>`
      : `<p class="pr-cal"><b>${r.calif.toFixed(1)}</b> de 5 en ${esc(p.fuente)}, con ${r.n} reseñas</p><span class="pr-barra" role="img" aria-label="${r.calif} de 5"><i style="width:${r.calif / 5 * 100}%"></i></span>
        ${r.cinco ? `<p>${r.cinco} % de esas reseñas le dan 5 de 5.</p>` : ''}<p class="nota">Son clientes de ${esc(p.fuente)}, no de PetLife. Consultado el 17 nov 2026 · <a href="${p.url}" target="_blank" rel="noopener">leerlas en ${esc(p.fuente)}</a></p>`;
    hp.innerHTML = `<div class="pr-gal"><div class="pr-foto"><img src="${fotos[0]}" alt="${esc(p.marca + ' ' + p.nombre)}" width="800" height="800"></div>
        ${fotos.length > 1 ? `<div class="pr-mins" role="group" aria-label="Fotos">${fotos.map((u, i) => `<button class="pr-min" type="button" data-src="${u}" aria-pressed="${!i}" aria-label="Foto ${i + 1} de ${fotos.length}"><img src="${u}" alt="" width="56" height="56" loading="lazy"></button>`).join('')}</div>` : ''}
        <p class="nota">Fotos de ${tienda}.</p></div>
      <p class="pr-m">${esc(p.marca)}</p><h3 class="pr-n">${esc(p.nombre)}</h3><p class="pr-p">${esc(p.presentacion)} · ${pesos(p.precio)} en tienda</p>
      <p>${esc(p.paraQue || '')}</p><p class="pr-plan">${plan}</p>
      <div class="pr-compra">
        <div class="cant pr-cant" role="group" aria-label="Cantidad"><button type="button" data-q="-1" aria-label="Uno menos">−</button><input type="number" min="1" max="20" value="1" inputmode="numeric" aria-label="Cantidad"><button type="button" data-q="1" aria-label="Uno más">+</button></div>
        <button class="btn pr-agrega" type="button" data-id="${p.id}">Agregar suelto · <span>${pesos(p.precio)}</span></button>
      </div>
      <p class="pr-disp"><b>Disponibilidad:</b> lo compramos en ${tienda} y confirmamos que haya antes de enviarlo. Si se agotó, te avisamos antes de cobrar.</p>
      <p class="pr-disp"><b>Envío:</b> por ahora solo en Hermosillo. Suelto, ${pesos(window.PETLIFE.modelo.envio)} por pedido; si va en la caja de tu plan, no se cobra. <a href="#envios">Cómo enviamos</a></p>
      ${f.beneficios ? `<h4>Beneficios</h4><ul class="pr-ben">${f.beneficios.map(b => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
      ${f.datos ? `<h4>Información de la etiqueta</h4><dl class="s-datos pr-datos">${f.datos.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl><p class="nota">Tal como la publica la tienda. Para dudas de salud o dietas especiales, pregunta a tu veterinario.</p>` : ''}
      ${f.nota ? `<p class="pr-ojo">${esc(f.nota)}</p>` : ''}
      <h4>Marca y tienda</h4><p>Marca: <b>${esc(p.marca)}</b>. PetLife no fabrica este producto: lo compra en ${tienda} al precio de tienda, consultado el ${p.fecha || '28 oct 2026'}.</p>
      <h4>Opiniones</h4><div class="pr-op">${op}</div>
      <div class="pr-op pr-nuestras"><p><b>De familias PetLife: todavía ninguna.</b> Aún no entregamos cajas. Cuando lleguen las primeras opiniones las publicaremos tal cual, buenas o malas.</p></div>
      ${rel.length ? `<h4>También te puede servir</h4><div class="pr-rel">${rel.map(r => `<button class="pr-rel-i" type="button" data-ficha="${r.id}"><img src="${r.img}" alt="" width="64" height="64" loading="lazy"><span><small>${esc(r.marca)}</small>${esc(r.nombre)}<b>${pesos(r.precio)}</b></span></button>`).join('')}</div>` : ''}
      <p class="nota pr-fuente">Beneficios y datos resumidos de la descripción de ${tienda}, consultada el 17 nov 2026. Precio de tienda consultado el ${p.fecha || '28 oct 2026'}. La app recomienda; tu veterinario decide.</p>`;
    hp.scrollTop = 0;
    (window.PetlifeNucleo || { track() {} }).track('producto_visto', { id: p.id, categoria: p.cat });
  }
  // Relacionados: primero los de su categoría; si no hay, los que van en el mismo plan
  function relacionados(p) {
    const grupo = x => D.kit.includes(x) ? 'kit' : x.porMes ? 'consumible' : 'alimento';
    const misma = todos.filter(x => x.id !== p.id && x.cat === p.cat);
    const plan = todos.filter(x => x.id !== p.id && x.cat !== p.cat && grupo(x) === grupo(p));
    return [...misma, ...plan].slice(0, 3);
  }
  document.addEventListener('click', e => { const a = e.target.closest('[data-ficha]'); if (a) llenarFicha(a.dataset.ficha); }, true);
  hp?.addEventListener('click', e => {
    const m = e.target.closest('.pr-min');
    if (m) { hp.querySelector('.pr-foto img').src = m.dataset.src; hp.querySelectorAll('.pr-min').forEach(x => x.setAttribute('aria-pressed', String(x === m))); return; }
    const inp = hp.querySelector('.pr-cant input'), btn = hp.querySelector('.pr-agrega');
    const pon = n => { inp.value = Math.min(20, Math.max(1, n || 1)); const p = todos.find(x => x.id === btn.dataset.id); btn.querySelector('span').textContent = pesos(p.precio * inp.value); };
    const q = e.target.closest('[data-q]'); if (q) { pon(+inp.value + +q.dataset.q); return; }
    const b = e.target.closest('.pr-agrega'); if (!b || !window.PetlifeCarrito) return;
    agregarProd(todos.find(x => x.id === b.dataset.id), +inp.value || 1);
    b.innerHTML = `Agregado al carrito · <span>${inp.value} ${+inp.value === 1 ? 'pieza' : 'piezas'}</span>`;
    setTimeout(() => { if (b.isConnected) { b.innerHTML = 'Agregar otra vez · <span></span>'; pon(+inp.value); } }, 2200);
  });
  hp?.addEventListener('change', e => { if (e.target.matches('.pr-cant input')) { const inp = e.target, p = todos.find(x => x.id === hp.querySelector('.pr-agrega').dataset.id); inp.value = Math.min(20, Math.max(1, Math.round(+inp.value) || 1)); hp.querySelector('.pr-agrega span').textContent = pesos(p.precio * inp.value); } });
  // Enlace directo a una ficha: ?producto=kong abre la ficha al cargar
  const pid = q.get('producto');
  if (pid && todos.some(x => x.id === pid)) addEventListener('DOMContentLoaded', () => { llenarFicha(pid); window.PetlifeCarrito && window.PetlifeCarrito.hoja('producto'); });
  const caja = document.querySelector('.caja-max');
  const N = window.PetlifeNucleo || { track() {} };
  const llano = t => String(t || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const agregarProd = (p, cantidad = 1) => {
    window.PetlifeCarrito.agregar({ tipo: 'producto', id: p.id, nombre: `${p.marca} ${p.nombre}`, presentacion: p.presentacion, img: p.img, precio: p.precio, cantidad });
    N.track('agregado_carrito', { tipo: 'producto', id: p.id, cantidad });
  };
  if (caja) {
    const marcas = [...new Set(todos.map(p => p.marca))].sort((x, y) => x.localeCompare(y, 'es'));
    caja.innerHTML = `
      <div class="cat-barra" role="search" aria-label="Buscar y ordenar productos">
        <label class="cat-buscar"><span class="cat-et">Buscar</span><input type="search" data-f="q" placeholder="Nombre, marca o para qué sirve" autocomplete="off" enterkeyhint="search"></label>
        <label><span class="cat-et">Marca</span><select data-f="marca"><option value="">Todas</option>${marcas.map(m => `<option>${esc(m)}</option>`).join('')}</select></label>
        <label><span class="cat-et">Precio en tienda</span><select data-f="precio"><option value="">Cualquiera</option><option value="0-200">Hasta $200</option><option value="200-500">De $200 a $500</option><option value="500-99999">Más de $500</option></select></label>
        <label><span class="cat-et">Etapa</span><select data-f="etapa"><option value="">Todas</option><option value="cachorro">Cachorro, hasta 12 meses</option><option value="adulto">Adulto</option></select></label>
        <label><span class="cat-et">Necesidad</span><select data-f="nec"><option value="">Cualquiera</option><option value="res">Sensible a la res</option></select></label>
        <label><span class="cat-et">Ordenar</span><select data-f="orden"><option value="">Recomendado</option><option value="asc">Precio: menor a mayor</option><option value="desc">Precio: mayor a menor</option><option value="nombre">Nombre, de la A a la Z</option></select></label>
      </div>
      <div class="chips filtros" role="group" aria-label="Filtrar por categoría">${[['todos', 'Todos'], ...Object.entries(CATS)].map(([k, t], i) =>
        `<button class="chip" type="button" data-filtro="${k}" aria-pressed="${i === 0}">${t}</button>`).join('')}</div>
      <div class="cat-info"><p class="cat-cuenta" role="status" aria-live="polite"></p><button class="cat-limpiar cat-quitar" type="button" hidden>Quitar filtros</button></div>
      <p class="nota cat-nota-res" hidden>Sensible a la res: solo lo que no se come y lo que, según la lista de ingredientes que publica la tienda, no lleva res. Revisamos la etiqueta antes de enviarlo.</p>
      <div class="cartas">${todos.map(p => prod(p)).join('')}</div>
      <div class="cat-vacio" hidden><p><b>Ningún producto coincide.</b> Prueba con otra palabra o quita algún filtro.</p><button class="btn2 cat-limpiar" type="button">Limpiar filtros</button></div>
      <p class="nota" style="margin-top:1rem">¿Solo quieres un producto? Agrégalo suelto: mismo precio que en tienda, más $353 de envío en Hermosillo, o sin costo si va en la caja de tu plan.</p>
      <p class="nota cat-exist"><b>Existencias:</b> PetLife todavía no tiene almacén propio. Cada producto se compra en la tienda indicada en su ficha (Pet Markt o Petco) y confirmamos que haya antes de enviarlo; si se agotó, te avisamos antes de cobrar.</p>`;
    const lista = caja.querySelector('.cartas'), cuenta = caja.querySelector('.cat-cuenta'), vacio = caja.querySelector('.cat-vacio');
    const nodos = new Map([...lista.children].map(el => [el.querySelector('[data-id]').dataset.id, el]));
    const texto = new Map(todos.map(p => [p.id, llano([p.marca, p.nombre, p.presentacion, p.paraQue, CATS[p.cat]].join(' '))]));
    const f = { q: '', marca: '', precio: '', orden: '', cat: 'todos', etapa: '', nec: '' };
    // Etapa: el alimento de cachorro y el de adulto son de una sola; lo demás sirve para las dos
    const etapa = p => p.hastaMeses ? 'cachorro' : p.id === D.adulto.mediano.id ? 'adulto' : '';
    const fichas = window.PETLIFE.fichas || {};
    let tBusca = 0;
    function aplicar() {
      const palabras = llano(f.q).split(/\s+/).filter(Boolean);
      const [pmin, pmax] = f.precio ? f.precio.split('-').map(Number) : [0, Infinity];
      let l = todos.filter(p => (f.cat === 'todos' || p.cat === f.cat) && (!f.marca || p.marca === f.marca) && p.precio >= pmin && p.precio <= pmax
        && palabras.every(w => texto.get(p.id).includes(w))
        && (!f.etapa || !etapa(p) || etapa(p) === f.etapa) && (f.nec !== 'res' || !fichas[p.id]?.res || fichas[p.id].res === 'no'));
      caja.querySelector('.cat-nota-res').hidden = f.nec !== 'res';
      if (f.orden === 'asc') l = [...l].sort((x, y) => x.precio - y.precio);
      else if (f.orden === 'desc') l = [...l].sort((x, y) => y.precio - x.precio);
      else if (f.orden === 'nombre') l = [...l].sort((x, y) => (x.marca + x.nombre).localeCompare(y.marca + y.nombre, 'es'));
      const ids = new Set(l.map(p => p.id));
      nodos.forEach((el, id) => { el.hidden = !ids.has(id); });
      l.forEach(p => lista.appendChild(nodos.get(p.id))); // el orden visual y el del lector de pantalla coinciden
      todos.filter(p => !ids.has(p.id)).forEach(p => lista.appendChild(nodos.get(p.id)));
      cuenta.textContent = l.length === todos.length ? `${l.length} productos` : `${l.length} de ${todos.length} productos`;
      vacio.hidden = l.length > 0;
      caja.querySelector('.cat-quitar').hidden = !(f.q || f.marca || f.precio || f.orden || f.etapa || f.nec || f.cat !== 'todos') || !l.length;
    }
    aplicar();
    caja.addEventListener('input', e => {
      const c = e.target.closest('[data-f]'); if (!c) return;
      f[c.dataset.f] = c.value; aplicar();
      if (c.dataset.f === 'q') { clearTimeout(tBusca); tBusca = setTimeout(() => f.q.trim() && N.track('busqueda_catalogo', { largo: f.q.trim().length, resultados: lista.querySelectorAll('.prod:not([hidden])').length }), 900); }
    });
    caja.addEventListener('submit', e => e.preventDefault());
    caja.addEventListener('click', e => {
      const fl = e.target.closest('[data-filtro]');
      if (fl) {
        caja.querySelectorAll('[data-filtro]').forEach(x => x.setAttribute('aria-pressed', String(x === fl)));
        f.cat = fl.dataset.filtro; aplicar(); return;
      }
      if (e.target.closest('.cat-limpiar')) {
        Object.assign(f, { q: '', marca: '', precio: '', orden: '', cat: 'todos', etapa: '', nec: '' });
        caja.querySelectorAll('[data-f]').forEach(x => { x.value = ''; });
        caja.querySelectorAll('[data-filtro]').forEach(x => x.setAttribute('aria-pressed', String(x.dataset.filtro === 'todos')));
        aplicar(); caja.querySelector('[data-f="q"]').focus(); return;
      }
      const c = e.target.closest('.carta');
      if (c && !e.target.closest('a')) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
      const b = e.target.closest('.agregar-prod');
      if (b && window.PetlifeCarrito) { agregarProd(todos.find(x => x.id === b.dataset.id)); avisar('Agregado al carrito'); }
    });
  }

  // ---------- Vitrina: una categoría por pantalla. El scroll mueve un resorte, así el cambio se puede frenar o regresar a medio camino ----------
  const vit = document.querySelector('.vitrina');
  if (vit && caja) {
    const S = [
      { cat: 'alimento', t: 'Alimento', d: 'Su croqueta de cachorro y, desde los 12 meses, la de adulto.', fotos: ['instinct-cachorro', 'instinct-adulto'], tinta: '#F6E2C2', tono: '#96590F', r: [1, .9, 1.02, .86, .9, .92, 1.04, .88] },
      { cat: 'premios', t: 'Premios', d: 'Para premiar en el entrenamiento y cuidar su aliento.', fotos: ['jerky', 'spray-dental'], tinta: '#F6DCCB', tono: '#A4502B', r: [.9, 1.04, .84, 1, .9, 1.02, .86, 1] },
      { cat: 'higiene', t: 'Higiene', d: 'Un baño suave para piel sensible.', fotos: ['tropiclean'], tinta: '#D3E8F3', tono: '#2B6A8A', r: [1.04, .84, .98, 1.02, .84, 1, .92, .96] },
      { cat: 'juguetes', t: 'Juguetes', d: 'Para morder, jalar y rellenar con premios.', fotos: ['kong', 'cuerda'], tinta: '#E5E8BF', tono: '#5F691B', r: [.86, 1, 1.02, .88, .9, .86, 1, 1.02] },
      { cat: 'paseo', t: 'Paseo', d: 'Para salir sin jalones y comer más despacio.', fotos: ['easy-walk', 'slo-bowl'], tinta: '#E2DCF3', tono: '#574897', r: [.98, .92, .88, 1.04, .9, .86, 1.02, 1] }
    ];
    const n = S.length, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), L = (a, b, k) => a + (b - a) * k;
    const info = c => { const l = todos.filter(p => p.cat === c), min = Math.min(...l.map(p => p.precio));
      return l.length === 1 ? `1 producto · ${pesos(min)} en tienda` : `${l.length} productos · desde ${pesos(min)} en tienda`; };
    vit.style.setProperty('--n', n);
    vit.innerHTML = `<div class="vit-esc"><svg class="vit-mancha" aria-hidden="true"><path/></svg><span class="vit-lineas"></span>
      <h2 class="vit-et" id="caja-titulo">Productos</h2>
      ${S.map(s => `<article class="vit-slide${s.fotos.length < 2 ? ' solo' : ''}" style="--tono:${s.tono}">
        <div class="vit-fotos">${s.fotos.map(id => { const p = todos.find(x => x.id === id); return `<img src="${p.img.replace('productos/', 'productos/400/')}" srcset="${p.img.replace('productos/', 'productos/400/')} 400w, ${p.img} 800w" sizes="(max-width: 700px) 40vw, 22vw" alt="${esc(p.marca + ' ' + p.nombre)}" width="800" height="800" loading="lazy" decoding="async">`; }).join('')}</div>
        <div class="vit-info"><h3 class="vit-tit"><span>${s.t}</span></h3><div class="vit-txt"><p>${esc(s.d)}</p><p class="vit-meta">${info(s.cat)}</p>
          <button class="vit-ver" type="button" data-ver="${s.cat}" aria-label="Ver productos de ${esc(CATS[s.cat])}">Ver productos</button></div></div>
      </article>`).join('')}
      <div class="vit-puntos" role="group" aria-label="Categorías">${S.map(s => `<button type="button" aria-label="${esc(CATS[s.cat])}"></button>`).join('')}</div>
      <button class="vit-todo" type="button" data-ver="todos">Ver todo</button></div>`;
    const esc3 = vit.querySelector('.vit-esc'), camino = vit.querySelector('path'), slides = [...vit.querySelectorAll('.vit-slide')], puntos = [...vit.querySelectorAll('.vit-puntos button')];
    const partes = slides.map(el => ({ tit: el.querySelector('.vit-tit span'), txt: el.querySelector('.vit-txt'), fotos: [...el.querySelectorAll('img')] }));
    const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
    let W = 0, H = 0, angosta = false, pos = 0, vel = 0, meta = 0, activo = -1, raf = 0, previo = 0;

    // La mancha es una curva suave que pasa por 8 puntos; todas tienen 8, por eso cualquiera se transforma en cualquiera
    function forma(r) {
      const [cx, cy, rx, ry] = angosta ? [W * .58, H * .27, W * .74, H * .27] : [W * .74, H * .46, W * .335, H * .64];
      const p = r.map((k, i) => { const a = i / r.length * Math.PI * 2; return [cx + Math.cos(a) * k * rx, cy + Math.sin(a) * k * ry]; }), q = i => p[(i + p.length) % p.length];
      return `M${p[0].map(v => v.toFixed(1))}` + p.map((_, i) => { const [a, b, c, d] = [q(i - 1), q(i), q(i + 1), q(i + 2)];
        return `C${(b[0] + (c[0] - a[0]) / 6).toFixed(1)} ${(b[1] + (c[1] - a[1]) / 6).toFixed(1)} ${(c[0] - (d[0] - b[0]) / 6).toFixed(1)} ${(c[1] - (d[1] - b[1]) / 6).toFixed(1)} ${c[0].toFixed(1)} ${c[1].toFixed(1)}`; }).join('') + 'Z';
    }
    function pinta() {
      const a = cl(Math.floor(pos), 0, n - 1), b = Math.min(n - 1, a + 1), f = cl(pos - a), c0 = rgb(S[a].tinta), c1 = rgb(S[b].tinta);
      camino.setAttribute('d', forma(S[a].r.map((k, j) => L(k, S[b].r[j], f))));
      camino.style.fill = `rgb(${c0.map((v, j) => Math.round(L(v, c1[j], f)))})`;
      slides.forEach((el, i) => {
        if (reduce.matches) return;
        const d = i - pos, ad = Math.abs(d), { tit, txt, fotos } = partes[i];
        el.style.visibility = ad < 1 ? 'visible' : 'hidden';
        if (ad >= 1) return;
        tit.style.transform = `translateY(${(d * 112).toFixed(2)}%)`;
        txt.style.opacity = cl(1 - ad * 2.4).toFixed(3); txt.style.transform = `translateY(${(d * 28).toFixed(1)}px)`;
        fotos.forEach((im, k) => { im.style.transform = `translate(${(d * (k ? 16 : 8)).toFixed(2)}vw,${(d * (k ? -7 : 5)).toFixed(2)}vh) scale(${(1 - ad * .12).toFixed(3)})`; im.style.opacity = cl(1 - ad * 1.7).toFixed(3); });
      });
      const ya = Math.round(pos);
      if (ya !== activo) { activo = ya;
        slides.forEach((el, i) => { el.inert = i !== ya; if (reduce.matches) el.style.opacity = +(i === ya); });
        puntos.forEach((b, i) => i === ya ? b.setAttribute('aria-current', 'true') : b.removeAttribute('aria-current')); }
    }
    function medir() { W = esc3.clientWidth; H = esc3.clientHeight; angosta = matchMedia('(max-width:820px)').matches; camino.parentNode.setAttribute('viewBox', `0 0 ${W} ${H}`); pinta(); }
    function leer() {
      const rango = vit.offsetHeight - esc3.offsetHeight, x = cl(-vit.getBoundingClientRect().top / rango) * (n - 1), i = Math.min(n - 2, Math.floor(x)), g = cl((x - i - .3) / .4);
      meta = reduce.matches ? Math.round(x) : i + g * g * (3 - 2 * g); // cada categoría descansa un tramo antes de pasar a la siguiente
      if (reduce.matches) { pos = meta; pinta(); } else if (!raf) { previo = performance.now(); raf = requestAnimationFrame(paso); }
    }
    function paso(ahora) {
      const w = 2 * Math.PI / .55; let resta = Math.min((ahora - previo) / 1000, .25); previo = ahora;
      for (; resta > 0; resta -= 1 / 240) { vel += (w * w * (meta - pos) - 2 * .92 * w * vel) / 240; pos += vel / 240; } // pasos fijos: mismo tiempo aunque baje la tasa de cuadros
      if (Math.abs(meta - pos) < .0005 && Math.abs(vel) < .002) { pos = meta; vel = 0; raf = 0; pinta(); return; }
      pinta(); raf = requestAnimationFrame(paso);
    }
    addEventListener('scroll', leer, { passive: true });
    new ResizeObserver(medir).observe(esc3);
    medir(); leer();
    vit.addEventListener('click', e => {
      const p = puntos.indexOf(e.target.closest('.vit-puntos button')), rango = vit.offsetHeight - esc3.offsetHeight;
      if (p >= 0) { scrollTo({ top: scrollY + vit.getBoundingClientRect().top + rango * p / (n - 1) + 1, behavior: reduce.matches ? 'auto' : 'smooth' }); return; }
      const v = e.target.closest('[data-ver]'); if (!v) return;
      caja.querySelector(`[data-filtro="${v.dataset.ver}"]`).click();
      document.getElementById('catalogo').scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
      document.querySelector('.cat-h').focus({ preventScroll: true });
    });
  }

  // ---------- Planes ----------
  const planes = document.querySelector('.planes3');
  // El perro del configurador, si ya tiene peso; si no, los precios se muestran con el de ejemplo (Max)
  const perroCfg = () => { try { const r = JSON.parse(localStorage.getItem('petlife-recorrido') || '{}'); return r.peso && r.nombre ? N.perroDe(r) : null; } catch (e) { return null; } };
  function precioPlan(k) {
    const pd = perroCfg(), q = N.cotizar(k, pd); if (!q) return '';
    const quien = pd ? `${esc(pd.nombre)} (${pd.peso} kg)` : 'un perro como Max (12.4 kg, ejemplo)';
    return `<p class="pr">${pesos(q.precio)} <small>por caja</small></p>
      <p class="pl-frec">Para ${quien}: se cobra y llega cada ${q.dias} días, unos ${pesos(q.mensual)} al mes${q.kit ? `. Kit de bienvenida: ${pesos(q.kit.precio)}, una vez` : ''}.</p>
      ${pd ? `<button class="pl-btn agregar-plan" type="button" data-plan="${k}">Agregar al carrito</button>` : `<a class="pl-btn" href="#arma-su-plan">Calcular el precio de mi perro</a>`}`;
  }
  if (planes) {
    // Sale de datos.js para que lo que dice cada plan siempre coincida con la caja
    const a = D.alimento.mediano, ad = D.adulto.mediano;
    const min = s => s[0].toLowerCase() + s.slice(1);
    const lista = (titulo, items) => `${titulo}<ul>${items.map(([id, t]) => `<li><button class="pl-li" type="button" data-id="${id}">${esc(t)}</button></li>`).join('')}</ul>`;
    const incluye = {
      esencial: [
        lista('Su alimento, un bulto antes de que se le acabe:', [[a.id, `${a.marca} ${a.nombre}, ${min(a.presentacion)}`], [ad.id, `Desde los ${a.hastaMeses} meses: ${ad.marca} ${ad.nombre}, ${min(ad.presentacion)}`]]),
        'Entrega a domicilio en Hermosillo, incluida',
        'Su porción y su línea de tiempo según su perfil',
        'Check-in después de cada caja; si no le gusta, se cambia sin costo'
      ],
      compania: [
        'Todo lo de Esencial',
        lista('En cada caja, según los días que le dura:', D.consumibles.map(p => [p.id, `${p.marca} ${p.nombre}, ${min(p.presentacion)} (unos ${p.porMes} al mes)`])),
        lista('Kit de bienvenida, en la primera caja (se cobra una vez):', D.kit.map(p => [p.id, `${p.marca} ${p.nombre}, ${min(p.presentacion)}`]))
      ]
    };
    // Cada plan es una escena: su color, su nombre y, de fondo, los productos que trae (x %, y %, ancho, giro)
    const AL = [['instinct-cachorro', 2, 34, 25, -11], ['instinct-adulto', 75, 36, 23, 9]];
    const ESC = [
      { k: 'esencial', fondo: '#6B5536', luz: '#E9D6B0', fotos: AL },
      { k: 'compania', fondo: '#263C32', luz: '#F0B59A', fotos: [['instinct-cachorro', -2, 35, 15, -12], ['earth-rated', 12, 37, 8.5, 7], ['jerky', 13, 63, 11, 8], ['kong', 0, 70, 12.5, -6], ['easy-walk', 19, 84, 11, -6], ['instinct-adulto', 87, 34, 14, 11], ['spray-dental', 72, 34, 5.5, -14], ['collar', 74, 58, 9, 14], ['tropiclean', 82, 62, 7, -8], ['cuerda', 66, 84, 13, 12], ['slo-bowl', 88, 76, 12, 8]] },
      { k: 'multi', fondo: '#8E4A2C', luz: '#F4D7C2', nombre: 'Multi-mascota', apodo: 'Casa Llena', linea: 'Para más de un perro en casa.', fotos: [] }
    ];
    const prodDe = id => todos.find(p => p.id === id), recorte = id => prodDe(id).img.replace('productos/', 'productos/recorte/').replace('.jpg', '.webp');
    const finoP = matchMedia('(hover:hover) and (pointer:fine)').matches;
    planes.innerHTML = `<nav class="pl-tabs" aria-label="Planes"><div class="chips">${ESC.map((e, i) => { const p = D.planes[e.k] || e;
        return `<a class="chip" href="#plan-${e.k}"${i ? '' : ' aria-current="true"'}><span class="pl-dot" style="background:${e.fondo}"></span>${esc(p.nombre)}</a>`; }).join('')}</div></nav>
      ${ESC.map(e => {
        const p = D.planes[e.k] || e, sigue = e.k === 'multi';
        return `<article class="pl-s${sigue ? ' dos' : ''}" id="plan-${e.k}" style="--fondo:${e.fondo};--luz:${e.luz}" aria-label="Plan ${esc(p.nombre)}">
          <div class="pl-esc"><h3 class="pl-nom">${esc(p.nombre).replace('-', '<br>')}</h3>
            <div class="pl-fotos">${e.fotos.map(([id, x, y, w, g], i) => `<button class="pl-foto" type="button" data-id="${id}" aria-label="${esc(prodDe(id).marca + ' ' + prodDe(id).nombre)}, ver detalle" style="left:${x}%;top:${y}%;--w:${w};--g:${g}deg;--p:${(i % 3 + 1) * 5};transition-delay:${i * 25}ms"><img src="${recorte(id)}" alt="" loading="lazy" draggable="false"></button>`).join('')}
              ${sigue ? '<i class="pl-max m1"></i><i class="pl-max m2"></i><i class="pl-max m3"></i>' : ''}</div>
            <div class="pl-caja" role="button" tabindex="0" aria-pressed="false" aria-label="Abrir la caja ${esc(p.apodo)}" data-n="${e.fotos.length}"><div class="c-f" aria-hidden="true"><i class="c-logo"></i><span class="c-b"><b>${esc(p.apodo)}</b><small>Plan ${esc(p.nombre)}</small></span></div><i class="c-t"><b class="f1"></b><b class="f2"></b></i><i class="c-d"></i></div>
            <p class="pl-pista">${sigue ? 'Toca la caja' : finoP ? 'Gira la caja o toca un producto' : 'Toca la caja o un producto'}</p></div>
          <div class="pl-info"><p class="pl-plan revela">Plan ${esc(p.nombre)}</p><p class="pl-apodo revela">${esc(p.apodo)}</p><p class="linea-plan revela">${esc(p.linea)}</p>
            <div class="pl-compra revela">${sigue ? '<p class="pr">Próximamente</p><a class="pl-btn" href="#aviso">Avísame cuando esté</a>'
              : `<div class="pl-precio" data-plan="${e.k}">${precioPlan(e.k)}</div><p class="pl-demo">Modo de desarrollo: se registra sin cobrar nada.</p>`}</div>
            ${sigue ? '' : `<div class="pl-lista revela"><p class="pl-inc">Qué incluye</p><ul>${incluye[e.k].map(t => `<li>${t}</li>`).join('')}</ul></div>`}
            <div class="pl-ficha" role="status" hidden></div></div>
        </article>`; }).join('')}`;
    // Un plan por pantalla: al bajar, su nombre y su caja siguen al scroll, y la caja se abre sola cuando el plan queda al centro
    const sl = [...planes.querySelectorAll('.pl-s')], tabs = [...planes.querySelectorAll('.pl-tabs .chip')];
    const partes = sl.map(s => ({ esc: s.querySelector('.pl-esc'), nom: s.querySelector('.pl-nom'), caja: s.querySelector('.pl-caja'), fotos: [...s.querySelectorAll('.pl-fotos > *')] }));
    let act = 0, pend = 0;
    function mover() {
      pend = 0;
      const H = innerHeight; let cerca = act, mejor = 1e9;
      sl.forEach((s, i) => {
        const { esc: e, nom, caja, fotos } = partes[i], r = e.getBoundingClientRect(), d = (r.top + r.height / 2 - H / 2) / H;
        if (Math.abs(d) < mejor) { mejor = Math.abs(d); cerca = i; }
        if (reduce.matches || Math.abs(d) > 1.2) return;
        nom.style.transform = `translateY(${(d * 10).toFixed(2)}cqw)`;
        caja.style.setProperty('--gira', `${(d * 40).toFixed(2)}deg`); s._3d?.gira(d);
        fotos.forEach(f => { f.style.setProperty('--x', `${(d * f.style.getPropertyValue('--p') * .6).toFixed(2)}cqw`); });
      });
      if (cerca !== act) { act = cerca; tabs.forEach((t, j) => j === act ? t.setAttribute('aria-current', 'true') : t.removeAttribute('aria-current')); }
    }
    addEventListener('scroll', () => { pend ||= requestAnimationFrame(mover); }, { passive: true });
    addEventListener('resize', mover);
    // Ficha de un producto: se abre desde su foto, su etiqueta o la lista, y ocupa el lugar de la lista para no tapar la escena
    function ficha(s, id) {
      const f = s.querySelector('.pl-ficha'), p = id && prodDe(id);
      s.querySelectorAll('.pl-foto,.pl-li,.pl-et').forEach(x => x.classList.toggle('on', !!id && x.dataset.id === id)); s._3d?.elige(id || null);
      s.querySelector('.pl-esc').classList.toggle('elige', !!id); s.querySelector('.pl-info').classList.toggle('con-ficha', !!id);
      f.hidden = !id; f.dataset.id = id || '';
      if (!id) { f.innerHTML = ''; return; }
      const cuando = p.porMes ? `${p.porMes} al mes` : D.kit.includes(p) ? 'Una vez, en la primera caja' : 'Un bulto antes de que se le acabe';
      f.innerHTML = `<button class="pl-cierra" type="button" aria-label="Cerrar y volver a la lista">×</button><img class="f-img" src="${recorte(id)}" alt="" width="72" height="72"><p class="f-m">${esc(p.marca)}</p><p class="f-n">${esc(p.nombre)}</p>
        <p class="f-p">${esc(p.presentacion)} · ${cuando}</p><p>${esc(p.paraQue || '')}</p>
        <a class="f-mas" href="#producto" data-ficha="${id}">Fotos, beneficios y opiniones</a>
        <p class="f-f">${pesos(p.precio)} en tienda, consultado el ${p.fecha || '28 oct 2026'} · <a href="${p.url}" target="_blank" rel="noopener">ver en ${esc(p.fuente)}</a></p>`;
      const r = f.getBoundingClientRect(); if (r.top < 70 || r.bottom > innerHeight) f.scrollIntoView({ block: 'nearest', behavior: reduce.matches ? 'auto' : 'smooth' });
    }
    const abre = (cj, si) => {
      const n = +cj.dataset.n, s = cj.closest('.pl-s'), pista = s.querySelector('.pl-pista');
      pista.dataset.base ??= pista.textContent;
      cj.classList.toggle('abierta', si); s.querySelector('.pl-esc').classList.toggle('abierta', si); cj.setAttribute('aria-pressed', String(si));
      pista.textContent = !si ? pista.dataset.base : n ? `${n} productos en esta caja` : 'Todavía vacía: muy pronto';
      s._3d?.abrir(si);
    };
    // Si la persona la cierra a mano, no se vuelve a abrir sola hasta que salga de la pantalla
    const alterna = s => { const cj = s.querySelector('.pl-caja'), ab = cj.classList.contains('abierta'); abre(cj, !ab); s._cerro = ab; };
    const ojo = new IntersectionObserver(xs => xs.forEach(x => {
      const s = x.target.closest('.pl-s'), cj = s.querySelector('.pl-caja'), ab = cj.classList.contains('abierta');
      if (x.intersectionRatio >= .6) { if (!ab && !s._cerro) abre(cj, true); }
      else if (x.intersectionRatio < .2 && (ab || s._cerro)) { s._cerro = false; ficha(s, null); abre(cj, false); }
    }), { threshold: [.2, .6] });
    partes.forEach(q => ojo.observe(q.esc));
    // Escena de respaldo (sin 3D): el cursor mueve la escena y la caja gira al arrastrarla, con resortes que se pueden tomar a media vuelta
    const v = { mx: 0, my: 0, vmx: 0, vmy: 0, tx: 0, ty: 0, yaw: 0, vyaw: 0, toma: false };
    const cl = (x, a = -.6, b = .6) => Math.min(b, Math.max(a, x));
    let rafV = 0, prevV = 0, arr = null, solto = 0;
    function vive(t) {
      let resta = Math.min((t - prevV) / 1000, .05); prevV = t;
      const w1 = 2 * Math.PI / .35, w2 = 2 * Math.PI / .6;
      for (; resta > 0; resta -= 1 / 240) {
        v.vmx += (w1 * w1 * (v.tx - v.mx) - 2 * w1 * v.vmx) / 240; v.mx += v.vmx / 240;
        v.vmy += (w1 * w1 * (v.ty - v.my) - 2 * w1 * v.vmy) / 240; v.my += v.vmy / 240;
        if (!v.toma) { v.vyaw += (w2 * w2 * -v.yaw - 2 * .7 * w2 * v.vyaw) / 240; v.yaw += v.vyaw / 240; }
      }
      const st = sl[act].style; st.setProperty('--mx', v.mx.toFixed(4)); st.setProperty('--my', v.my.toFixed(4)); st.setProperty('--yaw', v.yaw.toFixed(2) + 'deg');
      const quieto = Math.abs(v.tx - v.mx) + Math.abs(v.ty - v.my) + Math.abs(v.vmx) + Math.abs(v.vmy) < .002 && !v.toma && Math.abs(v.yaw) + Math.abs(v.vyaw) < .05;
      rafV = quieto ? 0 : requestAnimationFrame(vive);
    }
    const anda = () => { if (!rafV && !reduce.matches) { prevV = performance.now(); rafV = requestAnimationFrame(vive); } };
    planes.addEventListener('pointermove', e => {
      if (arr) { const dx = e.clientX - arr.x0; arr.h.push([e.clientX, e.timeStamp]); if (arr.h.length > 5) arr.h.shift(); if (Math.abs(dx) > 6) arr.movio = true; if (arr.movio) v.yaw = arr.y0 + dx * .4; return; }
      const zona = e.pointerType === 'mouse' && e.target.closest('.pl-esc:not(.con-3d)'); if (!zona) return;
      const b = zona.getBoundingClientRect(); v.tx = cl((e.clientX - b.left) / b.width - .5); v.ty = cl((e.clientY - b.top) / b.height - .5); anda();
    });
    planes.addEventListener('pointerleave', () => { v.tx = v.ty = 0; anda(); });
    planes.addEventListener('pointerdown', e => {
      const cj = e.pointerType === 'mouse' && e.button === 0 && e.target.closest('.pl-caja'); if (!cj) return;
      v.toma = true; v.vyaw = 0; arr = { x0: e.clientX, y0: v.yaw, h: [[e.clientX, e.timeStamp]], movio: false }; cj.setPointerCapture(e.pointerId); anda();
    });
    const suelta = () => {
      if (!arr) return;
      const { h, movio } = arr, [x0, t0] = h[0], [x1, t1] = h[h.length - 1];
      solto = movio ? performance.now() : 0; arr = null; v.toma = false; v.vyaw = t1 > t0 ? (x1 - x0) / (t1 - t0) * 400 : 0; anda(); // conserva la velocidad del gesto
    };
    planes.addEventListener('pointerup', suelta); planes.addEventListener('pointercancel', suelta);
    planes.addEventListener('click', e => { if (performance.now() - solto < 60) { e.stopPropagation(); e.preventDefault(); } }, true);
    // Pasar por una foto, una etiqueta o la lista ilumina a su pareja
    const pareja = (e, si) => { const x = e.target.closest('.pl-foto,.pl-li,.pl-et'); if (x) { const s = x.closest('.pl-s'); s.querySelectorAll(`[data-id="${x.dataset.id}"]`).forEach(o => o.classList.toggle('luz', si)); s._3d?.luz(x.dataset.id, si); } };
    planes.addEventListener('mouseover', e => pareja(e, true)); planes.addEventListener('mouseout', e => pareja(e, false));
    planes.addEventListener('focusin', e => pareja(e, true)); planes.addEventListener('focusout', e => pareja(e, false));
    planes.addEventListener('keydown', e => {
      const cj = e.target.closest('.pl-caja');
      if (cj && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); alterna(cj.closest('.pl-s')); }
      if (e.key === 'Escape') ficha(sl[act], null);
    });
    planes.addEventListener('click', e => {
      const s = e.target.closest('.pl-s'); if (!s) return;
      if (e.target.closest('.pl-cierra')) { ficha(s, null); return; }
      if (e.target.closest('.pl-3d')) return; // el lienzo 3D avisa por su cuenta qué se tocó
      if (e.target.closest('.pl-abre3d,.pl-caja')) { alterna(s); return; }
      const x = e.target.closest('.pl-foto,.pl-li,.pl-et');
      if (x) { ficha(s, x.classList.contains('on') ? null : x.dataset.id); return; }
      if (e.target.closest('.pl-esc')) ficha(s, null);
    });
    mover();
    // Escena 3D: se carga aparte y solo cuando la sección está cerca (three.js pesa ~170 KB comprimido); si falla, se queda la escena de fotos
    const cerca = new IntersectionObserver(es => { if (!es.some(e => e.isIntersecting)) return; cerca.disconnect(); cargar3d(); }, { rootMargin: '800px 0px' });
    cerca.observe(planes);
    const cargar3d = () => import('./planes3d.js').then(m => m.monta(sl.map((el, i) => { const p = D.planes[ESC[i].k] || ESC[i]; return { el, plan: ESC[i], nombre: p.nombre, apodo: p.apodo, productos: ESC[i].fotos.map(f => prodDe(f[0])) }; }), {
      reduce: reduce.matches,
      elegir: (s, id) => ficha(s, id && s.querySelector('.pl-ficha').dataset.id !== id ? id : null),
      abrir: alterna,
      luz: (s, id, si) => s.querySelectorAll(`.pl-li[data-id="${id}"],.pl-et[data-id="${id}"]`).forEach(x => x.classList.toggle('luz', si))
    })).then(() => {
      sl.forEach(s => { if (s.querySelector('.pl-caja').classList.contains('abierta')) s._3d.abrir(true); });
      mover();
    }).catch(x => console.warn('Planes 3D no disponible; se queda la escena de fotos:', x && (x.message || x)));
    planes.addEventListener('click', e => {
      const b = e.target.closest('.agregar-plan'); if (!b || !window.PetlifeCarrito) return;
      window.PetlifeCarrito.agregar({ tipo: 'plan', id: b.dataset.plan, perroDatos: perroCfg() });
      N.track('agregado_carrito', { tipo: 'plan', id: b.dataset.plan, cantidad: 1 });
      avisar('Agregado al carrito');
    });
    addEventListener('petlife:perro', () => planes.querySelectorAll('.pl-precio').forEach(x => { x.innerHTML = precioPlan(x.dataset.plan); }));
  }
  function avisar(t) {
    const aviso = document.querySelector('.aviso'); if (!aviso) return;
    aviso.querySelector('span').textContent = t;
    aviso.classList.add('on'); clearTimeout(aviso._t); aviso._t = setTimeout(() => aviso.classList.remove('on'), 3000);
  }

  // Analítica de la portada sin tocar portada.js: el botón principal y las tarjetas de los puntos
  document.querySelector('.hero')?.addEventListener('click', e => { const a = e.target.closest('a'); if (a) N.track('hero_cta', { destino: (a.getAttribute('href') || '').slice(0, 40) }); });

  // ---------- Aviso por correo (formulario de Netlify) ----------
  const f = document.querySelector('.f-aviso');
  if (f) f.addEventListener('submit', async e => {
    e.preventDefault();
    if (!f.reportValidity()) return;
    const ok = f.querySelector('.ok'), btn = f.querySelector('button');
    btn.disabled = true;
    try {
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() });
      if (!r.ok) throw new Error(r.status); // sin la detección de formularios Netlify responde 404: no se dice "Listo" si no llegó
      ok.textContent = 'Listo. Te escribimos cuando llegue a tu zona o salga Multi-mascota.';
    } catch (err) {
      ok.textContent = 'No se pudo enviar. Revisa tu conexión e inténtalo de nuevo.';
      btn.disabled = false;
    }
    ok.hidden = false;
  });

  // ---------- Apariciones al hacer scroll ----------
  const items = [...document.querySelectorAll('.revela')];
  if (reduce.matches || !('IntersectionObserver' in window)) { items.forEach(el => el.classList.add('visto')); return; }
  const io = new IntersectionObserver(entradas => {
    const nuevos = entradas.filter(x => x.isIntersecting).map(x => x.target);
    nuevos.forEach((el, i) => { el.style.transitionDelay = (i * 80) + 'ms'; el.classList.add('visto'); io.unobserve(el); });
  }, { rootMargin: '0px 0px -8% 0px' });
  items.forEach(el => io.observe(el));
})();
