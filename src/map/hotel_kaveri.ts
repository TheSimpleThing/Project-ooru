import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { elapsedHours, saveClock } from './world_clock';

// u runs along the shopfront, v points out across the apron.
export const marketAngle = -Math.atan2(1,.46);
const c = Math.cos(marketAngle), s = Math.sin(marketAngle);
export const tableLayout = [
  {u:2,v:4,seated:true},{u:5.45,v:4,seated:true},
  {u:2.35,v:6.04,seated:false},{u:4.73,v:6.04,seated:false},
];
export const standingHeight = .93;
export const chairs = [[0,.72,0],[-.9,0,-Math.PI/2],[.9,0,Math.PI/2]];
export const can = {u:.31,v:3.52};

export function hotelPoint(u:number,v:number) {
  return new T.Vector3(17+c*u+s*v,0,-2-s*u+c*v);
}
export function inHotel(x:number,z:number) {
  const u = (x-17)*c-(z+2)*s, v = (x-17)*s+(z+2)*c;
  return u>=-.48 && u<=7.63 && v>=0 && v<7.54;
}
export const menu = [
  ['PlainDosa','2 plain dosas','Coconut chutney & sambar'],
  ['MasalaDosa','1 masala dosa','Coconut chutney & sambar'],
  ['Barotta','Barotta','Salna'],
  ['Idli','2 idlis','Coconut chutney & sambar'],
  ['Poori','3 pooris','Potato curry'],
  ['Coffee','Coffee','1 cup'],
  ['Tea','Tea','1 cup'],
] as const;
export type Dish = typeof menu[number][0];
// Preview amounts only. Ordering never touches a balance.
export const prices: Record<Dish,number> = {
  PlainDosa: 40, MasalaDosa: 50, Barotta: 35, Idli: 20, Poori: 45, Coffee: 15, Tea: 10,
};
export const beverage = (item:Dish) => item==='Tea' || item==='Coffee';

export function createOrders() {
  const key = 'ooru.kaveri.nextMeal.v1';
  let until = 0, active: Dish | undefined;
  try {
    const value = Number(localStorage.getItem(key));
    if (Number.isFinite(value) && value<=elapsedHours()+5/60) until=value;
  } catch { /* Session only. */ }
  function remaining() { return Math.max(0,Math.ceil((until-elapsedHours())*3600)); }
  function order(item:Dish) {
    if (active || (!beverage(item) && remaining()>0)) return false;
    active = item;
    if (!beverage(item)) {
      until = elapsedHours()+5/60;
      saveClock();
      try { localStorage.setItem(key,String(until)); } catch { /* Session only. */ }
    }
    return true;
  }
  return {order,remaining,get active(){return active;},finish(){active=undefined;}};
}

export function addHotel(model:T.Group) {
  const hotel = new T.Group();
  hotel.name = 'Hotel Kaveri';
  hotel.position.set(17,0,-2);
  hotel.rotation.y = marketAngle;
  model.add(hotel);
  new GLTFLoader().load('/assets/models/props/hotel_kaveri.glb',({scene})=>{
    function place(name:string,u:number,h:number,v:number,yaw=0) {
      const obj = scene.getObjectByName(name)!.clone();
      obj.position.set(u,h,v);
      obj.rotation.y = yaw;
      hotel.add(obj);
      return obj;
    }
    for (const {u,v,seated} of tableLayout) {
      const table=place(seated?'Dining':'Standing',u,0,v);
      if (!seated) table.scale.y=standingHeight/1.09;
      if (seated) for(const [du,dv,a] of chairs) place('Chair',u+du,0,v+dv,a);
    }
    place('WaterCan',can.u,0,can.v);
    place('DosaTawa',2.83,1.271,.85);
    place('BarottaTawa',6.31,1.271,.85);
    for (const [id] of menu) place(id,0,0,0).visible=false;
    place('Water',can.u,.645,can.v+.49).visible=false;
  },undefined,error=>console.error('Hotel props unavailable',error));
}
