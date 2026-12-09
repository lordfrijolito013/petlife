/* Planes en 3D: cada plan tiene su propia caja; al abrirla, sus productos salen y quedan flotando, cada uno con su etiqueta.
   Los modelos son ilustrativos (formas simples con los colores de cada producto); la foto real está en la ficha y en el catálogo.
   Si three.js o WebGL no están disponibles, inicio.js deja la escena anterior de fotos y caja en CSS. */
import * as T from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.min.js';

const L = (a, b, k) => a + (b - a) * k, cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const mat = (color, o = {}) => new T.MeshStandardMaterial({ color, roughness: .72, metalness: 0, ...o });
const pieza = (geo, m, p = [0, 0, 0], r = [0, 0, 0], s = [1, 1, 1]) => { const x = new T.Mesh(geo, m); x.position.set(...p); x.rotation.set(...r); x.scale.set(...s); return x; };
const junta = (...h) => { const g = new T.Group(); h.forEach(x => g.add(x)); return g; };

// Caja de esquinas redondeadas (para bultos y sobres)
function redonda(w, h, d, r) {
  const s = new T.Shape(), a = w / 2 - r, b = h / 2 - r, q = Math.min(r, a, b) * .9;
  s.moveTo(-a + q, -b); s.absarc(a - q, -b + q, q, -Math.PI / 2, 0); s.absarc(a - q, b - q, q, 0, Math.PI / 2); s.absarc(-a + q, b - q, q, Math.PI / 2, Math.PI); s.absarc(-a + q, -b + q, q, Math.PI, Math.PI * 1.5);
  const g = new T.ExtrudeGeometry(s, { depth: Math.max(.01, d - 2 * r), bevelEnabled: true, bevelSize: r, bevelThickness: r, bevelSegments: 4, curveSegments: 8 });
  g.center(); return g;
}
// Textura pintada en un lienzo
function lienzo(w, h, pinta) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; pinta(c.getContext('2d'), w, h);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t;
}
const etiqueta = (w, h, pinta, z) => pieza(new T.PlaneGeometry(w, h), new T.MeshStandardMaterial({ map: lienzo(256, Math.round(256 * h / w), pinta), roughness: .8 }), [0, 0, z]);
const torneado = (pts, m, seg = 40) => new T.Mesh(new T.LatheGeometry(pts.map(([x, y]) => new T.Vector2(x, y)), seg), m);

