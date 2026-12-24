import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three/webgpu';

export interface Player {
  /** Root object added to the scene; `.position` is the character's feet on the ground. */
  root: Group;
  /** Horizontal movement speed in world units per second. */
  moveSpeed: number;
}

const DEFAULT_MOVE_SPEED = 6;

/**
 * Placeholder villager mesh (primitives only). Replace with a rigged model later.
 */
export function createPlayer(): Player {
  const root = new Group();
  root.position.set(2, 0, 2);

  const shirtMaterial = new MeshStandardMaterial({
    color: 0xf9a825,
    roughness: 0.85,
  });
  const skinMaterial = new MeshStandardMaterial({
    color: 0xc68642,
    roughness: 0.8,
  });

  const body = new Mesh(new CylinderGeometry(0.32, 0.36, 0.9, 8), shirtMaterial);
  body.position.y = 0.45;
  body.castShadow = true;
  root.add(body);

  const head = new Mesh(new SphereGeometry(0.22, 10, 8), skinMaterial);
  head.position.y = 1.05;
  head.castShadow = true;
  root.add(head);

  return {
    root,
    moveSpeed: DEFAULT_MOVE_SPEED,
  };
}