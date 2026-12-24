import type { Camera } from 'three/webgpu';
import { Vector3 } from 'three/webgpu';

import { getCameraGroundBasis } from '../player/cameraGroundBasis';
import type { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import type { Player } from '../player/createPlayer';

const scratchMove = new Vector3();

/** Half-size of the playable ground (matches 48×48 plane in the prototype scene). */
const WORLD_HALF_EXTENT = 24;
const WORLD_MARGIN = 0.6;

/**
 * Applies camera-relative WASD movement on the XZ plane using delta time.
 */
export function updatePlayerMovement(
  player: Player,
  input: KeyboardMovementInput,
  camera: Camera,
  deltaSeconds: number,
  horizontalLimit = WORLD_HALF_EXTENT - WORLD_MARGIN,
): void {
  const { strafe, forward } = input.getMovementAxes();
  if (strafe === 0 && forward === 0) {
    return;
  }

  const { forward: viewForward, right: viewRight } =
    getCameraGroundBasis(camera);

  scratchMove.set(0, 0, 0);
  scratchMove.addScaledVector(viewForward, forward);
  scratchMove.addScaledVector(viewRight, strafe);

  if (scratchMove.lengthSq() === 0) {
    return;
  }

  scratchMove.normalize().multiplyScalar(player.moveSpeed * deltaSeconds);
  player.root.position.add(scratchMove);

  clampPlayerToGround(player, horizontalLimit);
}

function clampPlayerToGround(player: Player, horizontalLimit: number): void {
  const limit = WORLD_HALF_EXTENT - WORLD_MARGIN;
  player.root.position.x = Math.min(
    horizontalLimit,
    Math.max(-horizontalLimit, player.root.position.x),
  );
  player.root.position.z = Math.min(
    limit,
    Math.max(-limit, player.root.position.z),
  );
  player.root.position.y = 0;
}