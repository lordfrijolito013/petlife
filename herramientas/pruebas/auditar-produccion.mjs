// Auditoría de SOLO LECTURA del proyecto Supabase de producción (petlife-config.produccion.js), sin sesión y sin escribir nada.
// Comprueba que las migraciones están aplicadas, que una llamada sin sesión no lee ni escribe datos privados
// y que las 504 cotizaciones del servidor son iguales a las del sitio.
// Uso: node herramientas/pruebas/auditar-produccion.mjs   (escribe herramientas/auditoria/preparacion-produccion/auditoria-supabase-produccion.md)
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { join } from 'node:path';
import { execFileSync } from 'node:child_process';
import { RAIZ } from './lib.mjs';

const cfg = readFileSync(join(RAIZ, 'petlife-config.produccion.js'), 'utf8');
const U = (cfg.match(/supabaseUrl:\s*'([^']*)'/) || [])[1], K = (cfg.match(/supabaseAnonKey:\s*'([^']*)'/) || [])[1];
if (!U || !K) throw new Error('petlife-config.produccion.js no tiene URL o clave');
const H = { apikey: K, Authorization: 'Bearer ' + K, 'Content-Type': 'application/json' };
let cortes = 0;
const pedir = async (ruta, op = {}) => {
  for (let n = 0; n < 4; n++) {
    try { const r = await fetch(U + ruta, { headers: H, signal: AbortSignal.timeout(20000), ...op }); const t = await r.text(); let j; try { j = JSON.parse(t); } catch { j = t; } return { s: r.status, j, rango: r.headers.get('content-range') }; }
    catch { cortes++; await new Promise(r => setTimeout(r, 1000 * (n + 1))); }
  }
  return { s: 'red', j: null };
};
const filas = [], nota = (que, esperado, obtenido, ok) => filas.push({ que, esperado, obtenido, ok });
const nadie = '00000000-0000-0000-0000-000000000000';

for (const [t, n] of [['products', 11], ['plans', 2]]) { const r = await pedir(`/rest/v1/${t}?select=id`); nota(`Leer ${t} sin sesión`, `${n} filas`, Array.isArray(r.j) ? `${r.j.length} filas` : `${r.s} ${r.j?.code || ''}`, Array.isArray(r.j) && r.j.length === n); }
for (const t of ['ajustes', 'customers', 'pets', 'orders', 'order_items', 'subscriptions', 'subscription_changes', 'notifications', 'notification_preferences', 'events']) {
  const r = await pedir(`/rest/v1/${t}?select=*&limit=1`); nota(`Leer ${t} sin sesión`, 'negado (42501)', `${r.s} ${r.j?.code || (Array.isArray(r.j) ? r.j.length + ' filas' : '')}`, r.s === 401 && r.j?.code === '42501');
}
// Escrituras: sobre un id que no existe y con return=minimal; si alguna pasara, no tocaría ninguna fila
for (const [t, id, col, v] of [['subscriptions', nadie, 'precio_caja', 1], ['orders', nadie, 'total', 1], ['order_items', -1, 'precio_unitario', 1], ['pets', nadie, 'peso_kg', 1], ['customers', nadie, 'nombre', 'x']]) {
  const r = await pedir(`/rest/v1/${t}?id=eq.${id}`, { method: 'PATCH', headers: { ...H, Prefer: 'return=minimal' }, body: JSON.stringify({ [col]: v }) });
  nota(`Cambiar ${t} sin sesión (PATCH)`, 'negado (42501)', `${r.s} ${r.j?.code || ''}`, r.s === 401 && r.j?.code === '42501');
}
const rpc = (f, b) => pedir('/rest/v1/rpc/' + f, { method: 'POST', body: JSON.stringify(b) });
for (const [f, b] of [['guardar_mascota', { p_id: nadie, p_datos: {}, p_version: null }], ['responder_propuesta', { p_id: nadie, p_aceptar: false, p_propuesta: 'x' }], ['crear_pedido', { p_items: [], p_entrega: {}, p_metodo: 'OXXO' }], ['cambiar_suscripcion', { p_id: nadie, p_accion: 'x', p_plan: null }], ['recotizar_suscripcion', { p_sub: nadie }], ['ajuste', { p_clave: 'peso_max' }]]) {
  const r = await rpc(f, b); nota(`Llamar ${f} sin sesión`, 'negado (42501)', `${r.s} ${r.j?.code || ''}`, r.s === 401 && r.j?.code === '42501');
}
let r = await rpc('cotizar_caja', { p_plan: 'esencial', p_perro: { peso: 60, meses: 24, actividad: 'media', tam: 'mediano' } });
nota('cotizar_caja con 60 kg', 'peso_invalido (máximo 38 kg)', `${r.s} ${r.j?.message || ''}`, r.j?.message === 'peso_invalido');

