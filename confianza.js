/* Página de confianza: la tabla de productos sale de datos.js (la misma fuente que el catálogo) y el estado de cuentas
   y asistente sale de petlife-config.js, así lo que dice esta página no se separa de lo que el sitio hace. */
(() => {
  const D = window.PETLIFE, C = window.PETLIFE_CONFIG || {};
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
  if (D) {
    const prods = [D.alimento.mediano, D.adulto.mediano, ...D.consumibles, ...D.kit];
    document.querySelector('.cf-prods').innerHTML = prods.map(p => `<tr>
      <td><a href="index.html?producto=${esc(p.id)}">${esc(p.marca)} ${esc(p.nombre)}</a><small>${esc(p.presentacion)}</small></td>
      <td>${pesos(p.precio)}</td>
      <td>${p.url ? `<a href="${esc(p.url)}" target="_blank" rel="noopener">${esc(p.fuente)}</a>` : esc(p.fuente)}</td>
      <td>${esc(p.fecha || '28 oct 2026')}</td></tr>`).join('');
  }
  // Ejemplo con Max, calculado con la misma función que cobra el sitio
  const N = window.PetlifeNucleo, ej = document.querySelector('.cf-ejemplo');
  if (N && ej) {
    const e = N.cotizar('esencial'), co = N.cotizar('compania');
    ej.innerHTML = `<dt>Perro de ejemplo</dt><dd>Max, beagle de 12.4 kg y 8 meses, muy activo: ${e.g} g al día (estimación), el bulto de ${e.alimento.kg} kg le dura ${e.dias} días</dd>
      <dt>Plan Esencial</dt><dd>${pesos(e.precio)} por caja, cada ${e.dias} días (unos ${pesos(e.mensual)} al mes). Comprarlo tú con envío: ${pesos(e.tienda)}</dd>
      <dt>Plan Compañía</dt><dd>${pesos(co.precio)} por caja, cada ${co.dias} días, más el kit de bienvenida de ${pesos(co.kit.precio)} una sola vez. Comprarlo tú con envío: ${pesos(co.tienda)} por caja y ${pesos(co.kit.tienda)} el kit</dd>`;
  }
  const remoto = !!(C.supabaseUrl && C.supabaseAnonKey);
  const pon = (sel, chip, ok, txt) => { const c = document.querySelector(chip); c.textContent = ok ? 'Funciona' : 'Modo local'; c.classList.add(ok ? 'si' : 'no'); document.querySelector(sel).textContent = txt; };
  pon('.cf-modo', '.cf-chip-modo', remoto, remoto ? 'Entras con un enlace a tu correo y tus datos se guardan en tu cuenta.'
    : 'Aún sin inicio de sesión: lo que guardas en Mi PetLife se queda solo en tu navegador.');
  const ia = document.querySelector('.cf-chip-ia');
  ia.textContent = C.asistenteIA ? 'Con IA' : 'Por reglas'; ia.classList.add('si');
  document.querySelector('.cf-ia').textContent = C.asistenteIA
    ? 'Responde con reglas y, lo que no entiende, con un modelo de IA que solo usa los datos del sitio. Cada respuesta de IA viene marcada.'
    : 'Responde con reglas fijas y las mismas cifras del configurador. No es una IA generativa y lo dice.';
  let n = 0; try { n = JSON.parse(localStorage.getItem('petlife-carrito') || '[]').reduce((t, i) => t + (i.cantidad || 1), 0); } catch (e) {}
  document.querySelectorAll('.cart span').forEach(s => { s.textContent = `(${n})`; });
})();
