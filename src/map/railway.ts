import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import data from './mohanur.json';

const [cx, cz] = data.places.find(p => p.id === '3533387280')!.point;
export const stationAngle = .89;
const c = Math.cos(stationAngle), s = Math.sin(stationAngle);
export const trackHalfLength = 62;
export const forecourtWidth = 4;
export const forecourt = new T.Vector3(-24, 0, 14);
export const stationPoint = (x: number, z: number) => [cx + c*x + s*z, cz - s*x + c*z];
export const stationLocal = (x: number, z: number) => [
  c*(x-cx) - s*(z-cz), s*(x-cx) + c*(z-cz),
];

// The Blender station spans 124 m. Ease the surveyed polylines into its
// three straight track beds, preserving the sidings outside the approaches.
export const trackOffsets: Record<string, number> = {
  '639244834': -19.2, '1459283137': -23.8, '639244833': -37.2,
};
type Way = (typeof data.ways)[number];
export function alignTrack(way: Way): Way {
  const offset = trackOffsets[way.id];
  if (offset === undefined) return way;
  const points = way.points.map(([x,z]) => stationLocal(x,z));
  const reversed = points[0][0] > points.at(-1)![0];
  if (reversed) points.reverse();
  const aligned = points.filter(([x]) => Math.abs(x) > 130);
  for (const side of [-1,1]) {
    const at = side * 130;
    const i = points.findIndex(([x]) => x >= at);
    const [a,b] = points[i-1], [d,e] = points[i];
    const z = b + (at-a)*(e-b)/(d-a);
    for (const t of [0,.25,.5,.75,1]) {
      aligned.push([side*(trackHalfLength+(130-trackHalfLength)*t), offset + (z-offset)*t*t*(2-t)]);
    }
  }
  aligned.sort((a,b) => a[0]-b[0]);
  if (reversed) aligned.reverse();
  return {...way, points: aligned.map(([x,z]) => stationPoint(x,z))};
}

let asset: Promise<T.Group> | undefined;
export function stationModel() {
  asset ??= new GLTFLoader().loadAsync('/assets/models/landmarks/mohanur_station.glb')
    .then(gltf => gltf.scene)
    .catch(error => { asset = undefined; throw error; });
  // Separate object visibility for the walkable cutaway and full map.
  return asset.then(model => model.clone());
}

// Painted bay dividers share the station's local coordinates in both views.
export function parkingLines(height: number) {
  const lines = new T.InstancedMesh(new T.PlaneGeometry(.13, 4.6).rotateX(-Math.PI/2),
    new T.MeshLambertMaterial({ color: '#fff1cc' }), 6);
  lines.name = 'Station parking lines';
  [-10,-7,-4,3.5,6.5,9.5].forEach((x,i) => {
    lines.setMatrixAt(i, new T.Matrix4().makeTranslation(x,height,9.55));
  });
  return lines;
}

export async function addMapStation(parent: T.Group) {
  const model = await stationModel();
  model.position.set(cx, .95, cz);
  model.rotation.y = stationAngle;
  model.traverse(part => {
    if (part.name === 'Apron_d7bf9c' || part.name.startsWith('Grove_')) {
      part.position.y -= .835;
    }
  });
  model.add(parkingLines(.135 - model.position.y));
  parent.add(model);
}
