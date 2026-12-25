import {
  ConeGeometry,
  CylinderGeometry,
  BoxGeometry,
  DirectionalLight,
  DoubleSide,
  Group,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Scene,
} from 'three/webgpu';
import { daylight } from '../map/diorama';

export interface VillagePrototypeScene {
  scene: Scene;
  setLightingTime: (hour: number) => void;
}

/**
 * Milestone 1: a small stylized rural scene (ground, house, tree, basic lighting).
 * Gameplay logic stays out of this module — it only describes what exists in the world.
 */
export function createVillagePrototypeScene(): VillagePrototypeScene {
  const scene = new Scene();
  const sun = new DirectionalLight();
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.near = 1;
  sun.shadow.camera.far = 80;
  const shadowExtent = 22;
  sun.shadow.camera.left = -shadowExtent;
  sun.shadow.camera.right = shadowExtent;
  sun.shadow.camera.top = shadowExtent;
  sun.shadow.camera.bottom = -shadowExtent;
  const setLightingTime = daylight(scene, false, sun);

  const ground = new Mesh(
    new PlaneGeometry(48, 48),
    new MeshStandardMaterial({ color: 0x4caf50, roughness: 0.95 }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.receiveShadow = true;
  scene.add(ground);

  const house = createHouse();
  house.position.set(-2, 0, 1);
  scene.add(house);

  const tree = createTree();
  tree.position.set(5, 0, -3);
  scene.add(tree);

  return { scene, setLightingTime };
}

function createHouse(): Group {
  const house = new Group();

  const wallMaterial = new MeshStandardMaterial({
    color: 0xe8d4b8,
    roughness: 0.85,
  });
  const roofMaterial = new MeshStandardMaterial({
    color: 0xb5522a,
    roughness: 0.75,
  });

  const walls = new Mesh(new BoxGeometry(4, 2.4, 3.2), wallMaterial);
  walls.position.y = 1.2;
  walls.castShadow = true;
  walls.receiveShadow = true;
  house.add(walls);

  const roof = new Mesh(new ConeGeometry(3.1, 1.6, 4), roofMaterial);
  roof.position.y = 2.4 + 0.8;
  roof.rotation.y = Math.PI / 4;
  roof.castShadow = true;
  house.add(roof);

  return house;
}

function createTree(): Group {
  const tree = new Group();

  const trunk = new Mesh(
    new CylinderGeometry(0.22, 0.32, 1.6, 6),
    new MeshStandardMaterial({ color: 0x6d4c2d, roughness: 0.9 }),
  );
  trunk.position.y = 0.8;
  trunk.castShadow = true;
  tree.add(trunk);

  const foliage = new Mesh(
    new ConeGeometry(1.3, 2.8, 7),
    new MeshStandardMaterial({ color: 0x2e7d32, roughness: 0.8, side: DoubleSide }),
  );
  foliage.position.y = 2.4;
  foliage.castShadow = true;
  tree.add(foliage);

  return tree;
}
