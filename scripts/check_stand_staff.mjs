import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Raycaster, Vector3 } from 'three';
import { createServer } from 'vite';

const server = await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
try {
  const { createRoster } = await server.ssrLoadModule('/src/map/stand_roster.ts');
  const schedule = createRoster();
  const start = schedule(0);
  const names = (duty,role) => duty.workers.filter(w=>w.job===role).map(w=>w.name);
  const cleaner = duty => duty.workers.find(w=>w.model==='Cleaner').name;
  assert.equal(start.workers.length,29);
  assert.equal(new Set(start.workers.map(w=>w.name)).size,29);
  assert.equal(schedule(5.99),start);
  assert.notEqual(cleaner(schedule(6)),cleaner(start));
  const afternoon = schedule(13.99);
  assert.notEqual(cleaner(schedule(14)),cleaner(afternoon));
  let last = schedule(159.99);
  for (let i=1;i<=52;i++) {
    const next = schedule(i*168-8);
    assert.equal(next.week,i+1);
    assert.equal(cleaner(next),cleaner(last));
    for (const role of ['Driver','Conductor']) {
      const prev = names(last,role);
      const now = names(next,role);
      assert.equal(now.length,6);
      assert.deepEqual(new Set(now),new Set(prev));
      assert.ok(now.every((name,j)=>name!==prev[j]));
      assert.deepEqual(names(schedule(i*168+159.99),role),now);
    }
    last = schedule(i*168+159.99);
  }
  // Geometry only. Ignore the Tamil texture while loading the yard without a browser.
  globalThis.self = globalThis;
  globalThis.createImageBitmap = async () => ({width:1,height:1});
  const load = async path => {
    const file = readFileSync('public/assets/models/'+path+'.glb');
    return (await new GLTFLoader().parseAsync(file.buffer.slice(file.byteOffset,file.byteOffset+file.byteLength),'')).scene;
  };
  const yard = await load('landmarks/mohanur_bus_stand');
  const cast = await load('characters/stand_staff');
  for (const w of start.workers) {
    const mesh = cast.getObjectByName(w.model).clone();
    mesh.name = w.name;
    mesh.position.set(w.x,w.y,w.z);
    mesh.rotation.y = w.yaw;
    yard.add(mesh);
  }
  yard.updateMatrixWorld(true);
  const blocked = [];
  for (const w of start.workers) {
    const d = w.section==='Autos' ? 1.95 : 2.48;
    const eye = new Vector3(w.x+Math.sin(w.yaw)*d,w.y+1.64,w.z+Math.cos(w.yaw)*d);
    for (const h of [1,1.6]) {
      const dir = new Vector3(w.x,w.y+h,w.z).sub(eye).normalize();
      const first = new Raycaster(eye,dir,.23,4).intersectObject(yard,true)[0]?.object.name;
      if (first!==w.name) blocked.push([w.name,h,first]);
    }
  }
  assert.deepEqual(blocked,[]);
  console.log('Verified 52 weekly rotations, shift changes and 29 staff portraits.');
} finally { await server.close(); }