// ---------- Los once productos: formas simples con sus colores ----------
function bulto(franja, bloque) {
  const frente = (g, w, h) => {
    g.fillStyle = '#DAD6BF'; g.fillRect(0, 0, w, h); g.fillStyle = franja; g.fillRect(0, 0, w, h * .13);
    g.fillStyle = '#5A3A1E'; g.beginPath(); g.arc(w * .62, h * .3, w * .27, 0, 7); g.fill();
    g.fillStyle = '#B88648'; for (let i = 0; i < 26; i++) { g.beginPath(); g.arc(w * (.46 + Math.random() * .32), h * (.21 + Math.random() * .18), w * .028, 0, 7); g.fill(); }
    g.fillStyle = bloque; g.fillRect(w * .1, h * .5, w * .8, h * .2);
    g.fillStyle = '#1F3B34'; g.fillRect(w * .1, h * .1, w * .11, h * .78); g.fillRect(w * .28, h * .76, w * .62, h * .035); g.fillRect(w * .28, h * .83, w * .4, h * .035);
  };
  return junta(pieza(redonda(.92, 1.34, .34, .1), mat('#D5D0B8')), etiqueta(.8, 1.2, frente, .172), pieza(new T.BoxGeometry(.9, .07, .05), mat('#C4BEA4'), [0, .7, 0]));
}
const P = {
  'instinct-cachorro': () => bulto('#1E8C8C', '#F0B93A'),
  'instinct-adulto': () => bulto('#7A9A3A', '#8FAE4A'),
  jerky: () => junta(pieza(redonda(.7, .98, .15, .06), mat('#C2202E')), etiqueta(.6, .86, (g, w, h) => {
    g.fillStyle = '#C2202E'; g.fillRect(0, 0, w, h); g.fillStyle = '#FFF4E8'; g.beginPath(); g.ellipse(w / 2, h * .24, w * .4, h * .13, 0, 0, 7); g.fill();
    g.fillStyle = '#8A4B22'; for (let i = 0; i < 4; i++) g.fillRect(w * (.16 + i * .18), h * .5, w * .12, h * .36);
  }, .077), pieza(new T.CylinderGeometry(.045, .045, .16, 16), mat('#2A2220'), [0, .4, 0], [Math.PI / 2, 0, 0])),
  'spray-dental': () => junta(pieza(new T.CylinderGeometry(.15, .15, .6, 28), mat('#F4F6F6', { roughness: .35 }), [0, -.1, 0]), pieza(new T.CylinderGeometry(.153, .153, .32, 28), mat('#17A7B8'), [0, -.12, 0]),
    pieza(new T.CylinderGeometry(.156, .156, .07, 28), mat('#F28C28'), [0, .0, 0]), pieza(new T.CylinderGeometry(.07, .09, .1, 20), mat('#FFFFFF'), [0, .25, 0]),
    pieza(new T.BoxGeometry(.24, .11, .12), mat('#FFFFFF', { roughness: .4 }), [.04, .35, 0]), pieza(new T.CylinderGeometry(.025, .025, .08, 12), mat('#D9DDDD'), [.19, .35, 0], [0, 0, Math.PI / 2])),
  'earth-rated': () => junta(pieza(new T.BoxGeometry(.78, .78, .34), mat('#B8884E')), etiqueta(.7, .7, (g, w, h) => {
    g.fillStyle = '#B8884E'; g.fillRect(0, 0, w, h); g.fillStyle = '#2F7D3B'; g.beginPath(); g.arc(w / 2, h * .46, w * .3, 0, 7); g.fill();
    g.fillStyle = '#F3E9D2'; g.fillRect(w * .2, h * .84, w * .6, h * .05); g.fillStyle = '#5BB8E6'; g.fillRect(w * .1, h * .08, w * .22, h * .1);
  }, .172), pieza(new T.CylinderGeometry(.1, .1, .24, 20), mat('#2F7D3B'), [.5, -.28, .12], [0, 0, Math.PI / 2])),
  tropiclean: () => junta(torneado([[0, -.45], [.2, -.45], [.24, -.4], [.24, .0], [0, .0]], mat('#B0307A', { roughness: .4 })), torneado([[.24, .0], [.24, .12], [.2, .28], [.12, .36], [.12, .4], [0, .4]], mat('#E8BFD8', { roughness: .4 })),
    pieza(new T.CylinderGeometry(.125, .125, .14, 24), mat('#C9CED2', { metalness: .6, roughness: .3 }), [0, .47, 0]), pieza(new T.CylinderGeometry(.243, .243, .2, 28), mat('#FFFFFF'), [0, -.2, 0])),
  kong: () => { // Tres lóbulos apilados, como el juguete que se rellena
    const pts = []; for (let i = 0; i <= 44; i++) { const y = i / 44 * .96; let r = 0; for (const [c, R] of [[.24, .27], [.56, .22], [.82, .15]]) r = Math.max(r, Math.sqrt(Math.max(0, R * R - (y - c) ** 2))); pts.push([Math.max(r, .001), y - .48]); }
    return junta(torneado(pts, mat('#D4202A', { roughness: .45 })));
  },
  cuerda: () => {
    const curva = new T.CatmullRomCurve3([[-.62, -.1, 0], [-.3, .12, .05], [0, -.04, 0], [.3, .12, -.05], [.62, -.1, 0]].map(p => new T.Vector3(...p)));
    const rayas = lienzo(64, 64, (g, w, h) => { g.fillStyle = '#F2A9C4'; g.fillRect(0, 0, w, h); g.strokeStyle = '#FFF4E8'; g.lineWidth = 9; for (let i = -2; i < 6; i++) { g.beginPath(); g.moveTo(i * 16, 0); g.lineTo(i * 16 + 32, h); g.stroke(); } });
    rayas.wrapS = rayas.wrapT = T.RepeatWrapping; rayas.repeat.set(14, 2);
    const m = new T.MeshStandardMaterial({ map: rayas, roughness: .95 }), nudo = x => pieza(new T.SphereGeometry(.12, 20, 14), m, [x, x ? -.06 : -.02, 0], [0, 0, 0], [1, .85, 1]);
    return junta(new T.Mesh(new T.TubeGeometry(curva, 60, .055, 12), m), nudo(-.5), nudo(0), nudo(.5),
      pieza(new T.ConeGeometry(.1, .2, 14), mat('#F2A9C4', { roughness: 1 }), [-.72, -.16, 0], [0, 0, -1.1]), pieza(new T.ConeGeometry(.1, .2, 14), mat('#F2A9C4', { roughness: 1 }), [.72, -.16, 0], [0, 0, 1.1]));
  },
  'slo-bowl': () => {
    const verde = mat('#3FAE49', { roughness: .5 }), claro = mat('#63C768', { roughness: .5 });
    const g = junta(torneado([[0, 0], [.5, 0], [.57, .07], [.52, .22], [.46, .22], [.42, .09], [0, .09]], verde, 48));
    for (const [r, y] of [[.11, .13], [.23, .12], [.34, .11]]) g.add(pieza(new T.TorusGeometry(r, .04, 10, 40), claro, [0, y, 0], [Math.PI / 2, 0, 0]));
    g.rotation.x = 1.0; return junta(g);
  },
  'easy-walk': () => junta(pieza(new T.TorusGeometry(.32, .034, 10, 48), mat('#22201F', { roughness: .9 }), [0, .08, 0], [0, 0, 0], [1, 1.2, 2.2]),
    pieza(new T.TorusGeometry(.27, .034, 10, 48), mat('#8D939B', { roughness: .9 }), [0, -.14, .12], [1.25, 0, 0], [1.25, 1, 2.2]),
    pieza(new T.BoxGeometry(.13, .1, .1), mat('#3A3F45', { roughness: .4 }), [.33, .08, 0]), pieza(new T.TorusGeometry(.06, .014, 8, 20), mat('#C9CED2', { metalness: .8, roughness: .25 }), [0, -.36, .2])),
  collar: () => junta(pieza(new T.TorusGeometry(.3, .042, 10, 48), mat('#2F9E5B', { roughness: .85 }), [0, 0, 0], [1.15, 0, 0], [1, 1, 2.3]),
    pieza(new T.BoxGeometry(.15, .1, .13), mat('#22201F', { roughness: .4 }), [0, -.12, .27], [1.15, 0, 0]), pieza(new T.TorusGeometry(.055, .013, 8, 20), mat('#C9CED2', { metalness: .8, roughness: .25 }), [.2, -.16, .24]))
};
const TALLA = { 'instinct-cachorro': 1.2, 'instinct-adulto': 1.2, jerky: 1, 'spray-dental': .95, 'earth-rated': .95, tropiclean: 1.05, kong: 1, cuerda: 1.05, 'slo-bowl': 1.05, 'easy-walk': 1, collar: .85 };
const NOMBRE = { 'instinct-cachorro': ['Alimento de cachorro', 'Cachorro'], 'instinct-adulto': ['Alimento de adulto', 'Adulto'], jerky: ['Premios de pollo', 'Premios'], 'spray-dental': ['Spray dental', 'Dental'], 'earth-rated': ['Bolsas para paseo', 'Bolsas'],
  tropiclean: ['Shampoo', 'Shampoo'], kong: ['KONG Classic', 'KONG'], cuerda: ['Cuerda con nudos', 'Cuerda'], 'slo-bowl': ['Comedero lento', 'Comedero'], 'easy-walk': ['Arnés', 'Arnés'], collar: ['Collar', 'Collar'] };

