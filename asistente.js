/* Asistente de PetLife: contesta en lenguaje natural con los datos del perro y los del sitio.
   No es una IA generativa ni un veterinario: entiende la pregunta por palabras clave, recuerda lo que le cuentan del perro
   y arma la respuesta con las mismas cifras y reglas de "Arma su plan" (datos.js y la porción de recorrido.js).
   shortcut: entiende unos 15 temas por palabras clave; para preguntas abiertas hace falta un modelo de lenguaje detrás de un servidor. */
(() => {
  const D = window.PETLIFE, hoja = document.getElementById('asistente');
  if (!D || !hoja) return;
  const chat = hoja.querySelector('.as-chat'), form = hoja.querySelector('.as-f'), campo = form.querySelector('input'), sug = hoja.querySelector('.as-sug');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
  const llano = t => t.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  const elige = l => l[Math.floor(Math.random() * l.length)];

  // ---------- Lo que sabe del perro: el recorrido primero y, encima, lo que le digan en la conversación ----------
  let dicho = {}; try { dicho = JSON.parse(sessionStorage.getItem('petlife-asistente') || '{}'); } catch (e) {}
  function perfil() {
    let r = {}; try { r = JSON.parse(localStorage.getItem('petlife-recorrido') || '{}'); } catch (e) {}
    let meses = dicho.meses ?? null;
    if (meses === null && r.nacimiento) { const [y, m] = r.nacimiento.split('-').map(Number), h = new Date(); meses = (h.getFullYear() - y) * 12 + (h.getMonth() + 1 - m); }
    const raza = dicho.raza || r.raza || '', peso = dicho.peso || r.peso || null;
    const tam = (D.razas.find(x => x.nombre === raza) || {}).tam || r.tam || (peso ? (peso < 8 ? 'pequeno' : 'mediano') : 'mediano');
    return { nombre: (dicho.nombre || r.nombre || '').trim(), raza, peso, meses, tam, actividad: dicho.actividad || r.actividad || '', sensible: [...new Set([...(r.sensible || []), ...(dicho.sensible || [])])] };
  }
  const calc = p => { // mismas reglas que el recorrido
    const cach = D.alimento[p.tam], adulto = p.meses !== null && p.meses >= cach.hastaMeses, a = adulto ? D.adulto[p.tam] : cach;
    const g = p.peso ? window.PetlifePorcion(p.peso, p.meses, p.actividad) : null;
    const q = g && window.PetlifeNucleo ? window.PetlifeNucleo.cotizar('esencial', { peso: p.peso, meses: p.meses, actividad: p.actividad || 'media', tam: p.tam }) : null;
    return { a, adulto, cach, g, dias: q ? q.dias : null };
  };

  // Entiende datos del perro escritos de corrido: "se llama Kira", "pesa 3.5 kg", "tiene 4 meses", "es un pug muy activo"
  function aprende(t, crudo) {
    const antes = JSON.stringify(dicho);
    let m = crudo.match(/(?:se llama|su nombre es|mi perr[oa] es|mi cachorr[oa] es|ll[aá]malo|ll[aá]mala)\s+([A-Za-zÁÉÍÓÚÑáéíóúñ]{2,14})/i); if (m) dicho.nombre = m[1][0].toUpperCase() + m[1].slice(1).toLowerCase();
    m = t.match(/(\d+(?:[.,]\d+)?)\s*(?:kg|kilos?|kilogramos?)/); if (m) { const k = parseFloat(m[1].replace(',', '.')); if (k >= .5 && k <= 60) dicho.peso = k; }
    m = t.match(/(\d+)\s*(?:meses|mes)\b/); if (m && +m[1] <= 240) dicho.meses = +m[1];
    m = t.match(/(\d+)\s*(?:anos|ano)\b/); if (m && +m[1] <= 20) dicho.meses = +m[1] * 12 + (dicho.meses && /meses|mes\b/.test(t) && dicho.meses < 12 ? dicho.meses : 0);
    m = t.match(/(\d+)\s*semanas?/); if (m) dicho.meses = Math.round(+m[1] / 4.345);
    const raza = D.razas.find(x => x.tam && t.includes(llano(x.nombre))); if (raza) dicho.raza = raza.nombre;
    if (/muy activ|corre mucho|no se cansa|hiperactiv/.test(t)) dicho.actividad = 'alta'; else if (/tranquil|flojo|floja|duerme mucho|poco activ/.test(t)) dicho.actividad = 'baja'; else if (/jugueton|juguetona|juega/.test(t)) dicho.actividad = 'media';
    if (/(alergi|sensible|no le cae|le cae mal|no tolera).*(res|pollo|granos?)/.test(t)) dicho.sensible = [...new Set([...(dicho.sensible || []), t.match(/res|pollo|grano/)[0] === 'grano' ? 'granos' : t.match(/res|pollo|grano/)[0]])];
    try { sessionStorage.setItem('petlife-asistente', JSON.stringify(dicho)); } catch (e) {}
    return antes !== JSON.stringify(dicho);
  }

  // ---------- Temas: cada uno arma su respuesta con el perfil ----------
  const el = p => p.nombre || 'tu perro', El = p => p.nombre || 'Tu perro';
  const datos = p => [p.raza && p.raza !== 'Mestizo u otra' ? p.raza.toLowerCase() : '', p.meses !== null ? (p.meses < 24 ? `${p.meses} ${p.meses === 1 ? 'mes' : 'meses'}` : `${Math.floor(p.meses / 12)} años`) : '', p.peso ? `${p.peso} kg` : ''].filter(Boolean).join(', ');
  const falta = (p, que) => `Para decírtelo con sus números necesito ${que}. Escríbemelo así: "${p.nombre || 'Kira'} pesa 4 kg y tiene 5 meses".`;
  const vet = 'Es una estimación: confírmala con la tabla de la bolsa y con tu veterinario.';
  const TEMAS = [
    { id: 'salud', re: /vomit|diarrea|enferm|sangr|no quiere comer|no come|dolor|medicin|vacun|desparasit|cojea|convuls|envenen|urgenc|herid|fiebre/, r: p =>
      `Eso lo tiene que ver un veterinario, y si ${el(p)} se ve mal, hoy mismo. Yo solo puedo ayudarte con su alimento, su caja y tu plan.` },
    { id: 'gato', re: /\bgatos?\b|\bgatit|conejo|hamster|\bave\b|pajaro/, r: () => 'Por ahora PetLife es solo para perros, y sobre todo para cachorros de raza pequeña o mediana.' },
    { id: 'quien', re: /eres (una |un )?(ia|robot|bot|persona|human)|quien eres|que eres|inteligencia artificial|chatgpt|como funcionas/, r: () =>
      'Soy el asistente automático de PetLife. No soy una IA generativa ni un veterinario: entiendo tu pregunta, recuerdo lo que me cuentas de tu perro y armo la respuesta con las cifras reales del sitio.' },
    { id: 'porcion', re: /cuanto (debe |tiene que |le toca |puede )?com|cuanto le doy|cuanta comida|cuantos gramos|porcion|racion|gramos|cantidad de (comida|alimento|croquetas)|cuantas croquetas/, r: p => {
      const c = calc(p); if (!c.g) return falta(p, 'su peso y, si lo sabes, su edad');
      return `${elige(['Con sus datos', 'Por lo que me cuentas', 'Haciendo la cuenta'])} (${datos(p)}), a ${el(p)} le tocan unos <b>${c.g} g al día</b> de ${c.a.marca} ${c.adulto ? 'adulto' : 'para cachorro'}.${p.meses !== null && p.meses < 4 ? ' Como tiene menos de 4 meses, ya va incluido un poco más por su crecimiento.' : ''}${p.actividad ? '' : ' Lo calculé con actividad normal; si es muy activo o muy tranquilo, dímelo y lo ajusto.'} ${vet}`; } },
    { id: 'entrega', re: /cada cuanto|cuando llega|cuanto (le )?dura|cuanto tarda|entrega|envio|envian|llega|bulto|a domicilio|a mi casa|reparto/, r: p => {
      const c = calc(p), base = `Entregamos en Hermosillo y el envío va incluido en el precio de la caja. La primera caja llega unos 5 días después de confirmar el pago, y cada caja se cobra cuando sale.`;
      return c.g ? `A ${c.g} g al día, el bulto de ${c.a.kg} kg le dura a ${el(p)} unos <b>${c.dias} días</b>, así que su caja llega más o menos cada ${c.dias} días, antes de que se le acabe.${c.dias > 90 ? ' Es bastante tiempo para un bulto abierto: para perros pequeños estamos evaluando una presentación más chica.' : ''} ${base}` : `Su caja llega antes de que se le acabe el bulto de ${c.a.kg} kg; cada cuánto depende de lo que come. ${base} ${falta(p, 'su peso')}`; } },
    { id: 'adulto', re: /adulto|cambi(o|a|ar) de (alimento|comida|croqueta)|cuando cambi|deja de ser cachorro|etapa|12 meses|un ano/, r: p => {
      const ad = D.adulto[p.tam], h = D.alimento[p.tam].hastaMeses, como = 'El cambio se hace poco a poco, mezclando el nuevo con el anterior durante una semana.';
      if (p.meses === null) return `El cambio a alimento de adulto es a los ${h} meses: pasa a ${ad.marca} ${ad.nombre}. ${como} Si me dices cuántos meses tiene, te digo cuánto le falta.`;
      return p.meses >= h ? `${El(p)} ya tiene ${p.meses} meses, así que le toca alimento de adulto: ${ad.marca} ${ad.nombre}. ${como}` : `A ${el(p)} le faltan <b>${h - p.meses} ${h - p.meses === 1 ? 'mes' : 'meses'}</b> para pasar a alimento de adulto (${ad.marca} ${ad.nombre}). Cuando llegue ese momento, su caja cambia sola. ${como}`; } },
    { id: 'cancelar', re: /cancel|permanencia|me cobran|cobro|pausar|pausa|reembols|devol|garantia|me arrepient|contrato/, r: () =>
      `No hay permanencia: cancelas o te saltas una caja cuando quieras, de inmediato. Cada caja se cobra cuando sale, y te avisamos al menos 5 días antes de cada cobro, y si algo llega dañado o distinto, tú eliges entre reposición o devolución del dinero. El detalle, con su ley, está en <a href="#derechos">Tus derechos</a>.` },
    { id: 'sensible', re: /alergi|sensible|no le cae|le cae mal|no tolera|ingrediente|lleva (res|pollo)|sin (res|pollo|granos)/, r: p =>
      `El alimento de cachorro lleva pollo y el de adulto es de cordero. ${p.sensible.length ? `Ya anoté que ${el(p)} es sensible a ${p.sensible.join(' y ')}: antes de la primera caja se revisa la etiqueta con tu veterinario y se cambia lo que haga falta.` : `Si ${el(p)} es sensible a algo, dímelo ("es alérgico al pollo") y lo tomo en cuenta.`} Si algo no le gusta, se cambia en la siguiente caja.` },
    { id: 'planes', re: /plan|precio|cuesta|cuanto sale|cuanto es|caro|barato|esencial|compania|diferencia|conviene|recomiend|mensual|al mes|suscrip/, r: p => {
      const N = window.PetlifeNucleo, pd = p.peso ? { peso: p.peso, meses: p.meses, actividad: p.actividad || 'media', tam: p.tam } : null;
      const e = N.cotizar('esencial', pd), co = N.cotizar('compania', pd), quien = pd ? el(p) : 'un perro como Max (12.4 kg)';
      return `Se paga por caja, y la caja sale cuando a su perro se le está acabando el bulto, así que el cobro y la entrega van al mismo ritmo. Para ${quien}, una caja cada <b>${e.dias} días</b>: <b>Esencial, ${pesos(e.precio)} por caja</b> (su alimento con el envío) y <b>Compañía, ${pesos(co.precio)} por caja</b> (además premios, spray dental y bolsas), más el kit de bienvenida de ${pesos(co.kit.precio)} una sola vez. Comprar lo mismo por tu cuenta con envío saldría en ${pesos(e.tienda)} y ${pesos(co.tienda)}. Sin permanencia.${pd ? '' : ' Dime su peso y su edad y te doy su precio exacto.'} <a href="#planes">Ver los planes</a>`; } },
    { id: 'productos', re: /que trae|que incluye|que viene|productos|kit|premios|juguete|shampoo|kong|arnes|collar|comedero|marca|croquetas|instinct/, r: p => {
      const c = calc(p); return `En la caja de ${el(p)} va su alimento: ${c.a.marca} ${c.a.nombre}, ${c.a.presentacion.toLowerCase()}. Con el plan Compañía se suman ${D.consumibles.map(x => x.marca).join(', ')} en cada entrega, y en la primera caja un kit con ${D.kit.map(x => x.marca).join(', ')}. Todos son productos reales, con su precio de tienda y su fuente en <a href="#la-caja">Productos</a>.`; } },
    { id: 'zona', re: /hermosillo|otra ciudad|mi ciudad|donde entregan|fuera de|sonora|obregon|nogales|guaymas|todo mexico/, r: () =>
      'Por ahora entregamos solo en Hermosillo. Si vives en otra ciudad, deja tu correo en <a href="#aviso">Avísame</a> y te escribimos cuando lleguemos.' },
    { id: 'real', re: /es real|de verdad|proyecto|escuela|pagar|pago|tarjeta|comprar|como compro|contrat/, r: () =>
      'PetLife es un proyecto académico: los productos, las marcas y los precios de tienda son reales, pero todavía no hay pasarela de pago: el pedido se registra como pendiente de pago y no se cobra nada. Para ver el plan de tu perro paso a paso, entra a <a href="#arma-su-plan">Arma su plan</a>.' },
    { id: 'gracias', re: /^(muchas )?gracias|^ok\b|^vale\b|^perfecto|^genial|^listo/, r: p => elige([`Con gusto. Si quieres, armamos el plan de ${el(p)}: <a href="#arma-su-plan">Arma su plan</a>.`, 'Para eso estoy. ¿Algo más de su alimento o de su caja?']) },
    { id: 'hola', re: /^(hola|buenas|buenos dias|buen dia|que tal|hey|ola)\b/, r: p => p.nombre ? `Hola. ¿Qué quieres saber de ${p.nombre}?` : 'Hola. Cuéntame de tu perro: cómo se llama, cuánto pesa y qué edad tiene, y te respondo con sus números.' }
  ];

  let ultimo = '', sinTema = false;
  function responde(crudo) {
    sinTema = false;
    const t = llano(crudo), nuevo = aprende(t, crudo), p = perfil();
    const tema = TEMAS.find(x => x.re.test(t));
    if (tema) { if (!['hola', 'gracias', 'quien'].includes(tema.id)) ultimo = tema.id; return tema.r(p); }
    if (nuevo) { // solo contó algo del perro: se confirma y se responde lo último que preguntó, o su porción
      const sig = TEMAS.find(x => x.id === (ultimo || 'porcion'));
      return `${elige(['Anotado', 'Entendido', 'Listo'])}: ${p.nombre ? p.nombre + (datos(p) ? ', ' : '') : ''}${datos(p)}. ${sig.r(p)}`;
    }
    sinTema = true;
    return `Eso no lo tengo. Te puedo responder con los números de ${el(p)} sobre su porción, cada cuánto llega su caja, cuándo cambia a alimento de adulto, los planes, y cómo cancelar. Para algo más, escríbenos a <a href="mailto:lifepet242@gmail.com">lifepet242@gmail.com</a>.`;
  }

  // ---------- Conversación ----------
  const SUG = { porcion: '¿Cuánto debe comer?', entrega: '¿Cada cuánto llega su caja?', adulto: '¿Cuándo cambia a alimento de adulto?', planes: '¿Qué plan le conviene?', cancelar: '¿Puedo cancelar cuando quiera?' };
  const pintaSug = () => { sug.innerHTML = Object.entries(SUG).filter(([k]) => k !== ultimo).slice(0, 4).map(([, v]) => `<button class="chip" type="button">${v}</button>`).join(''); };
  function burbuja(html, quien) {
    const b = document.createElement('div'); b.className = 'as-b ' + quien; b.innerHTML = html; chat.append(b);
    chat.scrollTo({ top: chat.scrollHeight, behavior: reduce.matches ? 'auto' : 'smooth' }); return b;
  }
  let ocupado = false;
  function envia(texto) {
    texto = texto.trim().slice(0, 300); if (!texto || ocupado) return;
    burbuja(esc(texto), 'yo');
    const r = responde(texto);
    // Con un modelo de lenguaje conectado (servidor con su clave, ver LEEME.md), lo que no entienden las reglas va a /api/asistente
    if (sinTema && IA) { preguntaIA(texto); return; }
    if (reduce.matches) { burbuja(r, 'el'); pintaSug(); return; }
    ocupado = true; const e = burbuja('<span class="as-esc" aria-label="Escribiendo"><i></i><i></i><i></i></span>', 'el');
    setTimeout(() => { e.innerHTML = r; ocupado = false; pintaSug(); chat.scrollTo({ top: chat.scrollHeight, behavior: 'smooth' }); }, 450 + Math.min(700, r.length * 3));
  }
  const IA = !!(window.PETLIFE_CONFIG && window.PETLIFE_CONFIG.asistenteIA);
  async function preguntaIA(texto) {
    ocupado = true; const e = burbuja('<span class="as-esc" aria-label="Escribiendo"><i></i><i></i><i></i></span>', 'el');
    const p = perfil(), c = calc(p);
    const catalogo = [D.alimento.mediano, D.adulto.mediano, ...D.consumibles, ...D.kit].map(x => `${x.marca} ${x.nombre} (${x.presentacion}), $${x.precio} en ${x.fuente}`);
    try {
      const r = await fetch('/api/asistente', { method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pregunta: texto, perro: { nombre: p.nombre, raza: p.raza, meses: p.meses, peso: p.peso, actividad: p.actividad, porcionEstimada: c.g },
          planes: Object.keys(D.planes).map(k => { const q = window.PetlifeNucleo.cotizar(k, p.peso ? p : null); return `${q.plan.nombre}: $${q.precio} por caja, una caja y un cobro cada ${q.dias} días${q.kit ? `, kit de bienvenida $${q.kit.precio} una vez` : ''}`; }), catalogo }) });
      const d = await r.json().catch(() => ({}));
      if (!r.ok || !d.respuesta) throw new Error(d.error || r.status);
      e.innerHTML = `${esc(d.respuesta).replace(/\n/g, '<br>')}<small class="as-ia">Respuesta generada con IA a partir de los datos del sitio. Puede equivocarse; para su salud, tu veterinario decide.</small>`;
    } catch (x) { e.innerHTML = responde(texto); }
    ocupado = false; pintaSug();
  }
  form.addEventListener('submit', e => { e.preventDefault(); envia(campo.value); campo.value = ''; });
  sug.addEventListener('click', e => { const b = e.target.closest('.chip'); if (b) envia(b.textContent); });
  // Saludo al abrir por primera vez: usa lo que ya sabe del perro
  new MutationObserver(() => {
    if (hoja.hidden || chat.childElementCount) return;
    const p = perfil(), c = calc(p);
    burbuja(p.nombre && c.g ? `Hola. Ya tengo los datos de <b>${esc(p.nombre)}</b> (${datos(p)}): le tocan unos ${c.g} g al día y su bulto le dura unos ${c.dias} días. ¿Qué más quieres saber?`
      : p.nombre ? `Hola. ¿Qué quieres saber de <b>${esc(p.nombre)}</b>? Si me dices cuánto pesa y qué edad tiene, te respondo con sus números.`
      : 'Hola. Cuéntame de tu perro, por ejemplo: "Se llama Kira, pesa 4 kg y tiene 5 meses", y te respondo con sus números.', 'el');
    pintaSug(); setTimeout(() => campo.focus({ preventScroll: true }), 200);
  }).observe(hoja, { attributes: true, attributeFilter: ['hidden'] });
  window.PetlifeAsistente = { responde, perfil, calc, olvida: () => { dicho = {}; ultimo = ''; try { sessionStorage.removeItem('petlife-asistente'); } catch (e) {} } };
})();
