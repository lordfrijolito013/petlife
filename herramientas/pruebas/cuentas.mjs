// Cuentas en Mi PetLife: crear cuenta, iniciar sesión con contraseña, enlace al correo y cerrar sesión.
// No hay un Supabase real: Chrome intercepta las llamadas a un Supabase de prueba en el mismo servidor (/sb) y responde
// como Supabase. Así se prueba la librería oficial (supabase-js) y la página, no una imitación de ellas.
import { abrir, caso, afirmar, sleep } from './lib.mjs';

const CLAVE_BUENA = 'perro-feliz-2026';
const b64 = o => Buffer.from(JSON.stringify(o)).toString('base64url');
const usuario = email => ({ id: 'u-prueba-1', aud: 'authenticated', role: 'authenticated', email, identities: [{ id: 'i-1', provider: 'email' }], created_at: new Date().toISOString() });
const sesion = email => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return { access_token: `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: 'u-prueba-1', email, exp, role: 'authenticated' })}.firma`, token_type: 'bearer', expires_in: 3600, expires_at: exp, refresh_token: 'r-prueba', user: usuario(email) };
};

export default async function (URL) {
  // ---------- Sin base conectada (como está publicado hoy) ----------
  {
    const b = await abrir({ url: URL + 'mi-petlife.html' });
    const txt = s => b.ev(`(document.querySelector(${JSON.stringify(s)})||{}).textContent||''`);
    const visible = s => b.ev(`(()=>{const e=document.querySelector(${JSON.stringify(s)});return !!e&&!e.hidden})()`);
    const enviar = async () => { await b.clic('.mp-entrar .btn'); await b.quieto(`document.querySelector('.mp-sesion').textContent`); };
    await caso('Cuentas', 'Sin sesión el panel va primero: barra compacta y el resumen se ve sin desplazarse', async () => {
      afirmar(!(await b.ev(`!!document.querySelector('.mp-entrar')`)), 'el formulario abierto empuja el panel');
      const top = await b.ev(`Math.round(document.querySelector('#resumen h2').getBoundingClientRect().top)`);
      afirmar(top < 520, 'el resumen empieza en y=' + top);
      afirmar(await b.ev(`!!document.querySelector('.mp-sesion [data-acceso="crear"]') && !!document.querySelector('.mp-sesion [data-acceso="entrar"]')`), 'no están los botones de cuenta');
      return 'resumen en y=' + top;
    });
    await caso('Cuentas', '"Crear cuenta" abre el formulario y "Ahora no" lo cierra y devuelve el foco', async () => {
      await b.clic('.mp-sesion [data-acceso="crear"]');
      afirmar(await b.ev(`document.activeElement.name==='correo'`), 'el foco no pasó al correo');
      await b.clic('.mp-entrar [data-acceso="cerrar"]');
      afirmar(await b.ev(`!document.querySelector('.mp-entrar') && document.activeElement.dataset.acceso==='crear'`), 'no se cerró o el foco se perdió');
      await b.clic('.mp-sesion [data-acceso="crear"]');
    });
    await caso('Cuentas', 'Modo local: ofrece crear cuenta y dice que la cuenta vive en este navegador', async () => {
      afirmar(await b.ev(`!!document.querySelector('.mp-entrar[data-modo="crear"]')`), 'no hay formulario de crear cuenta');
      afirmar(/este navegador/.test(await txt('.mp-modo')) && /solo en este navegador/.test(await txt('.mp-entrar')), await txt('.mp-modo'));
      afirmar(!(await b.ev(`!!document.querySelector('.mp-entrar [data-acceso="enlace"]')`)), 'ofrece enlace al correo, que sin base no se puede mandar');
    });
    await caso('Cuentas', 'Modo local: crear cuenta pide correo válido, 8 caracteres y aceptar el aviso', async () => {
      await b.escribir('.mp-entrar [name=correo]', 'ana@correo'); await b.escribir('.mp-entrar [name=clave]', 'perro-feliz-2026'); await enviar();
      afirmar(/correo válido/.test(await txt('.mp-entrar .r-error')), 'correo: ' + await txt('.mp-entrar .r-error'));
      await b.escribir('.mp-entrar [name=correo]', 'Ana@Correo.mx'); await b.escribir('.mp-entrar [name=clave]', 'corta'); await enviar();
      afirmar(/8 caracteres/.test(await txt('.mp-entrar .r-error')), 'clave: ' + await txt('.mp-entrar .r-error'));
      await b.escribir('.mp-entrar [name=clave]', CLAVE_BUENA); await enviar();
      afirmar(/aviso de privacidad/.test(await txt('.mp-entrar .r-error')), 'aviso: ' + await txt('.mp-entrar .r-error'));
    });
    await caso('Cuentas', 'Modo local: con datos correctos crea la cuenta e inicia sesión', async () => {
      await b.clic('.mp-entrar [name=privacidad]'); await enviar();
      afirmar(/ana@correo\.mx/.test(await txt('.mp-sesion')) && await visible('.mp-salir'), 'sin sesión: ' + (await txt('.mp-sesion')).slice(0, 120));
    });
    await caso('Cuentas', 'Modo local: la contraseña no se guarda en texto', async () => {
      const cs = await b.ev(`localStorage.getItem('petlife-cuentas')`);
      afirmar(cs && !cs.includes(CLAVE_BUENA) && /"hash":"[0-9a-f]{64}"/.test(cs), 'se guardó así: ' + String(cs).slice(0, 120));
    });
    await caso('Cuentas', 'Modo local: la sesión sigue al recargar y aparece en el pago', async () => {
      await b.ir(URL + 'mi-petlife.html', 800);
      afirmar(/ana@correo\.mx/.test(await txt('.mp-sesion')), 'se perdió la sesión al recargar');
      await b.ev(`localStorage.setItem('petlife-carrito', JSON.stringify([{tipo:'producto',id:'prueba',nombre:'Producto de prueba',precio:100,cantidad:1}]))`);
      await b.ir(URL + 'index.html', 1500);
      await b.ev(`document.querySelector('.cart').click()`); await sleep(600);
      await b.ev(`document.querySelector('.c-pagar').click()`); await sleep(800);
      const aviso = await b.ev(`document.querySelector('.p-cuenta').textContent`);
      afirmar(/tu cuenta \(ana@correo\.mx\)/.test(aviso), 'aviso en el pago: ' + aviso);
      afirmar(await b.ev(`document.querySelector('#pago [name=correo], .f-pago [name=correo]').value`) === 'ana@correo.mx', 'no rellenó el correo');
    });
    await caso('Cuentas', 'Modo local: cerrar sesión, contraseña equivocada y volver a entrar', async () => {
      await b.ir(URL + 'mi-petlife.html', 800);
      await b.clic('.mp-salir'); await b.quieto(`document.querySelector('.mp-sesion').textContent`);
      afirmar(await b.ev(`!!document.querySelector('.mp-sesion [data-acceso="entrar"]')`), 'no volvieron los botones de cuenta al salir');
      await b.clic('.mp-sesion [data-acceso="entrar"]');
      await b.escribir('.mp-entrar [name=correo]', 'ana@correo.mx'); await b.escribir('.mp-entrar [name=clave]', 'otra-clave-123'); await enviar();
      afirmar(/no coinciden/.test(await txt('.mp-entrar .r-error')), 'clave equivocada: ' + await txt('.mp-entrar .r-error'));
      await b.escribir('.mp-entrar [name=clave]', CLAVE_BUENA); await enviar();
      afirmar(/ana@correo\.mx/.test(await txt('.mp-sesion')), 'no entró con la clave correcta');
    });
    await caso('Cuentas', 'Modo local: no deja crear dos cuentas con el mismo correo', async () => {
      await b.clic('.mp-salir'); await b.quieto(`document.querySelector('.mp-sesion').textContent`);
      await b.clic('.mp-sesion [data-acceso="crear"]');
      await b.escribir('.mp-entrar [name=correo]', 'ANA@correo.mx'); await b.escribir('.mp-entrar [name=clave]', 'perro-nuevo-99'); await b.clic('.mp-entrar [name=privacidad]'); await enviar();
      afirmar(/Ya hay una cuenta/.test(await txt('.mp-entrar .r-error')), 'duplicado: ' + await txt('.mp-entrar .r-error'));
    });
    await caso('Cuentas', 'Modo local: "Borrar mis datos" también borra las cuentas de este navegador', async () => {
      await b.ir(URL + 'mi-petlife.html#cuenta', 800);
      await b.clic('.mp-borrar-b'); await b.clic('.mp-borrar-si');
      afirmar(await b.ev(`!localStorage.getItem('petlife-cuentas') && !localStorage.getItem('petlife-sesion')`), 'quedaron cuentas guardadas');
    });
    b.cerrar();
  }

  for (const W of [1440, 390]) {
    const A = W < 768 ? ' (celular)' : '';
    const b = await abrir({ W, H: W < 768 ? 844 : 900, supabase: true });
    const llamadas = [], retenidas = []; let soltar = false;
    // supabase-js se retiene hasta que la prueba lo suelte: así se reproduce una conexión lenta
    await b.send('Fetch.enable', { patterns: [{ urlPattern: '*petlife-config.js*' }, { urlPattern: `${URL}sb/*` }, { urlPattern: '*vendor/supabase-js*' }] });
    b.on('Fetch.requestPaused', async p => {
      const { url, method, postData } = p.request;
      if (url.includes('vendor/supabase-js')) return soltar ? b.send('Fetch.continueRequest', { requestId: p.requestId }) : retenidas.push(p.requestId);
      const responde = (code, body, tipo = 'application/json') => b.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: code,
        responseHeaders: [{ name: 'Content-Type', value: tipo }], body: Buffer.from(typeof body === 'string' ? body : JSON.stringify(body)).toString('base64') });
      if (url.includes('petlife-config.js')) return responde(200, `window.PETLIFE_CONFIG={supabaseUrl:'${URL}sb',supabaseAnonKey:'anon-de-prueba',asistenteIA:false,pagos:'desarrollo'};`, 'text/javascript');
      const ruta = url.slice((URL + 'sb').length), datos = postData ? JSON.parse(postData) : {};
      llamadas.push(method + ' ' + ruta.split('?')[0] + (ruta.includes('grant_type') ? '?' + ruta.split('?')[1] : ''));
      if (ruta.startsWith('/auth/v1/signup')) {
        if (datos.password === 'debil123') return responde(422, { code: 'weak_password', error_code: 'weak_password', msg: 'Password should be stronger' });
        if (datos.email === 'ya@prueba.mx') return responde(200, { ...usuario(datos.email), identities: [] });
        return responde(200, usuario(datos.email)); // sin sesión: el proyecto pide confirmar el correo
      }
      if (ruta.startsWith('/auth/v1/token') && datos.password === 'sin-respuesta-1') return; // Supabase no contesta nunca
      if (ruta.startsWith('/auth/v1/token')) return datos.password === CLAVE_BUENA ? responde(200, sesion(datos.email))
        : responde(400, { code: 'invalid_credentials', error_code: 'invalid_credentials', msg: 'Invalid login credentials' });
      if (ruta.startsWith('/auth/v1/otp')) return responde(200, {});
      if (ruta.startsWith('/auth/v1/user')) return responde(200, usuario('ana@prueba.mx'));
      if (ruta.startsWith('/auth/v1/logout')) return b.send('Fetch.fulfillRequest', { requestId: p.requestId, responseCode: 204, responseHeaders: [] });
      return responde(method === 'GET' ? 200 : 201, '[]'); // tablas: vacías
    });
    await b.ir(URL + 'mi-petlife.html', 1000);
    const form = () => b.ev(`!!document.querySelector('.mp-entrar')`);
    const botones = () => b.ev(`!!document.querySelector('.mp-sesion [data-acceso="crear"]')`);
    for (let i = 0; i < 40 && !(await botones()); i++) await sleep(250);
    if (await botones()) await b.clic('.mp-sesion [data-acceso="crear"]');
    const enviar = async () => { await b.clic('.mp-entrar .btn'); for (let i = 0; i < 40; i++) { await sleep(250); if (await b.ev(`!document.querySelector('.mp-entrar .btn')||!document.querySelector('.mp-entrar .btn').disabled`)) break; } };
    const msg = () => b.ev(`(()=>{const e=document.querySelector('.mp-entrar .r-error'),o=document.querySelector('.mp-entrar .mp-ok');return {err:e&&!e.hidden?e.textContent:'',ok:o&&!o.hidden?o.textContent:''}})()`);
    const escribe = async (n, v) => b.escribir(`.mp-entrar [name=${n}]`, v);

    await caso('Cuentas' + A, 'Con conexión lenta, lo que escribió no se borra cuando termina de cargar Supabase', async () => {
      afirmar(await form(), 'el formulario no aparece mientras carga Supabase');
      await escribe('correo', 'lenta@prueba.mx'); await b.clic('.mp-entrar [name=privacidad]');
      soltar = true; for (const id of retenidas) await b.send('Fetch.continueRequest', { requestId: id });
      // Se espera a que supabase-js termine de cargar y la página reciba el estado de la sesión
      let listo = false; for (let i = 0; i < 160 && !listo; i++) { await sleep(250); listo = await b.ev(`!!window.PetlifeNucleo && window.PetlifeNucleo.sb().then(c=>!!c)`); }
      await sleep(1500);
      const r = await b.ev(`({c:document.querySelector('.mp-entrar [name=correo]').value,p:document.querySelector('.mp-entrar [name=privacidad]').checked})`);
      afirmar(listo && r.c === 'lenta@prueba.mx' && r.p, 'se borró lo escrito: ' + JSON.stringify(r));
      await b.clic('.mp-entrar [name=privacidad]'); await escribe('correo', '');
    });
    await caso('Cuentas' + A, 'Con base conectada aparece "Crear cuenta" con correo, contraseña y aviso de privacidad', async () => {
      afirmar(await form(), 'no apareció el formulario');
      const r = await b.ev(`({modo:document.querySelector('[data-acceso="crear"]').getAttribute('aria-pressed'),clave:document.querySelector('.mp-entrar [name=clave]')?.type,auto:document.querySelector('.mp-entrar [name=clave]')?.autocomplete,priv:!!document.querySelector('.mp-entrar [name=privacidad]'),t:document.querySelector('.mp-acc-t').textContent})`);
      afirmar(r.modo === 'true' && r.clave === 'password' && r.auto === 'new-password' && r.priv && r.t === 'Crea tu cuenta', JSON.stringify(r));
      if (W === 390) await b.shot('cuenta-crear-390'); else await b.shot('cuenta-crear-1440');
    });
    await caso('Cuentas' + A, 'Crear cuenta valida correo, 8 caracteres y aviso antes de llamar a Supabase', async () => {
      const antes = llamadas.length;
      await enviar(); afirmar(/correo válido/.test((await msg()).err), 'vacío: ' + JSON.stringify(await msg()));
      await escribe('correo', 'ana-sin-arroba'); await enviar(); afirmar(/correo válido/.test((await msg()).err), 'correo malo aceptado');
      await escribe('correo', 'ana@prueba.mx'); await escribe('clave', 'corta12'); await enviar();
      afirmar(/al menos 8/.test((await msg()).err), 'contraseña de 7 aceptada: ' + JSON.stringify(await msg()));
      afirmar((await b.ev(`document.querySelector('.mp-entrar [name=clave]').getAttribute('aria-invalid')`)) === 'true', 'sin aria-invalid');
      await escribe('clave', CLAVE_BUENA); await enviar(); afirmar(/aviso de privacidad/.test((await msg()).err), 'sin aceptar el aviso');
      afirmar(llamadas.length === antes, 'llamó a Supabase con datos inválidos: ' + llamadas.slice(antes));
    });
    await caso('Cuentas' + A, 'Crear cuenta: Supabase recibe el registro y la página pide confirmar el correo', async () => {
      await b.clic('.mp-entrar [name=privacidad]'); await enviar();
      afirmar(llamadas.includes('POST /auth/v1/signup'), 'no llamó a signup: ' + llamadas);
      const m = await msg(); afirmar(/confirmar tu cuenta/.test(m.ok) && m.ok.includes('ana@prueba.mx'), JSON.stringify(m));
      afirmar(!(await b.ev(`document.querySelector('.mp-entrar [name=clave]').value`)), 'la contraseña se quedó escrita');
    });
    await caso('Cuentas' + A, 'Crear cuenta con un correo ya registrado o una contraseña débil da un mensaje claro', async () => {
      await escribe('correo', 'ya@prueba.mx'); await escribe('clave', CLAVE_BUENA); await enviar();
      afirmar(/Ya hay una cuenta/.test((await msg()).err), 'existente: ' + JSON.stringify(await msg()));
      await escribe('correo', 'beto@prueba.mx'); await escribe('clave', 'debil123'); await enviar();
      afirmar(/fácil de adivinar/.test((await msg()).err), 'débil: ' + JSON.stringify(await msg()));
    });
    if (W === 1440) await caso('Cuentas' + A, 'Si Supabase no contesta al iniciar sesión, a los 20 s lo dice y el botón vuelve a funcionar', async () => {
      await b.clic('[data-acceso="entrar"]'); await sleep(200);
      await escribe('correo', 'ana@prueba.mx'); await escribe('clave', 'sin-respuesta-1');
      await b.clic('.mp-entrar .btn'); await sleep(21500);
      const r = await b.ev(`({err:document.querySelector('.mp-entrar .r-error')?.textContent||'',dis:document.querySelector('.mp-entrar .btn').disabled})`);
      afirmar(/tardó demasiado/.test(r.err) && !r.dis, JSON.stringify(r));
    }, { prioridad: 'P2' });
    await caso('Cuentas' + A, 'Iniciar sesión: conserva el correo, rechaza la contraseña equivocada y entra con la correcta', async () => {
      await escribe('correo', 'ana@prueba.mx');
      await b.clic('[data-acceso="entrar"]'); await sleep(200);
      const r = await b.ev(`({c:document.querySelector('.mp-entrar [name=correo]').value,a:document.querySelector('.mp-entrar [name=clave]').autocomplete,priv:!!document.querySelector('.mp-entrar [name=privacidad]'),foco:document.activeElement.name})`);
      afirmar(r.c === 'ana@prueba.mx' && r.a === 'current-password' && !r.priv && r.foco === 'correo', JSON.stringify(r));
      await escribe('clave', 'equivocada'); await enviar();
      afirmar(/no coinciden/.test((await msg()).err), 'equivocada: ' + JSON.stringify(await msg()));
      await escribe('clave', CLAVE_BUENA); await b.clic('.mp-entrar .btn');
      let ses = ''; for (let i = 0; i < 40 && !ses; i++) { await sleep(250); ses = await b.ev(`document.querySelector('.mp-sesion').textContent.includes('Cerrar sesión')?document.querySelector('.mp-sesion').textContent:''`); }
      afirmar(ses.includes('ana@prueba.mx'), 'no quedó la sesión: ' + await b.ev(`document.querySelector('.mp-sesion').textContent.slice(0,120)`));
      afirmar(/Sesión iniciada/.test(await b.ev(`document.querySelector('.mp-modo').textContent`)), 'el aviso no cambió');
      afirmar(llamadas.includes('POST /auth/v1/token?grant_type=password'), llamadas.join(', '));
    });
    await caso('Cuentas' + A, 'La sesión sigue al recargar y "Cerrar sesión" regresa al formulario', async () => {
      await b.ir(URL + 'mi-petlife.html', 1000);
      let ses = false; for (let i = 0; i < 160 && !ses; i++) { await sleep(250); ses = await b.ev(`!!document.querySelector('.mp-salir')`); }
      afirmar(ses, 'se perdió la sesión al recargar');
      await b.clic('.mp-salir');
      let f = false; for (let i = 0; i < 40 && !f; i++) { await sleep(250); f = await botones(); }
      afirmar(f && llamadas.includes('POST /auth/v1/logout'), 'no cerró sesión: ' + llamadas.slice(-3));
    });
    await caso('Cuentas' + A, 'Entrar con un enlace al correo (sirve si olvidó su contraseña)', async () => {
      await b.clic('.mp-sesion [data-acceso="entrar"]'); await sleep(200);
      await b.clic('[data-acceso="enlace"]'); await sleep(200);
      afirmar(!(await b.ev(`!!document.querySelector('.mp-entrar [name=clave]')`)), 'pide contraseña en el modo enlace');
      await escribe('correo', 'ana@prueba.mx'); await enviar();
      afirmar(llamadas.includes('POST /auth/v1/otp') && /Te enviamos un enlace/.test((await msg()).ok), JSON.stringify(await msg()));
    });
    await caso('Cuentas' + A, 'El formulario cabe en la pantalla', async () => {
      const r = await b.ev(`(()=>{const q=document.querySelector('.mp-entrar').getBoundingClientRect();return {der:Math.round(q.right),sw:document.documentElement.scrollWidth}})()`);
      afirmar(r.der <= W && r.sw <= W, JSON.stringify(r));
    }, { prioridad: 'P2' });
    await caso('Técnico', `Cuentas${A}: sin errores de consola`, () => afirmar(!b.errores.length, b.errores.join(' | ')));
    b.cerrar();
  }
}
