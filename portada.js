/* Portada 2.5D: coloca los puntos sobre la foto, abre sus tarjetas y mueve las capas con el cursor y el scroll.
   El movimiento lo hace el CSS con --mx, --my (cursor, de -1 a 1) y --sy (scroll en px); aquí solo se calculan.
   Sin cursor fino (celular, tablet) no hay seguimiento del cursor; con "reducir movimiento" no se mueve nada. */
(() => {
  const hero = document.querySelector('.hero');
  if (!hero || !hero.querySelector('.h-escena')) return;
  const img = hero.querySelector('.h-foto img'), foto = hero.querySelector('.h-foto');
  const spots = [...hero.querySelectorAll('.por-spot')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)'), cursor = matchMedia('(hover: hover) and (pointer: fine)');

  // Si la foto no carga queda el amanecer en degradado y se esconden los puntos
  const sinFoto = () => hero.classList.add('sin-foto');
  img.addEventListener('error', sinFoto);
  if (img.complete && !img.naturalWidth) sinFoto();

  // ---------- Puntos: data-x/y están en pixeles de la foto original (2752×1536); la de celular es el recorte x 1564…2716 ----------
  const ORIG = { w: 2752, h: 1536 }, MOVIL = { x: 1564, w: 1152, h: 1536 };
  function colocar() {
    const r = foto.getBoundingClientRect(), h = hero.getBoundingClientRect();
    if (!r.width) return;
    const movil = /movil/.test(img.currentSrc || '');
    const iw = movil ? MOVIL.w : ORIG.w, ih = movil ? MOVIL.h : ORIG.h;
    // object-fit: cover con el object-position que dice el CSS
    const s = Math.max(r.width / iw, r.height / ih);
    const [px, py] = getComputedStyle(img).objectPosition.split(' ').map(v => parseFloat(v) / 100);
    const ox = (r.width - iw * s) * px, oy = (r.height - ih * s) * py;
    for (const b of spots) {
      const x = ox + ((+b.dataset.x) - (movil ? MOVIL.x : 0)) * s, y = oy + (+b.dataset.y) * s;
      b.style.left = x + 'px'; b.style.top = y + 'px';
      // La etiqueta va del lado donde hay espacio
      b.classList.toggle('izq', r.left + x > h.left + h.width * .7);
      // Un punto que quedaría fuera de la foto o debajo del texto (pantallas muy angostas) no se muestra
      const fuera = x < 24 || x > r.width - 24 || y < 70 || y > r.height - 24;
      b.hidden = fuera;
    }
    if (abierta) ubicar(abierta);
  }

  // ---------- Tarjetas ----------
  let abierta = null;
  const tarjeta = b => document.getElementById(b.getAttribute('aria-controls'));
  function ubicar(b) {
    const c = tarjeta(b), h = hero.getBoundingClientRect(), p = b.querySelector('.por-pin').getBoundingClientRect();
    const cw = c.offsetWidth, ch = c.offsetHeight, m = 16;
    const cx = p.left + p.width / 2 - h.left, cy = p.top + p.height / 2 - h.top;
    // A un lado del punto si cabe; si no (celular), debajo o encima
    let x = cx + 30, y = cy - ch / 2, origen = '0 50%';
    if (x + cw > h.width - m) { x = cx - 30 - cw; origen = '100% 50%'; }
    if (x < m) { x = Math.min(Math.max(m, cx - cw / 2), h.width - cw - m); y = cy + 30; origen = '50% 0'; if (y + ch > h.height - m) { y = cy - 30 - ch; origen = '50% 100%'; } }
    y = Math.min(Math.max(80, y), h.height - ch - m);
    c.style.left = x + 'px'; c.style.top = y + 'px'; c.style.setProperty('--origen', origen);
  }
  function abrir(b) {
    if (abierta && abierta !== b) cerrar(false);
    const c = tarjeta(b);
    abierta = b; b.setAttribute('aria-expanded', 'true'); c.hidden = false; ubicar(b);
    requestAnimationFrame(() => c.classList.add('ver'));
    window.PetlifeNucleo?.track?.('hero_punto', { punto: b.querySelector('.por-et').textContent });
  }
  function cerrar(foco = true) {
    if (!abierta) return;
    const b = abierta, c = tarjeta(b);
    abierta = null; b.setAttribute('aria-expanded', 'false'); c.classList.remove('ver');
    const fin = () => { if (!c.classList.contains('ver')) c.hidden = true; };
    quieto.matches ? fin() : setTimeout(fin, 300);
    if (foco) b.focus();
  }
  spots.forEach(b => b.addEventListener('click', () => (abierta === b ? cerrar() : abrir(b))));
  hero.addEventListener('click', e => {
    if (e.target.closest('.por-x')) return cerrar();
    if (abierta && !e.target.closest('.por-card,.por-spot')) cerrar(false);
  });
  addEventListener('keydown', e => { if (e.key === 'Escape' && abierta) cerrar(); });

  // ---------- Parallax: cursor (solo con ratón) y scroll, suavizados en un solo cuadro de animación ----------
  let mx = 0, my = 0, tx = 0, ty = 0, sy = -1, cuadro = 0, visible = true;
  function animar() {
    cuadro = 0;
    mx += (tx - mx) * .08; my += (ty - my) * .08;
    const y = Math.min(scrollY, hero.offsetHeight);
    hero.style.setProperty('--mx', mx.toFixed(4)); hero.style.setProperty('--my', my.toFixed(4));
    if (y !== sy) { sy = y; hero.style.setProperty('--sy', y); }
    if (Math.abs(tx - mx) > .001 || Math.abs(ty - my) > .001) pedir();
  }
  const pedir = () => { if (!cuadro && visible && !quieto.matches) cuadro = requestAnimationFrame(animar); };
  hero.addEventListener('pointermove', e => {
    if (!cursor.matches || e.pointerType !== 'mouse') return;
    const r = hero.getBoundingClientRect();
    tx = ((e.clientX - r.left) / r.width - .5) * 2; ty = ((e.clientY - r.top) / r.height - .5) * 2; pedir();
  });
  hero.addEventListener('pointerleave', () => { tx = ty = 0; pedir(); });
  addEventListener('scroll', pedir, { passive: true });
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; if (visible) pedir(); }).observe(hero);

  // Los puntos se recolocan cuando cambia el tamaño o llega la foto (srcset puede cambiar de imagen)
  new ResizeObserver(colocar).observe(foto);
  img.addEventListener('load', colocar);
  colocar();
})();
