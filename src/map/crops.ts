// Growth durations are in Mohanur game hours, excluding time spent dry.
export const crops = {
  carrot: { name: 'Carrot', hours: 38 },
  cabbage: { name: 'Cabbage', hours: 56 },
  potato: { name: 'Potato', hours: 64 },
  curry: { name: 'Curry leaves', hours: 88 },
  tomato: { name: 'Tomato', hours: 60 },
  onion: { name: 'Onion', hours: 44 },
  beans: { name: 'Beans', hours: 32 },
  coriander: { name: 'Coriander', hours: 20 },
  pudina: { name: 'Pudina', hours: 16 },
};
export type Crop = keyof typeof crops;
export type Plant = { crop: Crop; growth: number; sinceWater: number };
export type GardenEvent = 'planted' | 'watered' | 'dried' | 'died' | 'harvested' | 'cleared';
export const bedCenters = [-4.68, -2.85] as const;
export const bedZ = 6.23;
export function bedDistance(x: number, z: number) {
  return Math.hypot(
    Math.max(0, bedCenters[0] - 0.8 - x, x - bedCenters[1] - 0.8),
    Math.max(0, Math.abs(z - bedZ) - 0.49),
  );
}
export function stage(p: Plant) {
  const fraction = p.growth / crops[p.crop].hours;
  return fraction >= 1 ? 'Ready for harvest' : fraction >= 0.33 ? 'Growing' : 'Sapling';
}
export function condition(p: Plant) {
  return p.sinceWater >= 48 ? 'Dead' : p.sinceWater >= 24 ? 'Dry' : 'Watered';
}
const key = 'ooru.garden.v1';
export function createPlots(onChange: (event: GardenEvent, crop: Crop) => void) {
  const beds: (Plant | null)[] = [null, null];
  try {
    const saved = JSON.parse(localStorage.getItem(key) ?? 'null');
    for (const i of [0, 1]) {
      const p = saved?.[i];
      if (
        p &&
        Object.hasOwn(crops, p.crop) &&
        Number.isFinite(p.growth) &&
        Number.isFinite(p.sinceWater)
      )
        beds[i] = p;
    }
  } catch {
    /* Storage may be unavailable. */
  }
  function save() {
    try {
      localStorage.setItem(key, JSON.stringify(beds));
    } catch {
      /* Session only. */
    }
  }
  function change(event: GardenEvent, crop: Crop) {
    save();
    onChange(event, crop);
  }
  function advance(hours: number) {
    if (hours <= 0) return;
    for (const p of beds) {
      if (!p || condition(p) === 'Dead') continue;
      const before = condition(p);
      const wet = Math.min(hours, Math.max(0, 24 - p.sinceWater));
      p.growth = Math.min(crops[p.crop].hours, p.growth + wet);
      p.sinceWater += hours;
      if (condition(p) !== before) change(condition(p) === 'Dead' ? 'died' : 'dried', p.crop);
    }
  }
  function plant(i: number, crop: Crop) {
    if (beds[i] !== null || !Object.hasOwn(crops, crop)) return;
    beds[i] = { crop, growth: 0, sinceWater: 0 };
    change('planted', crop);
  }
  function tend(i: number, action: 'water' | 'harvest' | 'clear') {
    const p = beds[i];
    if (!p) return;
    if (action === 'clear' && condition(p) === 'Dead') {
      beds[i] = null;
      change('cleared', p.crop);
    } else if (action === 'water' && condition(p) !== 'Dead' && p.sinceWater >= 20) {
      p.sinceWater = 0;
      change('watered', p.crop);
    } else if (
      action === 'harvest' &&
      stage(p) === 'Ready for harvest' &&
      condition(p) === 'Watered'
    ) {
      beds[i] = null;
      change('harvested', p.crop);
    }
  }
  function reset() {
    beds.fill(null);
    save();
  }
  return { beds, advance, plant, tend, save, reset };
}
