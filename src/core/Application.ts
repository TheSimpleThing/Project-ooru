import { createMapView } from '../map/map_view';
import { Clock } from 'three/webgpu';
import type { OrthographicCamera, Scene, WebGPURenderer } from 'three/webgpu';

import { createRenderer } from './createRenderer';
import {
  createIsometricCamera,
  updateIsometricCamera,
} from './orthographicCamera';
import { createPlayer, type Player } from '../player/createPlayer';
import { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import { updateIsometricCameraFollow } from '../systems/cameraFollowSystem';
import { updatePlayerMovement } from '../systems/playerMovementSystem';
import { addHouse001 } from '../world/buildings/house001/addHouse001';
import { createVillagePrototypeScene } from '../world/createVillagePrototypeScene';

export class Application {
  private readonly mount: HTMLElement;
  private readonly clock = new Clock();
  private readonly movementInput = new KeyboardMovementInput();

  private map?: ReturnType<typeof createMapView>;
  private renderer: WebGPURenderer | null = null;
  private scene: Scene | null = null;
  private camera: OrthographicCamera | null = null;
  private player: Player | null = null;

  private villageHouse?: Promise<void>;
  private readonly loadVillageHouse = () => {
    if (this.scene && location.hash === '#village') {
      this.villageHouse ??= addHouse001(this.scene);
      return this.villageHouse;
    }
  };

  private readonly onResize = (): void => {
    if (!this.renderer || !this.camera) {
      return;
    }

    const width = this.mount.clientWidth;
    const height = this.mount.clientHeight;
    this.renderer.setSize(width, height);
    updateIsometricCamera(this.camera, width, height);
  };

  constructor(mount: HTMLElement) {
    this.mount = mount;
  }

  async start(): Promise<void> {
    const width = this.mount.clientWidth;
    const height = this.mount.clientHeight;

    const { renderer, backendLabel } = await createRenderer(
      this.mount,
      width,
      height,
    );
    this.renderer = renderer;

    const { scene, setLightingTime } = createVillagePrototypeScene();
    this.scene = scene;
    window.addEventListener('hashchange', this.loadVillageHouse);
    await this.loadVillageHouse();

    this.player = createPlayer();
    scene.add(this.player.root);

    this.camera = createIsometricCamera(width, height);
    updateIsometricCameraFollow(this.camera, this.player.root.position);

    this.map = createMapView(this.mount, renderer.domElement, setLightingTime);
    await this.map.ready;
    this.movementInput.attach();
    window.addEventListener('resize', this.onResize);

    console.info(
      `[OORU] Renderer ready — backend: ${backendLabel}, shadows enabled.`,
    );
    console.info('[OORU] Movement: WASD (camera-relative).');

    // Resolve startup only after submitting the initial game or direct-link map frame.
    const initialMap = this.map.scene;
    renderer.render(initialMap ?? scene, initialMap ? this.map.camera : this.camera);
    this.clock.start();

    this.renderer.setAnimationLoop(() => {
      if (!this.scene || !this.camera || !this.renderer || !this.player) {
        return;
      }

      const deltaSeconds = Math.min(this.clock.getDelta(), 0.1);

      const map = this.map;
      if (map?.scene) {
        map.update(deltaSeconds, this.movementInput);
        this.renderer.render(map.scene, map.camera);
        return;
      }

      const {x,z} = this.player.root.position;
      updatePlayerMovement(
        this.player,
        this.movementInput,
        this.camera,
        deltaSeconds,
      );
      const position = this.player.root.position;
      map?.update(deltaSeconds, this.movementInput, Math.hypot(position.x-x, position.z-z));
      updateIsometricCameraFollow(this.camera, this.player.root.position);

      this.renderer.render(this.scene, this.camera);
    });
  }

  dispose(): void {
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('hashchange', this.loadVillageHouse);
    this.villageHouse = undefined;
    this.map?.dispose();
    this.movementInput.detach();
    this.renderer?.setAnimationLoop(null);
    this.renderer?.dispose();
    this.renderer = null;
    this.scene = null;
    this.camera = null;
    this.player = null;
  }
}
