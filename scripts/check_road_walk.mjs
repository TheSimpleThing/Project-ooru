import assert from 'node:assert/strict';
import { createServer } from 'vite';

const server = await createServer({ server: { middlewareMode: true, hmr: false, ws: false }, appType: 'custom' });
try {
  const { roadPoint } = await server.ssrLoadModule('/src/map/road_walk.ts');
  const { streets } = await server.ssrLoadModule('/src/map/town.ts');
  const { lanes } = await server.ssrLoadModule('/src/map/nehru_nagar.ts');
  const { default: data } = await server.ssrLoadModule('/src/map/mohanur.json');
  const roads = streets.filter(segment => segment.way.kind === 'road');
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
