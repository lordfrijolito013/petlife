/* Portada: el scroll avanza el video (la cámara baja hasta Max dormido) y abre la caja de cartón.
   Salen cuatro frases y al final "Cada perro tiene su propio mundo" con sus botones y tres hotspots con su tarjeta.
   Video: media/portada.mp4 (Google Flow, 8 s). En celular o con "reducir movimiento" no se carga el video:
   queda una foto fija con el mismo texto y los hotspots. Si el video no carga, queda su último cuadro.
   La portada 3D anterior (golden con pelo) está en herramientas/portada3d-respaldo. */
(() => {
  const hero = document.querySelector('.hero'), film = hero && hero.querySelector('.film');
  if (!film) return;
  const stage = hero.querySelector('.stage'), final = hero.querySelector('.por-t');
  const spots = [...hero.querySelectorAll('.por-spot')], cards = [...hero.querySelectorAll('.por-card')];
  const still = matchMedia('(max-width:767px), (prefers-reduced-motion:reduce)');
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));

  /* ---------- Tarjetas de los hotspots ---------- */
  let abierta = -1, fijada = false, callado = false;
  // Devuelve el foco al botón sin volver a abrir su tarjeta
  const regresaFoco = i => { callado = true; spots[i]?.focus({ preventScroll: true }); callado = false; };
  function muestra(i, fijar) {
    if (i === abierta && fijar === fijada) return;
    cards.forEach((c, k) => {
      const on = k === i;
      spots[k].setAttribute('aria-expanded', String(on && fijar));
      if (on) { c.hidden = false; requestAnimationFrame(() => c.classList.add('ver')); }
      else if (!c.hidden) { c.classList.remove('ver'); c.hidden = true; }
    });
    abierta = i; fijada = i >= 0 && fijar;
    if (i >= 0) colocaTarjeta();
  }
  spots.forEach((b, i) => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse' && !fijada) muestra(i, false); });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse' && !fijada) muestra(-1, false); });
    b.addEventListener('focus', () => { if (!fijada && !callado) muestra(i, false); });
    b.addEventListener('blur', e => { if (!fijada && !cards[i].contains(e.relatedTarget)) muestra(-1, false); });
    b.addEventListener('click', () => { if (fijada && abierta === i) muestra(-1, false); else muestra(i, true); });
  });
  cards.forEach(c => {
    c.querySelector('.por-x').addEventListener('click', () => { const i = abierta; muestra(-1, false); regresaFoco(i); });
    c.querySelector('a')?.addEventListener('click', () => muestra(-1, false));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierta >= 0) { const i = abierta; muestra(-1, false); regresaFoco(i); } });
  document.addEventListener('pointerdown', e => { if (fijada && !e.target.closest('.por-card,.por-spot')) muestra(-1, false); });

  // Posición de cada botón (en px dentro del escenario)
  const pos = spots.map(() => ({ x: 0, y: 0 }));
  function colocaBoton(i, x, y) {
    const b = spots[i], et = b.querySelector('.por-et'), w = et.offsetWidth + 30, Wst = stage.clientWidth;
    let izq = b.dataset.lado === 'izq';
    if (!izq && x + w > Wst - 12) izq = true; else if (izq && x - w < 12) izq = false;
    pos[i].x = x; pos[i].y = y;
    b.classList.toggle('izq', izq);
    // El centro del punto queda en (x, y); la etiqueta sale hacia un lado
    b.style.transform = izq ? `translate(${x}px, ${y}px) translate(-100%, -50%)` : `translate(${x}px, ${y}px) translateY(-50%)`;
  }
  function colocaTarjeta() {
    if (abierta < 0) return;
    const c = cards[abierta], W = stage.clientWidth, H = stage.clientHeight, p = pos[abierta];
    const apilado = innerWidth < 768 || (innerWidth <= 1100 && innerHeight > innerWidth);
    const cw = c.offsetWidth, ch = c.offsetHeight, m = 16, arriba = innerWidth < 768 ? 76 : 88;
    let x, y;
    if (apilado) {
      // Celular y tableta vertical: la tarjeta sube desde abajo y deja ver el punto
      x = (W - cw) / 2; y = H - ch - 84; // deja libre el botón "Pregunta por tu perro"
      if (p.y > y - 20) y = cl(p.y - ch - 30, arriba, H - ch - m);
    } else {
      // Escritorio: a un lado del punto; si no cabe, abajo (o arriba) del punto
      const izq = spots[abierta].dataset.lado === 'izq';
      const fuera = izq ? p.x - cw - 30 : p.x + 30;
      if (fuera >= m && fuera + cw <= W - m) { x = fuera; y = p.y - ch / 2; }
      else {
        x = izq ? cl(p.x - cw * .25, m, W - cw - m) : W - cw - m;
        y = p.y + 36; if (y + ch > H - m) y = p.y - ch - 36;
      }
    }
    x = cl(x, m, W - cw - m); y = cl(y, arriba, H - ch - m);
    c.style.left = x + 'px'; c.style.top = y + 'px';
  }
  // Puntos sobre el último cuadro del video (o la foto de celular), en fracciones de la imagen.
  // La imagen se ve con object-fit:cover, así que se repite esa cuenta para saber dónde cae cada punto.
  function colocaSpots() {
    const W = stage.clientWidth, H = stage.clientHeight, movil = innerWidth < 768;
    const [iw, ih, ox, oy] = movil ? [1080, 1920, .6, .62] : [1280, 720, .6, .5];
    const s = Math.max(W / iw, H / ih), dx = (W - iw * s) * ox, dy = (H - ih * s) * oy;
    // Nutrición: Max; Entregas: la caja; Etapa: su cama
    const pts = movil ? [[.43, .6], [.36, .43], [.66, .67]] : [[.73, .5], [.82, .3], [.62, .84]];
    spots.forEach((b, i) => { b.dataset.lado = 'der'; colocaBoton(i, dx + pts[i][0] * iw * s, dy + pts[i][1] * ih * s); });
    colocaTarjeta();
  }
  addEventListener('resize', colocaSpots);
  colocaSpots();
  document.fonts?.ready.then(colocaSpots); // el ancho de las etiquetas cambia cuando carga la fuente

  /* ---------- Video que avanza con el scroll ---------- */
  const light = hero.querySelector('.light'), hint = hero.querySelector('.por-aviso'), bar = hero.querySelector('.progress');
  const bands = [...hero.querySelectorAll('.band, .por-t')];
  const flapL = hero.querySelector('.flap.l'), flapR = hero.querySelector('.flap.r');
  const darks = [...hero.querySelectorAll('.flap .dark')], box = hero.querySelector('.box');
  // El primer 12 % del scroll abre la caja; el resto recorre el video
  const OPEN = 0.12;
  const ease = v => v * v * (3 - 2 * v);

  // Avance del scroll -> segundo del video. La bajada de cámara ocupa los primeros 2 s;
  // el resto es Max dormido, así que los primeros textos reciben más scroll.
  const map = [[0, 0], [0.44, 0.9], [0.70, 1.9], [0.91, 6.2], [1, 7.95]];
  function toTime(p) {
    for (let i = 0; i < map.length - 1; i++) {
      const [p0, t0] = map[i], [p1, t1] = map[i + 1];
      if (p <= p1) return t0 + (t1 - t0) * (p - p0) / (p1 - p0);
    }
    return map[map.length - 1][1];
  }

  // Resorte críticamente amortiguado (response 0.4 s) para que el scroll no dé saltos
  const omega = 2 * Math.PI / 0.4;
  const spring = { x: 0, v: 0 };
  function step(s, target, dt) {
    const a = omega * omega * (target - s.x) - 2 * omega * s.v;
    s.v += a * dt; s.x += s.v * dt;
  }
  function progress() {
    const r = hero.getBoundingClientRect();
    return cl(-r.top / (hero.offsetHeight - innerHeight));
  }

  let loaded = false, last = performance.now(), running = false;
  function load() {
    if (loaded) return;
    loaded = true;
    film.src = 'media/portada.mp4';
    film.load();
  }
  // Si el video no carga, queda la foto final y los textos siguen funcionando
  film.addEventListener('error', () => { film.removeAttribute('src'); film.poster = 'media/portada-final.jpg'; });

  function frame(now) {
    if (still.matches) { running = false; final.classList.add('on'); colocaSpots(); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const p = progress();
    step(spring, p, dt);
    // Fuera de la portada y ya quieto: se detiene hasta el siguiente scroll
    if (hero.getBoundingClientRect().bottom < 0 && Math.abs(spring.x - p) < 1e-3) { running = false; return; }
    const q = cl(spring.x);

    // Tapas: giran hacia dentro de la caja, como al abrirla desde arriba
    const open = ease(cl(q / OPEN));
    const ang = open * 100;
    flapL.style.transform = `rotateY(${ang}deg)`;
    flapR.style.transform = `rotateY(${-ang}deg)`;
    flapL.style.opacity = flapR.style.opacity = (1 - cl((open - 0.75) / 0.25)).toFixed(3);
    for (const d of darks) d.style.opacity = (open * 0.45).toFixed(3);
    box.style.visibility = open >= 0.999 ? 'hidden' : 'visible';
    // La cámara "entra" a la caja: el video se asienta de 1.08 a 1
    film.style.transform = `scale(${(1.08 - 0.08 * open).toFixed(4)})`;

    const t = toTime(cl((q - OPEN) / (1 - OPEN)));
    if (film.readyState >= 1 && !film.seeking && Math.abs(film.currentTime - t) > 0.02) film.currentTime = t;

    light.style.opacity = (0.9 - q * 0.5).toFixed(3);
    const cajaAbierta = p > OPEN * 0.6;
    hint.style.opacity = cajaAbierta ? 0 : 1; // "Desliza para abrir" se queda hasta que sale la primera frase
    const pb = cl((p - OPEN) / (1 - OPEN));
    bar.style.transform = `scaleX(${p})`;

    // Siempre hay una frase: la última cuyo tramo ya empezó; la anterior se desvanece mientras entra la nueva
    let activa = -1;
    if (cajaAbierta) bands.forEach((el, i) => { if (pb >= +el.dataset.a) activa = i; });
    bands.forEach((el, i) => {
      el.classList.toggle('on', i === activa);
      el.classList.toggle('gone', i < activa);
    });
    if (!final.classList.contains('on') && abierta >= 0) muestra(-1, false);
    requestAnimationFrame(frame);
  }

  // El video (4.7 MB) se pide con el primer scroll, no al entrar: la entrada solo descarga la foto fija.
  // La caja se abre con CSS en el primer tramo del scroll, mientras el video llega.
  function start(e) {
    if (still.matches) { final.classList.add('on'); colocaSpots(); return; }
    if (e || progress() > 0) load();
    if (running) return;
    running = true;
    spring.x = progress(); spring.v = 0;
    last = performance.now();
    requestAnimationFrame(frame);
  }
  still.addEventListener('change', () => { colocaSpots(); start(); });
  addEventListener('scroll', start, { passive: true });
  start();
})();
