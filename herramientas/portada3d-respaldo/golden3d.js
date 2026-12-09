// Golden retriever realista para la portada (three.js 0.170).
// El modelo (media/golden.glb) lo genera herramientas/golden/gen_golden.mjs: anatomía con campos de distancia,
// y en cada vértice el color del pelaje, el largo del pelo, hacia dónde se peina y la oclusión ambiental.
// Aquí se le pone el pelo por capas (shell fur): cada parte se dibuja N veces con instancias, desplazada
// hacia fuera; las hebras salen de una textura celular y las puntas largas se juntan en mechones.
// Partes con pivote para animar: cuerpo, cabeza (con orejas, nariz y ojos), orejaD, orejaI y cola.
import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';
import { MeshoptDecoder } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/libs/meshopt_decoder.module.js';
import { RoomEnvironment } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/environments/RoomEnvironment.js';

function texturaHebras(T, n = 512, celdas = 64) {
  const d = new Uint8Array(n * n * 4), s = n / celdas;
  const h = (x, y, k) => { const v = Math.sin(x * 127.1 + y * 311.7 + k * 74.7) * 43758.5453; return v - Math.floor(v); };
  for (let y = 0; y < n; y++) for (let x = 0; x < n; x++) {
    const cx = Math.floor(x / s), cy = Math.floor(y / s);
    let mejor = 9, id = 0, vx = 0, vy = 0;
    for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) {
      const gx = cx + i, gy = cy + j, wx = (gx + celdas) % celdas, wy = (gy + celdas) % celdas;
      const px = gx + .15 + .7 * h(wx, wy, 1), py = gy + .15 + .7 * h(wx, wy, 2);
      const dx = px - (x + .5) / s, dy = py - (y + .5) / s, dd = Math.hypot(dx, dy);
      if (dd < mejor) { mejor = dd; id = h(wx, wy, 3); vx = dx; vy = dy; }
    }
    const o = (y * n + x) * 4;
    d[o] = Math.min(255, mejor * 255); d[o + 1] = id * 255;
    d[o + 2] = Math.max(0, Math.min(255, (vx * .5 + .5) * 255)); d[o + 3] = Math.max(0, Math.min(255, (vy * .5 + .5) * 255));
  }
  const t = new T.DataTexture(d, n, n, T.RGBAFormat);
  t.wrapS = t.wrapT = T.RepeatWrapping; t.magFilter = T.LinearFilter; t.minFilter = T.LinearMipmapLinearFilter;
  t.generateMipmaps = true; t.anisotropy = 4; t.needsUpdate = true;
  return t;
}

