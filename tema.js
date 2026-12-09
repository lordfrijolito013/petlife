/* Modo oscuro: el tema nuevo crece en círculo desde el botón (View Transitions) y se recuerda la elección. */
(() => {
  const raiz = document.documentElement, CLAVE = 'petlife-tema';
  const sistema = matchMedia('(prefers-color-scheme: dark)');
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const botones = document.querySelectorAll('.tema'); // barra y menú del celular
  const meta = document.querySelector('meta[name="theme-color"]');
  const guardado = () => { try { return localStorage.getItem(CLAVE); } catch (e) { return null; } };

  function aplicar(t) {
    raiz.dataset.tema = t;
    botones.forEach(b => b.setAttribute('aria-pressed', String(t === 'oscuro')));
    meta?.setAttribute('content', t === 'oscuro' ? '#1A211D' : '#F4EFE6');
  }
  aplicar(raiz.dataset.tema || (sistema.matches ? 'oscuro' : 'claro'));

  let actual = null;
  function cambiar(t, x = innerWidth - 40, y = 40) {
    if (t === raiz.dataset.tema) return;
    if (!document.startViewTransition) { aplicar(t); return; }
    actual?.skipTransition(); // un segundo toque no espera al primero
    const circulo = !reduce.matches; // con "reducir movimiento" queda un fundido corto
    raiz.classList.toggle('vt-circulo', circulo);
    const vt = actual = document.startViewTransition(() => aplicar(t));
    if (circulo) vt.ready.then(() => {
      const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      raiz.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 560, easing: 'cubic-bezier(.2,.8,.2,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
    vt.finished.finally(() => { if (actual === vt) { actual = null; raiz.classList.remove('vt-circulo'); } });
  }

  botones.forEach(btn => btn.addEventListener('click', () => {
    const t = raiz.dataset.tema === 'oscuro' ? 'claro' : 'oscuro';
    try { localStorage.setItem(CLAVE, t); } catch (e) {}
    const r = btn.getBoundingClientRect();
    cambiar(t, r.left + r.width / 2, r.top + r.height / 2);
  }));
  // Sin elección guardada, sigue al sistema
  sistema.addEventListener('change', e => { if (!guardado()) cambiar(e.matches ? 'oscuro' : 'claro'); });
})();
