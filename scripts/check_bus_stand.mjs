import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const bytes = readFileSync('public/assets/models/landmarks/mohanur_bus_stand.glb');
assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
const end = 20 + bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.toString('utf8', 20, end));
assert.equal(gltf.images.length, 1);
assert.ok(gltf.images[0].bufferView !== undefined);
const triangles = gltf.meshes.flatMap(mesh => mesh.primitives)
  .reduce((total, primitive) => total + gltf.accessors[primitive.indices].count / 3, 0);
assert.ok(triangles <= 20000, 'Keep the landmark within the initial triangle budget');
assert.equal(gltf.nodes.filter(node => /^Bus\d+_/.test(node.name) && node.name.endsWith('_293e4b')).length, 6);

// Each group must start in its own part of the packed Tamil sign sheet.
for (const [group, row] of [['Concourse', 0], ['Bazaar', 4], ['Fleet', 7]]) {
  const node = gltf.nodes.find(n => n.name === group + '_Signs');
  const primitive = gltf.meshes[node.mesh].primitives[0];
  const uv = gltf.accessors[primitive.attributes.TEXCOORD_0];
  const view = gltf.bufferViews[uv.bufferView];
  const offset = end + 8 + (view.byteOffset ?? 0) + (uv.byteOffset ?? 0);
  const top = Math.min(...Array.from({length: 4}, (_, i) =>
    bytes.readFloatLE(offset + i * (view.byteStride ?? 8) + 4)));
  assert.equal(Math.floor(top * 16), row, group);
}
console.log('Bus stand GLB verified', triangles, 'triangles,', bytes.length, 'bytes');
