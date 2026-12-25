import assert from 'node:assert/strict';
import { DirectionalLight, Scene } from 'three/webgpu';
import { createServer } from 'vite';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { elapsedHours, worldHour, clockLabel, advanceSleep } = await server.ssrLoadModule('/src/map/world_clock.ts');
  const { daylight } = await server.ssrLoadModule('/src/map/diorama.ts');
  const { createVillagePrototypeScene } = await server.ssrLoadModule('/src/world/createVillagePrototypeScene.ts');
  const { createNeeds } = await server.ssrLoadModule('/src/player/needs.ts');
  const start = performance.now();
  const close = (actual, expected) => assert.ok(Math.abs(actual - expected) < 1e-8, `${actual} != ${expected}`);
  close(elapsedHours(start + 30000) - elapsedHours(start), 1);
  const beforeSleep = worldHour(start);
  advanceSleep(8 - 4 / 30);
  close(worldHour(start + 4000), (beforeSleep + 8) % 24);
  assert.equal(clockLabel(24).time, '12:00 AM');
  const village = createVillagePrototypeScene();
  const scenes = [village];
  for (const house of [true, false]) {
    const scene = new Scene();
    scenes.push({ scene, setLightingTime: daylight(scene, house) });
  }
  const station = new Scene();
  const sun = new DirectionalLight();
  sun.position.set(0, 60, 0);
  scenes.push({ scene: station, setLightingTime: daylight(station, false, sun) });
  for (const hour of [12, 18, 23.99, 0, 6]) {
    for (const view of scenes) view.setLightingTime(hour);
    for (const view of scenes) assert.ok(view.scene.background.equals(village.scene.background));
  }
  for (const activity of ['idle', 'walking', 'driving', 'sitting', 'watching', 'cooking', 'eating', 'sleeping']) {
    const slow = createNeeds();
    const normal = createNeeds();
    slow.update(activity, 0.1, 0, 1);
    normal.update(activity, activity === 'sleeping' ? 0.5 : 30);
    assert.deepEqual(slow.values, normal.values);
    close(slow.remaining(), normal.remaining());
  }
  console.log('PASS: shared daylight, midnight, sleep and elapsed activity time.');
} finally {
  await server.close();
}
