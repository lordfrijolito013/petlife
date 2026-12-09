// Golden retriever sentado, modelado con campos de distancia (SDF) y convertido a malla con "surface nets".
// Partes que se animan por separado: cuerpo, cabeza, orejas, cola. Más nariz (sin pelo).
// Cada vértice lleva: color de su pelaje, largo del pelo, hacia dónde se peina y oclusión ambiental.
// Salida: un .glb comprimido (meshopt + cuantización) que lee portada.js.
import fs from 'node:fs';
import { Document, NodeIO } from '@gltf-transform/core';
import { EXTMeshoptCompression, KHRMeshQuantization } from '@gltf-transform/extensions';
import { reorder, quantize, weld, simplifyPrimitive } from '@gltf-transform/functions';
import { MeshoptEncoder, MeshoptSimplifier } from 'meshoptimizer';

const V = (x = 0, y = 0, z = 0) => [x, y, z];
const add = (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const mul = (a, s) => [a[0] * s, a[1] * s, a[2] * s];
const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const len = a => Math.hypot(a[0], a[1], a[2]);
const norm = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const mix = (a, b, t) => a + (b - a) * t;
const mixv = (a, b, t) => a.map((v, i) => mix(v, b[i], t));
const sstep = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

function ell(p, c, r) { const q = [(p[0] - c[0]) / r[0], (p[1] - c[1]) / r[1], (p[2] - c[2]) / r[2]]; const k0 = len(q), k1 = len([q[0] / r[0], q[1] / r[1], q[2] / r[2]]); return k1 === 0 ? -Math.min(...r) : k0 * (k0 - 1) / k1; }
function rcone(p, a, b, r1, r2) {
  const ba = sub(b, a), l2 = dot(ba, ba), rr = r1 - r2, a2 = l2 - rr * rr, il2 = 1 / l2;
  const pa = sub(p, a), y = dot(pa, ba), z = y - l2;
  const xv = [pa[0] * l2 - ba[0] * y, pa[1] * l2 - ba[1] * y, pa[2] * l2 - ba[2] * y], x2 = dot(xv, xv);
  const y2 = y * y * l2, z2 = z * z * l2, k = Math.sign(rr) * rr * rr * x2;
  if (Math.sign(z) * a2 * z2 > k) return Math.sqrt(x2 + z2) * il2 - r2;
  if (Math.sign(y) * a2 * y2 < k) return Math.sqrt(x2 + y2) * il2 - r1;
  return (Math.sqrt(x2 * a2 * il2) + y * rr) * il2 - r1;
}
const smin = (a, b, k) => { const h = clamp(.5 + .5 * (b - a) / k, 0, 1); return mix(b, a, h) - k * h * (1 - h); };
const smax = (a, b, k) => -smin(-a, -b, k);
const rotZ = (p, c, ang) => { const s = Math.sin(ang), co = Math.cos(ang), x = p[0] - c[0], y = p[1] - c[1]; return [c[0] + co * x - s * y, c[1] + s * x + co * y, p[2]]; };
const rotX = (p, c, ang) => { const s = Math.sin(ang), co = Math.cos(ang), y = p[1] - c[1], z = p[2] - c[2]; return [p[0], c[1] + co * y - s * z, c[2] + s * y + co * z]; };
const mirror = p => [Math.abs(p[0]), p[1], p[2]];

const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
function vnoise(p) {
  const i = p.map(Math.floor), f = p.map((v, k) => v - i[k]), u = f.map(t => t * t * (3 - 2 * t));
  let r = 0;
  for (let dx = 0; dx < 2; dx++) for (let dy = 0; dy < 2; dy++) for (let dz = 0; dz < 2; dz++)
    r += (dx ? u[0] : 1 - u[0]) * (dy ? u[1] : 1 - u[1]) * (dz ? u[2] : 1 - u[2]) * hash(i[0] + dx, i[1] + dy, i[2] + dz);
  return r;
}
const fbm = p => vnoise(p) * .55 + vnoise(mul(p, 2.13)) * .28 + vnoise(mul(p, 4.37)) * .17;

/* ============ Anatomía (mundo: y arriba desde el suelo, el perro mira a +z) ============ */
function cuerpo(p) {
  const m = mirror(p);
  let d = ell(p, V(0, .30, -.31), V(.22, .235, .265));                                   // grupa
  d = smin(d, ell(m, V(.16, .27, -.25), V(.135, .195, .23)), .08);                       // muslos
  d = smin(d, rcone(m, V(.19, .17, -.31), V(.2, .055, -.35), .075, .052), .045);          // tibia hacia el talón
  d = smin(d, rcone(m, V(.2, .048, -.35), V(.207, .04, -.06), .052, .046), .03);           // metatarso apoyado
  d = smin(d, ell(m, V(.209, .036, -.025), V(.06, .036, .074)), .025);                    // pie trasero
  for (const dx of [-.031, -.01, .01, .031]) d = smin(d, ell(m, V(.209 + dx, .023, .024 - Math.abs(dx) * .35), V(.015, .022, .021)), .012);

  d = smin(d, rcone(p, V(0, .37, -.27), V(0, .68, -.03), .215, .18), .1);                // torso: de la grupa a la cruz
  d = smin(d, ell(p, V(0, .50, .08), V(.19, .26, .17)), .09);                            // pecho hondo
  d = smin(d, ell(m, V(.125, .63, .02), V(.095, .16, .12)), .06);                        // hombros
  d = smin(d, rcone(m, V(.125, .46, .09), V(.126, .13, .165), .076, .053), .05);         // antebrazo
  d = smin(d, rcone(m, V(.126, .13, .165), V(.127, .047, .19), .053, .05), .02);         // metacarpo
  d = smin(d, ell(m, V(.129, .037, .227), V(.062, .037, .078)), .025);                  // mano
  for (const dx of [-.033, -.011, .011, .033]) d = smin(d, ell(m, V(.129 + dx, .024, .278 - Math.abs(dx) * .35), V(.016, .023, .022)), .012);   // dedos

  d = smin(d, rcone(p, V(0, .66, .0), V(0, .93, .1), .17, .13), .08);                    // cuello, fuerte y corto
  return Math.max(d, -p[1]);
}
const PIV_CABEZA = V(0, .93, .1);
function cabeza(p) {
  const m = mirror(p);
  let d = ell(p, V(0, 1.075, .1), V(.132, .108, .14));                                  // cráneo ancho
  d = smin(d, ell(p, V(0, 1.1, .05), V(.1, .075, .11)), .05);                            // parte alta, plana
  d = smin(d, rcone(p, V(0, 1.05, .22), V(0, 1.03, .372), .077, .06), .05);            // hocico, largo y recto
  d = smin(d, ell(m, V(.03, 1.02, .3), V(.046, .052, .09)), .035);                     // hocico cuadrado
  d = smin(d, ell(m, V(.042, .985, .325), V(.044, .04, .08)), .02);                      // belfos
  d = smin(d, rcone(p, V(0, .985, .2), V(0, .968, .36), .05, .037), .03);                // mandíbula
  d = smin(d, ell(m, V(.086, 1.03, .155), V(.065, .066, .075)), .045);                   // mejillas
  d = smin(d, ell(m, V(.056, 1.118, .205), V(.046, .022, .042)), .025);                  // arco de la ceja
  d = smin(d, rcone(p, V(0, 1.03, .05), V(0, .87, .0), .12, .14), .06);                 // base del cuello (dentro del pelo)
  d = smax(d, -ell(m, V(.064, 1.09, .226), V(.026, .017, .016)), .008);                   // cuencas de los ojos
  d = smax(d, -rcone(p, V(-.065, .978, .29), V(.065, .978, .29), .004, .004), .006);     // línea de la boca
  return d;
}
const PIV_OREJA = V(.125, 1.13, .07);
function orejaD(p) { // oreja derecha (x > 0): cae por fuera de la mejilla, plana y con borde redondo
  const t = clamp((1.13 - p[1]) / .2, 0, 1);                       // 0 arriba, 1 en la punta
  const x0 = .152 + .008 * Math.sin(t * Math.PI * .55);               // se abre y sigue la mejilla
  const q = [p[0] - x0 + .158, p[1], p[2] - .018 * t];
  let d = ell(q, V(.158, 1.02, .11), V(.016, .1, .068 - .0 * t));
  d = smin(d, ell(p, V(.134, 1.11, .085), V(.04, .04, .062)), .035); // raíz con pliegue
  return d;
}
const orejaI = p => orejaD([-p[0], p[1], p[2]]);
const PIV_COLA = V(0, .25, -.5);
const COLA = [V(0, .25, -.5), V(0, .2, -.57), V(.035, .11, -.645), V(.13, .055, -.68), V(.26, .046, -.64), V(.37, .05, -.555)];
function cola(p) {
  let d = 1e9;
  for (let i = 0; i < COLA.length - 1; i++) d = smin(d, rcone(p, COLA[i], COLA[i + 1], mix(.056, .03, i / 5), mix(.056, .03, (i + 1) / 5)), .02);
  return Math.max(d, -p[1] + .005);
}
const PIV_NARIZ = V(0, 1.034, .414);
function nariz(p) {
  const m = mirror(p);
  let d = ell(p, V(0, 1.036, .414), V(.037, .028, .025));
  d = smin(d, ell(p, V(0, 1.022, .406), V(.024, .022, .022)), .01);
  d = smax(d, -ell(m, V(.016, 1.032, .44), V(.009, .0065, .009)), .004);
  d = smax(d, -rcone(p, V(0, 1.026, .44), V(0, 1.008, .43), .0028, .0028), .003);
  return d;
}
const todo = p => Math.min(cuerpo(p), cabeza(p), orejaD(p), orejaI(p), cola(p), nariz(p), p[1] + .0);

/* ============ Pelaje: largo, peinado y color ============ */
const DORADO = [.8, .54, .26], DORADO_O = [.62, .37, .15], CREMA = [.91, .75, .5], OREJA = [.68, .42, .18];
function pelaje(parte, p, n) {
  const ruido = fbm(mul(p, 7)) - .5, fino = fbm(mul(p, 23)) - .5, m = mirror(p);
  let largo = .036, peine = V(0, -.75, -.55), col = mixv(DORADO, DORADO_O, sstep(.2, .7, n[1]) * .35 + ruido * .5);
  if (parte === 'cuerpo') {
    const ruff = sstep(.5, .75, p[1]) * sstep(1.02, .84, p[1]) * sstep(-.3, .5, n[2]);
    const pecho = sstep(.2, .42, p[1]) * sstep(.05, .75, n[2]) * sstep(.78, .52, p[1]) * sstep(.2, .1, Math.abs(p[0]));
    const panza = sstep(-.2, -.6, n[1]) * sstep(.08, .2, p[1]);
    const enPataD = sstep(.115, .085, rcone(m, V(.125, .46, .09), V(.127, .03, .2), 0, 0)) * sstep(.54, .4, p[1]);
    const atrasPataD = enPataD * sstep(-.1, -.55, n[2]);
    const frentePata = enPataD * sstep(.1, .6, n[2]);
    const calzones = sstep(-.28, -.42, p[2]) * sstep(.08, .16, p[1]) * sstep(.48, .36, p[1]);
    const pies = sstep(.09, .05, p[1]);
    largo = .05 + .07 * ruff + .06 * pecho + .05 * panza + .06 * atrasPataD + .07 * calzones;
    largo = mix(largo, .03, frentePata); largo = mix(largo, .024, pies);
    // Peinado: hacia abajo y atrás; en las patas, hacia abajo; en el pecho, hacia abajo y al frente
    peine = norm(add(V(0, -1, -.45), mul(V(0, -.2, .6), pecho)));
    if (enPataD > .5 || pies > .5) peine = V(0, -1, -.15);
    const claro = Math.max(ruff * .7, pecho * .8, panza * .9, atrasPataD, calzones * .9);
    col = mixv(col, CREMA, claro * .75);
    col = mixv(col, DORADO_O, sstep(.4, .9, n[1]) * sstep(.45, .8, p[1]) * .35);       // lomo un poco más oscuro
  } else if (parte === 'cabeza') {
    const hoc = sstep(.23, .3, p[2]);
    const nuca = sstep(.1, -.02, p[2]) + sstep(.96, .89, p[1]);
    largo = mix(.022, .008, hoc); largo = mix(largo, .065, clamp(nuca, 0, 1));
    largo = mix(largo, .03, sstep(.13, .19, p[2]) * sstep(.25, .2, p[2]) * sstep(.05, .1, Math.abs(p[0])) * sstep(1.08, 1.0, p[1]));   // mejillas
    largo = mix(largo, .008, sstep(.07, .04, len(sub(m, V(.064, 1.09, .226)))));      // alrededor de los ojos, corto
    peine = norm(add(V(0, -.25, -1), mul(V(0, -1, 0), clamp(nuca, 0, 1))));
    largo *= sstep(.03, .058, len(sub(p, PIV_NARIZ)));                                     // la trufa queda limpia
    col = mixv(col, mixv(DORADO, CREMA, .4), hoc * .45);
    col = mixv(col, DORADO_O, sstep(1.1, 1.17, p[1]) * .3);
    const dOjo = len(sub(m, V(.064, 1.09, .226)));                                      // párpado negro
    const parpado = sstep(.03, .023, dOjo);
    col = mixv(col, [.09, .055, .035], parpado * .9); largo = mix(largo, .0015, parpado);
    const labio = sstep(.005, .0015, Math.abs(p[1] - .978)) * sstep(.25, .3, p[2]);       // comisura y belfo
    col = mixv(col, [.16, .09, .05], labio * .3 * sstep(.28, .34, p[2])); largo = mix(largo, .002, labio);
  } else if (parte === 'oreja') {
    const abajo = sstep(1.06, .92, p[1]), atras = sstep(.06, .0, p[2]);
    largo = .034 + .07 * Math.max(abajo * .7, atras);
    peine = V(0, -1, -.1);
    col = mixv(OREJA, DORADO_O, ruido + .3);
  } else if (parte === 'cola') {
    const debajo = sstep(.0, -.6, n[1]) + sstep(.1, .6, Math.abs(n[0]) * (p[0] > .05 ? 1 : 0)) * .5;
    largo = .07 + .12 * clamp(debajo, 0, 1);
    const k = COLA.reduce((b, c, i) => (len(sub(p, c)) < len(sub(p, COLA[b])) ? i : b), 0);
    const tg = norm(sub(COLA[Math.min(COLA.length - 1, k + 1)], COLA[Math.max(0, k - 1)]));
    peine = norm(add(tg, V(0, -.6, 0)));
    col = mixv(col, CREMA, clamp(debajo, 0, 1) * .7);
  }
  // Variación de mechones
  col = col.map((v, i) => clamp(v * (1 + fino * .12) + ruido * .04, 0, 1));
  // Peinado tangente a la piel, con ondas suaves (el golden tiene el pelo un poco ondulado)
  peine = add(peine, mul(V(fbm(mul(p, 11)) - .5, 0, fbm(add(mul(p, 11), V(9, 3, 1))) - .5), .9));
  peine = norm(sub(peine, mul(n, dot(peine, n))));
  return { largo, peine, col };
}

/* ============ Surface nets ============ */
function malla(sdf, min, max, h) {
  const nx = Math.ceil((max[0] - min[0]) / h) + 1, ny = Math.ceil((max[1] - min[1]) / h) + 1, nz = Math.ceil((max[2] - min[2]) / h) + 1;
  const F = new Float32Array(nx * ny * nz), idx = (i, j, k) => i + nx * (j + ny * k);
  for (let k = 0; k < nz; k++) for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) F[idx(i, j, k)] = sdf([min[0] + i * h, min[1] + j * h, min[2] + k * h]);
  const vid = new Int32Array(nx * ny * nz).fill(-1), pos = [], ind = [];
  const E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]];
  for (let k = 0; k < nz - 1; k++) for (let j = 0; j < ny - 1; j++) for (let i = 0; i < nx - 1; i++) {
    const vals = []; let msk = 0;
    for (let q = 0; q < 8; q++) { const v = F[idx(i + (q & 1), j + ((q >> 1) & 1), k + ((q >> 2) & 1))]; vals.push(v); if (v < 0) msk |= 1 << q; }
    if (msk === 0 || msk === 255) continue;
    let acc = [0, 0, 0], c = 0;
    for (const [a, b] of E) {
      const va = vals[a], vb = vals[b]; if ((va < 0) === (vb < 0)) continue;
      const t = va / (va - vb), pa = [a & 1, (a >> 1) & 1, (a >> 2) & 1], pb = [b & 1, (b >> 1) & 1, (b >> 2) & 1];
      acc = acc.map((s, w) => s + mix(pa[w], pb[w], t)); c++;
    }
    vid[idx(i, j, k)] = pos.length / 3;
    pos.push(min[0] + (i + acc[0] / c) * h, min[1] + (j + acc[1] / c) * h, min[2] + (k + acc[2] / c) * h);
  }
  for (let k = 1; k < nz - 1; k++) for (let j = 1; j < ny - 1; j++) for (let i = 1; i < nx - 1; i++) {
    const a = F[idx(i, j, k)] < 0;
    const quad = (c0, c1, c2, c3, flip) => { if (c0 < 0 || c1 < 0 || c2 < 0 || c3 < 0) return; if (flip) ind.push(c0, c1, c2, c0, c2, c3); else ind.push(c0, c2, c1, c0, c3, c2); };
    if (a !== (F[idx(i + 1, j, k)] < 0)) quad(vid[idx(i, j - 1, k - 1)], vid[idx(i, j, k - 1)], vid[idx(i, j, k)], vid[idx(i, j - 1, k)], a);
    if (a !== (F[idx(i, j + 1, k)] < 0)) quad(vid[idx(i - 1, j, k - 1)], vid[idx(i - 1, j, k)], vid[idx(i, j, k)], vid[idx(i, j, k - 1)], a);
    if (a !== (F[idx(i, j, k + 1)] < 0)) quad(vid[idx(i - 1, j - 1, k)], vid[idx(i, j - 1, k)], vid[idx(i, j, k)], vid[idx(i - 1, j, k)], a);
  }
  // Un paso de suavizado (Laplaciano proyectado a la superficie) quita el escalonado de la rejilla
  const P = Float32Array.from(pos), nb = Array.from({ length: P.length / 3 }, () => new Set());
  for (let t = 0; t < ind.length; t += 3) { const [a, b, c] = [ind[t], ind[t + 1], ind[t + 2]]; nb[a].add(b).add(c); nb[b].add(a).add(c); nb[c].add(a).add(b); }
  const grad = (p, e) => norm([sdf([p[0] + e, p[1], p[2]]) - sdf([p[0] - e, p[1], p[2]]), sdf([p[0], p[1] + e, p[2]]) - sdf([p[0], p[1] - e, p[2]]), sdf([p[0], p[1], p[2] + e]) - sdf([p[0], p[1], p[2] - e])]);
  for (let it = 0; it < 2; it++) {
    const Q = P.slice();
    for (let v = 0; v < nb.length; v++) {
      if (!nb[v].size) continue;
      let s = [0, 0, 0]; nb[v].forEach(u => { s[0] += P[u * 3]; s[1] += P[u * 3 + 1]; s[2] += P[u * 3 + 2]; });
      let q = mul(s, 1 / nb[v].size);
      const d = sdf(q), g = grad(q, h * .5); q = sub(q, mul(g, d));                      // de vuelta a la superficie
      Q[v * 3] = q[0]; Q[v * 3 + 1] = q[1]; Q[v * 3 + 2] = q[2];
    }
    P.set(Q);
  }
  const N = new Float32Array(P.length);
  for (let v = 0; v < P.length; v += 3) { const g = grad([P[v], P[v + 1], P[v + 2]], h * .5); N[v] = g[0]; N[v + 1] = g[1]; N[v + 2] = g[2]; }
  return { pos: P, nor: N, ind: Uint32Array.from(ind) };
}

