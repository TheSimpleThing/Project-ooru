import { addBusStand, inBusStand } from './bus_stand';
import { addMapStation, alignTrack, forecourtWidth, stationLocal, trackHalfLength, trackOffsets } from './railway';
import { addNeighbourhood, inNeighbourhood, lanes, stationRoad } from './nehru_nagar';
import { daylight, palette } from './diorama';
import { worldHour } from './world_clock';
import * as T from 'three/webgpu';
import { addLandmarks } from './landmarks';
import { addBoards, roadsideSites } from './construction_boards';
import data from './mohanur.json';

type Way = (typeof data.ways)[number];
const widths: Record<string, number> = {
  primary: 12,
  secondary: 10,
  tertiary: 7,
  footway: 2,
  lane: 3.8,
};
const isLine = (w: Way) => w.kind === 'road' || w.kind === 'rail';
const width = (w: Way) => (w.kind === 'rail' ? 4 : (widths[w.road] ?? 5.5));

function inside(x: number, z: number, w: Way) {
  let hit = false;
  for (let i = 1; i < w.points.length; i++) {
    const [a, b] = w.points[i - 1],
      [c, d] = w.points[i];
    if (b > z !== d > z && x < a + ((c - a) * (z - b)) / (d - b)) hit = !hit;
  }
  return hit;
}

// Batch repeated shapes by geometry, with a separate color and transform per instance.
function batch(parent: T.Object3D, geometry: T.BufferGeometry) {
  const items: [T.Matrix4, T.Color][] = [];
  const temp = new T.Object3D();
  function add(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    color: string,
    angle = 0,
  ) {
    temp.position.set(x, y, z);
    temp.rotation.y = angle;
    temp.scale.set(w, h, d);
    temp.updateMatrix();
    items.push([temp.matrix.clone(), new T.Color(color)]);
  }
  function finish() {
    const mesh = new T.InstancedMesh(
      geometry,
      new T.MeshLambertMaterial(),
      items.length,
    );
    items.forEach(([matrix, color], i) => {
      mesh.setMatrixAt(i, matrix);
      mesh.setColorAt(i, color);
    });
    parent.add(mesh);
    items.length = 0;
  }
  return { add, finish };
}

function split(ways: Way[]) {
  return ways.filter(isLine).flatMap(way => way.points.slice(1).map(([x, z], index) => {
    const [a, b] = way.points[index];
    const len = Math.hypot(x - a, z - b);
    const r = way === stationRoad && index === way.points.length - 2 ? forecourtWidth / 2 : width(way) / 2;
    const height = way.road === 'lane' ? .12 : way.ref ? .21 : .15;
    return { way, a, b, len, u: (x - a) / len, v: (z - b) / len, r, height };
  })).filter(segment => segment.len > 0);
}

export const streets = split([...data.ways.filter(way => way.id !== stationRoad.id).map(alignTrack), stationRoad, ...lanes]);

