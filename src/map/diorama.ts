import * as T from 'three/webgpu';
import { worldHour } from './world_clock';

export const palette = {
  plaster: '#fae8c7',
  mango: '#e4ad77',
  jade: '#347780',
  clay: '#b45d3e',
  rose: '#dc9587',
  mint: '#a7cbb2',
  blue: '#699da4',
  shadow: '#364951',
};

// The Blender sources carry the final palette and surface finishes.
export function finishModel(model: T.Group) {
  model.traverse((obj) => {
    if (!(obj instanceof T.Mesh) || obj.material.visible === false) return;
    obj.castShadow = true;
    obj.receiveShadow = true;
  });
}

export function daylight(scene: T.Scene, house: boolean, sun = new T.DirectionalLight()) {
  const sky = new T.HemisphereLight();
  const horizon = new T.Color();
  scene.background = horizon;
  scene.add(sun, sun.target, sky);
  const lamps: T.PointLight[] = [];
  if (house) {
    sun.castShadow = true;
    Object.assign(sun.shadow.camera, {
      left: -18, right: 18, top: 18, bottom: -18, near: 0.1, far: 75,
    });
    sun.shadow.camera.updateProjectionMatrix();
    sun.shadow.mapSize.set(1536, 1536);
    sun.shadow.normalBias = 0.022;
    sun.shadow.bias = -0.00018;
    sun.shadow.radius = 4.5;
    const entry = new T.PointLight(0xffc47a, 0, 6);
    entry.position.set(2.1, 2.45, 8.91);
    lamps.push(entry);
    scene.add(entry);
    for (const x of [-0.64, 3.72]) {
      const lamp = new T.PointLight(0xffac50, 0, 5.8);
      lamp.position.set(x, 2.14, 5.55);
      lamps.push(lamp);
      scene.add(lamp);
    }
  }
  const amber = new T.Color(0xffa25b);
  const moon = new T.Color(0x9bbbea);
  const nightSky = new T.Color(0x819dd2);
  const nightGround = new T.Color(0x49466c);
  const nightHorizon = new T.Color(0x152342);
  const radius = Math.max(36, sun.position.length());
  function setTime(hour: number, streetX = 0) {
    const angle = (hour - 6) * Math.PI / 12;
    const elevation = Math.sin(angle);
    const day = T.MathUtils.smoothstep(elevation, -0.24, 0.23);
    const dusk = 1 - T.MathUtils.smoothstep(Math.abs(elevation), 0, 0.48);
    // Keep one filtered shadow map. At night the same light tracks the moon.
    sun.position.set(-Math.cos(angle), 0.17 + Math.abs(elevation), 0.51 * elevation)
      .normalize().multiplyScalar(radius);
    sun.target.position.x = streetX;
    sun.position.x += streetX;
    sun.color.setHex(0xffefd3).lerp(amber, dusk * 0.86).lerp(moon, 1 - day);
    sun.intensity = (0.39 + day * 1.76) * (1 - dusk * 0.44);
    sky.color.setHex(0xfff5e5).lerp(nightSky, 1 - day);
    sky.groundColor.setHex(0xd3b996).lerp(nightGround, 1 - day);
    sky.intensity = 0.62 + day * 1.13;
    sun.shadow.intensity = (0.28 + day * 0.35) * (1 - dusk * 0.4);
    sun.shadow.radius = 3.8 + dusk * 2.2;
    horizon.setHex(0xd6c5a1).lerp(amber, dusk * 0.6).lerp(nightHorizon, 1 - day);
    for (const lamp of lamps) lamp.intensity = (1 - day) * 8;
    return 1 - day;
  }
  setTime(worldHour());
  return setTime;
}

function painted(width: number, height: number) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  return { c: canvas.getContext('2d')!, texture };
}

