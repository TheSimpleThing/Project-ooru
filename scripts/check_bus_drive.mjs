import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createServer} from 'vite';
import * as T from 'three/webgpu';
const server=await createServer({server:{middlewareMode:true,hmr:false,ws:false},appType:'custom'});
try {
  const load = name=>server.ssrLoadModule('/src/map/'+name+'.ts');
  const {busRoute,miniPosition,miniHeading,besideMini}=await load('bus_route');
  const {standPoint,standAngle}=await load('bus_stand');
  const {standSpace}=await load('stand_space');
  const {createRoster}=await load('stand_roster');
  const staff=createRoster()(0).workers;
  const space=standSpace(staff,false);
  const parkedSpace=standSpace(staff);
  const door=besideMini(1.68);
  assert.ok(!parkedSpace.blocked(door.x,door.z));
  assert.ok(parkedSpace.nearby(door.x,door.z).some(item=>item.title==='Mini Cooper'));
  const {ways}=JSON.parse(readFileSync('src/map/mohanur.json'));
  const lines=ways.filter(w=>['346890454','341411871','22837271','965508063','341411870'].includes(w.id))
    .flatMap(w=>w.points.slice(1).map(([x,z],i)=>new T.Line3(new T.Vector3(w.points[i][0],0,w.points[i][1]),new T.Vector3(x,0,z))));
  for(const returning of [false,true]) {
    const route=busRoute(returning);
    console.log(returning?'Return':'Outbound',route.length,route.duration);
    const park=route.sample(returning?0:route.duration);
    assert.ok(park.p.distanceTo(miniPosition)<.02);
    assert.ok(park.forward.dot(new T.Vector3(Math.sin(miniHeading),0,Math.cos(miniHeading)))>.9999);
    let maxGap=0;
    for (let tick=0;tick<=Math.ceil(route.duration*60);tick++) {
      const {p,forward,label}=route.sample(tick/60);
      const local=p.clone().sub(standPoint(0,0,0)).applyAxisAngle(new T.Vector3(0,1,0),-standAngle);
      if (label==='Mohanur Bus Stand'||label==='Auto stand · Exit') {
        if(local.z< -48 || local.z>37)continue;
        const yaw=Math.atan2(forward.x,forward.z)-standAngle;
        for(const side of [-.97,0,.97])for(let along=-1.84;along<=1.85;along+=.46) {
          const x=local.x+side*Math.cos(yaw)+along*Math.sin(yaw);
          const z=local.z-side*Math.sin(yaw)+along*Math.cos(yaw);
          assert.ok(!space.blocked(x,z),'Mini clearance at '+[tick,local.x,local.z,x,z]);
        }
      } else {
        const flat=p.clone().setY(0);
        const gap=Math.min(...lines.map(l=>l.closestPointToPoint(flat,true,new T.Vector3()).distanceTo(flat)));
        maxGap=Math.max(maxGap,gap);
        assert.ok(gap<2.1,'Off mapped roads at '+[p.x,p.z,gap]);
      }
    }
    console.log('Maximum road deviation',maxGap);
  }
  const {createJourney,drivewayRoute}=await load('station_journey');
  const house=new T.Group(), town=new T.Scene(), car=new T.Group();
  for (const finish of ['jade','iron']) {
    const mesh = new T.Mesh(new T.BufferGeometry().setIndex(Array(15).fill(0)));
    mesh.name = 'Arched_ironwork_|_' + finish;
    house.add(mesh);
  }
  const walker={root:new T.Group(),animate(){}};
  const ctx=new Proxy({},{get:()=>()=>{}});
  globalThis.document={createElement:()=>({getContext:()=>ctx})};
  const trip=createJourney(house,new T.Group(),car,walker,town,town,
    new T.OrthographicCamera(),{clientWidth:960,clientHeight:620},'bus-stand');
  delete globalThis.document;
  for(const returning of [false,true]) {
    trip.reset(returning);
    let last=trip.scene, transitions=0;
    for(let i=0;i<3000;i++) {
      const label=returning ? trip.returnDrive(1/60) : trip.update(1/60);
      if(trip.scene!==last) transitions++;
      last=trip.scene;
      if(!label) break;
    }
    assert.equal(transitions,1);
    assert.ok(walker.root.visible);
    if(returning) assert.ok(car.position.distanceTo(drivewayRoute().getPointAt(0).setY(.13))<.01);
    else {
      assert.ok(car.position.distanceTo(miniPosition)<.02);
      assert.ok(walker.root.position.distanceTo(standPoint(door.x,.01,door.z))<.01);
    }
  }
  console.log('Both Mini Cooper timelines and parking handoffs passed.');
}finally{await server.close()}
