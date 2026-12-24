import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createServer } from 'vite';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Box3 } from 'three/webgpu';
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { createPlots, crops, stage, condition, bedCenters, bedZ, bedDistance } =
    await server.ssrLoadModule('/src/map/crops.ts');
  const { buildBeds } = await server.ssrLoadModule('/src/map/kitchen_garden.ts');
  const { createNeeds } = await server.ssrLoadModule('/src/player/needs.ts');
  const { elapsedHours, advanceSleep } = await server.ssrLoadModule('/src/map/world_clock.ts');
  const { floorAt } = await server.ssrLoadModule('/src/player/home_walker.ts');
  const store = new Map();
  globalThis.localStorage = { getItem: (k) => store.get(k), setItem: (k, v) => store.set(k, v) };
  const glb = fs.readFileSync('public/assets/models/vegetation/kitchen_garden.glb');
  const { scene } = await new GLTFLoader().parseAsync(
    glb.buffer.slice(glb.byteOffset, glb.byteOffset + glb.length),
    '',
  );
  const beds = buildBeds(scene);
  const needs = createNeeds();
  const n = needs.values;
  const events = [];
  const change = (event, crop) => {
    events.push([event, crop]);
    needs.gardening(event);
  };
  const plots = createPlots(change);
  assert.equal(new Set(Object.values(crops).map((c) => c.hours)).size, 9);
  for (const id of Object.keys(crops)) {
    plots.plant(0, id);
    const p = plots.beds[0];
    assert.equal(stage(p), 'Sapling');
    beds.render(plots.beds);
    for (let i = 1; i <= crops[id].hours; i++) {
      plots.advance(1);
      if (i % 24 === 0) plots.tend(0, 'water');
      assert.equal(condition(p), 'Watered');
      if (i === Math.ceil(crops[id].hours / 2)) assert.equal(stage(p), 'Growing');
      if (i < crops[id].hours) assert.notEqual(stage(p), 'Ready for harvest');
      beds.render(plots.beds);
    }
    assert.equal(stage(p), 'Ready for harvest');
    const bounds = new Box3().setFromObject(beds.root.children[0]);
    assert.ok(bounds.max.y > 0.35 && bounds.max.y < 1.5);
    n.fullness = n.mood = 30;
    plots.tend(0, 'harvest');
    plots.tend(0, 'harvest');
    assert.equal(n.fullness, 54);
    assert.equal(n.mood, 48);
  }
  plots.plant(0, 'tomato');
  plots.plant(1, 'beans');
  plots.plant(2, 'onion');
  plots.plant(1, 'onion');
  assert.equal(plots.beds.length, 2);
  assert.equal(plots.beds[1].crop, 'beans');
  const now = performance.now(),
    start = elapsedHours(now);
  advanceSleep(32);
  plots.advance(elapsedHours(now) - start);
  assert.equal(plots.beds[0].growth, 24);
  assert.equal(n.mood, 40);
  plots.tend(0, 'water');
  plots.advance(16);
  assert.equal(condition(plots.beds[1]), 'Dead');
  assert.equal(n.mood, 30);
  plots.advance(1);
  assert.equal(n.mood, 30);
  plots.save();
  const restored = createPlots(change);
  assert.deepEqual(restored.beds, plots.beds);
  restored.tend(1, 'water');
  assert.equal(condition(restored.beds[1]), 'Dead');
  restored.tend(1, 'clear');
  assert.equal(restored.beds[1], null);
  for (const x of bedCenters) assert.equal(floorAt(x, bedZ), undefined);
  for (let x = 0.5; x >= -1.5; x -= 0.04) assert.notEqual(floorAt(x, 5.7), undefined);
  assert.ok(bedDistance(-1.5, 5.7) < 1.17);
  console.log(
    'PASS: 9 crop models, timing, stage changes, yield, limits, sleep, rescue, death, persistence and patch access.',
  );
} finally {
  await server.close();
}