// Oclusión ambiental desde el campo completo (perro + suelo)
function oclusion(p, n) {
  let o = 0, w = 1;
  for (let i = 1; i <= 6; i++) { const d = i * .022; o += w * (d - todo(add(p, mul(n, d)))); w *= .6; }
  return clamp(1 - o * 4.5, .15, 1);
}

// El pelo no atraviesa otras partes ni el suelo: se acorta si a lo largo de su camino aparece otra superficie
function holgura(p, n, pe, L) {
  const dir = norm(add(mul(n, .62), mul(pe, .5))), paso = .004;
  for (let t = paso * 1.5; t <= L * 1.15; t += paso) {
    const a = todo(add(p, mul(dir, t))), b = todo(add(p, mul(n, t * .7)));
    if (Math.min(a, b) < t * .32) return Math.max(.01, Math.min(L, t * .85));
  }
  return L;
}
const PARTES = [
  { nombre: 'cuerpo', sdf: cuerpo, piel: 'cuerpo', ratio: .22, pivote: V(0, 0, 0), min: [-.34, -.01, -.66], max: [.34, 1.04, .33], h: .0068 },
  { nombre: 'cabeza', sdf: cabeza, piel: 'cabeza', ratio: .32, pivote: PIV_CABEZA, min: [-.2, .82, -.1], max: [.2, 1.22, .5], h: .0042 },
  { nombre: 'orejaD', sdf: orejaD, piel: 'oreja', ratio: .3, pivote: PIV_OREJA, min: [.08, .88, -.02], max: [.27, 1.2, .22], h: .0032 },
  { nombre: 'orejaI', sdf: orejaI, piel: 'oreja', ratio: .3, pivote: [-PIV_OREJA[0], PIV_OREJA[1], PIV_OREJA[2]], min: [-.27, .88, -.02], max: [-.08, 1.2, .22], h: .0032 },
  { nombre: 'cola', sdf: cola, piel: 'cola', ratio: .25, pivote: PIV_COLA, min: [-.1, -.01, -.74], max: [.45, .32, -.44], h: .0055 },
  { nombre: 'nariz', sdf: nariz, piel: null, pivote: PIV_NARIZ, min: [-.055, .98, .37], max: [.055, 1.08, .47], h: .0018 },
];

