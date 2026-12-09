/* Recorrido "Arma su plan" (tarea 3.4): nombre, 5 preguntas, línea de tiempo, caja, plan y pasaporte.
   Regla: dar algo antes de pedir algo, y usar el nombre del perro en todo. Se guarda en el navegador. */
(() => {
  const D = window.PETLIFE;
  const root = document.getElementById('arma-su-plan');
  if (!D || !root) return;

  const KEY = 'petlife-recorrido', CART = 'petlife-carrito';
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
  const MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const ACT = {
    baja: { txt: 'Tranquilo', ayuda: 'Paseos cortos, mucha siesta', f: 0.85 },
    media: { txt: 'Juguetón', ayuda: 'Juega un rato todos los días', f: 0.93 },
    alta: { txt: 'Muy activo', ayuda: 'Corre, salta y no se cansa', f: 1 }
  };
  const PASOS = ['nombre', 'raza', 'nacimiento', 'peso', 'actividad', 'sensible', 'linea', 'caja', 'plan', 'pasaporte'];
  // Las 10 hojas se agrupan en 5 etapas con nombre: así se ve dónde vas y se puede regresar a una etapa ya contestada
  const ETAPAS = [['Perfil', 0], ['Físico', 3], ['Alimentación', 5], ['Resultados', 6], ['Plan', 8]];
  const etapaDe = i => ETAPAS.reduce((k, [, desde], j) => i >= desde ? j : k, 0);
  const N = window.PetlifeNucleo || { track() {}, porcion: window.PetlifePorcion };

  // ---------- Estado ----------
  const vacio = { nombre: '', raza: '', tam: '', nacimiento: '', peso: null, pesoSug: 6, actividad: '', sensible: [], preferencia: '', restricciones: [], alimentoActual: '', sexo: '', objetivo: '', foto: '', plan: '', paso: 0, max: 0, mascotaId: '', iniciado: false, completado: false };
  let s;
  try { s = Object.assign({}, vacio, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { s = Object.assign({}, vacio); }
  const guardar = () => { try { localStorage.setItem(KEY, JSON.stringify(s)); } catch (e) {} clearTimeout(guardar.t); guardar.t = setTimeout(() => dispatchEvent(new Event('petlife:perro')), 300); }; // los precios de Planes se recalculan

  const esc = t => String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const nombre = () => s.nombre.trim() || 'tu cachorro';
  const nom = () => esc(nombre());
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
  const hoy = new Date();

  // ---------- Cálculos (con datos reales; la porción es una estimación) ----------
  const edadMeses = () => N.edadMeses(s.nacimiento);
  const edadTxt = () => { const e = edadMeses(); return e === null ? '' : e < 1 ? 'Menos de un mes' : e === 1 ? '1 mes' : e + ' meses'; };
  const L = N.LIM;
  const tam = () => s.tam || 'mediano';
  // Al mestizo se le agrega el tamaño que eligió, porque "Mestizo u otra" solo no dice nada del perro
  const razaTxt = () => s.raza ? s.raza + (s.raza === 'Mestizo u otra' && s.tam ? (s.tam === 'pequeno' ? ', pequeño' : ', mediano') : '') : '';
  function alimentoActual() {
    const a = D.alimento[tam()], e = edadMeses();
    if (e !== null && e >= a.hastaMeses) {
      const ad = D.adulto[tam()];
      return Object.assign({ adulto: true, comparar: ad.precio, compararNota: 'con el precio de ' + ad.fuente }, ad);
    }
    return a;
  }
  // Calibrada con el dato de Max (12.4 kg, 8 meses, muy activo: 214 g al día, tabla de Royal Canin).
  // La regla vive en nucleo.js para que el configurador, el asistente y Mi PetLife den la misma cifra
  const porcion = N.porcion;
  const gramos = () => porcion(s.peso || 10, edadMeses(), s.actividad);
  function fechaMes(base, sumar) { return new Date(base.getFullYear(), base.getMonth() + sumar, 1); }
  const nacio = () => { const [y, m] = s.nacimiento.split('-').map(Number); return new Date(y, m - 1, 1); };
  const fmtMes = d => MESES_L[d.getMonth()] + ' ' + d.getFullYear();

  function eventos() {
    if (!s.nacimiento) return [];
    const n = nacio(), a = D.alimento[tam()], ad = D.adulto[tam()], ev = [];
    ev.push({ d: n, t: 'Nace ' + nombre(), tipo: '' });
    ev.push({ d: fechaMes(n, 4), t: 'Empieza a cambiar los dientes', x: 'Más o menos de los 4 a los 6 meses. El premio dental le ayuda.', tipo: '' });
    ev.push({ d: fechaMes(n, 6), t: 'Pregunta por la esterilización', x: 'Tu veterinario te dice cuándo es buen momento.', tipo: '' });
    ev.push({ d: fechaMes(n, a.hastaMeses), t: 'Pasa a comida de adulto', x: ad.marca + ' ' + ad.nombre + ', cambiándola poco a poco en una semana.', tipo: 'cambio' });
    ev.push({ d: fechaMes(n, 12), t: 'Cumple un año', tipo: '' });
    const primera = new Date(hoy.getFullYear(), hoy.getMonth(), hoy.getDate() + 5);
    ev.push({ d: primera, t: 'Llega su primera caja', x: 'Fecha estimada, en Hermosillo.', tipo: 'caja', dia: true });
    // Cada caja trae un bulto: llega cuando el anterior está por acabarse
    const dias = Math.max(14, Math.round(a.kg * 1000 / gramos()));
    for (let i = 1; i * dias <= 400; i++) ev.push({ d: new Date(primera.getFullYear(), primera.getMonth(), primera.getDate() + i * dias), t: 'Llega su caja', x: `Su bulto le dura unos ${dias} días.`, tipo: 'caja' });
    return ev.sort((p, q) => p.d - q.d);
  }

  // ---------- Plantilla ----------
  root.innerHTML = `
    <div class="plan-head">
      <div style="flex:1 1 20rem">
        <p class="label">Arma su plan</p>
        <h2 id="plan-titulo">Conozcamos a <span data-nombre>tu cachorro</span></h2>
        <p class="nota" style="margin-top:.6rem">Prototipo: la porción, la línea de tiempo y la caja se calculan con reglas fijas y datos públicos. Todavía no es una IA ni una app. Por ahora PetLife es solo para perros.</p>
      </div>
      <ol class="etapas" aria-label="Etapas">${ETAPAS.map(([t], j) => `<li><button type="button" data-etapa="${j}"><span class="et-n" aria-hidden="true">${j + 1}</span><span class="et-t">${t}</span></button></li>`).join('')}</ol>
      <button class="saltar" type="button">Prefiero ver los planes</button>
    </div>
    <div class="plan-body">
      <div>
        <div class="viewport"><div class="track"></div></div>
        <div class="plan-nav">
          <button class="btn2 atras" type="button">Atrás</button>
          <span class="contador sr" aria-live="polite"></span>
        </div>
      </div>
      <aside class="ficha" aria-label="Ficha de tu cachorro">
        <div class="max"><img src="media/max.svg" alt=""><span class="placa"></span></div>
        <dl></dl>
      </aside>
    </div>
    <div class="aviso" role="status"><span></span><button type="button">Ver carrito</button></div>`;

  const track = root.querySelector('.track'), viewport = root.querySelector('.viewport');
  const btnAtras = root.querySelector('.atras'), contador = root.querySelector('.contador');
  const etapasBtn = [...root.querySelectorAll('.etapas button')];
  const placa = root.querySelector('.placa'), maxIl = root.querySelector('.max'), fichaDl = root.querySelector('.ficha dl');

  const razaChips = D.razas.map(r => `<button class="chip" type="button" data-raza="${esc(r.nombre)}" aria-pressed="false">${esc(r.nombre)}</button>`).join('');
  track.innerHTML = `
    <article class="sheet" data-paso="nombre">
      <p class="paso">Empecemos</p>
      <h3>¿Cómo se llama?</h3>
      <p class="ayuda">Con su nombre armamos su plan, su línea de tiempo y su pasaporte.</p>
      <form class="f-nombre" novalidate><input class="campo" name="nombre" maxlength="20" autocomplete="off" placeholder="Por ejemplo, Max" aria-label="Nombre de tu cachorro" aria-describedby="r-e-nombre">
      <p class="r-error" id="r-e-nombre" role="alert" hidden>Escribe su nombre para empezar.</p>
      <div class="r-foto"><span class="r-foto-v" aria-hidden="true"></span><label class="btn2 r-foto-b">Agregar una foto <small>(opcional)</small><input type="file" accept="image/*" class="sr"></label>
        <button class="saltar r-foto-q" type="button" hidden>Quitar foto</button></div>
      <p class="nota">La foto se reduce a 320 px y se queda solo en este navegador.</p>
      <div class="pie"><button class="btn" type="submit">Empezar</button></div></form>
    </article>
    <article class="sheet" data-paso="raza">
      <p class="paso">Pregunta 1 de 5</p>
      <h3>¿De qué raza es <span data-nombre></span>?</h3>
      <p class="ayuda">Nos dice de qué tamaño será de adulto, y eso cambia su alimento.</p>
      <div class="chips razas">${razaChips}</div>
      <div class="tamano" hidden>
        <p class="ayuda" style="margin:0 0 .75rem">¿De qué tamaño será de adulto?</p>
        <div class="chips"><button class="chip" type="button" data-tam="pequeno" aria-pressed="false">Pequeño<small>Hasta 10 kg</small></button>
        <button class="chip" type="button" data-tam="mediano" aria-pressed="false">Mediano<small>De 10 a 25 kg</small></button></div>
      </div>
    </article>
    <article class="sheet" data-paso="nacimiento">
      <p class="paso">Pregunta 2 de 5</p>
      <h3>¿Cuándo nació <span data-nombre></span>?</h3>
      <p class="ayuda">Con el mes basta. Así sabemos en qué etapa va y cuándo le toca cada cambio.</p>
      <input class="campo f-nac" type="month" placeholder="2026-03" aria-label="Mes y año de nacimiento">
      <p class="ayuda edad" style="margin-top:1rem" aria-live="polite"></p>
      <p class="r-sub" id="r-sexo">¿Es macho o hembra? <small>(opcional, no cambia su porción)</small></p>
      <div class="chips" role="group" aria-labelledby="r-sexo">${Object.entries(D.sexos).map(([k, t]) => `<button class="chip" type="button" data-sexo="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      <div class="pie"><button class="btn sig" type="button" disabled>Siguiente</button></div>
    </article>
    <article class="sheet" data-paso="peso">
      <p class="paso">Pregunta 3 de 5</p>
      <h3>¿Cuánto pesa hoy?</h3>
      <p class="ayuda">Si no lo sabes exacto, un aproximado está bien. Con esto calculamos su porción.</p>
      <div class="peso"><input class="f-peso" type="range" min="0.5" max="25" step="0.1" aria-label="Peso en kilos" aria-describedby="r-peso-nota">
        <label class="peso-n"><input class="campo f-peso-n" type="number" step="0.1" inputmode="decimal" aria-label="Peso en kilos, escrito" aria-describedby="r-peso-nota"><span aria-hidden="true">kg</span></label></div>
      <p class="ayuda peso-nota" id="r-peso-nota" aria-live="polite"></p>
      <p class="r-error r-e-peso" role="alert" hidden></p>
      <div class="pie"><button class="btn sig" type="button">Siguiente</button></div>
    </article>
    <article class="sheet" data-paso="actividad">
      <p class="paso">Pregunta 4 de 5</p>
      <h3>¿Qué tan activo es <span data-nombre></span>?</h3>
      <p class="ayuda">Un perro que corre todo el día necesita un poco más de comida.</p>
      <div class="chips grande">${Object.entries(ACT).map(([k, a]) => `<button class="chip" type="button" data-act="${k}" aria-pressed="false">${a.txt}<small>${a.ayuda}</small></button>`).join('')}</div>
    </article>
    <article class="sheet" data-paso="sensible">
      <p class="paso">Pregunta 5 de 5 · Alimentación</p>
      <h3>¿Hay algo que no le caiga bien?</h3>
      <p class="ayuda">Puedes elegir más de una. Si no estás seguro, tu veterinario te puede decir.</p>
      <div class="chips sens" role="group" aria-label="No le cae bien">
        <button class="chip" type="button" data-sens="res" aria-pressed="false">Res</button>
        <button class="chip" type="button" data-sens="pollo" aria-pressed="false">Pollo</button>
        <button class="chip" type="button" data-sens="nada" aria-pressed="false">Nada, que yo sepa</button>
      </div>
      <details class="r-mas"><summary>Más detalles <small>(opcional · no cambian su porción)</small></summary>
      <p class="r-sub" id="r-pref">¿Prefieres alguna proteína?</p>
      <div class="chips" role="group" aria-labelledby="r-pref">
        <button class="chip" type="button" data-pref="pollo" aria-pressed="false">Pollo</button>
        <button class="chip" type="button" data-pref="cordero" aria-pressed="false">Cordero</button>
        <button class="chip" type="button" data-pref="" aria-pressed="false">Sin preferencia</button>
      </div>
      <p class="r-sub" id="r-restr">¿Alguna indicación especial?</p>
      <div class="chips" role="group" aria-labelledby="r-restr">
        <button class="chip" type="button" data-restr="sin-granos" aria-pressed="false">Sin granos</button>
        <button class="chip" type="button" data-restr="veterinaria" aria-pressed="false">Dieta indicada por su veterinario</button>
      </div>
      <p class="r-sub" id="r-obj">¿Qué buscas para <span data-nombre></span>?</p>
      <div class="chips" role="group" aria-labelledby="r-obj">${Object.entries(D.objetivos).map(([k, t]) => `<button class="chip" type="button" data-obj="${k}" aria-pressed="false">${t}</button>`).join('')}</div>
      <p class="ayuda r-obj-vet" role="status" hidden>Eso lo indica su veterinario: la porción que calculamos es para mantenerlo en su peso. Pregúntale cuánto darle y ajústalo en Mi PetLife.</p>
      <label class="r-sub r-actual">¿Qué come hoy?<input class="campo" name="alimento-actual" maxlength="60" autocomplete="off" placeholder="Por ejemplo, la croqueta que le dio el criador"></label>
      </details>
      <p class="r-error r-e-sens" role="alert" hidden>Elige al menos una opción en "no le cae bien" (puede ser "Nada, que yo sepa").</p>
      <div class="pie"><button class="btn sig" type="button"><span>Ver el año de <span data-nombre></span></span></button></div>
    </article>
    <article class="sheet" data-paso="linea">
      <p class="paso">Su línea de tiempo</p>
      <h3>El año de <span data-nombre></span></h3>
      <p class="ayuda">Desliza por los meses. Cada caja llega ajustada a lo que le toca.</p>
      <div class="linea"><div class="meses"></div></div>
      <p class="nota">Fechas aproximadas. La app recomienda; tu veterinario decide.</p>
      <div class="pie"><button class="btn sig" type="button">Ver su caja</button></div>
    </article>
    <article class="sheet" data-paso="caja">
      <p class="paso">Su caja</p>
      <h3>La caja de <span data-nombre></span></h3>
      <div class="caja-cont"></div>
      <div class="pie"><button class="btn sig" type="button">Elegir su plan</button></div>
    </article>
    <article class="sheet" data-paso="plan">
      <p class="paso">Su plan</p>
      <h3>Elige cómo quieres cuidarlo</h3>
      <div class="plan-cont"></div>
    </article>
    <article class="sheet" data-paso="pasaporte">
      <p class="paso">Listo</p>
      <h3>El pasaporte de <span data-nombre></span></h3>
      <p class="ayuda">Su ficha para guardar o compartir: su etapa y lo que viene.</p>
      <div class="pas-cont"></div>
      <div class="pie" style="justify-content:center"><button class="btn descargar" type="button">Descargar pasaporte</button>
      <button class="btn2 r-guardar" type="button">Guardar en Mi PetLife</button>
      <button class="saltar reiniciar" type="button">Empezar con otro perro</button></div>
    </article>`;
  const sheets = [...track.children];
  const hoja = id => sheets[PASOS.indexOf(id)];
  // Los botones de las preguntas cambian a "Listo, volver" cuando se está corrigiendo una respuesta
  sheets.slice(0, 6).forEach(sh => { const b = sh.querySelector('.pie .btn'); if (b) b.innerHTML = `<span class="t-def">${b.innerHTML}</span><span hidden>Listo, volver</span>`; });

  // ---------- Vista que reacciona a cada respuesta ----------
  function pintarNombre() {
    root.querySelectorAll('[data-nombre]').forEach(el => { el.textContent = nombre(); });
    placa.textContent = s.nombre.trim() || 'Tu perro';
    const navBtn = document.querySelector('.btn-nav');
    if (navBtn) navBtn.textContent = s.nombre.trim() ? 'El plan de ' + s.nombre.trim() : 'Arma su plan';
  }
  let fichaPrev = {};
  // En qué pregunta se contesta cada renglón del resumen
  const PREGUNTA = { Raza: 'raza', Edad: 'nacimiento', Sexo: 'nacimiento', Peso: 'peso', Actividad: 'actividad', 'No le cae bien': 'sensible', Prefiere: 'sensible', 'Indicación': 'sensible', Objetivo: 'sensible' };
  root.addEventListener('click', e => {
    const b = e.target.closest('.ficha-ir'); if (!b) return;
    saltarA(+b.dataset.ir); // ir() deja el foco en la pregunta
  });
  function pintarFicha() {
    const e = edadMeses();
    const filas = [
      ['Raza', razaTxt()],
      ['Edad', edadTxt()],
      ...(s.sexo ? [['Sexo', D.sexos[s.sexo]]] : []),
      ['Peso', s.peso ? s.peso.toFixed(1) + ' kg' : ''],
      ['Actividad', s.actividad ? ACT[s.actividad].txt : ''],
      ['No le cae bien', s.sensible.length ? s.sensible.map(x => x === 'nada' ? 'Nada' : x[0].toUpperCase() + x.slice(1)).join(', ') : ''],
      ...(s.preferencia ? [['Prefiere', s.preferencia === 'pollo' ? 'Pollo' : 'Cordero']] : []),
      ...(s.restricciones.length ? [['Indicación', s.restricciones.map(x => RESTR[x]).join(', ')]] : []),
      ...(s.objetivo ? [['Objetivo', D.objetivos[s.objetivo]]] : [])
    ];
    // Cada respuesta ya dada es un botón que regresa a su pregunta para corregirla
    fichaDl.innerHTML = filas.map(([k, v]) => {
      const i = PASOS.indexOf(PREGUNTA[k]);
      const dato = v && i >= 0 && i <= s.max ? `<button class="ficha-ir" type="button" data-ir="${i}" aria-label="Cambiar ${k.toLowerCase()}: ${esc(v)}">${esc(v)}</button>` : v ? esc(v) : 'Por contestar';
      return `<dt>${k}</dt><dd class="${v ? (fichaPrev[k] !== v ? 'nuevo' : '') : 'vacio'}">${dato}</dd>`;
    }).join('');
    fichaPrev = Object.fromEntries(filas);
    // Max crece o se achica con el peso, en vivo
    maxIl.querySelector('img').src = s.foto || 'media/max.svg';
    maxIl.classList.toggle('con-foto', !!s.foto);
    const k = s.peso || 10;
    maxIl.style.transform = `scale(${(0.62 + Math.min(1, k / 25) * 0.5).toFixed(3)})`;
  }
  // Etapas: la actual se marca, las completas llevan palomita y solo se puede saltar a las que ya se alcanzaron
  function pintarHuellas() {
    const actual = etapaDe(s.paso);
    const completa = [!!(s.nombre.trim() && s.raza && s.tam && s.nacimiento), !!(s.peso && s.actividad), s.sensible.length > 0, s.max >= PASOS.indexOf('plan'), !!s.plan && s.max >= PASOS.indexOf('pasaporte')];
    etapasBtn.forEach((b, j) => {
      const alcanzada = ETAPAS[j][1] <= s.max;
      b.disabled = !alcanzada;
      b.classList.toggle('hecho', completa[j] && j !== actual);
      if (j === actual) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
      b.setAttribute('aria-label', `${ETAPAS[j][0]}, etapa ${j + 1} de ${ETAPAS.length}${j === actual ? ', actual' : completa[j] ? ', completa' : alcanzada ? '' : ', todavía no disponible'}`);
    });
  }

  const RESTR = { 'sin-granos': 'Sin granos', veterinaria: 'Dieta del veterinario' };
  // ---------- Pasos con contenido calculado ----------
  function pintarLinea() {
    const cont = hoja('linea').querySelector('.meses');
    if (!s.nacimiento) { cont.innerHTML = ''; return; }
    const ev = eventos(), n = nacio();
    const inicio = n, fin = fechaMes(n, Math.max(13, (edadMeses() || 0) + 6));
    let html = '';
    for (let d = new Date(inicio); d <= fin; d = fechaMes(d, 1)) {
      const esHoy = d.getFullYear() === hoy.getFullYear() && d.getMonth() === hoy.getMonth();
      const pasado = d < new Date(hoy.getFullYear(), hoy.getMonth(), 1);
      const del = ev.filter(e => e.d.getFullYear() === d.getFullYear() && e.d.getMonth() === d.getMonth());
      html += `<div class="mes${esHoy ? ' hoy' : ''}${pasado ? ' pasado' : ''}"><span class="nombre-mes">${esHoy ? 'Hoy · ' : ''}${MESES[d.getMonth()]} ${d.getFullYear()}</span>
        ${del.map(e => `<div class="evento ${e.tipo}"><b>${esc(e.t)}</b>${e.x ? `<small>${esc(e.x)}</small>` : ''}</div>`).join('')}</div>`;
    }
    cont.innerHTML = html;
  }
  function carta(p, extra) {
    const enlace = ` · fuente: ${esc(p.fuente)}`; // sin enlace dentro del botón que voltea (un control no puede llevar otro adentro); el enlace a la tienda está en la ficha completa
    return `<button class="carta" type="button" aria-pressed="false" aria-label="${esc(p.marca + ' ' + p.nombre)}, voltear">
      <span class="caras">
        <span class="cara">${p.img ? `<img class="foto-prod" src="${p.img}" alt="" loading="lazy" width="800" height="800">` : `<span class="icono" aria-hidden="true">${esc(p.marca[0])}</span>`}
          <span class="marca">${esc(p.marca)}</span><span class="nom">${esc(p.nombre)}</span><span class="pres">${esc(p.presentacion)}${extra ? ' · ' + extra : ''}</span>
          <span class="precio">${pesos(p.precio)} en tienda</span><span class="voltea">Voltear</span></span>
        <span class="cara atras"><span class="marca" style="color:color-mix(in srgb,var(--on-accent) 75%,transparent)">Para qué</span>
          <p>${esc(p.paraQue || '')}</p>
          <span class="fuente">Precio de tienda ${pesos(p.precio)}, consultado el ${p.fecha || '28 oct 2026'}${enlace}.${p.img ? ' Foto de la tienda.' : ''}</span></span>
      </span></button>`;
  }
  const ira = (paso, txt) => `<button class="ficha-ir" type="button" data-ir="${PASOS.indexOf(paso)}" aria-label="Cambiar ${paso === 'nacimiento' ? 'edad' : paso}: ${esc(txt)}">${esc(txt)}</button>`;
  function pintarCaja() {
    const a = alimentoActual(), g = gramos();
    // Disponibles que no vienen en su caja: hoy, el alimento de adulto para tenerlo listo (a un perro adulto no se le ofrece el de cachorro)
    const enCaja = new Set([a.id, ...D.consumibles.map(p => p.id), ...D.kit.map(p => p.id)]);
    const extras = a.adulto ? [] : [D.adulto[tam()]].filter(p => p.id && !enCaja.has(p.id));
    const avisos = [];
    // El aviso sale de la lista de ingredientes publicada (fichas.res); no hay alimento de adulto sin res en el catálogo, así que no se promete uno
    const res = window.PETLIFE.fichas?.[a.id]?.res;
    if (s.sensible.includes('res')) avisos.push(res === 'si' ? `Ojo: este alimento lleva res (vísceras de res, según su lista de ingredientes). Como a ${nombre()} no le cae bien, pregúntale a tu veterinario qué alimento darle antes de pedir la caja.` : res === 'no' ? 'Sin res, según su lista de ingredientes publicada.' : 'Revisamos que su alimento no lleve res antes de enviarlo.');
    if (s.sensible.includes('pollo')) avisos.push('Su alimento y sus premios llevan pollo. Antes de la primera caja lo revisamos con tu veterinario y los cambiamos.');
    if (a.adulto) avisos.push(`${nombre()} ya tiene edad de comida de adulto, así que su caja trae alimento de adulto.`);
    if (s.restricciones.includes('veterinaria')) avisos.push(`Si su veterinario le indicó una dieta, sigue esa indicación. No cambies su alimento por el de la caja sin preguntarle; esta porción es solo una estimación.`);
    const grano = n => (n.match(/arroz integral|avena|arroz|trigo|ma[ií]z|cebada/i) || ['granos'])[0];
    if (s.restricciones.includes('sin-granos')) avisos.push(`Los alimentos que manejamos llevan granos: el de cachorro, ${grano(D.alimento[tam()].nombre)}; el de adulto, ${grano(D.adulto[tam()].nombre)}. Por ahora no tenemos una opción sin granos.`);
    if (s.preferencia && !a.nombre.toLowerCase().includes(s.preferencia)) avisos.push(`Prefieres ${s.preferencia}, pero el alimento que le toca ahora es ${a.marca} ${a.nombre}. Por ahora no manejamos otra opción para su etapa.`);
    if (s.alimentoActual.trim()) avisos.push(`Hoy come "${s.alimentoActual.trim()}". Haz el cambio poco a poco, en unos 7 días, mezclando cada vez más del nuevo.`);
    hoja('caja').querySelector('.caja-cont').innerHTML = `
      <div class="porcion"><span>Su porción</span><strong>${g} g al día</strong><span>${(g * 30 / 1000).toFixed(1)} kg al mes · un bulto le dura unos ${cot('esencial').dias} días</span></div>
      <p class="calculo">Calculada con su peso (${ira('peso', s.peso ? s.peso.toFixed(1) + ' kg' : '—')}), su edad (${ira('nacimiento', edadTxt().toLowerCase() || '—')}) y su actividad (${ira('actividad', s.actividad ? ACT[s.actividad].txt.toLowerCase() : '—')}).
        Su raza (${ira('raza', razaTxt() || '—')}) define su alimento. El sexo, la proteína preferida y el objetivo no cambian la porción.</p>
      <p class="nota" style="margin:0 0 1rem">Es una estimación: confírmala con la tabla de la bolsa y con tu veterinario. Toca un dato para cambiarlo.</p>
      ${avisos.length ? `<div class="avisos">${avisos.map(t => `<p>${esc(t)}</p>`).join('')}</div>` : ''}
      <p class="nota" style="margin:0 0 .5rem">Con el <b>plan Esencial</b> su caja trae su alimento. Con el <b>plan Compañía</b> trae lo mismo, más premios, cuidado dental, bolsas y un kit de bienvenida. <a href="#la-caja">Ver todos los productos</a>.</p>
      <div class="grupo"><h4>Plan Esencial y plan Compañía · su alimento</h4><div class="cartas">${carta(a)}</div></div>
      <div class="grupo"><h4>Solo plan Compañía · en cada caja</h4><div class="cartas">${cot('compania').consumibles.map(x => carta(D.consumibles.find(p => p.id === x.id), `${x.cantidad} por caja`)).join('')}</div></div>
      <div class="grupo"><h4>Solo plan Compañía · kit de bienvenida, en la primera caja</h4><div class="cartas">${D.kit.map(p => carta(p)).join('')}</div></div>
      ${extras.length ? `<div class="grupo"><h4>¿Deseas agregar algo más?</h4>
        <p class="nota" style="margin:-.25rem 0 .75rem">Estos productos están disponibles y no vienen en su caja. Se compran sueltos.</p>
        <div class="cartas">${extras.map(p => `<div class="prod">${carta(p, p.id === D.adulto[tam()].id ? 'para cuando cumpla ' + D.alimento[tam()].hastaMeses + ' meses' : '')}<button class="btn2 agregar-extra" type="button" data-id="${p.id}">Agregar · ${pesos(p.precio)}</button></div>`).join('')}</div></div>` : ''}
      <p class="legal-marcas">Productos reales con precio de tienda publicado. Las marcas son propiedad de sus dueños. PetLife es un proyecto académico y no tiene relación comercial con ellas.</p>`;
  }
  // Planes: se cobra por caja y la caja sale cuando se le acaba el bulto. El precio sale de cotizar() (nucleo.js)
  const cot = k => N.cotizar(k, N.perroDe(s));
  function pintarPlan() {
    const tarjeta = k => {
      const q = cot(k), p = q.plan, max = Math.max(q.precio, q.tienda), dif = q.tienda - q.precio;
      return `<button class="tplan" type="button" data-plan="${k}" aria-pressed="${s.plan === k}">
        <h4>${p.nombre}</h4><p class="linea-plan">${p.linea}</p>
        <p class="pr">${pesos(q.precio)} <small>por caja</small></p>
        <p class="pr-frec">Se cobra y llega cada ${q.dias} días<br><small>Equivale a unos ${pesos(q.mensual)} al mes</small></p>
        ${q.kit ? `<p class="pr-kit">Más el kit de bienvenida, ${pesos(q.kit.precio)}, solo en la primera caja</p>` : ''}
        <div class="comparar"><div class="barras">
          <div class="barra pl"><span>Con PetLife</span><i style="transform:scaleX(${(q.precio / max).toFixed(3)})"></i><span>${pesos(q.precio)}</span></div>
          <div class="barra"><span>Comprarlo tú</span><i style="transform:scaleX(${(q.tienda / max).toFixed(3)})"></i><span>${pesos(q.tienda)}</span></div></div>
          ${dif > 0 ? `<b>${pesos(dif)} menos por caja</b>, y llega ajustado a su etapa.` : `<b>${pesos(-dif)} más por caja</b> que comprarlo tú, a cambio de que llegue solo, a tiempo y ajustado a su etapa.`}
        </div></button>`;
    };
    hoja('plan').querySelector('.plan-cont').innerHTML = `
      <div class="planes">${tarjeta('esencial')}${tarjeta('compania')}</div>
      <p class="nota">"Comprarlo tú": lo mismo que trae una caja, con los precios publicados por Pet Markt y Petco y el envío de $353. Precio de la caja = costo de lo que trae (a precio de revendedor) y del envío, más 25 % de margen y la comisión del cobro. <a href="confianza.html#precios">Cómo calculamos el precio</a>.</p>
      ${s.plan ? resumenSus() : '<p class="r-error r-e-plan" role="alert" hidden>Elige un plan para continuar.</p>'}
      <div class="plan-acciones"><button class="btn pagar" type="button">Continuar al pago</button>
        <button class="btn2 agregar" type="button">Solo agregar al carrito</button>
        <button class="saltar sig" type="button">Ver su pasaporte</button></div>
      <p class="legal-linea">Precios en pesos, con IVA incluido. Te avisamos al menos 5 días antes de cada cobro y cancelas cuando quieras.</p>`;
  }
  // Resumen antes de pagar: qué trae, cada cuánto llega, cuánto y cada cuánto se cobra
  function resumenSus() {
    const q = cot(s.plan);
    const trae = [`${q.alimento.marca} ${q.alimento.nombre}, ${q.alimento.presentacion.toLowerCase()}`, ...q.consumibles.map(x => `${x.nombre} × ${x.cantidad}`)];
    return `<div class="r-resumen"><h4>Resumen de su suscripción</h4><dl>
      <dt>Plan</dt><dd>${esc(q.plan.nombre)} para ${nom()}</dd>
      <dt>Cada caja trae</dt><dd>${trae.map(esc).join('; ')}${q.kit ? `; en la primera, también el kit de bienvenida (${q.kit.items.length} productos)` : ''}</dd>
      <dt>Entrega</dt><dd>Una caja cada ${q.dias} días, cuando su bulto está por acabarse (${q.g} g al día, estimado)</dd>
      <dt>Cobro</dt><dd>${pesos(q.precio)} por caja, al salir cada caja${q.kit ? `; la primera suma ${pesos(q.kit.precio)} del kit (${pesos(q.primera)} en total)` : ''}. Hoy no se cobra: queda pendiente de pago porque aún no hay pasarela conectada.</dd>
    </dl><button class="saltar r-guardar" type="button">${s.mascotaId ? 'Guardado en Mi PetLife · actualizar' : 'Guardar a ' + nom() + ' en Mi PetLife'}</button></div>`;
  }
  async function guardarMascota(btn) {
    if (!window.PetlifeNucleo) return;
    const m = await N.guardarMascota({ id: s.mascotaId || undefined, nombre: s.nombre.trim(), raza: s.raza, tam: s.tam, nacimiento: s.nacimiento, peso: s.peso,
      actividad: s.actividad, sensible: s.sensible, preferencia: s.preferencia, restricciones: s.restricciones, alimentoActual: s.alimentoActual, sexo: s.sexo, objetivo: s.objetivo, foto: s.foto, plan: s.plan }).catch(() => null);
    if (m) { s.mascotaId = m.id; guardar(); }
    if (btn) btn.innerHTML = m ? `Guardado en <a href="mi-petlife.html#mascotas">Mi PetLife</a>` : 'No se pudo guardar. Inténtalo de nuevo.';
  }
  function etapa() {
    const e = edadMeses(), a = D.alimento[tam()];
    if (e === null) return '';
    return e >= a.hastaMeses ? 'Adulto joven' : 'Cachorro, ' + (e === 1 ? '1 mes' : Math.max(0, e) + ' meses');
  }
  function proximos() {
    const desde = new Date(hoy.getFullYear(), hoy.getMonth(), 1);
    return eventos().filter(e => e.d >= desde && !/^Llega su caja$/.test(e.t)).slice(0, 3);
  }
  function pintarPasaporte() {
    const plan = s.plan ? D.planes[s.plan].nombre : 'Por elegir';
    hoja('pasaporte').querySelector('.pas-cont').innerHTML = `
      <div class="pasaporte">
        <div class="pas-top pz" style="transition-delay:0ms"><img src="media/logo.svg" alt="PetLife"><span>Pasaporte</span></div>
        <div class="pas-id pz" style="transition-delay:150ms"><div class="foto${s.foto ? ' real' : ''}"><img src="${s.foto || 'media/max.svg'}" alt=""></div>
          <div><h4>${nom()}</h4><p>${s.raza ? `<span>${esc(razaTxt())}</span>` : ''}<span>${esc(etapa())}</span></p></div></div>
        <dl class="pas-datos pz" style="transition-delay:300ms">
          <div><dt>Nació</dt><dd>${s.nacimiento ? fmtMes(nacio()) : '—'}</dd></div>
          <div><dt>Peso</dt><dd>${s.peso ? s.peso.toFixed(1) + ' kg' : '—'}</dd></div>
          <div><dt>Su porción</dt><dd>${gramos()} g al día</dd></div>
          <div><dt>Plan</dt><dd>${plan}</dd></div>
        </dl>
        <div class="pas-prox pz" style="transition-delay:450ms"><h5>Lo que viene</h5><ol>
          ${proximos().map(e => `<li><span>${e.dia ? e.d.getDate() + ' ' : ''}${MESES[e.d.getMonth()]} ${e.d.getFullYear()}</span>${esc(e.t)}</li>`).join('')}</ol></div>
        <div class="sello" aria-hidden="true">PetLife<br>Hermosillo<br>${MESES[hoy.getMonth()]} ${hoy.getFullYear()}</div>
        <p class="pas-pie pz" style="transition-delay:600ms">La app recomienda; tu veterinario decide.</p>
      </div>`;
  }

  // ---------- Hojas que se deslizan (resortes de apple-design) ----------
  let x = 0, v = 0, objetivo = 0, anim = 0, ancho = 1;
  function medir() { ancho = viewport.clientWidth || 1; }
  function resorte(damping, response) {
    cancelAnimationFrame(anim);
    if (reduce.matches) { x = objetivo; v = 0; track.style.transform = `translate3d(${x}px,0,0)`; return; }
    const w = 2 * Math.PI / response;
    let last = performance.now();
    const tick = now => {
      // Pasos fijos de 1/240 s: el resorte avanza igual aunque el navegador dé pocos cuadros
      let dt = Math.min(0.25, (now - last) / 1000); last = now;
      while (dt > 0) {
        const h = Math.min(dt, 1 / 240);
        const a = w * w * (objetivo - x) - 2 * damping * w * v;
        v += a * h; x += v * h; dt -= h;
      }
      if (Math.abs(objetivo - x) < 0.3 && Math.abs(v) < 5) { x = objetivo; v = 0; }
      track.style.transform = `translate3d(${x}px,0,0)`;
      if (x !== objetivo || v !== 0) anim = requestAnimationFrame(tick);
    };
    anim = requestAnimationFrame(tick);
  }
  function altura() {
    const h = sheets[s.paso].offsetHeight;
    viewport.style.height = h + 'px';
  }
  function ir(i, opts = {}) {
    i = Math.max(0, Math.min(PASOS.length - 1, i));
    if (i > s.max) return;
    const etapaAntes = etapaDe(s.paso);
    s.paso = i;
    const id = PASOS[i];
    if (etapaDe(i) !== etapaAntes) N.track('configurador_paso', { etapa: ETAPAS[etapaDe(i)][0] });
    if (id === 'pasaporte' && !s.completado) { s.completado = true; N.track('configurador_completado', { plan: s.plan || 'ninguno' }); }
    guardar();
    if (id === 'linea') pintarLinea();
    if (id === 'caja') pintarCaja();
    if (id === 'plan') pintarPlan();
    if (id === 'pasaporte') pintarPasaporte();
    if (id === 'peso') pintarPeso();
    sheets.forEach((sh, k) => {
      const act = k === i;
      sh.classList.toggle('activa', act);
      sh.toggleAttribute('inert', !act);
      sh.setAttribute('aria-hidden', String(!act));
    });
    root.classList.toggle('ancho', i >= PASOS.indexOf('linea'));
    medir();
    objetivo = -i * ancho;
    if (opts.instante) { cancelAnimationFrame(anim); x = objetivo; v = 0; track.style.transform = `translate3d(${x}px,0,0)`; }
    else resorte(opts.impulso ? 0.8 : 1, opts.impulso ? 0.3 : 0.4);
    btnAtras.style.visibility = i === 0 ? 'hidden' : 'visible';
    const preg = PASOS.indexOf(id) - 1; // raza..sensible son las preguntas 1 a 5
    contador.textContent = `${ETAPAS[etapaDe(i)][0]}${preg >= 0 && preg < 5 ? `, pregunta ${preg + 1} de 5` : ''}`;
    if (volver !== null && i >= volver) volver = null;
    root.querySelectorAll('.t-def').forEach(sp => { const k = sheets.indexOf(sp.closest('.sheet')); const v = volver !== null && volver > k; sp.hidden = v; sp.nextElementSibling.hidden = !v; });
    pintarHuellas();
    requestAnimationFrame(altura);
    if (id === 'linea') requestAnimationFrame(() => {
      const h = hoja('linea').querySelector('.mes.hoy'), l = hoja('linea').querySelector('.linea');
      if (h) l.scrollLeft = Math.max(0, h.offsetLeft - parseFloat(getComputedStyle(l).paddingLeft) - h.offsetWidth - 12);
    });
    if (opts.foco !== false && i > 0) {
      const f = sheets[i].querySelector('h3');
      if (f) { f.setAttribute('tabindex', '-1'); f.focus({ preventScroll: true }); }
    }
  }
  // Al saltar hacia atrás para corregir (resumen, etapas o "calculada con"), la respuesta regresa a donde estaba
  let volver = null;
  function saltarA(i) { if (i < s.paso && volver === null) volver = s.paso; ir(i); }
  function seguir(desde) {
    if (volver !== null && volver > PASOS.indexOf(desde)) return ir(volver);
    avanzar(desde);
  }
  function avanzar(desde) {
    const i = PASOS.indexOf(desde) + 1;
    s.max = Math.max(s.max, i); guardar();
    ir(i);
  }

  // Arrastre con el dedo o el mouse: 1:1, goma en los bordes, proyección de impulso
  let drag = null;
  const rubber = (o, dim, c = 0.55) => (o * dim * c) / (dim + c * Math.abs(o));
  track.addEventListener('pointerdown', e => {
    if (e.button !== 0 || e.target.closest('input,textarea,.linea,a')) return;
    drag = { id: e.pointerId, x0: e.clientX, y0: e.clientY, base: x, hist: [[e.timeStamp, e.clientX]], activo: false };
  });
  track.addEventListener('pointermove', e => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x0, dy = e.clientY - drag.y0;
    if (!drag.activo) {
      if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { drag = null; return; }
      if (Math.abs(dx) < 10) return;
      drag.activo = true; track.setPointerCapture(e.pointerId); track.classList.add('drag');
      cancelAnimationFrame(anim); drag.base = x; drag.x0 = e.clientX;
    }
    const min = -s.max * ancho, mx = 0;
    let nx = drag.base + (e.clientX - drag.x0);
    if (nx > mx) nx = mx + rubber(nx - mx, ancho);
    if (nx < min) nx = min - rubber(min - nx, ancho);
    x = nx; track.style.transform = `translate3d(${x}px,0,0)`;
    drag.hist.push([e.timeStamp, e.clientX]); if (drag.hist.length > 6) drag.hist.shift();
  });
  const soltar = e => {
    if (!drag || e.pointerId !== drag.id) return;
    const d = drag; drag = null; track.classList.remove('drag');
    if (!d.activo) return;
    const [t0, x0] = d.hist[0], [t1, x1] = d.hist[d.hist.length - 1];
    const vel = t1 > t0 ? (x1 - x0) / ((t1 - t0) / 1000) : 0;
    const proy = x + (vel / 1000) * 0.998 / (1 - 0.998);
    const i = Math.round(-proy / ancho);
    v = vel;
    ir(Math.max(0, Math.min(s.max, i)), { impulso: Math.abs(vel) > 300, foco: false });
  };
  track.addEventListener('pointerup', soltar);
  track.addEventListener('pointercancel', soltar);
  track.addEventListener('click', e => { if (track.classList.contains('drag')) e.preventDefault(); }, true);

  // La línea de tiempo se arrastra por los meses con el mouse (con el dedo ya es nativo)
  root.addEventListener('pointerdown', e => {
    const l = e.target.closest('.linea');
    if (!l || e.pointerType !== 'mouse') return;
    const sx = e.clientX, sl = l.scrollLeft;
    l.classList.add('drag');
    const mv = ev => { l.scrollLeft = sl - (ev.clientX - sx); };
    const up = () => { l.classList.remove('drag'); removeEventListener('pointermove', mv); removeEventListener('pointerup', up); };
    addEventListener('pointermove', mv); addEventListener('pointerup', up);
  });

  // ---------- Respuestas ----------
  const fNombre = hoja('nombre').querySelector('form'), iNombre = fNombre.nombre;
  iNombre.value = s.nombre;
  const eNombre = hoja('nombre').querySelector('#r-e-nombre');
  iNombre.addEventListener('input', () => { s.nombre = iNombre.value; guardar(); pintarNombre(); if (iNombre.value.trim()) { eNombre.hidden = true; iNombre.removeAttribute('aria-invalid'); } });
  fNombre.addEventListener('submit', e => {
    e.preventDefault();
    if (!iNombre.value.trim()) { eNombre.hidden = false; iNombre.setAttribute('aria-invalid', 'true'); iNombre.focus(); requestAnimationFrame(altura); return; }
    if (!s.iniciado) { s.iniciado = true; N.track('configurador_iniciado'); }
    seguir('nombre');
  });
  // Foto opcional: se reduce a 320 px en el navegador antes de guardarla
  const rFoto = hoja('nombre').querySelector('.r-foto'), vFoto = rFoto.querySelector('.r-foto-v'), qFoto = rFoto.querySelector('.r-foto-q');
  function pintarFoto() {
    vFoto.style.backgroundImage = s.foto ? `url("${s.foto}")` : ''; vFoto.classList.toggle('vacia', !s.foto);
    qFoto.hidden = !s.foto; rFoto.querySelector('.r-foto-b').firstChild.textContent = s.foto ? 'Cambiar foto ' : 'Agregar una foto ';
    pintarFicha();
  }
  rFoto.querySelector('input').addEventListener('change', e => {
    const f = e.target.files && e.target.files[0]; e.target.value = '';
    if (!f || !/^image\//.test(f.type)) return;
    const url = URL.createObjectURL(f), img = new Image();
    img.onload = () => {
      const k = 320 / Math.max(img.width, img.height), cv = document.createElement('canvas');
      cv.width = Math.round(img.width * Math.min(1, k)); cv.height = Math.round(img.height * Math.min(1, k));
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      s.foto = cv.toDataURL('image/jpeg', 0.82); URL.revokeObjectURL(url); guardar(); pintarFoto();
    };
    img.onerror = () => URL.revokeObjectURL(url);
    img.src = url;
  });
  qFoto.addEventListener('click', () => { s.foto = ''; guardar(); pintarFoto(); });

  const hRaza = hoja('raza'), tamBox = hRaza.querySelector('.tamano');
  function pintarRaza() {
    hRaza.querySelectorAll('[data-raza]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.raza === s.raza)));
    hRaza.querySelectorAll('[data-tam]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.tam === s.tam)));
    tamBox.hidden = s.raza !== 'Mestizo u otra';
  }
  let espera = 0;
  const luego = (fn) => { clearTimeout(espera); espera = setTimeout(fn, reduce.matches ? 0 : 380); };
  hRaza.addEventListener('click', e => {
    const b = e.target.closest('[data-raza],[data-tam]');
    if (!b) return;
    if (b.dataset.raza) {
      const r = D.razas.find(x => x.nombre === b.dataset.raza);
      s.raza = r.nombre; s.tam = r.tam || (s.raza === r.nombre ? s.tam : '');
      if (!r.tam) s.tam = '';
      s.pesoSug = r.peso;
    } else s.tam = b.dataset.tam;
    guardar(); pintarRaza(); pintarFicha(); pintarHuellas(); requestAnimationFrame(altura);
    if (s.raza && s.tam) luego(() => seguir('raza'));
  });

  const hNac = hoja('nacimiento'), iNac = hNac.querySelector('.f-nac'), oEdad = hNac.querySelector('.edad'), bNac = hNac.querySelector('.sig');
  iNac.max = `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}`;
  iNac.min = `${hoy.getFullYear() - L.anios}-01`;
  function pintarNac() {
    iNac.value = s.nacimiento;
    const e = edadMeses();
    let t = '';
    if (s.nacimiento && e === null) t = 'Escríbelo con año y mes, por ejemplo 2026-03.';
    else if (e !== null) {
      if (e < 0) t = 'Esa fecha todavía no llega.';
      else if (e > L.anios * 12) t = `Revisa el año: es de hace más de ${L.anios} años.`;
      else if (e < 2) t = `${nombre()} es muy pequeño todavía. La primera caja sale cuando cumpla 2 meses.`;
      else if (e >= D.alimento[tam()].hastaMeses) t = `${nombre()} tiene ${e} meses: ya le toca comida de adulto, y su plan la incluye.`;
      else t = `${nombre()} tiene ${e} meses. Le quedan ${D.alimento[tam()].hastaMeses - e} con comida de cachorro.`;
    }
    oEdad.textContent = t;
    bNac.disabled = e === null || e < 0 || e > L.anios * 12;
    hNac.querySelectorAll('[data-sexo]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.sexo === s.sexo)));
  }
  hNac.addEventListener('click', e => { const b = e.target.closest('[data-sexo]'); if (!b) return; s.sexo = s.sexo === b.dataset.sexo ? '' : b.dataset.sexo; guardar(); pintarNac(); pintarFicha(); });
  iNac.addEventListener('input', () => { s.nacimiento = iNac.value; guardar(); pintarNac(); pintarFicha(); pintarHuellas(); });
  bNac.addEventListener('click', () => seguir('nacimiento'));

  const hPeso = hoja('peso'), iPeso = hPeso.querySelector('.f-peso'), nPeso = hPeso.querySelector('.f-peso-n');
  const notaPeso = hPeso.querySelector('.peso-nota'), ePeso = hPeso.querySelector('.r-e-peso');
  nPeso.min = L.pesoMin; nPeso.max = L.pesoMax;
  ePeso.textContent = `Escribe un peso de ${L.pesoMin} a ${L.pesoMax} kg.`;
  // El deslizador cubre el nicho (hasta 25 kg); escrito se acepta hasta 60 kg, con aviso
  function notaDePeso() {
    const r = D.razas.find(x => x.nombre === s.raza);
    notaPeso.textContent = !s.peso ? `Pusimos ${Number(nPeso.value).toFixed(1)} kg, un peso típico de un cachorro ${r && r.tam ? r.nombre : 'pequeño o mediano'}. Cámbialo por el suyo.`
      : s.peso > L.pesoNicho ? `Más de ${L.pesoNicho} kg: nuestros alimentos son para perros pequeños y medianos. Calculamos su porción, pero pregúntale a su veterinario qué alimento le conviene.` : '';
  }
  const pesoValido = v => v >= L.pesoMin && v <= L.pesoMax;
  function errorPeso(mal) { ePeso.hidden = !mal; if (mal) nPeso.setAttribute('aria-invalid', 'true'); else nPeso.removeAttribute('aria-invalid'); requestAnimationFrame(altura); }
  function pintarPeso() { const v = s.peso || s.pesoSug || 6; iPeso.value = Math.min(v, L.pesoNicho); nPeso.value = (+v).toFixed(1); errorPeso(false); notaDePeso(); }
  function ponerPeso(v) { s.peso = Math.round(v * 10) / 10; guardar(); notaDePeso(); pintarFicha(); pintarHuellas(); }
  iPeso.addEventListener('input', () => { nPeso.value = Number(iPeso.value).toFixed(1); errorPeso(false); ponerPeso(Number(iPeso.value)); });
  nPeso.addEventListener('input', () => { const v = parseFloat(nPeso.value); if (!pesoValido(v)) return; iPeso.value = Math.min(v, L.pesoNicho); errorPeso(false); ponerPeso(v); });
  nPeso.addEventListener('change', () => errorPeso(!pesoValido(parseFloat(nPeso.value))));
  hPeso.querySelector('.sig').addEventListener('click', () => {
    const v = parseFloat(nPeso.value);
    if (!pesoValido(v)) { errorPeso(true); nPeso.focus(); return; }
    ponerPeso(v); seguir('peso');
  });

  const hAct = hoja('actividad');
  const pintarAct = () => hAct.querySelectorAll('[data-act]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.act === s.actividad)));
  hAct.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return;
    s.actividad = b.dataset.act; guardar(); pintarAct(); pintarFicha(); pintarHuellas();
    luego(() => seguir('actividad'));
  });

  const hSen = hoja('sensible'), bSen = hSen.querySelector('.sig');
  const eSen = hSen.querySelector('.r-e-sens'), iActual = hSen.querySelector('[name="alimento-actual"]');
  function pintarSen() {
    hSen.querySelectorAll('[data-sens]').forEach(b => b.setAttribute('aria-pressed', String(s.sensible.includes(b.dataset.sens))));
    hSen.querySelectorAll('[data-pref]').forEach(b => b.setAttribute('aria-pressed', String(s.prefElegida && b.dataset.pref === s.preferencia)));
    hSen.querySelectorAll('[data-restr]').forEach(b => b.setAttribute('aria-pressed', String(s.restricciones.includes(b.dataset.restr))));
    hSen.querySelectorAll('[data-obj]').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.obj === s.objetivo)));
    hSen.querySelector('.r-obj-vet').hidden = !D.objetivoVet.includes(s.objetivo);
    iActual.value = s.alimentoActual;
    if (s.sensible.length) eSen.hidden = true;
    if (s.prefElegida || s.restricciones.length || s.objetivo || s.alimentoActual.trim()) hSen.querySelector('.r-mas').open = true;
  }
  hSen.querySelector('.r-mas').addEventListener('toggle', () => requestAnimationFrame(altura));
  iActual.addEventListener('input', () => { s.alimentoActual = iActual.value; guardar(); });
  hSen.addEventListener('click', e => {
    const pf = e.target.closest('[data-pref]');
    if (pf) { s.preferencia = pf.dataset.pref; s.prefElegida = true; guardar(); pintarSen(); pintarFicha(); return; }
    const ob = e.target.closest('[data-obj]');
    if (ob) { s.objetivo = s.objetivo === ob.dataset.obj ? '' : ob.dataset.obj; guardar(); pintarSen(); pintarFicha(); requestAnimationFrame(altura); return; }
    const rs = e.target.closest('[data-restr]');
    if (rs) { const k = rs.dataset.restr; s.restricciones = s.restricciones.includes(k) ? s.restricciones.filter(x => x !== k) : s.restricciones.concat(k); guardar(); pintarSen(); pintarFicha(); return; }
    const b = e.target.closest('[data-sens]'); if (!b) return;
    const k = b.dataset.sens;
    if (k === 'nada') s.sensible = s.sensible.includes('nada') ? [] : ['nada'];
    else {
      s.sensible = s.sensible.filter(x => x !== 'nada');
      s.sensible = s.sensible.includes(k) ? s.sensible.filter(x => x !== k) : s.sensible.concat(k);
    }
    guardar(); pintarSen(); pintarFicha(); pintarHuellas();
  });
  bSen.addEventListener('click', () => {
    if (!s.sensible.length) { eSen.hidden = false; hSen.querySelector('[data-sens]').focus(); requestAnimationFrame(altura); return; }
    seguir('sensible');
  });

  hoja('linea').querySelector('.sig').addEventListener('click', () => avanzar('linea'));
  hoja('caja').addEventListener('click', e => {
    const c = e.target.closest('.carta');
    if (c && !e.target.closest('a')) c.setAttribute('aria-pressed', String(c.getAttribute('aria-pressed') !== 'true'));
    const x = e.target.closest('.agregar-extra');
    if (x && window.PetlifeCarrito) {
      const p = [D.alimento[tam()], D.adulto[tam()]].find(q => q.id === x.dataset.id);
      window.PetlifeCarrito.agregar({ tipo: 'producto', id: p.id, nombre: `${p.marca} ${p.nombre}`, presentacion: p.presentacion, img: p.img, precio: p.precio });
      aviso.querySelector('span').textContent = 'Agregado al carrito';
      aviso.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('on'), 3000);
    }
    if (e.target.closest('.sig')) avanzar('caja');
  });

  // Plan y carrito (el carrito completo es la tarea 4.8; aquí ya se guarda el plan elegido)
  const aviso = root.querySelector('.aviso');
  let avisoT = 0;
  function contarCarrito() {
    let n = 0;
    try { n = JSON.parse(localStorage.getItem(CART) || '[]').reduce((t, i) => t + (i.cantidad || 1), 0); } catch (e) {}
    const c = document.querySelector('.cart span'); if (c) c.textContent = `(${n})`;
  }
  hoja('plan').addEventListener('click', e => {
    const t = e.target.closest('.tplan');
    if (t) { s.plan = t.dataset.plan; guardar(); pintarPlan(); pintarHuellas(); requestAnimationFrame(altura); return; }
    const g = e.target.closest('.r-guardar'); if (g) { guardarMascota(g); return; }
    const quiere = e.target.closest('.pagar, .agregar, .sig');
    if (quiere && !s.plan) { const er = hoja('plan').querySelector('.r-e-plan'); if (er) { er.hidden = false; requestAnimationFrame(altura); } hoja('plan').querySelector('.tplan').focus(); return; }
    if (e.target.closest('.agregar, .pagar')) {
      agregarPlan();
      s.max = Math.max(s.max, PASOS.indexOf('pasaporte')); guardar(); pintarHuellas();
      if (e.target.closest('.pagar') && window.PetlifeCarrito) {
        if (!s.mascotaId) guardarMascota();
        N.track('checkout_iniciado', { desde: 'configurador', plan: s.plan });
        window.PetlifeCarrito.hoja('pago');
      } else {
        aviso.querySelector('span').textContent = 'Agregado al carrito';
        aviso.classList.add('on'); clearTimeout(avisoT); avisoT = setTimeout(() => aviso.classList.remove('on'), 3000);
      }
      return;
    }
    if (e.target.closest('.sig')) avanzar('plan');
  });
  function agregarPlan() {
    const item = { tipo: 'plan', id: s.plan, perroDatos: N.perroDe(s) };
    if (window.PetlifeCarrito) { window.PetlifeCarrito.agregar(item); N.track('agregado_carrito', { tipo: 'plan', id: s.plan, cantidad: 1 }); return; }
    let cart = [];
    try { cart = JSON.parse(localStorage.getItem(CART) || '[]'); } catch (err) {}
    cart = cart.filter(i => i.tipo !== 'plan').concat(item);
    try { localStorage.setItem(CART, JSON.stringify(cart)); } catch (err) {}
    contarCarrito();
  }
  hoja('pasaporte').querySelector('.r-guardar').addEventListener('click', e => guardarMascota(e.currentTarget));
  root.querySelector('.etapas').addEventListener('click', e => {
    const b = e.target.closest('[data-etapa]'); if (!b || b.disabled) return;
    const desde = ETAPAS[+b.dataset.etapa][1];
    saltarA(Math.min(s.max, desde));
  });
  aviso.querySelector('button').addEventListener('click', () => {
    aviso.classList.remove('on');
    const c = document.querySelector('.cart'); if (c) c.click();
  });

  // ---------- Pasaporte descargable: recorrido arma los datos y pasaporte.js dibuja la imagen ----------
  function descargar() {
    return window.PetlifePasaporte.descargar({
      nombre: nombre(), linea: [razaTxt(), etapa()].filter(Boolean).join(' · '),
      datos: [['NACIÓ', s.nacimiento ? fmtMes(nacio()) : '—'], ['PESO', s.peso ? s.peso.toFixed(1) + ' kg' : '—'],
        ['SU PORCIÓN', gramos() + ' g al día'], ['PLAN', s.plan ? D.planes[s.plan].nombre : 'Por elegir']],
      proximos: proximos().map(e => ({ fecha: `${e.dia ? e.d.getDate() + ' ' : ''}${MESES[e.d.getMonth()]} ${e.d.getFullYear()}`, t: e.t })),
      sello: `${MESES[hoy.getMonth()].toUpperCase()} ${hoy.getFullYear()}`,
      archivo: `pasaporte-${(s.nombre.trim() || 'cachorro').toLowerCase().normalize('NFD').replace(/[^\w]+/g, '-')}.png`
    });
  }
  hoja('pasaporte').querySelector('.descargar').addEventListener('click', descargar);
  hoja('pasaporte').querySelector('.reiniciar').addEventListener('click', () => {
    s = Object.assign({}, vacio, { sensible: [], restricciones: [] }); guardar();
    iNombre.value = ''; pintarTodo(); ir(0); iNombre.focus();
  });

  btnAtras.addEventListener('click', () => ir(s.paso - 1));
  root.querySelector('.plan-head .saltar').addEventListener('click', () => {
    const pl = document.getElementById('planes');
    if (pl) pl.scrollIntoView({ behavior: reduce.matches ? 'auto' : 'smooth' });
  });

  function pintarTodo() { pintarFoto(); pintarNombre(); pintarRaza(); pintarNac(); pintarPeso(); pintarAct(); pintarSen(); pintarFicha(); pintarHuellas(); contarCarrito(); }
  addEventListener('resize', () => { medir(); objetivo = x = -s.paso * ancho; track.style.transform = `translate3d(${x}px,0,0)`; altura(); });
  pintarTodo();
  ir(Math.min(s.paso, s.max), { foco: false, instante: true });
})();
