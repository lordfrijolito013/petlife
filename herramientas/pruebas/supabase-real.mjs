// Pruebas contra el proyecto Supabase REAL de petlife-config.js, con dos cuentas de prueba (nunca de clientes).
// Uso: node --env-file=pruebas.env herramientas/pruebas/correr.mjs real
// pruebas.env: PL_A_CORREO, PL_A_CLAVE, PL_B_CORREO, PL_B_CLAVE. Nada de eso se imprime ni se guarda: las capturas ocultan los correos.
// Escribe en la base de prueba: un perro "Luna (prueba)" y una suscripción de la cuenta A (se reutilizan en cada corrida) y un pedido de
// producto de la cuenta B por corrida (para comprobar que el servidor ignora el precio que manda el navegador).
import { readFileSync, writeFileSync, mkdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { abrir, caso, afirmar, noVerificado, sleep, RAIZ, resultados } from './lib.mjs';

const AA = 'Supabase real · API', AN = 'Supabase real · navegador';
const EVID = join(RAIZ, 'herramientas', 'auditoria', 'evidencias-supabase-real');
const NOMBRE = 'Luna (prueba)';
const ENTREGA = { nombre: 'Prueba automatizada', telefono: '6620000000', calle: 'Calle de prueba 1', colonia: 'Centro', cp: '83000' };
const esperado = lista => JSON.parse(execFileSync(process.execPath, [join(RAIZ, 'herramientas', 'pruebas', 'esperado.cjs')], { input: JSON.stringify(lista), encoding: 'utf8' }));
const mesAtras = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };

