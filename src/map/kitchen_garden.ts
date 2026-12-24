import * as T from 'three/webgpu';
import {
  bedCenters,
  bedZ,
  bedDistance,
  createPlots,
  condition,
  crops,
  stage,
  type Crop,
  type GardenEvent,
  type Plant,
} from './crops';
import { elapsedHours } from './world_clock';
import type { createNeeds } from '../player/needs';

export function buildBeds(library: T.Group) {
  const root = new T.Group();
  const dry = new T.MeshStandardMaterial({ color: '#b68946' });
  const dead = new T.MeshStandardMaterial({ color: '#74523c' });
  const wet = new T.MeshStandardMaterial({ color: '#59382b' });
  const beds = bedCenters.map((x) => {
    const bed = library.getObjectByName('bed')!.clone();
    bed.position.set(x, 0.1, bedZ);
    const foliage = new T.Group();
    const soils = new Map<T.Mesh, T.Material | T.Material[]>();
    bed.traverse((part) => {
      if (part instanceof T.Mesh && ['soil', 'loam'].includes(part.material.name))
        soils.set(part, part.material);
    });
    bed.add(foliage);
    root.add(bed);
    let rendered = '';
    return (p: Plant | null) => {
      const key = p ? [p.crop, condition(p), stage(p)].join('/') : 'empty';
      if (key === rendered) return;
      rendered = key;
      foliage.clear();
      const healthy = p && condition(p) === 'Watered';
      soils.forEach((material, part) => (part.material = healthy ? wet : material));
      if (!p) return;
      const ripe = stage(p) === 'Ready for harvest';
      const name = stage(p) === 'Sapling' ? 'sapling' : p.crop;
      for (let j = -1; j <= 1; j++) {
        const plant = library.getObjectByName(name)!.clone();
        plant.position.set(j * 0.46, 0.175, j === 0 ? -0.09 : 0.05);
        plant.rotation.y = j * 1.4;
        plant.scale.setScalar(ripe || name === 'sapling' ? 1 : 0.73);
        if (!healthy) {
          plant.rotation.z = 0.58;
          plant.scale.y *= condition(p) === 'Dry' ? 0.68 : 0.3;
          plant.traverse((o) => {
            if (o instanceof T.Mesh) o.material = condition(p) === 'Dry' ? dry : dead;
          });
        } else if (ripe) {
          const fruit = library.getObjectByName(name + '_yield')!.clone();
          fruit.position.set(0, 0, 0);
          plant.add(fruit);
        }
        foliage.add(plant);
      }
    };
  });
  return {
    root,
    render(plants: (Plant | null)[]) {
      beds.forEach((render, i) => render(plants[i]));
    },
  };
}

const feedback: Record<GardenEvent, string> = {
  planted: 'planted and watered',
  watered: 'watered',
  dried: 'dried out · Mood −4',
  died: 'died · Mood −10',
  harvested: 'harvested and eaten · Mood +18 · Fullness +24 · Energy +8',
  cleared: 'cleared',
};

