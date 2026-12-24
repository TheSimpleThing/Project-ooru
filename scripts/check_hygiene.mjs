import assert from 'node:assert/strict';
import { createServer } from 'vite';
import { Vector3 } from 'three/webgpu';

const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { createNeeds, initialNeeds } = await server.ssrLoadModule('/src/player/needs.ts');
  const { createActivities } = await server.ssrLoadModule('/src/map/home_activities.ts');
  const { createPlots } = await server.ssrLoadModule('/src/map/crops.ts');
  const { planX, planZ } = await server.ssrLoadModule('/src/map/house_plan.ts');
  const saved = new Map([
    ['ooru.profile.v1', 'unchanged'],
    ['ooru.needs.v1', JSON.stringify({ ...initialNeeds, mood: 62 })],
  ]);
  globalThis.localStorage = { getItem: (k) => saved.get(k), setItem: (k, v) => saved.set(k, v) };
  globalThis.document = {
    createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => {} }) }),
  };
  let needs = createNeeds();
  assert.equal(needs.values.mood, 62);
  assert.equal(needs.level(), 0);
  needs.update('driving', 23 * 30);
  needs.update('sleeping', 0.5);
  assert.equal(needs.level(), 1);
  needs = createNeeds();
  assert.equal(needs.level(), 1);
  for (let i = 2; i <= 4; i++) {
    needs.update('sleeping', 12);
    assert.equal(needs.level(), i);
  }
  assert.equal(needs.remaining(), 48);
  needs.values.health = needs.values.mood = 100;
  needs.values.fullness = 100;
  needs.update('sleeping', 6);
  assert.equal(needs.values.health, 75);
  assert.equal(needs.values.mood, 50);
  needs.update('idle', 0.1, 0, 35.99);
  assert.equal(needs.lost(), false);
  const player = {
    root: { position: new Vector3(planX(789), 0.182, planZ(436)) },
    stand() {},
    pose() {},
  };
  const house = createActivities(player, needs);
  house.choices().run();
  assert.equal(house.activity(), 'showering');
  house.stop();
  assert.equal(needs.level(), 4);
  house.choices().run();
  house.choices().run();
  needs = createNeeds();
  assert.equal(needs.level(), 0);
  assert.equal(needs.remaining(), 24);
  needs.update('idle', 0, 0, 143);
  assert.equal(needs.level(), 4);
  assert.equal(needs.remaining(), 1);
  needs.update('sleeping', 0.5);
  assert.ok(needs.lost());
  assert.equal(needs.values.health, 0);
  assert.equal(needs.values.mood, 0);
  needs = createNeeds();
  needs.bathe();
  needs.eat();
  assert.ok(needs.lost());
  const garden = createPlots(() => {});
  garden.plant(0, 'beans');
  garden.reset();
  needs.reset();
  assert.deepEqual(createPlots(() => {}).beds, [null, null]);
  assert.deepEqual(createNeeds().values, initialNeeds);
  assert.equal(createNeeds().level(), 0);
  assert.equal(saved.get('ooru.profile.v1'), 'unchanged');
  console.log(
    'PASS: missed days, cap, damage, early rescue, shower interruption, loss, persistence and fresh start.',
  );
} finally {
  await server.close();
}
