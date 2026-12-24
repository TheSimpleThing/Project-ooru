import '@fontsource/noto-sans-tamil/700.css';

// Tile order is part of the UV layout in build_bus_stand.py.
const routes = [
  'நாமக்கல்', 'திருச்சி', 'காட்டுப்புத்தூர்', 'கரூர்', 'வாங்கல்',
  'வேலூர்', 'சேலம்', 'நாமக்கல்', 'கரூர்', 'திருச்சி',
];
const shops = [
  'மலர் நிலையம்', 'பழக்கடை', 'ஓட்டல் காவேரி', 'கழிப்பறை', 'ஓய்விடம்',
  'தேநீர்', 'சரண் மொபைல்ஸ்', 'குளிர்பானம்', 'மிட்டாய் கடை', 'புத்தக நிலையம்',
  'மோகனூர்', 'நாமக்கல்', 'கரூர்', 'சேலம்',
];
const colors = ['#aa4037', '#217168', '#943957', '#20538b'];
const font = '700 96px "Noto Sans Tamil"';
const canvas = document.querySelector('canvas')!;
const status = document.querySelector('#status')!;

async function generate() {
  for (const sample of ['மோகனூர்', '0123456789']) {
    if (!(await document.fonts.load(font, sample)).length) throw Error('Missing font for ' + sample);
  }
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) throw Error('Canvas 2D unavailable');
  ctx.font = font;
  // Measure the shaped line, including marks above and below the baseline.
  function line(text: string, x: number, y: number, width: number, color: string) {
    const c = ctx!;
    c.fillStyle = color;
    c.fillRect(x, y, width, 128);
    const m = c.measureText(text);
    const w = m.actualBoundingBoxLeft + m.actualBoundingBoxRight;
    const h = m.actualBoundingBoxAscent + m.actualBoundingBoxDescent;
    if (!(w > 0 && h > 0)) throw Error('Invalid text bounds for ' + text);
    const scale = Math.min((width - 36) / w, 94 / h, 1.1);
    c.save();
    c.translate(x + width / 2, y + 64);
    c.scale(scale, scale);
    c.fillStyle = '#fff7de';
    c.fillText(text, m.actualBoundingBoxLeft - w / 2, m.actualBoundingBoxAscent - h / 2);
    c.restore();
  }
  line('மோகனூர் பேரூராட்சி', 0, 0, 2048, '#144d86');
  line('பெருந்தலைவர் காமராஜர் பேருந்து நிலையம்', 0, 128, 2048, '#144d86');
  const tiles = [...routes.map((name, i) => (i + 1) + '   ' + name), ...shops];
  if (tiles.length !== 24) throw Error('Expected 24 small signs');
  tiles.forEach((name, i) => line(name, i % 4 * 512, 256 + Math.floor(i / 4) * 128,
    512, i < routes.length ? '#25384b' : colors[(i - routes.length) % colors.length]));

  canvas.toBlob(blob => {
    if (!blob) {
      status.textContent = 'PNG export failed';
      return;
    }
    const link = document.querySelector('a')!;
    link.href = URL.createObjectURL(blob);
    link.hidden = false;
    status.textContent = '25 signs · 2048 × 1024 · ' + Math.round(blob.size / 1024) + ' KiB';
  }, 'image/png');
}
generate().catch(error => { status.textContent = String(error); });
