import { Group, OrthographicCamera, type Scene } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createHomeWalker } from '../player/home_walker';
import type { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import { dress, readProfile } from '../player/profile';
import { updatePlayerMovement } from '../systems/playerMovementSystem';
import { streets } from './town';

const roads = streets.filter(segment => segment.way.kind === 'road');

export function roadPoint(x: number, z: number, centre = false) {
  let best = Infinity;
  let height = 0;
  let targetX = x, targetZ = z;
  for (const segment of roads) {
    const { a, b, u, v, len, r } = segment;
    const along = Math.max(0, Math.min(len, (x - a) * u + (z - b) * v));
    const dx = a + along * u - x, dz = b + along * v - z;
    const distance = Math.sqrt(dx * dx + dz * dz);
    const correction = centre ? distance : Math.max(0, distance - (r - .25));
    if (correction > best) continue;
    if (correction < best) height = 0;
    best = correction;
    height = Math.max(height, segment.height + (segment.way.ref ? .075 : .025));
    const fraction = distance ? correction / distance : 0;
    targetX = x + dx * fraction;
    targetZ = z + dz * fraction;
  }
  return { x: targetX, z: targetZ, height };
}

export function createRoadWalk(mount: HTMLElement) {
  const walker = createHomeWalker();
  const position = walker.root.position;
  const player = { root: new Group(), moveSpeed: 4 };
  const camera = new OrthographicCamera(-1, 1, 1, -1, .1, 150);
  let profile = '';
  let request = 0;
  let active = false;

  function frame() {
    const aspect = mount.clientWidth / mount.clientHeight;
    camera.top = Math.max(9, 6 / aspect);
    camera.right = camera.top * aspect;
    camera.bottom = -camera.top;
    camera.left = -camera.right;
    camera.position.set(position.x + 18, 46, position.z + 35);
    camera.lookAt(position);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
  }

  async function start(scene: Scene, x: number, z: number) {
    const id = ++request;
    const outfit = readProfile();
    const key = JSON.stringify(outfit);
    if (profile !== key) {
      const model = await new GLTFLoader().loadAsync(
        `/assets/models/characters/jairam${outfit.cap ? '_cap' : ''}_diorama.glb`,
      );
      if (id !== request) return;
      dress(model.scene, outfit);
      walker.bind(model);
      profile = key;
    }
    const spawn = roadPoint(x, z, true);
    position.set(spawn.x, spawn.height, spawn.z);
    scene.add(walker.root);
    active = true;
    frame();
  }

  function stop() {
    request++;
    active = false;
    walker.root.removeFromParent();
  }

  function update(dt: number, input: KeyboardMovementInput, pace: number) {
    const { x, z } = position;
    const displacement = player.root.position;
    displacement.set(0, 0, 0);
    updatePlayerMovement(player, input, camera, dt * pace);
    if (displacement.lengthSq()) {
      const next = roadPoint(x + displacement.x, z + displacement.z);
      position.set(next.x, next.height, next.z);
      frame();
    }
    return walker.animate(dt, position.x - x, position.z - z);
  }

  return { camera, position, start, stop, update, frame, get active() { return active; } };
}
