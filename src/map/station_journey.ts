import { busRoute, miniHeading, miniPosition, besideMini } from './bus_route';
import { standAngle, standPoint } from './bus_stand';
import { forecourt } from './railway';
import { stationRoad } from './nehru_nagar';
import * as T from 'three/webgpu';
import { asphaltRoad } from './asphalt';
import { daylight, finishModel } from './diorama';
import { rigGate } from './home_view';
import { updateNotices } from './construction_boards';
import { parking } from './home_plan.json';
import data from './mohanur.json';
import type { createHomeWalker } from '../player/home_walker';

const ease = T.MathUtils.smoothstep;
const point = ([x,z]: number[]) => new T.Vector3(x, 0, z);
const road = (id: string) => data.ways.find(w => w.id === id)!.points.map(point);
const pin = (id: string) => point(data.places.find(p => p.id === id)!.point);

// The two roads share a junction. Approach the station on its frontage,
// offset from the pin by the depth of the building and forecourt.
export function stationRoute() {
  const [junction, east] = road('346890454');
  const approach = new T.Line3(junction, east);
  const start = approach.closestPointToPoint(pin('14498370832'), true, new T.Vector3());
  const street = stationRoad.points.slice(3,-1).map(point);
  const end = street.at(-1)!;
  const before = junction.clone().lerp(start, 6 / junction.distanceTo(start));
  const after = junction.clone().lerp(street[0], 6 / junction.distanceTo(street[0]));
  const path = new T.CurvePath<T.Vector3>();
  path.add(new T.LineCurve3(start, before));
  path.add(new T.QuadraticBezierCurve3(before, junction, after));
  const final = new T.CurvePath<T.Vector3>();
  let from = after;
  for (const [i, bend] of street.slice(0,-1).entries()) {
    const next = i === street.length - 2 ? end : street[i+1];
    const approach = bend.clone().lerp(from, 4 / bend.distanceTo(from));
    const leave = bend.clone().lerp(next, 4 / bend.distanceTo(next));
    final.add(new T.LineCurve3(from, approach));
    final.add(new T.QuadraticBezierCurve3(approach, bend, leave));
    from = leave;
  }
  final.add(new T.LineCurve3(from, end));
  path.add(final);
  return path;
}

// Keep the car parallel to the porch pier until its rear clears the bay.
export function drivewayRoute(returning = false) {
  const path = new T.CurvePath<T.Vector3>();
  const start = point([parking.x, parking.z]);
  const bay = point([parking.x, 5.45]);
  const gate = point([4, 9.6]);
  const lane = point([returning ? 6.7 : 1.3, 11.9]);
  path.add(new T.LineCurve3(start, bay));
  path.add(new T.CubicBezierCurve3(bay, point([parking.x, 6.82]), point([4, 8.05]), gate));
  path.add(new T.QuadraticBezierCurve3(gate, point([4, 11.9]), lane));
  path.add(new T.LineCurve3(lane, point([returning ? 8 : -6, 11.9])));
  return path;
}

