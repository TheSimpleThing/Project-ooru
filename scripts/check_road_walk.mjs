import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
try {
  const { roadPoint } = await server.ssrLoadModule('/src/map/road_walk.ts');
  const { streets } = await server.ssrLoadModule('/src/map/town.ts');
  const { roadsideSites, frontagePoint } = await server.ssrLoadModule('/src/map/construction_boards.ts');
  const { lanes } = await server.ssrLoadModule('/src/map/nehru_nagar.ts');
  const { default: data } = await server.ssrLoadModule('/src/map/mohanur.json');
  const roads = streets.filter(segment => segment.way.kind === 'road');
  const sites = roadsideSites(streets);
  const gate = frontagePoint(3.75);
  const entrance = sites.find(site => site.home);
  assert.equal(entrance.id, '14498370832');
  assert.ok(Math.hypot(entrance.x - gate.x, entrance.z - gate.z) < entrance.radius);
  for (const offset of [-31, 0, 3.75, 31]) {
    const point = frontagePoint(offset);
    const spawn = roadPoint(point.x, point.z, true);
    assert.ok(Math.hypot(spawn.x - point.x, spawn.z - point.z) < .001);
  }
  assert.equal(sites.filter(site => !site.home).length, 26);
  for (const site of sites) {
    assert.ok(!['1106092622', '3533387280', '3485010302'].includes(site.id));
    const edge = roadPoint(site.x, site.z);
    const distance = Math.hypot(site.x - edge.x, site.z - edge.z);
    assert.ok(distance > 1.3 && distance < site.radius, site.name);
  }
  const ways = [...data.ways.filter(way => way.kind === 'road'), ...lanes];
  assert.deepEqual(new Set(roads.map(segment => segment.way.id)), new Set(ways.map(way => way.id)));
  for (const { a, b, u, v, len, r, height, way } of roads) {
    for (const along of [0, len / 2, len]) {
      for (const offset of [0, r - .3, .3 - r]) {
        const x = a + along * u - offset * v;
        const z = b + along * v + offset * u;
        const point = roadPoint(x, z);
        assert.equal(point.x, x, way.id);
        assert.equal(point.z, z, way.id);
        assert.ok(point.height > height);
      }
    }
  }
  const spawn = roadPoint(0, -115, true);
  assert.deepEqual(roadPoint(spawn.x, spawn.z), spawn);
  const edge = roadPoint(50000, 50000);
  assert.ok(edge.x < 50000 && edge.z < 50000);
  console.log(`Verified ${ways.length} roads and lanes, ${roads.length} walkable segments.`);
} finally {
  await server.close();
}
