import { neighbourDog, pavement, streetEdge } from './neighbours';
import { createKitchenGarden } from './kitchen_garden';
import { createNeeds, needsPanel, type Activity } from '../player/needs';
import { vehicle } from './driving';
import { defaults, dress, type Profile } from '../player/profile';
import { createActivities } from './home_activities';
import { grille as threshold, roomAt } from './house_plan';
import { rigFoyerDoor, rigRearDoor } from './foyer_door';
import { daylight, finishModel, garden } from './diorama';
import { createHomeWalker, isFlight } from '../player/home_walker';
import type { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import { asphaltRoad } from './asphalt';
import { clockLabel, elapsedHours } from './world_clock';
import { updateNotices } from './construction_boards';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

// mohanur_plan exports five equal index ranges per material in panel order.
// Two panels form each driveway leaf. The last panel is the pedestrian gate.
export function rigGate(model: T.Group) {
  const left = new T.Group(),
    right = new T.Group();
  left.position.set(1.46 * 1.32, 0, 5.86 * 1.4);
  right.position.set(5.66 * 1.32, 0, 5.86 * 1.4);
  model.add(left, right);
  for (const finish of ['iron', 'jade']) {
    const mesh = model.getObjectByName('Arched_ironwork_|_' + finish) as T.Mesh;
    const count = mesh?.geometry.index?.count;
    if (!count || count % 15 !== 0) throw new Error('Unexpected gate geometry');
    const panel = count / 5;
    for (const [i, hinge] of [left, right].entries()) {
      const leaf = new T.Mesh(mesh.geometry.clone(), mesh.material);
      leaf.geometry.setDrawRange(i * 2 * panel, 2 * panel);
      leaf.position.copy(hinge.position).negate();
      hinge.add(leaf);
    }
    mesh.geometry.setDrawRange(4 * panel, panel);
  }
  // Give the gaps between the bars the same click target as the ironwork.
  const targets = [left, right].map((hinge, i) => {
    const target = new T.Mesh(
      new T.BoxGeometry(2.772, 1.55, 0.18),
      new T.MeshBasicMaterial({ visible: false }),
    );
    target.position.set(i ? -1.386 : 1.386, 0.86, 0);
    hinge.add(target);
    return target;
  });
  let progress = 0,
    open = false;
  // Swing the left leaf past the Mini so there is a walking route to the grille.
  function angleAt(value: number, leftLeaf: boolean) {
    return T.MathUtils.smoothstep(value, 0, 1) * Math.PI * (leftLeaf ? 0.75 : 0.48);
  }
  function blocks(x: number, z: number, value = progress) {
    return [left, right].some((hinge, i) => {
      const angle = angleAt(value, i === 0);
      const dx = (x - hinge.position.x) * (i ? -1 : 1),
        dz = hinge.position.z - z;
      const u = Math.cos(angle),
        v = Math.sin(angle);
      const t = T.MathUtils.clamp(dx * u + dz * v, 0, 2.772);
      return Math.hypot(dx - t * u, dz - t * v) < 0.5;
    });
  }
  return {
    targets,
    blocks,
    get open() {
      return open;
    },
    get fullyOpen() { return progress === 1; },
    toggle() {
      open = !open;
      return open;
    },
    update(dt: number, position?: T.Vector3) {
      const next = T.MathUtils.clamp(
        progress + ((open ? 1 : -1) * dt) / 1.1,
        0,
        1,
      );
      if (progress === next) return false;
      if (position && blocks(position.x, position.z, next)) return true;
      progress = next;
      // Front faces +Z. Both free ends must move toward the courtyard (-Z).
      left.rotation.y = angleAt(progress, true);
      right.rotation.y = -angleAt(progress, false);
      return false;
    },
  };
}

export function createHomeView(
  panel: HTMLElement,
  canvas: HTMLCanvasElement,
  signal: AbortSignal,
  leaveOnFoot: (offset: number) => void,
) {
  const scene = new T.Scene();
  scene.background = new T.Color('#d6c5a1');
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, 0.1, 120);
  camera.position.set(-5, 14, 32);
  camera.lookAt(0, 2.8, 0);
  const setLightingTime = daylight(scene, true);
  const windows = new Set<T.MeshStandardMaterial>();
  garden(scene);
  const ground = new T.Mesh(
    new T.PlaneGeometry(180, 180),
    new T.MeshLambertMaterial({ color: '#b5b47e' }),
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.015;
  scene.add(ground);
  let dog: ReturnType<typeof neighbourDog> | undefined;
  let mini: ReturnType<typeof vehicle> | undefined;
  const walker = createHomeWalker();
  const position = walker.root.position;
  scene.add(asphaltRoad(), walker.root);
  const focus = new T.Vector3();
  const indoorFocus = new T.Vector3();
  let grille: ReturnType<typeof rigFoyerDoor> | undefined;
  let rearDoor: ReturnType<typeof rigRearDoor> | undefined;
  const roof: T.Object3D[] = [];
  const porch: T.Object3D[] = [];
  const needs = createNeeds();
  const activities = createActivities(walker, needs);
  window.addEventListener('pagehide', needs.save, { signal });
  signal.addEventListener('abort', needs.save, { once: true });
  scene.add(activities.effects);
  const interior: T.Object3D[] = [activities.effects];
  const insideLight = new T.HemisphereLight(0xffe4bb, 0xd1a180, 0);
  scene.add(insideLight);
  let darkness = 0;
  const currentRoom = () => position.y < 0.28 ? roomAt(position.x, position.z) : undefined;

  function cutaway(inside: boolean, underPorch: boolean) {
    for (const part of roof) part.visible = !inside;
    for (const part of porch) part.visible = !underPorch;
    for (const part of interior) part.visible = inside;
    insideLight.intensity = inside ? 0.12 + 1.15 * darkness : 0;
  }

  function framePlayer() {
    const street = T.MathUtils.smoothstep(Math.abs(position.x), 7.5, 12) *
      T.MathUtils.smoothstep(position.z, 7.5, 8.9);
    if (!patch.open) {
      const zoom = mini?.driving ? 1 : 1 - .26 * street;
      if (camera.zoom !== zoom) {
        camera.zoom = zoom;
        camera.updateProjectionMatrix();
      }
    }
    if (mini?.driving) {
      const p = mini.position;
      cutaway(false, true);
      camera.up.set(0, 0, 1);
      camera.position.set(p.x, 32, p.z);
      camera.lookAt(p);
      camera.updateMatrixWorld();
      return;
    }
    camera.up.set(0, 1, 0);
    if (patch.open) {
      cutaway(false, true);
      for (const part of roof) if (part.name.startsWith('Garden_|_')) part.visible = false;
      const compact = canvas.clientWidth <= 950;
      focus.set(compact ? -3.78 : -4.65,.3,compact ? 7.55 : 6.55);
      camera.position.set(focus.x,29,focus.z+6);
      camera.lookAt(focus);
      camera.updateMatrixWorld();
      return;
    }
    const {x, y, z} = position;
    const room = currentRoom();
    const atEntry = y < 0.28 && x >= threshold.x && x < 2.96 &&
      z > threshold.start - 0.63 && z < threshold.end + 0.65;
    const inside = !!room || (atEntry && x < threshold.x + 1.05);
    const beneathAwning = y < 0.28 && x > -2.92 && x < 4.32 && z > 1.55 && z < 5.9;
    cutaway(inside, inside || atEntry || beneathAwning);
    if (room) {
      // Keep WASD aligned with the plan through the narrow interior doorways.
      focus.set(x * 0.78, 0.65, z * 0.75);
      camera.position.set(focus.x, 34, focus.z + 14);
    } else {
      const rear = y > 3.55 ? 0 : T.MathUtils.smoothstep(-z, 2, 7);
      const stairs =
        T.MathUtils.smoothstep(x, 3.6, 4.32) *
        (1 - T.MathUtils.smoothstep(z, 4.4, 5.6)) *
        T.MathUtils.smoothstep(z, -4, -2.5);
      const entrance = y < 0.28 ?
        T.MathUtils.smoothstep(x, threshold.x, 1.6) *
        (1 - T.MathUtils.smoothstep(x, 1.9, 3.8)) *
        T.MathUtils.smoothstep(z, 2.2, 3.3) *
        (1 - T.MathUtils.smoothstep(z, 4.5, 6.35)) : 0;
      focus.set(x * (0.93 + .07 * street), 1.35 + Math.max(0, y - 0.13) + street, z - 2.15 + rear * 2.15 + stairs * 1.5 - 2.3 * street);
      camera.position.set(
        focus.x - 5 * (1 - rear) * (1 - stairs) + entrance * 14,
        focus.y + 20 + rear * 15 + stairs * 16,
        focus.z + 32 - rear * 30 - stairs * 10 - entrance * 3,
      );
      if (atEntry) {
        const blend = 1 - T.MathUtils.smoothstep(x, threshold.x, threshold.x + 1.1);
        focus.lerp(indoorFocus.set(x * 0.78, 0.65, z * 0.75), blend);
        camera.position.lerp(indoorFocus.set(x * 0.78, 34, z * 0.75 + 14), blend);
      }
    }
    camera.lookAt(focus);
    camera.updateMatrixWorld();
  }
  function nearGate() {
    return (
      Math.hypot(
        position.x - T.MathUtils.clamp(position.x, 1.9272, 7.4712),
        position.z - 8.204,
      ) < 1.95
    );
  }
  const ui = document.createElement('div');
  ui.hidden = true;
  ui.className = 'home-view';
  ui.innerHTML =
    '<header><small>NEHRU NAGAR / E.B. COLONY</small><strong>My House</strong></header><div class="world-clock"><time>8:00 AM</time><small>Morning</small></div><div class="home-actions"><button class="chosen"><kbd>E</kbd> <span>Open main gate</span></button><button hidden><kbd>F</kbd> <span></span></button></div><div class="walk-tip">W A S D &nbsp; · &nbsp; Walk</div><p role="status">Loading house…</p>';
  panel.append(ui);
  const renderNeeds = needsPanel(panel, needs);
  renderNeeds('idle');
  const patch = createKitchenGarden(ui, needs, signal);
  let lastHour = elapsedHours();
  const loss = document.createElement('dialog');
  loss.className = 'game-over';
  loss.setAttribute('aria-labelledby', 'loss-title');
  loss.innerHTML = `
    <h2 id="loss-title">Game over</h2>
    <p>Stinkiness stayed at 4/4 for two days. Your health ran out.</p>
    <p>Finish a shower every game day to stay clean. A fresh game resets your stats and garden, and keeps your player profile.</p>
    <button>Start fresh game</button>`;
  document.body.append(loss);
  signal.addEventListener('abort', () => loss.remove(), { once: true });
  loss.oncancel = e => e.preventDefault();
  let restarting = false;
  loss.querySelector('button')!.onclick = () => {
    if (restarting) return;
    restarting = true;
    patch.reset();
    needs.reset();
    history.replaceState(null, '', location.pathname + location.search + '#house');
    location.reload();
  };
  function gameOver() {
    if (!needs.lost()) return false;
    if (!loss.open) {
      patch.close();
      activities.stop();
      canvas.style.cursor = '';
      loss.showModal();
    }
    return true;
  }
  const button = ui.querySelector('button')!;
  const extra = ui.querySelectorAll('button')[1];
  const extraText = extra.querySelector('span')!;
  const action = button.querySelector('span')!;
  const tip = ui.querySelector<HTMLElement>('.walk-tip')!;
  const clockTime = ui.querySelector('time')!;
  const clockPeriod = ui.querySelector<HTMLElement>('.world-clock small')!;
  const status = ui.querySelector('p')!;
  let gate: ReturnType<typeof rigGate> | undefined;
  let loading = false;
  function resize() {
    const aspect = canvas.clientWidth / Math.max(1, canvas.clientHeight);
    camera.top = ui.hidden
      ? Math.max(7.4, 8.6 / aspect)
      : Math.max(5.6, 3.65 / aspect);
    camera.zoom = patch.open ? Math.min(2.1, camera.top*aspect/2.2) : 1;
    camera.bottom = -camera.top;
    camera.right = camera.top * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
  }
  let profile = defaults;
  let bound: Profile | undefined;
  const title = ui.querySelector<HTMLElement>('header strong')!;
  const loader = new GLTFLoader();
  async function loadCharacter() {
    while (bound !== profile && !signal.aborted) {
      const current = profile;
      const character = await loader.loadAsync(
        current.cap
          ? '/assets/models/characters/jairam_cap_diorama.glb'
          : '/assets/models/characters/jairam_diorama.glb',
      );
      if (signal.aborted) return;
      dress(character.scene, current);
      finishModel(character.scene);
      walker.bind(character);
      bound = current;
    }
  }
  async function show(backdrop = false) {
    ui.hidden = backdrop;
    walker.root.visible = !backdrop && !mini?.driving;
    if (backdrop) {
      patch.close();
      needs.save();
      activities.stop();
      extra.hidden = true;
      cutaway(false, false);
      camera.up.set(0, 1, 0);
      camera.position.set(-5, 14, 32);
      camera.lookAt(0, 2.8, 0);
    } else framePlayer();
    resize();
    if (loading || (gate && (backdrop || profile === bound))) return;
    loading = true;
    button.hidden = true;
    status.hidden = false;
    status.textContent = gate ? 'Loading player…' : 'Loading house…';
    try {
      if (!gate) {
        const [{ scene: model }, { scene: car }, { scene: library }, { scene: block }] = await Promise.all([
          loader.loadAsync('/assets/models/houses/mohanur_parking.glb'),
          loader.loadAsync('/assets/models/vehicles/mini_cooper.glb'),
          loader.loadAsync('/assets/models/vegetation/kitchen_garden.glb'),
          loader.loadAsync('/assets/models/houses/neighbours.glb'),
        ]);
        if (signal.aborted) return;
        model.traverse((part) => {
          if (part instanceof T.Mesh && part.material.name === 'glass') {
            part.material.emissive.setHex(0xffae54);
            windows.add(part.material);
          }
          const family = part.name.split('_|_')[0];
          if (['Foyer_deck','Canopy','Veranda_lanterns'].includes(family)) porch.push(part);
          if (['Residence','Terrace','Terrace_garden','Limestone_terrace','Upper_walls','Garden'].includes(family))
            roof.push(part);
          if (['Furniture','Kitchen','Textiles','Detail','Washrooms','Wall_caps','Joinery'].includes(family))
            interior.push(part);
        });
        grille = rigFoyerDoor(model);
        rearDoor = rigRearDoor(model);
        cutaway(false, false);
        gate = rigGate(model);
        finishModel(model);
        mini = vehicle(car);
        finishModel(car);
        finishModel(library);
        finishModel(block);
        updateNotices(block);
        dog = neighbourDog(block, signal);
        scene.add(model, car, patch.bind(library), block);
      }
      // The menu uses the house as its backdrop. Only load a character for play.
      if (!ui.hidden) await loadCharacter();
      button.hidden = !nearGate() && !nearbyDoor();
      status.hidden = true;
    } catch (error) {
      console.error('House or character load failed', error);
      status.textContent =
        'Could not load the house or character. Return to the menu and try again.';
    } finally {
      loading = false;
    }
  }
  function nearbyDoor() {
    if (grille?.near(position)) return grille;
    if (rearDoor?.near(position)) return rearDoor;
    return undefined;
  }
  const ray = new T.Raycaster();
  function nearCar() {
    return mini && position.y < .16 && mini.distance(position.x, position.z) < .92;
  }
  function secondary() {
    if (needs.lost() || !mini || !gate || ui.hidden || loading) return;
    if (mini.driving) {
      if (mini.exit(position, (x,z) => gate!.blocks(x,z) || grille!.blocks(x,z) || rearDoor!.blocks(x,z))) {
        walker.root.visible = true;
        walker.stand();
        framePlayer();
      }
    } else if (nearCar()) {
      mini.start();
      if (!gate.open) gate.toggle();
      walker.root.visible = false;
      framePlayer();
    } else activities.choices()?.more?.();
  }
  function hit(e: MouseEvent) {
    if (ui.hidden || !gate || mini?.driving) return false;
    const rect = canvas.getBoundingClientRect();
    ray.setFromCamera(
      new T.Vector2(
        (2 * (e.clientX - rect.left)) / rect.width - 1,
        1 - (2 * (e.clientY - rect.top)) / rect.height,
      ),
      camera,
    );
    const door = nearbyDoor();
    return ray.intersectObjects(door?.targets ?? gate.targets, true).length > 0;
  }
  function interact() {
    if (!gate || ui.hidden) return;
    if (needs.lost() || loading || mini?.driving) return;
    if (patch.near(position)) {
      patch.toggle();
      if (patch.open) walker.stand();
      resize();
      framePlayer();
      return;
    }
    const choice = activities.choices();
    if (choice) choice.run();
    else if (nearbyDoor()) nearbyDoor()!.toggle();
    else if (nearGate() && mini?.clearOfGate) gate.toggle();
  }
  button.onclick = interact;
  extra.onclick = secondary;
  window.addEventListener(
    'keydown',
    (e) => {
      if (e.target instanceof HTMLSelectElement) return;
      if (
        (e.code === 'KeyE' || e.code === 'KeyF') &&
        !e.repeat &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !ui.hidden && !loading && gate
      ) {
        if (e.code === 'KeyF') secondary();
        else interact();
      }
    },
    { signal },
  );
  canvas.addEventListener(
    'click',
    (e) => {
      if (hit(e)) interact();
    },
    { signal },
  );
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!ui.hidden) canvas.style.cursor = hit(e) ? 'pointer' : '';
    },
    { signal },
  );
  window.addEventListener('resize', resize, { signal });
  return {
    scene,
    camera,
    show,
    needs,
    returnToGate() {
      if (mini?.driving) mini.parkAtHome();
      if (bound) walker.stand();
      position.set(3.75, .005, 9.84);
    },
    arriveByCar() {
      mini?.parkAtHome();
      if (gate?.open) gate.toggle();
      gate?.update(2);
      if (bound) walker.stand();
      position.set(1.28, .1, 5.34);
      return show();
    },
    changeProfile(next: Profile) {
      if (JSON.stringify(next) !== JSON.stringify(profile)) profile = next;
      title.textContent = next.name + ' · My House';
      title.title = next.name;
    },
    get visible() {
      return !ui.hidden;
    },
    hide() {
      patch.close();
      needs.save();
      activities.stop();
      extra.hidden = true;
      ui.hidden = true;
      canvas.style.cursor = '';
    },
    update(dt: number, input: KeyboardMovementInput, hour: number,
      away?: {activity: Activity; distance: number}) {
      if (restarting || gameOver()) return;
      const now = elapsedHours();
      const elapsed = now - lastHour;
      lastHour = now;
      patch.update();
      if (away) {
        needs.update(away.activity, dt, away.distance, elapsed);
        renderNeeds(away.activity);
        gameOver();
        return;
      }
      const listener = mini?.driving ? mini.position : position;
      darkness = setLightingTime(hour, ui.hidden ? 0 : listener.x);
      for (const pane of windows) pane.emissiveIntensity = darkness * 0.78;
      const clock = clockLabel(hour);
      if (clockTime.textContent !== clock.time) clockTime.textContent = clock.time;
      if (clockPeriod.textContent !== clock.period) clockPeriod.textContent = clock.period;
      if (ui.hidden || !gate || !grille || !rearDoor || loading || bound === undefined) {
        needs.update('idle', dt, 0, elapsed);
        renderNeeds('idle');
        gameOver();
        return;
      }
      dog?.(dt, clock.period === 'Afternoon', listener);
      if (mini?.driving) {
        gate.update(dt);
        const moving = gate.fullyOpen && mini.drive(dt, input.getMovementAxes());
        activities.update(dt);
        needs.update('driving', dt, 0, elapsed);
        if (gameOver()) return;
        renderNeeds('driving');
        framePlayer();
        button.hidden = tip.hidden = true;
        extra.hidden = false;
        const label = !gate.fullyOpen ? 'Opening gate…' : moving ? 'Park & exit · WASD to drive' : 'Park & exit · Path blocked';
        if (extraText.textContent !== label) extraText.textContent = label;
        return;
      }
      const blocked = gate.update(dt, position);
      const grilleStopped = grille.update(dt, position);
      const rearStopped = rearDoor.update(dt, position);
      const task = activities.activity();
      const previousZ = position.z;
      const previousX = position.x;
      const duration = task === 'sleeping' ? Math.min(dt, activities.sleepRemaining()) : dt;
      const distance = activities.update(dt) || patch.open ? 0 : walker.update(dt, input, camera, (x, z) =>
        gate!.blocks(x, z) || (position.y < .28 &&
          (mini!.distance(x,z) < .29 || grille!.blocks(x, z) || rearDoor!.blocks(x, z))),
        needs.pace(),
      );
      const activity = task ?? (distance > .0001 ?
        (isFlight(position.x,position.z) ? 'stairs' : 'walking') : 'idle');
      // Include sleep advanced during this frame exactly once.
      const afterActivity = elapsedHours();
      needs.update(activity, duration, distance, elapsed + (afterActivity - now));
      lastHour = afterActivity;
      if (gameOver()) return;
      renderNeeds(activity);
      framePlayer();
      if (distance && position.z >= pavement && (
        (previousZ < 11 && position.z >= 11) ||
        (Math.abs(previousX) < streetEdge - 1 && Math.abs(position.x) >= streetEdge - 1)
      )) {
        leaveOnFoot(position.x);
        return;
      }
      const door = nearbyDoor();
      const stopped = door === grille ? grilleStopped : door === rearDoor ? rearStopped : blocked;
      const name = door === grille ? 'grille' : door === rearDoor ? 'rear door' : 'main gate';
      const choice = activities.choices();
      const secondaryLabel = nearCar() ? 'Ignite Mini' : choice?.extra;
      extra.hidden = !secondaryLabel;
      if (secondaryLabel && extraText.textContent !== secondaryLabel) extraText.textContent = secondaryLabel;
      const gardening = patch.near(position);
      const label = gardening ? patch.label() : choice?.label ?? (stopped ? 'Step clear · Reverse ' + name
        : ((door ?? gate).open ? 'Close ' : 'Open ') + name);
      if (action.textContent !== label) action.textContent = label;
      const approach = position.z < 6.28 && position.z > 3 && position.x > threshold.x;
      button.hidden = !gardening && !choice && !(nearGate() && mini?.clearOfGate) && !door;
      tip.hidden = !button.hidden || !extra.hidden;
      const room = currentRoom();
      const hint = room ? room + '  ·  W A S D'
        : isFlight(position.x, position.z)
        ? 'W ↑ Ascend · S ↓ Descend'
        : position.y > 3.55
          ? position.x > 3.53
            ? 'A ← Terrace · S ↓ Stairs'
            : position.z > 2 ? 'Front terrace' : 'Terrace · Walk through the gap to the front'
          : approach
            ? 'Grille on the left · Stairs on the right'
            : position.z >= pavement ? 'Walk into the street to explore Mohanur' : 'W A S D  ·  Walk';
      if (tip.textContent !== hint) tip.textContent = hint;
    },
  };
}
