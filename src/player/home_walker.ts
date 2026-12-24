import { streetEdge, pavement } from '../map/neighbours';
import { bedDistance } from '../map/crops';
import { bindStride } from './stride';
import { blockedByPlan, grille, roomAt } from '../map/house_plan';
import * as T from 'three/webgpu';
import type { GLTF } from 'three/addons/loaders/GLTFLoader.js';
import type { KeyboardMovementInput } from './KeyboardMovementInput';
import { updatePlayerMovement } from '../systems/playerMovementSystem';

export function createHomeWalker() {
  const root = new T.Group();
  root.name = 'Mohanur walker';
  root.position.set(3.75, .005, 9.84);
  const body = new T.Group();
  root.add(body);
  const size = 0.8;
  let mixer: T.AnimationMixer;
  let idle: T.AnimationAction;
  let walk: T.AnimationAction;
  let moving = false;
  let stride: ReturnType<typeof bindStride>;
  let speed = 0;
  const limbs = new Map<T.Object3D, T.Quaternion>();
  let restY = 0;

  function bind({ scene, animations }: GLTF) {
    // Match the previous walker's 1.925 m height before applying the size reduction.
    const idleClip = T.AnimationClip.findByName(animations, 'Idle');
    const walkClip = T.AnimationClip.findByName(animations, 'Walk');
    if (!idleClip || !walkClip) throw new Error('Missing Jairam animation');
    const bounds = new T.Box3().setFromObject(scene);
    const scale = (1.925 * size) / (bounds.max.y - bounds.min.y);
    // Each variant owns its geometry and materials. Release them before swapping.
    if (body.children.length) {
      mixer.stopAllAction();
      mixer.uncacheRoot(mixer.getRoot());
      const materials = new Set<T.Material>();
      body.traverse((obj) => {
        if (!(obj instanceof T.Mesh)) return;
        obj.geometry.dispose();
        for (const mat of Array.isArray(obj.material)
          ? obj.material
          : [obj.material]) {
          materials.add(mat);
        }
      });
      materials.forEach((mat) => mat.dispose());
      body.clear();
      moving = false;
    }
    body.scale.setScalar(scale);
    restY = body.position.y = -bounds.min.y * scale;
    body.add(scene);
    limbs.clear();
    scene.traverse(part => {
      if (/^(Arm|Leg)_-?1$/.test(part.name)) limbs.set(part, part.quaternion.clone());
    });
    stride = bindStride(scene, scale);
    mixer = new T.AnimationMixer(scene);
    idle = mixer.clipAction(idleClip);
    // The stride rig owns the hips and legs, including during the idle blend.
    const upper = walkClip.tracks.filter(track => /^(Arm_|Head)/.test(track.name));
    walk = mixer.clipAction(new T.AnimationClip('Upper walk', walkClip.duration, upper));
    idle.play();
  }
  const shadow = new T.Mesh(
    new T.CircleGeometry(0.48 * size, 24),
    new T.MeshBasicMaterial({
      color: 0x1e2124,
      transparent: true,
      opacity: 0.34,
      depthWrite: false,
    }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.scale.y = 0.7;
  shadow.position.y = 0.015;
  root.add(shadow);
  const player = { root, moveSpeed: 3.4 };
  const last = new T.Vector3();

  // Test one axis at a time so the walker slides along walls and stair rails.
  function blocked(
    x: number,
    z: number,
    gateBlocked: (x: number, z: number) => boolean,
  ) {
    const height = floorAt(x, z, last.y);
    return height === undefined || Math.abs(height - last.y) > 0.39 || gateBlocked(x, z);
  }
  function update(
    dt: number,
    input: KeyboardMovementInput,
    camera: T.Camera,
    gateBlocked: (x: number, z: number) => boolean,
    pace = 1,
  ) {
    const p = root.position;
    last.copy(p);
    const onFlight = isFlight(last.x, last.z);
    const indoors = last.y < 0.28 && roomAt(last.x, last.z);
    const { strafe, forward } = input.getMovementAxes();
    const target = (onFlight ? .98 : indoors ? 1.22 : 1.52) * pace;
    speed = strafe || forward ? Math.min(target,speed+dt*8) : 0;
    player.moveSpeed = speed;
    updatePlayerMovement(player, input, camera, dt, streetEdge);
    // Keep a sideways approach centred as the camera turns to show the grille.
    // A diagonal input remains fully manual. Collision checks still apply.
    const middle = (grille.start + grille.end) / 2;
    if (last.y < 0.28 && strafe && !forward &&
        Math.abs(last.x - grille.x) < 1.22 &&
        Math.abs(last.z - middle) < 0.85 &&
        (last.x - grille.x) * strafe < 0.34) {
      const shift = T.MathUtils.clamp(middle - last.z, -speed * dt * .8, speed * dt * .8);
      p.z = last.z + shift;
      p.x = last.x + strafe * Math.sqrt(Math.max(0, (dt * player.moveSpeed) ** 2 - shift ** 2));
    }
    // The shared controller moves on a flat plane. Keep this walker's level
    // throughout collision checks, including while crossing the terrace divider.
    const steps = Math.max(1, Math.ceil(Math.hypot(p.x - last.x, p.z - last.z) / 0.08));
    const stepX = (p.x - last.x) / steps;
    const stepZ = (p.z - last.z) / steps;
    p.copy(last);
    for (let i = 0; i < steps; i++) {
      if (!blocked(p.x + stepX, p.z, gateBlocked)) p.x += stepX;
      if (!blocked(p.x, p.z + stepZ, gateBlocked)) p.z += stepZ;
    }
    const height = floorAt(p.x, p.z, last.y)!;
    p.y = height;
    // Keep the feet on the treads while smoothing the visual rise between steps.
    body.position.y = T.MathUtils.damp(
      body.position.y + last.y - height,
      restY,
      26,
      dt,
    );
    return animate(dt, p.x - last.x, p.z - last.z, onFlight);
  }
  function animate(dt: number, dx: number, dz: number, onFlight = false) {

    const distance = Math.hypot(dx, dz);
    if (distance > 0.0001) {
      const turn = Math.atan2(dx, dz) - body.rotation.y;
      body.rotation.y +=
        Math.atan2(Math.sin(turn), Math.cos(turn)) * (1 - Math.exp(-dt * 20));
    }
    const walking = distance > 0.0001;
    if (walking !== moving) {
      moving = walking;
      const next = moving ? walk : idle;
      const previous = moving ? idle : walk;
      if (!walking) stride.reset();
      previous.fadeOut(0.14);
      next.reset().fadeIn(0.14).play();
    }
    if (walking) {
      walk.paused = true;
      // Opposite arm and leg swing forward together.
      const phase = stride.advance(distance, onFlight);
      walk.time = ((phase + .5) % 1) * walk.getClip().duration;
    }
    mixer.update(dt);
    if (walking) stride.plant(onFlight);
    return distance;
  }
  // Keep the collision root at the approach point so getting up is always safe.
  function pose(kind: 'sit' | 'lie' | 'wash' | 'cook', x: number, z: number, time: number) {
    if (moving) {
      stride.reset();
      speed = 0;
      walk.stop();
      idle.reset().play();
      moving = false;
    }
    mixer.update(0);
    const lying = kind === 'lie';
    shadow.visible = false;
    body.position.set(x - root.position.x, restY, z - root.position.z);
    body.rotation.set(0, kind === 'cook' ? Math.PI / 2 : Math.PI, 0);
    if (lying) {
      // Local up points toward the pillow and the face points upward.
      body.rotation.set(0, 0, Math.PI / 2);
      body.rotateY(Math.PI / 2);
      body.position.y = .95 + .009 * Math.sin(time * 2);
    } else if (kind === 'sit') {
      body.position.y = .34;
    }
    for (const side of [-1, 1]) {
      const leg = body.getObjectByName('Leg_' + side);
      const arm = body.getObjectByName('Arm_' + side);
      if (leg) leg.rotation.x = kind === 'sit' ? -1.24 : 0;
      if (arm) arm.rotation.x = kind === 'wash' ? -2.3 + .35 * Math.sin(time * 5 + side)
        : kind === 'cook' ? -1.35 + .25 * Math.sin(time * 4 + side)
        : kind === 'sit' ? -.8 : 0;
    }
  }

  function stand() {
    speed = 0;
    moving = false;
    stride.reset();
    shadow.visible = true;
    body.position.set(0, restY, 0);
    body.rotation.set(0, 0, 0);
    // Constant idle tracks may be cached after a manual pose.
    mixer.stopAllAction();
    limbs.forEach((rotation, part) => part.quaternion.copy(rotation));
    idle.reset().play();
    mixer.update(0);
  }
  return { root, bind, update, animate, pose, stand };
}

export function isFlight(x: number, z: number) {
  return x >= 4.32 && x <= 4.8 && z <= 3.57 && z > -1.65;
}

// Ground and roof overlap in plan. Only the stair flight joins the two levels.
export function floorAt(x: number, z: number, previousY = 0): number | undefined {
  if (Math.abs(x) > streetEdge || z < -12 || z > 15) return;
  // Only the street extends past the old lot. Keep neighbouring courtyards closed.
  if (z < pavement && (Math.abs(x) > 13 || (Math.abs(x) >= 8.8 && z > -5.5))) return;
  if (Math.abs(x) >= 8.42 || Math.abs(z) >= 8.91) return 0.005;
  if (z > 7.68 && x > 2.39 && x < 7.01) return z <= 8.4 ? 0.13 : 0.005;
  if (Math.abs(x) > 7.22 || Math.abs(z) > 7.68) return;

  if (isFlight(x, z)) {
    const tread = Math.min(19, Math.floor((3.57 - z) / 0.26));
    return 0.294 + (tread * (3.65 - 0.294)) / 19;
  }
  if (previousY > 3.2) {
    if (x >= 3.48 && x <= 4.8 && z >= -2.51 && z <= -1.65) return 3.64;
    if (x >= -4.46 && x <= 3.53 && z >= -5.02 && z <= 1.02) {
      if ((x < -2.85 || x > 2.55) && (z > 0.24 || z < -4.15)) return;
      return 3.665;
    }
    if (x >= 0.62 && x <= 1.32 && z > 1.02 && z <= 2.03) return 3.665;
    if (x >= -0.22 && x <= 3.31 && z > 2.03 && z <= 4.36) return 3.665;
    return;
  }
  if (blockedByPlan(x, z) || bedDistance(x, z) < .3) return;
  if (roomAt(x, z)) return 0.182;
  if (x > 3.64 && x < 5.73 && z > -3.27 && z <= 3.57) return;
  for (const [cx, cz, radius] of obstacles)
    if (Math.hypot(x - cx, z - cz) < radius) return;
  return x >= 1.91 && z >= 3.62 ? 0.13 : 0.1;
}

const obstacles = [
  [-3.95, 4.82, .58], [-5.08, 2.92, .58], [2, -5.7, .56], [-3.87, -5.72, .56],
  [-1.1, 4.99, .64], [-2.64, 4.71, .64], [-5.5, 4.64, .64], [5.61, 5, .64],
  [8.12, 7.86, .6], [8.12, 7.25, .54],
  ...[-4.28, -3.72, .96].map(x => [x, 8.68, .57]),
];
