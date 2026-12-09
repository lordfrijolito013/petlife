// Mi PetLife con la base conectada: la página real y supabase-js real hablan con el SQL real (esquema + semilla + migración 2.2) en PGlite.
// Chrome intercepta las llamadas a un Supabase de prueba (/sb) y un puente mínimo las ejecuta en PGlite como el usuario del token.
// No es Supabase: Auth y PostgREST se imitan (solo las rutas que usa Mi PetLife), y hay una sola conexión a la base.
import { abrir, caso, afirmar, noVerificado, sleep } from './lib.mjs';
import { hayPGlite, crearBase } from './sql/probar.mjs';

const A = 'Mi PetLife con base';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const sesion = (id, email) => {
  const exp = Math.floor(Date.now() / 1000) + 3600, user = { id, aud: 'authenticated', role: 'authenticated', email, identities: [{ id: 'i-' + id, provider: 'email' }], created_at: new Date().toISOString() };
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: id, email, exp, role: 'authenticated' })}.firma`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r-' + id, user };
};
const hace = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7) + '-01'; };

export default async function (URL) {
  if (!hayPGlite()) { noVerificado(A, 'Todas', 'Falta instalar PGlite: cd herramientas/pruebas/sql && npm install'); return; }
  const usuarios = { '00000000-0000-4000-8000-000000000c01': 'compu@prueba.mx', '00000000-0000-4000-8000-000000000c02': 'cel@prueba.mx' };
  const { db, como } = await crearBase(usuarios);
  const [U1440, U390] = Object.keys(usuarios);

  for (const W of [1440, 390]) {
    const uid = W < 768 ? U390 : U1440, tag = W < 768 ? '390' : '1440', AA = A + (W < 768 ? ' (celular)' : '');
    // El perro y su suscripción ya están en la base, como si los hubiera creado en otra visita
    const r0 = (await como(uid, `select guardar_mascota(null, $1) as r`, [JSON.stringify({ nombre: 'Luna', raza: 'Beagle', tam: 'mediano', nacimiento: hace(6), peso_kg: 9, actividad: 'media', sensibilidades: ['nada'], restricciones: [] })]))[0].r;
    const pet = r0.mascota.id;
    await como(uid, `select crear_pedido($1, $2, 'OXXO')`, [JSON.stringify([{ tipo: 'plan', id: 'esencial', perro: { pet_id: pet } }]), JSON.stringify({ nombre: 'Ana', telefono: '6621234567', calle: 'Reforma 100', colonia: 'Centro', cp: '83000' })]);
    const susDb = async () => (await db.query(`select * from subscriptions where customer_id = $1`, [uid])).rows[0];
    const petDb = async () => (await db.query(`select * from pets where id = $1`, [pet])).rows[0];

    const b = await abrir({ W, H: W < 768 ? 844 : 900, supabase: true });
    const llamadas = []; let falla = null, retener = null;
    await b.send('Fetch.enable', { patterns: [{ urlPattern: '*petlife-config.js*' }, { urlPattern: `${URL}sb/*` }] });
    b.on('Fetch.requestPaused', async p => {
      const { url, method, postData, headers } = p.request;
      const responde = (code, body, tipo = 'application/json') => b.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: code,
        responseHeaders: [{ name: 'Content-Type', value: tipo }], body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)).toString('base64') });
      if (url.includes('petlife-config.js')) return responde(200, `window.PETLIFE_CONFIG={supabaseUrl:'${URL}sb',supabaseAnonKey:'anon-de-prueba',asistenteIA:false,pagos:'desarrollo'};`, 'text/javascript');
      const ruta = decodeURIComponent(url.slice((URL + 'sb').length)), q = new globalThis.URL(url).searchParams;
      const tok = (Object.entries(headers).find(([k]) => k.toLowerCase() === 'authorization') || [])[1] || '';
      const sub = (() => { try { return JSON.parse(Buffer.from(tok.split('.')[1], 'base64url')).sub; } catch { return null; } })();
      llamadas.push(method + ' ' + ruta.split('?')[0]);
      if (ruta.startsWith('/auth/v1/user')) return responde(200, sesion(uid, usuarios[uid]).user);
      if (ruta.startsWith('/auth/v1/')) return responde(200, {});
      if (!sub || !usuarios[sub]) return responde(401, { code: '42501', message: 'sin sesión' });
      try {
        const rpc = ruta.match(/^\/rest\/v1\/rpc\/(\w+)/);
        if (rpc) {
          if (retener) await retener;
          if (falla) return responde(falla.s || falla, falla.cuerpo || { code: 'XX000', message: 'falla simulada del servidor' });
          const args = JSON.parse(postData || '{}'), k = Object.keys(args);
          const r = await como(sub, `select public.${rpc[1]}(${k.map((n, i) => `${n} => $${i + 1}`).join(', ')}) as r`,
            k.map(n => args[n] === null ? null : typeof args[n] === 'object' ? JSON.stringify(args[n]) : String(args[n])));
          return responde(200, r[0].r);
        }
        const tabla = (ruta.match(/^\/rest\/v1\/(\w+)/) || [])[1];
        if (method === 'GET') {
          // Solo las lecturas que hace sincronizar(), con la RLS de la base
          const sql = { customers: `select * from customers`, pets: `select * from pets order by creado`, notification_preferences: `select * from notification_preferences`,
            subscriptions: `select s.*, json_build_object('nombre', pl.nombre) as plans from subscriptions s join plans pl on pl.id = s.plan_id where s.estado <> 'cancelada' order by s.creado desc limit 1`,
            orders: `select o.*, coalesce((select json_agg(i) from order_items i where i.order_id = o.id), '[]') as order_items from orders o order by o.creado desc limit 50` }[tabla];
          if (!sql) return responde(200, []);
          const filas = await como(sub, sql);
          const uno = /vnd\.pgrst\.object/.test(Object.entries(headers).find(([k]) => k.toLowerCase() === 'accept')?.[1] || '');
          return uno ? (filas[0] ? responde(200, filas[0]) : responde(406, { code: 'PGRST116', message: 'no rows' })) : responde(200, filas);
        }
        if (method === 'DELETE' && tabla === 'pets') { await como(sub, `delete from pets where id = $1`, [q.get('id').replace(/^eq\./, '')]); return responde(204, ''); }
        return responde(201, []);   // upserts de cuenta y avisos: fuera de esta prueba
      } catch (e) { return responde(400, { code: e.code || 'P0001', message: e.message, details: null, hint: null }); }
    });
    await b.ir(URL, 800);
    await b.ev(`localStorage.clear(); localStorage.setItem('sb-localhost-auth-token', ${JSON.stringify(JSON.stringify(sesion(uid, usuarios[uid])))})`);
    const entrar = async hash => {
      const n0 = llamadas.length;
      await b.ir(URL + 'mi-petlife.html?v=' + Date.now() + '#' + hash, 800);   // recarga completa, no solo el cambio de #
      for (let i = 0; i < 80 && !(await b.ev(`!!document.querySelector('.mp-salir')`)); i++) await sleep(250);
      // La sincronización con la base termina después y vuelve a pintar: se espera a que lea las tablas y no haya llamadas en 1.2 s
      for (let i = 0; i < 120 && !llamadas.slice(n0).includes('GET /rest/v1/subscriptions'); i++) await sleep(250);
      for (let i = 0, n = -1; i < 40 && n !== llamadas.length; i++) { n = llamadas.length; await sleep(1200); }
    };
    const ls = k => b.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(k)})||'null')`);
    const txt = sel => b.ev(`(document.querySelector(${JSON.stringify(sel)})||{}).innerText||''`);
    const editar = async peso => {
      await entrar('mascotas');
      await b.clic('#mascotas [data-editar]');
      await b.escribir('.f-mascota [name=peso]', String(peso));
    };
    const esperar = async () => { for (let i = 0; i < 40 && await b.ev(`!!document.querySelector('.f-mascota button[aria-busy]')`); i++) await sleep(150); await sleep(300); };
    const enviar = async () => { await b.clic('.f-mascota button[type=submit]'); await esperar(); };

    await caso(AA, 'Al entrar, Mi PetLife muestra el perro y la suscripción que tiene la base', async () => {
      await entrar('suscripcion');
      const s = await susDb(), l = await ls('petlife-suscripcion'), m = (await ls('petlife-mascotas')) || [];
      afirmar(m.length === 1 && m[0].remotoId === pet && m[0].peso === 9, 'mascotas: ' + JSON.stringify(m).slice(0, 160));
      afirmar(l && l.remotoId === s.id && l.precio === +s.precio_caja && l.g === s.porcion_g && l.dias === s.frecuencia_dias && l.mascotaId === m[0].id, 'suscripción: ' + JSON.stringify(l).slice(0, 200));
      afirmar((await txt('#suscripcion')).includes(s.porcion_g + ' g'), 'la página no muestra la porción de la base');
      if (W === 1440) await b.shot(`../../auditoria/evidencias-supabase/suscripcion-${tag}`);
      return `$${s.precio_caja}, ${s.porcion_g} g, cada ${s.frecuencia_dias} días`;
    });

    await caso(AA, 'Prueba 1 · Cambiar el peso: el servidor guarda y propone; la página lo muestra y la caja sigue igual hasta aceptar', async () => {
      const antes = await susDb();
      await editar(15);
      let soltar; retener = new Promise(r => { soltar = r; });
      await b.clic('.f-mascota button[type=submit]'); await sleep(300);
      const ocupado = await b.ev(`(()=>{const x=document.querySelector('.f-mascota button[type=submit]');return x&&x.getAttribute('aria-busy')==='true'&&x.disabled&&/Guardando/.test(x.textContent)})()`);
      await b.shot(`../../auditoria/evidencias-supabase/guardando-${tag}`);
      retener = null; soltar(); await esperar();
      afirmar(ocupado, 'el botón no mostró "Guardando…" mientras esperaba al servidor');
      const s = await susDb(), aviso = await txt('#mascotas .mp-ok');
      afirmar(+(await petDb()).peso_kg === 15, 'la base no guardó el peso');
      afirmar(+s.precio_caja === +antes.precio_caja && s.porcion_g === antes.porcion_g && s.propuesta && s.propuesta.g !== antes.porcion_g, 'base: ' + JSON.stringify(s).slice(0, 200));
      afirmar(aviso.includes(`cambiaría a ${s.propuesta.g} g`) && /Mientras no lo aceptes/.test(aviso), 'aviso: ' + aviso);
      const l = await ls('petlife-suscripcion');
      afirmar(l.propuesta && l.propuesta.f === s.propuesta.f && l.g === antes.porcion_g, 'el navegador no quedó igual que la base');
      await b.shot(`../../auditoria/evidencias-supabase/guardado-con-propuesta-${tag}`);
      return `${antes.porcion_g} → ${s.propuesta.g} g propuestos`;
    });

    await caso(AA, 'Prueba 1 · Aceptar el cambio lo aplica en la base; el pedido ya hecho no cambia', async () => {
      await entrar('suscripcion');
      afirmar(!!(await b.ev(`!!document.querySelector('.mp-propuesta')`)), 'no aparece la propuesta');
      await b.shot(`../../auditoria/evidencias-supabase/propuesta-${tag}`);
      const p = (await susDb()).propuesta, item0 = (await db.query(`select i.precio_unitario from order_items i join orders o on o.id = i.order_id where o.customer_id = $1`, [uid])).rows[0];
      await b.clic('#suscripcion .mp-aceptar'); for (let i = 0; i < 30 && !(await txt('#suscripcion .mp-ok')); i++) await sleep(200);
      const s = await susDb(), l = await ls('petlife-suscripcion');
      afirmar(!s.propuesta && s.porcion_g === p.g && s.frecuencia_dias === p.dias && +s.precio_caja === +p.precio, 'base: ' + JSON.stringify(s).slice(0, 200));
      afirmar(l.g === s.porcion_g && l.dias === s.frecuencia_dias && !l.propuesta, 'navegador: ' + JSON.stringify(l).slice(0, 200));
      afirmar(/Listo: desde la siguiente caja/.test(await txt('#suscripcion .mp-ok')), 'sin confirmación');
      const item1 = (await db.query(`select i.precio_unitario from order_items i join orders o on o.id = i.order_id where o.customer_id = $1`, [uid])).rows[0];
      afirmar(+item1.precio_unitario === +item0.precio_unitario, 'cambió el pedido histórico');
      afirmar(llamadas.includes('POST /rest/v1/rpc/responder_propuesta'), 'no llamó a la función del servidor');
    });

    await caso(AA, 'Cada error del servidor tiene su mensaje, no revela detalles internos y no guarda nada', async () => {
      const antes = String((await petDb()).actualizado);
      // Las respuestas que da Supabase (PostgREST) en cada caso
      const casos = [
        [400, { code: 'P0001', message: 'peso_invalido' }, /El peso va de 0\.5 a 38 kg/],
        [401, { code: 'PGRST301', message: 'JWT expired' }, /Tu sesión terminó/],
        [403, { code: '42501', message: 'permission denied for function guardar_mascota' }, /no tiene permiso/],
        [404, { code: 'PGRST202', message: 'Could not find the function public.guardar_mascota(p_datos, p_id, p_version) in the schema cache' }, /Falta actualizar la base/],
        [409, { code: '40001', message: 'conflicto' }, /cambiaron en otra sesión/],
        [500, { code: 'XX000', message: 'falla simulada del servidor' }, /No se pudo guardar/]];
      await editar(21);
      const mal = [];
      for (const [s, cuerpo, re] of casos) {
        falla = { s, cuerpo }; await enviar();
        const e = await txt('.f-mascota .mp-e-gral'), peso = await b.ev(`document.querySelector('.f-mascota [name=peso]')?.value`);
        if (!re.test(e) || !/No se guardó ningún cambio/.test(e) || peso !== '21' || /PGRST|42501|schema cache|XX000|permission/.test(e)) mal.push(`${s}: ${e} (peso ${peso})`);
      }
      falla = null;
      afirmar(!mal.length, mal.join(' · '));
      afirmar(String((await petDb()).actualizado) === antes, 'la base cambió');
      if (W === 1440) {
        // Sin respuesta: a los 20 s se deja de esperar y no se afirma que no se guardó (el servidor pudo haberlo hecho)
        let soltar; retener = new Promise(r => { soltar = r; });
        await b.clic('.f-mascota button[type=submit]'); await sleep(21000);
        const e = await txt('.f-mascota .mp-e-gral'), ocupado = await b.ev(`!!document.querySelector('.f-mascota button[aria-busy]')`);
        falla = 500; retener = null; soltar(); await sleep(300); falla = null;
        afirmar(/tardó demasiado/.test(e) && /Recarga la página/.test(e) && !/No se guardó ningún cambio/.test(e) && !ocupado, 'tiempo agotado: ' + e);
      }
      await b.clic('.f-mascota [data-cancelar]');
      return `${casos.length} códigos${W === 1440 ? ' y tiempo agotado' : ''}`;
    });

    await caso(AA, 'Prueba 4 · Si el servidor falla, no se guarda nada, el formulario conserva lo escrito y "Reintentar" funciona', async () => {
      const antesPet = await petDb(), antesLocal = (await ls('petlife-mascotas'))[0];
      await editar(20);
      falla = 500; await enviar();
      const r = await b.ev(`({peso: document.querySelector('.f-mascota [name=peso]')?.value, err: document.querySelector('.f-mascota .mp-e-gral')?.innerText||'', ok: !!document.querySelector('#mascotas .mp-ok:not([hidden])')})`);
      await b.shot(`../../auditoria/evidencias-supabase/error-servidor-${tag}`);
      afirmar(r.peso === '20' && /No se guardó ningún cambio/.test(r.err) && /Reintentar/.test(r.err) && !r.ok, JSON.stringify(r));
      afirmar(String((await petDb()).actualizado) === String(antesPet.actualizado) && (await ls('petlife-mascotas'))[0].peso === antesLocal.peso, 'algo se guardó a pesar del error');
      falla = null;
      await b.clic('.f-mascota .mp-e-gral button'); await esperar();   // es el botón de enviar
      afirmar(+(await petDb()).peso_kg === 20 && /Guardamos a Luna/.test(await txt('#mascotas .mp-ok')), 'Reintentar no guardó');
    });

    await caso(AA, '"Mantener la actual" con la base: quita la propuesta y la caja sigue igual', async () => {
      const antes = await susDb();
      afirmar(!!antes.propuesta, 'no había propuesta por revisar');
      await entrar('suscripcion');
      await b.clic('#suscripcion .mp-mantener'); for (let i = 0; i < 30 && !(await txt('#suscripcion .mp-ok')); i++) await sleep(200);
      const s = await susDb();
      afirmar(!s.propuesta && +s.precio_caja === +antes.precio_caja && s.porcion_g === antes.porcion_g && /sigue igual/.test(await txt('#suscripcion .mp-ok')), JSON.stringify(s).slice(0, 160));
    });

    await caso(AA, 'Prueba 6 · Si otra sesión cambió al perro antes, no se pisa: avisa y no guarda', async () => {
      await editar(25);
      const v = (await petDb()).actualizado;
      await como(uid, `select guardar_mascota($1, $2, $3)`, [pet, JSON.stringify({ nombre: 'Luna', raza: 'Beagle', tam: 'mediano', nacimiento: hace(6), peso_kg: 11, actividad: 'media', sensibilidades: ['nada'], restricciones: [] }), v instanceof Date ? v.toISOString() : v]);
      await enviar();
      const err = await txt('.f-mascota .mp-e-gral');
      afirmar(+(await petDb()).peso_kg === 11, 'pisó el cambio de la otra sesión: ' + (await petDb()).peso_kg);
      afirmar(/cambió en otra|otra sesión|otro dispositivo|actualiz/i.test(err) && /No se guardó ningún cambio/.test(err), 'mensaje: ' + err);
      afirmar(await b.ev(`!!document.querySelector('.f-mascota [data-recargar]') && !/Reintentar/.test(document.querySelector('.f-mascota .mp-e-gral').innerText)`), 'ofrece reintentar con los datos viejos en vez de cargar los nuevos');
      return err.split('.')[0];
    }, { prioridad: 'P1' });

    await caso(AA, 'Si los precios cambiaron desde la propuesta, aceptar no aplica nada y muestra la nueva', async () => {
      await entrar('suscripcion');   // trae el peso 11 y la propuesta que dejó la otra sesión
      const s0 = await susDb();
      afirmar(!!s0.propuesta && !!(await b.ev(`!!document.querySelector('.mp-propuesta')`)), 'no hay propuesta en pantalla');
      await db.exec(`update products set precio = precio + 100, costo = costo + 100`);
      try {
        await b.clic('#suscripcion .mp-aceptar'); for (let i = 0; i < 30 && !(await txt('#suscripcion .mp-prop-e')); i++) await sleep(200);
        const s = await susDb(), l = await ls('petlife-suscripcion'), e = await txt('#suscripcion .mp-prop-e');
        afirmar(+s.precio_caja === +s0.precio_caja && s.propuesta && s.propuesta.f !== s0.propuesta.f, 'base: ' + JSON.stringify(s).slice(0, 200));
        afirmar(/Los precios cambiaron/.test(e) && l.propuesta.f === s.propuesta.f, 'mensaje: ' + e);
        afirmar((await txt('#suscripcion .mp-propuesta')).includes(`$${Number(s.propuesta.precio).toLocaleString('es-MX')}`), 'la tarjeta no muestra el precio nuevo');
      } finally { await db.exec(`update products set precio = precio - 100, costo = costo - 100`); }
    });

    await caso(AA, 'Al volver a abrir Mi PetLife (navegador limpio, misma cuenta) todo sale de la base', async () => {
      const t = await b.ev(`localStorage.getItem('sb-localhost-auth-token')`);
      await b.ev(`localStorage.clear(); localStorage.setItem('sb-localhost-auth-token', ${JSON.stringify(t)})`);
      await entrar('mascotas');
      const s = await susDb(), l = await ls('petlife-suscripcion'), m = (await ls('petlife-mascotas'))[0];
      afirmar(m && m.peso === 11 && l && l.precio === +s.precio_caja && l.g === s.porcion_g && l.propuesta && l.propuesta.f === s.propuesta.f, JSON.stringify({ m: m && m.peso, l }).slice(0, 200));
    });

    await caso(AA, 'Sin desborde horizontal con la base conectada', async () => {
      for (const h of ['mascotas', 'suscripcion']) { await entrar(h); afirmar(await b.ev(`document.documentElement.scrollWidth <= innerWidth`), 'desborde en ' + h); }
    }, { prioridad: 'P2' });
    await caso('Técnico', `${AA}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));
    b.cerrar();
  }
  await db.close();
  noVerificado(A, 'Supabase real (Auth, PostgREST, RLS en la nube)', 'Se usó el SQL real en PGlite con un puente que imita PostgREST; falta correrlo contra un proyecto Supabase.');
}