export function createKitchenGarden(
  ui: HTMLElement,
  needs: ReturnType<typeof createNeeds>,
  signal: AbortSignal,
) {
  let model: ReturnType<typeof buildBeds> | undefined;
  const panel = document.createElement('section');
  panel.className = 'garden-panel';
  panel.hidden = true;
  panel.setAttribute('aria-label', 'Kitchen garden');
  panel.innerHTML =
    '<h2>Kitchen garden</h2><div>Water every 24 game hours. Dry plants have 24 hours to recover.</div>';
  const notice = document.createElement('div');
  notice.className = 'garden-notice';
  notice.setAttribute('role', 'status');
  notice.hidden = true;
  ui.append(panel, notice);
  let timeout: number | undefined;
  const plots = createPlots((event, crop) => {
    needs.gardening(event);
    notice.textContent = crops[crop].name + ' ' + feedback[event];
    notice.hidden = false;
    window.clearTimeout(timeout);
    timeout = window.setTimeout(() => (notice.hidden = true), 4500);
  });
  const rows = bedCenters.map((_, i) => {
    const row = document.createElement('div');
    row.className = 'garden-bed';
    row.innerHTML =
      '<div><b></b><div class="plant-info"></div><select aria-label="Crop for bed ' +
      (i + 1) +
      '"></select></div><button></button>';
    const title = row.querySelector('b')!;
    const info = row.querySelector<HTMLElement>('.plant-info')!;
    const picker = row.querySelector('select')!;
    const button = row.querySelector('button')!;
    for (const [id, crop] of Object.entries(crops))
      picker.add(new Option(crop.name + ' · ' + crop.hours + 'h', id));
    picker.selectedIndex = i;
    picker.onchange = () => button.focus({ preventScroll: true });
    panel.append(row);
    let action: 'plant' | 'clear' | 'harvest' | 'water' = 'plant';
    button.onclick = () => {
      const requested = action;
      update();
      if (requested === 'plant') plots.plant(i, picker.value as Crop);
      else plots.tend(i, requested);
      render();
    };
    function set(el: HTMLElement, text: string) {
      if (el.textContent !== text) el.textContent = text;
    }
    return (p: Plant | null) => {
      set(title, (i === 0 ? 'Left' : 'Right') + ' bed' + (p ? ' · ' + crops[p.crop].name : ''));
      picker.hidden = !!p;
      info.hidden = !p;
      button.disabled = false;
      if (!p) {
        action = 'plant';
        set(button, 'Plant');
      } else if (condition(p) === 'Dead') {
        action = 'clear';
        set(info, 'Dead · Clear to replant');
        set(button, 'Clear');
      } else if (condition(p) === 'Dry') {
        action = 'water';
        set(info, stage(p) + ' · Dry · ' + Math.ceil(48 - p.sinceWater) + 'h to save');
        set(button, 'Water');
      } else if (stage(p) === 'Ready for harvest') {
        action = 'harvest';
        set(info, 'Ready for harvest');
        set(button, 'Harvest');
      } else {
        action = 'water';
        button.disabled = p.sinceWater < 20;
        set(button, button.disabled ? 'Watered' : 'Water');
        set(
          info,
          stage(p) +
            ' · ' +
            Math.ceil(crops[p.crop].hours - p.growth) +
            'h to harvest · ' +
            Math.ceil(24 - p.sinceWater) +
            'h moist',
        );
      }
    };
  });
  function render() {
    model?.render(plots.beds);
    if (!panel.hidden) rows.forEach((row, i) => row(plots.beds[i]));
  }
  let last = elapsedHours(),
    lastSave = last;
  function update() {
    const now = elapsedHours();
    plots.advance(now - last);
    last = now;
    if (now - lastSave >= 1 / 6) {
      if (plots.beds.some(Boolean)) plots.save();
      lastSave = now;
    }
    render();
  }
  function close() {
    panel.hidden = true;
  }
  function near(p: T.Vector3) {
    return p.y < 0.16 && p.z < 7.7 && bedDistance(p.x, p.z) < 1.17;
  }
  window.addEventListener('pagehide', plots.save, { signal });
  signal.addEventListener(
    'abort',
    () => {
      window.clearTimeout(timeout);
      plots.save();
    },
    { once: true },
  );
  return {
    bind(library: T.Group) {
      model = buildBeds(library);
      render();
      return model.root;
    },
    update,
    reset: plots.reset,
    close,
    near,
    get open() {
      return !panel.hidden;
    },
    toggle() {
      panel.hidden = !panel.hidden;
      render();
    },
    label() {
      if (!panel.hidden) return 'Close garden';
      const dry = plots.beds.some((p) => p && condition(p) === 'Dry');
      const ready = plots.beds.some(
        (p) => p && condition(p) === 'Watered' && stage(p) === 'Ready for harvest',
      );
      return dry ? 'Garden · Water needed' : ready ? 'Garden · Harvest ready' : 'Tend garden';
    },
  };
}
