import * as T from 'three/webgpu';
import { grille, rearDoor } from './house_plan';

type DoorMotion = {
  pose(t: number): void;
  blocks(x: number, z: number, t: number): boolean;
  near(p: T.Vector3): boolean;
};

function movingDoor(targets: T.Object3D[], motion: DoorMotion) {
  let open = false;
  let progress = 0;
  const eased = (t: number) => T.MathUtils.smoothstep(t, 0, 1);
  return {
    targets,
    near: (p: T.Vector3) => p.y < 0.28 && motion.near(p),
    blocks: (x: number, z: number) => motion.blocks(x, z, eased(progress)),
    get open() { return open; },
    toggle() { open = !open; },
    update(dt: number, p: T.Vector3) {
      const next = T.MathUtils.clamp(progress + (open ? dt : -dt) / 0.85, 0, 1);
      if (next === progress) return false;
      if (p.y < 0.28 && motion.blocks(p.x, p.z, eased(next))) return true;
      progress = next;
      motion.pose(eased(progress));
      return false;
    },
  };
}

export function rigFoyerDoor(model: T.Group) {
  const panel = new T.Group();
  for (const finish of ['iron', 'gold']) {
    const mesh = model.getObjectByName('Sliding_grille_|_' + finish);
    if (!mesh) throw new Error('Missing sliding grille ' + finish);
    panel.add(mesh);
  }
  const {x, start, end} = grille;
  const length = end - start;
  const target = new T.Mesh(
    new T.BoxGeometry(0.2, 2.4, length),
    new T.MeshBasicMaterial({ visible: false }),
  );
  target.position.set(x, 1.38, (start + end) / 2);
  model.add(target, panel);
  return movingDoor([target, panel], {
    pose(t) { panel.position.z = -length * t; },
    blocks(px, pz, t) {
      const a = start - length * t;
      return Math.hypot(px - x, pz - T.MathUtils.clamp(pz, a, a + length)) < 0.34;
    },
    near(p) {
      return Math.abs(p.x - x) < 1.28 && p.z > start - 0.22 && p.z < end + 0.15;
    },
  });
}

export function rigRearDoor(model: T.Group) {
  const door = model.getObjectByName('Back_door_|_Paint');
  if (!door) throw new Error('Missing rear door');
  const {x, z, width} = rearDoor;
  const hinge = new T.Group();
  hinge.position.set(x, 0, z);
  door.position.copy(hinge.position).negate();
  hinge.add(door);
  model.add(hinge);
  return movingDoor([hinge], {
    pose(t) { hinge.rotation.y = Math.PI * t / 2; },
    blocks(px, pz, t) {
      const u = -Math.cos(Math.PI * t / 2);
      const v = Math.sin(Math.PI * t / 2);
      const along = T.MathUtils.clamp((px - x) * u + (pz - z) * v, 0, width);
      return Math.hypot(px - x - along * u, pz - z - along * v) < 0.30;
    },
    near(p) {
      return Math.abs(p.x - x + width / 2) < 0.71 && Math.abs(p.z - z) < 1.58;
    },
  });
}
