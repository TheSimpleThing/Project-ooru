import {
  BoxGeometry,
  ConeGeometry,
  CylinderGeometry,
  Group,
  Mesh,
  MeshStandardMaterial,
  SphereGeometry,
} from 'three/webgpu';

const greenWall = new MeshStandardMaterial({ color: 0x3d9a4a, roughness: 0.9 });
const yellowWall = new MeshStandardMaterial({ color: 0xe6d15a, roughness: 0.92 });
const beigeTerrace = new MeshStandardMaterial({ color: 0xd8c4a0, roughness: 0.88 });
const roofMetal = new MeshStandardMaterial({ color: 0x6e7570, roughness: 0.55, metalness: 0.25 });
const concrete = new MeshStandardMaterial({ color: 0xb7b3ab, roughness: 0.95 });
const trunk = new MeshStandardMaterial({ color: 0x6d4c2d, roughness: 0.9 });
const palm = new MeshStandardMaterial({ color: 0x2f7d3a, roughness: 0.85 });
const foliage = new MeshStandardMaterial({ color: 0x1f7a38, roughness: 0.9 });
const blossom = new MeshStandardMaterial({ color: 0xe86b9a, roughness: 0.8 });

/**
 * Stylized low-poly stand-in for House_001.
 * Local origin is on the ground at the plot center.
 * +Z is the street front (gate and driveway).
 */
export function createHouse001Blockout(): Group {
  const house = new Group();
  house.name = 'House_001_blockout';

  addBox(house, 7.2, 2.6, 5.2, 0, 1.3, -0.6, greenWall, 'walls');
  addBox(house, 7.4, 0.18, 5.4, 0, 2.7, -0.6, beigeTerrace, 'terrace-slab');
  addBox(house, 7.4, 0.55, 0.16, 0, 3.05, 2.0, beigeTerrace, 'parapet-front');
  addBox(house, 7.4, 0.55, 0.16, 0, 3.05, -3.2, beigeTerrace, 'parapet-back');
  addBox(house, 0.16, 0.55, 5.2, -3.6, 3.05, -0.6, beigeTerrace, 'parapet-left');
  addBox(house, 0.16, 0.55, 5.2, 3.6, 3.05, -0.6, beigeTerrace, 'parapet-right');

  addBox(house, 0.22, 2.1, 0.22, -2.6, 1.05, 2.15, greenWall, 'column-left');
  addBox(house, 0.22, 2.1, 0.22, 2.6, 1.05, 2.15, greenWall, 'column-right');

  const veranda = new Mesh(new BoxGeometry(6.4, 0.08, 2.2), roofMetal);
  veranda.name = 'veranda-roof';
  veranda.position.set(0, 2.35, 2.15);
  veranda.rotation.x = -0.22;
  house.add(veranda);

  addBox(house, 0.18, 1.15, 4.6, -4.15, 0.58, 0.2, yellowWall, 'compound-left');
  addBox(house, 2.4, 1.15, 0.18, -2.7, 0.58, 2.5, yellowWall, 'compound-front-left');
  addBox(house, 1.6, 1.15, 0.18, 3.15, 0.58, 2.5, yellowWall, 'compound-front-right');

  addBox(house, 0.08, 1.35, 0.7, -0.35, 0.68, 2.5, greenWall, 'gate-left');
  addBox(house, 0.08, 1.35, 0.7, 0.75, 0.68, 2.5, greenWall, 'gate-right');

  const drive = new Mesh(new BoxGeometry(2.4, 0.04, 2.4), concrete);
  drive.name = 'driveway';
  drive.position.set(0.2, 0.02, 3.55);
  house.add(drive);

  const palmTree = createCoconutTree();
  palmTree.position.set(-5.1, 0, 0.4);
  house.add(palmTree);

  const bush = createFloweringBush();
  bush.position.set(4.6, 0, 1.6);
  house.add(bush);

  return house;
}

function addBox(
  parent: Group,
  width: number,
  height: number,
  depth: number,
  x: number,
  y: number,
  z: number,
  material: MeshStandardMaterial,
  name: string,
): void {
  const mesh = new Mesh(new BoxGeometry(width, height, depth), material);
  mesh.name = name;
  mesh.position.set(x, y, z);
  parent.add(mesh);
}

function createCoconutTree(): Group {
  const tree = new Group();
  tree.name = 'coconut-tree';

  const stem = new Mesh(new CylinderGeometry(0.12, 0.18, 4.2, 6), trunk);
  stem.position.y = 2.1;
  tree.add(stem);

  for (let i = 0; i < 6; i += 1) {
    const frond = new Mesh(new ConeGeometry(0.18, 1.8, 4), palm);
    frond.position.y = 4.15;
    frond.rotation.z = 1.15;
    frond.rotation.y = (i / 6) * Math.PI * 2;
    tree.add(frond);
  }

  return tree;
}

function createFloweringBush(): Group {
  const bush = new Group();
  bush.name = 'flowering-bush';

  const canopy = new Mesh(new SphereGeometry(0.85, 8, 6), foliage);
  canopy.position.y = 0.7;
  canopy.scale.set(1.3, 0.9, 1);
  bush.add(canopy);

  const spots: Array<[number, number, number]> = [
    [0.3, 1.1, 0.2],
    [-0.35, 0.95, 0.15],
    [0.1, 0.8, 0.45],
  ];

  for (const [x, y, z] of spots) {
    const flower = new Mesh(new SphereGeometry(0.12, 6, 5), blossom);
    flower.position.set(x, y, z);
    bush.add(flower);
  }

  return bush;
}
