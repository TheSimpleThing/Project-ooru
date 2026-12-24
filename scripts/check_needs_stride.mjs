import { createServer } from 'vite';
import { OrthographicCamera, Vector3 } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import fs from 'node:fs';
import assert from 'node:assert/strict';
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { createNeeds } = await server.ssrLoadModule('/src/player/needs.ts');
  const { createHomeWalker } = await server.ssrLoadModule('/src/player/home_walker.ts');
  const { createActivities } = await server.ssrLoadModule('/src/map/home_activities.ts');
  const { planX, planZ } = await server.ssrLoadModule('/src/map/house_plan.ts');
  const camera = new OrthographicCamera();
  camera.position.z = -10;
  camera.lookAt(0, 0, 0);
  const input = { getMovementAxes: () => ({ forward: 1, strafe: 0 }) };
  for (const variant of ['jairam', 'jairam_cap']) {
    const model = await new GLTFLoader().parseAsync(
      fs.readFileSync('public/assets/models/characters/' + variant + '_diorama.glb').buffer,
      '',
    );
    const walker = createHomeWalker();
    walker.bind(model);
    walker.root.position.y = 0.005;
    const sole = model.scene.getObjectByName('Leg_1_3');
    let previous,
      checks = 0;
    for (let i = 0; i < 180; i++) {
      const distance = walker.update(1 / 60, input, camera, () => false, i < 90 ? 1 : 0.6);
      const p = sole.localToWorld(new Vector3(0, -0.4, 0));
      assert.ok(p.y >= walker.root.position.y - 0.0001);
      if (p.y - walker.root.position.y < 0.0001 && previous && distance > 0) {
        assert.ok(previous.distanceTo(p) < 0.0002, 'foot moved during stance');
        checks++;
      }
      previous = p.y - walker.root.position.y < 0.0001 ? p : undefined;
    }
    assert.ok(checks > 50);
    assert.equal(
      walker.update(0.02, input, camera, () => true),
      0,
    );
    console.log(variant, checks, 'stationary sole checks passed');
  }
  globalThis.document = {
    createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }),
  };
  const needs = createNeeds(),
    n = needs.values;
  n.fullness = 30;
  const player = { root: { position: new Vector3() }, pose() {}, stand() {} };
  const house = createActivities(player, needs);
  const move = (a, b) => player.root.position.set(planX(a), 0.182, planZ(b));
  function tick(dt) {
    const activity = house.activity();
    assert.ok(activity);
    house.update(dt);
    needs.update(activity, dt);
  }
  move(893, 749);
  house.choices().run();
  tick(2);
  const before = n.fullness;
  house.choices().run();
  assert.equal(n.fullness, before);
  house.choices().run();
  tick(5);
  house.choices().run();
  assert.ok(n.fullness > before + 40);
  move(494, 900);
  house.choices().run();
  assert.equal(house.activity(), 'sitting');
  house.choices().more();
  assert.equal(house.activity(), 'watching');
  const mood = n.mood;
  tick(3);
  assert.ok(n.mood > mood);
  house.choices().run();
  move(421, 520);
  n.rest = 10;
  n.energy = 4;
  house.choices().run();
  house.choices().more();
  tick(1);
  house.choices().run();
  assert.ok(n.rest > 10 && n.rest < 40);
  const food = n.fullness;
  house.choices().run();
  house.choices().more();
  tick(4);
  assert.equal(n.rest, 100);
  assert.ok(n.fullness < food);
  assert.equal(house.activity(), undefined);
  needs.update('walking', 60, 100);
  assert.ok(needs.pace() < 1);
  needs.update('idle', 600);
  assert.ok(n.health < 100);
  assert.ok(Object.values(n).every((v) => v >= 0 && v <= 100));
  console.log('Cooking, eating, TV, sleep, fatigue and hunger passed');
} finally {
  await server.close();
}
