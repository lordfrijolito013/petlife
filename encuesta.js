/* Encuesta breve del sitio. Las preguntas viven solo aquí: la zona académica las lee de este mismo archivo.
   Si agregas una pregunta o cambias su id, agrega ese campo al formulario oculto "encuesta" de index.html
   (Netlify solo guarda los campos que ve ahí) y cambia la versión para distinguir las respuestas viejas. */
window.ENCUESTA = {
  version: '2026-11-04',
  preguntas: [
    { id: 'perro', texto: '¿Tienes perro?', opciones: ['Sí, es mi primer perro', 'Sí, y ya había tenido otros', 'Todavía no, pero quiero uno'], valida: 'Segmento: dueño primerizo' },
    { id: 'edad', texto: '¿Cuántos años tienes?', opciones: ['Menos de 26', 'De 26 a 40', 'Más de 40'], valida: 'Segmento: de 26 a 40 años' },
    { id: 'tamano', texto: '¿De qué tamaño es tu perro?', opciones: ['Pequeño, menos de 5 kg', 'Mediano, de 5 a 25 kg', 'Grande, más de 25 kg'], valida: 'Precio: hace falta un plan más chico para perros de menos de 5 kg', soloConPerro: true },
    { id: 'precio', texto: 'Su alimento cada mes, ajustado a su edad y llevado a tu casa, por $949 al mes. ¿Cómo te parece?', opciones: ['Barato', 'Justo', 'Caro', 'Demasiado caro'], valida: 'Precio: $949 al mes no es caro' },
    { id: 'cancelar', texto: '¿Qué te haría cancelar?', opciones: ['El precio', 'Que no le guste', 'Que sea difícil cancelar', 'Que llegue tarde', 'Prefiero comprarlo yo'], valida: 'Cancelación: el miedo a no poder cancelar frena la suscripción' },
    { id: 'porcion', texto: 'Si el sitio te dice cuánto darle de comer, ¿qué harías?', opciones: ['Lo sigo', 'Se lo pregunto a mi veterinario', 'No le haría caso'], valida: 'Recomendación automática' },
    { id: 'recomendar', texto: '¿Se lo recomendarías a otro dueño?', opciones: ['Sí', 'Tal vez', 'No'], valida: 'Recomendación de boca en boca' }
  ]
};

(() => {
  const caja = document.querySelector('#encuesta .enc'); if (!caja) return;
  const E = window.ENCUESTA, KEY = 'petlife-encuesta';
  const esc = t => String(t).replace(/[&<>"']/g, x => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[x]));
  const r = {}; let i = 0, comentario = '';
  const lista = () => E.preguntas.filter(p => !p.soloConPerro || !r.perro || r.perro.startsWith('Sí'));
  const barra = (k, n, txt = `${k} de ${n}`) => `<p class="enc-paso"><span>${txt}</span><span class="enc-barra" aria-hidden="true"><i style="width:${k / n * 100}%"></i></span></p>`;

  function gracias(t) {
    caja.innerHTML = `<div class="enc-ok" role="status" tabindex="-1"><h3>Gracias por ayudarnos.</h3><p>${t}</p></div>`;
  }
  function pintar(enfocar) {
    const ps = lista(), n = ps.length, p = ps[i];
    caja.innerHTML = p
      ? `${barra(i + 1, n)}<fieldset><legend class="enc-q" tabindex="-1">${esc(p.texto)}</legend>
          <div class="chips">${p.opciones.map(o => `<button class="chip" type="button" aria-pressed="${r[p.id] === o}">${esc(o)}</button>`).join('')}</div></fieldset>
          ${i ? '<button class="enc-atras" type="button">Anterior</button>' : ''}`
      : `${barra(n, n, 'Último paso')}<label class="enc-q" for="enc-com" tabindex="-1">¿Algo más que quieras decirnos? <span>(opcional)</span></label>
          <textarea class="campo" id="enc-com" rows="3" maxlength="500">${esc(comentario)}</textarea>
          <p class="error" role="alert" hidden></p>
          <div class="enc-fin"><button class="enc-atras" type="button">Anterior</button><button class="btn enc-enviar" type="button">Enviar respuestas</button></div>`;
    caja.classList.remove('anima'); void caja.offsetWidth; caja.classList.add('anima');
    if (enfocar) caja.querySelector('.enc-q').focus({ preventScroll: true });
  }

  caja.addEventListener('click', async e => {
    const chip = e.target.closest('.chip');
    if (chip) {
      const p = lista()[i];
      r[p.id] = chip.textContent;
      if (p.id === 'perro' && !r.perro.startsWith('Sí')) delete r.tamano;
      caja.querySelectorAll('.chip').forEach(c => c.setAttribute('aria-pressed', c === chip));
      setTimeout(() => { i++; pintar(true); }, 180); // que alcance a verse la opción marcada
      return;
    }
    if (e.target.closest('.enc-atras')) { comentario = caja.querySelector('#enc-com')?.value ?? comentario; i--; pintar(true); return; }
    const btn = e.target.closest('.enc-enviar'); if (!btn) return;
    const err = caja.querySelector('.error');
    const datos = { 'form-name': 'encuesta', 'sitio-web': '', version: E.version, fecha: new Date().toISOString(), comentario: caja.querySelector('#enc-com').value.trim() };
    const vigentes = lista();
    E.preguntas.forEach(p => { datos[p.id] = vigentes.includes(p) ? r[p.id] : 'No aplica'; });
    const local = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
    btn.disabled = true;
    try {
      // En el sitio publicado las respuestas llegan al panel de Netlify (Forms → encuesta); en una prueba local no hay a dónde mandarlas
      if (!local) {
        const res = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(datos).toString() });
        if (!res.ok) throw new Error(res.status);
      }
    } catch (er) {
      err.textContent = 'No se pudieron enviar tus respuestas. Revisa tu conexión e inténtalo de nuevo.'; err.hidden = false; btn.disabled = false; return;
    }
    try { localStorage.setItem(KEY, JSON.stringify(datos)); } catch (er) {}
    gracias(local ? 'Prueba local: en el sitio publicado tus respuestas llegan al equipo.' : 'Tus respuestas ya llegaron al equipo de PetLife.');
    caja.querySelector('.enc-ok').focus({ preventScroll: true });
  });

  let previa = null;
  try { previa = JSON.parse(localStorage.getItem(KEY) || 'null'); } catch (e) {}
  if (previa) gracias('Ya contestaste la encuesta desde este dispositivo.'); else pintar(false);
})();
