// Simulación (no es Supabase): aplica las reglas de comodines documentadas en supabase.com/docs/guides/auth/redirect-urls
// "*" = cualquier secuencia sin separadores, "**" = cualquier secuencia, "?" = un carácter sin separador; separadores: "." y "/".
// Uso: node herramientas/auditoria/preparacion-produccion/redirect-urls.mjs   (sale con error si algún caso no da lo esperado)
// shortcut: no cubre rangos [..] ni {a,b}; si la lista los usa, ampliar el traductor.
const aRegex = p => new RegExp('^' + p.replace(/[.+^${}()|[\]\\]/g, '\\$&').replace(/\*\*|\*|\?/g, m => ({ '**': '.*', '*': '[^./]*', '?': '[^./]' }[m])) + '$');
const coincide = (lista, url) => lista.some(p => aRegex(p).test(url));

const SITIO = 'clever-figolla-deaa6d', FINAL = 'petl1f3'; // FINAL: dominio decidido por el equipo el 8/12/2026
const RECOMENDADA = [FINAL, SITIO].flatMap(s => [`https://${s}.netlify.app/**`, `https://*--${s}.netlify.app/**`]);
const DOCS = [`https://**--${SITIO}.netlify.app/**`]; // forma del ejemplo de la documentación

const casos = [
  // [url, ¿debe aceptarse?]
  [`https://${SITIO}.netlify.app/mi-petlife.html`, true],
  [`https://${SITIO}.netlify.app/mi-petlife`, true],
  [`https://${SITIO}.netlify.app/`, true],
  [`https://${SITIO}.netlify.app/mi-petlife.html?desde=correo`, true],
  [`https://6b184bb38f57cb1da24e2d5c--${SITIO}.netlify.app/mi-petlife.html`, true], // vista previa de un despliegue
  [`https://deploy-preview-12--${SITIO}.netlify.app/mi-petlife.html`, true],
  [`https://main--${SITIO}.netlify.app/mi-petlife.html`, true],
  [`https://${FINAL}.netlify.app/mi-petlife.html`, true],
  [`https://${FINAL}.netlify.app/mi-petlife`, true],
  [`https://69a1b2c3d4e5f6a7b8c9d0e1--${FINAL}.netlify.app/mi-petlife.html`, true],
  [`https://evil.example/x--${FINAL}.netlify.app/`, false],
  [`https://${FINAL}.netlify.app.evil.example/`, false],
  [`https://${SITIO}.netlify.app.evil.example/`, false],
  [`https://evil.example/x--${SITIO}.netlify.app/`, false],
  [`https://otro-sitio.netlify.app/mi-petlife.html`, false],
  [`https://petlify.netlify.app/mi-petlife.html`, false],
  [`http://${SITIO}.netlify.app/mi-petlife.html`, false],
];

let mal = 0;
console.log('| URL | Recomendada | Forma de la documentación (**--) | Esperado |\n|---|---|---|---|');
for (const [url, esperado] of casos) {
  const r = coincide(RECOMENDADA, url), d = coincide(DOCS, url);
  if (r !== esperado) mal++;
  console.log(`| ${url} | ${r ? 'acepta' : 'rechaza'} | ${d ? 'acepta' : 'rechaza'} | ${esperado ? 'aceptar' : 'rechazar'} |`);
}
console.log(mal ? `\n${mal} caso(s) no dan lo esperado` : '\nLa lista recomendada da lo esperado en todos los casos.');
process.exitCode = mal ? 1 : 0;