const doc = new Document(), buf = doc.createBuffer(), escena = doc.createScene('golden');
function datos(pr, m) {
  const n = m.pos.length / 3;
  const col = new Float32Array(n * 3), largo = new Float32Array(n), peine = new Float32Array(n * 3), ao = new Float32Array(n);
  for (let v = 0; v < n; v++) {
    const p = [m.pos[v * 3], m.pos[v * 3 + 1], m.pos[v * 3 + 2]], nn = [m.nor[v * 3], m.nor[v * 3 + 1], m.nor[v * 3 + 2]];
    ao[v] = oclusion(p, nn);
    if (pr.piel) { const f = pelaje(pr.piel, p, nn); col.set(f.col, v * 3); largo[v] = holgura(p, nn, f.peine, f.largo); peine.set(f.peine, v * 3); }
    else { col.set([.07, .055, .05], v * 3); largo[v] = 0; peine.set([0, -1, 0], v * 3); }
    m.pos[v * 3] -= pr.pivote[0]; m.pos[v * 3 + 1] -= pr.pivote[1]; m.pos[v * 3 + 2] -= pr.pivote[2];
  }
  if (pr.piel) { // el largo cambia suave sobre la piel: sin escalones entre zonas de pelo largo y corto
    const nb = Array.from({ length: n }, () => []);
    for (let t = 0; t < m.ind.length; t += 3) { const [a, b, c] = [m.ind[t], m.ind[t + 1], m.ind[t + 2]]; nb[a].push(b, c); nb[b].push(a, c); nb[c].push(a, b); }
    for (let it = 0; it < (pr.suave ?? 14); it++) { const L = largo.slice(); for (let v = 0; v < n; v++) { if (!nb[v].length) continue; let s = 0; for (const u of nb[v]) s += L[u]; largo[v] = L[v] * .4 + .6 * s / nb[v].length; } }
  }
  return { pos: m.pos, nor: m.nor, ind: m.ind, col, largo, peine, ao };
}
function primitiva(d) {
  const acc = (arr, tipo) => doc.createAccessor().setType(tipo).setArray(arr.slice()).setBuffer(buf);
  return doc.createPrimitive()
    .setAttribute('POSITION', acc(d.pos, 'VEC3')).setAttribute('NORMAL', acc(d.nor, 'VEC3'))
    .setAttribute('COLOR_0', acc(d.col, 'VEC3')).setAttribute('_LARGO', acc(d.largo, 'SCALAR'))
    .setAttribute('_PEINE', acc(d.peine, 'VEC3')).setAttribute('_AO', acc(d.ao, 'SCALAR'))
    .setIndices(acc(d.ind, 'SCALAR'));
}
await MeshoptSimplifier.ready;
for (const pr of PARTES) {
  const t0 = Date.now(), d = datos(pr, malla(pr.sdf, pr.min, pr.max, pr.h));
  // Con pelo: una sola malla simplificada sirve de piel y de base para las capas (la piel queda tapada por la primera capa)
  const prim = primitiva(d);
  if (pr.piel) simplifyPrimitive(prim, { simplifier: MeshoptSimplifier, ratio: pr.ratio, error: .0012 });
  const nodo = doc.createNode(pr.nombre).setTranslation(pr.pivote);            // el pivote (para animar)
  nodo.addChild(doc.createNode(pr.nombre + '_malla').setMesh(doc.createMesh(pr.nombre).addPrimitive(prim)));
  escena.addChild(nodo);
  console.log(pr.nombre.padEnd(7), 'triángulos', String(d.ind.length / 3).padStart(7), '→', prim.getIndices().getCount() / 3, `${Date.now() - t0} ms`);
}
await MeshoptEncoder.ready;
doc.createExtension(EXTMeshoptCompression).setRequired(true).setEncoderOptions({ method: EXTMeshoptCompression.EncoderMethod.QUANTIZE });
doc.createExtension(KHRMeshQuantization).setRequired(true);
await doc.transform(weld(), reorder({ encoder: MeshoptEncoder }), quantize({ quantizePosition: 14, quantizeNormal: 8, quantizeColor: 8, quantizeGeneric: 12 }));
const io = new NodeIO().registerExtensions([EXTMeshoptCompression, KHRMeshQuantization]).registerDependencies({ 'meshopt.encoder': MeshoptEncoder });
await io.write(process.argv[2] || 'golden.glb', doc);
console.log('bytes', fs.statSync(process.argv[2] || 'golden.glb').size);
