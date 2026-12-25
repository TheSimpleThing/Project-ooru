import { forecourt, forecourtWidth, parkingLines, stationModel } from './railway';
import { createJourney, parked } from './station_journey';
import { daylight } from './diorama';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createHomeWalker } from '../player/home_walker';
import { dress, readProfile } from '../player/profile';
import type { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import { updatePlayerMovement } from '../systems/playerMovementSystem';

export function stationBlocked(x: number, z: number, island: boolean) {
  if (Math.abs(x - parked.x) < 1.25 && Math.abs(z - parked.z) < 2.15) return true;
  const y = -z;
  if (Math.abs(x) > 45.6) return true;
  if (island && Math.abs(x - 6.8) < 2.3 && Math.abs(y - 30.5) < .44) return true;
  for (const [cx,cy] of [[14,-5],[21,5],[28,2],[39,5]]) {
    if (Math.abs(Math.abs(x)-cx)<1.4 && Math.abs(y-cy)<1.4) return true;
  }
  if (island ? y < 26.35 || y > 34.65 : y < -16 || y > 16.65) return true;
  const a = Math.abs(x);
  if (y > -.32 && y < 8.32 && a > 2.1 && a < 16.85) return true;
  if (y > 2 && y < 6 && a > 1.63 && a < 2.2) return true;
  if (Math.abs(y + 3.6) < .59 && Math.abs(a - 3.85) < .59) return true;
  if (Math.abs(y - 15.6) < .45 && Math.abs(a % 26 - 13) < .45) return true;
  const offset = Math.abs(y - (island ? 30.5 : 12.5));
  if (offset < .42 && Math.abs(a - 34) < 2.32) return true;
  // Each shelter bay has a column plinth and a bench on its right.
  for (let post = -20; post <= 20; post += 8) {
    if (offset < .8 && Math.abs(x - post) < .8) return true;
    if (offset < .65 && Math.abs(x - post - 1.9) < 1.47) return true;
  }
  return false;
}

export function createStationView(panel: HTMLElement, goHome: () => void, goBus: () => void) {
  const scene = new T.Scene();
  const camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 220);
  const walker = createHomeWalker();
  const player = { root: walker.root, moveSpeed: 4 };
  const pos = walker.root.position;
  const sun = new T.DirectionalLight();
  sun.position.set(0, 60, 0);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left:-49, right:49, bottom:-35, top:35, far:110 });
  sun.shadow.camera.updateProjectionMatrix();
  sun.shadow.normalBias = .025;
  const field = new T.Mesh(new T.PlaneGeometry(400,400), new T.MeshStandardMaterial({color:0xa5b576}));
  field.rotation.x = -Math.PI / 2;
  field.position.y = -.9;
  field.receiveShadow = true;
  const setLightingTime = daylight(scene, false, sun);
  const approachRoad = new T.Mesh(
    new T.PlaneGeometry(68, forecourtWidth), new T.MeshLambertMaterial({ color: '#879188' }),
  );
  approachRoad.rotation.x = -Math.PI / 2;
  approachRoad.position.set(-16, 0, forecourt.z);
  approachRoad.receiveShadow = true;
  scene.add(approachRoad, parkingLines(.005));
  scene.add(field, walker.root);
  const controls = document.createElement('div');
  controls.className = 'station-controls';
  controls.innerHTML = '<span role="status"></span><button>Entrance</button><button>Platform 1</button><button>Platforms 2 &amp; 3</button>';
  panel.append(controls);
  const status = controls.querySelector('span')!;
  const buttons = controls.querySelectorAll('button');
  const skip = document.createElement('button');
  skip.textContent = 'Skip drive';
  controls.append(skip);
  let journey: ReturnType<typeof createJourney> | undefined;
  const destinations = document.createElement('div');
  destinations.className = 'drop-points';
  destinations.hidden = true;
  destinations.innerHTML = `
    <strong>Choose a drop point</strong>
    <button class="chosen">My House</button>
    <button>Bus Stand</button>
    <button disabled>Kandarmalai Temple</button>`;
  destinations.querySelector('button')!.onclick = goHome;
  destinations.querySelectorAll('button')[1].onclick = goBus;
  panel.append(destinations);

  let playing = false;
  let atStation = false;
  let onArrival: (() => void) | undefined;
  function stop() {
    if (playing) journey?.finish();
    playing = false;
    onArrival = undefined;
    destinations.hidden = true;
    skip.hidden = true;
    buttons.forEach(button => button.hidden = false);
    status.textContent = 'Mohanur · WASD to walk';
    frame();
  }
  function complete() {
    const callback = onArrival;
    atStation = !callback;
    stop();
    callback?.();
  }
  function driveHome(done: () => void) {
    if (!journey || !atStation || playing) return;
    onArrival = done;
    arrive(0);
    playing = true;
    controls.hidden = false;
    destinations.hidden = true;
    buttons.forEach(button => button.hidden = true);
    skip.hidden = false;
    status.textContent = 'Mohanur Railway Station';
    journey.reset(true);
  }
  skip.onclick = complete;
  const offices: T.Object3D[] = [];
  const crown: T.Object3D[] = [], shelters: T.Object3D[] = [];
  let island = false, ready = false;
  let loading: Promise<void> | undefined;
  function arrive(index: number) {
    island = index === 2;
    pos.set(island ? 3 : 0, .02, [13,-11,-28][index]);
    frame();
  }
  buttons.forEach((button,i) => button.onclick = () => { arrive(i); button.blur(); });
  function frame() {
    const side = Math.max(0, Math.abs(pos.x - parked.x) - .92);
    const end = Math.max(0, Math.abs(pos.z - parked.z) - 1.84);
    destinations.hidden = controls.hidden || !atStation || playing || Math.hypot(side, end) > 1.05;
    const outside = pos.z > 4.4;
    const approach = T.MathUtils.smoothstep(pos.z, 3, 12);
    const aspect = panel.clientWidth / Math.max(1,panel.clientHeight);
    const half = Math.max(1, 1 / aspect) * (8 + 4 * approach);
    camera.top = half;
    camera.bottom = -half;
    camera.right = half * aspect;
    camera.left = -camera.right;
    camera.updateProjectionMatrix();
    const target = new T.Vector3(pos.x, 1 + 2 * approach, pos.z - 7 * approach);
    camera.position.copy(target).add(new T.Vector3(island ? 13 : 0, 40 - 19 * approach, 44));
    camera.lookAt(target);
    offices.forEach(o => o.visible = pos.z > -7.9);
    crown.forEach(o => o.visible = outside);
    shelters.forEach(o => o.visible = pos.z > -6);
    buttons.forEach((button,i) => button.classList.toggle('chosen', i === (island ? 2 : pos.z < -8 ? 1 : 0)));
  }
  async function load(town: T.Scene) {
    const loader = new GLTFLoader();
    const profile = readProfile();
    const [model, character, house, neighbours, car] = await Promise.all([
      stationModel(),
      loader.loadAsync('/assets/models/characters/jairam' + (profile.cap ? '_cap' : '') + '_diorama.glb'),
      loader.loadAsync('/assets/models/houses/mohanur_parking.glb'),
      loader.loadAsync('/assets/models/houses/neighbours.glb'),
      loader.loadAsync('/assets/models/vehicles/mini_cooper.glb'),
    ]);
    model.traverse(o => {
      if (!(o instanceof T.Mesh)) return;
      o.castShadow = o.receiveShadow = true;
      if (o.name.startsWith('Offices')) offices.push(o);
      if (o.name.startsWith('Crown')) crown.push(o);
      if (o.name.startsWith('Shelter')) shelters.push(o);
    });
    dress(character.scene, profile);
    walker.bind(character);
    scene.add(model);
    journey = createJourney(house.scene, neighbours.scene, car.scene, walker, scene, town, camera, panel);
    ready = true;
    status.textContent = 'Mohanur · WASD to walk';
    frame();
  }
  async function show(town: T.Scene) {
    atStation = false;
    arrive(0);
    buttons.forEach(button => button.hidden = true);
    skip.hidden = true;
    status.textContent = 'Preparing the Mini Cooper…';
    try {
      await (loading ??= load(town));
      if (controls.hidden || playing) return;
      playing = true;
      journey!.reset();
      status.textContent = 'My House';
      skip.hidden = false;
    } catch (error) {
      loading = undefined;
      status.textContent = 'Station unavailable · Return to map and retry';
      console.error(error);
    }
  }
  function update(dt: number, input: KeyboardMovementInput, hour: number) {
    setLightingTime(hour);
    if (!ready) return;
    if (playing && journey) {
      journey.setHomeTime(hour);
      const label = onArrival ? journey.returnDrive(dt) : journey.update(dt);
      if (!label) complete();
      else if (status.textContent !== label) status.textContent = label;
      return;
    }
    // Keep movement local to avoid the village ground bounds.
    const x = pos.x, z = pos.z;
    pos.set(0,0,0);
    updatePlayerMovement(player,input,camera,dt);
    const dx = pos.x, dz = pos.z;
    pos.set(x,.02,z);
    if (!stationBlocked(x+dx,z,island)) pos.x += dx;
    if (!stationBlocked(pos.x,z+dz,island)) pos.z += dz;
    walker.animate(dt,pos.x-x,pos.z-z);
    frame();
    return Math.hypot(pos.x-x,pos.z-z);
  }
  return { get scene() { return journey?.scene ?? scene; }, camera, controls, show, update, stop, driveHome,
    leaveStation() { atStation = false; },
    get driving() { return playing; },
    get atStation() { return atStation; },
    get returning() { return !!onArrival; },
  };
}
