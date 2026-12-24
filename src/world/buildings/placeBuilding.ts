import type { Object3D, Scene } from 'three/webgpu';
import { Mesh } from 'three/webgpu';

/** World placement for a building. Y stays on the ground plane (y = 0). */
export interface BuildingPlacement {
  id: string;
  x: number;
  z: number;
  /** Radians, Y-up. 0 means the model's local +Z (street front) stays +Z. */
  rotationY: number;
  scale: number;
}

/**
 * Applies placement, enables shadows on every mesh, and adds the building to the scene.
 * The same function works for the procedural blockout and a future GLB root.
 */
export function placeBuilding(
  scene: Scene,
  root: Object3D,
  placement: BuildingPlacement,
): void {
  root.name = placement.id;
  root.position.set(placement.x, 0, placement.z);
  root.rotation.y = placement.rotationY;
  root.scale.setScalar(placement.scale);

  root.traverse((object) => {
    if (object instanceof Mesh) {
      object.castShadow = true;
      object.receiveShadow = true;
    }
  });

  scene.add(root);
}
