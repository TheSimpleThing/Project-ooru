import * as T from 'three/webgpu';
import data from './mohanur.json';
import { stationRoad } from './nehru_nagar';
import { standPoint, standAngle } from './bus_stand';

// Leave the nose pointed down the open aisle to the MDR547 exit.
export const miniBay = {x:-9.35, z:25.25, yaw:Math.atan2(-3.6,6)};
export function besideMini(offset:number) {
  return { x:miniBay.x+offset*Math.cos(miniBay.yaw), z:miniBay.z-offset*Math.sin(miniBay.yaw) };
}
export const miniHeading = standAngle+miniBay.yaw;
export const miniPosition = standPoint(miniBay.x,0,miniBay.z);
const point = ([x,z]: number[]) => new T.Vector3(x,0,z);
const road = (id:string) => data.ways.find(w=>w.id===id)!.points.map(point);
const yard = (x:number,z:number) => standPoint(x,0,z).setY(0);
const ease = T.MathUtils.smoothstep;

export function busRoute(returning:boolean) {
  const [west,east] = road('346890454');
  const home = new T.Line3(west,east).closestPointToPoint(
    point(data.places.find(p=>p.id==='14498370832')!.point),true,new T.Vector3());
  const highway = road('22837271');
  const district = road('965508063');
  const entry = new T.Line3(highway[24],highway[23]).closestPointToPoint(yard(0,-61),true,new T.Vector3());
  const parking = yard(miniBay.x,miniBay.z);
  // Follow the same OSM vertices used by town.ts. The exit joins MDR547
  // at its junction with the side road, then turns up Railway Station Road.
  const points = returning ? [
    parking, yard(-11.75,29.25),yard(-15,33),yard(-18.4,41),
    ...district.slice(3,11), ...stationRoad.points.slice(1,3).map(point),home,
  ] : [
    home,...road('341411871'), ...highway.slice(24,29).reverse(),entry,
    yard(.9,-48),yard(1,-22),yard(-.2,-11),yard(-4.1,-3),
    yard(-5.1,8),yard(-5.75,19.25),parking,
  ];
  const junction = returning ? 4 : points.length-8;
  const path = new T.CurvePath<T.Vector3>();
  const marks = [0];
  let from = points[0];
  for (let i=1;i<points.length-1;i++) {
    const p = points[i], prev=points[i-1], next=points[i+1];
    const radius = Math.min(i===junction ? 8 : 5,.44*p.distanceTo(prev),.44*p.distanceTo(next));
    const a = p.clone().lerp(prev,radius/p.distanceTo(prev));
    const b = p.clone().lerp(next,radius/p.distanceTo(next));
    path.add(new T.LineCurve3(from,a));
    const bend = new T.QuadraticBezierCurve3(a,p,b);
    path.add(bend);
    marks.push(path.getLength()-bend.getLength()/2);
    from=b;
  }
  path.add(new T.LineCurve3(from,points.at(-1)!));
  const length = path.getLength();
  // Sample by distance. Compress the open stretches, brake before each
  // corner, and ease down to a complete stop beside the autos.
  const count = Math.ceil(length);
  const step = length/count;
  const at = (d:number) => path.getPoint(T.MathUtils.clamp(d/length,0,1));
  const heading = (d:number) => at(d+.45).sub(at(d-.45)).normalize();
  // Drive on the left of the dashed centre line on SH95 and MDR547.
  // Merge gently as the Mini reaches the narrower streets and gate turns.
  const mainStart = marks[returning ? junction : 8];
  const mainEnd = marks[returning ? 11 : junction];
  function lane(d:number) {
    const offset = (returning ? 1.65 : 1.9)*ease(d-mainStart,5,21)*ease(mainEnd-d,5,21);
    const p = at(d);
    if (offset) {
      const dir = heading(d);
      p.x += dir.z*offset;
      p.z -= dir.x*offset;
    }
    return p;
  }
  const speeds:number[] = [];
  for(let i=0;i<=count;i++) {
    const d=i*step;
    const toBay=returning ? d : length-d;
    const turn = heading(d-2).angleTo(heading(d+2));
    const limit = T.MathUtils.lerp(8,43,ease(toBay,returning?24:85,returning?52:112));
    speeds.push(Math.min(limit,Math.sqrt(9*toBay),Math.sqrt(48/Math.max(.01,turn))));
  }
  for(let i=1;i<=count;i++) speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i-1]**2+40*step));
  for(let i=count-1;i>=0;i--) speeds[i]=Math.min(speeds[i],Math.sqrt(speeds[i+1]**2+40*step));
  const times=[0];
  for(let i=1;i<=count;i++) times.push(times[i-1]+2*step/(speeds[i]+speeds[i-1]));
  const duration=times[count];
  function sample(seconds:number) {
    const t=T.MathUtils.clamp(seconds,0,duration);
    let low=0, high=count;
    while(high-low>1) {
      const mid=(low+high)>>1;
      if(times[mid]>t) high=mid;
      else low=mid;
    }
    const elapsed=t-times[low];
    const speed=T.MathUtils.lerp(speeds[low],speeds[high],elapsed/(times[high]-times[low]));
    const d=low*step+elapsed*(speeds[low]+speed)/2;
    const p=lane(d), forward=lane(d+.45).sub(lane(d-.45)).normalize();
    const toBay=returning ? d : length-d;
    const yardView=1-ease(toBay,10,returning?39:80);
    const highwayDistance=returning ? mainEnd-d : d-mainStart;
    p.y=.18+.06*ease(highwayDistance,-5,2);
    const label = returning
      ? d<marks[junction] ? 'Auto stand · Exit' : d<marks[11] ? 'MDR547' : d<marks[13] ? 'Railway Station Road' : 'Nehru Nagar'
      : d<marks[8] ? 'Nehru Nagar' : d<marks[junction] ? 'Mohanur–Namakkal Road · SH95' : 'Mohanur Bus Stand';
    return {p,forward,label,yardView,toBay};
  }
  return {sample,duration,length};
}
