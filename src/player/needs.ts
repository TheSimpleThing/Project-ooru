import type { GardenEvent } from '../map/crops';
export const initialNeeds = {
  health: 100,
  stamina: 90,
  energy: 78,
  fullness: 68,
  rest: 82,
  mood: 72,
};
export type Needs = typeof initialNeeds;
export type Activity =
  | 'idle'
  | 'walking'
  | 'stairs'
  | 'driving'
  | 'sitting'
  | 'watching'
  | 'lying'
  | 'sleeping'
  | 'showering'
  | 'eating'
  | 'drinking'
  | 'cooking';
const day = 24;
const criticalAt = day * 4;
const deadline = criticalAt + day * 2;
const storageKey = 'ooru.needs.v1';
const keys = Object.keys(initialNeeds) as (keyof Needs)[];
function clamp(n: Needs) {
  for (const key of keys) n[key] = Math.max(0, Math.min(100, n[key]));
}
export function createNeeds() {
  const values = { ...initialNeeds };
  let unwashed = 0;
  const level = () => Math.min(4, Math.floor(unwashed / day));
  const lost = () => unwashed >= deadline;
  const remaining = () => (level() === 4 ? deadline : (level() + 1) * day) - unwashed;
  try {
    const saved = JSON.parse(localStorage.getItem(storageKey) ?? 'null');
    if (saved && keys.every((k) => Number.isFinite(saved[k]))) {
      for (const key of keys) values[key] = saved[key];
      if (Number.isFinite(saved.unwashed))
        unwashed = Math.max(0, Math.min(deadline, saved.unwashed));
    }
    clamp(values);
  } catch {
    /* Keep playing when browser storage is disabled. */
  }
  let sinceSave = 0;
  function save() {
    try {
      localStorage.setItem(storageKey, JSON.stringify({ ...values, unwashed }));
    } catch {
      /* Session only. */
    }
    sinceSave = 0;
  }
  function reset() {
    for (const key of keys) values[key] = initialNeeds[key];
    unwashed = 0;
    save();
  }
  function bathe() {
    if (lost()) return;
    unwashed = 0;
    save();
  }
  function eat() {
    if (lost()) return;
    if (unwashed < criticalAt) values.health += 5;
    values.fullness += 48;
    values.energy += 22;
    values.stamina += 32;
    values.mood += 14;
    clamp(values);
    save();
  }
  function drink(kind: 'Water'|'Tea'|'Coffee') {
    if (lost()) return;
    if (kind==='Water') values.stamina += 8;
    else values.energy += kind==='Coffee' ? 12 : 8;
    clamp(values);
    save();
  }
  function update(activity: Activity, dt: number, distance = 0, elapsed?: number) {
    if (lost()) return;
    const previousLevel = level();
    const previousHealth = values.health;
    const previousMood = values.mood;
    const n = values;
    const sleeping = activity === 'sleeping';
    const sitting = activity === 'watching' || activity === 'sitting';
    const lying = activity === 'lying';
    const effort = distance * (activity === 'stairs' ? 2.3 : 1);
    // One game hour lasts 30 seconds awake, or half a second asleep.
    const hours = sleeping ? dt * 2 : dt / 30;
    // Use the unwrapped clock for hygiene, including accelerated sleep and slow frames.
    const elapsedHours = Math.max(0, elapsed ?? hours);
    const criticalHours = Math.max(0, elapsedHours - Math.max(0, criticalAt - unwashed));
    unwashed = Math.min(deadline, unwashed + elapsedHours);
    n.fullness -= hours * (sleeping ? 4 : 6) + effort * 0.055;
    if (sleeping) {
      n.stamina += hours * 25;
      n.rest += hours * 13;
      n.energy += hours * 12;
      n.mood += hours * 2.5;
    } else {
      n.rest -= hours * 5.5;
      n.energy -= hours * 3.6 + effort * 0.105;
      if (effort > 0) n.stamina -= effort * 1.05;
      else
        n.stamina +=
          dt *
          (lying || sitting ? 7 : activity === 'driving' ? 1 : 3.2) *
          (n.fullness < 20 ? 0.4 : 1);
      if (lying) {
        n.rest += dt * 1.25;
        n.energy += dt * 0.65;
      }
      if (sitting) {
        n.rest += dt * 0.45;
        n.energy += dt * 0.3;
      }
      if (activity === 'watching') n.mood += dt * 1.65;
      if (activity === 'showering') {
        n.mood += dt * 1.25;
        n.energy += dt * 0.6;
      }
      if (activity === 'cooking') n.energy -= dt * 0.24;
      n.mood -= hours * 1.6;
      if (n.fullness < 20 || n.rest < 20 || n.energy < 15) n.mood -= dt * 0.48;
    }
    if (n.fullness <= 0 || (!sleeping && n.rest <= 0)) n.health -= hours * 9;
    else if (n.fullness > 30 && n.rest > 30) n.health += hours * (sleeping ? 5 : 2);
    if (criticalHours > 0) {
      // Rest and entertainment cannot cancel the hygiene penalty.
      n.health = Math.min(
        n.health,
        previousHealth - (criticalHours * 100) / (deadline - criticalAt),
      );
      n.mood = Math.min(n.mood, previousMood - (criticalHours * 100) / day);
    }
    if (lost()) n.health = n.mood = 0;
    clamp(n);
    sinceSave += dt;
    if (sinceSave >= 5 || previousLevel !== level() || lost()) save();
  }
  function pace() {
    const n = values;
    return (
      (0.68 + 0.32 * Math.min(1, n.stamina / 30)) *
      (0.77 + 0.23 * Math.min(1, n.energy / 25, n.rest / 25, n.health / 30))
    );
  }
  function gardening(event: GardenEvent) {
    if (lost()) return;
    if (event === 'harvested') {
      values.mood += 18;
      values.fullness += 24;
      values.energy += 8;
    } else if (event === 'dried') values.mood -= 4;
    else if (event === 'died') values.mood -= 10;
    else if (event === 'planted' || event === 'watered') values.stamina -= 3;
    clamp(values);
    save();
  }
  return { values, update, eat, drink, pace, save, gardening, level, remaining, lost, bathe, reset };
}

