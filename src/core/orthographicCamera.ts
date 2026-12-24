import { OrthographicCamera } from 'three/webgpu';

/** World units visible vertically in the isometric view. */
const FRUSTUM_HEIGHT = 24;

/**
 * Creates an orthographic camera aimed at the village origin with an isometric-style angle.
 */
export function createIsometricCamera(
  width: number,
  height: number,
): OrthographicCamera {
  const camera = new OrthographicCamera();
  updateIsometricCamera(camera, width, height);
  camera.position.set(18, 18, 18);
  camera.lookAt(0, 0, 0);
  return camera;
}

/** Keeps the orthographic frustum correct when the browser window changes size. */
export function updateIsometricCamera(
  camera: OrthographicCamera,
  width: number,
  height: number,
): void {
  const aspect = width / Math.max(height, 1);
  const halfWidth = (FRUSTUM_HEIGHT * aspect) / 2;

  camera.left = -halfWidth;
  camera.right = halfWidth;
  camera.top = FRUSTUM_HEIGHT / 2;
  camera.bottom = -FRUSTUM_HEIGHT / 2;
  camera.near = 0.1;
  camera.far = 200;
  camera.updateProjectionMatrix();
}