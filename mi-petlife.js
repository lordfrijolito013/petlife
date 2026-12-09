/* Mi PetLife: el panel del cliente. Resumen, perros, suscripción, pedidos, predicción del alimento y cuenta con avisos.
   Los datos vienen de nucleo.js: en modo local viven en este navegador; con Supabase, en la cuenta de quien inició sesión. */
(() => {
  const D = window.PETLIFE, N = window.PetlifeNucleo;
  if (!D || !N) return;
  const esc = t => String(t ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pesos = n => '$' + Math.round(n).toLocaleString('es-MX');
  const MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  const fecha = d => { d = new Date(d); return isNaN(d) ? '—' : `${d.getDate()} de ${MESES[d.getMonth()]} de ${d.getFullYear()}`; };
  const corta = d => { d = new Date(d); return isNaN(d) ? '—' : `${d.getDate()} ${MESES[d.getMonth()].slice(0, 3)}`; };
  const hoyISO = () => new Date().toLocaleDateString('sv'); // AAAA-MM-DD en la hora local (en UTC, en Hermosillo después de las 17:00 ya sería mañana)
  const ACT = { baja: 'Tranquilo', media: 'Juguetón', alta: 'Muy activo' };
  const SENS = { res: 'Res', pollo: 'Pollo', nada: 'Nada' };
  const RESTR = { 'sin-granos': 'Sin granos', veterinaria: 'Dieta indicada por su veterinario' };
  // Historial de cambios de cada perro (lo registra nucleo.js al guardar)
  const CAMPO = { nombre: 'Nombre', raza: 'Raza', tam: 'Tamaño de adulto', nacimiento: 'Nacimiento', peso: 'Peso', actividad: 'Actividad', sensible: 'No le cae bien',
    preferencia: 'Prefiere', restricciones: 'Indicación', alimentoActual: 'Come hoy', sexo: 'Sexo', objetivo: 'Objetivo', notas: 'Notas' };
  const valorTxt = (k, v) => {
    if (v === '' || v === null || (Array.isArray(v) && !v.length)) return '—';
    if (k === 'peso') return (+v).toFixed(1) + ' kg';
    if (k === 'nacimiento') { const [a, m] = String(v).split('-'); return m ? `${MESES[+m - 1]} de ${a}` : v; }
    const mapa = { actividad: ACT, sensible: SENS, restricciones: RESTR, sexo: D.sexos, objetivo: D.objetivos, tam: { pequeno: 'Pequeño', mediano: 'Mediano' }, preferencia: { pollo: 'Pollo', cordero: 'Cordero' } }[k];
    return [].concat(v).map(x => mapa ? mapa[x] || x : x).join(', ');
  };
  const historial = m => (m.cambios || []).length ? `<details class="mp-hist"><summary>Historial de cambios (${m.cambios.length})</summary><ol>${m.cambios.map(h =>
    `<li><time datetime="${esc(h.f)}">${fecha(h.f)}</time><ul>${h.c.map(([k, a, b]) => `<li>${esc(CAMPO[k] || k)}: ${esc(valorTxt(k, a))} → <b>${esc(valorTxt(k, b))}</b></li>`).join('')}</ul></li>`).join('')}</ol></details>` : '';
  const panel = id => document.querySelector(`#${id} .mp-c`);
  const ESTIMADO = 'Estimación para planear compras, no una indicación veterinaria. La cantidad que debe comer la deciden tu veterinario y la tabla de la bolsa.';

  // ---------- Navegación por secciones (con el hash, así cada sección tiene su enlace) ----------
  const SECC = ['resumen', 'mascotas', 'suscripcion', 'pedidos', 'alimento', 'cuenta'];
  function mostrar(id, foco) {
    const avisos = id === 'avisos'; if (avisos) id = 'cuenta';
    if (!SECC.includes(id)) id = 'resumen';
    SECC.forEach(s => { document.getElementById(s).hidden = s !== id; });
    document.querySelectorAll('.mp-menu a').forEach(a => { if (a.getAttribute('href') === '#' + id) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); });
    pintar(id);
    if (avisos) { const f = document.querySelector('.f-avisos h3'); f.tabIndex = -1; f.focus({ preventScroll: true }); f.scrollIntoView({ block: 'start' }); return; }
    if (foco) { const h = document.querySelector(`#${id} h2`); h.tabIndex = -1; h.focus({ preventScroll: true }); scrollTo({ top: 0, behavior: 'instant' }); }
  }
  addEventListener('hashchange', () => mostrar(location.hash.slice(1), true));
  document.addEventListener('click', e => {
    const a = e.target.closest('a[href^="#"]'); if (!a) return;
    if (a.hasAttribute('data-avisos')) { e.preventDefault(); history.pushState(null, '', '#cuenta'); mostrar('avisos'); return; }
    const id = a.getAttribute('href').slice(1);
    if ((SECC.includes(id) || id === 'avisos') && location.hash === '#' + id) { e.preventDefault(); mostrar(id, true); }
  });

  // ---------- Modo y sesión ----------
  let usuario = null;
  function pintarModo() {
    const m = document.querySelector('.mp-modo'), s = document.querySelector('.mp-sesion');
    if (usuario) {
      m.innerHTML = N.remoto ? `<p><b>Sesión iniciada.</b> Tus datos se guardan en tu cuenta y solo tú puedes verlos.</p>`
        : `<p><b>Sesión iniciada.</b> Tu cuenta y tus datos se guardan solo en este navegador: si borras sus datos o cambias de equipo, no estarán.</p>`;
      s.innerHTML = `<p>${esc(usuario.email)} · <button class="mp-link mp-salir" type="button">Cerrar sesión</button></p>`;
    } else {
      m.innerHTML = N.remoto ? `<p><b>Sin sesión.</b> Lo que ves está guardado en este navegador; con una cuenta lo tienes en cualquier equipo.</p>`
        : `<p><b>Sin sesión.</b> Lo que ves está guardado solo en este navegador.</p>`;
      // El panel va primero: sin sesión solo hay dos botones y el formulario se abre al pedirlo.
      // Si el formulario ya está, no se vuelve a dibujar: al terminar de cargar Supabase (o con el aviso inicial de sesión)
      // se llama otra vez a pintarModo y borraría lo que la persona ya escribió
      if (!s.querySelector('.mp-entrar')) pintarBotones();
    }
  }
  // Acceso sin sesión: crear cuenta, iniciar sesión con contraseña o entrar con un enlace al correo
  let modoAcceso = 'crear';
  const ACCESO = {
    crear: { t: 'Crea tu cuenta', btn: 'Crear mi cuenta', clave: 'new-password' },
    entrar: { t: 'Inicia sesión', btn: 'Entrar', clave: 'current-password' },
    enlace: { t: 'Entra con un enlace', btn: 'Enviarme un enlace para entrar' }
  };
  function pintarBotones() {
    document.querySelector('.mp-sesion').innerHTML = `<div class="mp-modos"><button class="btn2" type="button" data-acceso="crear">Crear cuenta</button>
      <button class="mp-link" type="button" data-acceso="entrar">Iniciar sesión</button></div>`;
  }
  function pintarAcceso(correo = '') {
    const s = document.querySelector('.mp-sesion'), a = ACCESO[modoAcceso];
    s.innerHTML = `<div class="mp-modos" role="group" aria-label="Cuenta">
        <button class="chip" type="button" data-acceso="crear" aria-pressed="${modoAcceso === 'crear'}">Crear cuenta</button>
        <button class="chip" type="button" data-acceso="entrar" aria-pressed="${modoAcceso !== 'crear'}">Iniciar sesión</button></div>
      <form class="mp-entrar" data-modo="${modoAcceso}" novalidate aria-labelledby="mp-acc-t">
        <h2 class="mp-acc-t" id="mp-acc-t">${a.t}</h2>
        <label>Correo<input class="campo" type="email" pattern="[^@ ]+@[^@ ]+[.][^@ ]+" name="correo" autocomplete="email" required value="${esc(correo)}"></label>
        ${a.clave ? `<label>Contraseña${modoAcceso === 'crear' ? ' <small>(mínimo 8 caracteres)</small>' : ''}<input class="campo" type="password" name="clave" minlength="${modoAcceso === 'crear' ? 8 : 1}" autocomplete="${a.clave}" required></label>` : '<p class="nota">Te mandamos un enlace; al abrirlo en este equipo entras sin contraseña. Si es tu primera vez, también crea tu cuenta.</p>'}
        ${modoAcceso === 'crear' ? '<label class="casilla"><input type="checkbox" name="privacidad" required><span>Leí y acepto el <a href="index.html#privacidad">aviso de privacidad</a>.</span></label>' : ''}
        <p class="r-error" role="alert" hidden></p><p class="mp-ok" role="status" hidden></p>
        ${!N.remoto && modoAcceso === 'crear' ? '<p class="nota">Por ahora la cuenta vive solo en este navegador; podrás usarla en cualquier equipo cuando conectemos la base de datos.</p>' : ''}
        <span class="mp-acc-acciones"><button class="btn" type="submit">${a.btn}</button><button class="mp-link" type="button" data-acceso="cerrar">Ahora no</button></span>
        ${!N.remoto ? (modoAcceso === 'entrar' ? '<p class="nota">Tu cuenta está guardada en este navegador. Si olvidaste tu contraseña, puedes borrar los datos de este navegador en Cuenta y crearla de nuevo.</p>' : '')
          : modoAcceso === 'enlace' ? '<button class="mp-link" type="button" data-acceso="entrar">Entrar con contraseña</button>' : '<button class="mp-link" type="button" data-acceso="enlace">Olvidé mi contraseña o prefiero un enlace al correo</button>'}
      </form>`;
  }
  document.addEventListener('click', e => {
    const b = e.target.closest('.mp-sesion [data-acceso]'); if (!b) return;
    if (b.dataset.acceso === 'cerrar') { pintarBotones(); document.querySelector('.mp-sesion [data-acceso="crear"]').focus(); return; }
    modoAcceso = b.dataset.acceso;
    pintarAcceso(document.querySelector('.mp-entrar [name=correo]')?.value || '');
    document.querySelector('.mp-entrar [name=correo]').focus();
  });
  // Mensajes de Supabase en palabras de la persona (código del error o, en versiones viejas, su texto)
  const errorAcceso = x => {
    const c = (x && (x.code || x.message)) || '';
    if (/invalid_credentials|Invalid login/i.test(c)) return 'El correo o la contraseña no coinciden.';
    if (/email_not_confirmed|not confirmed/i.test(c)) return 'Falta confirmar tu cuenta: abre el correo que te enviamos.';
    if (/weak_password|Password should/i.test(c)) return 'Esa contraseña es muy fácil de adivinar. Usa al menos 8 caracteres, con letras y números.';
    if (/user_already_exists|already registered/i.test(c)) return 'Ya hay una cuenta con ese correo. Inicia sesión.';
    if (/rate_limit|too many/i.test(c)) return 'Hubo muchos intentos seguidos. Espera un minuto y vuelve a intentarlo.';
    if (/TimeoutError/.test(c)) return 'El servidor tardó demasiado en responder. Revisa tu conexión e inténtalo de nuevo.';
    return 'No se pudo completar. Revisa tu conexión e inténtalo de nuevo.';
  };
  document.addEventListener('submit', async e => {
    const f = e.target.closest('.mp-entrar'); if (!f) return;
    e.preventDefault();
    const er = f.querySelector('.r-error'), ok = f.querySelector('.mp-ok'), modo = f.dataset.modo;
    const malos = [...f.querySelectorAll('input')].filter(i => !i.checkValidity() || (i.type !== 'checkbox' && !i.value.trim()) || (i.name === 'clave' && modo === 'crear' && i.value.length < 8));
    f.querySelectorAll('input').forEach(i => malos.includes(i) ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'));
    ok.hidden = true;
    if (malos.length) {
      const i = malos[0];
      er.textContent = i.name === 'correo' ? 'Escribe un correo válido.' : i.name === 'clave' ? (modo === 'crear' ? 'La contraseña lleva al menos 8 caracteres.' : 'Escribe tu contraseña.') : 'Para crear tu cuenta, acepta el aviso de privacidad.';
      er.hidden = false; i.focus(); return;
    }
    er.hidden = true;
    const correo = f.correo.value.trim(), b = f.querySelector('.btn'); b.disabled = true;
    try {
      if (modo === 'enlace') {
        await N.enviarEnlace(correo, location.href.split('#')[0]);
        ok.textContent = `Te enviamos un enlace a ${correo}. Ábrelo en este equipo para entrar.`; ok.hidden = false;
      } else if (modo === 'entrar') {
        await N.entrarConClave(correo, f.clave.value); // la sesión llega por alCambiarSesion y repinta la página
      } else {
        const r = await N.crearCuenta(correo, f.clave.value, location.href.split('#')[0]);
        if (r.existia) { er.textContent = 'Ya hay una cuenta con ese correo. Inicia sesión o pide un enlace.'; er.hidden = false; }
        else if (r.confirmar) { ok.textContent = `Listo. Te enviamos un correo a ${correo}: ábrelo para confirmar tu cuenta y después inicia sesión.`; ok.hidden = false; f.clave.value = ''; }
      }
    } catch (x) { er.textContent = modo === 'enlace' ? 'No se pudo enviar el enlace. Inténtalo de nuevo en un momento.' : errorAcceso(x); er.hidden = false; }
    b.disabled = false;
  });
  document.addEventListener('click', async e => { if (e.target.closest('.mp-salir')) { await N.salir(); usuario = null; pintarModo(); mostrar(location.hash.slice(1)); } });

  // ---------- Resumen ----------
  function etapaTxt(m) {
    const e = N.edadMeses(m.nacimiento); if (e === null) return '';
    return e < 1 ? 'Menos de un mes' : e < 12 ? `${e} ${e === 1 ? 'mes' : 'meses'}` : `${Math.floor(e / 12)} ${e < 24 ? 'año' : 'años'}${e % 12 ? ' y ' + (e % 12) + ' m' : ''}`;
  }
  const gramosDe = m => m && m.peso ? N.porcion(m.peso, N.edadMeses(m.nacimiento), m.actividad) : null;
  function pintarResumen() {
    const c = panel('resumen'), ms = N.mascotas(), s = N.suscripcion(), ps = N.pedidos(), cu = N.cuenta(), con = N.leer(N.K.consumo, null);
    document.querySelector('.mp-hola').textContent = cu.nombre ? `Hola, ${cu.nombre.split(' ')[0]}` : 'Hola';
    const pr = con && N.prediccion(con);
    const rec = N.leer(N.K.recorrido, {});
    const importar = rec.nombre && !ms.some(m => rec.mascotaId ? m.id === rec.mascotaId : m.nombre === rec.nombre.trim());
    c.innerHTML = `<div class="mp-tarjetas">
      <article class="mp-t"><h3>Mis perros</h3>${ms.length ? `<ul class="mp-mini">${ms.map(m => `<li>${foto(m, 40)}<span><b>${esc(m.nombre)}</b><small>${esc([m.raza, etapaTxt(m)].filter(Boolean).join(' · '))}</small></span></li>`).join('')}</ul>`
        : `<p>Todavía no hay perros guardados.</p>`}<a class="mp-ir" href="#mascotas">${ms.length ? 'Ver y editar' : 'Agregar un perro'}</a></article>
      <article class="mp-t"><h3>Suscripción</h3>${s ? `<p class="s-estado ${s.estado}">${esc(N.ESTADOS_SUS[s.estado] || s.estado)}</p><p><b>${esc(s.plan)}</b></p>${s.propuesta && s.estado !== 'cancelada' ? '<p class="mp-sub"><b>Hay un cambio en su caja por revisar.</b></p>' : ''}
        <p class="mp-sub">${s.estado === 'cancelada' ? 'Sin cobros pendientes' : s.estado === 'pendiente_pago' ? 'Primera caja: unos 5 días después de confirmar el pago' : 'Próxima caja: ' + fecha(s.caja)}</p>` : '<p>Sin suscripción.</p>'}
        <a class="mp-ir" href="${s ? '#suscripcion' : 'index.html#planes'}">${s ? 'Administrar' : 'Ver los planes'}</a></article>
      <article class="mp-t"><h3>Alimento</h3>${pr ? `<p><b>Se acaba alrededor del ${corta(pr.fin)}</b></p><div class="mp-medidor" role="img" aria-label="Queda ${Math.round(pr.pct * 100)} % del bulto"><i style="width:${Math.round(pr.pct * 100)}%"></i></div>
        <p class="mp-sub">Pide el siguiente a más tardar el ${corta(pr.aviso)} · estimación</p>` : '<p>Calcula cuándo se acaba su bulto y cuándo pedir el siguiente.</p>'}
        <a class="mp-ir" href="#alimento">${pr ? 'Ajustar' : 'Calcular'}</a></article>
      <article class="mp-t"><h3>Pedidos recientes</h3>${ps.length ? `<ul class="mp-lista">${ps.slice(0, 3).map(p => `<li><span><b>${esc(p.num)}</b><small>${corta(p.fecha)} · ${pesos(p.total)}</small></span><span class="mp-chip e-${p.estado}">${esc(N.ESTADOS_PEDIDO[p.estado] || p.estado)}</span></li>`).join('')}</ul>`
        : '<p>Todavía no hay pedidos.</p>'}<a class="mp-ir" href="#pedidos">${ps.length ? 'Ver todos' : 'Ir a la tienda'}</a></article>
    </div>
    ${importar ? `<div class="mp-aviso"><p>Armaste el plan de <b>${esc(rec.nombre.trim())}</b> en "Arma su plan". ¿Lo guardamos aquí?</p><button class="btn2 mp-importar" type="button">Guardar a ${esc(rec.nombre.trim())}</button></div>` : ''}
    <h3 class="mp-h3">Acciones rápidas</h3>
    <div class="mp-acciones"><a class="btn2" href="index.html#arma-su-plan">Armar el plan de un perro</a><a class="btn2" href="index.html#la-caja">Ir a la tienda</a>
      <a class="btn2" href="#mascotas" data-nuevo>Agregar un perro</a><a class="btn2" href="#cuenta" data-avisos>Configurar avisos</a></div>`;
  }
  function foto(m, t) { return m.foto ? `<img class="mp-foto" src="${m.foto}" alt="" width="${t}" height="${t}">` : `<span class="mp-foto vacia" style="width:${t}px;height:${t}px" aria-hidden="true"></span>`; }
  async function importarRecorrido() {
    const r = N.leer(N.K.recorrido, {});
    const m = await N.guardarMascota({ nombre: r.nombre.trim(), raza: r.raza, tam: r.tam, nacimiento: r.nacimiento, peso: r.peso, actividad: r.actividad, sensible: r.sensible || [],
      preferencia: r.preferencia || '', restricciones: r.restricciones || [], alimentoActual: r.alimentoActual || '', sexo: r.sexo || '', objetivo: r.objetivo || '', foto: r.foto || '' }).catch(() => null);
    if (m) { r.mascotaId = m.id; N.guardar(N.K.recorrido, r); }
    pintarResumen();
  }

  // ---------- Mis perros ----------
  let editando = null; // id o 'nuevo'
  let aviso = ''; // confirmación del último guardado; se muestra una vez
  function pintarMascotas() {
    const c = panel('mascotas'), ms = N.mascotas();
    if (editando) { c.innerHTML = formMascota(editando === 'nuevo' ? {} : ms.find(m => m.id === editando) || {}); return; }
    setTimeout(() => { aviso = ''; });
    const sus = N.suscripcion(), conSus = m => sus && sus.estado !== 'cancelada' && N.esDeSus(sus, m, m.nombre);
    c.innerHTML = `${aviso ? `<p class="mp-ok" role="status">${aviso}</p>` : ''}${ms.length ? `<div class="mp-perros">${ms.map(m => {
      const g = gramosDe(m);
      return `<article class="mp-perro">${foto(m, 72)}<div><h3>${esc(m.nombre)}</h3><p class="mp-sub">${esc([m.raza, etapaTxt(m)].filter(Boolean).join(' · ') || 'Sin datos de raza ni edad')}</p>
        <dl class="s-datos">${m.sexo ? `<dt>Sexo</dt><dd>${D.sexos[m.sexo]}</dd>` : ''}<dt>Peso</dt><dd>${m.peso ? (+m.peso).toFixed(1) + ' kg' : '—'}</dd><dt>Actividad</dt><dd>${ACT[m.actividad] || '—'}</dd>
          <dt>No le cae bien</dt><dd>${(m.sensible || []).map(x => SENS[x] || x).join(', ') || '—'}</dd>
          ${m.preferencia ? `<dt>Prefiere</dt><dd>${m.preferencia === 'pollo' ? 'Pollo' : 'Cordero'}</dd>` : ''}
          ${(m.restricciones || []).length ? `<dt>Indicación</dt><dd>${m.restricciones.map(x => RESTR[x] || x).join(', ')}</dd>` : ''}
          ${m.alimentoActual ? `<dt>Come hoy</dt><dd>${esc(m.alimentoActual)}</dd>` : ''}
          ${m.objetivo ? `<dt>Objetivo</dt><dd>${D.objetivos[m.objetivo]}</dd>` : ''}
          <dt>Porción estimada</dt><dd>${g ? g + ' g al día' : 'Falta su peso'}</dd></dl>
        ${g ? `<p class="nota">${ESTIMADO}</p>` : ''}
        ${D.objetivoVet.includes(m.objetivo) ? `<p class="nota">${D.objetivos[m.objetivo]}: la porción estimada es para mantenerlo en su peso; cuánto darle lo indica su veterinario.</p>` : ''}
        ${historial(m)}
        <div class="mp-acciones"><button class="btn2" type="button" data-editar="${m.id}">Editar</button><button class="mp-link mp-peligro" type="button" data-borrar="${m.id}">Eliminar</button></div>
        <div class="mp-conf" data-conf="${m.id}" hidden role="alert"><p>¿Eliminar a ${esc(m.nombre)} de Mi PetLife? No se puede deshacer.${conSus(m) ? ` <b>${esc(m.nombre)} tiene tu suscripción ${esc(sus.plan.replace(/^Plan /, ''))}:</b> no se cancela, y su caja se seguirá calculando con los últimos datos guardados. Si ya no la quieres, <a href="#suscripcion">cancélala en Suscripción</a>.` : ''}</p><button class="btn" type="button" data-si="${m.id}">Sí, eliminar</button> <button class="btn2" type="button" data-no>No</button></div></div></article>`;
    }).join('')}</div>` : `<div class="c-vacio"><p>Todavía no hay perros guardados.</p></div>`}
      <button class="btn mp-nuevo" type="button">Agregar un perro</button>
      <p class="nota">Por ahora PetLife es solo para perros.</p>`;
  }
  function formMascota(m) {
    const ch = (name, val, txt, lista) => `<label class="casilla"><input type="checkbox" name="${name}" value="${val}"${(lista || []).includes(val) ? ' checked' : ''}><span>${txt}</span></label>`;
    return `<form class="mp-form f-mascota" novalidate data-id="${esc(m.id || '')}">
      <h3>${m.id ? 'Editar a ' + esc(m.nombre) : 'Nuevo perro'}</h3>
      <div class="mp-foto-campo">${foto(m, 72)}<label class="btn2">Foto (opcional)<input type="file" accept="image/*" class="sr" name="archivo"></label><input type="hidden" name="foto" value="${esc(m.foto || '')}">
        ${m.foto ? '<button class="mp-link" type="button" data-quitar-foto>Quitar foto</button>' : ''}</div>
      <fieldset class="mp-grupo"><legend>Lo básico</legend><p class="nota">Con su peso, su edad y su actividad calculamos su porción; con su raza o tamaño, su alimento.</p>
      <label>Nombre<input class="campo" name="nombre" maxlength="20" required value="${esc(m.nombre || '')}" aria-describedby="mp-e-nombre"></label><p class="r-error" id="mp-e-nombre" hidden>Escribe su nombre.</p>
      <div class="mp-dos"><label>Raza<select class="campo" name="raza"><option value="">Sin elegir</option>${D.razas.map(r => `<option${r.nombre === m.raza ? ' selected' : ''}>${esc(r.nombre)}</option>`).join('')}</select></label>
        <label>Tamaño de adulto<select class="campo" name="tam"><option value="">Según su raza</option><option value="pequeno"${m.tam === 'pequeno' ? ' selected' : ''}>Pequeño, hasta 10 kg</option><option value="mediano"${m.tam === 'mediano' ? ' selected' : ''}>Mediano, de 10 a 25 kg</option></select></label></div>
      <div class="mp-dos"><label>Mes de nacimiento<input class="campo" type="month" name="nacimiento" value="${esc(m.nacimiento || '')}" min="${new Date().getFullYear() - N.LIM.anios}-01" max="${hoyISO().slice(0, 7)}" placeholder="2026-03" aria-describedby="mp-e-nac"></label>
        <label>Peso hoy (kg)<input class="campo" type="number" name="peso" min="${N.LIM.pesoMin}" max="${N.LIM.pesoMax}" step="0.1" inputmode="decimal" value="${m.peso || ''}" aria-describedby="mp-e-peso"></label></div>
      <p class="r-error" id="mp-e-nac" hidden>Revisa el mes: con año y mes (por ejemplo, 2026-03), no en el futuro y de hace menos de ${N.LIM.anios} años.</p><p class="r-error" id="mp-e-peso" hidden>El peso va de ${N.LIM.pesoMin} a ${N.LIM.pesoMax} kg.</p>
      <label>Actividad<select class="campo" name="actividad"><option value="">Sin elegir</option>${Object.entries(ACT).map(([k, t]) => `<option value="${k}"${m.actividad === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label></fieldset>
      <fieldset class="mp-grupo"><legend>Salud y gustos <small>(opcional)</small></legend><p class="nota">No cambian su porción: nos ayudan a revisar lo que trae su caja.</p>
      <label>Sexo<select class="campo" name="sexo"><option value="">Sin decir</option>${Object.entries(D.sexos).map(([k, t]) => `<option value="${k}"${m.sexo === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <fieldset><legend>No le cae bien</legend>${Object.entries(SENS).map(([k, t]) => ch('sensible', k, t === 'Nada' ? 'Nada, que yo sepa' : t, m.sensible)).join('')}</fieldset>
      <label>Proteína preferida<select class="campo" name="preferencia"><option value="">Sin preferencia</option><option value="pollo"${m.preferencia === 'pollo' ? ' selected' : ''}>Pollo</option><option value="cordero"${m.preferencia === 'cordero' ? ' selected' : ''}>Cordero</option></select></label>
      <fieldset><legend>Indicación especial</legend>${Object.entries(RESTR).map(([k, t]) => ch('restricciones', k, t, m.restricciones)).join('')}</fieldset>
      <label>Objetivo<select class="campo" name="objetivo"><option value="">Sin elegir</option>${Object.entries(D.objetivos).map(([k, t]) => `<option value="${k}"${m.objetivo === k ? ' selected' : ''}>${t}</option>`).join('')}</select></label>
      <label>¿Qué come hoy?<input class="campo" name="alimentoActual" maxlength="60" value="${esc(m.alimentoActual || '')}"></label>
      <label>Notas<input class="campo" name="notas" maxlength="140" value="${esc(m.notas || '')}" placeholder="Por ejemplo, su veterinario o sus vacunas"></label></fieldset>
      <p class="r-error mp-e-gral" role="alert" hidden></p>
      <div class="mp-acciones"><button class="btn" type="submit">Guardar</button><button class="btn2" type="button" data-cancelar>Cancelar</button></div>
    </form>`;
  }
  function reducir(file) {
    return new Promise((ok, mal) => {
      if (!file || !/^image\//.test(file.type)) return mal();
      const u = URL.createObjectURL(file), img = new Image();
      img.onload = () => { const k = Math.min(1, 320 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k);
        cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); URL.revokeObjectURL(u); ok(cv.toDataURL('image/jpeg', .82)); };
      img.onerror = () => { URL.revokeObjectURL(u); mal(); }; img.src = u;
    });
  }
  const cm = panel('mascotas');
  cm.addEventListener('change', async e => {
    if (e.target.name !== 'archivo') return;
    const f = e.target.form, url = await reducir(e.target.files[0]).catch(() => null); e.target.value = '';
    if (!url) return;
    f.foto.value = url;
    const v = f.querySelector('.mp-foto'); v.outerHTML = `<img class="mp-foto" src="${url}" alt="" width="72" height="72">`;
  });
  cm.addEventListener('click', async e => {
    const t = e.target;
    if (t.closest('[data-recargar]')) { location.reload(); return; }
    if (t.closest('.mp-nuevo')) { editando = 'nuevo'; pintarMascotas(); cm.querySelector('[name=nombre]').focus(); return; }
    if (t.closest('[data-editar]')) { editando = t.closest('[data-editar]').dataset.editar; pintarMascotas(); cm.querySelector('[name=nombre]').focus(); return; }
    if (t.closest('[data-cancelar]')) { editando = null; pintarMascotas(); return; }
    if (t.closest('[data-quitar-foto]')) { const f = t.closest('form'); f.foto.value = ''; f.querySelector('.mp-foto').outerHTML = '<span class="mp-foto vacia" style="width:72px;height:72px" aria-hidden="true"></span>'; t.remove(); return; }
    if (t.closest('[data-borrar]')) { const id = t.closest('[data-borrar]').dataset.borrar; cm.querySelector(`[data-conf="${id}"]`).hidden = false; cm.querySelector(`[data-si="${id}"]`).focus(); return; }
    if (t.closest('[data-no]')) { t.closest('.mp-conf').hidden = true; return; }
    if (t.closest('[data-si]')) { await N.borrarMascota(t.closest('[data-si]').dataset.si).catch(() => {}); pintarMascotas(); }
  });
  cm.addEventListener('submit', async e => {
    const f = e.target.closest('.f-mascota'); if (!f) return;
    e.preventDefault();
    const err = (id, mal, campo) => { f.querySelector('#' + id).hidden = !mal; if (campo) mal ? campo.setAttribute('aria-invalid', 'true') : campo.removeAttribute('aria-invalid'); return mal; };
    const malNombre = err('mp-e-nombre', !f.nombre.value.trim(), f.nombre);
    const nac = f.nacimiento.value, malNac = err('mp-e-nac', !!nac && (N.edadMeses(nac) === null || nac > hoyISO().slice(0, 7) || nac < f.nacimiento.min), f.nacimiento);
    const malPeso = err('mp-e-peso', !!f.peso.value && !f.peso.checkValidity(), f.peso);
    if (malNombre || malNac || malPeso) { f.querySelector('[aria-invalid]').focus(); return; }
    const lista = n => [...f.querySelectorAll(`[name="${n}"]:checked`)].map(i => i.value);
    const raza = D.razas.find(r => r.nombre === f.raza.value);
    const datos = { id: f.dataset.id || undefined, nombre: f.nombre.value.trim(), raza: f.raza.value, tam: f.tam.value || (raza && raza.tam) || '', nacimiento: f.nacimiento.value,
      peso: f.peso.value ? +f.peso.value : null, actividad: f.actividad.value, sensible: lista('sensible'), preferencia: f.preferencia.value, restricciones: lista('restricciones'),
      alimentoActual: f.alimentoActual.value.trim(), notas: f.notas.value.trim(), sexo: f.sexo.value, objetivo: f.objetivo.value, foto: f.foto.value };
    const s0 = N.suscripcion(), f0 = s0 && s0.propuesta && s0.propuesta.f, b = f.querySelector('button[type=submit]'), g = f.querySelector('.mp-e-gral');
    ocupado(b, true); g.hidden = true;
    try {
      const v = await N.guardarMascota(datos), s = N.suscripcion(), p = s && s.mascotaId === v.id && s.propuesta;
      aviso = `Guardamos a ${esc(v.nombre)}.`;
      if (p && p.f !== f0) aviso += ` Con sus datos nuevos, su caja cambiaría a ${p.g} g al día, una cada ${p.dias} días y ${pesos(p.precio)} por caja. Mientras no lo aceptes, sigue igual. <a href="#suscripcion">Revisar el cambio</a>`;
      editando = null; pintarMascotas();
    }
    catch (x) {
      // No se guardó nada: el formulario conserva lo escrito y se puede reintentar
      ocupado(b, false);
      g.innerHTML = `${esc(x && x.amigable ? x.message : 'No se pudo guardar. Revisa tu conexión.')}${x && x.codigo === 'TimeoutError' ? '' : ' No se guardó ningún cambio.'} ${x && x.codigo === 'conflicto'
        ? '<button class="mp-link" type="button" data-recargar>Cargar los datos nuevos</button>'   // reintentar con la versión vieja solo repetiría el conflicto
        : '<button class="mp-link" type="submit">Reintentar</button>'}`; g.hidden = false;
    }
  });

  // ---------- Suscripción ----------
  let confirmarCancelar = false;
  function pintarSus() {
    const c = panel('suscripcion'), s = N.suscripcion();
    if (!s) { c.innerHTML = `<div class="c-vacio"><p>Todavía no tienes una suscripción.</p><a class="btn" href="index.html#arma-su-plan">Armar el plan de tu perro</a></div>`; return; }
    const fin = s.estado === 'cancelada', planId = s.planId || (/compa/i.test(s.plan) ? 'compania' : 'esencial');
    const perro = s.perro && N.mascotas().find(m => N.esDeSus(s, m, m.nombre));
    const avisos = fin ? [] : [
      s.ejemplo && `Este precio se calculó con un perro de ejemplo (${esc(D.ejemplo.nombre)}, ${D.ejemplo.peso} kg, ${D.ejemplo.meses} meses), porque el plan se eligió sin armar el de tu perro. <a href="index.html#arma-su-plan">Arma su plan</a> para calcularlo con sus datos.`,
      s.recotizada && `Actualizamos su caja con los datos nuevos de ${esc(s.perro)}: antes ${s.recotizada.antes.g} g al día y ${pesos(s.recotizada.antes.precio)} por caja; ahora ${s.g} g y ${pesos(s.precio)}, desde la siguiente caja.`,
      s.perro && !s.ejemplo && !perro && `${esc(s.perro)} ya no está en Mis perros. La suscripción sigue activa y su caja se calcula con los datos con que se guardó.`
    ].filter(Boolean);
    const p = !fin && s.propuesta;
    const propuesta = p ? `<section class="mp-propuesta" aria-labelledby="mp-prop-t"><h3 id="mp-prop-t">Nueva cotización para ${esc(s.perro || 'tu perro')}</h3>
      <p>Con sus datos nuevos (${p.perroDatos && p.perroDatos.peso ? (+p.perroDatos.peso).toFixed(1) + ' kg' : '—'}${p.perroDatos && p.perroDatos.meses !== null && p.perroDatos.meses !== undefined ? ', ' + p.perroDatos.meses + ' meses' : ''}) su caja cambiaría así:</p>
      <dl class="s-datos"><dt>Porción estimada</dt><dd>${s.g || '—'} → <b>${p.g} g al día</b></dd><dt>Una caja cada</dt><dd>${s.dias || '—'} → <b>${p.dias} días</b></dd>
        <dt>Precio por caja</dt><dd>${p.precio === s.precio ? `<b>${pesos(p.precio)}</b>, sin cambio` : `${pesos(s.precio)} → <b>${pesos(p.precio)}</b>`}</dd>${(p.contenido || []).length ? `<dt>Cada caja traería</dt><dd>${esc(p.contenido.join('; '))}</dd>` : ''}</dl>
      <p class="nota">Si lo aceptas, aplica desde la siguiente caja. Si lo mantienes, su caja sigue igual aunque su porción estimada haya cambiado. La porción es una estimación: su veterinario decide.</p>
      <div class="mp-acciones"><button class="btn mp-aceptar" type="button">Aceptar el cambio</button><button class="btn2 mp-mantener" type="button">Mantener la actual</button></div>
      <p class="r-error mp-prop-e" role="alert" hidden></p></section>` : '';
    c.innerHTML = `${avisos.map(a => `<p class="mp-aviso-s" role="note">${a}</p>`).join('')}${propuesta}<p class="s-estado ${s.estado}">${esc(N.ESTADOS_SUS[s.estado] || s.estado)}</p>
      <h3 class="mp-h3">${esc(s.plan)}</h3>
      <dl class="s-datos">
        <dt>Pedido</dt><dd>${esc(s.num || '—')}</dd>
        ${s.perro ? `<dt>Para</dt><dd>${esc(s.perro)}</dd>` : ''}
        <dt>Precio</dt><dd>${pesos(s.precio)} por caja, envío incluido${s.cambioDesde && !fin ? ` (desde la caja del ${corta(s.cambioDesde)})` : ''}</dd>
        ${s.dias ? `<dt>Cobro</dt><dd>Al salir cada caja, cada ${s.dias} días</dd>` : ''}
        <dt>Cada caja trae</dt><dd>${esc(contenidoSus(s).join('; '))}</dd>
        <dt>Pago</dt><dd>${s.pago === 'confirmado' ? `Próximo cobro el ${fecha(s.cobro)}` : 'Pendiente: no hay pasarela conectada y no se ha cobrado nada'}</dd>
        ${fin ? `<dt>Cancelada el</dt><dd>${fecha(s.cancelada)}</dd>` : `<dt>${s.estado === 'pendiente_pago' ? 'Primera caja' : 'Próxima caja'}</dt><dd>${s.estado === 'pendiente_pago' ? 'Unos 5 días después de confirmar el pago' : fecha(s.caja)}${s.dias ? `; después, una cada ${s.dias} días` : ''}</dd>`}
        ${s.g ? `<dt>Su porción</dt><dd>${s.g} g al día (estimación)</dd>` : ''}
      </dl>
      ${fin ? `<p class="nota">No se hará ningún cobro. Puedes volver a contratar cuando quieras.</p><a class="btn" href="index.html#planes">Ver los planes</a>` : `
      <h3 class="mp-h3">Cambiar de plan</h3>
      <div class="mp-planes" role="radiogroup" aria-label="Plan">${Object.keys(D.planes).map(k => { const q = N.cotizar(k, s.perroDatos); return `<label class="mp-plan"><input type="radio" name="plan" value="${k}"${k === planId ? ' checked' : ''}><span><b>${esc(q.plan.nombre)}</b> · ${pesos(q.precio)} por caja, cada ${q.dias} días<small>${esc(q.plan.linea || '')}${q.kit && k !== planId && !s.kitCobrado ? ` Kit de bienvenida: ${pesos(q.kit.precio)}, una vez.` : ''}</small></span></label>`; }).join('')}</div>
      <button class="btn2 mp-cambiar" type="button" disabled aria-describedby="mp-cambiar-n">Cambiar al plan elegido</button>
      <p class="nota" id="mp-cambiar-n">Elige otro plan arriba para poder cambiarlo.</p><p class="mp-ok" role="status" hidden></p>
      <h3 class="mp-h3">Saltar una caja o cancelar</h3>
      ${confirmarCancelar ? `<div class="s-conf" role="alert"><p><b>¿Cancelar tu suscripción?</b> Se cancela de inmediato y no se hará ningún cobro.</p><button class="btn mp-si" type="button">Sí, cancelar</button> <button class="btn2 mp-no" type="button">No, mantenerla</button></div>`
        : `<div class="mp-acciones">${s.estado === 'pausada' ? '<button class="btn2 mp-reanudar" type="button">Reanudar</button>' : '<button class="btn2 mp-pausar" type="button">Saltar la siguiente caja</button>'}<button class="btn2 mp-cancelar" type="button">Cancelar suscripción</button></div>`}
      <p class="nota">Todo se aplica de inmediato. Saltar una caja recorre ${s.dias || 30} días la próxima caja y su cobro.</p>`}`;
  }
  // Lo que trae cada caja: lo guardado al contratar, o se calcula otra vez con su perro
  function contenidoSus(s) {
    const q = N.cotizar(s.planId || 'esencial', s.perroDatos);
    if (s.contenido && s.contenido.length && (!s.cambioDesde)) return s.contenido;
    return q ? [`${q.alimento.marca} ${q.alimento.nombre}`, ...q.consumibles.map(x => `${x.nombre} × ${x.cantidad}`)] : [];
  }
  const cs = panel('suscripcion');
  cs.addEventListener('change', e => { if (e.target.name === 'plan') { const s = N.suscripcion(); const igual = e.target.value === (s.planId || (/compa/i.test(s.plan) ? 'compania' : 'esencial')); cs.querySelector('.mp-cambiar').disabled = igual; cs.querySelector('#mp-cambiar-n').hidden = !igual; } });
  cs.addEventListener('click', async e => {
    const t = e.target, hacer = async (a, p) => { try { await N.accionSuscripcion(a, p); } catch (x) { alertar(cs, 'No se pudo aplicar el cambio. Inténtalo de nuevo.'); return false; } return true; };
    if (t.closest('.mp-cambiar')) { const v = cs.querySelector('[name=plan]:checked').value; if (await hacer('cambiar', v)) { pintarSus(); const ok = cs.querySelector('.mp-ok'); ok.textContent = `Listo: cambiaste al plan ${D.planes[v].nombre}. Aplica desde la siguiente caja.`; ok.hidden = false; } }
    else if (t.closest('.mp-pausar')) { if (await hacer('pausar')) pintarSus(); cs.querySelector('.mp-reanudar')?.focus(); }
    else if (t.closest('.mp-reanudar')) { if (await hacer('reanudar')) pintarSus(); cs.querySelector('.mp-pausar')?.focus(); }
    else if (t.closest('.mp-cancelar')) { confirmarCancelar = true; pintarSus(); cs.querySelector('.mp-no').focus(); }
    else if (t.closest('.mp-no')) { confirmarCancelar = false; pintarSus(); cs.querySelector('.mp-cancelar').focus(); }
    else if (t.closest('.mp-si')) { confirmarCancelar = false; if (await hacer('cancelar')) pintarSus(); }
  });
  // Botón ocupado mientras el servidor responde: no se puede pulsar dos veces y el lector de pantalla lo anuncia
  function ocupado(b, si) {
    if (!b) return;
    if (si) { b.dataset.txt = b.textContent; b.textContent = 'Guardando…'; b.disabled = true; b.setAttribute('aria-busy', 'true'); }
    else { b.textContent = b.dataset.txt || b.textContent; b.disabled = false; b.removeAttribute('aria-busy'); }
  }
  cs.addEventListener('click', async e => {
    const b = e.target.closest('.mp-aceptar, .mp-mantener'); if (!b) return;
    const si = b.classList.contains('mp-aceptar'); let er = cs.querySelector('.mp-prop-e');
    cs.querySelectorAll('.mp-aceptar, .mp-mantener').forEach(x => { x.disabled = true; }); ocupado(b, true); er.hidden = true;
    try {
      const s = await N.responderPropuesta(si); pintarSus();
      const ok = cs.querySelector('.mp-ok');
      ok.textContent = si ? `Listo: desde la siguiente caja, ${s.g} g al día, una cada ${s.dias} días y ${pesos(s.precio)} por caja.` : 'Listo: su suscripción sigue igual.'; ok.hidden = false;
    } catch (x) {
      if (x && x.codigo === 'propuesta_vencida') pintarSus();   // muestra la propuesta nueva antes del mensaje
      const e2 = cs.querySelector('.mp-prop-e') || er;
      cs.querySelectorAll('.mp-aceptar, .mp-mantener').forEach(y => { y.disabled = false; }); if (b.isConnected) ocupado(b, false);
      er = e2; er.textContent = `${x && x.amigable ? x.message : 'No se pudo guardar tu respuesta. Revisa tu conexión.'}${x && x.codigo === 'TimeoutError' ? '' : ' Tu suscripción no cambió; vuelve a intentarlo.'}`; er.hidden = false;
    }
  });
  function alertar(c, txt) { let p = c.querySelector('.mp-alerta'); if (!p) { p = document.createElement('p'); p.className = 'r-error mp-alerta'; p.setAttribute('role', 'alert'); c.prepend(p); } p.textContent = txt; }

  // ---------- Pedidos ----------
  function pintarPedidos() {
    const c = panel('pedidos'), ps = N.pedidos();
    if (!ps.length) { c.innerHTML = `<div class="c-vacio"><p>Todavía no hay pedidos.</p><a class="btn" href="index.html#la-caja">Ir a la tienda</a></div>`; return; }
    c.innerHTML = `<ul class="mp-pedidos">${ps.map(p => `<li><details><summary><span class="mp-pnum"><b>${esc(p.num)}</b><small>${fecha(p.fecha)}</small></span>
        <span class="mp-chip e-${p.estado}">${esc(N.ESTADOS_PEDIDO[p.estado] || p.estado)}</span><span class="mp-ptot">${pesos(p.total)}</span></summary>
        <div class="mp-pdet"><table><caption class="sr">Productos del pedido ${esc(p.num)}</caption><thead><tr><th scope="col">Producto</th><th scope="col">Cantidad</th><th scope="col">Importe</th></tr></thead>
          <tbody>${(p.items || []).map(i => `<tr><td>${esc(i.nombre)}</td><td>${i.cantidad}</td><td>${pesos(i.precio * i.cantidad)}</td></tr>`).join('')}
          <tr><td>Envío</td><td></td><td>${p.envio ? pesos(p.envio) : 'Incluido'}</td></tr></tbody>
          <tfoot><tr><th scope="row">Total</th><td></td><td>${pesos(p.total)}</td></tr></tfoot></table>
          <p class="mp-sub">Entrega en ${esc([p.entrega && p.entrega.colonia, p.entrega && p.entrega.cp && 'C.P. ' + p.entrega.cp, 'Hermosillo'].filter(Boolean).join(', '))} · Pago preferido: ${esc(p.metodo || '—')}</p>
          ${p.estado === 'pendiente_pago' ? '<p class="nota">Pago pendiente: no hay un proveedor de pago conectado (modo de desarrollo). No se ha cobrado nada y el pedido no se prepara hasta confirmar el pago.</p>' : ''}
        </div></details></li>`).join('')}</ul>`;
  }

  // ---------- Alimento: predicción con supuestos que la persona puede cambiar ----------
  function pintarAlimento() {
    const c = panel('alimento'), ms = N.mascotas(), con = N.leer(N.K.consumo, null) || {};
    const prods = [D.alimento.mediano, D.adulto.mediano, D.alimento.pequeno, D.adulto.pequeno].filter((p, i, l) => p && l.findIndex(x => x.id === p.id) === i);
    const m0 = ms.find(m => m.id === con.mascota) || ms[0];
    const v = Object.assign({ mascota: m0 ? m0.id : '', producto: prods[0].id, kg: prods[0].kg, gramosDia: gramosDe(m0) || '', inicio: hoyISO(), perros: 1, avisoDias: 7 }, con);
    c.innerHTML = `<p class="mp-intro">Con el tamaño del bulto, lo que come al día y la fecha en que lo abriste, calculamos cuándo se acaba y cuándo conviene pedir el siguiente. Todos los datos se pueden cambiar.</p>
      <form class="mp-form f-consumo" novalidate>
        <div class="mp-dos"><label>Perro<select class="campo" name="mascota"><option value="">Sin elegir</option>${ms.map(m => `<option value="${m.id}"${m.id === v.mascota ? ' selected' : ''}>${esc(m.nombre)}</option>`).join('')}</select></label>
          <label>Alimento<select class="campo" name="producto">${prods.map(p => `<option value="${p.id}" data-kg="${p.kg}"${p.id === v.producto ? ' selected' : ''}>${esc(p.marca + ' ' + p.nombre)} · ${p.kg} kg</option>`).join('')}<option value="otro"${v.producto === 'otro' ? ' selected' : ''}>Otro alimento</option></select></label></div>
        <div class="mp-dos"><label>Tamaño del bulto (kg)<input class="campo" type="number" name="kg" min="0.5" max="40" step="0.01" inputmode="decimal" value="${v.kg}" required></label>
          <label>Gramos al día, por perro<input class="campo" type="number" name="gramosDia" min="10" max="2000" step="5" inputmode="numeric" value="${v.gramosDia}" required aria-describedby="mp-g-ayuda"></label></div>
        <p class="nota" id="mp-g-ayuda">${m0 && gramosDe(m0) ? `Para ${esc(m0.nombre)} estimamos ${gramosDe(m0)} g al día con su peso, edad y actividad. Si la tabla de la bolsa o tu veterinario dicen otra cantidad, escribe esa.` : 'Escribe lo que le das al día, o guarda su peso en "Mis perros" para que lo estimemos.'}</p>
        <div class="mp-dos"><label>Abriste el bulto el<input class="campo" type="date" name="inicio" max="${hoyISO()}" value="${v.inicio}" required></label>
          <label>Perros que comen de este bulto<input class="campo" type="number" name="perros" min="1" max="6" step="1" value="${v.perros}" required></label></div>
        <label>Avisarme antes, con estos días de margen<input class="campo" type="number" name="avisoDias" min="2" max="21" step="1" value="${v.avisoDias}" required></label>
        <p class="r-error" role="alert" hidden></p>
        <button class="btn" type="submit">Calcular</button>
      </form>
      <div class="mp-resultado" aria-live="polite"></div>`;
    resultado();
  }
  function resultado() {
    const c = panel('alimento'), con = N.leer(N.K.consumo, null), r = con && N.prediccion(con), out = c.querySelector('.mp-resultado');
    if (!out) return;
    if (!r) { out.innerHTML = ''; return; }
    const av = N.avisos();
    out.innerHTML = `<div class="mp-pred">
      <p class="label">Resultado · estimación</p>
      <p class="mp-grande">Le ${r.diasRestantes === 1 ? 'queda 1 día' : `quedan unos ${r.diasRestantes} días`}</p>
      <div class="mp-medidor" role="img" aria-label="Queda ${Math.round(r.pct * 100)} % del bulto"><i style="width:${Math.round(r.pct * 100)}%"></i></div>
      <dl class="s-datos"><dt>Queda en el bulto</dt><dd>${(r.restanteG / 1000).toFixed(1)} kg de ${(+con.kg).toFixed(1)} kg (${Math.round(r.pct * 100)} %)</dd>
        <dt>Consumo</dt><dd>${r.porDia} g al día${+con.perros > 1 ? ` entre ${con.perros} perros` : ''}</dd>
        <dt>Le dura en total</dt><dd>${r.dias} días</dd>
        <dt>Se acaba</dt><dd>Alrededor del ${fecha(r.fin)}</dd>
        <dt>Pide el siguiente</dt><dd>A más tardar el ${fecha(r.aviso)}</dd></dl>
      <p class="nota">${ESTIMADO}</p>
      <p class="nota">${av.alimento_por_acabar ? 'Tienes activado el aviso de "alimento por acabarse". El envío de correos todavía no está conectado, así que por ahora el aviso solo se ve aquí.' : 'Puedes activar el aviso de "alimento por acabarse" en <a href="#cuenta">Cuenta y avisos</a>.'}</p>
    </div>`;
  }
  const ca = panel('alimento');
  ca.addEventListener('change', e => {
    const f = e.target.form; if (!f || !f.classList.contains('f-consumo')) return;
    if (e.target.name === 'producto') { const o = e.target.selectedOptions[0]; if (o.dataset.kg) f.kg.value = o.dataset.kg; }
    if (e.target.name === 'mascota') { const m = N.mascotas().find(x => x.id === e.target.value), g = gramosDe(m); if (g) f.gramosDia.value = g; }
  });
  ca.addEventListener('submit', e => {
    const f = e.target.closest('.f-consumo'); if (!f) return;
    e.preventDefault();
    const er = f.querySelector('.r-error'), malos = [...f.querySelectorAll('input')].filter(i => !i.checkValidity() || (i.name === 'inicio' && i.value > hoyISO()));
    f.querySelectorAll('input').forEach(i => malos.includes(i) ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'));
    if (malos.length) {
      const i = malos[0];
      er.textContent = i.name === 'inicio' ? 'La fecha en que abriste el bulto no puede ser futura.' : i.name === 'kg' ? 'El bulto va de 0.5 a 40 kg.' : i.name === 'gramosDia' ? 'Escribe los gramos al día (de 10 a 2,000).' : 'Revisa los datos marcados.';
      er.hidden = false; i.focus(); return;
    }
    er.hidden = true;
    N.guardar(N.K.consumo, { mascota: f.mascota.value, producto: f.producto.value, kg: +f.kg.value, gramosDia: +f.gramosDia.value, inicio: f.inicio.value, perros: +f.perros.value, avisoDias: +f.avisoDias.value });
    resultado();
  });

  // ---------- Cuenta y avisos ----------
  function pintarCuenta() {
    const c = panel('cuenta'), cu = N.cuenta(), av = N.avisos();
    const ch = (k, t, d) => `<label class="casilla"><input type="checkbox" name="${k}"${av[k] ? ' checked' : ''}><span><b>${t}</b><small>${d}</small></span></label>`;
    c.innerHTML = `<form class="mp-form f-cuenta" novalidate>
        <h3>Tus datos</h3>
        <label>Nombre<input class="campo" name="nombre" autocomplete="name" value="${esc(cu.nombre || '')}"></label>
        <div class="mp-dos"><label>Correo<input class="campo" type="email" pattern="[^@ ]+@[^@ ]+[.][^@ ]+" name="correo" autocomplete="email" value="${esc((usuario && usuario.email) || cu.correo || '')}"${usuario ? ' readonly' : ''} aria-describedby="mp-e-c"></label>
          <label>Teléfono<input class="campo" type="tel" name="telefono" autocomplete="tel" inputmode="tel" pattern="( *[0-9]){10} *" maxlength="14" value="${esc(cu.telefono || '')}" aria-describedby="mp-e-t"></label></div>
        <p class="r-error" id="mp-e-c" hidden>Escribe un correo válido.</p><p class="r-error" id="mp-e-t" hidden>El teléfono lleva 10 dígitos.</p>
        <h3>Dirección de entrega</h3>
        <label>Calle y número<input class="campo" name="calle" autocomplete="address-line1" value="${esc(cu.calle || '')}"></label>
        <div class="mp-dos"><label>Colonia<input class="campo" name="colonia" value="${esc(cu.colonia || '')}"></label>
          <label>Código postal<input class="campo" name="cp" inputmode="numeric" pattern="83[0-9]{3}" maxlength="5" value="${esc(cu.cp || '')}" aria-describedby="mp-e-cp"></label></div>
        <p class="r-error" id="mp-e-cp" hidden>Por ahora solo entregamos en Hermosillo: el código postal empieza con 83.</p>
        <p class="nota">Con estos datos se llena tu próximo pedido.</p>
        <div class="mp-acciones"><button class="btn" type="submit">Guardar datos</button><p class="mp-ok" role="status" hidden></p></div>
      </form>
      <form class="mp-form f-avisos" novalidate>
        <h3>Avisos por correo</h3>
        <p>Todos empiezan apagados. Solo te escribimos para lo que actives, y puedes apagarlo cuando quieras.</p>
        ${ch('aviso_cobro', 'Antes de cada cobro', 'Al menos 5 días antes, con el monto y la fecha.')}
        ${ch('alimento_por_acabar', 'Cuando su alimento esté por acabarse', 'Con la fecha que calculas en "Alimento".')}
        ${ch('novedades', 'Novedades y promociones de PetLife', 'Como mucho una vez al mes.')}
        <p class="nota">${av.consentimiento ? `Diste tu consentimiento el ${fecha(av.consentimiento)}.` : 'No has activado ningún aviso.'} El envío de correos todavía no está conectado: guardamos tu elección para cuando lo esté.</p>
        <div class="mp-acciones"><button class="btn" type="submit">Guardar avisos</button><p class="mp-ok" role="status" hidden></p></div>
      </form>
      <div class="mp-form">
        <h3>Tus datos en este navegador</h3>
        <p>Puedes borrar todo lo que Mi PetLife guardó aquí: perros, pedidos, suscripción, datos y avisos${N.remoto ? '' : ', y las cuentas creadas aquí'}.${N.remoto ? ' Lo que está en tu cuenta no se borra con esto; para eso escríbenos a <a href="mailto:lifepet242@gmail.com">lifepet242@gmail.com</a> (derechos ARCO).' : ''}</p>
        <div class="mp-borrar"><button class="btn2 mp-peligro mp-borrar-b" type="button">Borrar mis datos de este navegador</button></div>
      </div>`;
  }
  const cc = panel('cuenta');
  cc.addEventListener('submit', async e => {
    e.preventDefault();
    const f = e.target, ok = f.querySelector('.mp-ok');
    if (f.classList.contains('f-cuenta')) {
      const m = (id, i) => { const mal = !!i.value && !i.checkValidity(); f.querySelector('#' + id).hidden = !mal; mal ? i.setAttribute('aria-invalid', 'true') : i.removeAttribute('aria-invalid'); return mal; };
      const malos = [m('mp-e-c', f.correo), m('mp-e-t', f.telefono), m('mp-e-cp', f.cp)];
      if (malos.some(Boolean)) { f.querySelector('[aria-invalid]').focus(); return; }
      try { await N.guardarCuenta({ nombre: f.nombre.value.trim(), correo: f.correo.value.trim(), telefono: f.telefono.value.trim(), calle: f.calle.value.trim(), colonia: f.colonia.value.trim(), cp: f.cp.value.trim(), recordar: true }); ok.textContent = 'Guardado.'; }
      catch (x) { ok.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; }
      ok.hidden = false; pintarResumen();
    } else if (f.classList.contains('f-avisos')) {
      try { await N.guardarAvisos({ aviso_cobro: f.aviso_cobro.checked, alimento_por_acabar: f.alimento_por_acabar.checked, novedades: f.novedades.checked }); pintarCuenta(); const o = cc.querySelector('.f-avisos .mp-ok'); o.textContent = 'Tus avisos quedaron guardados.'; o.hidden = false; }
      catch (x) { ok.textContent = 'No se pudo guardar. Inténtalo de nuevo.'; ok.hidden = false; }
    }
  });
  cc.addEventListener('click', e => {
    const b = cc.querySelector('.mp-borrar');
    if (e.target.closest('.mp-borrar-b')) { b.innerHTML = `<p role="alert"><b>¿Borrar todo lo de este navegador?</b> No se puede deshacer.</p><button class="btn mp-borrar-si" type="button">Sí, borrar</button> <button class="btn2 mp-borrar-no" type="button">No</button>`; b.querySelector('.mp-borrar-no').focus(); }
    else if (e.target.closest('.mp-borrar-no')) pintarCuenta();
    else if (e.target.closest('.mp-borrar-si')) {
      ['historial', 'mascotas', 'cuenta', 'avisos', 'sus', 'consumo', 'recorrido', 'contador', 'fotos', ...(N.remoto ? [] : ['cuentas', 'sesion'])].forEach(k => N.guardar(N.K[k], null));
      if (!N.remoto && usuario) { usuario = null; pintarModo(); }
      N.guardar('petlife-carrito', null);
      pintarCuenta(); const o = document.createElement('p'); o.className = 'mp-ok'; o.setAttribute('role', 'status'); o.textContent = 'Listo: borramos los datos de Mi PetLife de este navegador.'; cc.prepend(o);
    }
  });

  // ---------- Arranque ----------
  function pintar(id) {
    ({ resumen: pintarResumen, mascotas: pintarMascotas, suscripcion: pintarSus, pedidos: pintarPedidos, alimento: pintarAlimento, cuenta: pintarCuenta })[id]();
  }
  panel('resumen').addEventListener('click', e => {
    if (e.target.closest('.mp-importar')) importarRecorrido();
    if (e.target.closest('[data-nuevo]')) editando = 'nuevo';
  });
  function contarCarrito() { let n = 0; try { n = JSON.parse(localStorage.getItem('petlife-carrito') || '[]').reduce((t, i) => t + (i.cantidad || 1), 0); } catch (e) {} document.querySelectorAll('.cart span').forEach(s => { s.textContent = `(${n})`; }); }
  async function iniciar() {
    // El menú de secciones se pega debajo del encabezado, que en celular ocupa dos renglones
    const nav = document.querySelector('.nav');
    const altoNav = () => document.documentElement.style.setProperty('--nav-h', nav.offsetHeight + 'px');
    if (nav) { altoNav(); if (window.ResizeObserver) new ResizeObserver(altoNav).observe(nav); }
    const nom = String(N.cuenta().nombre || '').trim().split(/\s+/)[0];
    if (nom) document.querySelector('.mp-hola').textContent = 'Hola, ' + nom;
    pintarModo(); contarCarrito();
    mostrar(location.hash.slice(1));
    const sec = SECC.includes(location.hash.slice(1)) && document.getElementById(location.hash.slice(1));
    if (sec) requestAnimationFrame(() => sec.scrollIntoView({ block: 'start' })); // el salto del navegador fue antes de medir el encabezado
    usuario = await N.usuarioActual();
    if (usuario && N.remoto) { await N.sincronizar().catch(() => {}); N.track('sesion_iniciada'); }
    pintarModo(); mostrar(location.hash.slice(1));
    N.alCambiarSesion(async u => { const antes = usuario && usuario.id; usuario = u; if (u && u.id !== antes && N.remoto) await N.sincronizar().catch(() => {}); pintarModo(); mostrar(location.hash.slice(1)); });
  }
  iniciar();
})();
