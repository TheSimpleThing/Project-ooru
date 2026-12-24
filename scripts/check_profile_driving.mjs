import { createServer } from 'vite';
import { Vector3, Group } from 'three/webgpu';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
const v = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { vehicle, canDrive } = await v.ssrLoadModule('/src/map/driving.ts');
  const { dress, week, defaults, saveProfile, readProfile } =
    await v.ssrLoadModule('/src/player/profile.ts');
  let stored,
    now = Date.now();
  globalThis.localStorage = { getItem: () => stored, setItem: (_, s) => (stored = s) };
  Date.now = () => now;
  saveProfile({ ...defaults, name: 'Vani', cap: false });
  now += week - 1;
  saveProfile(defaults);
  assert.equal(readProfile().name, 'Vani');
  now++;
  saveProfile(defaults);
  assert.equal(readProfile().name, 'Jairam');

  for (const footwear of ['sandals', 'chappals', 'shoes']) {
    const { scene } = await new GLTFLoader().parseAsync(
      fs.readFileSync('public/assets/models/characters/jairam_diorama.glb').buffer,
      '',
    );
    dress(scene, { ...defaults, footwear, color: '#003355', glasses: false, watch: false });
    assert.equal(scene.getObjectByName('Frames').visible, false);
    assert.equal(scene.getObjectByName('Arm_1_4').visible, false);
    assert.equal(scene.getObjectByName('Body_1').material.color.getHexString(), '003355');
    assert.equal(scene.getObjectByName('Leg_1_2').visible, footwear === 'shoes');
  }
  for (const direction of [0, 1, -1]) {
    const car = new Group(),
      mini = vehicle(car);
    const bay = car.position.clone();
    mini.start();
    let turn = false;
    for (let i = 0; i < 500; i++) {
      if (car.position.z > 9.6) turn = true;
      const ok = mini.drive(1 / 60, {
        forward: 1,
        strafe: turn && Math.abs(car.rotation.y) < 1.54 ? direction : 0,
      });
      if (!ok) {
        console.log('stop', direction, car.position, car.rotation.y);
        break;
      }
    }
    const player = new Vector3();
    assert.ok(mini.exit(player, () => false));
    assert.ok(mini.distance(player.x, player.z) < 0.92);
    assert.ok(car.position.z > 9);
    assert.ok(canDrive(car.position.x, car.position.z, car.rotation.y));
    if (direction) assert.ok(-direction * car.position.x > 11);
    const start = car.position.clone();
    mini.start();
    for (let frame = 0; frame < 30; frame++) mini.drive(1 / 60, { forward: -1, strafe: 0 });
    assert.ok(start.distanceTo(car.position) > 0.4);
    mini.parkAtHome();
    assert.equal(mini.driving, false);
    assert.ok(car.position.equals(bay));
    assert.equal(car.rotation.y, 0);
    assert.ok(mini.clearOfGate);
    mini.start();
    for (let frame = 0; frame < 120; frame++) {
      assert.ok(mini.drive(1 / 60, {forward: 1, strafe: 0}));
    }
    assert.ok(car.position.z > 9);
  }
} finally {
  await v.close();
}
