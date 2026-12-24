import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3, Vector3, OrthographicCamera } from 'three/webgpu';
import fs from 'node:fs';
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { streetEdge, neighbourDog, barkSamples } =
    await server.ssrLoadModule('/src/map/neighbours.ts');
  const { floorAt } = await server.ssrLoadModule('/src/player/home_walker.ts');
  const { updatePlayerMovement } = await server.ssrLoadModule(
    '/src/systems/playerMovementSystem.ts',
  );
  const { canDrive } = await server.ssrLoadModule('/src/map/driving.ts');
  const { clockLabel } = await server.ssrLoadModule('/src/map/world_clock.ts');
  const { scene } = await new GLTFLoader().parseAsync(
    fs.readFileSync('public/assets/models/houses/neighbours.glb').buffer,
    '',
  );
  const signs = scene.children.filter((o) => o.name.startsWith('Notice_'));
  assert.equal(signs.length, 4);
  assert.equal(signs.filter((o) => o.position.x < 0).length, 2);
  assert.ok(scene.getObjectByName('Garnet_SUV') && scene.getObjectByName('Pearl_sedan'));
  for (const o of signs) {
    const bounds = new Box3().setFromObject(o);
    assert.ok(bounds.max.z < 8.91 && bounds.min.z > 8.34);
    assert.equal(floorAt(o.position.x, 8.45), undefined);
    assert.equal(floorAt(o.position.x, 10), 0.005);
    assert.ok(canDrive(o.position.x, 11.4, Math.PI / 2));
    assert.ok(!canDrive(o.position.x, 9.35, Math.PI / 2));
  }
  for (const direction of [-1, 1]) {
    const player = { root: { position: new Vector3(0, 0, 11) }, moveSpeed: 1.5 };
    const camera = new OrthographicCamera();
    const input = { getMovementAxes: () => ({ strafe: direction, forward: 0 }) };
    for (let i = 0; i < 250; i++) updatePlayerMovement(player, input, camera, 0.1, streetEdge);
    assert.equal(player.root.position.x, streetEdge * direction);
    assert.ok(!canDrive(streetEdge * direction, 11.4, 0));
  }
  const samples = barkSamples(44100, 188);
  assert.ok(samples.every((s) => Number.isFinite(s) && Math.abs(s) <= 1));
  assert.ok(samples.some((s) => Math.abs(s) > 0.25));
  const played = [];
  globalThis.document = { hidden: false };
  globalThis.window = new EventTarget();
  globalThis.AudioContext = window.AudioContext = class {
    state = 'running';
    sampleRate = 44100;
    createBuffer(channels, n) {
      return { getChannelData: () => new Float32Array(n) };
    }
    createBufferSource() {
      return { playbackRate: {}, connect: (g) => g, start: () => played.push(this.gain.value) };
    }
    createGain() {
      this.gain = {};
      return { gain: this.gain, connect() {} };
    }
    close() {}
  };
  const controller = new AbortController();
  const tick = neighbourDog(scene, controller.signal);
  window.dispatchEvent(new Event('pointerdown'));
  function simulate(hour, x, seconds) {
    for (let i = 0; i < seconds * 60; i++)
      tick(1 / 60, clockLabel(hour).period === 'Afternoon', new Vector3(x, 0, 10));
  }
  simulate(10.99, 15, 6);
  assert.equal(played.length, 0);
  simulate(11, 15, 14);
  assert.ok(played.length >= 5);
  const near = played.length;
  simulate(15.9, 4, 6);
  assert.ok(played.length > near && played.at(-1) < played[0]);
  const total = played.length;
  simulate(15.9, -20, 6);
  simulate(16, 15, 6);
  assert.equal(played.length, total);
  controller.abort();
  console.log(
    'PASS: 4 notices, street access, collisions, vehicle display, bark waveform, afternoon playback and distance fade.',
  );
} finally {
  await server.close();
}