function entrance(scene: T.Scene) {
  // Rice flour loops, dots and a terracotta border at the compound threshold.
  const { c, texture } = painted(512, 512);
  c.translate(256, 256);
  c.strokeStyle = '#fff6d9';
  c.lineWidth = 7;
  for (let i = 0; i < 8; i++) {
    c.rotate(Math.PI / 4);
    c.fillStyle = '#b55638';
    c.beginPath();
    c.moveTo(0, 10);
    c.bezierCurveTo(-95, 105, -48, 165, 0, 210);
    c.bezierCurveTo(48, 165, 95, 105, 0, 10);
    c.fill();
    c.stroke();
    c.beginPath();
    c.ellipse(0, 123, 24, 53, 0, 0, Math.PI * 2);
    c.stroke();
    c.fillStyle = '#fff9df';
    for (const y of [123, 232]) {
      c.beginPath();
      c.arc(0, y, 8, 0, Math.PI * 2);
      c.fill();
    }
  }
  c.fillStyle = '#efa93d';
  c.beginPath();
  c.arc(0, 0, 36, 0, Math.PI * 2);
  c.fill();
  c.stroke();
  const kolam = new T.Mesh(
    new T.PlaneGeometry(1.25, 1.25),
    new T.MeshLambertMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  );
  kolam.rotation.x = -Math.PI / 2;
  kolam.position.set(4.7, 0.013, 9.12);
  kolam.receiveShadow = true;
  scene.add(kolam);

  const sign = painted(1152, 192);
  const ctx = sign.c;
  ctx.fillStyle = '#25544f';
  ctx.fillRect(0, 0, 1152, 192);
  ctx.strokeStyle = '#ffe9b5';
  ctx.lineWidth = 6;
  ctx.strokeRect(10, 10, 1132, 172);
  ctx.fillStyle = '#fff5d5';
  ctx.font = 'bold 66px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Narayanaswami Lakshmi Illam', 576, 96, 1090);
  const plaque = new T.Mesh(
    new T.BoxGeometry(3.72, 0.57, 0.055),
    new T.MeshLambertMaterial({ map: sign.texture }),
  );
  plaque.position.set(-0.75, 1.02, 8.41);
  plaque.receiveShadow = true;
  scene.add(plaque);
}

