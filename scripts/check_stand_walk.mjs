import assert from 'node:assert/strict';
import { createServer } from 'vite';
const server = await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const store = new Map();
globalThis.localStorage = {getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,v)};
try {
  const { createRoster } = await server.ssrLoadModule('/src/map/stand_roster.ts');
  const { standSpace,standSpawn } = await server.ssrLoadModule('/src/map/stand_space.ts');
  const schedule = createRoster();
  const day = schedule(0);
  assert.deepEqual(createRoster()(4),day);
  const evening = schedule(6);
  assert.deepEqual(evening.workers.slice(0,12),day.workers.slice(0,12));
  assert.deepEqual(createRoster()(11),evening);
  const night = schedule(159.99);
  const next = createRoster()(160);
  assert.equal(next.week,2);
  assert.ok(next.workers.slice(0,12).every((w,i)=>w.name!==night.workers[i].name));
  assert.deepEqual(next.workers.slice(12),night.workers.slice(12));
  assert.deepEqual(createRoster()(161),next);
  const space = standSpace(day.workers);
  assert.ok(!space.blocked(standSpawn.x,standSpawn.z));
  assert.ok(space.blocked(-8.7,-1));
  assert.ok(space.blocked(12,20));
  const visited = new Set(), seen = new Set();
  const queue = [[Math.round(standSpawn.x*4),standSpawn.z*4]];
  for (const [i,j] of queue) {
    const id = i*1000+j;
    if (visited.has(id)) continue;
    visited.add(id);
    const x=i/4,z=j/4;
    if (space.blocked(x,z)) continue;
    for (const item of space.nearby(x,z)) seen.add(item.title);
    queue.push([i-1,j],[i+1,j],[i,j-1],[i,j+1]);
  }
  const missing = day.workers.filter(w=>!seen.has(w.name));
  assert.deepEqual(missing,[]);
  for (const [prefix,count] of [['Bus ',6],['Auto ',5],['Bay ',10],['Scooter ',8]]) {
    assert.equal([...seen].filter(s=>s.startsWith(prefix)).length,count,prefix);
  }
  for (const name of ['Flower shop','Fruit shop','Hotel Kaveri','Public restroom','Entrance','Exit']) assert.ok(seen.has(name),name);
  console.log('Verified reloads, week boundary and access to',seen.size,'distinct nearby details.');
} finally { await server.close(); }
