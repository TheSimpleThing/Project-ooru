import { tableLayout, chairs, can } from './hotel_kaveri';
import { besideMini, miniBay } from './bus_route';
import { autos, fleet, type Worker } from './stand_roster';

// Ground coordinates from build_bus_stand.py, independent of visual meshes.
const outline = [[-11,-30],[-5,-59],[6,-54],[5,-30],[10,-19],[28,12],
  [29,18],[-10,31],[-15,42],[-27,46],[-21,32],[-30,32]];
function onPaving(x: number,z: number) {
  let inside = false;
  for (let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const [a,b] = outline[i], [c,d] = outline[j];
    if ((b>z) !== (d>z) && x < a+(z-b)*(c-a)/(d-b)) inside = !inside;
  }
  return inside;
}

// Distance to the closest part of a rotated footprint, including long bus sides.
function rectangle(x: number,z: number,yaw: number,width: number,depth: number) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  return (px: number,pz: number) => {
    const dx = px-x, dz = pz-z;
    const a = Math.abs(dx*c-dz*s)-width/2;
    const b = Math.abs(dx*s+dz*c)-depth/2;
    return Math.max(a,b,0);
  };
}
type Distance = ReturnType<typeof rectangle>;
const west = Math.atan2(1,.3), east = -Math.atan2(1,.46);
const platform = rectangle(-16,0,west,64.6,8.1);
const shops = rectangle(17,-2,east,30.4,4.5);
export const standSpawn = besideMini(1.68);
export function standSpace(workers: Worker[], parked = true) {
  const obstacles: Distance[] = [];
  const items: {title:string; detail:string; distance:Distance}[] = [];
  function add(distance:Distance,title:string,detail:string,solid=true) {
    if (solid) obstacles.push(distance);
    items.push({distance,title,detail});
  }
  function frontage(x:number,z:number,yaw:number) {
    const c = Math.cos(yaw),s = Math.sin(yaw);
    return (u:number,v:number,w:number,d:number,turn=0) =>
      rectangle(x+u*c+v*s,z-u*s+v*c,yaw+turn,w,d);
  }
  const market = frontage(17,-2,east);
  const arcade = frontage(-16,0,west);
  obstacles.push(arcade(0,-2,64,4.2),market(0,-2,30,4.2));
  if (parked) add(rectangle(miniBay.x,miniBay.z,miniBay.yaw,1.94,3.68),
    'Mini Cooper','TN28JA2150 · Press F to drive home');
  fleet.forEach(([x,z,angle,route],i) => {
    const [driver,conductor] = workers.slice(i*2,i*2+2);
    add(rectangle(x,z,angle,2.68,11.38),'Bus '+(i+1)+' · '+route,
      'Driver · '+driver.name+'   /   Conductor · '+conductor.name);
  });
  const autoDrivers = workers.filter(w=>w.section==='Autos');
  autos.forEach(([x,z,a],i) => add(rectangle(x,z,a,1.48,2.58),
    'Auto '+(i+1),'Driver · '+autoDrivers[i].name+' · Auto stand by the exit'));
  ['Flower shop','Fruit shop','Hotel Kaveri','Public restroom'].forEach((name,i) => {
    const u = i*7.5-11.25;
    const staff = workers.filter(w=>w.location===name);
    add(market(u,.85,7.5,1.7),name,staff.map(w=>w.name+' · '+w.job).join('  /  '),false);
    if (i!==3) obstacles.push(market(u+.65,.77,4.9,1.35));
    for (const side of [-1,1]) obstacles.push(market(u+side*3.39,1.91,.1,.1));
  });
  tableLayout.forEach(({u,v,seated},i) => {
    add(market(u,v,1.2,.76),'Hotel Kaveri · Table '+(i+1),seated?'Three chairs':'Standing table');
    if (seated) for (const [du,dv] of chairs) obstacles.push(market(u+du,v+dv,.44,.45));
  });
  add(market(can.u,can.v,.54,.54),'Water can','Free drinking water · Unlimited refills');
  const routes = ['Namakkal','Trichy','Kattupudur','Karur','Vangal','Velur','Salem','Namakkal','Karur','Trichy'];
  const stores = ['Tea stall','Saran Mobiles','Cool drinks','Sweet shop','Bookshop'];
  routes.forEach((name,i) => {
    const u = 28.8-i*6.4;
    const rest = i===5 || i===6;
    add(arcade(u,1.86,6.4,3.72),'Bay '+(i+1)+' · '+name,
      rest ? 'Covered waiting area · Passenger benches' : stores[i%5]+' · Covered boarding platform',false);
    if (rest) obstacles.push(arcade(u,1.14,4,.54));
    else obstacles.push(arcade(u+1.58,.4,2.53,.78));
  });
  for (let i=0;i<=10;i++) obstacles.push(arcade(32-i*6.4,3.42,.46,.46));
  [-28,-21,-19.9,-13,-6,-5,2,7,13,14,21,27].forEach((u,i) =>
    add(arcade(u,2.37+.36*(i%2),.52,.38),'Passenger','Waiting along the covered platform'));
  [-26,-24,-9,-8,6,8,24,26].forEach((u,i) =>
    add(arcade(u,3.24,.52,1.7,-.49),'Scooter '+(i+1),'Two-wheeler parking · Platform side'));
  add(rectangle(12,20,0,3.3,3.3),'Shade tree','Raised seating beside the auto stand');
  add(rectangle(9,23.9,.32,40,.52),'Compound wall','The exit is at the end of the wall by the autos.');
  add(rectangle(0,-30,11/100,12,3),'Entrance','From Namakkal Road · SH95',false);
  add(rectangle(-16,32,.32,12,3),'Exit','Towards Paramathi Velur and Karur · MDR547',false);
  for (const w of workers) add(rectangle(w.x,w.z,0,.48,.4),w.name,w.job+' · '+w.location);
  return {
    floor(x:number,z:number) {
      if (platform(x,z)===0) return .23;
      if (shops(x,z)===0) return .21;
      return 0;
    },
    blocked(x:number,z:number) {
      if (z < -51 || z > 40 || (!onPaving(x,z) && platform(x,z)>0 && shops(x,z)>0)) return true;
      return obstacles.some(distance=>distance(x,z)<.28);
    },
    nearby(x:number,z:number) {
      return items.filter(item=>item.distance(x,z)<=2.35)
        .sort((a,b)=>a.distance(x,z)-b.distance(x,z));
    },
  };
}
