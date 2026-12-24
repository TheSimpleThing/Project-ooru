import type { OrthographicCamera } from 'three/webgpu';
import { Vector3 } from 'three/webgpu';

/** Fixed offset from the player; preserves the Milestone 1 isometric angle. */
const ISO_CAMERA_OFFSET = new Vector3(18, 18, 18);
const scratchPosition = new Vector3();

/**
 * Moves the orthographic camera with the player while keeping the same viewing angle.
 */
export function updateIsometricCameraFollow(
  camera: OrthographicCamera,
  playerWorldPosition: Vector3,
): void {
  scratchPosition.copy(playerWorldPosition).add(ISO_CAMERA_OFFSET);
  camera.position.copy(scratchPosition);
  camera.lookAt(playerWorldPosition);
}