// ---------- Las cajas: una distinta por plan ----------
async function logoImg() {
  const txt = await (await fetch('media/logo.svg')).text(), im = new Image();
  im.src = 'data:image/svg+xml,' + encodeURIComponent(txt.replace('<svg ', '<svg width="720" height="240" ')); await im.decode(); return im;
}
function frente(logo, w, h, d) { // logo sobre crema y franja con el nombre del plan
  return lienzo(1024, Math.round(1024 * h / w), (g, W, H) => {
    g.fillStyle = d.cuerpo; g.fillRect(0, 0, W, H);
    const m = W * .07; g.fillStyle = '#F6ECDF'; if (d.panel) { g.beginPath(); g.roundRect(m, m, W - 2 * m, H * .5, 26); g.fill(); } else g.fillRect(0, 0, W, H * .62);
    const lh = H * (d.panel ? .26 : .3), lw = lh * logo.width / logo.height; g.drawImage(logo, (W - lw) / 2, H * (d.panel ? .17 : .16), lw, lh);
    g.fillStyle = d.franja; g.fillRect(0, H * .62, W, H * .38);
    g.fillStyle = d.tinta; g.textAlign = 'center'; g.font = `400 ${Math.round(H * .19)}px Newsreader, Georgia, serif`; g.fillText(d.apodo, W / 2, H * .835);
    g.font = `500 ${Math.round(H * .05)}px "Atkinson Hyperlegible Mono", monospace`; g.fillText(('PLAN ' + d.nombre).toUpperCase().split('').join(' '), W / 2, H * .93);
  });
}
function caja(k, logo, d) {
  const g = new T.Group(), [w, h, p] = d.medidas, e = .045, lado = mat(d.lado), dentro = mat(d.dentro, { side: T.DoubleSide });
  const cara = new T.MeshStandardMaterial({ map: frente(logo, w, h, d), roughness: .8 });
  g.add(pieza(new T.BoxGeometry(w, h, e), [lado, lado, lado, lado, cara, dentro], [0, h / 2, p / 2]), pieza(new T.BoxGeometry(w, h, e), lado, [0, h / 2, -p / 2]),
    pieza(new T.BoxGeometry(e, h, p), lado, [-w / 2, h / 2, 0]), pieza(new T.BoxGeometry(e, h, p), lado, [w / 2, h / 2, 0]), pieza(new T.BoxGeometry(w, e, p), dentro, [0, e / 2, 0]),
    pieza(new T.PlaneGeometry(w - .1, p - .1), mat('#000000', { transparent: true, opacity: .32 }), [0, h * .45, 0], [-Math.PI / 2, 0, 0])); // sombra del interior
  const partes = [];
  if (k === 'compania') { // tapa aparte con listón: se levanta entera
    const tapa = junta(pieza(new T.BoxGeometry(w + .1, .26, p + .1), mat(d.tapa)), pieza(new T.BoxGeometry(.2, .27, p + .12), mat(d.cinta)), pieza(new T.BoxGeometry(w + .12, .27, .2), mat(d.cinta)),
      pieza(new T.TorusGeometry(.16, .045, 8, 24), mat(d.cinta), [-.15, .2, 0], [0, .5, .5], [1, 1, 1.6]), pieza(new T.TorusGeometry(.16, .045, 8, 24), mat(d.cinta), [.15, .2, 0], [0, -.5, -.5], [1, 1, 1.6]));
    tapa.position.set(0, h + .06, 0); g.add(tapa);
    partes.push(a => { const u = Math.min(1, a); tapa.position.set(L(0, -(w / 2 + .62), u), L(h + .06, p * .36, u) + Math.sin(u * Math.PI) * 1.25, L(0, -.1, u)); tapa.rotation.set(0, 0, L(0, 1.18, a)); });
  } else { // dos solapas con bisagra; en la caja-casa cierran en forma de techo
    const techo = k === 'multi' ? .62 : 0, largo = (w / 2) / Math.cos(techo) + (techo ? .08 : 0);
    [-1, 1].forEach(s => {
      const hoja = pieza(new T.BoxGeometry(largo, e, p + (techo ? .12 : 0)), [mat(d.tapa), mat(d.tapa), mat(d.tapa), dentro, mat(d.tapa), mat(d.tapa)], [-s * largo / 2, 0, 0]), b = new T.Group();
      if (!techo) hoja.add(pieza(new T.BoxGeometry(.14, e + .004, p), mat(d.cinta), [-s * (largo / 2 - .07), 0, 0])); // cinta sobre la unión
      b.add(hoja); b.position.set(s * w / 2, h, 0); g.add(b);
      partes.push(a => { b.rotation.z = -s * L(techo, 2.25, cl(a * (s < 0 ? 1.12 : 1), 0, 1.04)); });
    });
    if (techo) { // frontones fijos de la casa
      const tri = new T.Shape(); tri.moveTo(-w / 2, 0); tri.lineTo(w / 2, 0); tri.lineTo(0, Math.tan(techo) * w / 2); tri.closePath();
      const fg = new T.ShapeGeometry(tri); g.add(pieza(fg, mat('#F6ECDF', { side: T.DoubleSide }), [0, h, p / 2]), pieza(fg, mat(d.lado, { side: T.DoubleSide }), [0, h, -p / 2]));
    }
  }
  return { g, alto: h, abre: a => partes.forEach(f => f(a)) };
}
const DISENO = {
  esencial: { medidas: [2.1, 1.12, 1.5], cuerpo: '#F6ECDF', franja: '#E9D6B0', tinta: '#6B5536', lado: '#D9C6AE', dentro: '#B79F84', tapa: '#FFF8EE', cinta: '#E9D6B0' },
  compania: { medidas: [2.15, 1.42, 1.5], cuerpo: '#263C32', franja: '#F0B59A', tinta: '#263C32', lado: '#1F3229', dentro: '#16241D', tapa: '#2F4A3D', cinta: '#F0B59A', panel: true },
  multi: { medidas: [2.5, 1.05, 1.5], cuerpo: '#8E4A2C', franja: '#F4D7C2', tinta: '#8E4A2C', lado: '#7A3F25', dentro: '#5E2F1B', tapa: '#F4D7C2', cinta: '#F4D7C2', panel: true }
};

