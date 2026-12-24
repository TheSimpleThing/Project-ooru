import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three/webgpu';
import { createServer } from 'vite';

const file = fs.readFileSync('public/assets/models/landmarks/mohanur_station.glb');
assert.equal(file.toString('ascii', 0, 4), 'glTF');
const model = JSON.parse(file.toString('utf8', 20, 20 + file.readUInt32LE(12)));
assert.equal(model.images.length, 6);
assert.ok(model.images.every(image => image.bufferView !== undefined));
for (const group of ['Crown', 'Offices', 'Shelter', 'Track', 'Platforms']) {
  assert.ok(model.nodes.some(node => node.name.startsWith(group + '_')), group);
}
const server = await createServer({
  server: { middlewareMode: true, hmr: false, ws: false },
  appType: 'custom',
});
try {
  const { stationBlocked } = await server.ssrLoadModule('/src/map/station_view.ts');
  const { createJourney, drivewayRoute, stationRoute, parked } = await server.ssrLoadModule('/src/map/station_journey.ts');
  const { canDrive } = await server.ssrLoadModule('/src/map/driving.ts');
  const { floorAt } = await server.ssrLoadModule('/src/player/home_walker.ts');
  assert.equal(floorAt(1.28, 5.34), .1);
  for (const returning of [false, true]) {
    const exit = drivewayRoute(returning);
    for (let i = 0; i <= 2000; i++) {
      const p = exit.getPointAt(i / 2000);
      const d = exit.getTangentAt(i / 2000);
      assert.ok(canDrive(p.x, p.z, Math.atan2(d.x, d.z)), 'Driveway clearance at ' + i);
    }
  }
  const { lanes, stationRoad, addNeighbourhood } = await server.ssrLoadModule('/src/map/nehru_nagar.ts');
  const { ways, places } = JSON.parse(fs.readFileSync('src/map/mohanur.json'));
  const streets = [...ways.filter(w => w.kind === 'road' && w.id !== stationRoad.id), stationRoad, ...lanes];
  function distance(x, z, way) {
    return Math.min(...way.points.slice(1).map(([c,d], i) => {
      const [a,b] = way.points[i];
      const u = c-a, v = d-b;
      const t = Math.max(0, Math.min(1, ((x-a)*u+(z-b)*v)/(u*u+v*v)));
      return Math.hypot(x-a-t*u,z-b-t*v);
    }));
  }
  for (const lane of lanes) {
    for (const [x,z] of [lane.points[0], lane.points.at(-1)]) {
      assert.ok(streets.some(w => w !== lane && distance(x,z,w) < .01), lane.id);
    }
  }
  const roofs = [];
  addNeighbourhood((x,y,z,w,h,d) => {
    if (h === .25) roofs.push([x,z,w,d]);
  }, () => {}, () => {}, () => true);
  assert.deepEqual(roofs[0].slice(0,2), places.find(p => p.name === 'My House').point);
  const route = stationRoute();
  const frontage = ways.find(w => w.id === '346890454');
  for (let i = 0; i <= 1500; i++) {
    const {x,z} = route.getPointAt(i / 1500);
    assert.ok(Math.min(distance(x,z,frontage),distance(x,z,stationRoad)) < 2, 'Road alignment at ' + i);
  }
  console.log(lanes.length, 'lanes,', roofs.length, 'roofs,', Math.round(route.getLength()), 'm drive');
  assert.ok(route.getLength() > 530 && route.getLength() < 600);
  assert.ok(route.getPointAt(0).distanceTo({ x:-47.44, y:0, z:-546.85 }) < 15);
  const { stationLocal, forecourt, alignTrack, trackOffsets } =
    await server.ssrLoadModule('/src/map/railway.ts');
  // The cut now occurs at the forecourt entrance, before the final parking turn.
  const end = route.getPointAt(1);
  const [x,z] = stationLocal(end.x, end.z);
  assert.ok(Math.hypot(x-forecourt.x,z-forecourt.z) < 1e-5);
  assert.equal(Object.keys(trackOffsets).length, 3);
  for (const [id,offset] of Object.entries(trackOffsets)) {
    const original = ways.find(w => w.id === id);
    const track = alignTrack(original).points;
    for (const i of [0,track.length-1]) {
      const [a,b] = original.points.at(i === 0 ? 0 : -1);
      assert.ok(Math.hypot(track[i][0]-a,track[i][1]-b) < 1e-5);
    }
    const local = track.map(p => stationLocal(...p));
    for (const side of [-1,1]) {
      assert.ok(local.some(([u,v]) => Math.hypot(u-side*62,v-offset) < 1e-5));
    }
    assert.ok(local.every(([u,v]) => Math.abs(u) >= 61.999 || Math.abs(v-offset) < 1e-5));
  }
  assert.ok(stationBlocked(parked.x, parked.z, false));
  assert.ok(!stationBlocked(parked.x + 1.55, parked.z, false));
  for (let z = 13; z >= -16; z -= .1) {
    assert.equal(stationBlocked(0, z, false), false, 'Entrance to Platform 1');
  }
  for (const x of [-40, 0, 3, 40]) {
    assert.ok(stationBlocked(x, -17, false));
    assert.ok(stationBlocked(x, -26, true));
    assert.ok(stationBlocked(x, -35, true));
    assert.ok(!stationBlocked(x, -28, true));
  }
  assert.ok(stationBlocked(6, -4, false));
  assert.ok(stationBlocked(6.8, -30.5, true));
  // Exercise both cutscene timelines without a GPU. Only the gate index
  // ranges and a no-op canvas for the driveway texture are needed here.
  const house = new T.Group();
  for (const finish of ['jade', 'iron']) {
    const mesh = new T.Mesh(new T.BufferGeometry().setIndex(Array(15).fill(0)));
    mesh.name = 'Arched_ironwork_|_' + finish;
    house.add(mesh);
  }
  const car = new T.Group(), station = new T.Scene(), town = new T.Scene();
  const walker = { root: new T.Group(), animate() {} };
  const ctx = new Proxy({}, { get: () => () => {} });
  globalThis.document = { createElement: () => ({ getContext: () => ctx }) };
  const trip = createJourney(house, new T.Group(), car, walker, station, town,
    new T.OrthographicCamera(), {clientWidth: 1024, clientHeight: 768});
  delete globalThis.document;
  for (const returning of [false, true]) {
    trip.reset(returning);
    let last = trip.scene, crossed = false;
    const previous = car.position.clone();
    for (let tick = 0; tick < 2000; tick++) {
      const label = returning ? trip.returnDrive(1/60) : trip.update(1/60);
      if (trip.scene !== last && (trip.scene === station || last === station)) {
        const world = last === town ? previous : car.position;
        const local = last === town ? car.position : previous;
        const [u,v] = stationLocal(world.x, world.z);
        assert.ok(Math.hypot(u-local.x,v-local.z) < .5, 'Continuous station transition');
        crossed = true;
      }
      last = trip.scene;
      previous.copy(car.position);
      if (!label) break;
    }
    assert.ok(crossed && walker.root.visible);
    assert.ok(car.position.distanceTo(returning ? drivewayRoute().getPointAt(0).setY(.13) : parked) < .01);
  }
  console.log('Station assets, platform edges, parking and both cutscene transitions passed.');
} finally {
  await server.close();
}