export default async function (URL) {
  const cfg = readFileSync(join(RAIZ, 'petlife-config.js'), 'utf8');
  const SU = (cfg.match(/supabaseUrl:\s*'([^']*)'/) || [])[1], KEY = (cfg.match(/supabaseAnonKey:\s*'([^']*)'/) || [])[1];
  const env = k => process.env[k] || '';
  if (!SU || !KEY) { noVerificado(AA, 'Todas', 'petlife-config.js no tiene URL ni clave pública de Supabase'); return; }
  // Estas pruebas escriben (perros, propuestas, pedidos): nunca contra el proyecto de producción
  const prod = ((existsSync(join(RAIZ, 'petlife-config.produccion.js')) ? readFileSync(join(RAIZ, 'petlife-config.produccion.js'), 'utf8') : '').match(/supabaseUrl:\s*'([^']*)'/) || [])[1];
  if (prod && prod.replace(/\/$/, '') === SU.replace(/\/$/, '')) throw new Error('petlife-config.js apunta al proyecto de PRODUCCIÓN: el área real solo corre contra el de prueba');
  if (!['PL_A_CORREO', 'PL_A_CLAVE', 'PL_B_CORREO', 'PL_B_CLAVE'].every(env)) { noVerificado(AA, 'Todas', 'Faltan las cuentas de prueba: correr con node --env-file=pruebas.env'); return; }
  mkdirSync(EVID, { recursive: true });
  const t0 = new Date(); let cortes = 0, lentos = 0; const causas = new Set();

  // ---------- Cliente HTTP mínimo de la API de Supabase ----------
  const llamar = async (ruta, { token = KEY, metodo = 'GET', cuerpo, prefer } = {}) => {
    // shortcut: solo las lecturas se repiten si se cae la red (escribir dos veces no es seguro); cuenta los cortes para el informe
    let r; for (let i = 0; ; i++) { try { r = await fetch(SU + ruta, { method: metodo, headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' }, prefer ? { Prefer: prefer } : {}),
      body: cuerpo === undefined ? undefined : JSON.stringify(cuerpo) }); break; } catch (e) { cortes++; causas.add((e.cause && (e.cause.code || e.cause.name)) || e.message); if (metodo !== 'GET' || i >= 5) throw new Error(`red: ${[...causas].join(', ')} en ${metodo} ${ruta.split('?')[0]}`); await sleep(1000 * (i + 1)); } }
    const txt = await r.text(); let data = null; try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
    return { status: r.status, data, error: r.ok ? null : data };
  };
  const entrar = async q => {
    const r = await llamar('/auth/v1/token?grant_type=password', { metodo: 'POST', cuerpo: { email: env(`PL_${q}_CORREO`), password: env(`PL_${q}_CLAVE`) } });
    if (r.error) throw new Error(`no entró la cuenta ${q}: ${r.status} ${r.error.error_code || r.error.code || ''}`);
    return { token: r.data.access_token, uid: r.data.user.id };
  };
  const rpc = (s, fn, args) => llamar('/rest/v1/rpc/' + fn, { token: s.token, metodo: 'POST', cuerpo: args });
  const ok = (r, que) => { if (r.error) throw new Error(`${que}: ${r.status} ${r.error.message || r.error.msg || JSON.stringify(r.error).slice(0, 120)}`); return r.data; };
  const msg = r => (r.error && (r.error.message || r.error.msg)) || '';
  let A, A2, B, pet, sus, item0;
  const leerPet = async () => ok(await llamar(`/rest/v1/pets?select=*&id=eq.${pet}`, { token: A.token }), 'leer perro')[0];
  const leerSus = async () => ok(await llamar(`/rest/v1/subscriptions?select=*&customer_id=eq.${A.uid}&estado=neq.cancelada`, { token: A.token }), 'leer suscripción');
  const datosDe = (p, o = {}) => Object.assign({ nombre: p.nombre, raza: p.raza, tam: p.tam, nacimiento: p.nacimiento, peso_kg: +p.peso_kg, actividad: p.actividad,
    sensibilidades: p.sensibilidades || [], restricciones: p.restricciones || [] }, o);
  const guardar = async (s, o, version) => { const p = await leerPet(); return rpc(s, 'guardar_mascota', { p_id: pet, p_datos: datosDe(p, o), p_version: version === undefined ? p.actualizado : version }); };
  const perroDe = p => ({ peso: +p.peso_kg, nacimiento: String(p.nacimiento).slice(0, 7), actividad: p.actividad, tam: p.tam });
  // Deja a Luna en 9 kg con su suscripción Esencial al día, sin propuestas: el punto de partida de cada corrida
  const base = async () => {
    const p = await leerPet();
    if (+p.peso_kg !== 9 || String(p.nacimiento).slice(0, 7) !== mesAtras(6)) ok(await guardar(A, { peso_kg: 9, nacimiento: mesAtras(6) + '-01' }), 'volver a 9 kg');
    let [s] = await leerSus();
    if (s.plan_id !== 'esencial') ok(await rpc(A, 'cambiar_suscripcion', { p_id: s.id, p_accion: 'cambiar', p_plan: 'esencial' }), 'volver a Esencial');
    [s] = await leerSus();
    if (s.propuesta) ok(await rpc(A, 'responder_propuesta', { p_id: s.id, p_aceptar: true, p_propuesta: s.propuesta.f }), 'aceptar la de base');
    return (await leerSus())[0];
  };

  await caso(AA, 'Fase 4 · Las dos cuentas de prueba inician sesión con Supabase Auth y la misma cuenta abre dos sesiones independientes', async () => {
    A = await entrar('A'); A2 = await entrar('A'); B = await entrar('B');
    afirmar(A.uid === A2.uid && A.token !== A2.token && A.uid !== B.uid, 'sesiones');
    const c = ok(await llamar('/rest/v1/customers?select=id', { token: A.token }), 'clientes');
    afirmar(c.length === 1 && c[0].id === A.uid, 'A ve fichas de otros clientes: ' + c.length);
  }, { prioridad: 'P1' });
  if (!A || !B) return;

  await caso(AA, 'Fase 6 · Luna (9 kg) y su suscripción Esencial: el servidor cotiza igual que el sitio', async () => {
    const ps = ok(await llamar(`/rest/v1/pets?select=*&nombre=eq.${encodeURIComponent(NOMBRE)}`, { token: A.token }), 'buscar perro');
    afirmar(ps.length <= 1, `hay ${ps.length} perros "${NOMBRE}" (duplicados)`);
    if (ps.length) pet = ps[0].id;
    else pet = ok(await rpc(A, 'guardar_mascota', { p_id: null, p_datos: { nombre: NOMBRE, raza: 'Beagle', tam: 'mediano', nacimiento: mesAtras(6) + '-01', peso_kg: 9, actividad: 'media', sensibilidades: ['nada'], restricciones: [] } }), 'crear perro').mascota.id;
    let ss = await leerSus();
    afirmar(ss.length <= 1, `hay ${ss.length} suscripciones activas (duplicadas)`);
    if (!ss.length) ok(await rpc(A, 'crear_pedido', { p_items: [{ tipo: 'plan', id: 'esencial', perro: { pet_id: pet } }], p_entrega: ENTREGA, p_metodo: 'OXXO' }), 'crear suscripción');
    sus = await base();
    const [e] = esperado([['esencial', perroDe(await leerPet())]]);
    afirmar(sus.pet_id === pet && sus.porcion_g === e.g && sus.frecuencia_dias === e.dias && +sus.precio_caja === e.precio,
      `servidor ${sus.porcion_g} g/${sus.frecuencia_dias} d/$${sus.precio_caja}; sitio ${e.g}/${e.dias}/$${e.precio}`);
    item0 = ok(await llamar(`/rest/v1/order_items?select=id,precio_unitario,cantidad,plan_id&plan_id=not.is.null&order=id`, { token: A.token }), 'partidas');
    afirmar(item0.length >= 1, 'no hay pedido del plan');
    return `${e.g} g al día, cada ${e.dias} días, $${e.precio} por caja`;
  }, { prioridad: 'P1' });
  if (!pet || !sus) return;

  await caso(AA, 'Fase 6 · 9 → 15 kg deja una propuesta igual a la del sitio; "Mantener" no cambia nada', async () => {
    const r = ok(await guardar(A, { peso_kg: 15 }), 'guardar 15 kg');
    const [e] = esperado([['esencial', perroDe(r.mascota)]]), [s] = await leerSus();
    afirmar(+s.precio_caja === +sus.precio_caja && s.porcion_g === sus.porcion_g && s.frecuencia_dias === sus.frecuencia_dias, 'aplicó sin aceptar');
    afirmar(s.propuesta && s.propuesta.g === e.g && s.propuesta.dias === e.dias && +s.propuesta.precio === e.precio, 'propuesta ' + JSON.stringify(s.propuesta && { g: s.propuesta.g, dias: s.propuesta.dias, precio: s.propuesta.precio }));
    ok(await rpc(A, 'responder_propuesta', { p_id: s.id, p_aceptar: false, p_propuesta: s.propuesta.f }), 'rechazar');
    const [s2] = await leerSus();
    afirmar(!s2.propuesta && +s2.precio_caja === +sus.precio_caja && s2.porcion_g === sus.porcion_g, 'cambió al rechazar');
    return `propuesta ${sus.porcion_g} → ${e.g} g, ${sus.frecuencia_dias} → ${e.dias} días; rechazada`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 6 · Cambio de edad: nueva propuesta; al aceptarla aplica desde la siguiente caja y el pedido ya hecho no cambia', async () => {
    const r = ok(await guardar(A, { nacimiento: mesAtras(14) + '-01' }), 'cambiar edad');
    const [e] = esperado([['esencial', perroDe(r.mascota)]]), [s] = await leerSus();
    afirmar(s.propuesta && s.propuesta.g === e.g && +s.propuesta.precio === e.precio, 'propuesta por edad');
    const a = ok(await rpc(A, 'responder_propuesta', { p_id: s.id, p_aceptar: true, p_propuesta: s.propuesta.f }), 'aceptar');
    const [s2] = await leerSus();
    afirmar(a.cambio && s2.porcion_g === e.g && s2.frecuencia_dias === e.dias && +s2.precio_caja === e.precio && !s2.propuesta, 'no se aplicó');
    afirmar(s2.proxima_entrega === s.proxima_entrega, `la próxima caja se movió: ${s.proxima_entrega} → ${s2.proxima_entrega}`);
    const items = ok(await llamar(`/rest/v1/order_items?select=id,precio_unitario,cantidad,plan_id&plan_id=not.is.null&order=id`, { token: A.token }), 'partidas');
    afirmar(JSON.stringify(items) === JSON.stringify(item0), 'cambió un pedido histórico');
    const ch = ok(await llamar(`/rest/v1/subscription_changes?select=motivo&subscription_id=eq.${s.id}&order=id.desc&limit=4`, { token: A.token }), 'historial').map(x => x.motivo).reverse().join(',');
    afirmar(ch === 'propuesta,rechazada,propuesta,aceptada', 'historial de cambios: ' + ch);
    return `15 kg, ${e.meses} meses: ${e.g} g, cada ${e.dias} días, $${e.precio}; el pedido sigue en $${item0[0].precio_unitario}`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 6 · Plan Compañía: el servidor cobra lo mismo que el sitio (con consumibles por piezas) y vuelve a Esencial', async () => {
    const [s] = await leerSus();
    const c = ok(await rpc(A, 'cambiar_suscripcion', { p_id: s.id, p_accion: 'cambiar', p_plan: 'compania' }), 'cambiar a Compañía');
    const [e] = esperado([['compania', perroDe(await leerPet())]]), [s2] = await leerSus();
    afirmar(s2.plan_id === 'compania' && +s2.precio_caja === e.precio && s2.frecuencia_dias === e.dias, `servidor $${s2.precio_caja}, sitio $${e.precio}`);
    ok(await rpc(A, 'cambiar_suscripcion', { p_id: s.id, p_accion: 'cambiar', p_plan: 'esencial' }), 'volver');
    return `Compañía $${e.precio} (kit $${e.kit})` + (c ? '' : '');
  });

  await caso(AA, 'Fase 6 · Paridad en el servidor real: las 504 combinaciones de cotizar_caja coinciden con el sitio', async () => {
    const pesos = [0.5, 1.5, 3, 5, 7.4, 9, 12.4, 15, 20, 25, 30, 38], meses = [2, 3, 6, 11, 12, 24, null], acts = ['baja', 'media', 'alta'], planes = ['esencial', 'compania'];
    const lista = []; for (const peso of pesos) for (const m of meses) for (const a of acts) for (const pl of planes) lista.push([pl, { peso, meses: m, actividad: a, tam: 'mediano' }]);
    const esp = esperado(lista), mal = [];
    for (let i = 0; i < lista.length; i += 12) {
      const rs = await Promise.all(lista.slice(i, i + 12).map(([pl, p]) => rpc({ token: KEY }, 'cotizar_caja', { p_plan: pl, p_perro: p })));
      rs.forEach((r, k) => { const s = r.data, j = esp[i + k], [pl, p] = lista[i + k];
        if (r.error || s.g !== j.g || s.dias !== j.dias || +s.precio !== j.precio || (s.kit === null ? null : +s.kit) !== j.kit) mal.push(`${pl} ${p.peso} kg ${p.meses} m ${p.actividad}: ${r.error ? msg(r) : `${s.g}/${s.dias}/${s.precio}`} vs ${j.g}/${j.dias}/${j.precio}`); });
    }
    afirmar(!mal.length, `${mal.length} distintas: ${mal.slice(0, 3).join(' · ')}`);
    return `${lista.length} iguales`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 5 · La cuenta B no ve, no edita ni acepta nada de la cuenta A', async () => {
    const [s] = await leerSus(), mal = [];
    for (const t of ['pets', 'subscriptions', 'orders', 'order_items', 'subscription_changes']) {
      const r = await llamar(`/rest/v1/${t}?select=*`, { token: B.token });
      if (r.error || (r.data || []).some(x => x.customer_id === A.uid || x.id === pet || x.id === s.id || x.subscription_id === s.id)) mal.push(`B lee ${t}`);
    }
    const intentos = {
      'editar el perro de A': await rpc(B, 'guardar_mascota', { p_id: pet, p_datos: datosDe(await leerPet(), { peso_kg: 30 }), p_version: null }),
      'aceptar la propuesta de A': await rpc(B, 'responder_propuesta', { p_id: s.id, p_aceptar: true, p_propuesta: 'x' }),
      'cancelar la suscripción de A': await rpc(B, 'cambiar_suscripcion', { p_id: s.id, p_accion: 'cancelar' }),
      'recotizar directo': await rpc(B, 'recotizar_suscripcion', { p_id: s.id }),
      'cambiar el precio de A': await llamar(`/rest/v1/subscriptions?id=eq.${s.id}`, { token: B.token, metodo: 'PATCH', cuerpo: { precio_caja: 1 }, prefer: 'return=representation' }),
      'cambiar el peso directo': await llamar(`/rest/v1/pets?id=eq.${pet}`, { token: B.token, metodo: 'PATCH', cuerpo: { peso_kg: 1 }, prefer: 'return=representation' }),
      'crear un perro a nombre de A': await llamar('/rest/v1/pets', { token: B.token, metodo: 'POST', cuerpo: { customer_id: A.uid, nombre: 'Intruso' } }),
      'escribir en la ficha de A': await llamar('/rest/v1/customers', { token: B.token, metodo: 'POST', cuerpo: { id: A.uid, nombre: 'Intruso' }, prefer: 'resolution=merge-duplicates' }),
      'escribir el historial de cambios': await llamar('/rest/v1/subscription_changes', { token: B.token, metodo: 'POST', cuerpo: { subscription_id: s.id, customer_id: A.uid, motivo: 'aceptada' } }),
    };
    for (const [k, r] of Object.entries(intentos)) if (!r.error && !(Array.isArray(r.data) && r.data.length === 0)) mal.push(`${k}: ${r.status}`);
    // Ni el dueño puede fijar su precio ni editar al perro sin la función
    for (const [k, r] of Object.entries({ 'A fija su precio': await llamar(`/rest/v1/subscriptions?id=eq.${s.id}`, { token: A.token, metodo: 'PATCH', cuerpo: { precio_caja: 1 }, prefer: 'return=representation' }),
      'A edita su perro directo': await llamar(`/rest/v1/pets?id=eq.${pet}`, { token: A.token, metodo: 'PATCH', cuerpo: { peso_kg: 1 }, prefer: 'return=representation' }) }))
      if (!r.error) mal.push(`${k}: ${r.status}`);
    const [s2] = await leerSus(), p2 = await leerPet();
    afirmar(!mal.length, mal.join(' · '));
    afirmar(+s2.precio_caja === +s.precio_caja && +p2.peso_kg === 15 && s2.estado === s.estado, 'algo de A cambió');
    return `${Object.keys(intentos).length + 7} intentos rechazados (${[...new Set(Object.values(intentos).map(r => r.status))].join(', ')})`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 5 · El servidor ignora el precio que manda el navegador y rechaza cantidades inválidas', async () => {
    const cat = ok(await llamar('/rest/v1/products?select=id,precio&id=eq.jerky'), 'catálogo')[0];
    const r = ok(await rpc(B, 'crear_pedido', { p_items: [{ tipo: 'producto', id: 'jerky', cantidad: 2, precio: 1, precio_unitario: 1 }], p_entrega: ENTREGA, p_metodo: 'OXXO' }), 'pedido con precio falso');
    const it = ok(await llamar(`/rest/v1/order_items?select=precio_unitario,cantidad,order_id,orders!inner(numero,estado)&orders.numero=eq.${encodeURIComponent(r.numero)}`, { token: B.token }), 'partidas B');
    afirmar(it.length === 1 && +it[0].precio_unitario === +cat.precio && it[0].cantidad === 2, `cobró ${JSON.stringify(it).slice(0, 120)}; catálogo $${cat.precio}`);
    afirmar(it[0].orders.estado !== 'pagado', 'un pedido quedó como pagado');
    const mal = [];
    for (const c of [0, -1, 1000, 'x']) { const e = await rpc(B, 'crear_pedido', { p_items: [{ tipo: 'producto', id: 'jerky', cantidad: c }], p_entrega: ENTREGA, p_metodo: 'OXXO' }); if (!e.error) mal.push(`cantidad ${c} aceptada`); }
    const e2 = await rpc(B, 'crear_pedido', { p_items: [{ tipo: 'producto', id: 'no-existe', cantidad: 1 }], p_entrega: ENTREGA, p_metodo: 'OXXO' });
    if (!/producto_desconocido/.test(msg(e2))) mal.push('producto inexistente: ' + msg(e2));
    afirmar(!mal.length, mal.join(' · '));
    return `jerky × 2 a $${cat.precio} (el navegador mandó $1) · pedido ${r.numero} en estado ${it[0].orders.estado}`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 3/8 · Datos inválidos y sesión inválida se rechazan; el perro no cambia', async () => {
    const antes = (await leerPet()).actualizado, mal = [];
    for (const [o, re] of [[{ peso_kg: -1 }, /peso_invalido/], [{ peso_kg: 39 }, /peso_invalido/], [{ peso_kg: 'abc' }, /datos_invalidos/], [{ nombre: '' }, /datos_invalidos/], [{ nacimiento: '2099-01-01' }, /datos_invalidos/]]) {
      const r = await guardar(A, o); if (!re.test(msg(r))) mal.push(`${JSON.stringify(o)} → ${r.status} ${msg(r)}`);
    }
    const falso = A.token.slice(0, -4) + (A.token.endsWith('AAAA') ? 'BBBB' : 'AAAA');
    const r = await guardar({ token: falso }, { peso_kg: 20 });
    if (r.status !== 401) mal.push(`token alterado → ${r.status}`);
    const anon = await rpc({ token: KEY }, 'guardar_mascota', { p_id: pet, p_datos: { nombre: 'x' } });
    if (!anon.error) mal.push('sin sesión aceptado');
    afirmar(!mal.length, mal.join(' · '));
    afirmar((await leerPet()).actualizado === antes, 'el perro cambió');
    return `token alterado: ${r.status} ${r.error && r.error.code}; sin sesión: ${anon.status}`;
  }, { prioridad: 'P1' });

  await caso(AA, 'Fase 7 · Concurrencia real: dos sesiones de A guardan a la vez con la misma versión; gana una y la otra recibe conflicto', async () => {
    const res = [];
    for (const [x, y] of [[A, A2], [A2, A]]) {
      const v = (await leerPet()).actualizado;
      const [rx, ry] = await Promise.all([guardar(x, { peso_kg: 10 }, v), guardar(y, { peso_kg: 11 }, v)]);
      const okx = !rx.error, oky = !ry.error, final = +(await leerPet()).peso_kg;
      afirmar(okx !== oky, `las dos ${okx ? 'pasaron' : 'fallaron'}: ${msg(rx)} / ${msg(ry)}`);
      const perdio = okx ? ry : rx;
      afirmar(/conflicto/.test(msg(perdio)) || perdio.error.code === '40001', 'la perdedora no recibió conflicto: ' + msg(perdio));
      afirmar(final === (okx ? 10 : 11), `quedó ${final} y ganó ${okx ? 10 : 11}`);
      res.push(`ganó ${okx ? 'la primera' : 'la segunda'} (${final} kg)`);
    }
    return res.join('; ');
  }, { prioridad: 'P1' });

  // ---------- En el navegador, con el sitio real ----------
  const fin = await base().catch(e => { throw new Error('no se pudo dejar la base lista: ' + e.message); });
  afirmar(!!fin, 'sin base');
  const correoA = env('PL_A_CORREO'), correoB = env('PL_B_CORREO');
  const ocultar = `(()=>{const t={[${JSON.stringify(correoA)}]:'cuenta-a@prueba',[${JSON.stringify(correoB)}]:'cuenta-b@prueba'};
    const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode()))for(const k in t)if(n.nodeValue.includes(k))n.nodeValue=n.nodeValue.split(k).join(t[k]);
    for(const i of document.querySelectorAll('input'))for(const k in t)if(i.value.includes(k))i.value=i.value.split(k).join(t[k]);})()`;

  for (const W of (process.env.PL_ANCHOS || '1440,390').split(',').map(Number)) {
    const tag = W < 768 ? '390' : '1440', AW = AN + (W < 768 ? ' (celular)' : '');
    const abrirSesion = async q => {
      const b = await abrir({ W, H: W < 768 ? 844 : 900, supabase: true });
      await b.ir(URL + 'mi-petlife.html', 1500);
      return b;
    };
    const ls = (b, k) => b.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(k)})||'null')`);
    const txt = (b, sel) => b.ev(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
    const shot = async (b, n) => { await b.ev(ocultar); await b.shot(`../../auditoria/evidencias-supabase-real/${n}-${tag}`); };
    const login = async (b, q, foto) => {
      for (let i = 0; i < 60 && !(await b.ev(`!!document.querySelector('.mp-sesion [data-acceso="entrar"]')`)); i++) await sleep(250);
      await b.clic('.mp-sesion [data-acceso="entrar"]'); await sleep(200);
      await b.escribir('.mp-entrar [name=correo]', env(`PL_${q}_CORREO`)); await b.escribir('.mp-entrar [name=clave]', env(`PL_${q}_CLAVE`));
      if (foto) { await shot(b, 'inicio-de-sesion'); await b.escribir('.mp-entrar [name=correo]', env(`PL_${q}_CORREO`)); }   // la captura oculta el correo en el campo
      // Como haría una persona: si el sitio dice que el servidor tardó, lo intenta otra vez
      for (let intento = 0; intento < 3 && !(await b.ev(`!!document.querySelector('.mp-salir')`)); intento++) {
        if (intento && !/tardó demasiado/.test(await txt(b, '.mp-entrar .r-error'))) break;
        if (intento) lentos++;
        await b.clic('.mp-entrar .btn');
        for (let i = 0; i < 100 && !(await b.ev(`!!document.querySelector('.mp-salir') || !document.querySelector('.mp-entrar .btn')?.disabled`)); i++) await sleep(250);
        for (let i = 0; i < 20 && !(await b.ev(`!!document.querySelector('.mp-salir')`)); i++) await sleep(250);
      }
      // espera a que termine de leer la cuenta
      for (let i = 0; i < 80 && !(await b.ev(`!!JSON.parse(localStorage.getItem('petlife-cuenta')||'{}').correo`)); i++) await sleep(250);
      await sleep(1500);
      if (!(await b.ev(`!!document.querySelector('.mp-salir')`))) { await shot(b, 'falla-inicio-de-sesion-' + q); throw new Error(`la cuenta ${q} no entró: "${await txt(b, '.mp-entrar .r-error')}" ${b.errores.join(' | ').slice(0, 200)}`); }
      return true;
    };
    // Recarga y espera a que el navegador tenga la misma versión del perro que Supabase (si edita antes, el conflicto es correcto)
    const ir = async (b, h) => {
      await b.ir(URL + 'mi-petlife.html?v=' + Date.now() + '#' + h, 1500);
      for (let i = 0; i < 60 && !(await b.ev(`!!document.querySelector('.mp-salir')`)); i++) await sleep(250);
      const v = (await leerPet()).actualizado;
      for (let i = 0; i < 80 && (((await ls(b, 'petlife-mascotas')) || []).find(m => m.nombre === NOMBRE) || {}).versionRemota !== v; i++) await sleep(250);
      await sleep(800);
    };
    const editar = async (b, peso) => { await b.clic('#mascotas [data-editar]'); await b.escribir('.f-mascota [name=peso]', String(peso)); };
    const enviar = async b => { await b.clic('.f-mascota button[type=submit]'); for (let i = 0; i < 120 && await b.ev(`!!document.querySelector('.f-mascota button[aria-busy]')`); i++) await sleep(200); await sleep(500); };

    let b1, b2;
    try {
      b1 = await abrirSesion('A');
      await caso(AW, 'Fase 4 · Iniciar sesión con la cuenta A en el sitio real y ver los datos de Supabase', async () => {
        afirmar(await login(b1, 'A', true), 'no inició sesión');
        await ir(b1, 'mascotas');
        const m = (await ls(b1, 'petlife-mascotas')) || [], s = await ls(b1, 'petlife-suscripcion'), [sv] = await leerSus();
        afirmar(m.filter(x => x.nombre === NOMBRE).length === 1 && m.find(x => x.nombre === NOMBRE).remotoId === pet, 'Mis perros: ' + m.map(x => x.nombre).join(', '));
        afirmar(s && s.remotoId === sv.id && s.precio === +sv.precio_caja && s.g === sv.porcion_g, 'suscripción en el navegador distinta de Supabase');
        await shot(b1, 'mi-petlife-conectado');
        return `${m.length} perro(s); $${s.precio}, ${s.g} g`;
      }, { prioridad: 'P1' });

      await caso(AW, 'Fase 6 · Editar el peso en el sitio deja la propuesta en Supabase; aceptarla la aplica', async () => {
        await editar(b1, 15); await shot(b1, 'edicion-mascota');
        await enviar(b1);
        const aviso = await txt(b1, '#mascotas .mp-ok'), [sv] = await leerSus();
        afirmar(+(await leerPet()).peso_kg === 15 && sv.propuesta && aviso.includes(`${sv.propuesta.g} g`), 'aviso: ' + aviso);
        await ir(b1, 'suscripcion'); await shot(b1, 'propuesta');
        await b1.clic('#suscripcion .mp-aceptar'); for (let i = 0; i < 40 && !(await txt(b1, '#suscripcion .mp-ok')); i++) await sleep(250);
        const [s2] = await leerSus();
        afirmar(!s2.propuesta && s2.porcion_g === sv.propuesta.g && /Listo: desde la siguiente caja/.test(await txt(b1, '#suscripcion .mp-ok')), 'no se aplicó');
        await shot(b1, 'propuesta-aceptada');
        return `${sv.porcion_g} → ${s2.porcion_g} g`;
      }, { prioridad: 'P1' });

      await caso(AW, 'Fase 7 · Dos navegadores con la cuenta A: el segundo en guardar recibe conflicto, no pisa al primero y puede reintentar', async () => {
        b2 = await abrirSesion('A');
        afirmar(await login(b2, 'A'), 'la segunda sesión no entró');
        const res = [];
        for (const [x, y, nx, ny] of [[b1, b2, 16, 17], [b2, b1, 18, 19]]) {
          await ir(x, 'mascotas'); await ir(y, 'mascotas');
          await editar(x, nx); await editar(y, ny);
          await enviar(x);
          afirmar(/Guardamos/.test(await txt(x, '#mascotas .mp-ok')), 'la primera no guardó: ' + (await txt(x, '.f-mascota .mp-e-gral')));
          await enviar(y);
          const e = await txt(y, '.f-mascota .mp-e-gral'), p = +(await leerPet()).peso_kg;
          if (!res.length) await shot(y, 'conflicto-dos-sesiones');
          afirmar(/cambiaron en otra sesión/.test(e) && /No se guardó ningún cambio/.test(e) && p === nx, `mensaje: ${e} · peso ${p}`);
          afirmar(await y.ev(`!!document.querySelector('.f-mascota [data-recargar]')`), 'no ofrece cargar los datos nuevos');
          await y.clic('.f-mascota [data-recargar]'); await sleep(1500);
          for (let i = 0; i < 60 && !(await y.ev(`!!document.querySelector('.mp-salir')`)); i++) await sleep(250); await sleep(2500);
          afirmar(((await ls(y, 'petlife-mascotas')) || []).find(m => m.nombre === NOMBRE).peso === nx, 'al recargar no trajo el peso de la otra sesión');
          await editar(y, ny); await enviar(y);
          afirmar(+(await leerPet()).peso_kg === ny, 'al recargar y reintentar no guardó');
          res.push(`${nx} se conservó; ${ny} entró al reintentar`);
        }
        return res.join(' · ');
      }, { prioridad: 'P1' });

      await caso(AW, 'Fase 8 · Sin conexión: el sitio lo dice, conserva lo escrito y "Reintentar" guarda al volver la red', async () => {
        await ir(b1, 'mascotas');
        const antes = (await leerPet()).actualizado;
        await editar(b1, 12);
        await b1.send('Network.emulateNetworkConditions', { offline: true, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
        await enviar(b1);
        const e = await txt(b1, '.f-mascota .mp-e-gral'), v = await b1.ev(`document.querySelector('.f-mascota [name=peso]')?.value`);
        await shot(b1, 'error-servidor');
        await b1.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
        afirmar(/No hay conexión|No se pudo guardar/.test(e) && /No se guardó ningún cambio/.test(e) && v === '12', `mensaje: "${e}" peso ${v} ok "${await txt(b1, '#mascotas .mp-ok')}" consola ${b1.errores.slice(-3).join(' | ').slice(0, 200)}`);
        afirmar((await leerPet()).actualizado === antes, 'se guardó sin red');
        await b1.clic('.f-mascota .mp-e-gral button'); for (let i = 0; i < 60 && await b1.ev(`!!document.querySelector('.f-mascota button[aria-busy]')`); i++) await sleep(200); await sleep(800);
        afirmar(+(await leerPet()).peso_kg === 12, 'Reintentar no guardó');
        return e.split('.')[0];
      }, { prioridad: 'P1' });

      await caso(AW, 'Fase 4 · Sesión inválida: el servidor rechaza el cambio, el sitio pide volver a entrar y no finge que guardó', async () => {
        const k = await b1.ev(`Object.keys(localStorage).find(k=>/^sb-.*-auth-token$/.test(k))`);
        afirmar(!!k, 'no encontré la sesión de supabase-js');
        await b1.ev(`(()=>{const s=JSON.parse(localStorage.getItem(${JSON.stringify(k)}));s.access_token=s.access_token.slice(0,-4)+(s.access_token.endsWith('AAAA')?'BBBB':'AAAA');localStorage.setItem(${JSON.stringify(k)},JSON.stringify(s))})()`);
        await ir(b1, 'mascotas');
        const antes = (await leerPet()).actualizado, local = ((await ls(b1, 'petlife-mascotas')) || []).find(x => x.nombre === NOMBRE);
        await editar(b1, 13); await enviar(b1);
        const e = await txt(b1, '.f-mascota .mp-e-gral'), local2 = ((await ls(b1, 'petlife-mascotas')) || []).find(x => x.nombre === NOMBRE);
        afirmar(/Tu sesión terminó/.test(e) && !(await b1.ev(`!!document.querySelector('#mascotas .mp-ok:not([hidden])')`)), 'mensaje: ' + e);
        afirmar((await leerPet()).actualizado === antes && local2.peso === local.peso, 'algo se guardó');
        await shot(b1, 'sesion-invalida');
        return e;
      }, { prioridad: 'P1' });

      await caso(AW, 'Fase 4/8 · Cerrar sesión borra los datos de la cuenta de este navegador; al volver a entrar se recuperan sin duplicados', async () => {
        await b2.ev(`localStorage.setItem('petlife-recorrido', JSON.stringify({nombre:'Anónimo'}))`);
        await ir(b2, 'resumen');
        await b2.clic('.mp-salir');
        for (let i = 0; i < 40 && await b2.ev(`!!document.querySelector('.mp-salir')`); i++) await sleep(250);
        await sleep(800);
        const quedan = await b2.ev(`['petlife-mascotas','petlife-suscripcion','petlife-historial','petlife-cuenta'].filter(k=>localStorage.getItem(k))`);
        afirmar(!quedan.length, 'quedaron en el navegador: ' + quedan.join(', '));
        afirmar(!/Luna \(prueba\)/.test(await b2.ev(`document.body.innerText`)), 'sin sesión se sigue viendo a Luna');
        // La cuenta B en el mismo navegador no ve nada de A
        afirmar(await login(b2, 'B'), 'B no entró');
        await ir(b2, 'suscripcion');
        const sB = await ls(b2, 'petlife-suscripcion'), mB = (await ls(b2, 'petlife-mascotas')) || [];
        afirmar(!mB.some(x => x.nombre === NOMBRE) && (!sB || sB.remotoId !== fin.id), 'B ve datos de A en este navegador');
        await b2.clic('.mp-salir'); for (let i = 0; i < 40 && await b2.ev(`!!document.querySelector('.mp-salir')`); i++) await sleep(250);
        afirmar(await login(b2, 'A'), 'A no volvió a entrar');
        await ir(b2, 'mascotas');
        const m = (await ls(b2, 'petlife-mascotas')) || [], s = await ls(b2, 'petlife-suscripcion'), [sv] = await leerSus();
        const nube = ok(await llamar(`/rest/v1/pets?select=id&nombre=eq.${encodeURIComponent(NOMBRE)}`, { token: A.token }), 'perros');
        afirmar(m.filter(x => x.nombre === NOMBRE).length === 1 && nube.length === 1 && (await leerSus()).length === 1, `duplicados: navegador ${m.length}, Supabase ${nube.length}`);
        afirmar(s && s.remotoId === sv.id && s.precio === +sv.precio_caja, 'no recuperó la suscripción');
        afirmar((await ls(b2, 'petlife-recorrido')).nombre === 'Anónimo', 'borró el configurador, que no es de la cuenta');
        await shot(b2, 'recuperacion-tras-iniciar-sesion');
        return `recuperados ${m.length} perro(s) y la suscripción; B no vio nada de A`;
      }, { prioridad: 'P1' });

      await caso('Técnico', `${AW}: sin errores de JavaScript`, () => afirmar(![...b1.errores, ...(b2 ? b2.errores : [])].some(e => !/console\.error/.test(e)), [...b1.errores, ...(b2 ? b2.errores : [])].join(' | ').slice(0, 300)));
    } finally { b1 && b1.cerrar(); b2 && b2.cerrar(); await base().catch(() => {}); }
  }

  // Registro de la corrida (sin correos, contraseñas ni tokens)
  const mias = resultados.filter(r => r.area.startsWith('Supabase real') || (r.area === 'Técnico' && /Supabase real/.test(r.nombre)));
  writeFileSync(join(EVID, 'registro.md'), [`# Pruebas contra Supabase real`, '', `- Fecha: ${t0.toLocaleString('es-MX', { timeZone: 'America/Hermosillo' })} (hora de Hermosillo)`,
    `- Entorno: proyecto de prueba \`${new globalThis.URL(SU).hostname.split('.')[0]}\`, sitio servido en local y Chrome sin interfaz; dos cuentas de prueba (A y B), sin datos de clientes`,
    `- Cortes de red hacia Supabase durante la corrida (lecturas repetidas): ${cortes}${causas.size ? ' (' + [...causas].join(', ') + ')' : ''}`,
    `- Inicios de sesión que el sitio tuvo que repetir porque el servidor tardó más de 20 s: ${lentos}`,
    `- Resultado: ${mias.filter(r => r.estado === 'APROBADO').length} aprobadas, ${mias.filter(r => r.estado === 'FALLIDO').length} fallidas, ${mias.filter(r => r.estado === 'NO VERIFICADO').length} no verificadas`, '',
    '| Escenario | Resultado | Evidencia o error |', '|---|---|---|',
    ...mias.map(r => `| ${r.area.replace('Supabase real · ', '')} · ${r.nombre} | ${r.estado} | ${String(r.nota || '').replace(/\|/g, '/').replace(/\n/g, ' ')} |`)].join('\n') + '\n');
}