export function garden(scene: T.Scene) {
  let seed = 637015;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const { c, texture } = painted(1536, 1536);
  c.fillStyle = '#b5b47e';
  c.fillRect(0, 0, 1536, 1536);
  for (let i = 0; i < 1650; i++) {
    c.fillStyle = ['#e2d98422', '#6b99521c', '#799c6024'][i % 3];
    c.beginPath();
    c.ellipse(
      rand() * 1536,
      rand() * 1536,
      10 + rand() * 64,
      7 + rand() * 20,
      rand(),
      0,
      Math.PI * 2,
    );
    c.fill();
  }
  // Forty-eight pixels per metre. The north edge of the road sits at Z = 8.9.
  for (let x = 0; x < 1536; x += 1) {
    c.fillStyle = '#d4b189';
    const edge = 6 * Math.sin(x * 0.074) + 4 * Math.sin(x * 0.14) + rand() * 4;
    c.fillRect(x, 768 + 48 * 8.9 - 17 + edge, 1, 295 + Math.sin(x * 0.031) * 6);
  }
  c.fillStyle = '#d4b189';
  c.fillRect(768 + 48 * 1.72, 768 + 48 * 8.26, 284, 45);
  for (let i = 0; i < 7000; i++) {
    c.fillStyle = i % 2 ? '#fff5bf55' : '#4c633933';
    c.fillRect(rand() * 1536, rand() * 1536, rand() * 5 + 1, 2);
  }
  const lawn = new T.Mesh(
    new T.PlaneGeometry(32, 32),
    new T.MeshLambertMaterial({ map: texture }),
  );
  lawn.rotation.x = -Math.PI / 2;
  lawn.position.y = -0.008;
  lawn.receiveShadow = true;
  scene.add(lawn);
  entrance(scene);
  // Batch roadside plants, flower heads and earthen pots by shape.
  const leaves = new T.InstancedMesh(
    new T.SphereGeometry(1, 6, 4),
    new T.MeshLambertMaterial(),
    3200,
  );
  const pots = new T.InstancedMesh(
    new T.CylinderGeometry(1, 0.74, 1, 12),
    new T.MeshLambertMaterial(),
    16,
  );
  const temp = new T.Object3D();
  leaves.count = pots.count = 0;
  function add(
    mesh: T.InstancedMesh,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    angle: number,
    color: string,
  ) {
    temp.position.set(x, y, z);
    temp.rotation.set(0, rand() * 6, angle);
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    mesh.setMatrixAt(mesh.count, temp.matrix);
    mesh.setColorAt(mesh.count++, new T.Color(color));
  }
  const greens = ['#427954', '#67964b', '#91b657', '#bad16c'];
  for (let i = 0; i < 410; i++) {
    const x = rand() * 31 - 15.5,
      z = rand() * 31 - 15.5;
    if ((Math.abs(x) < 8.15 && Math.abs(z) < 8.6) || (Math.abs(x) > 9 && z > -5.5 && z < 8.6) || (z > 8.2 && z < 14.1))
      continue;
    for (let j = 0; j < 5; j++)
      add(
        leaves,
        x + rand() * 0.24,
        0.055,
        z + rand() * 0.2,
        0.034,
        0.08 + rand() * 0.12,
        0.027,
        rand() * 1.5 - 0.75,
        greens[j % 4],
      );
    if (i % 3 === 0)
      add(leaves, x + 0.1, 0.2, z + 0.08, 0.055, 0.046, 0.055, 0, '#ffe191');
  }
  for (const [x, z, s] of [
    [-4.28, 8.68, 0.7],
    [-3.72, 8.68, 1],
    [0.96, 8.68, 0.8],
    [8.12, 7.86, 1.1],
    [8.12, 7.25, 0.78],
  ]) {
    add(pots, x, 0.21 * s, z, 0.23 * s, 0.42 * s, 0.23 * s, 0, palette.clay);
    add(pots, x, 0.41 * s, z, 0.265 * s, 0.095 * s, 0.265 * s, 0, '#da855f');
    for (let i = 0; i < 11; i++) {
      const a = i * 2.4;
      add(
        leaves,
        x + 0.15 * Math.cos(a) * s,
        0.59 * s,
        z + 0.15 * Math.sin(a) * s,
        0.085 * s,
        (0.2 + rand() * 0.19) * s,
        0.064 * s,
        rand() * 1.7 - 0.85,
        greens[i % 4],
      );
      if (i % 2 === 0)
        add(
          leaves,
          x + 0.18 * Math.cos(a) * s,
          (0.77 + rand() * 0.12) * s,
          z + 0.18 * Math.sin(a) * s,
          0.084 * s,
          0.075 * s,
          0.084 * s,
          0,
          i % 4 ? '#ffc34d' : '#e76b4e',
        );
    }
  }
  // Layer flowering groundcover against the walls, clear of the walking loop.
  for (const [cx, cz] of [
    [-6.9, 7.66], [-5.3, 7.69], [-3.6, 7.7], [-1.6, 7.69],
    [0.28, 7.72], [-4.03, 4.85], [5.57, 5.05], [-5.12, 2.93],
    [-7.31, -4.3], [7.34, -2.81], [7.34, 1.1], [2, -5.78], [-3.85, -5.8],
  ]) {
    for (let i = 0; i < 24; i++) {
      const x = cx + (rand() - 0.5) * 1.12;
      const z = cz + (rand() - 0.5) * 0.43;
      const h = 0.13 + rand() * 0.24;
      add(leaves, x, 0.1 + h * 0.66, z, 0.087, h, 0.065,
        rand() * 1.9 - 0.95, greens[i % 4]);
      if (i % 4 === 0)
        add(leaves, x, 0.1 + h * 1.48, z, 0.067, 0.057, 0.07,
          0, i % 8 ? '#ffb038' : '#ed7861');
    }
  }
  leaves.castShadow = leaves.receiveShadow = pots.receiveShadow = true;
  pots.castShadow = true;
  scene.add(leaves, pots);
}
