import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { Group } from 'three/webgpu';
import { createServer } from 'vite';

const server = await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
const store = new Map();
globalThis.localStorage = {getItem:key=>store.get(key)??null,setItem:(key,value)=>store.set(key,value)};
try {
  const {createOrders,menu,prices,tableLayout,chairs,hotelPoint,inHotel,can} = await server.ssrLoadModule('/src/map/hotel_kaveri.ts');
  const {createRoster} = await server.ssrLoadModule('/src/map/stand_roster.ts');
  const {standSpace} = await server.ssrLoadModule('/src/map/stand_space.ts');
  const {advanceSleep} = await server.ssrLoadModule('/src/map/world_clock.ts');
  const {createNeeds} = await server.ssrLoadModule('/src/player/needs.ts');
  const file=readFileSync('public/assets/models/props/hotel_kaveri.glb');
  const glb=JSON.parse(file.toString('utf8',20,20+file.readUInt32LE(12)));
  for(const id of ['Water','Chair','Dining','Standing','WaterCan','DosaTawa','BarottaTawa',...menu.map(m=>m[0])])
    assert.ok(glb.nodes.some(n=>n.name===id),id);
  assert.equal(tableLayout.length,4);
  assert.equal(tableLayout.filter(t=>t.seated).length*chairs.length,6);
  const space=standSpace(createRoster()(0).workers);
  for (const {u,v,seated} of tableLayout) {
    const p = hotelPoint(u,v);
    assert.ok(space.blocked(p.x,p.z));
    for (const [du,dv] of seated?chairs:chairs.slice(0,1)) {
      const seat=hotelPoint(u+du,v+dv);
      assert.equal(space.blocked(seat.x,seat.z),seated);
      assert.ok(inHotel(seat.x,seat.z));
    }
  }
  const tap=hotelPoint(can.u,can.v+.86);
  assert.ok(inHotel(tap.x,tap.z) && !space.blocked(tap.x,tap.z));
  let orders=createOrders();
  assert.ok(orders.order('PlainDosa'));
  assert.ok(!orders.order('Coffee'));
  orders.finish();
  orders=createOrders();
  assert.ok(!orders.order('MasalaDosa'));
  const until=store.get('ooru.kaveri.nextMeal.v1');
  advanceSleep(4/60);
  for (const drink of ['Tea','Coffee','Tea']) {
    assert.ok(orders.order(drink));
    orders.finish();
    assert.equal(store.get('ooru.kaveri.nextMeal.v1'),until);
    assert.ok(!orders.order('Poori'));
  }
  const needs=createNeeds();
  Object.assign(needs.values,{health:60,fullness:30,energy:40,stamina:20});
  needs.eat();
  assert.equal(createNeeds().values.health,65);
  assert.equal(needs.values.fullness,78);
  needs.drink('Tea');
  needs.drink('Coffee');
  assert.equal(createNeeds().values.energy,82);
  needs.drink('Water');
  assert.equal(createNeeds().values.stamina,60);
  for (let i=0;i<100;i++) needs.drink('Water');
  assert.equal(needs.values.stamina,100);
  advanceSleep(1/60);
  for (const [id] of menu) {
    assert.ok(prices[id]>0);
    assert.ok(orders.order(id));
    assert.ok(!orders.order(id));
    orders.finish();
    advanceSleep(5/60);
  }
  const {diningShot}=await server.ssrLoadModule('/src/map/hotel_motion.ts');
  const {createHomeWalker}=await server.ssrLoadModule('/src/player/home_walker.ts');
  const load=bytes=>new GLTFLoader().parseAsync(Uint8Array.from(bytes).buffer,'');
  const hotel=await load(file);
  for (const variant of ['jairam','jairam_cap']) {
    const walker=createHomeWalker();
    walker.bind(await load(readFileSync('public/assets/models/characters/'+variant+'_diorama.glb')));
    walker.root.position.set(0,0,0);
    const model=new Group();
    model.add(walker.root,hotel.scene);
    for(const id of [...Object.keys(prices),'Water']) {
      const serving=hotel.scene.getObjectByName(id);
      const geometry=serving.geometry;
      serving.position.set(0,.79,-.5);
      const arm=walker.root.getObjectByName('Arm_-1');
      const original=arm.quaternion.clone();
      const shot=diningShot(walker.root,serving,id,Math.PI);
      for(const t of [0,.5,shot.consumeAt,shot.duration]) {
        shot.pose(t);
        model.updateMatrixWorld();
        model.traverse(obj=>assert.ok(obj.matrixWorld.elements.every(Number.isFinite),obj.name));
      }
      shot.dispose();
      assert.equal(model.children.length,2);
      assert.equal(serving.geometry,geometry);
      assert.ok(arm.quaternion.equals(original));
      assert.ok(walker.root.getObjectByName('Arm_-1_1').visible);
    }
  }
  console.log('Verified hotel props, prices, order cooldown, saved stats and dining animations for both outfits.');
} finally {await server.close();}
