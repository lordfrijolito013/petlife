// Asistente con modelo de lenguaje: el navegador nunca ve la clave. Netlify la lee de sus variables de entorno.
// Variables (Netlify → Site configuration → Environment variables):
//   ASISTENTE_API_KEY  clave de la API de Anthropic (Claude)          ← secreta, nunca en el código
//   ASISTENTE_MODELO   identificador del modelo, por ejemplo uno de https://docs.claude.com/en/docs/about-claude/models
// Sin esas dos variables responde 503 "asistente_no_configurado" y el sitio sigue con su asistente por reglas.
const SISTEMA = `Eres el asistente de PetLife, una suscripción de alimento y cuidado para perros en Hermosillo, Sonora (proyecto académico del TecNM).
Responde en español de México, en 2 a 5 frases, con tono amable y claro.
Reglas:
- Usa solo los productos, precios y planes que vienen en el mensaje. No inventes marcas, ingredientes, datos nutricionales, precios, existencias, promociones ni certificaciones.
- La porción que recibes es una estimación para planear compras; dilo así. No es una indicación veterinaria.
- No diagnostiques ni recetes. Ante síntomas, alergias, dietas especiales o dudas de salud, pide consultar a su veterinario; ante una urgencia, que acuda de inmediato.
- PetLife solo atiende perros y solo entrega en Hermosillo. Hoy no hay pasarela de pago: los pedidos se registran como pendientes y no se cobra nada.
- Si no sabes algo, dilo y sugiere escribir a lifepet242@gmail.com.`;

export default async (req) => {
  if (req.method !== 'POST') return new Response('Método no permitido', { status: 405 });
  const clave = process.env.ASISTENTE_API_KEY, modelo = process.env.ASISTENTE_MODELO;
  if (!clave || !modelo) return Response.json({ error: 'asistente_no_configurado' }, { status: 503 });
  let d; try { d = await req.json(); } catch { return Response.json({ error: 'json_invalido' }, { status: 400 }); }
  const pregunta = String(d.pregunta || '').slice(0, 300).trim();
  if (!pregunta) return Response.json({ error: 'sin_pregunta' }, { status: 400 });
  const corto = (x, n) => JSON.stringify(x ?? null).slice(0, n);
  const contexto = `Datos del perro (pueden faltar): ${corto(d.perro, 400)}\nPlanes: ${corto(d.planes, 300)}\nCatálogo: ${corto(d.catalogo, 2500)}`;
  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'content-type': 'application/json', 'x-api-key': clave, 'anthropic-version': '2023-06-01' },
    body: JSON.stringify({ model: modelo, max_tokens: 400, system: SISTEMA, messages: [{ role: 'user', content: `${contexto}\n\nPregunta: ${pregunta}` }] })
  }).catch(() => null);
  if (!r || !r.ok) return Response.json({ error: 'proveedor_no_disponible' }, { status: 502 });
  const j = await r.json();
  const respuesta = (j.content || []).filter(b => b.type === 'text').map(b => b.text).join('\n').trim();
  return Response.json({ respuesta });
};
export const config = { path: '/api/asistente' };
