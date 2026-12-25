import { hotelVisit } from './hotel_visit';
import type { createNeeds } from '../player/needs';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createHomeWalker } from '../player/home_walker';
import { dress, readProfile } from '../player/profile';
import type { KeyboardMovementInput } from '../player/KeyboardMovementInput';
import { updatePlayerMovement } from '../systems/playerMovementSystem';
import { standSpace, standSpawn } from './stand_space';
import type { addStaff } from './stand_staff';
import { createJourney } from './station_journey';
import { clockLabel } from './world_clock';

type Staff = ReturnType<typeof addStaff>;

// The exported canopy shares meshes with lower details. Keep the originals
// intact for the map and switch only the overhead faces out near the player.
function cutaways(model: T.Object3D) {
  const parts: {mesh:T.Mesh; full:T.BufferGeometry; low:T.BufferGeometry; zone:string}[] = [];
  model.traverse(mesh => {
    if (!(mesh instanceof T.Mesh)) return;
    const zone = mesh.name.split('_')[0];
    const limit = zone==='Bazaar' ? 2.39 : zone==='Verge' ? 3.3 :
      zone==='Arcade' || zone==='Concourse' ? 4 : 0;
    if (!limit) return;
    const full = mesh.geometry;
    const index = full.index;
    if (!index || full.boundingBox?.max.y <= limit) return;
    const p = full.attributes.position;
    const keep: number[] = [];
    for (let i=0;i<index.count;i+=3) {
      const a = index.getX(i), b = index.getX(i+1), c = index.getX(i+2);
      if (Math.min(p.getY(a),p.getY(b),p.getY(c)) < limit) keep.push(a,b,c);
    }
    const low = full.clone();
    low.setIndex(keep);
    parts.push({mesh,full,low,zone});
  });
  return (pos?:T.Vector3) => {
    for (const {mesh,full,low,zone} of parts) {
      const hide = pos && (zone==='Verge' ? Math.hypot(pos.x-12,pos.z-20)<7 :
        zone==='Bazaar' ? pos.x>11+.46*pos.z && Math.abs(pos.z+2)<19 :
        pos.x < -8-.3*pos.z && Math.abs(pos.z)<35);
      mesh.geometry = hide ? low : full;
      mesh.visible = !hide || !!low.index?.count;
    }
  };
}