const labels = {
  health: 'Health',
  stamina: 'Stamina',
  energy: 'Energy',
  fullness: 'Fullness',
  rest: 'Rest',
  mood: 'Mood',
};
export function needsPanel(parent: HTMLElement, needs: ReturnType<typeof createNeeds>) {
  const n = needs.values;
  const panel = document.createElement('details');
  panel.className = 'needs';
  panel.open = window.matchMedia('(min-width: 700px) and (min-height: 520px)').matches;
  const summary = document.createElement('summary');
  summary.title = 'Show or hide player stats';
  panel.append(summary);
  const rows = keys.map((key) => {
    const row = document.createElement('div');
    row.className = 'need ' + key;
    row.innerHTML = '<span>' + labels[key] + '</span><i><b></b></i><output></output>';
    (key === 'health' ? summary : panel).append(row);
    return { key, row, bar: row.querySelector('b')!, number: row.querySelector('output')! };
  });
  const state = document.createElement('div');
  state.className = 'need-state';
  const hygiene = document.createElement('div');
  hygiene.className = 'hygiene';
  hygiene.innerHTML = '<div>Stinkiness <span></span><i></i><i></i><i></i><i></i></div><div></div>';
  const score = hygiene.querySelector('span')!;
  const warning = hygiene.lastElementChild!;
  const marks = hygiene.querySelectorAll('i');
  summary.append(state, hygiene);
  parent.append(panel);
  return function render(activity: Activity) {
    for (const { key, row, bar, number } of rows) {
      const value = Math.round(n[key]);
      if (number.value !== String(value)) {
        number.value = String(value);
        bar.style.width = value + '%';
        row.classList.toggle('low', value < 20);
      }
    }
    const level = needs.level();
    if (score.textContent !== level + '/4') {
      score.textContent = level + '/4';
      marks.forEach((mark, i) => mark.classList.toggle('filled', i < level));
      hygiene.classList.toggle('critical', level === 4);
    }
    const minutes = Math.ceil(needs.remaining() * 60);
    const left = Math.floor(minutes / 60) + 'h ' + (minutes % 60) + 'm';
    const message =
      level === 4
        ? 'Shower now! Game over in ' + left
        : level === 0
          ? 'Shower within ' + left
          : 'Shower overdue · +1 in ' + left;
    if (warning.textContent !== message) warning.textContent = message;
    const feeling =
      n.health < 25
        ? 'Unwell'
        : n.fullness < 20
          ? 'Hungry'
          : n.rest < 20
            ? 'Sleepy'
            : n.energy < 20
              ? 'Drained'
              : n.stamina < 20
                ? 'Out of breath'
                : n.mood < 35
                  ? 'Low mood'
                  : n.mood > 84
                    ? 'Happy'
                    : 'Content';
    const action = {
      idle: '',
      walking: 'Walking',
      stairs: 'Climbing',
      driving: 'Driving',
      sitting: 'Resting',
      watching: 'Watching TV',
      lying: 'Resting',
      sleeping: 'Sleeping',
      showering: 'Showering',
      cooking: 'Cooking',
      eating: 'Eating',
      drinking: 'Drinking',
    }[activity];
    const description = action ? action + ' · ' + feeling : feeling;
    if (state.textContent !== description) state.textContent = description;
  };
}