export const parked = new T.Vector3(5, 0, 10);
export function createJourney(
  house: T.Group, neighbours: T.Group, car: T.Group,
  walker: ReturnType<typeof createHomeWalker>, station: T.Scene,
  town: T.Scene, camera: T.OrthographicCamera, panel: HTMLElement,
  destination: 'station' | 'bus-stand' = 'station',
) {
  const home = new T.Scene();
  const setHomeTime = daylight(home, true);
  const gate = rigGate(house);
  house.traverse(o => {
    if (/^(Canopy|Foyer_deck|Veranda_lanterns|Terrace|Upper_walls|Residence|Limestone_terrace)/.test(o.name))
      o.visible = false;
  });
  [house, neighbours, car].forEach(finishModel);
  updateNotices(neighbours);
  home.add(house, neighbours, asphaltRoad());
  const route = stationRoute();
  const bus = destination === 'bus-stand' ? { out:busRoute(false), back:busRoute(true) } : undefined;
  // The bus stand is eastbound from the driveway. The station is westbound.
  const exit = drivewayRoute(!!bus);
  const parkingPath = drivewayRoute(true);
  const pullAway = new T.CurvePath<T.Vector3>();
  pullAway.add(new T.QuadraticBezierCurve3(point([5,16]), point([5,14]), point([1,14])));
  pullAway.add(new T.LineCurve3(point([1,14]), forecourt));
  const [straight, turn, final] = route.curves;
  const turnStart = straight.getLength();
  const turnEnd = turnStart + turn.getLength();
  // Compress time on the long straights and slow down through the junction.
  function roadProgress(seconds: number) {
    const total = turnEnd + final.getLength();
    const speed = turn.getLength();
    if (seconds < 3.5) {
      const t = seconds / 3.5;
      return (turnStart * t + (turnStart - speed * 3.5) * t * (1-t)) / total;
    }
    if (seconds < 4.5) return (turnStart + speed * (seconds - 3.5)) / total;
    const t = (seconds - 4.5) / 8.5;
    return (turnEnd + speed * 8.5 * t + (final.getLength() - speed * 8.5) * t*t*(3-2*t)) / total;
  }
  const entry = new T.CurvePath<T.Vector3>();
  entry.add(new T.LineCurve3(forecourt, point([1,14])));
  entry.add(new T.QuadraticBezierCurve3(point([1,14]), point([5,14]), parked));
  const shadow = new T.Mesh(new T.CircleGeometry(1,24),
    new T.MeshBasicMaterial({color:0x322520, transparent:true, opacity:.36, depthWrite:false}));
  shadow.rotation.x = -Math.PI/2;
  shadow.scale.set(1.08,2,1);
  shadow.position.y = .015;
  car.add(shadow);

  let time = 0;
  let current = station;
  const target = new T.Vector3();
  function shot(scene: T.Scene, focus: T.Vector3, span: number, yaw: number, tilt: number) {
    current = scene;
    if (car.parent !== scene) scene.add(car);
    const aspect = panel.clientWidth / Math.max(1,panel.clientHeight);
    camera.top = span / (2 * Math.min(1, aspect));
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    camera.position.set(Math.sin(yaw)*Math.cos(tilt), Math.sin(tilt), Math.cos(yaw)*Math.cos(tilt))
      .multiplyScalar(95).add(focus);
    camera.lookAt(focus);
  }
  function drive(path: T.Curve<T.Vector3>, u: number) {
    const p = path.getPointAt(u);
    const heading = path.getTangentAt(u);
    car.position.copy(p);
    car.rotation.y = Math.atan2(heading.x, heading.z);
    return heading;
  }
  function reset(returning = false) {
    time = 0;
    if (gate.open) gate.toggle();
    gate.update(2);
    if (returning) {
      finish();
      if (!bus) walker.root.position.set(7.65, .02, 10);
      returnDrive(0);
      return;
    }
    home.add(walker.root);
    walker.root.visible = true;
    walker.root.position.set(1.28,parking.height,5.94);
    update(0);
  }
  function finish() {
    station.add(car,walker.root);
    current = station;
    if (bus) {
      car.position.copy(miniPosition);
      car.rotation.y = miniHeading;
      walker.root.visible = true;
      doorStep(1.68,.2);
      return;
    }
    car.position.copy(parked);
    car.rotation.y = Math.PI;
    walker.root.visible = true;
    walker.root.position.set(6.55,.02,10);
    walker.animate(.2,0,0);
  }
  function doorStep(offset: number, dt: number) {
    const side = besideMini(offset);
    const p = walker.root.position;
    const last = p.clone();
    p.copy(standPoint(side.x,.01,side.z));
    walker.animate(dt,p.x-last.x,p.z-last.z);
  }

  function busShot(seconds:number, returning:boolean, dt:number) {
    const route = returning ? bus!.back : bus!.out;
    const {p,forward,label,yardView,toBay} = route.sample(seconds);
    car.position.copy(p);
    car.rotation.y = Math.atan2(forward.x,forward.z);
    const close = 1-ease(toBay,0,15);
    const road = ease(returning ? route.duration-seconds : seconds,0,4);
    target.copy(p).addScaledVector(forward,3*(1-close));
    target.y += close*.8;
    const span = T.MathUtils.lerp(25+24*road,24,yardView)-10*close;
    shot(town,target,span,T.MathUtils.lerp(.48,standAngle+.38,yardView),1.02+.077*close);
    if (returning && seconds<0) {
      walker.root.visible = seconds<-.23;
      doorStep(1.68-.64*ease(seconds,-1.1,-.3),dt);
    } else if (!returning && seconds>=route.duration+.2) {
      if (!walker.root.visible) {
        town.add(walker.root);
        walker.root.visible = true;
        doorStep(1.04,0);
      }
      doorStep(1.04+.64*ease(seconds-route.duration,.2,1),dt);
      if (seconds>=route.duration+1.3) return '';
    } else walker.root.visible = false;
    return toBay<8 ? 'Bus Stand · Auto stand' : label;
  }

  function roadShot(seconds: number, returning: boolean) {
    const t = roadProgress(returning ? 13 - seconds : seconds);
    const heading = drive(route, t);
    if (returning) {
      car.rotation.y += Math.PI;
      heading.negate();
    }
    car.position.y = .18;
    target.copy(car.position).addScaledVector(heading, 3);
    const wide = ease(t,0,.16)*(1-ease(t,.8,1));
    shot(town,target,28+29*wide,.48,1.02);
    return t < turnStart / route.getLength() ? 'Nehru Nagar' : 'Railway Station Road';
  }

  function returnDrive(dt: number) {
    time += dt;
    const p = walker.root.position;
    const homeStart = bus ? 1.1+bus.back.duration : 20;
    if (bus && time < homeStart) return busShot(time-1.1,true,dt);
    if (!bus && time < 7) {
      const last = p.x;
      p.x = 7.65 - 1.65 * ease(time, 0, 1.3);
      walker.animate(dt, p.x - last, 0);
      walker.root.visible = time < 1.4;
      // Reverse clear of the parking space, then steer out of the forecourt.
      if (time < 3.7) {
        car.position.z = parked.z + 6 * ease(time, 1.75, 3.55);
      } else {
        const t = (time - 3.7) / 3.3;
        drive(pullAway, t*t*(1.6-.6*t));
      }
      target.copy(car.position);
      target.z -= 2;
      shot(station, target, 13 + 9 * ease(time, 1, 6), .38, .94);
      return 'Mohanur Railway Station';
    }
    if (!bus && time < 20) return roadShot(time - 7, true);

    const elapsed = time - homeStart;
    const open = elapsed >= 1 && elapsed < 7.3;
    if (gate.open !== open) gate.toggle();
    gate.update(dt);
    if (elapsed < 3) {
      const t = elapsed / 3;
      car.position.set(-6 + 14 * t * (2 - t), 0, 11.9);
      car.rotation.y = Math.PI / 2;
    } else {
      drive(parkingPath, 1 - ease(elapsed, 3.2, 7.2));
      car.position.y = parking.height * (1 - ease(car.position.z, 7.8, 9.5));
    }
    if (elapsed >= 7.3) {
      if (!walker.root.visible) {
        home.add(walker.root);
        walker.root.visible = true;
        p.set(1.63, .1, parking.z);
      }
      const last = p.z;
      p.x = 1.63 - .35 * ease(elapsed, 7.3, 7.75);
      p.z = parking.z + 1.85 * ease(elapsed, 7.6, 8.8);
      walker.animate(dt, 0, p.z - last);
    }
    target.copy(car.position);
    target.z += 2.3 * ease(elapsed, 3, 7);
    shot(home, target, 18 - 5 * ease(elapsed, 3, 7), .36, .91);
    return elapsed < 9 ? 'My House' : '';
  }

  function update(dt: number) {
    time += dt;
    const p = walker.root.position;
    if (time < 6.2) {
      if (time > 1.4 && !gate.open) gate.toggle();
      gate.update(dt);
      const last = p.z;
      p.z = 5.94 - 2.45 * ease(time,0,1.45);
      walker.animate(dt,0,p.z-last);
      walker.root.visible = time < 1.65;
      const t = T.MathUtils.clamp((time - 2.6)/3.6,0,1);
      drive(exit, t*t*(1.6-.6*t));
      car.position.y = parking.height * (1-ease(car.position.z,7.8,9.5));
      target.copy(car.position);
      target.z += 1.6*(1-t);
      shot(home,target,12+6*t,.36,.91);
      return 'My House';
    }
    if (bus) return busShot(time-6.2,false,dt);
    if (time < 19.2) return roadShot(time - 6.2, false);
    const t = T.MathUtils.clamp((time-19.2)/5.2,0,1);
    drive(entry, t + t*t - t*t*t);
    const settle = ease(time,23,25.7);
    target.copy(car.position);
    const approach = ease(parked.z, 3, 12);
    target.x += 1.55 * settle;
    target.z -= 3 + (7 * approach - 3) * settle;
    target.y = 1 + 2 * approach * settle;
    const tilt = Math.atan2(40 - 19 * approach, 44);
    shot(station, target, T.MathUtils.lerp(23, 16 + 8 * approach, settle),
      .48 * (1-settle), T.MathUtils.lerp(.94, tilt, settle));
    if (time > 24.8) {
      if (!walker.root.visible) {
        station.add(walker.root);
        walker.root.visible = true;
        p.set(6.04,.02,10);
      }
      const last = p.x;
      p.x = 6.04 + .51*ease(time,24.8,25.45);
      walker.animate(dt,p.x-last,0);
    }
    return time < 25.8 ? 'Mohanur Railway Station' : '';
  }
  return { reset, update, returnDrive, finish, setHomeTime, get scene() { return current; } };
}
