import * as T from 'three/webgpu';

// One repeating hand-shaped asphalt texture, including irregular repairs and grit.
export function asphaltRoad() {
  const canvas = document.createElement('canvas');
  canvas.width = 2048;
  canvas.height = 512;
  const c = canvas.getContext('2d')!;
  let seed = 514;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  c.fillStyle = '#656160';
  c.fillRect(0, 0, 2048, 512);
  function patch(x: number, y: number, w: number, h: number, color: string) {
    c.fillStyle = color;
    c.beginPath();
    for (let i = 0; i < 18; i++) {
      const t = (i * Math.PI) / 9,
        r = 0.78 + rand() * 0.32;
      c.lineTo(x + Math.cos(t) * w * r, y + Math.sin(t) * h * r);
    }
    c.closePath();
    c.fill();
  }
  for (let i = 0; i < 48; i++) {
    const x = rand() * 2048,
      y = rand() * 512,
      w = rand() * 103 + 12,
      h = rand() * 40 + 10;
    const color = ['#555455', '#646465', '#49494a', '#595e60'][i % 4];
    for (const offset of [-2048, 0, 2048]) patch(x + offset, y, w, h, color);
  }
  for (let i = 0; i < 17; i++) {
    let x = rand() * 2048,
      y = rand() * 512;
    c.beginPath();
    c.moveTo(x, y);
    for (let j = 0; j < 13; j++) {
      x += rand() * 16;
      y += rand() * 23 - 11;
      c.lineTo(x, y);
    }
    c.strokeStyle = '#30343a';
    c.lineWidth = 1.7;
    c.stroke();
  }
  for (let x = 0; x < 2048; x += 4) {
    c.fillStyle = '#d4b189';
    for (const y of [0, 512]) {
      const edge = rand() * 9 + 12 + Math.cos(x * 0.04) * 6;
      c.fillRect(x, y ? 512 - edge : 0, 4, edge);
    }
  }
  for (let i = 0; i < 37000; i++) {
    c.fillStyle = i % 2 ? '#fff5ce24' : '#17151438';
    c.fillRect(rand() * 2048, rand() * 512, rand() * 3 + 1, rand() * 2 + 1);
  }
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.wrapS = T.RepeatWrapping;
  texture.repeat.x = 9;
  const road = new T.Mesh(
    new T.PlaneGeometry(180, 5),
    new T.MeshLambertMaterial({ map: texture }),
  );
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0, 11.4);
  road.receiveShadow = true;
  return road;
}
