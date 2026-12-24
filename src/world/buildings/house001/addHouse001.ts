import type { Scene } from 'three/webgpu';

import { placeBuilding } from '../placeBuilding';
import { HOUSE_001_PLACEMENT } from './house001Placement';
import { loadHouse001Model } from './loadHouse001';

/** Loads House_001 and places it using HOUSE_001_PLACEMENT. */
export async function addHouse001(scene: Scene): Promise<void> {
  const model = await loadHouse001Model();
  placeBuilding(scene, model, HOUSE_001_PLACEMENT);
}
