/* Portada 3D: "Cada perro tiene su propio mundo" (A World Made for Your Pet).
   Un golden retriever sentado en su pedazo de pasto, con luz de amanecer y una niebla ligera al fondo. Respira, mueve
   orejas y cola, cambia un poco de postura y sigue el cursor con la mirada. Tres hotspots con su tarjeta.
   El perro es media/golden.glb (lo genera herramientas/golden/gen_golden.mjs) con pelo por capas de golden3d.js.
   La escena aparece cuando el perro ya cargó; si el modelo no carga, queda un perro más sencillo hecho en código.
   La cantidad de capas de pelo depende del equipo y baja sola si el equipo no alcanza a dibujar fluido.
   heroModelo (petlife-config.js) sigue permitiendo cargar otro .glb con sus animaciones.
   three.js 0.170 se carga del mismo CDN que usa planes3d.js, después de que la página ya se ve.
   Sin WebGL (o si three.js no carga) se queda una imagen fija de la escena (.sin-gl). Con "reducir movimiento" la escena queda quieta. */
(() => {
  const hero = document.querySelector('.hero'), cv = hero && hero.querySelector('.h3d-cv');
  if (!cv) return;
  const stage = hero.querySelector('.stage'), texto = hero.querySelector('.por-t1'), aviso = hero.querySelector('.por-aviso');
  const spots = [...hero.querySelectorAll('.h3d-spot')], cards = [...hero.querySelectorAll('.h3d-card')];
  const quieto = matchMedia('(prefers-reduced-motion: reduce)');
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const sinGL = () => { hero.classList.add('sin-gl'); colocaSinGL(); };

  /* ---------- Tarjetas de los hotspots (funcionan con o sin 3D) ---------- */
  let abierta = -1, fijada = false, sobre = -1, callado = false, aviso3D = () => {};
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
    aviso3D();
    if (i >= 0) colocaTarjeta();
  }
  spots.forEach((b, i) => {
    b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') { sobre = i; if (!fijada) muestra(i, false); aviso3D(); } });
    b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') { sobre = -1; if (!fijada) muestra(-1, false); aviso3D(); } });
    b.addEventListener('focus', () => { if (!fijada && !callado) muestra(i, false); });
    b.addEventListener('blur', e => { if (!fijada && !cards[i].contains(e.relatedTarget)) muestra(-1, false); });
    b.addEventListener('click', () => { if (fijada && abierta === i) muestra(-1, false); else muestra(i, true); });
  });
  cards.forEach(c => {
    c.querySelector('.h3d-x').addEventListener('click', () => { const i = abierta; muestra(-1, false); regresaFoco(i); });
    c.querySelector('a')?.addEventListener('click', () => muestra(-1, false));
  });
  document.addEventListener('keydown', e => { if (e.key === 'Escape' && abierta >= 0) { const i = abierta; muestra(-1, false); regresaFoco(i); } });
  document.addEventListener('pointerdown', e => { if (fijada && !e.target.closest('.h3d-card,.h3d-spot')) muestra(-1, false); });

  // Posición de cada botón (en px dentro del escenario); la escena 3D la actualiza en cada cuadro
  const pos = spots.map(() => ({ x: 0, y: 0 }));
  function colocaBoton(i, x, y) {
    const b = spots[i], et = b.querySelector('.h3d-et'), w = et.offsetWidth + 30, Wst = stage.clientWidth;
    let izq = b.dataset.lado === 'izq';
    if (!izq && x + w > Wst - 12) izq = true; else if (izq && x - w < 12) izq = false;
    pos[i].x = x; pos[i].y = y;
    b.classList.toggle('izq', izq);
    // El centro del punto queda en (x, y); la etiqueta sale hacia afuera del perro
    b.style.transform = izq ? `translate(${x}px, ${y}px) translate(-100%, -50%)` : `translate(${x}px, ${y}px) translateY(-50%)`;
  }
  function colocaTarjeta() {
    if (abierta < 0) return;
    const c = cards[abierta], W = stage.clientWidth, H = stage.clientHeight, p = pos[abierta];
    const apilado = innerWidth < 768 || (innerWidth <= 1100 && innerHeight > innerWidth);
    const cw = c.offsetWidth, ch = c.offsetHeight, m = 16, arriba = innerWidth < 768 ? 76 : 88;
    let x, y;
    if (apilado) {
      // Celular y tableta vertical: la tarjeta sube desde abajo y deja ver al perro y el punto
      x = (W - cw) / 2; y = H - ch - 84; // deja libre el botón "Pregunta por tu perro"
      if (p.y > y - 20) y = cl(p.y - ch - 30, arriba, H - ch - m);
    } else {
      // Escritorio: hacia afuera del perro; si no cabe, abajo (o arriba) del punto, pegada a la orilla de afuera
      const izq = spots[abierta].dataset.lado === 'izq'; // hacia afuera del perro, no hacia donde quedó la etiqueta
      const fuera = izq ? p.x - cw - 30 : p.x + 30;
      if (fuera >= m && fuera + cw <= W - m) { x = fuera; y = p.y - ch / 2; }
      else {
        x = izq ? Math.min(p.x - 40, W - cw - m) : Math.max(p.x + 40 - cw, m);
        x = izq ? cl(p.x - cw * .25, m, W - cw - m) : cl(W - cw - m, m, W - cw - m);
        y = p.y + 36; if (y + ch > H - m) y = p.y - ch - 36;
      }
    }
    x = cl(x, m, W - cw - m); y = cl(y, arriba, H - ch - m);
    c.style.transform = ''; c.style.left = x + 'px'; c.style.top = y + 'px';
  }
  function colocaSinGL() {
    const W = stage.clientWidth, H = stage.clientHeight, cel = innerWidth < 768 || (innerWidth <= 1100 && innerHeight > innerWidth);
    const fijos = cel ? [[.22, .4], [.78, .45], [.6, .62]] : [[.6, .32], [.88, .38], [.8, .68]];
    spots.forEach((b, i) => { b.dataset.lado = cel ? 'der' : (i === 0 ? 'izq' : 'der'); colocaBoton(i, fijos[i][0] * W, fijos[i][1] * H); });
    colocaTarjeta();
  }

  /* ---------- Salida con el scroll (texto y escena) ---------- */
  let salida = 0;
  function alScroll() {
    salida = cl(scrollY / (hero.offsetHeight * .85));
    if (quieto.matches) return;
    texto.style.transform = `translateY(${-salida * 48}px)`; texto.style.opacity = String(1 - salida * 1.1);
    cv.style.transform = `translateY(${salida * 40}px)`;
    hero.querySelector('.h3d-spots').style.opacity = String(1 - salida * 1.6);
    if (aviso) aviso.style.opacity = String(1 - salida * 4);
  }
  addEventListener('scroll', alScroll, { passive: true });

  /* ---------- WebGL ---------- */
  const prueba = document.createElement('canvas');
  if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) { sinGL(); return; }
  const tardaMucho = setTimeout(sinGL, 12000); // si el CDN no responde, se queda la foto
  const empezar = () => import('https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js')
    .then(T => { clearTimeout(tardaMucho); if (!hero.classList.contains('sin-gl')) monta(T); })
    .catch(() => { clearTimeout(tardaMucho); sinGL(); });
  // No bloquea la carga: la escena se arma cuando el navegador está libre
  if ('requestIdleCallback' in window) requestIdleCallback(empezar, { timeout: 1200 }); else setTimeout(empezar, 300);

  function monta(T) {
    let R;
    try { R = new T.WebGLRenderer({ canvas: cv, antialias: true, alpha: true, powerPreference: 'high-performance' }); }
    catch (e) { sinGL(); return; }
    // Sin tarjeta de video (WebGL por software): el pelo no se puede dibujar fluido; se queda la imagen fija de la escena.
    // ?golden=forzar lo dibuja de todos modos (para pruebas y capturas).
    const cfg = window.PETLIFE_CONFIG || {}, ext = R.getContext().getExtension('WEBGL_debug_renderer_info');
    const gpu = ext ? String(R.getContext().getParameter(ext.UNMASKED_RENDERER_WEBGL)) : '';
    if (!cfg.heroModelo && (cfg.heroGolden ?? 'media/golden.glb') && /swiftshader|llvmpipe|softpipe|software|basic render/i.test(gpu) && !/[?&]golden=forzar\b/.test(location.search)) { R.dispose(); sinGL(); return; }
    const cel = () => innerWidth < 768 || (innerWidth <= 1100 && innerHeight > innerWidth), tablet = () => innerWidth >= 768 && innerWidth < 1100;
    const poco = (navigator.hardwareConcurrency || 4) <= 4 || cel(); // equipos modestos: menos pasto y sombras más chicas
    R.setClearColor(0x000000, 0);
    R.outputColorSpace = T.SRGBColorSpace;
    R.toneMapping = T.ACESFilmicToneMapping; R.toneMappingExposure = 1.05;
    R.shadowMap.enabled = true; R.shadowMap.type = T.PCFSoftShadowMap;

    const escena = new T.Scene();
    escena.fog = new T.Fog(0xf4efe6, 6.2, 12.5); // niebla ligera: lo lejano se pierde y da profundidad
    const cam = new T.PerspectiveCamera(30, 1, .1, 60);
    const mundo = new T.Group(); escena.add(mundo);
    const tiempo = { value: 0 };
    const desechar = [];
    const guarda = o => (desechar.push(o), o);

    /* Luz de amanecer: cielo cálido, sol bajo a la izquierda y un contraluz rosado */
    const cielo = new T.HemisphereLight(0xfff1e2, 0x8a7a66, 1.25); escena.add(cielo);
    const sol = new T.DirectionalLight(0xffd2a6, 2.6);
    sol.position.set(-3.4, 3.6, 2.8); sol.castShadow = true;
    sol.shadow.mapSize.set(poco ? 512 : 1024, poco ? 512 : 1024);
    Object.assign(sol.shadow.camera, { left: -2, right: 2, top: 2.2, bottom: -1, near: .5, far: 12 });
    sol.shadow.bias = -.0006; sol.shadow.normalBias = .02; sol.shadow.radius = 4;
    escena.add(sol);
    const contra = new T.DirectionalLight(0xffd3b8, .9); contra.position.set(2.6, 2.2, -3); escena.add(contra);

    /* Materiales: mate, con un brillo suave de pelo (sheen), nada de plástico */
    const grano = (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const g = c.getContext('2d'), d = g.createImageData(128, 128);
      for (let i = 0; i < d.data.length; i += 4) { const n = 150 + Math.random() * 90; d.data[i] = d.data[i + 1] = d.data[i + 2] = n; d.data[i + 3] = 255; }
      g.putImageData(d, 0, 0); const t = guarda(new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(6, 6); return t; })();
    const pelo = (c, s = .55) => guarda(new T.MeshPhysicalMaterial({ color: c, roughness: .9, metalness: 0, sheen: s, sheenRoughness: .7, sheenColor: new T.Color(0xfff0e0), bumpMap: grano, bumpScale: .35 }));
    const M = {
      dorado: pelo(0xd39a52, .6), doradoO: pelo(0xb87a3c, .5), crema: pelo(0xf0d6a2, .65), hocico: pelo(0xe2b878, .6),
      nariz: guarda(new T.MeshStandardMaterial({ color: 0x2b201c, roughness: .35 })),
      lengua: guarda(new T.MeshStandardMaterial({ color: 0xd98561, roughness: .45 })),   // la lengua lleva el terracota de la marca
      boca: guarda(new T.MeshStandardMaterial({ color: 0x5a2a22, roughness: .6 })),
      ojo: guarda(new T.MeshStandardMaterial({ color: 0x2a1a14, roughness: .18 })),
      brillo: guarda(new T.MeshBasicMaterial({ color: 0xffffff })),
    };
    const geo = {
      esf: guarda(new T.SphereGeometry(1, 40, 28)),
      esfB: guarda(new T.SphereGeometry(1, 20, 14)),
      cap: (r, l) => guarda(new T.CapsuleGeometry(r, l, 8, 20)),
    };
    const pieza = (padre, g, m, p, s = [1, 1, 1], r = [0, 0, 0]) => {
      const o = new T.Mesh(g, m); o.position.set(...p); o.scale.set(...s); o.rotation.set(...r);
      o.castShadow = true; o.receiveShadow = true; padre.add(o); return o;
    };
    const esf = (padre, m, p, s, r) => pieza(padre, geo.esf, m, p, s, r);

    /* ---------- Golden retriever sentado, hecho en código (respaldo si no hay .glb) ---------- */
    const max = new T.Group(); mundo.add(max);
    const cuerpo = new T.Group(); max.add(cuerpo);
    esf(cuerpo, M.dorado, [0, .32, -.22], [.39, .32, .41]);                 // cadera
    pieza(cuerpo, geo.cap(.285, .4), M.dorado, [0, .56, -.06], [1, 1, 1], [.55, 0, 0]); // torso
    const pecho = esf(cuerpo, M.crema, [0, .68, .12], [.25, .3, .22]);      // pechera esponjada
    for (const [x, y, z, r] of [[-.11, .58, .2, .11], [.11, .58, .2, .11], [0, .52, .22, .1], [-.07, .78, .2, .1], [.07, .78, .2, .1]]) esf(cuerpo, M.crema, [x, y, z], [r, r * 1.25, r * .9]);
    esf(cuerpo, M.crema, [0, .43, .08], [.17, .15, .16]);                   // panza
    for (const s of [-1, 1]) {
      esf(cuerpo, M.dorado, [s * .26, .29, -.1], [.18, .23, .29]);           // muslo
      esf(cuerpo, M.crema, [s * .29, .2, -.3], [.1, .14, .12]);              // flecos del muslo
      pieza(cuerpo, geo.cap(.075, .17), M.dorado, [s * .3, .08, .1], [1, 1, 1], [Math.PI / 2, 0, s * .1]); // pata trasera
      pieza(cuerpo, geo.cap(.066, .42), M.dorado, [s * .12, .29, .2], [1, 1, 1], [-.1, 0, s * .02]);       // pata delantera
      esf(cuerpo, M.crema, [s * .12, .3, .15], [.05, .15, .05]);             // flecos detrás de la pata
      esf(cuerpo, M.dorado, [s * .125, .05, .255], [.08, .05, .11]);         // mano
    }
    // Cola: larga y con plumas, apoyada hacia atrás y a un lado; se barre de lado a lado
    const cola = new T.Group(); cola.position.set(.05, .2, -.55); cuerpo.add(cola);
    const curva = new T.CatmullRomCurve3([new T.Vector3(0, 0, 0), new T.Vector3(.02, -.06, -.16), new T.Vector3(.1, -.13, -.3), new T.Vector3(.24, -.17, -.38)]);
    pieza(cola, guarda(new T.TubeGeometry(curva, 24, .05, 10, false)), M.dorado, [0, 0, 0]);
    [.25, .5, .72, .92].forEach((u, i) => { const v = curva.getPoint(u); esf(cola, M.crema, [v.x, v.y - .04, v.z], [.07 - i * .008, .06, .1]); });
    // Cuello con melena
    pieza(cuerpo, geo.cap(.18, .18), M.dorado, [0, .96, .03], [1, 1, 1], [.3, 0, 0]);
    esf(cuerpo, M.crema, [0, .86, .16], [.17, .19, .14]);

    // Cabeza ancha y hocico más corto que el del beagle; boca entreabierta con la lengua de fuera
    const cuello = new T.Group(); cuello.position.set(0, 1.05, .1); cuerpo.add(cuello);
    const cabeza = new T.Group(); cuello.add(cabeza);
    esf(cabeza, M.dorado, [0, .11, -.02], [.23, .2, .23]);                   // cráneo
    esf(cabeza, M.dorado, [0, .2, .03], [.14, .08, .1]);                     // frente
    esf(cabeza, M.hocico, [0, .0, .18], [.125, .1, .165]);                   // hocico
    for (const s of [-1, 1]) esf(cabeza, M.hocico, [s * .05, -.035, .22], [.07, .06, .09]); // belfos
    esf(cabeza, M.boca, [0, -.075, .23], [.07, .03, .08]);                   // boca abierta
    esf(cabeza, M.lengua, [0, -.108, .262], [.04, .016, .07], [-.6, 0, 0]);   // lengua
    esf(cabeza, M.hocico, [0, -.12, .17], [.07, .04, .08]);                  // barbilla
    esf(cabeza, M.nariz, [0, .045, .335], [.048, .036, .036]);               // nariz oscura
    const ojos = [];
    for (const s of [-1, 1]) {
      const o = new T.Group(); o.position.set(s * .1, .125, .19); o.rotation.y = s * .35; cabeza.add(o);
      pieza(o, geo.esfB, M.ojo, [0, 0, 0], [.035, .03, .021]).castShadow = false;
      const b = pieza(o, geo.esfB, M.brillo, [-.009, .01, .019], [.006, .006, .003]); b.castShadow = false;
      esf(cabeza, M.dorado, [s * .1, .158, .165], [.05, .03, .03], [0, 0, -s * .12]); // párpado superior suave: mirada tranquila
      ojos.push(o);
    }
    const orejas = [];
    for (const s of [-1, 1]) {
      const p = new T.Group(); p.position.set(s * .2, .16, -.03); cabeza.add(p);
      esf(p, M.doradoO, [s * .03, -.12, .03], [.05, .155, .12], [.1, 0, s * .15]); // orejas medianas, pegadas a la cabeza
      orejas.push(p);
    }
    max.rotation.y = -.42;

    /* Modelo .glb opcional (heroModelo en petlife-config.js): si carga, reemplaza al perro de código y usa sus animaciones */
    let mezclador = null, huesoCabeza = null;
    const MODELO = (window.PETLIFE_CONFIG || {}).heroModelo;
    if (MODELO) {
      import('https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js')
        .then(({ GLTFLoader }) => new GLTFLoader().loadAsync(MODELO))
        .then(g => {
          const obj = g.scene, caja = new T.Box3().setFromObject(obj), tam = caja.getSize(new T.Vector3());
          obj.scale.setScalar(1.3 / Math.max(tam.y, tam.x * .75, .001)); // de la altura del perro de código
          const c2 = new T.Box3().setFromObject(obj), centro = c2.getCenter(new T.Vector3());
          obj.position.set(-centro.x, -c2.min.y, -centro.z);
          obj.traverse(o => { if (o.isMesh) { o.castShadow = o.receiveShadow = true; } if (o.isBone && !huesoCabeza && /head|cabeza/i.test(o.name)) huesoCabeza = o; });
          cuerpo.visible = false; max.add(obj);
          if (g.animations.length) {
            mezclador = new T.AnimationMixer(obj);
            const clip = g.animations.find(a => /idle|breath|sit|survey|reposo/i.test(a.name)) || g.animations[0];
            mezclador.clipAction(clip).play();
          }
          pinta();
        })
        .catch(x => console.warn('Modelo del perro no disponible; se queda el de código:', x && (x.message || x)));
    } // mira hacia el texto

    /* Golden realista: pelo por capas. Equipos: celular 18 capas, modesto 30, computadora 44 (baja sola si no alcanza) */
    let G = null, capasHoy = 0, pivCab = 0, medidas = { n: 0, s: 0 };
    const REAL = MODELO ? '' : ((window.PETLIFE_CONFIG || {}).heroGolden ?? 'media/golden.glb');
    let pedido = false;
    const cargaReal = () => { if (pedido) return; pedido = true; // solo cuando la portada está a la vista
      capasHoy = cel() ? 18 : poco ? 30 : 44;
      import('./golden3d.js')
        .then(m => m.cargarGolden(T, REAL, { capas: capasHoy }).then(g => ({ m, g })))
        .then(({ m, g }) => {
          G = g; cuerpo.visible = false; max.add(g.raiz); pivCab = g.partes.cabeza.position.y;
          escena.environment = m.entorno(T, R); desechar.push(escena.environment);
          tema(); hero.classList.add('h3d-listo'); entrada = quieto.matches ? 1 : 0; t0 = performance.now(); despierta();
        })
        .catch(x => { console.warn('Golden 3D no disponible; se queda el de código:', x && (x.message || x)); hero.classList.add('h3d-listo'); despierta(); });
    };

    /* ---------- Su pedazo de mundo: suelo que se desvanece, pasto, flores, piedras ---------- */
    const lienzo = (f, n = 256) => { const c = document.createElement('canvas'); c.width = c.height = n; f(c.getContext('2d'), n); const t = guarda(new T.CanvasTexture(c)); t.colorSpace = T.SRGBColorSpace; return t; };
    const radial = (paradas) => lienzo((g, n) => { const r = g.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); paradas.forEach(([o, c]) => r.addColorStop(o, c)); g.fillStyle = r; g.fillRect(0, 0, n, n); });
    const sueloMat = guarda(new T.MeshLambertMaterial({ transparent: true, depthWrite: false }));
    const suelo = new T.Mesh(guarda(new T.PlaneGeometry(4.4, 3.4)), sueloMat); suelo.rotation.x = -Math.PI / 2; suelo.receiveShadow = true; mundo.add(suelo);
    const sombraMat = guarda(new T.MeshBasicMaterial({ map: radial([[0, 'rgba(48,36,24,.62)'], [.4, 'rgba(48,36,24,.34)'], [1, 'rgba(48,36,24,0)']]), transparent: true, depthWrite: false }));
    const sombra = new T.Mesh(guarda(new T.PlaneGeometry(1.1, 1.5)), sombraMat); sombra.rotation.set(-Math.PI / 2, 0, -.42); sombra.position.set(.04, .004, -.14); mundo.add(sombra); // sombra de contacto, bajo el perro

    // Pasto: briznas instanciadas que se mecen con el viento (en el shader)
    const nPasto = cel() ? 2200 : poco ? 3600 : 6500;
    const brizna = guarda(new T.PlaneGeometry(.008, .1, 1, 5)); brizna.translate(0, .05, 0);
    { const p = brizna.attributes.position; for (let i = 0; i < p.count; i++) { const h = p.getY(i) / .1; p.setX(i, p.getX(i) * (1 - h * .85)); } } // se afila hacia la punta
    const pastoMat = guarda(new T.MeshLambertMaterial({ color: 0xffffff, side: T.DoubleSide }));
    pastoMat.onBeforeCompile = s => {
      s.uniforms.uT = tiempo;
      s.vertexShader = 'uniform float uT;\nvarying float vH;\n' + s.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec4 base = instanceMatrix * vec4(0., 0., 0., 1.);
        float h = clamp(position.y / .1, 0., 1.); vH = h; float h2 = h * h;
        transformed.z += h2 * .03;                                           // la brizna se dobla
        transformed.x += (sin(uT * 1.5 + base.x * 2.1 + base.z * 1.4) * .025 + .01) * h2;
        transformed.z += cos(uT * 1.2 + base.x * 1.7) * .015 * h2;`);
      s.fragmentShader = 'varying float vH;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        diffuseColor.rgb *= mix(.42, 1.08, vH);`);                            // raíz en sombra, punta con luz
    };
    const pasto = new T.InstancedMesh(brizna, pastoMat, nPasto); pasto.receiveShadow = true;
    const m4 = new T.Matrix4(), q = new T.Quaternion(), v = new T.Vector3(), e = new T.Euler(), sc = new T.Vector3();
    const verdes = [0x7d8a52, 0x8c9a5c, 0x9aa566, 0xb0ad78, 0xc0b282].map(c => new T.Color(c));
    let azar = 7; const rnd = () => (azar = (azar * 16807) % 2147483647) / 2147483647; // siempre igual, sin parpadeos entre recargas
    const cA = Math.cos(.42), sA = Math.sin(.42);
    for (let i = 0; i < nPasto; i++) {
      let a, r, lx, lz;
      do { // fuera de la huella del perro (en sus coordenadas: girado -.42)
        a = rnd() * Math.PI * 2; r = .12 + Math.pow(rnd(), 1.2) * (cel() ? .95 : 1.3);
        v.set(Math.cos(a) * r * 1.15, 0, Math.sin(a) * r * .8);
        lx = cA * v.x + sA * v.z; lz = -sA * v.x + cA * v.z;
      } while (((lx - .03) / .2) ** 2 + ((lz + .24) / .34) ** 2 < 1);
      e.set((rnd() - .5) * .35, rnd() * Math.PI, (rnd() - .5) * .35); q.setFromEuler(e);
      const t = (1 - r / 1.5) * .55 + .45 + rnd() * .5; sc.set(1 + rnd() * .5, t, 1);
      pasto.setMatrixAt(i, m4.compose(v, q, sc));
      pasto.setColorAt(i, verdes[(rnd() * verdes.length) | 0].clone().multiplyScalar(.9 + rnd() * .2));
    }
    mundo.add(pasto);
    // Flores pequeñas: crema, arena y un rosa suave de la nariz
    const nFlor = poco ? 26 : 60;
    const flores = new T.InstancedMesh(geo.esfB, guarda(new T.MeshLambertMaterial({ color: 0xffffff })), nFlor);
    const tonos = [0xf6ecdf, 0xf6ecdf, 0xe9cf9f, 0xe3a585].map(c => new T.Color(c));
    for (let i = 0; i < nFlor; i++) {
      const a = rnd() * Math.PI * 2, r = .45 + rnd() * (cel() ? .5 : 1.05);
      v.set(Math.cos(a) * r * 1.15, .035 + rnd() * .035, Math.sin(a) * r * .8); sc.set(1, .55, 1).multiplyScalar(.009 + rnd() * .007);
      flores.setMatrixAt(i, m4.compose(v, q.identity(), sc)); flores.setColorAt(i, tonos[(rnd() * tonos.length) | 0]);
    }
    mundo.add(flores);
    const piedraMat = guarda(new T.MeshStandardMaterial({ color: 0xb9ada1, roughness: 1 }));
    [[-.95, .05, .42, .1], [1.05, .04, -.3, .075], [-.6, .03, -.62, .06]].forEach(([x, y, z, s]) => {
      const p = new T.Mesh(guarda(new T.DodecahedronGeometry(s, 1)), piedraMat); p.position.set(x, y, z); p.scale.y = .6; p.rotation.y = x; p.castShadow = p.receiveShadow = true; mundo.add(p);
    });

    // Lo que flota: unas semillas y un poco de polen con la luz (pocos, para no ensuciar)
    const nHoja = poco ? 6 : 12;
    const hojas = new T.InstancedMesh(geo.esfB, guarda(new T.MeshLambertMaterial({ color: 0xffffff })), nHoja);
    const lejos = x => (Math.abs(x - .05) < .5 ? x + (x < .05 ? -.55 : .55) : x); // que no pasen por delante del perro
    const datosHoja = Array.from({ length: nHoja }, () => ({ x: lejos(-.6 + rnd() * 2.6), y: .2 + rnd() * 1.8, z: (rnd() - .5) * 1.6, v: .05 + rnd() * .06, g: rnd() * 6, s: .022 + rnd() * .018 }));
    const ponHoja = (d, i, t) => {
      v.set(d.x + Math.sin(t * .5 + d.g) * .15, d.y, d.z + Math.cos(t * .4 + d.g) * .1);
      e.set(t * .6 + d.g, t * .4 + d.g, 0); q.setFromEuler(e); sc.set(d.s, d.s * .22, d.s * .6);
      hojas.setMatrixAt(i, m4.compose(v, q, sc));
    };
    datosHoja.forEach((d, i) => { hojas.setColorAt(i, [new T.Color(0xc9c59a), new T.Color(0xf3e8d8), new T.Color(0xe2b598)][i % 3]); ponHoja(d, i, 0); });
    mundo.add(hojas);
    const nPolen = poco ? 18 : 36, polenPos = new Float32Array(nPolen * 3);
    for (let i = 0; i < nPolen; i++) polenPos.set([-.8 + rnd() * 2.8, .2 + rnd() * 2, (rnd() - .5) * 1.6], i * 3);
    const polenGeo = guarda(new T.BufferGeometry()); polenGeo.setAttribute('position', new T.BufferAttribute(polenPos, 3));
    const polen = new T.Points(polenGeo, guarda(new T.PointsMaterial({ size: .035, map: radial([[0, 'rgba(255,240,215,1)'], [1, 'rgba(255,240,215,0)']]), transparent: true, depthWrite: false, opacity: .8, color: 0xfff1dc })));
    mundo.add(polen);

    /* ---------- Hotspots 3D: un punto con aro que late ---------- */
    const DIS = {
      ancho: [[-.7, 1.42, .3, 'izq'], [.62, 1.5, -.2, 'der'], [.78, .52, .42, 'der']],
      cel: [[-.58, 1.52, .3, 'der'], [.62, 1.3, -.1, 'der'], [.58, .42, .55, 'der']],
    };
    const puntoMat = () => guarda(new T.MeshStandardMaterial({ color: 0xffffff, emissive: 0xd98561, emissiveIntensity: .45, roughness: .4 }));
    const aroGeo = guarda(new T.TorusGeometry(.085, .0055, 8, 48));
    const hs = spots.map(() => {
      const g = new T.Group(); mundo.add(g);
      const punto = new T.Mesh(guarda(new T.SphereGeometry(.042, 24, 16)), puntoMat()); g.add(punto);
      const aro = new T.Mesh(aroGeo, guarda(new T.MeshBasicMaterial({ color: 0xd98561, transparent: true, opacity: .7, depthWrite: false }))); g.add(aro);
      const halo = new T.Mesh(aroGeo, guarda(new T.MeshBasicMaterial({ color: 0xd98561, transparent: true, opacity: 0, depthWrite: false }))); g.add(halo);
      return { g, punto, aro, halo, base: new T.Vector3(), luz: 0 };
    });
    // ?sin-puntos: escena sin los puntos 3D, para generar la imagen fija de respaldo (media/portada-golden.jpg)
    if (/[?&]sin-puntos\b/.test(location.search)) { hs.forEach(h => { h.g.visible = false; }); hojas.visible = false; }
    function disposicion() {
      const d = cel() ? DIS.cel : DIS.ancho;
      hs.forEach((h, i) => { h.base.set(d[i][0], d[i][1], d[i][2]); spots[i].dataset.lado = d[i][3]; });
    }

    /* ---------- Tema (claro u oscuro): suelo y luz siguen a la página ---------- */
    function tema() {
      const osc = document.documentElement.dataset.tema === 'oscuro';
      sueloMat.map?.dispose();
      sueloMat.map = osc ? radial([[0, 'rgba(70,58,50,1)'], [.42, 'rgba(56,46,42,.85)'], [.72, 'rgba(38,33,35,.35)'], [1, 'rgba(28,24,25,0)']])
        : radial([[0, 'rgba(226,212,190,1)'], [.42, 'rgba(232,221,204,.9)'], [.72, 'rgba(240,234,226,.45)'], [1, 'rgba(244,239,230,0)']]);
      sueloMat.needsUpdate = true;
      if (G) { cielo.intensity = osc ? .45 : .75; sol.intensity = osc ? 2.2 : 3; contra.intensity = osc ? 1.8 : 2.1; escena.environmentIntensity = osc ? .3 : .5; } // el pelo pide un contraluz marcado
      else { cielo.intensity = osc ? .75 : 1.25; sol.intensity = osc ? 1.9 : 2.6; contra.intensity = osc ? 1.2 : .9; }
      escena.fog.color.set(osc ? 0x1a211d : 0xf4efe6); // la niebla es del color de la página: el fondo se desvanece
      R.toneMappingExposure = osc ? .95 : 1.05;
      pinta();
    }
    new MutationObserver(tema).observe(document.documentElement, { attributes: true, attributeFilter: ['data-tema'] });

    /* ---------- Tamaño y cámara ---------- */
    const camBase = new T.Vector3(), mira = new T.Vector3(0, .74, 0);
    let W = 0, H = 0;
    function tam() {
      W = stage.clientWidth; H = stage.clientHeight;
      R.setPixelRatio(Math.min(devicePixelRatio || 1, cel() ? 1.4 : poco ? 1.5 : 1.8));
      R.setSize(W, H, false);
      cam.aspect = W / H;
      if (cel()) { const bajo = innerWidth < 768 && H < 720; cam.fov = 34; camBase.set(0, 1.25, bajo ? 7.2 : innerWidth < 768 ? 6.4 : 5.6); cam.clearViewOffset(); mira.set(0, bajo ? .66 : .82, 0); } // celular bajito: el perro un poco más arriba y más chico
      else {
        cam.fov = 30; camBase.set(0, 1.32, tablet() ? 5.5 : 4.9); mira.set(0, .7, 0);
        cam.setViewOffset(W, H, -W * (tablet() ? .19 : .2), 0, W, H); // el perro a la derecha del texto
      }
      cam.updateProjectionMatrix();
      disposicion(); pinta(); colocaTarjeta();
    }
    new ResizeObserver(tam).observe(stage);

    /* ---------- Cursor: parallax de cámara y mirada del perro ---------- */
    const puntero = { x: 0, y: 0, tx: 0, ty: 0, ultimo: -1e9 };
    stage.addEventListener('pointermove', ev => {
      if (ev.pointerType !== 'mouse') return;
      const r = stage.getBoundingClientRect();
      puntero.tx = cl((ev.clientX - r.left) / r.width * 2 - 1, -1, 1); puntero.ty = cl((ev.clientY - r.top) / r.height * 2 - 1, -1, 1);
      puntero.ultimo = performance.now(); despierta();
    });
    stage.addEventListener('pointerleave', () => { puntero.ultimo = -1e9; });
    aviso3D = () => { emocion = Math.max(emocion, abierta >= 0 || sobre >= 0 ? .9 : 0); despierta(); };

    /* ---------- Animación ---------- */
    let emocion = 0, parpadeo = 0, proxParpadeo = 2.2, postura = 0, proxPostura = 7, giro = { y: 0, x: 0, z: 0 }, orejaV = [0, 0], orejaA = [0, 0], previo = { y: 0, x: 0 };
    let entrada = quieto.matches ? 1 : 0, t0 = performance.now(), ultimo = t0, corriendo = false, visible = true, mirando = 0;
    const objetivo = new T.Vector3(), tmp = new T.Vector3(), proy = new T.Vector3();
    const rayo = new T.Raycaster(), ndc = new T.Vector2(), plano = new T.Plane(new T.Vector3(0, 0, 1), -1.6);
    const ease = k => 1 - Math.pow(1 - k, 3);

    function cuadro(dt, t) {
      tiempo.value = t;
      const k = quieto.matches ? 1 : ease(cl(entrada));
      // Cámara: entra acercándose y bajando; luego parallax con el cursor; al hacer scroll se aleja
      const activo = performance.now() - puntero.ultimo < 4000 && !quieto.matches;
      puntero.x += ((activo ? puntero.tx : 0) - puntero.x) * (1 - Math.exp(-dt * 3));
      puntero.y += ((activo ? puntero.ty : 0) - puntero.y) * (1 - Math.exp(-dt * 3));
      cam.position.set(camBase.x + puntero.x * .32, camBase.y - puntero.y * .14 + (1 - k) * .55 + salida * .5, camBase.z + (1 - k) * 1.6 + salida * 1.2);
      cam.lookAt(mira.x, mira.y + salida * .15, mira.z);
      mundo.rotation.y = puntero.x * .07;
      max.scale.setScalar(.94 + .06 * k);
      sueloMat.opacity = k; sombraMat.opacity = k;

      if (!quieto.matches) {
        // Respiración y cambios de postura pequeños
        const resp = Math.sin(t * 2.1);
        pecho.scale.set(.24 * (1 + resp * .018), .28 * (1 + resp * .022), .23 * (1 + resp * .02));
        cuerpo.position.y = resp * .004;
        if (t > proxPostura) { postura = (Math.random() - .5) * .09; proxPostura = t + 6 + Math.random() * 6; }
        cuerpo.rotation.z += (postura - cuerpo.rotation.z) * (1 - Math.exp(-dt * 1.2));
        // Parpadeo natural cada 2 a 6 s, a veces doble
        if (t > proxParpadeo) { parpadeo = .16; proxParpadeo = t + 2 + Math.random() * 4; if (Math.random() < .2) proxParpadeo = t + .32; }
        parpadeo = Math.max(0, parpadeo - dt);
        const cierre = parpadeo > 0 ? Math.sin((1 - parpadeo / .16) * Math.PI) : 0;
        ojos.forEach(o => o.scale.y = 1 - cierre * .88);
        // A dónde mira: el hotspot activo, el cursor o un vistazo tranquilo alrededor
        const sel = abierta >= 0 ? abierta : sobre;
        let yaw, pitch, roll = 0, hay = false;
        if (sel >= 0) { hs[sel].g.getWorldPosition(objetivo); hay = true; roll = .12; }
        else if (activo) {
          // El punto del mundo bajo el cursor, en un plano frente al perro
          rayo.setFromCamera(ndc.set(puntero.x, -puntero.y), cam);
          hay = !!rayo.ray.intersectPlane(plano, objetivo);
        }
        if (hay) {
          cabeza.getWorldPosition(tmp); max.worldToLocal(objetivo); max.worldToLocal(tmp); objetivo.sub(tmp);
          yaw = Math.atan2(objetivo.x, objetivo.z); pitch = -Math.atan2(objetivo.y, Math.hypot(objetivo.x, objetivo.z));
        } else { yaw = .32 + Math.sin(t * .23) * .3 + Math.sin(t * .61) * .1; pitch = Math.sin(t * .37) * .08 - .04; }
        yaw = cl(yaw, -.85, .85); pitch = cl(pitch, -.35, .4);
        const f = 1 - Math.exp(-dt * 3.2);
        giro.y += (yaw - giro.y) * f; giro.x += (pitch - giro.x) * f; giro.z += (roll * Math.sign(giro.y || 1) - giro.z) * f * .6;
        cabeza.rotation.set(giro.x - .12, giro.y, giro.z);
        cuello.rotation.y = giro.y * .25;
        // Orejas: resorte que reacciona al giro de la cabeza
        const vy = (giro.y - previo.y) / Math.max(dt, 1e-3), vx = (giro.x - previo.x) / Math.max(dt, 1e-3); previo.y = giro.y; previo.x = giro.x;
        orejas.forEach((o, i) => {
          const s = i ? 1 : -1, empuje = -vy * .05 + vx * .03 * s;
          orejaV[i] = cl(orejaV[i] + (-orejaA[i] * 38 - orejaV[i] * 6 + cl(empuje, -.6, .6) * 40) * dt, -6, 6); orejaA[i] = cl(orejaA[i] + orejaV[i] * dt, -.5, .5); // resorte acotado: nunca se dispara
          o.rotation.z = s * .05 + orejaA[i] * .9 + Math.sin(t * 1.7 + i) * .015; o.rotation.x = -giro.x * .5 + orejaA[i] * .4;
        });
        // Cola: se mueve tranquila; más rápido cuando algo le interesa
        emocion = Math.max(0, emocion - dt * .35);
        const vel = 1.3 + emocion * 7, amp = .12 + emocion * .4;
        cola.rotation.y = Math.sin(t * vel * Math.PI) * amp * 1.3; cola.rotation.x = -.1 + Math.sin(t * .8) * .05;
        if (G) { // el golden de pelo: mismas intenciones, con giros pequeños para que el pelo no se abra en el cuello
          const P = G.partes;
          P.cabeza.rotation.set(cl(giro.x + .02, -.2, .24), cl(giro.y * .8, -.5, .5), giro.z * .5);
          P.cabeza.position.y = pivCab + resp * .003;
          P.cuerpo.scale.set(1 + resp * .004, 1 + resp * .003, 1 + resp * .006);
          P.orejaD.rotation.set(-giro.x * .3 + orejaA[1] * .3, 0, .04 + orejaA[1] * .55 + Math.sin(t * 1.7 + 1) * .012);
          P.orejaI.rotation.set(-giro.x * .3 + orejaA[0] * .3, 0, -.04 + orejaA[0] * .55 + Math.sin(t * 1.7) * .012);
          P.cola.rotation.y = Math.sin(t * vel * Math.PI) * amp * .8;
          G.raiz.rotation.z = cuerpo.rotation.z * .4;
          G.tiempo(t);
        }
        // Flotantes
        datosHoja.forEach((d, i) => {
          d.y += d.v * dt; if (d.y > 2.3) { d.y = .15; d.x = lejos(-.6 + Math.random() * 2.6); }
          ponHoja(d, i, t);
        });
        hojas.instanceMatrix.needsUpdate = true;
        polen.rotation.y = t * .02; polen.position.y = Math.sin(t * .3) * .05;
      }
      // Hotspots: flotan, el aro mira a la cámara y late; el activo se ilumina
      const actv = abierta >= 0 ? abierta : sobre;
      hs.forEach((h, i) => {
        const bob = quieto.matches ? 0 : Math.sin(t * 1.1 + i * 2) * .035;
        h.g.position.set(h.base.x, h.base.y + bob, h.base.z);
        h.aro.quaternion.copy(cam.quaternion); h.halo.quaternion.copy(cam.quaternion);
        h.luz += ((i === actv ? 1 : 0) - h.luz) * (1 - Math.exp(-dt * 8));
        h.punto.scale.setScalar(1 + h.luz * .45);
        h.punto.material.emissiveIntensity = .45 + h.luz * 1.6;
        const ciclo = quieto.matches ? .4 : (t * .55 + i * .33) % 1;
        h.halo.scale.setScalar(1 + ciclo * (1.1 + h.luz * .6)); h.halo.material.opacity = (1 - ciclo) * (.35 + h.luz * .4) * k;
        h.aro.scale.setScalar(1 + h.luz * .25); h.aro.material.opacity = (.55 + h.luz * .45) * k;
        // Botón HTML encima del punto
        h.g.getWorldPosition(proy); proy.project(cam);
        colocaBoton(i, (proy.x * .5 + .5) * W, (-proy.y * .5 + .5) * H);
      });
      // La tarjeta se coloca al abrirse y al cambiar el tamaño, no en cada cuadro: así queda quieta para leerla y tocarla
    }

    function pinta() { if (W && visible) { cuadro(0, (performance.now() - t0) / 1000); R.render(escena, cam); } }
    function bucle(ahora) {
      if (!corriendo) return;
      const dt = Math.min((ahora - ultimo) / 1000, .05); ultimo = ahora;
      if (entrada < 1) entrada = Math.min(1, entrada + dt / 1.8);
      if (mezclador && !quieto.matches) mezclador.update(dt);
      cuadro(dt, (ahora - t0) / 1000);
      // Si el equipo no alcanza (más de ~30 ms por cuadro), menos capas de pelo y luego menos resolución
      if (G && entrada >= 1 && dt > 0) {
        medidas.n++; medidas.s += dt;
        if (medidas.n >= 90) {
          const prom = medidas.s / medidas.n; medidas.n = medidas.s = 0;
          if (prom > .03 && capasHoy > 14) { capasHoy = Math.round(capasHoy * .75); G.capas(capasHoy); }
          else if (prom > .03 && R.getPixelRatio() > 1) { R.setPixelRatio(Math.max(1, R.getPixelRatio() - .25)); R.setSize(W, H, false); }
        }
      }
      if (huesoCabeza) { huesoCabeza.rotation.y += giro.y * .6; huesoCabeza.rotation.x += giro.x * .4; } // mira hacia el cursor
      R.render(escena, cam);
      if (huesoCabeza) { huesoCabeza.rotation.y -= giro.y * .6; huesoCabeza.rotation.x -= giro.x * .4; }
      requestAnimationFrame(bucle);
    }
    function despierta() {
      if (quieto.matches) { pinta(); return; }
      if (corriendo || !visible || document.hidden || !hero.classList.contains('h3d-listo')) return;
      corriendo = true; ultimo = performance.now(); requestAnimationFrame(bucle);
    }
    // Solo anima cuando la portada se ve y la pestaña está activa
    new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) { if (REAL) cargaReal(); despierta(); } else corriendo = false; }, { threshold: 0 }).observe(hero);
    document.addEventListener('visibilitychange', () => { if (document.hidden) corriendo = false; else despierta(); });
    quieto.addEventListener?.('change', () => { corriendo = false; entrada = 1; despierta(); });
    addEventListener('scroll', () => { if (quieto.matches) pinta(); }, { passive: true });

    // Si el contexto WebGL se pierde, se queda la foto
    cv.addEventListener('webglcontextlost', ev => { ev.preventDefault(); corriendo = false; sinGL(); });
    addEventListener('pagehide', ev => { if (ev.persisted) return; corriendo = false; desechar.forEach(o => o.dispose?.()); G?.desechar(); pasto.dispose(); flores.dispose(); hojas.dispose(); R.dispose(); });

    tema(); tam(); alScroll();
    if (!REAL) { hero.classList.add('h3d-listo'); despierta(); }
  }
})();
