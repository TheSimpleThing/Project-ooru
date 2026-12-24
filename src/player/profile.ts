import * as T from 'three/webgpu';

export type Profile = {
  name: string;
  color: string;
  glasses: boolean;
  cap: boolean;
  watch: boolean;
  footwear: 'shoes' | 'sandals' | 'chappals';
  unlockAt: number;
};

const key = 'ooru.profile.v1';
export const week = 7 * 24 * 60 * 60 * 1000;
export const defaults: Profile = {
  name: 'Jairam',
  color: '#da6f38',
  glasses: true,
  cap: true,
  watch: true,
  footwear: 'shoes',
  unlockAt: 0,
};
export function readProfile(): Profile {
  const data = localStorage.getItem(key);
  return data ? JSON.parse(data) : defaults;
}

export function saveProfile(profile: Profile) {
  if (readProfile().unlockAt > Date.now()) return readProfile();
  const saved = { ...profile, unlockAt: Date.now() + week };
  localStorage.setItem(key, JSON.stringify(saved));
  return saved;
}

export function dress(scene: T.Group, profile: Profile) {
  scene.traverse((part) => {
    if (part.name === 'Frames') part.visible = profile.glasses;
    if (!(part instanceof T.Mesh)) return;
    if (part.material.name === 'polo') part.material.color.set(profile.color);
    if (part.name === 'Arm_1_4' || part.name === 'Arm_1_5') part.visible = profile.watch;
    if (/^Leg_-?1_2$/.test(part.name)) part.visible = profile.footwear === 'shoes';
  });
  if (profile.footwear === 'shoes') return;
  const skin = new T.MeshStandardMaterial({ color: 0xaa6240 });
  const leather = new T.MeshStandardMaterial({
    color: profile.footwear === 'sandals' ? 0x553421 : 0x1b565a,
  });
  for (const side of [-1, 1]) {
    const leg = scene.getObjectByName('Leg_' + side)!;
    // The foot follows the hip joint in both character variants.
    function piece(
      mat: T.Material,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      angle = 0,
    ) {
      const mesh = new T.Mesh(new T.SphereGeometry(1, 12, 8), mat);
      mesh.position.set(x, y, z);
      mesh.scale.set(w, h, d);
      mesh.rotation.y = angle;
      leg.add(mesh);
    }
    piece(skin, 0, -0.305, 0.04, 0.108, 0.065, 0.16);
    if (profile.footwear === 'sandals') {
      for (const z of [0.012, 0.117]) piece(leather, 0, -0.283, z, 0.119, 0.054, 0.04);
      piece(leather, 0, -0.292, -0.082, 0.113, 0.052, 0.04);
    } else {
      for (const sign of [-1, 1])
        piece(leather, 0.048 * sign, -0.258, 0.088, 0.026, 0.023, 0.098, -sign * 0.62);
    }
  }
}
