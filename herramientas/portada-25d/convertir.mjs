// Saca de golden-original.png (2752×1536, generada con IA en Higgsfield, Nano Banana Pro) las imágenes de la portada.
// Usa el Chrome de las pruebas para codificar WebP y JPG: no hace falta instalar nada. Uso: node herramientas/portada-25d/convertir.mjs
import { servidor, abrir, RAIZ } from '../pruebas/lib.mjs';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
// [archivo, recorte x, y, ancho, alto en la original, ancho y alto de salida, tipo, calidad]
const SALIDAS = [
  ['golden-2400.webp', 0, 0, 2752, 1536, 2400, 1340, 'image/webp', 0.8],
  ['golden-1600.webp', 0, 0, 2752, 1536, 1600, 893, 'image/webp', 0.8],
  ['golden-movil.webp', 1564, 0, 1152, 1536, 900, 1200, 'image/webp', 0.8],
  ['golden-og.jpg', 0, 40, 2752, 1445, 1200, 630, 'image/jpeg', 0.85]
];
const srv = await servidor(8799);
const b = await abrir({ url: srv.url + '404.html' });
try {
  for (const [n, x, y, w, h, W, H, tipo, q] of SALIDAS) {
    const d = await b.ev(`new Promise((ok, mal) => { const i = new Image(); i.onload = () => { const c = document.createElement('canvas'); c.width = ${W}; c.height = ${H};
      const g = c.getContext('2d'); g.imageSmoothingQuality = 'high'; g.drawImage(i, ${x}, ${y}, ${w}, ${h}, 0, 0, ${W}, ${H}); ok(c.toDataURL('${tipo}', ${q}).split(',')[1]); }; i.onerror = mal;
      i.src = '/herramientas/portada-25d/golden-original.png'; })`);
    const buf = Buffer.from(d, 'base64');
    if (tipo === 'image/webp' && buf.toString('ascii', 8, 12) !== 'WEBP') throw new Error(n + ' no salió en WebP');
    writeFileSync(join(RAIZ, 'media', 'portada', n), buf);
    console.log(n, Math.round(buf.length / 1024) + ' KB');
  }
} finally { b.cerrar(); srv.cerrar(); }
