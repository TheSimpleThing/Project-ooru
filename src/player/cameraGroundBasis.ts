import type { Camera } from 'three/webgpu';
import { Vector3 } from 'three/webgpu';

const WORLD_UP = new Vector3(0, 1, 0);
const scratchRight = new Vector3();
const scratchForward = new Vector3();

export interface CameraGroundBasis {
  /** Unit vector on the XZ plane pointing where the camera looks (ground-forward). */
  forward: Vector3;
  /** Unit vector on the XZ plane pointing to the camera's right. */
  right: Vector3;
}

/**
 * Builds forward/right directions on the ground (XZ) from the active camera.
 * WASD is interpreted relative to the view, not world north.
 */
export function getCameraGroundBasis(camera: Camera): CameraGroundBasis {
  camera.getWorldDirection(scratchForward);
  scratchForward.y = 0;

  if (scratchForward.lengthSq() < 1e-6) {
    scratchForward.set(0, 0, -1);
  } else {
    scratchForward.normalize();
  }

  scratchRight.crossVectors(scratchForward, WORLD_UP).normalize();

  return {
    forward: scratchForward.clone(),
    right: scratchRight.clone(),
  };
}