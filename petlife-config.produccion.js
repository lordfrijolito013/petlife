/* Configuración pública de PetLife para PRODUCCIÓN. Solo la usa `node herramientas/empaquetar.mjs --produccion`, que la publica como petlife-config.js.
   El sitio local y las pruebas usan petlife-config.js (proyecto de prueba). Aquí NO va ninguna clave secreta.
   - supabaseUrl y supabaseAnonKey: los da Supabase en Project Settings → API. La clave "anon" es pública por diseño;
     lo que protege los datos son las políticas RLS de supabase/esquema.sql. NUNCA pongas aquí la clave "service_role".
   - Si se quedan vacías, el sitio funciona en "modo local": todo se guarda solo en el navegador de quien lo usa.
   - asistenteIA: ponlo en true solo cuando exista la función de Netlify con su clave en variables de entorno (ver LEEME.md).
   - heroGolden y heroModelo: solo los usa la portada 3D anterior (herramientas/portada3d-respaldo); la portada actual no los lee.
   - pagos: 'desarrollo' mientras no haya pasarela conectada. Ningún pedido se marca como pagado en este modo. */
window.PETLIFE_CONFIG = {
  supabaseUrl: 'https://xwdanvbtxykuzrhyhkfj.supabase.co',
  supabaseAnonKey: 'sb_publishable_-vt37p4hxxaZFSBEKMnF8A_d0OadceI',
  asistenteIA: false,
  heroGolden: 'media/golden.glb',
  heroModelo: '',
  pagos: 'desarrollo'
};
