// Lee netlify.toml (solo [[headers]] con for/values y [[redirects]] con from/to/status/force).
// Lo usan empaquetar.mjs (para generar _headers y _redirects) y el servidor de las pruebas (para servir los mismos encabezados).
export function leerNetlify(texto) {
  const bloques = []; let b = null, enValores = false;
  for (const l of texto.split(/\r?\n/)) {
    const s = l.trim();
    if (s === '[[headers]]' || s === '[[redirects]]') { b = { tipo: s.slice(2, -2), v: {}, h: [] }; bloques.push(b); enValores = false; continue; }
    if (s.startsWith('[')) { enValores = s === '[headers.values]' && b && b.tipo === 'headers'; if (!enValores) b = s.startsWith('[headers') ? b : null; continue; }
    const m = s.match(/^([\w-]+)\s*=\s*"?([^"]*)"?$/); if (!m || !b) continue;
    if (enValores) b.h.push([m[1], m[2]]); else b.v[m[1]] = m[2];
  }
  return bloques;
}
