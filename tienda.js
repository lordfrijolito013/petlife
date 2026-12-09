/* Carrito, pedido en pasos (pago pendiente: no hay pasarela conectada) y hojas legales.
   Hojas que entran y salen por la derecha con resorte, se arrastran para cerrar y oscurecen la página detrás. */
(() => {
  const D = window.PETLIFE;
  const CART = 'petlife-carrito', PEDIDOS = 'petlife-pedidos';
  const ENVIO_SUELTO = 353; // FedEx Nacional Económico en Hermosillo, cotizado en oct 2026 (investigación 1-3)
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
  const SUS = 'petlife-suscripcion';
  const N = window.PetlifeNucleo;
  const dia = d => `${d.getDate()} de ${MESES[d.getMonth()]}`;
  const masDias = (n, d = new Date()) => { const x = new Date(d); x.setDate(x.getDate() + n); return x; };
  const leerSus = () => { try { return JSON.parse(localStorage.getItem(SUS) || 'null'); } catch (e) { return null; } };
  const guardarSus = s => { try { localStorage.setItem(SUS, JSON.stringify(s)); } catch (e) {} };
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  // ---------- Datos del carrito ----------
  const leer = () => { try { return JSON.parse(localStorage.getItem(CART) || '[]'); } catch (e) { return []; } };
  const escribir = c => { try { localStorage.setItem(CART, JSON.stringify(c)); } catch (e) {} contar(); };
  function contar() {
    const n = leer().reduce((t, i) => t + (i.cantidad || 1), 0);
    document.querySelectorAll('.cart span').forEach(s => { s.textContent = `(${n})`; });
  }
  // Totales del pedido. El plan se cobra por caja: el precio de la caja ya incluye su envío, y los productos sueltos
  // que vayan con un plan viajan en esa misma caja. IVA incluido en todos los precios (se muestra desglosado).
  function totales(c) {
    const plan = c.find(i => i.tipo === 'plan'), kit = c.find(i => i.tipo === 'kit');
    const productos = c.filter(i => i.tipo === 'producto' || !i.tipo).reduce((t, i) => t + i.precio * i.cantidad, 0);
    const envio = productos > 0 && !plan ? ENVIO_SUELTO : 0;
    const subtotal = productos + (plan ? plan.precio : 0) + (kit ? kit.precio : 0), hoy = subtotal + envio;
    return { plan, kit, productos, envio, subtotal, hoy, iva: N.ivaIncluido(hoy) };
  }
  // Datos del perro para cotizar su caja: los del configurador o los que se le contaron al asistente
  function perroDatos() {
    const A = window.PetlifeAsistente, p = A && A.perfil();
    return p && p.peso ? { nombre: p.nombre, peso: p.peso, meses: p.meses, actividad: p.actividad || 'media', tam: p.tam } : null;
  }
  function lineaPlan(planId, pd) {
    const q = N.cotizar(planId, pd); if (!q) return [];
    const nom = pd ? (pd.nombre || 'tu perro') : 'un perro como Max (ejemplo)';
    const l = [{ tipo: 'plan', id: planId, nombre: `Plan ${q.plan.nombre} para ${nom}`, precio: q.precio, cantidad: 1, dias: q.dias, g: q.g, perroDatos: q.perro, ejemplo: !pd,
      contenido: [`${q.alimento.marca} ${q.alimento.nombre}, ${q.alimento.presentacion.toLowerCase()}`, ...q.consumibles.map(x => `${x.nombre} × ${x.cantidad}`)] }];
    if (q.kit) l.push({ tipo: 'kit', id: 'kit', nombre: 'Kit de bienvenida, una sola vez', precio: q.kit.precio, cantidad: 1, contenido: q.kit.items.map(x => x.nombre) });
    return l;
  }
  function agregar(item) {
    let c = leer();
    if (item.tipo === 'plan') c = c.filter(i => i.tipo !== 'plan' && i.tipo !== 'kit').concat(lineaPlan(item.id, item.perroDatos || perroDatos()));
    else {
      const n = Math.min(20, Math.max(1, item.cantidad || 1)), ya = c.find(i => i.tipo !== 'plan' && i.id === item.id);
      if (ya) ya.cantidad = Math.min(20, ya.cantidad + n); else c.push(Object.assign({}, item, { cantidad: n }));
    }
    escribir(c);
    const b = document.querySelector('.cart');
    if (b) { b.classList.remove('rebota'); void b.offsetWidth; b.classList.add('rebota'); }
    if (abierta && abierta.id === 'carrito') pintarCarrito();
  }

  // ---------- Hojas con resorte (apple-design) ----------
  const velo = document.querySelector('.velo');
  let abierta = null, quien = null;
  const st = new WeakMap(); // estado del resorte por hoja: x, v, anim
  function resorte(h, destino, { damping = 1, response = 0.4, alTerminar } = {}) {
    const s = st.get(h) || { x: h.offsetWidth, v: 0, anim: 0 };
    st.set(h, s);
    cancelAnimationFrame(s.anim);
    if (reduce.matches) { s.x = destino; s.v = 0; h.style.transform = `translate3d(${destino}px,0,0)`; if (alTerminar) alTerminar(); return; }
    const w = 2 * Math.PI / response;
    let last = performance.now();
    const tick = now => {
      let dt = Math.min(0.25, (now - last) / 1000); last = now;
      while (dt > 0) { const k = Math.min(dt, 1 / 240); s.v += (w * w * (destino - s.x) - 2 * damping * w * s.v) * k; s.x += s.v * k; dt -= k; }
      if (Math.abs(destino - s.x) < 0.5 && Math.abs(s.v) < 8) { s.x = destino; s.v = 0; }
      h.style.transform = `translate3d(${s.x}px,0,0)`;
      if (s.x !== destino || s.v !== 0) s.anim = requestAnimationFrame(tick); else if (alTerminar) alTerminar();
    };
    s.anim = requestAnimationFrame(tick);
  }
  function abrir(id, origen) {
    const h = document.getElementById(id);
    if (!h || !h.classList.contains('hoja')) return;
    if (abierta && abierta !== h) cerrar({ cambio: true });
    quien = origen || document.activeElement;
    if (id === 'carrito') pintarCarrito();
    if (id === 'pago') pintarPago();
    if (id === 'suscripcion') pintarSus();
    h.hidden = false; velo.hidden = false;
    requestAnimationFrame(() => velo.classList.add('on'));
    document.documentElement.style.overflow = 'hidden';
    const s = st.get(h) || { x: h.offsetWidth, v: 0, anim: 0 };
    if (h !== abierta) s.x = Math.max(s.x, h.offsetWidth * 0.6);
    st.set(h, s);
    abierta = h;
    resorte(h, 0);
    setTimeout(() => (h.querySelector('.cerrar') || h).focus({ preventScroll: true }), reduce.matches ? 0 : 120);
  }
  function cerrar({ cambio = false, velocidad = 0 } = {}) {
    const h = abierta; if (!h) return;
    abierta = null;
    const s = st.get(h); if (s && velocidad) s.v = velocidad;
    resorte(h, h.offsetWidth + 40, { damping: velocidad ? 0.9 : 1, response: 0.35, alTerminar: () => { if (abierta !== h) h.hidden = true; } });
    if (!cambio) {
      velo.classList.remove('on');
      setTimeout(() => { if (!abierta) velo.hidden = true; }, reduce.matches ? 200 : 300);
      document.documentElement.style.overflow = '';
      if (quien && quien.focus) quien.focus({ preventScroll: true });
    }
  }
  velo.addEventListener('click', () => cerrar());
  document.addEventListener('keydown', e => {
    if (!abierta) return;
    if (e.key === 'Escape') { e.preventDefault(); cerrar(); }
    if (e.key === 'Tab') { // el foco no sale de la hoja abierta
      const f = [...abierta.querySelectorAll('a[href],button:not([disabled]),input:not([disabled]),select,textarea,[tabindex]:not([tabindex="-1"])')].filter(x => x.offsetParent);
      if (!f.length) return;
      if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
      else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
    }
  });
  document.querySelectorAll('.hoja .cerrar').forEach(b => b.addEventListener('click', () => cerrar()));

  // Arrastrar la hoja hacia la derecha para cerrarla: 1:1, goma hacia la izquierda, proyección del impulso
  const rubber = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
  document.querySelectorAll('.hoja').forEach(h => {
    let d = null;
    h.addEventListener('pointerdown', e => {
      if (e.button !== 0 || e.target.closest('input,textarea,select,a,button,label')) return;
      d = { id: e.pointerId, x0: e.clientX, y0: e.clientY, activo: false, hist: [[e.timeStamp, e.clientX]] };
    });
    h.addEventListener('pointermove', e => {
      if (!d || e.pointerId !== d.id) return;
      const dx = e.clientX - d.x0, dy = e.clientY - d.y0;
      if (!d.activo) {
        if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { d = null; return; }
        if (Math.abs(dx) < 10) return;
        d.activo = true; d.x0 = e.clientX; h.setPointerCapture(e.pointerId);
        const s = st.get(h); cancelAnimationFrame(s.anim);
      }
      const s = st.get(h), off = e.clientX - d.x0;
      s.x = off >= 0 ? off : -rubber(-off, h.offsetWidth);
      h.style.transform = `translate3d(${s.x}px,0,0)`;
      d.hist.push([e.timeStamp, e.clientX]); if (d.hist.length > 6) d.hist.shift();
    });
    const soltar = e => {
      if (!d || e.pointerId !== d.id) return;
      const g = d; d = null; if (!g.activo) return;
      const [t0, x0] = g.hist[0], [t1, x1] = g.hist[g.hist.length - 1];
      const vel = t1 > t0 ? (x1 - x0) / ((t1 - t0) / 1000) : 0;
      const s = st.get(h);
      const proy = s.x + (vel / 1000) * 0.998 / (1 - 0.998);
      if (proy > h.offsetWidth * 0.45) cerrar({ velocidad: vel });
      else { s.v = vel; resorte(h, 0, { damping: 0.8, response: 0.3 }); }
    };
    h.addEventListener('pointerup', soltar);
    h.addEventListener('pointercancel', soltar);
  });

  // Enlaces a #terminos, #privacidad, #envios y #carrito abren su hoja; también al llegar con ese hash
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]');
    if (!a) return;
    const id = a.getAttribute('href').slice(1);
    const h = id && document.getElementById(id);
    if (h && h.classList.contains('hoja')) { e.preventDefault(); abrir(id, a); }
    else if (abierta && h) cerrar();
  });
  const hashInicial = location.hash.slice(1);
  if (hashInicial && document.getElementById(hashInicial)?.classList.contains('hoja')) abrir(hashInicial);
  document.querySelectorAll('.cart').forEach(b => b.addEventListener('click', () => abrir('carrito', b)));

  // ---------- Carrito ----------
  const hc = document.getElementById('carrito');
  function pintarCarrito() {
    const c = leer(), lista = hc.querySelector('.c-lista'), tot = hc.querySelector('.c-totales'), pagar = hc.querySelector('.c-pagar');
    pintarSusCorta();
    if (!c.length) {
      lista.innerHTML = `<div class="c-vacio"><p>Tu carrito está vacío. ¿Armamos el plan de tu cachorro?</p><a class="btn" href="#arma-su-plan">Arma su plan</a></div>`;
      tot.innerHTML = ''; pagar.disabled = true; return;
    }
    pagar.disabled = false;
    lista.innerHTML = c.map((i, k) => `<div class="c-item${i.tipo === 'kit' ? ' c-kit' : ''}" data-k="${k}">
      ${i.img ? `<img src="${i.img}" alt="">` : `<span class="c-ico" aria-hidden="true">${i.tipo === 'kit' ? 'K' : 'P'}</span>`}
      <div><b>${esc(i.nombre)}</b><small>${i.tipo === 'plan' ? `Primera caja · después se cobra y llega cada ${i.dias} días` : i.tipo === 'kit' ? 'Solo en la primera caja: ' + esc((i.contenido || []).length + ' productos') : esc(i.presentacion || '')}</small>${i.tipo === 'plan' ? paraQuien(i) : ''}</div>
      <div class="c-der"><span class="c-precio">${pesos(i.precio * i.cantidad)}</span>
        ${i.tipo === 'plan' ? `<button class="quitar" type="button" data-acc="quitar">Quitar</button>` : i.tipo === 'kit' ? ''
          : `<span class="cant"><button type="button" data-acc="menos" aria-label="${i.cantidad > 1 ? 'Uno menos' : 'Quitar'}">${i.cantidad > 1 ? '−' : 'Quitar'}</button><span aria-live="polite">${i.cantidad}</span><button type="button" data-acc="mas" aria-label="Uno más">+</button></span>`}
      </div></div>`).join('');
    tot.innerHTML = resumenHTML(c);
  }
  // Resumen de dinero y fechas: el mismo en el carrito y en cada paso del pedido.
  // Cobro y entrega se muestran por separado aunque en un plan vayan al mismo ritmo (una caja = un cobro).
  function resumenHTML(c) {
    const t = totales(c);
    return `${t.productos ? `<div class="fila"><span>Productos${t.plan ? ', en la primera caja' : ''}</span><span>${pesos(t.productos)}</span></div>` : ''}
      ${t.plan ? `<div class="fila"><span>${esc(t.plan.nombre.replace(/ para .*/, ''))}, primera caja</span><span>${pesos(t.plan.precio)}</span></div>` : ''}
      ${t.kit ? `<div class="fila"><span>Kit de bienvenida, una vez</span><span>${pesos(t.kit.precio)}</span></div>` : ''}
      <div class="fila sub"><span>Subtotal</span><span>${pesos(t.subtotal)}</span></div>
      <div class="fila"><span>Envío</span><span>${t.envio ? pesos(t.envio) : 'Incluido en la caja'}</span></div>
      <div class="fila total"><span>Total</span><span>${pesos(t.hoy)}</span></div>
      <div class="fila iva"><span>IVA incluido (16 %)</span><span>${pesos(t.iva)}</span></div>
      <dl class="frec">
        <dt>Cobro</dt><dd>${t.plan ? `Este pedido, ${pesos(t.hoy)}. Después, ${pesos(t.plan.precio)} por caja, cada ${t.plan.dias} días.` : `Una sola vez, ${pesos(t.hoy)}.`} Hoy no se cobra: queda pendiente de pago.</dd>
        <dt>Entrega</dt><dd>${t.plan ? `Primera caja unos 5 días después de confirmar el pago; después, una cada ${t.plan.dias} días.` : 'Una sola entrega, unos 5 días después de confirmar el pago.'}</dd>
      </dl>`;
  }
  // El plan se arma para un perro: si ya se conoce, se dice; si no, se invita a contarlo antes de pagar
  function paraQuien(i) {
    if (!i.ejemplo) return `<small class="c-perro">${i.g} g al día (estimación) · ${esc((i.contenido || [])[0] || '')}</small>`;
    return `<small class="c-perro falta">Cotizado con un perro de ejemplo (Max, 12.4 kg). <a href="#arma-su-plan">Cuéntanos de tu perro</a> para ajustar cada cuánto llega su caja.</small>`;
  }
  function pintarSusCorta() {
    const s = leerSus(), caja = hc.querySelector('.c-sus');
    caja.innerHTML = s ? `<a class="c-sus-l" href="#suscripcion"><span>Tu suscripción · ${esc(s.plan)}</span><b>${N.ESTADOS_SUS[s.estado] || s.estado}</b></a>` : '';
  }
  hc.addEventListener('click', e => {
    const b = e.target.closest('[data-acc]'); if (!b) return;
    const k = +b.closest('.c-item').dataset.k, c = leer(), i = c[k];
    if (b.dataset.acc === 'mas') i.cantidad = Math.min(20, i.cantidad + 1);
    else if (b.dataset.acc === 'menos' && i.cantidad > 1) i.cantidad -= 1;
    else { c.splice(k, 1); if (i.tipo === 'plan') { const j = c.findIndex(x => x.tipo === 'kit'); if (j >= 0) c.splice(j, 1); } } // el kit se va con su plan
    escribir(c); pintarCarrito();
  });
  hc.querySelector('.c-pagar').addEventListener('click', () => { N.track('checkout_iniciado', { piezas: leer().reduce((t, i) => t + i.cantidad, 0) }); abrir('pago', document.querySelector('.cart')); });

  // ---------- Finalizar pedido: datos, dirección, entrega, pago y confirmación. Sin pasarela conectada, el pedido queda "pendiente de pago" ----------
  const hp = document.getElementById('pago'), fp = hp.querySelector('.f-pago'), exito = hp.querySelector('.p-exito');
  const rec = hp.querySelector('.c-recurrente'), err = hp.querySelector('.error');
  const fases = [...fp.querySelectorAll('fieldset[data-p]')], marcas = [...hp.querySelectorAll('.pasos-pago li')];
  const btnSig = fp.querySelector('.p-sig'), btnAtras = fp.querySelector('.p-atras');
  const NOMBRES_PASO = ['datos', 'direccion', 'entrega', 'pago'];
  const res = hp.querySelector('.p-res'), ULTIMO = 3;
  // El resumen se queda a la vista en cada paso: abierto en pantallas anchas, plegado (con el total) en el celular
  function pintarResumen() {
    const c = leer(), t = totales(c);
    const plan = c.find(i => i.tipo === 'plan');
    res.querySelector('.p-res-cuerpo').innerHTML = `${plan ? `<p class="p-res-para">${esc(plan.nombre)}</p>` : ''}
      <div class="c-totales">${resumenHTML(c)}</div><button class="p-editar" type="button" data-ir="-1">Editar carrito</button>`;
    res.querySelector('.p-res-total').textContent = pesos(t.hoy);
  }
  const angosto = matchMedia('(max-width: 900px)');
  let paso = 0;
  function irPaso(n, foco = true) {
    paso = n;
    fases.forEach((f, i) => { f.hidden = i !== n; });
    marcas.forEach((m, i) => { m.classList.toggle('hecho', i < n); if (i === n) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
    btnAtras.hidden = n === 0;
    btnSig.textContent = n === ULTIMO ? 'Registrar pedido' : 'Continuar';
    err.hidden = true;
    if (n === 2) pintarEntrega();
    if (n === ULTIMO) pintarRevision();
    hp.querySelector('.hoja-cuerpo').scrollTop = 0;
    if (foco) { const l = fases[n].querySelector('legend'); l.tabIndex = -1; l.focus({ preventScroll: true }); }
    N.track('checkout_paso', { paso: NOMBRES_PASO[n] });
  }
  function pintarPago() {
    const c = leer(), t = totales(c);
    fp.hidden = false; exito.hidden = true;
    marcas.forEach(m => m.classList.remove('hecho'));
    res.hidden = false; res.open = !angosto.matches; pintarResumen();
    // Prellenar con la cuenta (Mi PetLife o datos recordados)
    const cu = N.cuenta();
    ['nombre', 'correo', 'telefono', 'calle', 'colonia', 'cp'].forEach(k => { const i = fp.elements[k]; if (i && !i.value && cu[k]) i.value = cu[k]; });
    fp.elements.recordar.checked = !!cu.recordar;
    const aviso = hp.querySelector('.p-cuenta');
    if (N.remoto) N.usuario().then(u => { aviso.hidden = false; aviso.innerHTML = u ? `Pedido a nombre de tu cuenta (${esc(u.email)}). Lo verás en <a href="mi-petlife.html#pedidos">Mi PetLife</a>.` : '<a href="mi-petlife.html">Crea una cuenta o inicia sesión en Mi PetLife</a> para guardar este pedido en tu historial.'; });
    else N.usuarioActual().then(u => {
      aviso.hidden = false;
      aviso.innerHTML = u ? `Pedido a nombre de tu cuenta (${esc(u.email)}), guardado en este navegador. Lo verás en <a href="mi-petlife.html#pedidos">Mi PetLife</a>.` : 'Tu pedido quedará en <a href="mi-petlife.html#pedidos">Mi PetLife</a>, guardado en este navegador.';
      if (u && !fp.elements.correo.value) fp.elements.correo.value = u.email;
    });
    hp.querySelector('.p-envio-costo').textContent = t.envio ? `${pesos(t.envio)} por pedido suelto` : 'Incluido en el precio de la caja';
    rec.hidden = !t.plan;
    const cb = rec.querySelector('input'); cb.required = !!t.plan; cb.checked = false;
    if (t.plan) rec.querySelector('.txt').textContent = `Cuando el pago esté disponible, acepto que se cobre ${pesos(t.plan.precio)} por cada caja del ${t.plan.nombre}, una cada ${t.plan.dias} días, cuando sale la caja. Me avisarán al menos 5 días antes de cada cobro y puedo cancelar cuando quiera.`;
    irPaso(0, false);
  }
  // Paso 3: cómo y cuándo llega
  function pintarEntrega() {
    const t = totales(leer());
    hp.querySelector('.p-cal').innerHTML = `<p class="p-cal-t">Qué pasa y cuándo</p><ol>
      <li><b>Hoy</b><span>Se registra tu pedido como pendiente de pago. No se cobra nada.</span></li>
      <li><b>Al confirmar el pago</b><span>Compramos tus productos en la tienda y los preparamos. ${t.plan ? 'La primera caja llega' : 'Llegan'} en unos 5 días, en Hermosillo.</span></li>
      ${t.plan ? `<li><b>Cada ${t.plan.dias} días</b><span>Sale su siguiente caja, justo antes de que se le acabe el bulto, y en ese momento se cobra ${pesos(t.plan.precio)}. Te avisamos 5 días antes si lo activas en Mi PetLife.</span></li>` : ''}
    </ol>${t.plan ? '<p class="nota">Si cambia su porción, cambia cada cuánto llega su caja. Puedes saltar una caja, reanudar o cancelar desde Mi PetLife, y se aplica de inmediato.</p>' : ''}`;
  }
  // Paso 4: revisar antes de registrar
  function pintarRevision() {
    const d = new FormData(fp);
    const ed = (n, txt) => `<button class="p-editar" type="button" data-ir="${n}">${txt}</button>`;
    hp.querySelector('.p-revisa').innerHTML = `<p class="p-sub">Revisa antes de registrar</p><dl class="s-datos">
      <dt>Para ${ed(0, 'Cambiar')}</dt><dd>${esc(d.get('nombre'))} · ${esc(d.get('correo'))} · ${esc(d.get('telefono'))}</dd>
      <dt>Dirección ${ed(1, 'Cambiar')}</dt><dd>${esc(d.get('calle'))}, ${esc(d.get('colonia'))}, C.P. ${esc(d.get('cp'))}, Hermosillo${d.get('referencias') ? ' · ' + esc(d.get('referencias')) : ''}</dd>
      <dt>Entrega ${ed(2, 'Cambiar')}</dt><dd>A domicilio en Hermosillo</dd></dl>`;
  }
  // Mensajes de error junto a cada campo
  const mensaje = i => i.name === 'metodo' ? 'Elige cómo te gustaría pagar.' : i.type === 'checkbox' ? 'Para registrar el pedido, marca las casillas de aceptación.' : 'Revisa los campos marcados.';
  function validar(n) {
    const campos = [...fases[n].querySelectorAll('input')];
    campos.forEach(i => { if (i.classList.contains('campo')) { const mal = !i.checkValidity(); i.classList.toggle('mal', mal); i.setAttribute('aria-invalid', String(mal)); } });
    const malos = campos.filter(i => !i.checkValidity());
    if (!malos.length) { err.hidden = true; return true; }
    err.textContent = mensaje(malos[0]); err.hidden = false; malos[0].focus(); return false;
  }
  fp.addEventListener('input', e => { const i = e.target; if (i.classList.contains('campo') && i.classList.contains('mal')) { const mal = !i.checkValidity(); i.classList.toggle('mal', mal); i.setAttribute('aria-invalid', String(mal)); } });
  fp.addEventListener('focusout', e => { const i = e.target; if (i.classList.contains('campo') && i.value) { const mal = !i.checkValidity(); i.classList.toggle('mal', mal); i.setAttribute('aria-invalid', String(mal)); } });
  btnAtras.addEventListener('click', () => irPaso(Math.max(0, paso - 1)));
  hp.addEventListener('click', e => { const b = e.target.closest('.p-editar'); if (!b) return; const n = +b.dataset.ir; if (n < 0) abrir('carrito', document.querySelector('.cart')); else irPaso(n); });
  fp.addEventListener('submit', async e => {
    e.preventDefault();
    if (!validar(paso)) return;
    if (paso < ULTIMO) { irPaso(paso + 1); return; }
    const c = leer(), t = totales(c), fd = new FormData(fp);
    if (!c.length) { err.textContent = 'Tu carrito está vacío.'; err.hidden = false; return; }
    btnSig.disabled = true; btnSig.textContent = 'Registrando…';
    const entrega = { nombre: fd.get('nombre'), correo: fd.get('correo'), telefono: fd.get('telefono'), calle: fd.get('calle'), colonia: fd.get('colonia'), cp: fd.get('cp'), referencias: fd.get('referencias') || '' };
    let ped;
    // El equipo recibe el pedido en el panel de Netlify (en una prueba local no hay a dónde mandarlo)
    const avisarEquipo = async (num, total) => {
      if (/^(localhost|127\.0\.0\.1)$/.test(location.hostname)) return;
      const datos = {
          'form-name': 'pedidos', pedido: num, estado: 'pendiente de pago (modo de desarrollo, sin pasarela)', nombre: entrega.nombre, correo: entrega.correo, telefono: entrega.telefono,
          domicilio: `${entrega.calle}, ${entrega.colonia}, C.P. ${entrega.cp}, Hermosillo`, referencias: entrega.referencias, metodo: fd.get('metodo') + ' (preferencia; no se cobró)',
          cobro: t.plan ? `${pesos(t.plan.precio)} por caja, cada ${t.plan.dias} días` : 'Una sola vez', entrega: t.plan ? `Una caja cada ${t.plan.dias} días` : 'Una sola entrega',
          productos: c.map(i => `${i.nombre} × ${i.cantidad} = ${pesos(i.precio * i.cantidad)}`).join('\n'),
          hoy: pesos(total), cada_mes: t.plan ? `${pesos(t.plan.precio)} por caja, cada ${t.plan.dias} días` : '—',
          consentimiento_cobro: t.plan ? 'Sí, ' + new Date().toISOString() : 'No aplica', privacidad: 'Sí, ' + new Date().toISOString(), fecha: new Date().toISOString()
      };
      const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(datos).toString() });
      if (!r.ok) throw new Error(r.status);
    };
    try {
      const pedido = { items: c, entrega, metodo: fd.get('metodo'), totales: t };
      if (N.remoto && await N.usuario()) {
        ped = await N.registrarPedido(pedido);          // la base de datos es la fuente de verdad
        avisarEquipo(ped.num, ped.total).catch(() => {});
      } else {
        await avisarEquipo(N.numeroLocal(), t.hoy);     // sin cuenta, el formulario de Netlify es como el equipo se entera
        ped = await N.registrarPedido(pedido);
      }
    } catch (er) {
      err.textContent = er && er.amigable ? er.message : 'No se pudo registrar el pedido. Revisa tu conexión e inténtalo de nuevo.'; err.hidden = false;
      btnSig.disabled = false; btnSig.textContent = 'Registrar pedido'; return;
    }
    btnSig.disabled = false;
    if (fd.get('recordar')) N.guardarCuenta(Object.assign({ recordar: true }, entrega)).catch(() => {});
    else if (N.cuenta().recordar) N.guardarCuenta({ recordar: false }).catch(() => {});
    N.track('pedido_registrado', { total: Math.round(ped.total), piezas: c.reduce((x, i) => x + i.cantidad, 0), con_plan: !!t.plan, metodo: fd.get('metodo') });
    if (t.plan) {
      const llega = masDias(5).toISOString(), pd = t.plan.perroDatos || {};
      guardarSus({ num: ped.num, remotoId: ped.susRemotoId || undefined, planId: t.plan.id, plan: t.plan.nombre, precio: t.plan.precio, perro: t.plan.ejemplo ? '' : pd.nombre || '',
        perroDatos: pd, ejemplo: !!t.plan.ejemplo, g: t.plan.g, dias: t.plan.dias, contenido: t.plan.contenido, kitCobrado: !!t.kit,
        caja: llega, cobro: llega, estado: 'pendiente_pago', pago: 'pendiente', creada: new Date().toISOString() });
      N.track('suscripcion_creada', { plan: t.plan.id });
    }
    escribir([]);
    fp.reset(); fp.hidden = true; res.hidden = true;
    marcas.forEach((m, i) => { m.classList.toggle('hecho', i < 4); if (i === 4) m.setAttribute('aria-current', 'step'); else m.removeAttribute('aria-current'); });
    exito.innerHTML = `<span class="num">${esc(ped.num)}</span><h3>Pedido registrado · pago pendiente</h3>
      <p>Tu pedido ${esc(ped.num)} por ${pesos(ped.total)} (IVA incluido: ${pesos(N.ivaIncluido(ped.total))}) quedó registrado. No se realizó ningún cargo.</p>
      ${t.plan ? `<p>Después de la primera caja: ${pesos(t.plan.precio)} por caja, una cada ${t.plan.dias} días.</p>` : ''}
      <p class="p-dev"><b>Modo de desarrollo:</b> no hay un proveedor de pago conectado, así que el pedido no se prepara ni se envía hasta que se confirme el pago por otro medio.</p>
      <p class="nota">Puedes verlo en Mi PetLife${N.remoto ? '' : ' (guardado en este navegador)'}.</p>
      <a class="btn" href="mi-petlife.html#pedidos">Ver en Mi PetLife</a> <button class="btn2 p-listo" type="button">Listo</button>`;
    exito.hidden = false; exito.focus({ preventScroll: true });
    exito.querySelector('.p-listo').addEventListener('click', () => cerrar());
  });

  // ---------- Tu suscripción: ver, saltar una caja, reanudar o cancelar de inmediato (la misma lógica que Mi PetLife) ----------
  const hs = document.getElementById('suscripcion'), cs = hs.querySelector('.s-cuerpo');
  function pintarSus(confirmar) {
    const s = leerSus();
    if (!s) { cs.innerHTML = '<div class="c-vacio"><p>Todavía no tienes una suscripción.</p><a class="btn" href="#planes">Ver los planes</a></div>'; return; }
    const fin = s.estado === 'cancelada', pausada = s.estado === 'pausada';
    cs.innerHTML = `<p class="s-estado ${s.estado}">${N.ESTADOS_SUS[s.estado] || s.estado}</p>
      <h3>${esc(s.plan)}</h3><p class="s-num">Pedido ${esc(s.num)}${s.perro ? ' · para ' + esc(s.perro) : ''}</p>
      <dl class="s-datos">
        ${fin ? `<dt>Cancelada el</dt><dd>${dia(new Date(s.cancelada))}</dd><dt>Cobros pendientes</dt><dd>Ninguno</dd>`
          : `<dt>${s.estado === 'pendiente_pago' ? 'Primera caja' : 'Próxima caja'}</dt><dd>${s.estado === 'pendiente_pago' ? 'Unos 5 días después de confirmar el pago' : dia(new Date(s.caja))}${s.dias ? `, y luego cada ${s.dias} días` : ''}</dd>
             <dt>Precio</dt><dd>${pesos(s.precio)} por caja${s.dias ? `, se cobra cada ${s.dias} días, cuando sale la caja` : ''}</dd>
             <dt>Pago</dt><dd>${s.pago === 'confirmado' ? `Próximo cobro el ${dia(new Date(s.cobro))}` : 'Pendiente: no hay pasarela conectada y no se ha cobrado nada'}</dd>`}
        ${s.g ? `<dt>Su porción</dt><dd>${s.g} g al día (estimación)</dd>` : ''}
      </dl>
      ${fin ? '<p class="nota">No se hará ningún cobro. Si cambias de opinión, puedes volver a contratar desde Planes.</p><a class="btn" href="#planes">Ver los planes</a>'
        : confirmar ? `<div class="s-conf" role="alert"><p><b>¿Cancelar tu suscripción?</b> Se cancela de inmediato y no se hará ningún cobro.</p>
            <button class="btn s-si" type="button">Sí, cancelar</button> <button class="btn2 s-no" type="button">No, mantenerla</button></div>`
        : `<div class="s-acc">${pausada ? '<button class="btn2 s-reanuda" type="button">Reanudar</button>' : '<button class="btn2 s-pausa" type="button">Saltar la siguiente caja</button>'}
            <button class="btn2 s-cancela" type="button">Cancelar suscripción</button></div>`}
      <p class="nota">Se aplica de inmediato. Con la ley de protección al consumidor, cancelar debe poder hacerse por el mismo medio en que se contrató; aquí se hace en un toque. Más opciones, como cambiar de plan, en <a href="mi-petlife.html#suscripcion">Mi PetLife</a>.</p>`;
    const foco = cs.querySelector(confirmar ? '.s-no' : '.s-pausa, .s-reanuda, .s-cancela'); if (foco && confirmar !== undefined) foco.focus({ preventScroll: true });
  }
  hs.addEventListener('click', async e => {
    const s = leerSus(); if (!s) return;
    if (e.target.closest('.s-pausa')) { await N.accionSuscripcion('pausar').catch(() => {}); pintarSus(false); }
    else if (e.target.closest('.s-reanuda')) { await N.accionSuscripcion('reanudar').catch(() => {}); pintarSus(false); }
    else if (e.target.closest('.s-cancela')) pintarSus(true);
    else if (e.target.closest('.s-no')) pintarSus(false);
    else if (e.target.closest('.s-si')) { await N.accionSuscripcion('cancelar').catch(() => {}); pintarSus(false); }
  });

  // Tarjetas que se voltean con resorte (amortiguación 1.0, respuesta 0.45 s): se pueden interrumpir a medio giro.
  // Los contenedores ya cambiaron aria-pressed cuando el clic llega aquí.
  if (!reduce.matches) {
    document.documentElement.classList.add('resorte');
    const giros = new WeakMap();
    document.addEventListener('click', e => {
      const c = e.target.closest('.carta');
      if (!c || e.target.closest('a')) return;
      const caras = c.querySelector('.caras');
      const g = giros.get(caras) || { x: c.getAttribute('aria-pressed') === 'true' ? 0 : 180, v: 0, anim: 0 };
      giros.set(caras, g);
      const destino = c.getAttribute('aria-pressed') === 'true' ? 180 : 0, w = 2 * Math.PI / 0.45;
      cancelAnimationFrame(g.anim);
      let last = performance.now();
      const tick = now => {
        let dt = Math.min(0.25, (now - last) / 1000); last = now;
        while (dt > 0) { const k = Math.min(dt, 1 / 240); g.v += (w * w * (destino - g.x) - 2 * w * g.v) * k; g.x += g.v * k; dt -= k; }
        if (Math.abs(destino - g.x) < 0.2 && Math.abs(g.v) < 2) { g.x = destino; g.v = 0; }
        caras.style.transform = `rotateY(${g.x}deg)`;
        if (g.x !== destino || g.v) g.anim = requestAnimationFrame(tick);
      };
      g.anim = requestAnimationFrame(tick);
    });
  }

  // ---------- Carrito armado por un asistente externo (Muse u otra IA): ?carrito=compania,kong:2,jerky ----------
  // Reemplaza el carrito y lo abre; el pago y el consentimiento del cobro los confirma la persona. Formato en llms.txt.
  function armar(texto) {
    const prods = [...Object.values(D.alimento), ...Object.values(D.adulto), ...D.consumibles, ...D.kit];
    const c = [], malos = [];
    String(texto).split(',').map(s => s.trim().toLowerCase()).filter(Boolean).forEach(s => {
      const [id, n] = s.split(':'), cant = Math.min(20, Math.max(1, parseInt(n, 10) || 1));
      const pl = D.planes[id], p = prods.find(x => x.id === id);
      if (pl) { if (!c.some(i => i.tipo === 'plan')) c.unshift(...lineaPlan(id, perroDatos())); }
      else if (p) { const ya = c.find(i => i.id === id); if (ya) ya.cantidad = Math.min(20, ya.cantidad + cant); else c.push({ tipo: 'producto', id, nombre: `${p.marca} ${p.nombre}`, presentacion: p.presentacion, img: p.img, precio: p.precio, cantidad: cant }); }
      else malos.push(id);
    });
    escribir(c);
    return { items: c.length, desconocidos: malos };
  }
  const pedidoIA = new URLSearchParams(location.search).get('carrito');
  if (pedidoIA !== null) {
    const r = armar(pedidoIA);
    history.replaceState(null, '', location.pathname + location.hash); // al recargar no se vuelve a armar
    hc.querySelector('.c-sus').insertAdjacentHTML('beforebegin', `<p class="nota c-ia" role="status">Tu asistente armó este carrito. Revísalo antes de pagar: el pago lo confirmas tú.${r.desconocidos.length ? ` No reconocimos: ${esc(r.desconocidos.join(', '))}.` : ''}</p>`);
    abrir('carrito');
  }

  window.PetlifeCarrito = { agregar, armar, abrir: () => abrir('carrito'), hoja: id => abrir(id), contar };
  contar();
})();
