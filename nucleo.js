/* Núcleo de PetLife: datos del cliente, cuenta, analítica y cálculos que comparten todas las páginas.
   - Modo local (sin Supabase configurado): todo vive en el navegador de quien lo usa y así se le dice en pantalla.
   - Modo nube (petlife-config.js con URL y clave anon): la sesión es por enlace al correo y cada quien ve solo
     sus filas (políticas RLS en supabase/esquema.sql). Los precios del pedido los calcula el servidor, no el navegador.
   - Pagos: no hay pasarela conectada. Ningún pedido se marca como pagado; quedan "pendientes de pago". */
(() => {
  const C = window.PETLIFE_CONFIG || {};
  const D = window.PETLIFE || null;
  const remoto = !!(C.supabaseUrl && C.supabaseAnonKey);
  const K = {
    historial: 'petlife-historial', mascotas: 'petlife-mascotas', cuenta: 'petlife-cuenta', avisos: 'petlife-avisos',
    sus: 'petlife-suscripcion', consumo: 'petlife-consumo', recorrido: 'petlife-recorrido', contador: 'petlife-pedidos',
    cuentas: 'petlife-cuentas', sesion: 'petlife-sesion', fotos: 'petlife-fotos'
  };
  const leer = (k, def) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch (e) { return def; } };
  const guardar = (k, v) => { try { if (v === null || v === undefined) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const DIA = 864e5;

  // ---------- Porción estimada (la misma regla para el configurador, el asistente y Mi PetLife) ----------
  // Calibrada con el dato de Max (12.4 kg, 8 meses, muy activo: 214 g al día, tabla de Royal Canin).
  // Es una estimación para planear compras, no una indicación veterinaria.
  const ACT = { baja: 0.85, media: 0.93, alta: 1 };
  function porcion(kg, meses, actividad) {
    const act = (ACT[actividad] || ACT.media) / ACT.alta;
    const cachorrito = meses !== null && meses !== undefined && meses < 4 ? 1.3 : 1;
    return Math.max(25, Math.round(214 * Math.pow(kg / 12.4, 0.75) * act * cachorrito / 5) * 5);
  }
  // Límites del perfil: los mismos en el configurador y en Mi PetLife
  const LIM = { pesoMin: 0.5, pesoMax: (D && D.modelo && D.modelo.pesoMax) || 38, pesoNicho: 25, anios: 20 };
  const edadMeses = nacimiento => {
    if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(String(nacimiento || ''))) return null; // en Firefox el mes es texto libre
    const [y, m] = String(nacimiento).split('-').map(Number), h = new Date();
    return (h.getFullYear() - y) * 12 + (h.getMonth() + 1 - m);
  };

  // ---------- Precio por caja: se cobra cuando sale la caja, y la caja sale cuando se le acaba el bulto ----------
  // perro = { nombre, peso, meses, actividad, tam }. Sin perro, se cotiza con el de ejemplo (Max).
  const redondo = n => Math.round(n);
  function costoAlimento(a) { const M = D.modelo; return M.costoAlimento[a.id] !== undefined ? M.costoAlimento[a.id] : a.precio * (1 - M.descuentoRevendedor); }
  const conMargen = c => c * (1 + D.modelo.margen) / (1 - D.modelo.comision);
  // Consumibles (decisión del equipo, dic 2026): se cobran las piezas que se entregan, redondeadas.
  // Costo de cada pieza: su parte de consumiblesMes (costo de revendedor al mes) según su precio de tienda. Es una estimación,
  // como el descuento del alimento de adulto: no hay precio de revendedor por pieza
  const piezas = (x, dias) => Math.max(1, Math.round(x.porMes * dias / 30));
  const costoPieza = x => x.precio * D.modelo.consumiblesMes / D.consumibles.reduce((t, c) => t + c.precio * c.porMes, 0);
  function cotizar(planId, perro) {
    if (!D || !D.modelo || !D.planes[planId]) return null;
    const M = D.modelo, p = Object.assign({}, D.ejemplo, perro || {});
    const meses = p.meses === undefined ? null : p.meses, tam = p.tam === 'pequeno' ? 'pequeno' : 'mediano';
    const adulto = meses !== null && meses >= D.alimento[tam].hastaMeses;
    const a = adulto ? D.adulto[tam] : D.alimento[tam];
    const g = porcion(p.peso || 10, meses, p.actividad);
    const dias = Math.min(M.frecuenciaMax, Math.max(M.frecuenciaMin, Math.floor(a.kg * 1000 / g)));
    const compania = planId === 'compania';
    const consumibles = compania ? D.consumibles.map(x => ({ id: x.id, nombre: `${x.marca} ${x.nombre}`, presentacion: x.presentacion, cantidad: piezas(x, dias), precioTienda: x.precio, costo: costoPieza(x) })) : [];
    const precio = redondo(conMargen(costoAlimento(a) + M.envio + consumibles.reduce((t, x) => t + x.cantidad * x.costo, 0)));
    const kitTienda = D.kit.reduce((t, x) => t + x.precio, 0);
    const kit = compania ? { precio: redondo(conMargen(kitTienda * (1 - M.descuentoKit))), tienda: kitTienda, items: D.kit.map(x => ({ id: x.id, nombre: `${x.marca} ${x.nombre}` })) } : null;
    // Lo mismo comprado por tu cuenta en la tienda, con envío, para la comparación honesta
    const tienda = a.precio + M.envio + consumibles.reduce((t, x) => t + x.precioTienda * x.cantidad, 0);
    return { planId, plan: D.planes[planId], perro: p, alimento: a, adulto, estimado: M.costoAlimento[a.id] === undefined, g, dias, precio,
      mensual: redondo(precio * 30 / dias), kit, consumibles, tienda, primera: precio + (kit ? kit.precio : 0) };
  }
  // IVA incluido en un precio final (16 %)
  const ivaIncluido = total => Math.round(total * 16 / 116 * 100) / 100;
  // Del estado del configurador o de una mascota guardada a lo que necesita cotizar()
  const perroDe = m => m ? { nombre: (m.nombre || '').trim(), peso: m.peso || m.pesoSug || 10, meses: edadMeses(m.nacimiento), actividad: m.actividad || 'media', tam: m.tam || 'mediano' } : null;
  const cadaDias = d => d === 1 ? 'cada día' : `cada ${d} días`;

  // ---------- Predicción de consumo: cuándo se acaba el bulto y cuándo avisar ----------
  // Entrada: kg del bulto, gramos al día por perro, fecha en que se abrió, número de perros que comen de él.
  function prediccion({ kg, gramosDia, inicio, perros = 1, avisoDias = 7 }) {
    kg = +kg; gramosDia = +gramosDia; perros = Math.max(1, +perros || 1);
    if (!(kg > 0) || !(gramosDia > 0) || !inicio) return null;
    const total = kg * 1000, porDia = gramosDia * perros;
    const dias = Math.floor(total / porDia);
    const ini = new Date(inicio + 'T12:00:00');
    if (isNaN(ini)) return null;
    const fin = new Date(ini.getTime() + dias * DIA), aviso = new Date(fin.getTime() - avisoDias * DIA);
    const pasados = Math.max(0, Math.floor((Date.now() - ini.getTime()) / DIA));
    const restante = Math.max(0, total - pasados * porDia);
    return { dias, fin, aviso, pasados, restanteG: restante, pct: restante / total, diasRestantes: Math.max(0, dias - pasados), porDia };
  }

  // ---------- Analítica: eventos sin datos personales → dataLayer y, en modo nube, a la tabla events ----------
  window.dataLayer = window.dataLayer || [];
  let sesion = ''; try { sesion = sessionStorage.getItem('petlife-sesion') || ''; if (!sesion) { sesion = Math.random().toString(36).slice(2, 12); sessionStorage.setItem('petlife-sesion', sesion); } } catch (e) {}
  const EVENTOS = ['hero_cta', 'configurador_iniciado', 'configurador_paso', 'configurador_completado', 'producto_visto', 'busqueda_catalogo',
    'agregado_carrito', 'checkout_iniciado', 'checkout_paso', 'pedido_registrado', 'suscripcion_creada', 'suscripcion_pausada',
    'suscripcion_reanudada', 'suscripcion_cancelada', 'plan_cambiado', 'mascota_guardada', 'sesion_iniciada', 'cotizacion_aceptada', 'cotizacion_rechazada'];
  function track(nombre, props = {}) {
    if (!EVENTOS.includes(nombre)) return;
    const limpio = {}; // solo valores cortos y sin datos personales
    Object.entries(props).forEach(([k, v]) => { if (['string', 'number', 'boolean'].includes(typeof v)) limpio[k] = typeof v === 'string' ? v.slice(0, 60) : v; });
    window.dataLayer.push(Object.assign({ event: nombre }, limpio));
    if (remoto) sb().then(c => c && c.from('events').insert({ nombre, props: limpio, sesion })).catch(() => {});
  }

  // ---------- Supabase (solo si está configurado) ----------
  let cliente = null, cargando = null;
  function sb() {
    if (!remoto) return Promise.resolve(null);
    if (cliente) return Promise.resolve(cliente);
    cargando = cargando || import('./vendor/supabase-js-2.45.4.js').then(() => self.supabase)   // copia local: el CDN a veces tardaba más de 20 s
      .then(m => (cliente = m.createClient(C.supabaseUrl, C.supabaseAnonKey, { auth: { persistSession: true, detectSessionInUrl: true } })))
      .catch(() => null);
    return cargando;
  }
  async function usuario() {
    const c = await sb(); if (!c) return null;
    const { data } = await c.auth.getSession();
    return data && data.session ? data.session.user : null;
  }
  async function enviarEnlace(correo, volverA) {
    const c = await aTiempo(sb()); if (!c) throw new Error('sin-servidor');   // supabase-js viene de un CDN que puede tardar
    const { error } = await aTiempo(c.auth.signInWithOtp({ email: correo, options: { emailRedirectTo: volverA || location.href.split('#')[0] } }));
    if (error) throw error;
  }
  // Cuenta con correo y contraseña. Supabase manda un correo para confirmarla (si el proyecto lo pide) y,
  // para no revelar qué correos tienen cuenta, a un correo ya registrado le responde con un usuario sin identidades
  async function crearCuenta(correo, clave, volverA) {
    if (!remoto) return crearLocal(correo, clave);
    const c = await aTiempo(sb()); if (!c) throw new Error('sin-servidor');   // supabase-js viene de un CDN que puede tardar
    const { data, error } = await aTiempo(c.auth.signUp({ email: correo, password: clave, options: { emailRedirectTo: volverA || location.href.split('#')[0] } }));
    if (error) throw error;
    return { confirmar: !data.session, existia: !!(data.user && Array.isArray(data.user.identities) && !data.user.identities.length) };
  }
  async function entrarConClave(correo, clave) {
    if (!remoto) return entrarLocal(correo, clave);
    const c = await aTiempo(sb()); if (!c) throw new Error('sin-servidor');   // supabase-js viene de un CDN que puede tardar
    const { error } = await aTiempo(c.auth.signInWithPassword({ email: correo, password: clave }));
    if (error) throw error;
  }
  async function salir() {
    if (!remoto) { guardar(K.sesion, null); return avisar(null); }
    const c = await sb(); if (c) await c.auth.signOut();
    // Lo de la cuenta vive en la nube: no se deja en este navegador para quien lo use después ni se mezcla con otra cuenta.
    // Las fotos sí se guardan aparte (no se suben): vuelven cuando esa cuenta entra de nuevo aquí
    guardar(K.fotos, Object.assign(leer(K.fotos, {}), Object.fromEntries(mascotas().filter(m => m.remotoId && m.foto).map(m => [m.remotoId, m.foto]))));
    [K.historial, K.mascotas, K.cuenta, K.avisos, K.sus].forEach(k => guardar(k, null));
  }
  async function alCambiarSesion(fn) { if (!remoto) { oyentes.push(fn); return; } const c = await sb(); if (c) c.auth.onAuthStateChange((_e, s) => fn(s ? s.user : null)); }
  // Quien tiene la sesión, con o sin Supabase: lo que muestra la interfaz
  async function usuarioActual() { if (remoto) return usuario(); const e = leer(K.sesion, null); return e && leer(K.cuentas, {})[e] ? { id: 'local:' + e, email: e, local: true } : null; }

  // ---------- Cuentas sin Supabase: viven solo en este navegador ----------
  // shortcut: la cuenta y sus datos quedan en este navegador (no se ven en otro equipo ni separan datos entre cuentas); con Supabase conectado se usa la cuenta real
  // La contraseña no se guarda: se guarda su derivación PBKDF2 (SHA-256, 210 000 vueltas) con una sal al azar
  const oyentes = [];
  const avisar = u => { oyentes.forEach(f => f(u)); };
  const hex = b => [...new Uint8Array(b)].map(x => x.toString(16).padStart(2, '0')).join('');
  async function derivar(clave, sal) {
    const k = await crypto.subtle.importKey('raw', new TextEncoder().encode(clave), 'PBKDF2', false, ['deriveBits']);
    return hex(await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: new TextEncoder().encode(sal), iterations: 210000 }, k, 256));
  }
  const errorCon = code => Object.assign(new Error(code), { code });
  async function crearLocal(correo, clave) {
    correo = correo.trim().toLowerCase();
    if (clave.length < 8) throw errorCon('weak_password');
    const cs = leer(K.cuentas, {});
    if (cs[correo]) return { confirmar: false, existia: true };
    const sal = hex(crypto.getRandomValues(new Uint8Array(16)));
    cs[correo] = { sal, hash: await derivar(clave, sal), creada: new Date().toISOString() };
    guardar(K.cuentas, cs); guardar(K.sesion, correo);
    avisar(await usuarioActual());
    return { confirmar: false, existia: false };
  }
  async function entrarLocal(correo, clave) {
    correo = correo.trim().toLowerCase();
    const c = leer(K.cuentas, {})[correo];
    if (!c || await derivar(clave, c.sal) !== c.hash) throw errorCon('invalid_credentials');
    guardar(K.sesion, correo); avisar(await usuarioActual());
  }

  // ---------- Cuenta y avisos ----------
  const cuenta = () => leer(K.cuenta, {});
  async function guardarCuenta(datos) {
    const c0 = Object.assign(cuenta(), datos); guardar(K.cuenta, c0);
    const u = await usuario();
    if (u) {
      const { error } = await cliente.from('customers').upsert({ id: u.id, nombre: c0.nombre || null, telefono: c0.telefono || null, calle: c0.calle || null, colonia: c0.colonia || null, cp: c0.cp || null });
      if (error) throw error;
    }
    return c0;
  }
  // Avisos: todos apagados hasta que la persona los encienda. Se guarda cuándo dio su consentimiento.
  const avisosBase = { aviso_cobro: false, alimento_por_acabar: false, novedades: false, canal: 'correo', consentimiento: null };
  const avisos = () => Object.assign({}, avisosBase, leer(K.avisos, {}));
  async function guardarAvisos(a) {
    const alguno = a.aviso_cobro || a.alimento_por_acabar || a.novedades;
    const v = Object.assign(avisos(), a, { consentimiento: alguno ? new Date().toISOString() : null });
    guardar(K.avisos, v);
    const u = await usuario();
    if (u) {
      const { error } = await cliente.from('notification_preferences').upsert({ customer_id: u.id, aviso_cobro: v.aviso_cobro, alimento_por_acabar: v.alimento_por_acabar, novedades: v.novedades, canal: v.canal, consentimiento: v.consentimiento });
      if (error) throw error;
    }
    return v;
  }

  // ---------- Mascotas ----------
  const mascotas = () => leer(K.mascotas, []);
  const nuevaId = () => 'm' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
  // Historial: qué datos cambiaron al editar un perro, con su valor de antes y el de después (los últimos 20 cambios)
  const CAMPOS = ['nombre', 'raza', 'tam', 'nacimiento', 'peso', 'actividad', 'sensible', 'preferencia', 'restricciones', 'alimentoActual', 'sexo', 'objetivo', 'notas'];
  const llanoValor = x => Array.isArray(x) ? [...x].sort().join(',') : x === null || x === undefined ? '' : String(x);
  const cambiosDe = (a, b) => CAMPOS.filter(k => llanoValor(a[k]) !== llanoValor(b[k])).map(k => [k, a[k] ?? '', b[k] ?? '']);
  async function guardarMascota(m) {
    m = Object.fromEntries(Object.entries(m).filter(([, x]) => x !== undefined)); // un id vacío no debe borrar el nuevo
    const l = mascotas(), i = m.id ? l.findIndex(x => x.id === m.id) : -1, previo = i >= 0 ? l[i] : null;
    const v = Object.assign({ id: nuevaId(), sensible: [], restricciones: [] }, i >= 0 ? l[i] : {}, m, { actualizado: new Date().toISOString() });
    if (i >= 0) { const c = cambiosDe(l[i], v); if (c.length) v.cambios = [{ f: v.actualizado, c }, ...(l[i].cambios || [])].slice(0, 20); }
    const u = await usuario();
    // Con Supabase manda el servidor: guardar_mascota guarda y recotiza su suscripción en una sola transacción,
    // y el navegador solo se actualiza con lo que el servidor confirmó. Si falla, aquí no cambia nada
    if (u) {
      const datos = { nombre: v.nombre, raza: v.raza || null, tam: v.tam || null, nacimiento: v.nacimiento ? v.nacimiento + '-01' : null,
        peso_kg: v.peso || null, actividad: v.actividad || null, sensibilidades: v.sensible || [], preferencia: v.preferencia || null,
        restricciones: v.restricciones || [], alimento_actual: v.alimentoActual || null, notas: v.notas || null, sexo: v.sexo || null, objetivo: v.objetivo || null, cambios: v.cambios || [] };
      const { data, error } = await cliente.rpc('guardar_mascota', { p_id: v.remotoId || null, p_datos: datos, p_version: (previo && previo.versionRemota) || null }).abortSignal(espera());
      if (error) throw amigable(error);
      v.remotoId = data.mascota.id; v.versionRemota = data.mascota.actualizado;
      if (data.suscripcion) guardar(K.sus, Object.assign(suscripcion() || {}, susDeNube(data.suscripcion), { mascotaId: v.id }));
    }
    const l2 = mascotas(), j = l2.findIndex(x => x.id === v.id);
    if (j >= 0) l2[j] = v; else l2.push(v);
    guardar(K.mascotas, l2);
    alinear(v, previo, !!u);
    track('mascota_guardada', { nueva: i < 0 });
    return v;
  }
  // El mismo perro vive en el configurador, en Mis perros y en su suscripción: al guardarlo se ponen al día los otros dos
  const PERFIL = ['nombre', 'raza', 'tam', 'nacimiento', 'peso', 'actividad', 'sensible', 'preferencia', 'restricciones', 'alimentoActual', 'sexo', 'objetivo', 'foto'];
  const esDeSus = (s, m, nombre) => !!s && (s.mascotaId ? s.mascotaId === m.id : !!s.perro && s.perro === nombre);
  const contenidoDe = q => [`${q.alimento.marca} ${q.alimento.nombre}`, ...q.consumibles.map(x => `${x.nombre} × ${x.cantidad}`)];
  function alinear(v, previo, remota) {
    const r = leer(K.recorrido, null);
    if (r && r.mascotaId === v.id) guardar(K.recorrido, Object.assign(r, Object.fromEntries(PERFIL.filter(k => v[k] !== undefined).map(k => [k, v[k]]))));
    if (remota) return; // con Supabase la suscripción ya la puso al día el servidor
    const s = suscripcion();
    if (!s || s.estado === 'cancelada' || s.ejemplo || !esDeSus(s, v, previo ? previo.nombre : v.nombre)) return;
    const pd = perroDe(v), c = cotizar(s.planId || 'esencial', pd); if (!c) return;
    Object.assign(s, { mascotaId: v.id, perro: v.nombre, plan: `Plan ${c.plan.nombre} para ${v.nombre}` });
    // El precio nuevo no se aplica solo: queda como propuesta hasta que la persona la acepte (decisión del equipo, dic 2026)
    if (c.precio === s.precio && c.dias === s.dias && c.g === s.g) delete s.propuesta;
    else s.propuesta = { f: new Date().toISOString(), perroDatos: pd, precio: c.precio, dias: c.dias, g: c.g, contenido: contenidoDe(c) };
    guardar(K.sus, s);
  }
  // Aceptar la cotización nueva (aplica desde la siguiente caja) o mantener la actual
  async function responderPropuesta(aceptar) {
    const s = suscripcion(); if (!s || !s.propuesta) return s;
    const u = await usuario(), ahora = new Date().toISOString();
    if (u && s.remotoId) {
      const { data, error } = await cliente.rpc('responder_propuesta', { p_id: s.remotoId, p_aceptar: !!aceptar, p_propuesta: s.propuesta.f }).abortSignal(espera());
      if (error) throw amigable(error);
      // Los precios cambiaron desde la cotización que vio: el servidor no aplicó nada y dejó la propuesta nueva
      if (data.vencida) { guardar(K.sus, Object.assign(s, susDeNube(data.suscripcion))); throw amigable({ message: 'propuesta_vencida' }); }
      const n = Object.assign(s, susDeNube(data.suscripcion), data.cambio ? { recotizada: { f: ahora, antes: { precio: +data.cambio.antes.precio, dias: data.cambio.antes.dias, g: data.cambio.antes.g } } } : { propuestaRechazada: ahora });
      guardar(K.sus, n); track(aceptar ? 'cotizacion_aceptada' : 'cotizacion_rechazada'); return n;
    }
    const p = s.propuesta; delete s.propuesta;
    if (aceptar) Object.assign(s, { perroDatos: p.perroDatos, precio: p.precio, dias: p.dias, g: p.g, contenido: p.contenido, cambioDesde: s.cobro || s.caja,
      recotizada: { f: ahora, antes: { precio: s.precio, dias: s.dias, g: s.g } } });
    else s.propuestaRechazada = ahora;
    guardar(K.sus, s); track(aceptar ? 'cotizacion_aceptada' : 'cotizacion_rechazada'); return s;
  }
  async function borrarMascota(id) {
    const m = mascotas().find(x => x.id === id);
    guardar(K.mascotas, mascotas().filter(x => x.id !== id));
    const u = await usuario();
    if (u && m && m.remotoId) { const { error } = await cliente.from('pets').delete().eq('id', m.remotoId); if (error) throw error; }
  }

  // ---------- Pedidos ----------
  const pedidos = () => leer(K.historial, []);
  const numeroLocal = () => 'PL-' + String((+leer(K.contador, 0) || 0) + 1).padStart(4, '0');
  // items: [{tipo:'producto'|'plan', id, nombre, cantidad, precio}]. En modo nube el servidor recalcula precios y total.
  const AMIGABLES = {
    ya_tiene_suscripcion: 'Ya tienes una suscripción. Para cambiar de plan, hazlo desde Mi PetLife.',
    cp_fuera_de_zona: 'Por ahora solo entregamos en Hermosillo (códigos postales que empiezan con 83).',
    producto_desconocido: 'Uno de los productos ya no está disponible. Revisa tu carrito.',
    plan_desconocido: 'Ese plan ya no está disponible.', sin_sesion: 'Tu sesión terminó. Vuelve a entrar en Mi PetLife.',
    // Antes que los nombres de funciones de abajo: "permission denied for function guardar_mascota" no es una migración faltante
    'JWT expired': 'Tu sesión terminó. Vuelve a entrar en Mi PetLife.', 'permission denied': 'Tu cuenta no tiene permiso para hacer eso. Vuelve a entrar en Mi PetLife.',
    TimeoutError: 'El servidor tardó demasiado en responder. Recarga la página para ver si se guardó antes de volver a intentarlo.',
    'Failed to fetch': 'No hay conexión con el servidor. Revisa tu internet.',
    conflicto: 'Estos datos cambiaron en otra sesión. Recarga la página para ver los últimos y vuelve a intentarlo.',
    peso_invalido: `El peso va de 0.5 a ${LIM.pesoMax} kg.`, datos_invalidos: 'Revisa los datos marcados.',
    mascota_no_encontrada: 'Ese perro ya no está en tu cuenta. Recarga la página.', suscripcion_no_encontrada: 'No encontramos tu suscripción. Recarga la página.',
    propuesta_vencida: 'Los precios cambiaron desde esa cotización. Ya te mostramos la nueva: revísala antes de aceptar.', sin_propuesta: 'No hay un cambio por revisar.',
    guardar_mascota: 'Falta actualizar la base de datos (migración 2.2 de supabase/).', responder_propuesta: 'Falta actualizar la base de datos (migración 2.2 de supabase/).'
  };
  // shortcut: 20 s fijos; si se agota, el servidor pudo haber guardado igual (por eso el mensaje pide recargar)
  const espera = () => AbortSignal.timeout(20000);
  // Lo mismo para Auth, que no recibe una señal: si no contesta, el botón no se queda deshabilitado para siempre
  const aTiempo = p => Promise.race([p, new Promise((_, x) => setTimeout(() => x(Object.assign(new Error('TimeoutError'), { code: 'TimeoutError' })), 20000))]);
  const amigable = error => { const k = Object.keys(AMIGABLES).find(x => String(error && error.message).includes(x) || (x === 'conflicto' && error && error.code === '40001') || (x === 'JWT expired' && error && /^PGRST30/.test(error.code))); return k ? Object.assign(new Error(AMIGABLES[k]), { amigable: true, codigo: k }) : error; };
  // La mascota del plan: la del configurador si es la misma, o la guardada con ese nombre
  const mascotaDe = pd => { if (!pd) return null; const r = leer(K.recorrido, {}), ms = mascotas();
    return (r.mascotaId && (r.nombre || '').trim() === pd.nombre && ms.find(m => m.id === r.mascotaId)) || ms.find(m => m.nombre === pd.nombre) || null; };
  async function registrarPedido({ items, entrega, metodo, totales }) {
    const u = await usuario();
    // Con Supabase el servidor cotiza con los datos guardados de la mascota: si todavía no se subió, se sube antes
    const plan = items.find(i => i.tipo === 'plan'), mp = plan && mascotaDe(plan.perroDatos);
    let petId = mp && mp.remotoId;
    if (u && mp && !petId) petId = (await guardarMascota({ id: mp.id }).catch(() => ({}))).remotoId;
    let num, total = totales.hoy, envio = totales.envio, remotoId = null, susRemotoId = null;
    if (u) {
      const { data, error } = await cliente.rpc('crear_pedido', {
        // el kit no se manda: el servidor lo agrega solo al plan Compañía. El plan lleva los datos de su perro para cotizar
        p_items: items.filter(i => i.tipo !== 'kit').map(i => i.tipo === 'plan' ? { tipo: 'plan', id: i.id, perro: Object.assign({}, i.perroDatos, { pet_id: petId || null }) } : { tipo: i.tipo, id: i.id, cantidad: i.cantidad }),
        p_entrega: entrega, p_metodo: metodo
      }).abortSignal(espera());
      if (error) throw amigable(error);
      num = data.numero; total = +data.total; envio = +data.envio; remotoId = data.id; susRemotoId = data.suscripcion_id || null;
    } else {
      const n = (+leer(K.contador, 0) || 0) + 1; guardar(K.contador, n);
      num = 'PL-' + String(n).padStart(4, '0');
    }
    const p = { num, remotoId, susRemotoId, fecha: new Date().toISOString(), estado: 'pendiente_pago', modoPago: C.pagos || 'desarrollo', metodo,
      items: items.map(i => ({ tipo: i.tipo, id: i.id, nombre: i.nombre, cantidad: i.cantidad, precio: i.precio })),
      subtotal: total - envio, envio, total, iva: ivaIncluido(total),
      entrega: { colonia: entrega.colonia, cp: entrega.cp, ciudad: 'Hermosillo' } };
    guardar(K.historial, [p, ...pedidos()].slice(0, 50));
    return p;
  }

  // ---------- Suscripción ----------
  const suscripcion = () => leer(K.sus, null);
  // Estados: pendiente_pago (registrada, sin cobro porque no hay pasarela), activa, pausada, cancelada
  const ESTADOS_SUS = { pendiente_pago: 'Registrada · pago pendiente', activa: 'Activa', pausada: 'En pausa: se salta una caja', cancelada: 'Cancelada' };
  const ESTADOS_PEDIDO = { pendiente_pago: 'Pago pendiente', pagado: 'Pagado', preparando: 'Preparando', enviado: 'En camino', entregado: 'Entregado', cancelado: 'Cancelado' };
  const masMes = (n, d) => { const x = new Date(d); x.setMonth(x.getMonth() + n); return x; };
  // accion: 'pausar' | 'reanudar' | 'cancelar' | 'cambiar' (con planId)
  async function accionSuscripcion(accion, planId) {
    const s = suscripcion(); if (!s) return null;
    const ev = { pausar: 'suscripcion_pausada', reanudar: 'suscripcion_reanudada', cancelar: 'suscripcion_cancelada', cambiar: 'plan_cambiado' }[accion];
    const u = await usuario();
    if (u && s.remotoId) { // el servidor decide; el navegador guarda lo que devolvió
      const { data, error } = await cliente.rpc('cambiar_suscripcion', { p_id: s.remotoId, p_accion: accion, p_plan: planId || null }).abortSignal(espera());
      if (error) throw amigable(error);
      const n = Object.assign(s, susDeNube(data), accion === 'cambiar' ? { cambioDesde: data.plan_desde } : {}, accion === 'cancelar' ? { cancelada: data.cancelada } : {});
      guardar(K.sus, n); track(ev, planId ? { plan: planId } : {}); return n;
    }
    if (accion === 'pausar' && ['activa', 'pendiente_pago'].includes(s.estado)) { // se salta una caja: la siguiente (y su cobro) se recorre su frecuencia
      const d = (s.dias || 30) * DIA; s.antes = s.estado; s.caja = new Date(new Date(s.caja).getTime() + d).toISOString(); s.cobro = new Date(new Date(s.cobro || s.caja).getTime() + d).toISOString(); s.estado = 'pausada'; }
    else if (accion === 'reanudar' && s.estado === 'pausada') { s.estado = s.antes || 'activa'; delete s.antes; }
    else if (accion === 'cancelar' && s.estado !== 'cancelada') { s.estado = 'cancelada'; s.cancelada = new Date().toISOString(); }
    else if (accion === 'cambiar' && D && D.planes[planId] && s.estado !== 'cancelada') {
      const c = cotizar(planId, s.perroDatos); if (!c) return s;
      s.planId = planId; s.plan = `Plan ${c.plan.nombre}${s.perro ? ' para ' + s.perro : ''}`; s.precio = c.precio; s.dias = c.dias; s.g = c.g; s.cambioDesde = s.cobro;
      if (s.propuesta) { const q = cotizar(planId, s.propuesta.perroDatos); Object.assign(s.propuesta, { precio: q.precio, dias: q.dias, g: q.g, contenido: contenidoDe(q) }); } // la propuesta pendiente sigue al plan nuevo
    } else return s;
    guardar(K.sus, s);
    track(ev, planId ? { plan: planId } : {});
    return s;
  }

  // Una fila de subscriptions (de la base o de una función) a la forma que usa el sitio
  const susDeNube = r => ({ remotoId: r.id, planId: r.plan_id, plan: 'Plan ' + (r.plans ? r.plans.nombre : D && D.planes[r.plan_id] ? D.planes[r.plan_id].nombre : r.plan_id) + (r.perro && r.perro.nombre ? ' para ' + r.perro.nombre : ''),
    precio: r.precio_caja ? +r.precio_caja : null, perro: r.perro && r.perro.nombre || '', perroDatos: r.perro || null, g: r.porcion_g || undefined,
    estado: r.estado, pago: r.pago_confirmado ? 'confirmado' : 'pendiente', caja: r.proxima_entrega, cobro: r.proximo_cobro, dias: r.frecuencia_dias,
    mascotaId: r.pet_id ? (mascotas().find(m => m.remotoId === r.pet_id) || {}).id : undefined,
    propuesta: r.propuesta ? { f: r.propuesta.f, perroDatos: r.propuesta.perro, precio: +r.propuesta.precio, dias: r.propuesta.dias, g: r.propuesta.g, contenido: r.propuesta.contenido || [] } : undefined });
  // ---------- Al iniciar sesión: lo de la nube manda; lo que solo estaba en este navegador se sube ----------
  async function sincronizar() {
    const u = await usuario(); if (!u) return false;
    const c = cliente;
    const [cu, pe, pr, su, av] = await Promise.all([
      c.from('customers').select('*').eq('id', u.id).maybeSingle(),
      c.from('pets').select('*').order('creado'),
      c.from('orders').select('id,numero,estado,modo_pago,metodo,subtotal,envio,total,creado,entrega,order_items(concepto,product_id,plan_id,nombre,cantidad,precio_unitario)').order('creado', { ascending: false }).limit(50),
      c.from('subscriptions').select('*, plans(nombre)').neq('estado', 'cancelada').order('creado', { ascending: false }).limit(1),
      c.from('notification_preferences').select('*').eq('customer_id', u.id).maybeSingle()
    ]);
    if (cu.data) guardar(K.cuenta, Object.assign(cuenta(), { nombre: cu.data.nombre || '', telefono: cu.data.telefono || '', calle: cu.data.calle || '', colonia: cu.data.colonia || '', cp: cu.data.cp || '', correo: u.email }));
    else guardar(K.cuenta, Object.assign(cuenta(), { correo: u.email }));
    if (pe.data) {
      const locales = mascotas().filter(m => !m.remotoId);
      const fotos = Object.assign(leer(K.fotos, {}), Object.fromEntries(mascotas().filter(m => m.remotoId && m.foto).map(m => [m.remotoId, m.foto]))); // la foto no se sube: se conserva la de este navegador
      const nube = pe.data.map(r => ({ id: 'r' + r.id.slice(0, 8), remotoId: r.id, nombre: r.nombre, raza: r.raza || '', tam: r.tam || '', nacimiento: r.nacimiento ? r.nacimiento.slice(0, 7) : '',
        peso: r.peso_kg ? +r.peso_kg : null, actividad: r.actividad || '', sensible: r.sensibilidades || [], preferencia: r.preferencia || '', restricciones: r.restricciones || [], alimentoActual: r.alimento_actual || '', notas: r.notas || '', sexo: r.sexo || '', objetivo: r.objetivo || '', cambios: r.cambios || [], foto: fotos[r.id] || '', versionRemota: r.actualizado }));
      guardar(K.mascotas, nube);
      for (const m of locales) await guardarMascota(Object.assign({}, m, { id: undefined }));
    }
    if (pr.data) guardar(K.historial, pr.data.map(o => ({ num: o.numero, remotoId: o.id, fecha: o.creado, estado: o.estado, modoPago: o.modo_pago, metodo: o.metodo,
      subtotal: +o.subtotal, envio: +o.envio, total: +o.total, entrega: o.entrega || {},
      items: (o.order_items || []).map(i => ({ tipo: i.concepto === 'kit' ? 'kit' : i.plan_id ? 'plan' : 'producto', id: i.product_id || i.plan_id, nombre: i.nombre, cantidad: i.cantidad, precio: +i.precio_unitario })) })));
    // Como con los pedidos, manda la nube: sin suscripción en la cuenta no queda otra; las marcas locales solo se conservan si es la misma
    if (su.data) { const r = su.data[0], s0 = suscripcion(); guardar(K.sus, r ? Object.assign(s0 && s0.remotoId === r.id ? s0 : {}, susDeNube(r)) : null); }
    if (av.data) guardar(K.avisos, { aviso_cobro: av.data.aviso_cobro, alimento_por_acabar: av.data.alimento_por_acabar, novedades: av.data.novedades, canal: av.data.canal, consentimiento: av.data.consentimiento });
    return true;
  }

  window.PetlifePorcion = porcion;
  window.PetlifeNucleo = {
    config: C, remoto, K, LIM, leer, guardar, porcion, edadMeses, esDeSus, prediccion, cotizar, ivaIncluido, perroDe, cadaDias, track, EVENTOS,
    sb, usuario, usuarioActual, enviarEnlace, crearCuenta, entrarConClave, salir, alCambiarSesion, sincronizar,
    cuenta, guardarCuenta, avisos, guardarAvisos, mascotas, guardarMascota, borrarMascota,
    pedidos, numeroLocal, registrarPedido, suscripcion, accionSuscripcion, ESTADOS_SUS, ESTADOS_PEDIDO, guardarSus: v => guardar(K.sus, v), responderPropuesta
  };
})();