// Material del pelo: MeshPhysical (luz, sombras y entorno de three) con el desplazamiento y la máscara de hebras inyectados.
function materialPelo(T, hebras, o = {}) {
  const u = {
    uCapas: { value: o.capas || 48 }, uHebras: { value: hebras }, uDensidad: { value: o.densidad || 4.6 },
    uLargo: { value: o.largo || 1 }, uTiempo: { value: 0 }, uGravedad: { value: new T.Vector3(0, -1, 0) },
    uMechon: { value: o.mechon ?? .6 }, uViento: { value: o.viento ?? 1 },
  };
  const m = new T.MeshPhysicalMaterial({
    vertexColors: true, roughness: .82, metalness: 0, specularIntensity: .35,
    sheen: .3, sheenRoughness: .55, sheenColor: new T.Color(0xd8a868),
    transparent: false,
  });
  m.userData.u = u;
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, u);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>
attribute float _largo; attribute vec3 _peine; attribute float _ao;
uniform float uCapas, uLargo, uTiempo, uViento; uniform vec3 uGravedad;
varying float vT, vAo, vL; varying vec3 vRest, vRestN;`)
      .replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
float tCapa = (float(gl_InstanceID) + 1.0) / uCapas;
objectNormal = normalize(objectNormal + _peine * (.25 + .5 * tCapa));`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
{
  float L = _largo * uLargo, t = tCapa;
  float ola = sin(uTiempo * 1.7 + position.x * 13. + position.y * 9. + position.z * 7.) * .5 + .5;
  vec3 g = normalize(uGravedad + _peine * .001);
  transformed += normal * L * t * .62 + _peine * L * t * t * .5 + g * L * t * t * .18
              + _peine * L * t * t * .12 * ola * uViento;
  vT = t; vAo = _ao; vRest = position; vRestN = normal; vL = L;
}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
uniform sampler2D uHebras; uniform float uDensidad, uMechon;
varying float vT, vAo, vL; varying vec3 vRest, vRestN;`)
      .replace('#include <color_fragment>', `#include <color_fragment>
{
  vec3 an = abs(vRestN);
  float corto = 1. - smoothstep(.012, .045, vL);                 // pelo corto: hebras más finas y tupidas
  vec2 uv = (an.x > an.y && an.x > an.z ? vRest.yz : an.y > an.z ? vRest.xz + 3.7 : vRest.xy + 7.1) * uDensidad * mix(1., 1.7, corto);
  vec4 cl = texture2D(uHebras, uv * .19 + .37);
  uv += (cl.ba * 2. - 1.) / 64. / .19 * vT * uMechon * (1. - corto);   // las puntas largas se juntan en mechones
  vec4 h = texture2D(uHebras, uv);
  float alto = mix(.55, 1., h.g) * mix(.85, 1., cl.g);
  float r = mix(.6, .78, corto) * pow(max(0., 1. - vT / alto), .7);
  float a = vT < mix(.035, .2, corto) ? 1. : smoothstep(r + .07, r - .07, h.r);
  float ndv = abs(dot(normalize(vNormal), normalize(vViewPosition)));   // de canto, las capas altas se aclaran
  a *= mix(1., smoothstep(.04, .5, ndv), smoothstep(.15, .7, vT));
  float estira = max(length(dFdx(vViewPosition)) / max(length(dFdx(vRest)), 1e-7), length(dFdy(vViewPosition)) / max(length(dFdy(vRest)), 1e-7));   // capa muy inclinada: la hebra se estira y se vería lisa
  a *= smoothstep(3.2, 1.8, estira);
  float dR = max(length(dFdx(vRest)), length(dFdy(vRest)));
  float pend = max(abs(dFdx(vL)), abs(dFdy(vL))) / max(dR, 1e-7) * vT;   // el largo cambia muy rápido: capa empinada
  a *= smoothstep(2.4, 1.2, pend);
  // descarte con ruido: transparencia que no depende de alphaToCoverage (no todos los GPU lo aplican)
  float azar = fract(sin(dot(gl_FragCoord.xy + vT * 37.1, vec2(12.9898, 78.233))) * 43758.5453);
  if (a < max(.02, azar * .98)) discard;
  diffuseColor.a = 1.;
  float raiz = mix(mix(.26, .55, corto), mix(1.06, .96, corto), pow(vT, .6));      // raíz oscura, punta clara
  diffuseColor.rgb *= raiz * mix(.88, 1.1, h.g) * mix(.93, 1.05, cl.g) * mix(.5, 1., vAo);
}`);
  };
  m.customProgramCacheKey = () => 'pelo';
  return m;
}


function texturaOjo(T) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d');
  // Esfera con el polo +Y al frente: arriba del lienzo la pupila, luego el iris café con fibras y casi nada de blanco
  const g = x.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#050302'); g.addColorStop(.085, '#070403'); g.addColorStop(.1, '#3a1d0c'); g.addColorStop(.18, '#62361a');
  g.addColorStop(.26, '#2a1508'); g.addColorStop(.3, '#140c08'); g.addColorStop(.4, '#4a3426'); g.addColorStop(1, '#3a281c');
  x.fillStyle = g; x.fillRect(0, 0, 512, 256);
  let s = 3; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 900; i++) { const u = r() * 512, v = 24 + r() * 40; x.strokeStyle = `rgba(${r() < .5 ? '120,70,30' : '20,10,4'},${.15 + r() * .25})`; x.lineWidth = .6 + r(); x.beginPath(); x.moveTo(u, v); x.lineTo(u + (r() - .5) * 3, v + 4 + r() * 8); x.stroke(); }
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t;
}
function texturaTrufa(T) {
  const n = 256, c = document.createElement('canvas'); c.width = c.height = n; const x = c.getContext('2d'), d = x.createImageData(n, n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { // la piel de la trufa: celdas pequeñas
    const k = 18, cx = i / n * k, cy = j / n * k; let a = 9, b = 9;
    for (let v = -1; v <= 1; v++) for (let w = -1; w <= 1; w++) { const gx = Math.floor(cx) + w, gy = Math.floor(cy) + v, h = Math.sin(((gx + k) % k) * 12.9 + ((gy + k) % k) * 78.2) * 43758.5; const px = gx + (h - Math.floor(h)), py = gy + ((h * 7.3) - Math.floor(h * 7.3)); const dd = Math.hypot(px - cx, py - cy); if (dd < a) { b = a; a = dd; } else if (dd < b) b = dd; }
    const o = (j * n + i) * 4, val = Math.min(1, (b - a) * 3.2) * 255; d.data[o] = d.data[o + 1] = d.data[o + 2] = val; d.data[o + 3] = 255; }
  x.putImageData(d, 0, 0); const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(3, 3); return t;
}

// La malla viene cuantizada (la escala vive en su nodo). El pelo se desplaza en metros, así que se pasa a flotantes
// y el nodo de la malla queda en el pivote de su parte.
function aFlotantes(T, o) {
  o.updateMatrix(); const M = o.matrix, geo = o.geometry, nm = new T.Matrix3().getNormalMatrix(M), v = new T.Vector3();
  const p = geo.attributes.position, n = geo.attributes.normal, P = new Float32Array(p.count * 3), N = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i).applyMatrix4(M).toArray(P, i * 3); v.fromBufferAttribute(n, i).applyMatrix3(nm).normalize().toArray(N, i * 3); }
  geo.setAttribute('position', new T.BufferAttribute(P, 3)); geo.setAttribute('normal', new T.BufferAttribute(N, 3));
  const c = geo.attributes.color; // el generador escribe el color en sRGB; la luz trabaja en lineal
  if (c) { const F = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) for (let k = 0; k < 3; k++) F[i * 3 + k] = Math.pow(c.getComponent(i, k), 2.2); geo.setAttribute('color', new T.BufferAttribute(F, 3)); }
  geo.computeBoundingSphere();
  o.position.set(0, 0, 0); o.quaternion.identity(); o.scale.set(1, 1, 1); o.updateMatrix();
}

// Luz de entorno suave (un cuarto neutro, sin archivos): da el relleno y el brillo de ojos y trufa
export function entorno(T, R) { const pm = new T.PMREMGenerator(R), t = pm.fromScene(new RoomEnvironment(), .04).texture; pm.dispose(); return t; }

export async function cargarGolden(T, url, o = {}) {
  const capas = o.capas || 48, g = await new GLTFLoader().setMeshoptDecoder(MeshoptDecoder).loadAsync(url);
  const raiz = g.scene, partes = {}, hebras = texturaHebras(T), materiales = [], capasM = [], desechar = [hebras];
  raiz.traverse(x => { if (/^(cuerpo|cabeza|orejaD|orejaI|cola|nariz)$/.test(x.name)) partes[x.name] = x; });
  const mallas = []; raiz.traverse(x => { if (x.isMesh) mallas.push(x); });
  for (const m of mallas) {
    aFlotantes(T, m); desechar.push(m.geometry);
    m.castShadow = true; m.receiveShadow = true;
    if (m.name.startsWith('nariz')) {
      const b = texturaTrufa(T); desechar.push(b);
      m.material = new T.MeshPhysicalMaterial({ color: 0x1c1512, roughness: .42, bumpMap: b, bumpScale: 1.2, clearcoat: .35, clearcoatRoughness: .3 });
    } else {
      // Piel debajo del pelo: oscura como las raíces; casi no se ve, pero da la sombra
      const geoPelo = m.geometry; m.geometry = geoPelo.clone(); desechar.push(m.geometry);
      const c = m.geometry.attributes.color, ao = m.geometry.attributes._ao;
      for (let i = 0; i < c.count; i++) { const a = ao.getX(i) * .3; c.setXYZ(i, c.getX(i) * a, c.getY(i) * a, c.getZ(i) * a); }
      m.material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .9 });
      const mp = materialPelo(T, hebras, { capas, densidad: o.densidad });
      const im = new T.InstancedMesh(geoPelo, mp, capas);
      im.frustumCulled = false; im.castShadow = false; im.receiveShadow = true; m.add(im);
      materiales.push(mp); capasM.push(im);
    }
    desechar.push(m.material);
  }
  // Ojos: café oscuro con córnea brillante, metidos en su cuenca
  const tOjo = texturaOjo(T), ojoMat = new T.MeshPhysicalMaterial({ map: tOjo, roughness: .3, clearcoat: 1, clearcoatRoughness: .02, ior: 1.376 }), ojoGeo = new T.SphereGeometry(.0215, 48, 24);
  desechar.push(tOjo, ojoMat, ojoGeo);
  const cab = partes.cabeza, piv = cab.position.clone(), ojos = [];
  for (const s of [-1, 1]) {
    const ojo = new T.Mesh(ojoGeo, ojoMat); ojo.position.set(s * .064, 1.09, .213).sub(piv);
    ojo.rotation.order = 'YXZ'; ojo.rotation.set(Math.PI / 2 - .1, s * .26, 0); cab.add(ojo); ojos.push(ojo);
  }
  // Orejas y nariz se mueven con la cabeza
  for (const k of ['orejaD', 'orejaI', 'nariz']) cab.attach(partes[k]);
  return {
    raiz, partes, ojos, materiales,
    capas(n) { n = Math.min(capas, Math.max(4, Math.round(n))); capasM.forEach(im => { im.count = n; }); materiales.forEach(m => { m.userData.u.uCapas.value = n; }); },
    tiempo(t) { materiales.forEach(m => { m.userData.u.uTiempo.value = t; }); },
    desechar() { desechar.forEach(x => x.dispose?.()); capasM.forEach(im => im.dispose()); },
  };
}
