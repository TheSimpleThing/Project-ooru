import type { BuildingPlacement } from '../placeBuilding';

/**
 * House_001 sits west of the player spawn (2, 0, 2) so the driveway
 * faces +Z (toward the open ground the player starts on).
 * Rotation 0 keeps the model's street front pointing +Z.
 */
export const HOUSE_001_PLACEMENT: BuildingPlacement = {
  id: 'House_001',
  x: -10,
  z: 5,
  rotationY: 0,
  scale: 1,
};
