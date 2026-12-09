// Carrito, pedido en 5 pasos (suelto y con plan) y Mi PetLife con los datos que deja la compra.
import { abrir, caso, noVerificado, afirmar, sleep } from './lib.mjs';
const num = t => +String(t).replace(/[^\d]/g, '');

export default async function (URL) {
  for (const W of [1440, 390]) {
    const A = W < 768 ? ' (celular)' : '';
    const b = await abrir({ W, H: W < 768 ? 844 : 900, url: URL });
    const carrito = () => b.ev(`JSON.parse(localStorage.getItem('petlife-carrito')||'[]')`);
    const precio = id => b.ev(`[window.PETLIFE.alimento.mediano,window.PETLIFE.adulto.mediano,...window.PETLIFE.consumibles,...window.PETLIFE.kit].find(p=>p.id==='${id}').precio`);
    const kong = await precio('kong'), jerky = await precio('jerky');

    await caso('Carrito' + A, 'Agregar el mismo producto dos veces suma cantidad (no duplica la línea)', async () => {
      await b.clic('.caja-max .agregar-prod[data-id="kong"]'); await b.clic('.caja-max .agregar-prod[data-id="kong"]');
      await b.clic('.caja-max .agregar-prod[data-id="jerky"]');
      const c = await carrito();
      afirmar(c.length === 2 && c.find(i => i.id === 'kong').cantidad === 2, JSON.stringify(c.map(i => [i.id, i.cantidad])));
      afirmar((await b.ev(`document.querySelector('.cart span').textContent`)).includes('3'), 'el contador del encabezado no dice 3');
    });
    await caso('Carrito' + A, 'Subtotal, envío de $353 y total correctos', async () => {
      await b.clic('.cart'); await sleep(500);
      const t = await b.ev(`[...document.querySelectorAll('#carrito .c-totales .fila')].map(f=>f.textContent.trim().replace(/\\s+/g,' '))`);
      const sub = kong * 2 + jerky;
      afirmar(t.some(x => x.startsWith('Subtotal') && num(x) === sub), 'subtotal: ' + t.join(' | '));
      afirmar(t.some(x => x.startsWith('Envío') && num(x) === 353), 'envío: ' + t.join(' | '));
      afirmar(t.some(x => x.startsWith('Total') && num(x) === sub + 353), 'total: ' + t.join(' | '));
      const iva = t.find(x => x.startsWith('IVA')); afirmar(Math.abs(num(iva.replace('16 %', '')) - Math.round((sub + 353) * 16 / 116)) <= 1, 'IVA: ' + iva);
    });
    await caso('Carrito' + A, 'Más, menos y quitar actualizan la cantidad y el total', async () => {
      await b.clic('#carrito .c-item[data-k="0"] [data-acc="mas"]'); let c = await carrito();
      afirmar(c[0].cantidad === 3, 'más: ' + c[0].cantidad);
      await b.clic('#carrito .c-item[data-k="0"] [data-acc="menos"]'); await b.clic('#carrito .c-item[data-k="0"] [data-acc="menos"]');
      c = await carrito(); afirmar(c[0].cantidad === 1, 'menos: ' + c[0].cantidad);
      await b.clic('#carrito .c-item[data-k="1"] [data-acc="menos"]'); // jerky en 1: el botón dice Quitar
      c = await carrito(); afirmar(c.length === 1 && c[0].id === 'kong', 'quitar: ' + JSON.stringify(c));
      const tot = await b.ev(`document.querySelector('#carrito .fila.total').textContent`);
      afirmar(num(tot) === kong + 353, 'total ' + tot);
    });
    await caso('Carrito' + A, 'El carrito sigue ahí al recargar', async () => {
      await b.ir(URL, 3000);
      const c = await carrito(); afirmar(c.length === 1 && c[0].cantidad === 1, JSON.stringify(c));
    });

    // Pedido suelto
    const campo = n => `#pago [name="${n}"]`;
    const inval = n => b.ev(`document.querySelector('${campo(n)}').getAttribute('aria-invalid')`);
    const sig = async () => { await b.clic('#pago .p-sig'); await sleep(400); };
    const pasoVisible = () => b.ev(`[...document.querySelectorAll('#pago fieldset[data-p]')].findIndex(f=>!f.hidden)`);
    await caso('Pedido' + A, 'Paso 1 vacío: marca los campos y no avanza', async () => {
      await b.clic('.cart'); await sleep(400); await b.clic('#carrito .c-pagar'); await sleep(600);
      await sig();
      afirmar(await pasoVisible() === 0, 'avanzó'); afirmar(await inval('nombre') === 'true', 'nombre no marcado');
      afirmar(!(await b.ev(`document.querySelector('#pago .error').hidden`)), 'sin mensaje de error');
    });
    await caso('Pedido' + A, 'Correo y teléfono inválidos se rechazan', async () => {
      await b.escribir(campo('nombre'), 'Ana Pérez'); await b.escribir(campo('correo'), 'ana-sin-arroba'); await b.escribir(campo('telefono'), '12ab');
      await sig();
      afirmar(await pasoVisible() === 0 && await inval('correo') === 'true', 'aceptó un correo sin @');
      await b.escribir(campo('correo'), 'ana@correo.com'); await sig();
      afirmar(await pasoVisible() === 0 && await inval('telefono') === 'true', 'aceptó el teléfono 12ab');
    });
    await caso('Pedido' + A, 'Nombre de puros espacios se rechaza', async () => {
      await b.escribir(campo('nombre'), '   '); await b.escribir(campo('telefono'), '6621234567'); await sig();
      const p = await pasoVisible(); if (p === 1) await b.clic('#pago .p-atras');
      afirmar(p === 0, 'avanzó con un nombre vacío (solo espacios)');
    }, { prioridad: 'P2' });
    await caso('Pedido' + A, 'Teléfono de puros espacios se rechaza', async () => {
      await b.escribir(campo('nombre'), 'Ana Pérez'); await b.escribir(campo('telefono'), '          '); await sig();
      const p = await pasoVisible(); if (p === 1) await b.clic('#pago .p-atras');
      afirmar(p === 0, 'avanzó con un teléfono de 10 espacios');
    }, { prioridad: 'P2' });
    await caso('Pedido' + A, 'Paso 2: código postal fuera de Hermosillo se rechaza', async () => {
      await b.escribir(campo('telefono'), '662 123 4567');
      if (!(await b.ev(`document.querySelector('#pago [name=recordar]').checked`))) await b.clic('#pago [name="recordar"]'); // el pedido con plan comprueba que se recuerden
      await sig();
      afirmar(await pasoVisible() === 1, 'no llegó al paso 2');
      await b.escribir(campo('calle'), 'Reforma 100'); await b.escribir(campo('colonia'), 'Centro'); await b.escribir(campo('cp'), '85000'); await sig();
      afirmar(await pasoVisible() === 1 && await inval('cp') === 'true', 'aceptó 85000');
      await b.escribir(campo('cp'), '83000'); await sig();
      afirmar(await pasoVisible() === 2, 'no avanzó con 83000');
    });
    await caso('Pedido' + A, 'Paso 4: exige método y aceptar privacidad; nunca pide tarjeta', async () => {
      await sig(); afirmar(await pasoVisible() === 3, 'no llegó al paso 4');
      const tarjeta = await b.ev(`document.querySelectorAll('input[autocomplete^="cc-"], input[name*="tarjeta" i], input[name*="card" i], input[name="cvv"]').length`);
      afirmar(!tarjeta, 'hay campos de tarjeta');
      await sig(); afirmar((await b.ev(`document.querySelector('#pago .error').textContent`)).includes('pagar'), 'no exige método');
      await b.clic('#pago [name="metodo"][value="OXXO"]'); await sig();
      afirmar((await b.ev(`document.querySelector('#pago .error').textContent`)).includes('aceptación'), 'no exige privacidad');
    });
    await caso('Pedido' + A, 'Registrar: queda "pago pendiente", el total coincide y se vacía el carrito', async () => {
      await b.clic('#pago [name="privacidad"]'); await sig(); await sleep(1500);
      afirmar(!(await b.ev(`document.querySelector('#pago .p-exito').hidden`)), 'no aparece la confirmación');
      const t = await b.ev(`document.querySelector('#pago .p-exito').textContent`);
      afirmar(/pendiente/i.test(t) && /no se (ha )?cobr|ningún cargo/i.test(t), 'la confirmación no dice que no se cobró: ' + t.slice(0, 200));
      const p = (await b.ev(`JSON.parse(localStorage.getItem('petlife-historial')||'[]')`))[0];
      afirmar(p && p.estado === 'pendiente_pago' && p.total === kong + 353, JSON.stringify(p).slice(0, 200));
      afirmar(!(await carrito()).length, 'el carrito no se vació');
    });

    // Pedido con plan (desde el configurador con perro de ejemplo)
    await caso('Pedido' + A, 'Plan Compañía: envío incluido, kit una vez y consentimiento de cobro obligatorio', async () => {
      await b.ev(`localStorage.setItem('petlife-recorrido', JSON.stringify({nombre:'Max',raza:'Beagle',tam:'mediano',nacimiento:'${new Date(Date.now() - 200 * 864e5).toISOString().slice(0, 7)}',peso:9,actividad:'media',sensible:['nada'],paso:8,max:9,iniciado:true}))`);
      await b.ir(URL, 3000);
      await b.clic('#arma-su-plan [data-plan="compania"]'); await sleep(400);
      await b.clic('#arma-su-plan .pagar'); await sleep(900);
      const c = await carrito();
      afirmar(c.some(i => i.tipo === 'plan') && c.some(i => i.tipo === 'kit'), JSON.stringify(c.map(i => i.tipo)));
      afirmar(!(await b.ev(`document.getElementById('pago').hidden`)), 'no abrió el pedido');
      afirmar((await b.ev(`document.querySelector('#pago .p-res').textContent`)).includes('Incluido en la caja'), 'cobra envío en un plan');
      await sig(); await sig(); await sig(); // datos recordados del pedido anterior (se marcó "Recordar mis datos")
      afirmar(await pasoVisible() === 3, 'no llegó al paso 4: ' + await pasoVisible());
      await b.clic('#pago [name="metodo"][value="Transferencia"]'); await b.clic('#pago [name="privacidad"]'); await sig();
      afirmar(await b.ev(`document.querySelector('#pago .p-exito').hidden`), 'registró sin el consentimiento de cobro recurrente');
      await b.clic('#pago [name="consentimiento_cobro"]'); await sig(); await sleep(1500);
      afirmar(!(await b.ev(`document.querySelector('#pago .p-exito').hidden`)), 'no se registró');
      const s = await b.ev(`JSON.parse(localStorage.getItem('petlife-suscripcion'))`);
      afirmar(s && s.estado === 'pendiente_pago' && s.dias > 0, JSON.stringify(s).slice(0, 200));
    });
    await caso('Técnico', `Carrito y pedido${A}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));

    // ---------- Mi PetLife con lo que dejó la compra ----------
    const P = 'Mi PetLife' + A;
    await b.ir(URL + 'mi-petlife.html', 3000);
    for (const id of ['resumen', 'mascotas', 'suscripcion', 'pedidos', 'alimento', 'cuenta']) {
      await caso(P, `Pestaña ${id} abre su sección`, async () => {
        await b.clic(`a[href="#${id}"]`); await sleep(400);
        afirmar(!(await b.ev(`document.getElementById('${id}').hidden`)), 'sigue oculta');
        afirmar((await b.ev(`document.querySelectorAll('.mp-panel:not([hidden])').length`)) === 1, 'hay más de una sección abierta');
      }, { prioridad: 'P1' });
    }
    await caso(P, 'Pedidos: aparecen los dos pedidos con estado, importe y detalle', async () => {
      await b.clic('a[href="#pedidos"]'); await sleep(300);
      const t = await b.ev(`document.querySelector('#pedidos').textContent`);
      afirmar((await b.ev(`document.querySelectorAll('#pedidos .mp-pedidos > li').length`)) === 2, 'no hay 2 pedidos');
      afirmar(t.includes('Pago pendiente') && t.includes('$' + (kong + 353).toLocaleString('es-MX')), t.slice(0, 200));
    });
    await caso(P, 'Suscripción: saltar caja, reanudar y cambiar de plan; persiste al recargar', async () => {
      await b.clic('a[href="#suscripcion"]'); await sleep(300);
      await b.clic('#suscripcion .mp-pausar'); await sleep(400);
      afirmar((await b.ev(`JSON.parse(localStorage.getItem('petlife-suscripcion')).estado`)) === 'pausada', 'no se pausó');
      await b.clic('#suscripcion .mp-reanudar'); await sleep(400);
      await b.clic('#suscripcion [name="plan"][value="esencial"]'); await sleep(200);
      await b.clic('#suscripcion .mp-cambiar'); await sleep(500);
      await b.ir(URL + 'mi-petlife.html#suscripcion', 3000);
      const s = await b.ev(`JSON.parse(localStorage.getItem('petlife-suscripcion'))`);
      afirmar(s.estado !== 'pausada' && s.planId === 'esencial', JSON.stringify(s).slice(0, 200));
      afirmar((await b.ev(`document.querySelector('#suscripcion').textContent`)).includes('Esencial'), 'la vista no muestra Esencial');
    });
    await caso(P, 'Suscripción: cancelar pide confirmación y queda cancelada', async () => {
      await b.clic('#suscripcion .mp-cancelar'); await sleep(300);
      afirmar(await b.ev(`!!document.querySelector('#suscripcion .mp-si')`), 'no pide confirmación');
      await b.clic('#suscripcion .mp-si'); await sleep(500);
      afirmar((await b.ev(`JSON.parse(localStorage.getItem('petlife-suscripcion')).estado`)) === 'cancelada', 'no quedó cancelada');
    });
    await caso(P, 'Mis perros: validaciones de nombre, fecha y peso', async () => {
      await b.clic('a[href="#mascotas"]'); await sleep(300);
      await b.clic('#mascotas .mp-nuevo'); await sleep(300);
      await b.clic('#mascotas .f-mascota [type=submit]'); await sleep(300);
      afirmar(!(await b.ev(`document.getElementById('mp-e-nombre').hidden`)), 'acepta sin nombre');
      await b.escribir('#mascotas [name=nombre]', 'Toby'); await b.escribir('#mascotas [name=peso]', '100');
      await b.clic('#mascotas .f-mascota [type=submit]'); await sleep(300);
      afirmar(!(await b.ev(`document.getElementById('mp-e-peso').hidden`)), 'acepta 100 kg');
      await b.ev(`document.querySelector('#mascotas [name=nacimiento]').value='2099-01'`); await b.escribir('#mascotas [name=peso]', '8');
      await b.clic('#mascotas .f-mascota [type=submit]'); await sleep(300);
      afirmar(!(await b.ev(`document.getElementById('mp-e-nac').hidden`)), 'acepta una fecha futura');
    });
    await caso(P, 'Mis perros: crear, editar, recargar y eliminar', async () => {
      await b.ev(`document.querySelector('#mascotas [name=nacimiento]').value='2025-01'`);
      await b.clic('#mascotas .f-mascota [type=submit]'); await sleep(600);
      const n = () => b.ev(`JSON.parse(localStorage.getItem('petlife-mascotas')||'[]').filter(m=>m.nombre.startsWith('Toby')).length`);
      afirmar(await n() === 1, 'no se creó');
      const sel = `#mascotas .mp-perro:last-child`;
      await b.clic(`${sel} [data-editar]`); await sleep(300);
      await b.escribir('#mascotas [name=nombre]', 'Toby II'); await b.clic('#mascotas .f-mascota [type=submit]'); await sleep(600);
      await b.ir(URL + 'mi-petlife.html#mascotas', 3000);
      afirmar((await b.ev(`document.querySelector('#mascotas').textContent`)).includes('Toby II'), 'la edición no persistió');
      afirmar((await b.ev(`document.querySelector('#mascotas').textContent`)).includes('Historial de cambios'), 'sin historial del cambio');
      await b.clic(`${sel} [data-borrar]`); await sleep(300);
      await b.clic(`${sel} [data-si]`); await sleep(600);
      await b.ir(URL + 'mi-petlife.html#mascotas', 3000);
      afirmar(!(await b.ev(`document.querySelector('#mascotas').textContent`)).includes('Toby II'), 'no se eliminó');
    });
    await caso(P, 'Alimento: calcula cuántos días le quedan', async () => {
      await b.clic('a[href="#alimento"]'); await sleep(300);
      await b.escribir('#alimento [name=gramosDia]', '150');
      await b.clic('#alimento .f-consumo [type=submit]'); await sleep(600);
      const t = await b.ev(`document.querySelector('#alimento .mp-resultado').textContent`);
      afirmar(/quedan? unos? \d+ d[ií]as?|queda 1 día/.test(t), 'sin resultado: ' + t.slice(0, 120));
    });
    await caso(P, 'Cuenta: correo inválido se rechaza; datos válidos se guardan', async () => {
      await b.clic('a[href="#cuenta"]'); await sleep(300);
      await b.escribir('#cuenta .f-cuenta [name=correo]', 'malo'); await b.clic('#cuenta .f-cuenta [type=submit]'); await sleep(300);
      afirmar((await b.ev(`document.querySelector('#cuenta .f-cuenta [name=correo]').getAttribute('aria-invalid')`)) === 'true', 'aceptó "malo"');
      await b.escribir('#cuenta .f-cuenta [name=correo]', 'ana@correo.com'); await b.clic('#cuenta .f-cuenta [type=submit]'); await sleep(400);
      afirmar((await b.ev(`JSON.parse(localStorage.getItem('petlife-cuenta')||'{}').correo`)) === 'ana@correo.com', 'no guardó');
    });
    await caso(P, 'Avisos: empiezan apagados y el cambio persiste', async () => {
      const ini = await b.ev(`[...document.querySelectorAll('#cuenta .f-avisos input[type=checkbox]')].filter(i=>i.checked && i.name!=='pedido_registrado' && !i.disabled).length`);
      afirmar(ini === 0, `${ini} avisos encendidos sin pedirlo`);
      const nombre = await b.ev(`[...document.querySelectorAll('#cuenta .f-avisos input[type=checkbox]')].find(i=>!i.disabled).name`);
      await b.clic(`#cuenta .f-avisos [name="${nombre}"]`);
      await b.ev(`document.querySelector('#cuenta .f-avisos [type=submit]')?.click()`); await sleep(400);
      await b.ir(URL + 'mi-petlife.html#cuenta', 3000);
      afirmar(await b.ev(`document.querySelector('#cuenta .f-avisos [name="${nombre}"]').checked`), 'no persistió ' + nombre);
    }, { prioridad: 'P2' });
    await caso(P, 'Borrar mis datos: pide confirmación y deja todo vacío', async () => {
      await b.clic('#cuenta .mp-borrar-b'); await sleep(300);
      await b.clic('#cuenta .mp-borrar-si'); await sleep(800);
      const r = await b.ev(`['petlife-mascotas','petlife-historial','petlife-suscripcion','petlife-cuenta'].map(k=>localStorage.getItem(k))`);
      afirmar(r.every(x => x === null || x === 'null' || x === '[]'), JSON.stringify(r).slice(0, 160));
    });
    await caso('Técnico', `Mi PetLife${A}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));
    if (W < 768) await b.shot('mi-petlife-390');
    b.cerrar();
  }
  noVerificado('Mi PetLife', 'Datos en la cuenta en cualquier equipo', 'El sitio no tiene Supabase conectado (petlife-config.js vacío): la cuenta y los datos viven en el navegador (probado en Cuentas) y así se dice en pantalla. Con Supabase de prueba se prueba en Cuentas.');
  noVerificado('Seguridad', 'Políticas RLS funcionando contra una base real', 'No hay base conectada. Solo se revisó el esquema (supabase/esquema.sql); la prueba anterior del equipo contra Postgres no se pudo repetir aquí.');
  noVerificado('Pedido', 'Aviso del pedido al equipo (formulario de Netlify)', 'Solo funciona publicado en Netlify; en local el sitio lo omite a propósito.');
}