// ---------- Una escena por plan ----------
function escena(s, logo, o) {
  const esc = s.el.querySelector('.pl-esc'), cv = document.createElement('canvas'); cv.className = 'pl-3d'; cv.setAttribute('aria-hidden', 'true');
  const ren = new T.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, powerPreference: 'low-power' });
  ren.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
  const mundo = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 60); cam.position.set(0, 1.5, 9.6); cam.lookAt(0, .05, 0);
  const foco = new T.DirectionalLight('#FFF6EA', 2.6); foco.position.set(-3, 6, 5);
  const contra = new T.DirectionalLight(s.plan.luz, 1.1); contra.position.set(4, 2, -4);
  const brillo = new T.PointLight('#FFF4E8', 0, 3.2, 1.6);
  mundo.add(new T.HemisphereLight('#FFFFFF', s.plan.fondo, 1.5), foco, contra, brillo);
  const d = { ...DISENO[s.plan.k], apodo: s.apodo, nombre: s.nombre }, bx = caja(s.plan.k, logo, d), POR_PISO = .74;
  let SUELO = -2;
  const giro = new T.Group(); giro.add(bx.g); mundo.add(giro);
  const sombra = pieza(new T.PlaneGeometry(4.6, 3), new T.MeshBasicMaterial({ transparent: true, depthWrite: false, opacity: .5, map: lienzo(128, 128, (g, w, h) => { const r = g.createRadialGradient(w / 2, h / 2, 0, w / 2, h / 2, w / 2); r.addColorStop(0, 'rgba(0,0,0,.6)'); r.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = r; g.fillRect(0, 0, w, h); }) }), [0, 0, 0], [-Math.PI / 2, 0, 0]);
  mundo.add(sombra);

  // Productos: cada uno se centra y se escala a su talla; guarda sus materiales para iluminarlos
  const ORDEN = ['jerky', 'earth-rated', 'kong', 'spray-dental', 'tropiclean', 'slo-bowl', 'easy-walk', 'instinct-cachorro', 'cuerda', 'collar', 'instinct-adulto']; // lo alto, al fondo
  s.productos = [...s.productos].sort((u, w) => ORDEN.indexOf(u.id) - ORDEN.indexOf(w.id));
  const prods = s.productos.map((p, i) => {
    const m = P[p.id](), caja3 = new T.Box3().setFromObject(m), c = caja3.getCenter(new T.Vector3()), t = caja3.getSize(new T.Vector3());
    m.position.sub(c); const g = new T.Group(); g.add(m); g.userData.id = p.id;
    const esc0 = TALLA[p.id] / Math.max(t.x, t.y, t.z), mats = [];
    g.traverse(x => { if (x.isMesh) (Array.isArray(x.material) ? x.material : [x.material]).forEach(mm => { if (mm.map) { mm.emissive.set('#FFFFFF'); mm.emissiveMap = mm.map; } else mm.emissive.copy(mm.color); mm.emissiveIntensity = 0; mats.push(mm); }); });
    g.visible = false; mundo.add(g);
    return { id: p.id, g, esc0, mats, k: 0, v: 0, luz: 0, fase: i * 1.7, giro: (i % 2 ? -1 : 1) * (.25 + (i % 3) * .08), lugar: new T.Vector3(), talla: 1 };
  });
  // Etiquetas HTML con su línea hasta el producto
  const capa = document.createElement('div'); capa.className = 'pl-ets';
  capa.innerHTML = `<svg aria-hidden="true">${prods.map(() => '<line/>').join('')}</svg><p class="pl-toca">Toca un producto para ver qué es</p>` + prods.map((p, i) => `<button class="pl-et" type="button" data-id="${p.id}" aria-label="${s.productos[i].marca} ${s.productos[i].nombre}, ver detalle"><span class="l">${NOMBRE[p.id][0]}</span><span class="c">${NOMBRE[p.id][1]}</span></button>`).join('');
  const boton = document.createElement('button'); boton.className = 'pl-abre3d'; boton.type = 'button'; boton.innerHTML = '<span class="l">Abrir la caja</span><span class="c">Abrir</span>';
  esc.append(cv, capa, boton); esc.classList.add('con-3d');
  const lineas = [...capa.querySelectorAll('line')], ets = [...capa.querySelectorAll('.pl-et')];

  let limpio = false, W = 0, H = 0, abierta = false, a = 0, va = 0, visto = false, raf = 0, antes = 0, sobre = null, elegido = null, yaw = 0, vyaw = 0, toma = null, mx = 0, my = 0, tx = 0, ty = 0, gira = 0;
  const v3 = new T.Vector3(), rayo = new T.Raycaster(), punto = new T.Vector2();
  const aPantalla = p => { v3.copy(p).project(cam); return [(v3.x * .5 + .5) * W, (-v3.y * .5 + .5) * H]; };

  function medir() {
    W = esc.clientWidth; H = esc.clientHeight; if (!W || !H) return;
    ren.setSize(W, H, false); cam.aspect = W / H; cam.updateProjectionMatrix();
    // En escenas altas la cámara se aleja para que quepan la caja y sus productos; el piso baja con ella
    const angosta = W < 620, z = 9.6 * Math.max(1, (angosta ? .9 : 1.25) / cam.aspect); cam.position.set(0, z * .156, z); cam.lookAt(0, .05, 0);
    const hh = Math.tan(cam.fov * Math.PI / 360) * z, hw = hh * cam.aspect, n = prods.length, arriba = parseFloat(getComputedStyle(esc).getPropertyValue('--arriba')) || 8;
    SUELO = -hh * POR_PISO; giro.position.y = SUELO; sombra.position.y = SUELO + .01;
    const ec = angosta ? .72 : 1; giro.scale.setScalar(ec); sombra.scale.setScalar(ec);
    // En celular, con muchos productos, no caben todas las etiquetas: solo se ve la del que tocas y los productos usan todo el ancho
    limpio = angosta && n > 4; esc.classList.toggle('et-limpias', limpio);
    // Sitios donde flotan: filas sobre la caja, dejando las orillas para las etiquetas; en celular, la fila de arriba queda bajo el menú
    const xr = hw * (limpio ? .64 : angosta ? .5 : .56), base = SUELO + bx.alto * ec + (angosta ? .75 : .7), tope = limpio ? hh * (1 - 2 * arriba / H) - .55 : hh * .7;
    const cols = n <= 2 ? n : limpio ? 4 : angosta ? 3 : Math.max(2, Math.min(4, Math.floor(2 * xr / 1.15) + 1));
    // Filas en panal (4, 3, 4…) para que los de atrás asomen entre los de adelante
    const fila = []; for (let q = n, f = 0; q > 0; f++) { const c = Math.min(q, angosta || n <= 2 ? cols : cols - f % 2); fila.push(c); q -= c; }
    const filas = fila.length, salto = filas > 1 ? Math.min(1.0, (tope - base) / (filas - 1)) : 0, paso = cols > 1 ? 2 * xr / (cols - 1) : 0, talla = Math.min(.92, n <= 2 ? 1.25 : paso / 1.32, filas > 1 ? salto / .9 : 1.2);
    let i = 0; fila.forEach((c, f) => { for (let j = 0; j < c; j++, i++) { const p = prods[i];
      p.lugar.set(c > 1 ? (j - (c - 1) / 2) * (n <= 2 ? xr * 1.04 : paso) : 0, base + f * salto + (n <= 2 ? .45 : 0), -f * .4 + .5); p.talla = talla * (n <= 2 ? 1.3 : 1); } });
    // Etiquetas: una columna por lado, ordenadas por altura y sin encimarse
    const alto = (ets[0]?.offsetHeight || 24) + 6;
    [-1, 1].forEach(lado => {
      const mios = prods.map((p, i) => ({ p, i, xy: aPantalla(p.lugar) })).filter(o => (o.p.lugar.x === 0 ? (o.i % 2 ? 1 : -1) : Math.sign(o.p.lugar.x)) === lado).sort((u, w) => u.xy[1] - w.xy[1]);
      let y = -1e9; mios.forEach(o => { y = Math.max(o.xy[1] - alto / 2, y + alto); o.y = y; });
      const sobra = mios.length ? Math.max(0, mios[mios.length - 1].y + alto - (H - 96)) : 0;
      mios.forEach(o => { const el = ets[o.i], yy = Math.max(arriba + 6, o.y - sobra); el.dataset.lado = lado; el._y = yy + (alto - 6) / 2;
        el.style.transform = `translate(${lado < 0 ? (angosta ? 6 : W * .035) : W - el.offsetWidth - (angosta ? 6 : W * .035)}px,${yy.toFixed(1)}px)`;
        el._x = lado < 0 ? (angosta ? 6 : W * .035) + el.offsetWidth : W - el.offsetWidth - (angosta ? 6 : W * .035); });
    });
    pinta(performance.now(), 0);
  }

  function pinta(t, dt) {
    if (!W) return;
    // Resortes: apertura (con un poco de rebote), cursor y giro de la caja
    if (o.reduce) { a = +abierta; va = 0; } else for (let r = dt; r > 0; r -= 1 / 240) {
      const w = 2 * Math.PI / .62; va += (w * w * (+abierta - a) - 2 * .82 * w * va) / 240; a += va / 240;
      mx += (tx - mx) * .03; my += (ty - my) * .03;
      if (!toma) { const w2 = 2 * Math.PI / .6; vyaw += (w2 * w2 * -yaw - 2 * .7 * w2 * vyaw) / 240; yaw += vyaw / 240; }
    }
    bx.abre(cl(a, 0, 1.06));
    giro.rotation.y = -.42 + yaw + mx * .28 + gira * .6; giro.rotation.x = my * .08;
    const seg = t / 1000, centro = v3.set(0, SUELO + bx.alto * giro.scale.x * .55, 0).clone(), n = prods.length;
    let mueve = Math.abs(va) > .001 || Math.abs(+abierta - a) > .001 || Math.abs(vyaw) > .001 || Math.abs(yaw) > .001 || !!toma || Math.abs(tx - mx) + Math.abs(ty - my) > .002;
    prods.forEach((p, i) => {
      const k = cl((a * (1 + n * .05) - i * .05), 0, 1.08), kk = k * k * (3 - 2 * Math.min(k, 1)), activo = sobre === p.id || elegido === p.id;
      p.luz += ((activo ? 1 : 0) - p.luz) * (o.reduce ? 1 : .16); if (Math.abs((activo ? 1 : 0) - p.luz) > .01) mueve = true;
      p.g.visible = k > .01;
      // Sale recto hacia arriba de la caja y luego se abre hacia su sitio
      const u = Math.min(1, kk), arriba = SUELO + bx.alto * giro.scale.x + .7;
      p.g.position.set(L(0, p.lugar.x, u * u), L(L(centro.y, arriba, u), L(arriba, p.lugar.y, u), u) + (o.reduce ? 0 : Math.sin(seg * .9 + p.fase) * .05 * u), L(0, p.lugar.z, u) + p.luz * .35);
      p.g.scale.setScalar(p.esc0 * p.talla * L(.25, 1, Math.min(1.05, kk)) * (1 + p.luz * .14));
      p.g.rotation.set(o.reduce ? 0 : Math.sin(seg * .6 + p.fase) * .08, (o.reduce ? 0 : Math.sin(seg * .45 + p.fase) * .35) + p.giro * (1 - p.luz) + (1 - u) * 2, 0);
      p.mats.forEach(m => { m.emissiveIntensity = p.luz * (m.map ? .28 : .42); });
      const [x, y] = aPantalla(p.g.position), el = ets[i], ln = lineas[i], ve = cl((k - .75) * 4) * (limpio ? p.luz : 1);
      el.style.opacity = ve.toFixed(2); el.style.visibility = ve > .05 ? 'visible' : 'hidden'; ln.style.opacity = (ve * (activo ? 1 : .55)).toFixed(2);
      ln.setAttribute('x1', el._x || 0); ln.setAttribute('y1', el._y || 0); ln.setAttribute('x2', x.toFixed(1)); ln.setAttribute('y2', y.toFixed(1)); p.xy = [x, y];
    });
    const lit = prods.find(p => p.luz > .02); brillo.intensity = lit ? lit.luz * 9 : 0; if (lit) brillo.position.copy(lit.g.position).add(v3.set(0, .2, 1.1));
    ren.render(mundo, cam);
    return mueve || (abierta && !o.reduce && n > 0);
  }
  function cuadro(t) { raf = 0; const dt = Math.min((t - antes) / 1000, .05); antes = t; if (pinta(t, dt) && visto && !document.hidden) raf = requestAnimationFrame(cuadro); }
  const anda = () => { if (!raf && visto) { antes = performance.now(); raf = requestAnimationFrame(cuadro); } };

  // Ratón y dedo: iluminar, elegir, abrir y girar la caja
  function toca(e) {
    const b = cv.getBoundingClientRect(); punto.set((e.clientX - b.left) / b.width * 2 - 1, -((e.clientY - b.top) / b.height) * 2 + 1); rayo.setFromCamera(punto, cam);
    const hit = rayo.intersectObjects([...prods.filter(p => p.g.visible).map(p => p.g), bx.g], true)[0]; if (!hit) return null;
    let x = hit.object; while (x && !x.userData.id && x !== bx.g) x = x.parent;
    return x === bx.g ? 'caja' : x?.userData.id || null;
  }
  const ilumina = id => { if (id === sobre) return; if (sobre) o.luz(s.el, sobre, false); sobre = id; if (id) o.luz(s.el, id, true); cv.style.cursor = id ? 'pointer' : ''; anda(); };
  cv.addEventListener('pointermove', e => {
    if (toma) { const dx = e.clientX - toma.x; if (Math.abs(dx) > 5) toma.movio = true; if (toma.movio) { yaw = toma.y0 + dx * .008; toma.h.push([e.clientX, e.timeStamp]); if (toma.h.length > 5) toma.h.shift(); anda(); } return; }
    if (e.pointerType !== 'mouse') return;
    const b = cv.getBoundingClientRect(); tx = cl((e.clientX - b.left) / b.width - .5, -.5, .5); ty = cl((e.clientY - b.top) / b.height - .5, -.5, .5);
    const que = toca(e); ilumina(que && que !== 'caja' ? que : null); if (que === 'caja') cv.style.cursor = 'grab'; anda();
  });
  cv.addEventListener('pointerleave', () => { tx = ty = 0; ilumina(null); });
  cv.addEventListener('pointerdown', e => { // con mouse, la caja se toma para girarla; el resto de la escena sigue arrastrando el carrusel
    if (e.pointerType !== 'mouse' || e.button !== 0 || toca(e) !== 'caja') return;
    e.stopPropagation(); toma = { x: e.clientX, y0: yaw, h: [[e.clientX, e.timeStamp]], movio: false }; vyaw = 0; cv.setPointerCapture(e.pointerId); cv.style.cursor = 'grabbing';
  });
  const suelta = () => { if (!toma) return; const h = toma.h, dt = h[h.length - 1][1] - h[0][1]; vyaw = toma.movio && dt > 0 ? (h[h.length - 1][0] - h[0][0]) / dt * 8 : 0; cv._giro = toma.movio ? performance.now() : 0; toma = null; cv.style.cursor = ''; anda(); };
  cv.addEventListener('pointerup', suelta); cv.addEventListener('pointercancel', suelta);
  cv.addEventListener('click', e => { if (performance.now() - (cv._giro || 0) < 80) return; const que = toca(e); if (que === 'caja') o.abrir(s.el); else o.elegir(s.el, que); });

  new ResizeObserver(medir).observe(esc);
  new IntersectionObserver(([x]) => { visto = x.isIntersecting; if (visto) anda(); }, { threshold: .05 }).observe(esc);
  document.addEventListener('visibilitychange', anda);
  medir();
  return {
    abrir(si) { abierta = si; const largo = !si ? 'Abrir la caja' : prods.length ? `Cerrar la caja · ${prods.length} productos` : 'Cerrar la caja · todavía vacía'; boton.innerHTML = `<span class="l">${largo}</span><span class="c">${si ? 'Cerrar' : 'Abrir'}</span>`; boton.setAttribute('aria-label', largo); boton.setAttribute('aria-pressed', String(si)); if (o.reduce) pinta(performance.now(), 0); anda(); },
    elige(id) { elegido = id; if (o.reduce) pinta(performance.now(), 0); anda(); },
    luz(id, si) { sobre = si ? id : sobre === id ? null : sobre; if (o.reduce) pinta(performance.now(), 0); anda(); },
    gira(d) { gira = d; anda(); },
    pos: id => prods.find(p => p.id === id)?.xy, cuenta: () => ren.info.render.triangles, abierta: () => abierta
  };
}

export async function monta(slides, o) {
  const prueba = document.createElement('canvas'); if (!(prueba.getContext('webgl2') || prueba.getContext('webgl'))) throw new Error('sin WebGL');
  await Promise.all([document.fonts.load('400 64px Newsreader'), document.fonts.load('500 20px "Atkinson Hyperlegible Mono"')]).catch(() => {});
  const logo = await logoImg();
  slides.forEach(s => { s.el._3d = escena(s, logo, o); });
}
