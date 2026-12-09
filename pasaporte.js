/* Pasaporte descargable de PetLife: dibuja una imagen de 1080 × 1350 y la descarga.
   Recibe los datos ya armados (los arma recorrido.js), así que aquí solo hay dibujo.
   datos: { nombre, linea, datos: [[etiqueta, valor] × 4], proximos: [{ fecha, t }], sello, archivo } */
(function () {
  const cargarImg = src => new Promise((ok, mal) => { const i = new Image(); i.onload = () => ok(i); i.onerror = mal; i.src = src; });
  function rr(g, x0, y0, w, h, r) { g.beginPath(); g.moveTo(x0 + r, y0); g.arcTo(x0 + w, y0, x0 + w, y0 + h, r); g.arcTo(x0 + w, y0 + h, x0, y0 + h, r); g.arcTo(x0, y0 + h, x0, y0, r); g.arcTo(x0, y0, x0 + w, y0, r); g.closePath(); }

  async function descargar(p) {
    try { await Promise.all(['400 60px Newsreader', '400 30px "Atkinson Hyperlegible Next"', '700 30px "Atkinson Hyperlegible Next"', '500 22px "Atkinson Hyperlegible Mono"'].map(f => document.fonts.load(f))); } catch (e) {}
    const W = 1080, H = 1350, cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    const g = cv.getContext('2d');
    const serif = '"Newsreader", Georgia, serif', sans = '"Atkinson Hyperlegible Next", system-ui, sans-serif', mono = '"Atkinson Hyperlegible Mono", monospace';
    g.fillStyle = '#F4EFE6'; g.fillRect(0, 0, W, H);
    g.fillStyle = '#FFFFFF'; rr(g, 60, 60, W - 120, H - 120, 48); g.fill();
    const [logo, max] = await Promise.all([cargarImg('media/logo.svg'), cargarImg('media/max.svg')]);
    g.drawImage(logo, 120, 120, 300, 300 * 147 / 646);
    g.font = `500 22px ${mono}`; g.fillStyle = '#5A5A52'; g.textAlign = 'right'; g.fillText('PASAPORTE', W - 120, 150); g.textAlign = 'left';
    g.fillStyle = '#F4EFE6'; rr(g, 120, 240, 280, 280, 36); g.fill();
    g.drawImage(max, 135, 290, 250, 250 * 96 / 129);
    g.fillStyle = '#252724'; g.font = `400 86px ${serif}`; g.fillText(p.nombre, 440, 360, W - 560);
    g.fillStyle = '#5A5A52'; g.font = `400 32px ${sans}`; g.fillText(p.linea, 440, 412, W - 560);
    p.datos.forEach(([k, val], i) => {
      const cx = 120 + (i % 2) * 430, cy = 610 + Math.floor(i / 2) * 120;
      g.font = `500 22px ${mono}`; g.fillStyle = '#5A5A52'; g.fillText(k, cx, cy);
      g.font = `400 38px ${sans}`; g.fillStyle = '#252724'; g.fillText(val, cx, cy + 50);
    });
    g.font = `500 22px ${mono}`; g.fillStyle = '#5A5A52'; g.fillText('LO QUE VIENE', 120, 900);
    p.proximos.forEach((e, i) => {
      const y = 960 + i * 72;
      g.strokeStyle = '#DCD2C2'; g.lineWidth = 2; g.beginPath(); g.moveTo(120, y - 40); g.lineTo(W - 120, y - 40); g.stroke();
      g.font = `500 24px ${mono}`; g.fillStyle = '#5A5A52'; g.fillText(e.fecha, 120, y);
      g.font = `400 32px ${sans}`; g.fillStyle = '#252724'; g.fillText(e.t, 360, y, W - 480);
    });
    g.save(); g.translate(W - 230, 560); g.rotate(-0.21);
    g.strokeStyle = '#D98561'; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 92, 0, Math.PI * 2); g.stroke();
    g.fillStyle = '#D98561'; g.textAlign = 'center'; g.font = `700 20px ${mono}`;
    ['PETLIFE', 'HERMOSILLO', p.sello].forEach((t, i) => g.fillText(t, 0, -18 + i * 28));
    g.restore();
    g.font = `400 26px ${sans}`; g.fillStyle = '#5A5A52'; g.fillText('La app recomienda; tu veterinario decide.', 120, H - 120);
    const a = document.createElement('a');
    a.download = p.archivo;
    a.href = cv.toDataURL('image/png'); a.click();
  }
  window.PetlifePasaporte = { descargar };
})();
