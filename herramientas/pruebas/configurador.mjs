// Configurador "Arma su plan": flujo completo con clics reales, validaciones, persistencia, compatibilidad y edición.
import { abrir, caso, afirmar, sleep } from './lib.mjs';

const PASOS = ['nombre', 'raza', 'nacimiento', 'peso', 'actividad', 'sensible', 'linea', 'caja', 'plan', 'pasaporte'];
const mesAtras = n => { const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - n); return d.toISOString().slice(0, 7); };

export default async function (URL) {
  for (const W of [1440, 390]) {
    const b = await abrir({ W, H: W < 768 ? 844 : 900, url: URL });
    const A = `Configurador ${W < 768 ? 'celular' : 'computadora'}`;
    const st = () => b.ev(`JSON.parse(localStorage.getItem('petlife-recorrido')||'{}')`);
    const paso = async () => PASOS[(await st()).paso || 0];
    const hoja = p => `#arma-su-plan [data-paso="${p}"]`;
    const valor = (sel, v) => b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(sel)});e.value=${JSON.stringify(v)};e.dispatchEvent(new Event('input',{bubbles:true}))})()`);

    await caso(A, '1. Nombre vacío: muestra el error y no avanza', async () => {
      await b.ev(`document.getElementById('arma-su-plan').scrollIntoView()`); await sleep(500);
      await b.clic(`${hoja('nombre')} button[type=submit]`);
      afirmar(!(await b.ev(`document.getElementById('r-e-nombre').hidden`)), 'no hay mensaje de error');
      afirmar(await paso() === 'nombre', 'avanzó sin nombre');
    });
    await caso(A, '2. Nombre válido avanza a la raza', async () => {
      await b.escribir(`${hoja('nombre')} input[name=nombre]`, 'Luna');
      await b.clic(`${hoja('nombre')} button[type=submit]`); await sleep(700);
      afirmar(await paso() === 'raza', 'quedó en ' + await paso());
      afirmar((await b.ev(`document.querySelector('#plan-titulo').textContent`)).includes('Luna'), 'el título no usa su nombre');
    });
    await caso(A, '3. Mestizo pide el tamaño antes de avanzar', async () => {
      await b.clic(`${hoja('raza')} [data-raza="Mestizo u otra"]`); await sleep(900);
      afirmar(await paso() === 'raza', 'avanzó sin tamaño');
      afirmar(!(await b.ev(`document.querySelector('${hoja('raza')} .tamano').hidden`)), 'no aparece la pregunta de tamaño');
      await b.clic(`${hoja('raza')} [data-tam="pequeno"]`); await sleep(1200);
      afirmar(await paso() === 'nacimiento', 'quedó en ' + await paso());
    });
    await caso(A, '4. Fecha de nacimiento futura no deja avanzar', async () => {
      await valor(`${hoja('nacimiento')} .f-nac`, mesAtras(-2)); await sleep(200);
      afirmar(await b.ev(`document.querySelector('${hoja('nacimiento')} .sig').disabled`), 'el botón quedó activo');
      afirmar((await b.ev(`document.querySelector('${hoja('nacimiento')} .edad').textContent`)).includes('todavía no llega'), 'sin mensaje');
    });
    await caso(A, '5. Edad válida y sexo (opcional)', async () => {
      await valor(`${hoja('nacimiento')} .f-nac`, mesAtras(5)); await sleep(200);
      afirmar((await b.ev(`document.querySelector('${hoja('nacimiento')} .edad').textContent`)).includes('5 meses'), 'no calcula la edad');
      await b.clic(`${hoja('nacimiento')} [data-sexo="hembra"]`);
      await b.clic(`${hoja('nacimiento')} .sig`); await sleep(700);
      afirmar(await paso() === 'peso', 'quedó en ' + await paso());
    });
    await caso(A, '6. Peso: el control no acepta valores fuera de 0.5 a 25 kg', async () => {
      const r = await b.ev(`(()=>{const i=document.querySelector('${hoja('peso')} .f-peso');i.value='500';const a=i.value;i.value='-4';const c=i.value;return [a,c]})()`);
      afirmar(+r[0] <= 25 && +r[1] >= 0.5, 'aceptó ' + r);
      afirmar(/peso típico de un cachorro/.test(await b.ev(`document.querySelector('${hoja('peso')} .peso-nota').textContent`)), 'no dice que el peso es sugerido');
      // Escrito: fuera de rango no avanza; de más de 25 kg avisa que sale del nicho
      await valor(`${hoja('peso')} .f-peso-n`, '70');
      await b.clic(`${hoja('peso')} .sig`); await sleep(400);
      afirmar(await paso() === 'peso' && !(await b.ev(`document.querySelector('${hoja('peso')} .r-e-peso').hidden`)), 'aceptó 70 kg');
      await valor(`${hoja('peso')} .f-peso-n`, '30'); await sleep(200);
      afirmar((await st()).peso === 30 && /Más de 25 kg/.test(await b.ev(`document.querySelector('${hoja('peso')} .peso-nota').textContent`)), 'no tomó 30 kg escrito o no avisó');
      await valor(`${hoja('peso')} .f-peso`, '7.4');
      afirmar(await b.ev(`document.querySelector('${hoja('peso')} .f-peso-n').value`) === '7.4', 'el campo no sigue al deslizador');
      await b.clic(`${hoja('peso')} .sig`); await sleep(700);
      afirmar((await st()).peso === 7.4 && await paso() === 'actividad', JSON.stringify(await st()));
    });
    await caso(A, '6b. Un solo progreso visible: etapas y "Pregunta n de 5"; el contador queda para lector de pantalla', async () => {
      const c = await b.ev(`(()=>{const e=document.querySelector('#arma-su-plan .contador');return [e.textContent, e.classList.contains('sr')]})()`);
      afirmar(c[0] === 'Físico, pregunta 4 de 5' && c[1], JSON.stringify(c));
    }, { prioridad: 'P2' });
    await caso(A, '7. Actividad avanza sola al elegirla', async () => {
      await b.clic(`${hoja('actividad')} [data-act="alta"]`); await sleep(1300);
      afirmar(await paso() === 'sensible', 'quedó en ' + await paso());
    });
    await caso(A, '7b. El resumen lleva a cada pregunta: tocar "Peso" regresa a esa pregunta con el foco en ella', async () => {
      afirmar(!(await b.ev(`[...document.querySelectorAll('.ficha dd.vacio')].some(d=>d.querySelector('button'))`)), 'un renglón sin contestar es botón');
      await b.clic('.ficha [data-ir="3"]'); await sleep(900);
      afirmar(await paso() === 'peso', 'quedó en ' + await paso());
      afirmar(await b.ev(`document.activeElement===document.querySelector('${hoja('peso')} h3')`), 'el foco no quedó en la pregunta');
      afirmar(await b.ev(`document.querySelector('${hoja('peso')} .sig').innerText.trim()`) === 'Listo, volver', 'el botón no dice "Listo, volver"');
      await b.clic(`${hoja('peso')} .sig`); await sleep(900);
      afirmar(await paso() === 'sensible' && (await st()).peso === 7.4, 'no regresó a la pregunta 5: ' + await paso());
      afirmar(await b.ev(`document.querySelector('${hoja('peso')} .sig').innerText.trim()`) === 'Siguiente', 'el botón no volvió a decir "Siguiente"');
    });
    await caso(A, '8. Necesidades: exige contestar "no le cae bien"', async () => {
      await b.clic(`${hoja('sensible')} .sig`); await sleep(300);
      afirmar(!(await b.ev(`document.querySelector('${hoja('sensible')} .r-e-sens').hidden`)), 'sin error');
      afirmar(await paso() === 'sensible', 'avanzó sin contestar');
    });
    await caso(A, '9. Preferencias, restricciones, objetivo y alimento actual se guardan', async () => {
      await b.clic(`${hoja('sensible')} [data-sens="pollo"]`);
      await b.clic(`${hoja('sensible')} .r-mas > summary`); await sleep(200);
      await b.clic(`${hoja('sensible')} [data-pref="cordero"]`);
      await b.clic(`${hoja('sensible')} [data-restr="sin-granos"]`);
      await b.clic(`${hoja('sensible')} [data-obj="crecer"]`);
      await b.escribir(`${hoja('sensible')} [name="alimento-actual"]`, 'La del criador');
      await b.ev(`document.querySelector('${hoja('sensible')} [name="alimento-actual"]').dispatchEvent(new Event('input',{bubbles:true}))`);
      const s = await st();
      afirmar(s.sensible.join() === 'pollo' && s.preferencia === 'cordero' && s.restricciones.join() === 'sin-granos' && s.objetivo === 'crecer' && s.alimentoActual === 'La del criador', JSON.stringify(s));
      await b.clic(`${hoja('sensible')} .sig`); await sleep(900);
      afirmar(await paso() === 'linea', 'quedó en ' + await paso());
    });
    await caso(A, '10. Resultado: línea de tiempo y caja con su alimento de cachorro', async () => {
      afirmar((await b.ev(`document.querySelector('${hoja('linea')}').textContent`)).includes('Pasa a comida de adulto'), 'la línea no marca el cambio a adulto');
      await b.clic(`${hoja('linea')} .sig`); await sleep(900);
      const t = await b.ev(`document.querySelector('${hoja('caja')}').textContent`);
      afirmar(t.includes('cachorro'), 'la caja no trae alimento de cachorro');
      afirmar(/pollo/i.test(t) && /veterinario/.test(t), 'no avisa que su alimento lleva pollo');
    });
    await caso(A, '10b. La caja dice con qué datos se calculó la porción; tocar uno lo corrige y regresa a la caja', async () => {
      const c = await b.ev(`document.querySelector('${hoja('caja')} .calculo').textContent.replace(/\s+/g,' ')`);
      afirmar(/7\.4 kg/.test(c) && /muy activo/.test(c) && /no cambian la porción/.test(c), c);
      await b.clic(`${hoja('caja')} .calculo [data-ir="4"]`); await sleep(900);
      afirmar(await paso() === 'actividad', 'no fue a la actividad: ' + await paso());
      await b.clic(`${hoja('actividad')} [data-act="alta"]`); await sleep(1300);
      afirmar(await paso() === 'caja', 'no regresó a la caja: ' + await paso());
    });
    await caso(A, '11. Plan: exige elegir uno; el resumen dice cada cuánto llega y se cobra', async () => {
      await b.clic(`${hoja('caja')} .sig`); await sleep(900);
      await b.clic(`${hoja('plan')} .pagar`); await sleep(300);
      afirmar(!(await b.ev(`document.querySelector('${hoja('plan')} .r-e-plan')?.hidden ?? true`)), 'sin error al no elegir plan');
      await b.clic(`${hoja('plan')} [data-plan="esencial"]`); await sleep(500);
      const t = await b.ev(`document.querySelector('${hoja('plan')} .r-resumen').textContent`);
      afirmar(/Una caja cada \d+ días/.test(t) && /por caja, al salir cada caja/.test(t) && t.includes('Hoy no se cobra'), t.slice(0, 200));
    });
    await caso(A, '12. Pasaporte y guardar el perfil en Mi PetLife', async () => {
      await b.clic(`${hoja('plan')} .sig`); await sleep(900);
      afirmar(await paso() === 'pasaporte', 'quedó en ' + await paso());
      await b.clic(`${hoja('pasaporte')} .r-guardar`); await sleep(700);
      const m = await b.ev(`JSON.parse(localStorage.getItem('petlife-mascotas')||'[]').find(x=>x.nombre==='Luna')`);
      afirmar(m && m.peso === 7.4 && m.sexo === 'hembra' && m.objetivo === 'crecer' && m.tam === 'pequeno', JSON.stringify(m));
    });
    await caso(A, '12b. Descargar el pasaporte genera un PNG de 1080 × 1350 con su nombre', async () => {
      await b.ev(`window.__descarga=null;HTMLAnchorElement.prototype.click=function(){if(this.download)window.__descarga={n:this.download,u:this.href}}`);
      await b.clic(`${hoja('pasaporte')} .descargar`);
      let d; for (let i = 0; i < 40 && !d; i++) { await sleep(250); d = await b.ev(`window.__descarga&&window.__descarga.n`); }
      afirmar(d === 'pasaporte-luna.png', 'archivo: ' + d);
      const tam = await b.ev(`new Promise(r=>{const i=new Image();i.onload=()=>r(i.width+'x'+i.height);i.src=window.__descarga.u})`);
      afirmar(tam === '1080x1350', 'tamaño ' + tam);
    });
    await caso(A, '13. Al recargar la página sigue donde iba', async () => {
      await b.ir(URL, 3000);
      afirmar(await paso() === 'pasaporte' && (await st()).nombre === 'Luna', JSON.stringify(await st()).slice(0, 120));
      afirmar((await b.ev(`document.querySelector('#arma-su-plan .ficha dl').textContent`)).includes('Hembra'), 'la ficha no se repintó');
    });
    await caso(A, '14. Editar: regresar a una etapa y cambiar el peso actualiza la porción', async () => {
      const g0 = await b.ev(`document.querySelector('#arma-su-plan').textContent.match(/(\\d+) g al día/)?.[1]`);
      await b.clic('#arma-su-plan .etapas li:nth-child(2) button'); await sleep(900);
      afirmar(['peso', 'actividad'].includes(await paso()), 'no regresó a Físico: ' + await paso());
      await b.ev(`document.querySelector('[data-paso="peso"] .f-peso').scrollIntoView()`);
      await valor(`${hoja('peso')} .f-peso`, '10'); await sleep(300);
      const g1 = await b.ev(`window.PetlifeNucleo.porcion(10, ${5}, 'alta')`);
      afirmar((await st()).peso === 10 && g1 > +g0, `peso ${(await st()).peso}, porción ${g0} → ${g1}`);
    });
    await caso(A, '15. Sin desborde horizontal', async () => {
      afirmar(await b.ev(`document.documentElement.scrollWidth <= innerWidth`), 'hay scroll horizontal');
    }, { prioridad: 'P2' });
    await caso('Técnico', `${A}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));
    if (W < 768) await b.shot('configurador-390');
    b.cerrar();
  }

  // Compatibilidad de la recomendación: perro adulto sensible a la res
  const b = await abrir({ url: URL });
  await caso('Configurador reglas', 'Adulto sensible a la res: no se le ofrece un alimento con res sin decirlo', async () => {
    const s = { nombre: 'Rocko', raza: 'Beagle', tam: 'mediano', nacimiento: mesAtras(30), peso: 12, actividad: 'media', sensible: ['res'], paso: 7, max: 9, iniciado: true };
    await b.ev(`localStorage.setItem('petlife-recorrido', ${JSON.stringify(JSON.stringify(s))})`); await b.ir(URL, 3000);
    const t = await b.ev(`document.querySelector('[data-paso="caja"]').textContent`);
    const lleva = await b.ev(`window.PETLIFE.fichas['instinct-adulto'].res`);
    const ofrece = t.includes('cordero');
    afirmar(!(ofrece && lleva === 'si' && !/lleva res/i.test(t)), 'Le ofrece Instinct adulto (cordero), que según su lista de ingredientes lleva res, y el aviso dice "Revisamos que su alimento no lleve res"');
  });
  await caso('Configurador reglas', 'Cachorro sensible a la res: su alimento no lleva res según su etiqueta', async () => {
    const s = { nombre: 'Max', raza: 'Beagle', tam: 'mediano', nacimiento: mesAtras(6), peso: 9, actividad: 'media', sensible: ['res'], paso: 7, max: 9, iniciado: true };
    await b.ev(`localStorage.setItem('petlife-recorrido', ${JSON.stringify(JSON.stringify(s))})`); await b.ir(URL, 3000);
    const t = await b.ev(`document.querySelector('[data-paso="caja"]').textContent`);
    afirmar(t.includes('cachorro') && await b.ev(`window.PETLIFE.fichas['instinct-cachorro'].res`) === 'no', t.slice(0, 160));
  });
  b.cerrar();
}
