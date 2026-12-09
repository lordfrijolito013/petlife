// Integridad de datos entre el configurador, Mis perros y la suscripción (fases 7 y 8 de la auditoría del configurador y Mi PetLife).
// Escenarios: A usuario nuevo, B usuario que vuelve y edita, C errores, D celular (todo se repite en 390 px).
import { abrir, caso, afirmar, noVerificado, sleep } from './lib.mjs';

const mesAtras = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };

export default async function (URL) {
  for (const W of [1440, 390]) {
    const A = `Integridad ${W < 768 ? 'celular' : 'computadora'}`;
    const b = await abrir({ W, H: W < 768 ? 844 : 900, url: URL });
    const ls = k => b.ev(`JSON.parse(localStorage.getItem(${JSON.stringify(k)})||'null')`);
    const txt = sel => b.ev(`(document.querySelector(${JSON.stringify(sel)})||{}).textContent||''`);
    const dato = (sec, re) => b.ev(`[...document.querySelectorAll('#${sec} dt')].find(d=>${re}.test(d.textContent))?.nextElementSibling.textContent||''`);

    // ---------- A: usuario nuevo ----------
    await caso(A, 'A. El perro guardado desde el configurador aparece en Mis perros con la misma porción, sin pedir guardarlo otra vez', async () => {
      const rec = { nombre: 'Luna', raza: 'Beagle', tam: 'mediano', nacimiento: mesAtras(6), peso: 9, actividad: 'media', sensible: ['nada'], restricciones: [], paso: 9, max: 9, iniciado: true, completado: true };
      await b.ev(`localStorage.clear();localStorage.setItem('petlife-recorrido', ${JSON.stringify(JSON.stringify(rec))})`);
      await b.ir(URL, 3000);
      await b.clic('#arma-su-plan [data-paso="pasaporte"] .r-guardar'); await sleep(600);
      const g = await b.ev(`window.PetlifeNucleo.porcion(9, 6, 'media')`);
      await b.ir(URL + 'mi-petlife.html#mascotas');
      const p = await dato('mascotas', '/Porción/');
      afirmar(p.startsWith(g + ' g'), `porción en Mis perros: ${p}, en el configurador: ${g}`);
      await b.ir(URL + 'mi-petlife.html#resumen');
      afirmar(!(await b.ev(`!!document.querySelector('.mp-importar')`)), 'vuelve a ofrecer guardar a Luna');
      return `${g} g al día en los dos`;
    });

    // ---------- B: usuario que vuelve y edita ----------
    await caso(A, 'B. Editar el peso propone la cotización nueva y no la aplica hasta que se acepta (M1, decisión 2)', async () => {
      const m = (await ls('petlife-mascotas'))[0];
      const pd = { nombre: 'Luna', peso: 9, meses: 6, actividad: 'media', tam: 'mediano' };
      const q = await b.ev(`window.PetlifeNucleo.cotizar('esencial', ${JSON.stringify(pd)})`);
      const q15 = await b.ev(`window.PetlifeNucleo.cotizar('esencial', ${JSON.stringify(Object.assign({}, pd, { peso: 15 }))})`);
      await b.ev(`localStorage.setItem('petlife-suscripcion', JSON.stringify({num:'PL-0001',plan:'Plan Esencial para Luna',planId:'esencial',perro:'Luna',perroDatos:${JSON.stringify(pd)},precio:${q.precio},dias:${q.dias},g:${q.g},estado:'pendiente_pago',pago:'pendiente',caja:new Date().toISOString()}))`);
      await b.ir(URL + 'mi-petlife.html#mascotas');
      await b.clic(`[data-editar="${m.id}"]`);
      await b.escribir('.f-mascota [name=peso]', '15');
      await b.clic('.f-mascota button[type=submit]'); await sleep(600);
      const aviso = await txt('#mascotas .mp-ok');
      afirmar(/Guardamos a Luna/.test(aviso) && aviso.includes(`cambiaría a ${q15.g} g`) && /Mientras no lo aceptes/.test(aviso), 'aviso al guardar: ' + aviso);
      let s = await ls('petlife-suscripcion');
      afirmar(s.precio === q.precio && s.g === q.g && s.propuesta && s.propuesta.precio === q15.precio, 'se aplicó sin aceptar: ' + JSON.stringify(s).slice(0, 200));
      await b.ir(URL + 'mi-petlife.html#suscripcion', 2500);
      const prop = await txt('#suscripcion .mp-propuesta');
      afirmar(prop.includes(`${q15.g} g al día`) && prop.includes(q15.dias + ' días'), 'la propuesta no muestra los valores nuevos: ' + prop.slice(0, 200));
      afirmar((await b.ev(`[...document.querySelectorAll('#suscripcion .mp-c > dl.s-datos dt')].find(d=>/porción/i.test(d.textContent)).nextElementSibling.textContent`)).startsWith(q.g + ' g'), 'la suscripción ya muestra la porción nueva');
      await b.clic('#suscripcion .mp-aceptar'); await sleep(500);
      s = await ls('petlife-suscripcion');
      afirmar(s.precio === q15.precio && s.g === q15.g && s.dias === q15.dias && !s.propuesta, 'no se aplicó al aceptar: ' + JSON.stringify(s).slice(0, 200));
      afirmar(/Listo: desde la siguiente caja/.test(await txt('#suscripcion .mp-ok')), 'sin confirmación al aceptar');
      await b.ir(URL + 'mi-petlife.html#suscripcion', 2500);
      afirmar(/Actualizamos su caja/.test(await txt('#suscripcion .mp-aviso-s')) && !(await b.ev(`!!document.querySelector('.mp-propuesta')`)), 'al recargar no quedó aplicado');
      afirmar((await ls('petlife-recorrido')).peso === 15, 'el configurador no se enteró del cambio');
      afirmar(s.mascotaId === m.id, 'la suscripción no quedó ligada al perro por id');
      return `${q.g} → ${q15.g} g al día, ${q.dias} → ${q15.dias} días, precio ${q.precio} → ${q15.precio}`;
    });
    await caso(A, 'B. "Mantener la actual" deja la suscripción como estaba', async () => {
      const m = (await ls('petlife-mascotas'))[0], antes = await ls('petlife-suscripcion');
      await b.ir(URL + 'mi-petlife.html#mascotas');
      await b.clic(`[data-editar="${m.id}"]`);
      await b.escribir('.f-mascota [name=peso]', '20');
      await b.clic('.f-mascota button[type=submit]'); await sleep(600);
      await b.ir(URL + 'mi-petlife.html#suscripcion', 2500);
      await b.clic('#suscripcion .mp-mantener'); await sleep(500);
      const s = await ls('petlife-suscripcion');
      afirmar(s.precio === antes.precio && s.g === antes.g && !s.propuesta, JSON.stringify(s).slice(0, 200));
      afirmar(/sigue igual/.test(await txt('#suscripcion .mp-ok')), 'sin confirmación');
    });
    await caso(A, 'B. Eliminar un perro con suscripción lo advierte, y la suscripción lo dice después (M2)', async () => {
      const m = (await ls('petlife-mascotas'))[0];
      await b.ir(URL + 'mi-petlife.html#mascotas');
      await b.clic(`[data-borrar="${m.id}"]`);
      afirmar(/tiene tu suscripción/.test(await txt(`[data-conf="${m.id}"]`)), 'la confirmación no menciona la suscripción');
      await b.clic(`[data-si="${m.id}"]`); await sleep(400);
      await b.ir(URL + 'mi-petlife.html#suscripcion', 2500);
      afirmar(/ya no está en Mis perros/.test(await txt('#suscripcion')), 'la suscripción no dice que el perro se eliminó');
    });
    await caso(A, 'B. Una suscripción cotizada con el perro de ejemplo lo dice (no se muestra como si fuera de su perro)', async () => {
      await b.ev(`localStorage.setItem('petlife-suscripcion', JSON.stringify(Object.assign(JSON.parse(localStorage.getItem('petlife-suscripcion')),{ejemplo:true,perro:'',mascotaId:undefined,recotizada:undefined})))`);
      await b.ir(URL + 'mi-petlife.html#suscripcion', 2500);
      afirmar(/perro de ejemplo \(Max, 12\.4 kg/.test(await txt('#suscripcion .mp-aviso-s')), await txt('#suscripcion .mp-aviso-s'));
    });

    // ---------- C: errores ----------
    await caso(A, 'C. "Hoy" usa la hora local: la fecha del bulto no se corre al día siguiente (M3)', async () => {
      // Una zona donde ahora mismo la fecha local no es la de UTC
      const h = new Date().getUTCHours(), zona = h >= 12 ? 'Pacific/Kiritimati' : 'Pacific/Pago_Pago';
      await b.send('Emulation.setTimezoneOverride', { timezoneId: zona });
      await b.ev(`localStorage.removeItem('petlife-consumo')`);
      await b.ir(URL + 'mi-petlife.html#alimento', 2500);
      const [v, local, utc] = await b.ev(`[document.querySelector('[name=inicio]').value, new Date().toLocaleDateString('sv'), new Date().toISOString().slice(0,10)]`);
      await b.send('Emulation.setTimezoneOverride', { timezoneId: '' });
      afirmar(local !== utc, `la zona ${zona} no sirvió para probar (local ${local} = UTC ${utc})`);
      afirmar(v === local, `precargó ${v}; hoy local es ${local} (UTC ${utc})`);
      return `${zona}: ${v}`;
    });
    await caso(A, 'C. Formulario de perro: dos grupos, nombre obligatorio y peso fuera de rango con su mensaje', async () => {
      await b.ir(URL + 'mi-petlife.html#mascotas');
      await b.clic('.mp-nuevo');
      afirmar(await b.ev(`document.querySelectorAll('.f-mascota .mp-grupo').length`) === 2, 'no está en dos grupos');
      await b.escribir('.f-mascota [name=peso]', '70');
      await b.clic('.f-mascota button[type=submit]'); await sleep(300);
      afirmar(!(await b.ev(`document.getElementById('mp-e-nombre').hidden`)) && !(await b.ev(`document.getElementById('mp-e-peso').hidden`)), 'faltan mensajes de nombre o peso');
      afirmar(/38 kg/.test(await txt("#mp-e-peso")), await txt("#mp-e-peso"));
      afirmar(await b.ev(`document.activeElement.name`) === 'nombre', 'el foco no fue al primer error');
      await b.clic('.f-mascota [data-cancelar]');
    });
    await caso(A, 'C. "Configurar avisos" lleva directo a los avisos', async () => {
      await b.ir(URL + 'mi-petlife.html#resumen');
      await b.clic('.mp-acciones a[data-avisos]'); await sleep(500);
      afirmar(!(await b.ev(`document.getElementById('cuenta').hidden`)) && await b.ev(`document.activeElement===document.querySelector('.f-avisos h3')`), 'no llegó a los avisos');
    }, { prioridad: 'P3' });
    await caso(A, 'D. Sin desborde horizontal en Mi PetLife', async () => {
      for (const s of ['resumen', 'mascotas', 'suscripcion', 'alimento', 'cuenta']) {
        await b.ir(URL + 'mi-petlife.html#' + s, 1500);
        afirmar(await b.ev(`document.documentElement.scrollWidth <= innerWidth`), 'desborde en ' + s);
      }
    }, { prioridad: 'P2' });
    if (W < 768) { await b.ir(URL + 'mi-petlife.html#mascotas'); await b.clic('.mp-nuevo'); await b.shot('integridad-form-390'); }
    await caso('Técnico', `${A}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));
    b.cerrar();
  }
  noVerificado('Integridad', 'C. Sesión expirada', 'Sin Supabase conectado no hay sesiones que expiren; las cuentas locales no caducan. Probarlo al conectar la base.');
  noVerificado('Integridad', 'Recotizar con Supabase real', 'El flujo con la base se prueba en el área remoto (SQL real en PGlite); falta correrlo contra un proyecto Supabase.');
}