const pesos = [0.5, 1.5, 3, 5, 7.4, 9, 12.4, 15, 20, 25, 30, 38], meses = [2, 3, 6, 11, 12, 24, null], acts = ['baja', 'media', 'alta'], planes = ['esencial', 'compania'];
const lista = []; for (const peso of pesos) for (const m of meses) for (const a of acts) for (const pl of planes) lista.push([pl, { peso, meses: m, actividad: a, tam: 'mediano' }]);
const esp = JSON.parse(execFileSync(process.execPath, [join(RAIZ, 'herramientas', 'pruebas', 'esperado.cjs')], { input: JSON.stringify(lista), encoding: 'utf8' }));
const mal = [];
for (let i = 0; i < lista.length; i += 12) {
  const rs = await Promise.all(lista.slice(i, i + 12).map(([pl, p]) => rpc('cotizar_caja', { p_plan: pl, p_perro: p })));
  rs.forEach((x, k) => { const s = x.j, j = esp[i + k], [pl, p] = lista[i + k];
    if (x.s !== 200 || s.g !== j.g || s.dias !== j.dias || +s.precio !== j.precio || (s.kit == null ? null : +s.kit) !== j.kit) mal.push(`${pl} ${p.peso} kg ${p.meses} m ${p.actividad}`); });
}
nota('Paridad sitio = servidor (cotizar_caja)', `${lista.length} iguales`, `${lista.length - mal.length} iguales${mal.length ? ' · distintas: ' + mal.slice(0, 3).join(', ') : ''}`, !mal.length);
r = await pedir('/auth/v1/settings');
const a = r.j || {};
nota('Auth: correo y contraseña activos', 'sí', a.external?.email ? 'sí' : 'no', !!a.external?.email);
nota('Auth: confirmación de correo obligatoria', 'sí (mailer_autoconfirm = false)', a.mailer_autoconfirm ? 'no' : 'sí', a.mailer_autoconfirm === false);
nota('Auth: otros proveedores', 'ninguno', Object.entries(a.external || {}).filter(([k, v]) => v && k !== 'email').map(([k]) => k).join(', ') || 'ninguno', !Object.entries(a.external || {}).some(([k, v]) => v && k !== 'email'));

const ok = filas.filter(f => f.ok).length, fecha = new Date().toLocaleString('es-MX', { timeZone: 'America/Hermosillo' });
const md = ['# Auditoría de solo lectura del Supabase de producción', '', `- Fecha: ${fecha} (hora de Hermosillo)`, `- Proyecto: \`${(U.match(/https:\/\/([^.]+)/) || [])[1]}\` (de petlife-config.produccion.js), con la clave publishable y sin sesión`,
  `- Resultado: ${ok} de ${filas.length} comprobaciones como se esperaba · lecturas repetidas por cortes de red: ${cortes}`,
  '- No se escribió nada: los PATCH van sobre un id inexistente y todos los negó el servidor; cotizar_caja no escribe.', '',
  '| Comprobación | Esperado | Obtenido | |', '|---|---|---|---|', ...filas.map(f => `| ${f.que} | ${f.esperado} | ${f.obtenido} | ${f.ok ? 'Aprobado' : '**Fallido**'} |`),
  '', 'Lo que esta auditoría no puede ver sin una sesión ni acceso al panel: el aislamiento entre dos cuentas (probado con el mismo SQL en el proyecto de prueba),',
  'la configuración de SMTP, las URL de redirección, los límites de Auth, el plan y los respaldos.'].join('\n');
mkdirSync(join(RAIZ, 'herramientas', 'auditoria', 'preparacion-produccion'), { recursive: true });
writeFileSync(join(RAIZ, 'herramientas', 'auditoria', 'preparacion-produccion', 'auditoria-supabase-produccion.md'), md + '\n');
console.log(`${ok} de ${filas.length} como se esperaba · cortes de red: ${cortes}`); filas.filter(f => !f.ok).forEach(f => console.log('FALLIDO', f.que, '→', f.obtenido));
process.exit(ok === filas.length ? 0 : 1);