export function buildTown() {
  const scene = new T.Scene();
  const sites = roadsideSites(streets);
  addBoards(scene, sites);
  const scenery = new T.Group();
  const skyTime = daylight(scene, false);
  const { staff, update: busTime } = addBusStand(scenery);
  const setLightingTime = (hour: number) => busTime(skyTime(hour));
  setLightingTime(worldHour());
  scene.add(scenery);
  void addMapStation(scenery).catch(error => console.error('Map station unavailable', error));
  const blocks = batch(scene, new T.BoxGeometry());
  const details = batch(scenery, new T.BoxGeometry());
  const shade = batch(
    scenery,
    new T.CircleGeometry(1, 10).rotateX(-Math.PI / 2),
  );
  const crowns = batch(scenery, new T.SphereGeometry(1, 7, 4));
  const box = blocks.add;
  box(0, -1, 0, 40000, 2, 40000, '#adaf75');
  const town = data.ways.find((w) => w.kind === 'residential')!;
  const zones = data.ways.filter((w) => !isLine(w) && w !== town);
  for (const way of [town, ...zones]) {
    const shape = new T.Shape(way.points.map(([x, z]) => new T.Vector2(x, -z)));
    const building = way.kind === 'building';
    const geometry = building
      ? new T.ExtrudeGeometry(shape, {
          depth: 7.8,
          bevelEnabled: true,
          bevelThickness: 0.16,
          bevelSize: 0.15,
          bevelSegments: 1,
        })
      : new T.ShapeGeometry(shape);
    const color = building
      ? '#d6916e'
      : way === town
        ? '#dec89e'
        : way.kind === 'railway'
          ? '#c9b18e'
          : '#f3d692';
    const mesh = new T.Mesh(geometry, new T.MeshLambertMaterial({ color }));
    mesh.rotation.x = -Math.PI / 2;
    mesh.position.y = way === town ? 0.03 : 0.065;
    mesh.name = 'way/' + way.id;
    scene.add(mesh);
  }

  // Keep the original order for the seeded scenery outside the edited area.
  const segments = split(data.ways);
  const revised = split([stationRoad, ...lanes]);
  for (const { way, a, b, len, u, v, r, height } of streets) {
    const rail = way.kind === 'rail';
    const major = !!way.ref;
    // Keep a low continuous track bed when illustrative scenery is hidden.
    const underStation = way.id in trackOffsets &&
      Math.abs(stationLocal(a+u*len/2,b+v*len/2)[0]) < trackHalfLength;
    const corridor = way.id in trackOffsets && Math.abs(stationLocal(a,b)[0]) < 470;
    const y = rail ? (underStation ? .115 : .34) : height;
    function strip(
      offset: number,
      height: number,
      depth: number,
      color: string,
      at = len / 2,
      length = len + 0.55 * r,
    ) {
      box(
        a + u * at - v * offset,
        height,
        b + v * at + u * offset,
        length,
        0.04,
        depth,
        color,
        -Math.atan2(v, u),
      );
    }
    strip(0, way.road === 'lane' ? .08 : 0.1, 2 * r + 1.8, corridor ? '#988977' : '#f7e5be');
    strip(
      0,
      y,
      2 * r,
      rail
        ? corridor ? '#685e59' : '#705449'
        : major
          ? '#465967'
          : way.road === 'lane' ? '#b69271'
          : way.road === 'footway'
            ? '#f3e6bf'
            : '#879188',
    );
    if (rail) {
      for (let i = .45; i < len; i += corridor ? .9 : 3)
        strip(0, y + .04, corridor ? 2.75 : 3.5, '#b39071', i, corridor ? .28 : .65);
      for (const side of [-1, 1]) strip(side * (corridor ? .87 : .84), y + .09, corridor ? .14 : .27, '#efe2c7');
    } else if (major) {
      for (let i = 3; i < len; i += 9)
        strip(0, y + 0.05, 0.38, '#eec57a', i, 4);
    }
  }
  function nearRoad(x: number, z: number, radius: number, roads = streets) {
    return roads.some(({ a, b, u, v, len, r }) => {
      const t = Math.max(0, Math.min(len, (x - a) * u + (z - b) * v));
      return (x - a - t * u) ** 2 + (z - b - t * v) ** 2 < (radius + r + 1) ** 2;
    });
  }
  addNeighbourhood(details.add,box,crowns.add, nearRoad);
  blocks.finish();

  // Deterministic illustrative infill with clearance from streets and mapped sites.
  let seed = 547;
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const occupied = addLandmarks(details.add);
  function clear(x: number, z: number, r: number) {

    if (
      zones.some(
        (zone) =>
          inside(x, z, zone) ||
          zone.points.some(([a, b]) => Math.hypot(x - a, z - b) < r),
      )
    )
      return false;
    if (
      occupied.some(([a, b, d]) => (x - a) ** 2 + (z - b) ** 2 < (r + d) ** 2)
    )
      return false;
    return !nearRoad(x, z, r, segments);
  }
  function replaced(x: number, z: number, radius: number) {
    const [along, across] = stationLocal(x,z);
    return (Math.abs(along) < 52 + radius && across > -50-radius && across < 22+radius)
      || inBusStand(x,z,radius) || inNeighbourhood(x,z) || nearRoad(x,z,radius,revised);
  }
  const walls = [
    palette.mango,
    '#8db6a1',
    palette.plaster,
    palette.rose,
    palette.blue,
    '#ead092',
  ];
  const pick = (palette: string[]) =>
    palette[Math.floor(random() * palette.length)];
  for (const { a, b, u, v, len, r, way } of segments) {
    if (way.kind === 'rail' || way.road === 'footway') continue;
    for (let t = 5; t < len; t += 16)
      for (const side of [-1, 1]) {
        const offset = side * (r + 10 + random() * 3);
        const x = a + t * u - v * offset,
          z = b + t * v + u * offset;
        if (!inside(x, z, town) || random() < 0.19 || !clear(x, z, 7.6))
          continue;
        occupied.push([x, z, 7.6]);
        const h = random() < 0.35 ? 7.8 : 4.6;
        const angle = -Math.atan2(v, u);
        const wall = pick(walls);
        const roof = pick(['#cc8a6a', '#f1dfc4', '#dcb69b']);
        if (replaced(x,z,7.6)) continue;
        const add = details.add;
        add(x + 1.4, 0.08, z - 1.4, 12, 0.02, 10, '#b99d77', angle);
        add(x, h / 2, z, 11, h, 9, wall, angle);
        add(
          x,
          h,
          z,
          11.6,
          0.55,
          9.6,
          roof,
          angle,
        );
        add(x + u * 3, h + 0.95, z + v * 3, 2, 1.5, 2, '#72888a', angle);
        // Shallow canopies and fascia follow each house's street-facing side.
        const faceX = v * side,
          faceZ = -u * side;
        const awning = h > 5 ? palette.jade : palette.clay;
        // Recessed terraces and painted cornices share the building batch.
        add(x, h - 0.34, z, 11.28, 0.22, 9.28, awning, angle);
        for (const edge of [-1, 1]) {
          add(x + faceX * edge * 4.55, h + 0.58, z + faceZ * edge * 4.55,
            11.48, 0.62, 0.36, palette.plaster, angle);
          add(x + u * edge * 5.56, h + 0.58, z + v * edge * 5.56,
            0.36, 0.62, 8.74, palette.plaster, angle);
          add(x + u * edge * 3 + faceX * 4.64, 1.03,
            z + v * edge * 3 + faceZ * 4.64, 2.04, 0.18, 0.42, awning, angle);
        }
        add(
          x + faceX * 5.13,
          3.7,
          z + faceZ * 5.13,
          9,
          0.24,
          1.52,
          awning,
          angle,
        );
        add(
          x + faceX * 5.8,
          3.49,
          z + faceZ * 5.8,
          9,
          0.22,
          0.17,
          palette.plaster,
          angle,
        );
        if (h > 5) {
          for (const k of [-3, 0, 3]) {
            add(
              x + u * k + faceX * 4.52,
              5.9,
              z + v * k + faceZ * 4.52,
              1.8,
              1.65,
              0.14,
              palette.shadow,
              angle,
            );
          }
        }
        for (const k of [-3, 0, 3]) {
          add(
            x + u * k + v * side * 4.52,
            1.8,
            z + v * k - u * side * 4.52,
            1.65,
            k ? 1.4 : 3.4,
            0.13,
            k ? '#38555b' : '#814f38',
            angle,
          );
        }
      }
  }
  for (let i = 0; i < 6200; i++) {
    const x = random() * 1780 - 740,
      z = random() * 2650 - 1510;
    if (!clear(x, z, 3.3)) continue;
    occupied.push([x, z, 3.3]);
    const h = 3 + random() * 4;
    const foliage = pick(['#488465', '#719953', '#538157', '#88ab55']);
    const rotation = random() * 3;
    if (replaced(x,z,3.3)) continue;
    details.add(x, h / 2, z, 1, h, 1, '#855f42');
    shade.add(x + 1.8, 0.06, z - 0.9, 3.5, 1, 2.7, '#8b8756', 0.45);
    crowns.add(
      x,
      h,
      z,
      2.5 + (h - 3) * 0.17,
      h * 0.59,
      2.78,
      foliage,
      rotation,
    );
  }
  details.finish();
  shade.finish();
  crowns.finish();
  return { scene, scenery, setLightingTime, staff, sites };
}
