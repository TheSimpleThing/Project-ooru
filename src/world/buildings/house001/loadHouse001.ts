import { Group } from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

import { createHouse001Blockout } from './createHouse001Blockout';

/** Served from `public/assets/models/house_001.glb`. */
export const HOUSE_001_GLB_URL = '/assets/models/house_001.glb';

/**
 * Loads House_001 from GLB when the file exists.
 * Otherwise returns the procedural blockout so the world still runs.
 */
export async function loadHouse001Model(): Promise<Group> {
  const available = await glbExists(HOUSE_001_GLB_URL);
  if (!available) {
    console.info(
      `[OORU] ${HOUSE_001_GLB_URL} not found. Using the House_001 blockout.`,
    );
    return createHouse001Blockout();
  }

  try {
    const loader = new GLTFLoader();
    const gltf = await loader.loadAsync(HOUSE_001_GLB_URL);
    const root = gltf.scene;
    root.name = 'House_001_glb';
    return root;
  } catch (error: unknown) {
    const message = error instanceof Error ? error.message : String(error);
    console.warn(
      `[OORU] Failed to load House_001 GLB (${message}). Using the blockout.`,
    );
    return createHouse001Blockout();
  }
}

async function glbExists(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, { method: 'HEAD' });
    if (!response.ok) {
      return false;
    }
    const contentType = response.headers.get('content-type') ?? '';
    // Vite serves index.html (200) for unknown paths in dev.
    return !contentType.includes('text/html');
  } catch {
    return false;
  }
}
