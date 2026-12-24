import { PCFShadowMap, WebGPURenderer } from 'three/webgpu';

export interface RendererSetupResult {
  renderer: WebGPURenderer;
  backendLabel: 'WebGPU' | 'WebGL 2';
}

/**
 * Creates and configures the project's WebGPURenderer (WebGPU with WebGL 2 fallback).
 */
export async function createRenderer(
  mount: HTMLElement,
  width: number,
  height: number,
): Promise<RendererSetupResult> {
  const renderer = new WebGPURenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = PCFShadowMap;

  mount.appendChild(renderer.domElement);

  await renderer.init();

  const backendLabel =
    'isWebGPUBackend' in renderer.backend && renderer.backend.isWebGPUBackend
      ? 'WebGPU'
      : 'WebGL 2';

  return { renderer, backendLabel };
}