export function createStandWalk(panel:HTMLElement,signal:AbortSignal,needs:ReturnType<typeof createNeeds>,home:()=>void,views:()=>void) {
  const camera = new T.OrthographicCamera(-1,1,1,-1,.1,150);
  const walker = createHomeWalker();
  const player = {root:walker.root,moveSpeed:4};
  const pos = walker.root.position;
  const ui = document.createElement('div');
  ui.className = 'stand-walk';
  ui.hidden = true;
  ui.innerHTML = `<header><small>MOHANUR</small><strong>Bus Stand</strong><time></time></header>
    <div class="stand-near" hidden><small>NEARBY</small><b></b><span></span><button>Next · E</button></div>
    <div class="station-controls"><span>WASD · Walk</span><button>Rotate · R</button>
    <button>Views &amp; staff</button><button class="chosen">My House</button></div>`;
  panel.append(ui);
  const clock = ui.querySelector('time')!;
  const info = ui.querySelector<HTMLElement>('.stand-near')!;
  const title = info.querySelector('b')!, detail = info.querySelector('span')!;
  const status = ui.querySelector('.station-controls span')!;
  const [next,rotate,browse,back] = ui.querySelectorAll('button');
  const hotel = hotelVisit(ui,walker,needs);
  browse.onclick = views;
  const tripBar = document.createElement('div');
  tripBar.className = 'station-controls bus-trip';
  tripBar.hidden = true;
  tripBar.innerHTML = '<span role="status"></span><button>Skip drive</button>';
  panel.append(tripBar);
  const tripLabel = tripBar.querySelector('span')!;
  let journey: ReturnType<typeof createJourney> | undefined;
  let car: T.Group | undefined;
  let drive: 'out' | 'back' | undefined;
  let inYard = false;
  function arrive() {
    const returning = drive==='back';
    drive = undefined;
    tripBar.hidden = true;
    if (returning) return home();
    journey!.finish();
    walker.root.removeFromParent();
    pos.set(standSpawn.x,0,standSpawn.z);
    walker.root.visible = true;
    duty = undefined;
    ui.hidden = false;
    status.textContent = 'Arriving at the auto stand…';
  }
  tripBar.querySelector('button')!.onclick = arrive;
  function startDrive(direction:'out'|'back') {
    if (!journey || drive) return;
    hotel.close();
    drive = direction;
    cut?.();
    inYard = false;
    ui.hidden = true;
    tripBar.hidden = false;
    tripLabel.textContent = direction==='out' ? 'My House' : 'Bus Stand · Auto stand';
    journey.reset(direction==='back');
  }
  back.onclick = () => startDrive('back');
  let staff: Staff;
  let duty: Staff['duty'] | undefined;
  let space: ReturnType<typeof standSpace>;
  let nearby: ReturnType<typeof space.nearby> = [];
  let selected = 0, yaw = .38;
  let profile = '', loaded = false;
  let cut: ReturnType<typeof cutaways> | undefined;
  let request = 0;
  function describe() {
    info.hidden = !nearby.length;
    if (!nearby.length) return;
    const item = nearby[selected];
    title.textContent = item.title;
    detail.textContent = item.detail;
    next.hidden = nearby.length<2;
    next.textContent = (hotel.near ? 'Next detail   ' : 'Next · E   ')+(selected+1)+' / '+nearby.length;
  }
  next.onclick = () => {
    if (nearby.length) { selected = (selected+1)%nearby.length; describe(); }
  };
  rotate.onclick = () => { yaw += Math.PI/2; };
  window.addEventListener('keydown',e => {
    if (ui.hidden || e.repeat || e.altKey || e.ctrlKey || e.metaKey) return;
    if (hotel.open) return;
    if (e.code==='KeyE') {
      if (hotel.near) hotel.interact();
      else next.click();
    }
    if (e.code==='KeyF' && nearby.some(item=>item.title==='Mini Cooper')) startDrive('back');
    if (e.code==='KeyR') rotate.click();
  },{signal});

  async function show(current:Staff, town:T.Scene, fromHome:boolean) {
    staff = current;
    const id = ++request;
    ui.hidden = false;
    back.disabled = true;
    status.textContent = 'Preparing the Mini Cooper…';
    yaw = .38;
    duty = undefined;
    const outfit = readProfile();
    const key = JSON.stringify(outfit);
    loaded = false;
    try {
      const loader = new GLTFLoader();
      const [character,models] = await Promise.all([
        profile===key ? undefined : loader.loadAsync('/assets/models/characters/jairam'+
          (outfit.cap ? '_cap' : '')+'_diorama.glb'),
        journey ? undefined : Promise.all([
          loader.loadAsync('/assets/models/houses/mohanur_parking.glb'),
          loader.loadAsync('/assets/models/houses/neighbours.glb'),
          loader.loadAsync('/assets/models/vehicles/mini_cooper.glb'),
        ]),
      ]);
      if (id!==request || signal.aborted) return;
      if (character) {
        dress(character.scene,outfit);
        walker.bind(character);
        profile = key;
      }
      if (models) {
        car = models[2].scene;
        journey = createJourney(models[0].scene,models[1].scene,car,walker,town,town,camera,panel,'bus-stand');
      }
      loaded = true;
      back.disabled = false;
      if (fromHome) startDrive('out');
      else arrive();
    } catch (error) {
      status.textContent = 'Drive unavailable · Re-enter to retry';
      console.error(error);
    }
  }
  function hide() {
    hotel.close();
    request++;
    drive = undefined;
    inYard = false;
    ui.hidden = info.hidden = tripBar.hidden = true;
    walker.root.removeFromParent();
    car?.removeFromParent();
    cut?.();
  }
  function frame(model:T.Object3D) {
    const aspect = panel.clientWidth/Math.max(1,panel.clientHeight);
    const zoom = hotel.zoom;
    camera.top = (hotel.eating ? 1.88-.55*zoom : hotel.near ? 5.5 : 7)/Math.min(1,aspect);
    camera.bottom = -camera.top;
    camera.right = camera.top*aspect;
    camera.left = -camera.right;
    camera.near = hotel.eating ? (hotel.standing ? 20.38 : 20.55) : .1;
    camera.updateProjectionMatrix();
    const target = model.localToWorld(pos.clone());
    target.y += hotel.eating ? .9 : .8;
    if (hotel.eating) target.addScaledVector(new T.Vector3(Math.sin(hotel.angle),0,Math.cos(hotel.angle))
      .applyQuaternion(model.quaternion),-.26);
    const viewYaw = hotel.eating ? hotel.angle+(hotel.standing ? 1.89 : 2.04)+.18*zoom : yaw;
    camera.position.copy(target).add(new T.Vector3(Math.sin(viewYaw)*20,hotel.eating?(hotel.standing?11:12)-3*zoom:39,Math.cos(viewYaw)*20)
      .applyQuaternion(model.quaternion));
    camera.lookAt(target);
  }
  function update(dt:number,input:KeyboardMovementInput,hour:number) {
    if (drive && journey) {
      journey.setHomeTime(hour);
      const label = drive==='out' ? journey.update(dt) : journey.returnDrive(dt);
      if (label) {
        if (label!==tripLabel.textContent) tripLabel.textContent = label;
        return;
      }
      arrive();
      if (ui.hidden) return;
    }
    const model = staff.root.parent;
    if (!loaded || !model) return;
    const changed = duty!==staff.duty;
    if (!inYard) {
      inYard = true;
      cut ??= cutaways(model);
      model.add(walker.root);
      walker.stand();
      status.textContent = 'WASD · Walk';
      frame(model);
    }
    if (changed) {
      duty = staff.duty;
      space = standSpace(duty.workers);
    }
    const text = 'Week '+staff.duty.week+' · '+clockLabel(hour).time;
    if (clock.textContent!==text) clock.textContent = text;
    const wasNear = hotel.near;
    hotel.update(dt);
    if (wasNear!==hotel.near) describe();
    if (hotel.open || hotel.eating) {
      frame(model);
      return;
    }
    // Get the shared controller's displacement in world space before applying
    // local collision tests. This keeps the village clamp away from the apron.
    const x = pos.x, z = pos.z;
    pos.set(0,0,0);
    updatePlayerMovement(player,input,camera,dt);
    pos.applyQuaternion(model.quaternion.clone().invert());
    const steps = Math.max(1,Math.ceil(pos.length()/.1));
    const dx = pos.x/steps, dz = pos.z/steps;
    pos.set(x,0,z);
    for (let i=0;i<steps;i++) {
      if (!space.blocked(pos.x+dx,pos.z)) pos.x+=dx;
      if (!space.blocked(pos.x,pos.z+dz)) pos.z+=dz;
    }
    pos.y = space.floor(pos.x,pos.z);
    const distance=walker.animate(dt,pos.x-x,pos.z-z);
    if (hotel.needsFrame() || changed || x!==pos.x || z!==pos.z) {
      cut?.(pos);
      nearby = space.nearby(pos.x,pos.z);
      selected = 0;
      describe();
    }
    frame(model);
    return distance;
  }
  return {show,hide,update,camera,get activity(){return drive ? "driving" as const : hotel.activity;},get scene() { return drive ? journey?.scene : undefined; }};
}
