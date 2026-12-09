// Pruebas del SQL de Supabase (esquema.sql + semilla.sql + migracion-2.2.sql) en PGlite: Postgres real compilado a WebAssembly.
// No es Supabase: Auth, PostgREST y varias sesiones a la vez no existen aquí. Se simulan auth.uid() y los roles anon/authenticated.
// Instalar una vez: cd herramientas/pruebas/sql && npm install   ·   Correr: node herramientas/pruebas/correr.mjs sql
import { readFileSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import { caso, afirmar, noVerificado, RAIZ } from '../lib.mjs';

const AQUI = dirname(fileURLToPath(import.meta.url));
const A = 'Servidor (PGlite)';
const sqlDe = f => readFileSync(join(RAIZ, 'supabase', f), 'utf8');

// Lo mínimo de Supabase para que el esquema corra: auth.users, auth.uid() leído del JWT simulado, y los dos roles de la API
const PRELUDIO = `
  create schema if not exists auth;
  create table if not exists auth.users (id uuid primary key, email text);
  create or replace function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
  do $$ begin create role anon nologin; exception when duplicate_object then null; end $$;
  do $$ begin create role authenticated nologin; exception when duplicate_object then null; end $$;
  grant usage on schema public, auth to anon, authenticated;
  grant execute on function auth.uid() to anon, authenticated;`;

export const hayPGlite = () => existsSync(join(AQUI, 'node_modules', '@electric-sql', 'pglite'));
// Una base nueva con el esquema, la semilla y la migración; como() ejecuta como un usuario de la API (rol authenticated, su id en el JWT)
export async function crearBase(usuarios = {}, dosVeces = false) {
  const { PGlite } = await import('@electric-sql/pglite');
  const db = new PGlite();
  await db.exec(PRELUDIO);
  for (const f of ['esquema.sql', 'semilla.sql', 'migracion-2.2.sql', ...(dosVeces ? ['migracion-2.2.sql'] : [])]) await db.exec(sqlDe(f));
  for (const [id, email] of Object.entries(usuarios)) await db.query(`insert into auth.users (id, email) values ($1, $2)`, [id, email]);
  const como = (uid, sql, params = []) => db.transaction(async tx => {
    await tx.exec(`set local role authenticated; select set_config('request.jwt.claim.sub', '${uid}', true);`);
    return (await tx.query(sql, params)).rows;
  });
  return { db, como };
}

export default async function () {
  if (!hayPGlite()) {
    noVerificado(A, 'Todas las pruebas del servidor', 'Falta instalar PGlite: cd herramientas/pruebas/sql && npm install');
    return;
  }
  const UA = '00000000-0000-4000-8000-00000000000a', UB = '00000000-0000-4000-8000-00000000000b';
  let db, como;
  const error = async fn => { try { await fn(); return null; } catch (e) { return String(e.message || e); } };
  const hace = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7) + '-01'; };
  const datos = (o = {}) => Object.assign({ nombre: 'Luna', raza: 'Beagle', tam: 'mediano', nacimiento: hace(6), peso_kg: 9, actividad: 'media', sensibilidades: ['nada'], restricciones: [] }, o);
  const guardar = (uid, id, d, version = null) => como(uid, 'select guardar_mascota($1, $2, $3) as r', [id, JSON.stringify(d), version]).then(r => r[0].r);
  const sus = async () => (await db.query(`select * from subscriptions where customer_id = $1`, [UA])).rows[0];

  await caso(A, 'El esquema, la semilla y la migración 2.2 se instalan; la migración se puede correr dos veces', async () => {
    ({ db, como } = await crearBase({ [UA]: 'a@prueba.mx', [UB]: 'b@prueba.mx' }, true));
    const c = (await db.query(`select count(*)::int n from customers`)).rows[0].n;
    afirmar(c === 2, 'el registro no creó a los clientes: ' + c);
  });

  // Después de crear la base: los objetos de navegador simulados que necesita nucleo.js confunden el arranque de PGlite
  const N = createRequire(import.meta.url)('./cargar-nucleo.cjs');
  let pet, version, q9, q15;
  await caso(A, 'Prueba 1 · Crear mascota y suscripción: el servidor cotiza con la mascota guardada, igual que nucleo.js', async () => {
    const r = await guardar(UA, null, datos());
    pet = r.mascota.id; version = r.mascota.actualizado;
    const p = await como(UA, `select crear_pedido($1, $2, 'OXXO') as r`, [JSON.stringify([{ tipo: 'plan', id: 'esencial', perro: { pet_id: pet, peso: 30, nombre: 'Trampa' } }]),
      JSON.stringify({ nombre: 'Ana', telefono: '6621234567', calle: 'Reforma 100', colonia: 'Centro', cp: '83000' })]);
    q9 = N.cotizar('esencial', { peso: 9, meses: 6, actividad: 'media', tam: 'mediano' });
    const s = await sus();
    afirmar(s.pet_id === pet, 'la suscripción no quedó ligada a la mascota');
    afirmar(+s.precio_caja === q9.precio && s.frecuencia_dias === q9.dias && s.porcion_g === q9.g, `servidor ${s.precio_caja}/${s.frecuencia_dias}/${s.porcion_g}, nucleo.js ${q9.precio}/${q9.dias}/${q9.g}`);
    afirmar(+s.perro.peso === 9, 'usó el peso que mandó el navegador (30) en lugar del guardado');
    return `$${q9.precio}, cada ${q9.dias} días, ${q9.g} g · pedido ${p[0].r.numero}`;
  });

  await caso(A, 'Prueba 1 · Cambiar el peso deja una propuesta; el precio vigente no cambia hasta aceptarla', async () => {
    const r = await guardar(UA, pet, datos({ peso_kg: 15 }), version);
    version = r.mascota.actualizado;
    q15 = N.cotizar('esencial', { peso: 15, meses: 6, actividad: 'media', tam: 'mediano' });
    const s = await sus();
    afirmar(+s.precio_caja === q9.precio && s.porcion_g === q9.g, 'aplicó el cambio sin aceptar');
    afirmar(s.propuesta && +s.propuesta.precio === q15.precio && s.propuesta.dias === q15.dias && s.propuesta.g === q15.g, 'propuesta: ' + JSON.stringify(s.propuesta));
    afirmar(r.suscripcion && r.suscripcion.propuesta, 'la función no devolvió la suscripción con su propuesta');
    const a = await como(UA, `select responder_propuesta($1, true, $2) as r`, [s.id, s.propuesta.f]);
    const s2 = await sus();
    afirmar(a[0].r.cambio && +s2.precio_caja === q15.precio && s2.frecuencia_dias === q15.dias && s2.porcion_g === q15.g && !s2.propuesta, 'no se aplicó al aceptar');
    const items = (await db.query(`select precio_unitario from order_items`)).rows;
    afirmar(+items[0].precio_unitario === q9.precio, 'el pedido histórico cambió de precio');
    const cambios = (await como(UA, `select motivo from subscription_changes order by id`)).map(x => x.motivo).join(',');
    afirmar(cambios === 'propuesta,aceptada', 'historial: ' + cambios);
    return `${q9.g} → ${q15.g} g, ${q9.dias} → ${q15.dias} días, $${q9.precio} → $${q15.precio}; el pedido sigue en $${q9.precio}`;
  });

  await caso(A, '"Mantener la actual" quita la propuesta y no cambia el precio', async () => {
    const r = await guardar(UA, pet, datos({ peso_kg: 20 }), version); version = r.mascota.actualizado;
    const s = await sus();
    await como(UA, `select responder_propuesta($1, false, $2)`, [s.id, s.propuesta.f]);
    const s2 = await sus();
    afirmar(+s2.precio_caja === q15.precio && !s2.propuesta, JSON.stringify(s2).slice(0, 160));
  });

  await caso(A, 'Prueba 2 · Otro usuario no puede leer, editar ni recotizar la mascota ni la suscripción ajenas', async () => {
    const e1 = await error(() => guardar(UB, pet, datos({ peso_kg: 30 })));
    afirmar(/mascota_no_encontrada/.test(e1 || ''), 'editar mascota ajena: ' + e1);
    afirmar((await como(UB, `select * from pets`)).length === 0 && (await como(UB, `select * from subscriptions`)).length === 0, 'B ve datos de A');
    const s = await sus();
    const e2 = await error(() => como(UB, `select responder_propuesta($1, true, 'x')`, [s.id]));
    afirmar(/suscripcion_no_encontrada/.test(e2 || ''), 'responder por otro: ' + e2);
    const e3 = await error(() => como(UB, `select cambiar_suscripcion($1, 'cancelar')`, [s.id]));
    afirmar(/suscripcion_no_encontrada/.test(e3 || ''), 'cancelar la de otro: ' + e3);
    afirmar((await db.query(`select peso_kg from pets where id = $1`, [pet])).rows[0].peso_kg == 20, 'la mascota de A cambió');
  });

  await caso(A, 'Prueba 2 · Nadie fija precios ni edita tablas directo: solo con las funciones', async () => {
    const s = await sus();
    const e1 = await error(() => como(UA, `update subscriptions set precio_caja = 1 where id = $1`, [s.id]));
    const e2 = await error(() => como(UA, `update pets set peso_kg = 1 where id = $1`, [pet]));
    const e3 = await error(() => como(UA, `insert into pets (customer_id, nombre) values ($1, 'Otro')`, [UA]));
    const e4 = await error(() => como(UA, `select recotizar_suscripcion($1)`, [s.id]));
    const e5 = await error(() => como(UA, `insert into subscription_changes (subscription_id, customer_id, motivo) values ($1, $2, 'aceptada')`, [s.id, UA]));
    afirmar([e1, e2, e3, e4, e5].every(e => /permission denied/.test(e || '')), [e1, e2, e3, e4, e5].join(' | '));
    afirmar(+(await sus()).precio_caja === q15.precio, 'el precio cambió');
  });

  await caso(A, 'Prueba 3 · Datos inválidos se rechazan y no se guarda nada', async () => {
    const antes = (await db.query(`select peso_kg, actualizado from pets where id = $1`, [pet])).rows[0];
    const casos = [[{ peso_kg: -1 }, /peso_invalido/], [{ peso_kg: 39 }, /peso_invalido/], [{ peso_kg: 'abc' }, /datos_invalidos/],
      [{ nombre: '' }, /datos_invalidos/], [{ actividad: 'volar' }, /datos_invalidos/], [{ nacimiento: '2099-01-01' }, /datos_invalidos/]];
    const mal = [];
    for (const [o, re] of casos) { const e = await error(() => guardar(UA, pet, datos(o))); if (!re.test(e || '')) mal.push(JSON.stringify(o) + ' → ' + e); }
    const e1 = await error(() => guardar(UA, '00000000-0000-4000-8000-000000000999', datos()));
    if (!/mascota_no_encontrada/.test(e1 || '')) mal.push('mascota inexistente → ' + e1);
    const e2 = await error(() => como(UA, `select responder_propuesta('00000000-0000-4000-8000-000000000999', true, 'x')`));
    if (!/suscripcion_no_encontrada/.test(e2 || '')) mal.push('suscripción inexistente → ' + e2);
    const e3 = await error(() => como(UA, `select cotizar_caja('esencial', '{"peso": 60}')`));
    if (!/peso_invalido/.test(e3 || '')) mal.push('cotizar 60 kg → ' + e3);
    const ahora = (await db.query(`select peso_kg, actualizado from pets where id = $1`, [pet])).rows[0];
    afirmar(!mal.length, mal.join(' · '));
    afirmar(String(ahora.actualizado) === String(antes.actualizado), 'una operación rechazada cambió la mascota');
    return `${casos.length + 3} casos rechazados`;
  });

  await caso(A, 'Prueba 6 · Concurrencia: un cambio con una versión vieja se rechaza (conflicto) y no pisa al otro', async () => {
    const viejo = version;
    const r = await guardar(UA, pet, datos({ peso_kg: 12 }), viejo); version = r.mascota.actualizado;   // la primera sesión guarda
    const e = await error(() => guardar(UA, pet, datos({ peso_kg: 25 }), viejo));                        // la segunda, con lo que leyó antes
    afirmar(/conflicto/.test(e || ''), 'la segunda escritura no se rechazó: ' + e);
    afirmar((await db.query(`select peso_kg from pets where id = $1`, [pet])).rows[0].peso_kg == 12, 'la segunda escritura pisó a la primera');
    const s = await sus();
    afirmar(+s.propuesta.perro.peso === 12, 'la propuesta no es la del cambio que sí se guardó');
    // Aceptar una propuesta que ya no es la que vio la persona
    const e2 = await error(() => como(UA, `select responder_propuesta($1, true, '2000-01-01')`, [s.id]));
    afirmar(/propuesta_vencida/.test(e2 || ''), 'aceptó una propuesta vieja: ' + e2);
  }, { prioridad: 'P1' });

  await caso(A, 'Repetir la misma solicitud no duplica la propuesta ni el historial', async () => {
    const n0 = (await db.query(`select count(*)::int n from subscription_changes`)).rows[0].n, f0 = (await sus()).propuesta.f;
    const r = await guardar(UA, pet, datos({ peso_kg: 12 }), version); version = r.mascota.actualizado;
    const n1 = (await db.query(`select count(*)::int n from subscription_changes`)).rows[0].n;
    afirmar(n1 === n0 && (await sus()).propuesta.f === f0, `historial ${n0} → ${n1}`);
  });

  await caso(A, 'Si el catálogo cambió desde la propuesta, aceptar no aplica números que la persona no vio', async () => {
    const s = await sus();
    await db.exec(`update products set precio = precio + 100, costo = costo + 100 where id = 'instinct-cachorro'`);
    const r = await como(UA, `select responder_propuesta($1, true, $2) as r`, [s.id, s.propuesta.f]);
    const s2 = await sus();
    await db.exec(`update products set precio = precio - 100, costo = costo - 100 where id = 'instinct-cachorro'`);
    afirmar(r[0].r.vencida === true && +s2.precio_caja === +s.precio_caja && s2.propuesta.f !== s.propuesta.f, JSON.stringify(r[0].r).slice(0, 160));
  });

  await caso(A, 'Prueba 5 · Paridad: nucleo.js y cotizar_caja dan la misma porción, frecuencia, precio y kit', async () => {
    const pesos = [0.5, 1.5, 3, 5, 7.4, 9, 12.4, 15, 20, 25, 30, 38], meses = [2, 3, 6, 11, 12, 24, null], acts = ['baja', 'media', 'alta'], planes = ['esencial', 'compania'];
    const mal = []; let n = 0;
    for (const peso of pesos) for (const m of meses) for (const a of acts) for (const pl of planes) {
      const perro = { peso, meses: m, actividad: a, tam: 'mediano' };
      const j = N.cotizar(pl, perro), s = (await db.query(`select cotizar_caja($1, $2) as r`, [pl, JSON.stringify(perro)])).rows[0].r;
      n++;
      if (j.g !== s.g || j.dias !== s.dias || j.precio !== +s.precio || (j.kit ? j.kit.precio : null) !== (s.kit === null ? null : +s.kit)) mal.push(`${pl} ${peso} kg ${m} m ${a}: js ${j.g}/${j.dias}/${j.precio} sql ${s.g}/${s.dias}/${s.precio}`);
    }
    afirmar(!mal.length, `${mal.length} de ${n} distintos: ` + mal.slice(0, 4).join(' · '));
    return `${n} combinaciones iguales`;
  });

  await caso(A, 'La edad en meses del servidor (hora de Hermosillo) es la misma regla que nucleo.js', async () => {
    const hoyHmo = new Date().toLocaleDateString('sv', { timeZone: 'America/Hermosillo' });
    const mal = [];
    for (const n of [0, 1, 3, 4, 11, 12, 30]) {
      const d = new Date(hoyHmo + 'T12:00:00'); d.setDate(1); d.setMonth(d.getMonth() - n);
      const iso = d.toISOString().slice(0, 7);
      const s = (await db.query(`select meses_de($1::date) as m`, [iso + '-01'])).rows[0].m;
      if (s !== n) mal.push(`${iso}: sql ${s}, esperado ${n}`);
    }
    afirmar(!mal.length, mal.join(' · '));
  }, { prioridad: 'P2' });

  await db.close();
  noVerificado(A, 'Prueba 6 con dos sesiones reales a la vez', 'PGlite tiene una sola conexión: se probó el conflicto de versión, no dos transacciones simultáneas. Requiere un Supabase real.');
  noVerificado(A, 'Prueba 7 · Cerrar sesión y volver a entrar', 'Requiere Supabase Auth real.');
  noVerificado(A, 'PostgREST y supabase-js contra la base', 'Las funciones se llamaron con SQL, no por la API HTTP de Supabase. Requiere un proyecto real.');
}
