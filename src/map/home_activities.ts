import type { Activity, createNeeds } from '../player/needs';
import * as T from 'three/webgpu';
import type { createHomeWalker } from '../player/home_walker';
import { planX as x, planZ as z, roomAt } from './house_plan';
import { fixtures } from './home_plan.json';
import { advanceSleep, secondsPerHour, sleepHoursPerSecond } from './world_clock';

const spots = {
  sofa: fixtures.sofa,
  rearBed: fixtures.rearBed,
  singleBed: fixtures.singleBed,
  tv: fixtures.desk,
  shower: [769, 401, 808, 474],
  stove: fixtures.stove,
};
type Spot = keyof typeof spots;

export function nearbySpot(p: T.Vector3) {
  if (p.y >= 0.28) return;
  const room = roomAt(p.x, p.z);
  if (!room) return;
  let nearest: Spot | undefined;
  let distance = 0.78;
  for (const key of Object.keys(spots) as Spot[]) {
    const [a, b, c, d] = spots[key];
    if (roomAt(x((a + c) / 2), z((b + d) / 2)) !== room) continue;
    if (key === 'stove' && p.z >= z(788)) continue;
    const gap = Math.hypot(
      Math.max(x(a) - p.x, p.x - x(c), 0),
      Math.max(z(b) - p.z, p.z - z(d), 0),
    );
    if (gap < distance) {
      nearest = key;
      distance = gap;
    }
  }
  return nearest;
}

export function createActivities(walker: ReturnType<typeof createHomeWalker>, needs: ReturnType<typeof createNeeds>) {
  const effects = new T.Group();
  const screen = document.createElement('canvas');
  screen.width = 256;
  screen.height = 144;
  const ctx = screen.getContext('2d')!;
  const texture = new T.CanvasTexture(screen);
  texture.colorSpace = T.SRGBColorSpace;
  const tv = new T.Mesh(new T.PlaneGeometry(1.42, 0.8), new T.MeshBasicMaterial({ map: texture }));
  tv.position.set(x(498), 1.49, z(689));
  tv.rotation.x = -0.36;
  effects.add(tv);
  let powered = false;
  let frame = -1;
  function broadcast(t: number) {
    ctx.fillStyle = '#202933';
    ctx.fillRect(0, 0, 256, 144);
    if (powered) {
      ctx.fillStyle = '#78ced6';
      ctx.fillRect(6, 6, 244, 132);
      ctx.fillStyle = '#ffda71';
      ctx.beginPath();
      ctx.arc(190, 47, 25, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.beginPath();
      ctx.rect(6, 6, 244, 132);
      ctx.clip();
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i ? '#317665' : '#80aa68';
        for (let j = -1; j < 5; j++) {
          ctx.beginPath();
          ctx.arc(j * 90 - ((t * (i + 1) * 15) % 90), 148 + i * 27, 78, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();
    }
    texture.needsUpdate = true;
  }
  broadcast(0);

  const water = new T.InstancedMesh(
    new T.SphereGeometry(0.022, 6, 4),
    new T.MeshBasicMaterial({ color: 0x8bdeff }),
    48,
  );
  const drop = new T.Object3D();
  drop.scale.y = 2.6;
  water.visible = false;
  effects.add(water);

  const dosa = new T.Mesh(
    new T.CylinderGeometry(0.19, 0.19, 0.018, 32),
    new T.MeshStandardMaterial(),
  );
  dosa.position.set(x(954), 1.02, z(751));
  dosa.visible = false;
  effects.add(dosa);
  const batter = new T.Color('#fff4cc'),
    toasted = new T.Color('#cc681c');
  let active: Exclude<Spot, 'tv'> | undefined;
  let elapsed = 0;
  let sleeping = false;
  let time = 0;
  function stop() {
    if (active) walker.stand();
    active = undefined;
    water.visible = dosa.visible = sleeping = false;
    elapsed = 0;
  }
  function toggleTV() {
    powered = !powered;
    broadcast(time);
  }
  function choices() {
    const spot = active ?? nearbySpot(walker.root.position);
    const remote = powered ? 'Turn TV off' : 'Turn TV on';
    if (!spot) return;
    if (spot === 'tv') return { label: remote, run: toggleTV };
    if (!active) {
      const label =
        spot === 'sofa'
          ? 'Sit on sofa'
          : spot === 'shower'
            ? 'Take a shower'
            : spot === 'stove'
              ? 'Cook dosa'
              : 'Lie down';
      return {
        label,
        run: () => {
          active = spot;
        },
      };
    }
    if (active === 'sofa') return { label: 'Stand up', run: stop, extra: remote, more: toggleTV };
    if (active === 'shower') return { label: 'Finish shower', run: () => {
      if (active === 'shower') needs.bathe();
      stop();
    } };
    if (active === 'stove')
      return { label: elapsed < 5 ? 'Cancel cooking' : 'Eat dosa', run: () => {
        if (active === 'stove' && elapsed >= 5) needs.eat();
        stop();
      } };
    if (sleeping) return { label: 'Wake up', run: stop };
    return {
      label: 'Get up',
      run: stop,
      extra: 'Sleep 8h',
      more: () => {
        sleeping = true;
        elapsed = 0;
      },
    };
  }
  function update(dt: number) {
    time += dt;
    if (powered && frame !== Math.floor(time * 12)) {
      frame = Math.floor(time * 12);
      broadcast(time);
    }
    if (!active) return false;
    if (sleeping) advanceSleep(Math.min(dt, 4 - elapsed) * (sleepHoursPerSecond - 1 / secondsPerHour));
    elapsed += dt;
    if (sleeping && elapsed >= 4) stop();
    else if (active === 'sofa') walker.pose('sit', x(494), z(956), elapsed);
    else if (active === 'shower') {
      walker.pose('wash', x(789), z(436), elapsed);
      water.visible = true;
      for (let i = 0; i < water.count; i++) {
        const f = (i / 48 + elapsed * 1.6) % 1;
        const r = 0.06 + f * 0.4;
        drop.position.set(
          x(803) - 0.16 * f + r * Math.cos(i * 2.4),
          1.66 - 1.44 * f,
          z(409) + 0.32 * f + r * Math.sin(i * 2.4),
        );
        drop.updateMatrix();
        water.setMatrixAt(i, drop.matrix);
      }
      water.instanceMatrix.needsUpdate = true;
    } else if (active === 'stove') {
      walker.pose('cook', x(893), z(749), Math.min(elapsed, 5));
      dosa.visible = true;
      dosa.scale.setScalar(Math.min(1, 0.3 + elapsed));
      dosa.material.color.lerpColors(batter, toasted, Math.min(1, elapsed / 5));
      const flip = T.MathUtils.clamp((elapsed - 2.5) * 1.8, 0, 1);
      dosa.rotation.z = Math.PI * flip;
      dosa.position.y = 1.02 + 0.32 * Math.sin(Math.PI * flip);
    } else if (active) {
      const [a, b, c, d] = spots[active];
      walker.pose('lie', x((a + c) / 2) + 0.76, z((b + d) / 2), elapsed);
    }
    return true;
  }
  function activity(): Activity | undefined {
    if (!active) return;
    if (active === 'sofa') return powered ? 'watching' : 'sitting';
    if (active === 'stove') return 'cooking';
    if (active === 'shower') return 'showering';
    return sleeping ? 'sleeping' : 'lying';
  }
  return { effects, choices, update, stop, activity, sleepRemaining: () => 4 - elapsed };
}
