import {streetEdge, pavement} from './neighbours';
import * as T from 'three/webgpu';
import { parking } from './home_plan.json';
import { floorAt } from '../player/home_walker';
import type { MovementAxes } from '../player/KeyboardMovementInput';

// Axis-aligned obstacles in the driveway and along the street.
const barriers = [
  [-streetEdge, 1.93, 7.7, pavement],
  [7.05, streetEdge, 7.7, pavement],
  [-streetEdge, 0.84, 0, 7.7],
  [7.05, streetEdge, 0, 7.7],
  [3.64, 5.74, 0, 3.62],
  [3.65, 3.99, 4.74, 5.09],
  [5.05, 6.15, 4.48, 5.56],
  // Open gate leaves. Keep the left side clear of the diagonal return.
  [0, 0.95, 6.05, 7.12],
  [0, 1.55, 7.12, 7.7],
  [7.04, 7.6, 5.35, 8.4],
];
const width = 0.97,
  length = 1.84; // half extents including mirrors
export function canDrive(x: number, z: number, yaw: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const dx = width * Math.abs(c) + length * Math.abs(s);
  const dz = length * Math.abs(c) + width * Math.abs(s);
  if (Math.abs(x) + dx > streetEdge || z + dz > 15 || z - dz < 1.63) return false;
  // Separating axes of the rotated car and each obstacle.
  for (const [l, r, b, f] of barriers) {
    if (x + dx <= l || x - dx >= r || z + dz <= b || z - dz >= f) continue;
    const u = x - (l + r) / 2,
      v = z - (b + f) / 2;
    const w = (r - l) / 2,
      h = (f - b) / 2;
    if (Math.abs(u * c - v * s) > width + w * Math.abs(c) + h * Math.abs(s)) continue;
    if (Math.abs(u * s + v * c) > length + w * Math.abs(s) + h * Math.abs(c)) continue;
    return false;
  }
  return true;
}

export function vehicle(car: T.Group) {
  const p = car.position;
  p.set(parking.x, parking.height, parking.z);
  let speed = 0,
    assist = true,
    driving = false;
  function distance(x: number, z: number) {
    const c = Math.cos(car.rotation.y),
      s = Math.sin(car.rotation.y);
    const a = x - p.x,
      b = z - p.z;
    return Math.hypot(
      Math.max(0, Math.abs(a * c - b * s) - 0.92),
      Math.max(0, Math.abs(a * s + b * c) - length),
    );
  }
  function exit(player: T.Vector3, blocked: (x: number, z: number) => boolean) {
    const c = Math.cos(car.rotation.y),
      s = Math.sin(car.rotation.y);
    for (const [side, end] of [
      [-1.52, 0],
      [1.52, 0],
      [-1.5, 1],
      [1.5, 1],
      [0, 2.43],
      [0, -2.43],
      [-1.5, -1],
      [1.5, -1],
    ]) {
      const x = p.x + side * c + end * s,
        z = p.z - side * s + end * c;
      const y = floorAt(x, z);
      if (y === undefined || y > 0.14 || blocked(x, z)) continue;
      player.set(x, y, z);
      driving = false;
      speed = 0;
      return true;
    }
    return false;
  }
  function drive(dt: number, axes: MovementAxes) {
    const steer = Math.sign(axes.strafe);
    if (steer && (axes.forward || speed)) assist = false;
    const target = axes.forward > 0 ? 5.4 : axes.forward < 0 ? -3.2 : 0;
    const step = dt * (target === 0 || target * speed < 0 ? 10 : 5);
    speed += T.MathUtils.clamp(target - speed, -step, step);
    const steps = Math.max(1, Math.ceil(Math.abs(speed * dt) / 0.035));
    for (let i = 0; i < steps; i++) {
      const ds = (speed * dt) / steps;
      if (!ds) break;
      let yaw = car.rotation.y - steer * ds * 0.58;
      let x = p.x + ds * Math.sin(yaw),
        z = p.z + ds * Math.cos(yaw);
      if (assist) {
        // Ease across to the gate centre after passing the porch pier.
        const t = T.MathUtils.clamp((z - 5.45) / 5, 0, 1);
        x = parking.x + 2.02 * t * t * (3 - 2 * t);
        yaw = Math.atan((2.02 * 6 * t * (1 - t)) / 5);
        if (t === 1) assist = false;
      }
      if (!canDrive(x, z, yaw)) {
        speed = 0;
        return false;
      }
      p.set(x, parking.height * (1 - T.MathUtils.smoothstep(z, 7.8, 9.5)), z);
      car.rotation.y = yaw;
    }
    return true;
  }
  return {
    position: p,
    parkAtHome() {
      p.set(parking.x, parking.height, parking.z);
      car.rotation.y = 0;
      driving = false;
      assist = true;
      speed = 0;
    },
    distance,
    drive,
    exit,
    start() {
      driving = true;
    },
    get driving() {
      return driving;
    },
    get clearOfGate() {
      return (
        p.z +
          length * Math.abs(Math.cos(car.rotation.y)) +
          width * Math.abs(Math.sin(car.rotation.y)) <
          5.39 || p.z - Math.hypot(width, length) > 8.45
      );
    },
  };
}
