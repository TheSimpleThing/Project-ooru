import * as T from 'three/webgpu';

// The character has rigid legs. Add an ankle pivot so the soles stay parallel
// to the floor while the trouser legs follow the hips.
export function bindStride(scene: T.Group, scale: number) {
  const torso = scene.getObjectByName('Body')!;
  // The exported left trouser primitive also carries part of the shirt collar.
  // Separate its disconnected triangles before animating the hip.
  const left = scene.getObjectByName('Leg_-1')!;
  const pants = scene.getObjectByName('Leg_-1_1') as T.Mesh;
  const indices = pants.geometry.index;
  const trim = scene.getObjectByName('Leg_-1_4');
  if (trim) torso.attach(trim);
  if (indices) {
    const collar: number[] = [],
      lower: number[] = [];
    for (let i = 0; i < indices.count; i += 3) {
      const target =
        pants.geometry.attributes.position.getY(indices.getX(i)) > 0.2 ? collar : lower;
      target.push(indices.getX(i), indices.getX(i + 1), indices.getX(i + 2));
    }
    if (collar.length) {
      const patch = pants.clone();
      patch.name = 'Collar';
      patch.geometry = pants.geometry.clone();
      patch.geometry.setIndex(collar);
      pants.geometry.setIndex(lower);
      patch.position.copy(left.position);
      torso.add(patch);
    }
  }
  const legs = [1, -1].map((side) => {
    const leg = scene.getObjectByName('Leg_' + side)!;
    const ankle = new T.Group(),
      foot = new T.Group();
    ankle.position.y = -0.31;
    ankle.add(foot);
    for (const child of [...leg.children]) {
      if (child.name === leg.name + '_1' || child.name === leg.name + '_4') continue;
      child.position.y += 0.31;
      foot.add(child);
    }
    leg.add(ankle);
    return { leg, ankle, foot, side };
  });
  let phase = 0;
  function reset() {
    phase = 0;
    for (const { leg, ankle, foot, side } of legs) {
      leg.scale.y = ankle.scale.y = 1;
      foot.rotation.x = leg.rotation.x = 0;
      leg.position.set(side * 0.12, -0.02, 0);
    }
    torso.position.set(0, 0.42, 0);
  }
  function advance(distance: number, stairs: boolean) {
    const stride = stairs ? 0.52 : 0.85;
    phase = (phase + distance / stride) % 1;
    return phase;
  }
  function plant(stairs: boolean) {
    const stride = (stairs ? 0.52 : 0.85) / scale;
    const swing = Math.sin(phase * Math.PI * 2);
    const drop = 0.056 * swing * swing;
    torso.position.set(0.022 * Math.cos(phase * Math.PI * 2), 0.42 - drop, 0);
    for (const { leg, ankle, foot, side } of legs) {
      const t = (phase + (side === 1 ? 0.25 : 0.75)) % 1;
      // A planted foot travels back exactly as far as the root travels forward.
      // On the return swing use a smooth arc with matching endpoint velocities.
      const u = Math.max(0, 2 * t - 1);
      const forward = stride * (0.25 - t + u * u * (3 - 2 * u));
      const lift = (stairs ? 0.15 : 0.078) * Math.sin(Math.PI * u) ** 2;
      const vertical = 0.31 - drop - lift;
      leg.position.set(side * 0.12 - torso.position.x, -0.02, 0);
      leg.rotation.x = -Math.atan2(forward, vertical);
      leg.scale.y = Math.hypot(vertical, forward) / 0.31;
      ankle.scale.y = 1 / leg.scale.y;
      foot.rotation.x = -leg.rotation.x;
    }
  }
  return { advance, plant, reset };
}
