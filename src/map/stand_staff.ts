import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { createRoster, sections, type Worker } from './stand_roster';
import { elapsedHours } from './world_clock';

export function addStaff() {
  const roster = createRoster();
  let duty = roster(elapsedHours());
  const root = new T.Group();
  root.name = 'Bus stand staff';
  const batches: { mesh: T.InstancedMesh; slots: number[] }[] = [];
  const temp = new T.Object3D();
  function dress() {
    for (const {mesh,slots} of batches) {
      slots.forEach((slot,i) => {
        const worker = duty.workers[slot];
        const seed = Array.from(worker.name).reduce((n,c) => n*31+c.charCodeAt(0) >>> 0,0);
        temp.position.set(worker.x,worker.y,worker.z);
        temp.rotation.y = worker.yaw;
        temp.scale.set(1+(seed%9-4)*.022,.9+seed%11*.01,1);
        temp.updateMatrix();
        mesh.setMatrixAt(i,temp.matrix);
        mesh.setColorAt(i,new T.Color(1-(seed%5)*.042,.82+seed%7*.03,.77+seed%6*.045));
      });
      mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
      mesh.computeBoundingSphere();
    }
  }
  new GLTFLoader().load('/assets/models/characters/stand_staff.glb', ({scene}) => {
    scene.traverse(obj => {
      if (!(obj instanceof T.Mesh)) return;
      const slots = duty.workers.flatMap((w,i) => w.model === obj.name ? [i] : []);
      const mesh = new T.InstancedMesh(obj.geometry,obj.material,slots.length);
      mesh.name = obj.name;
      root.add(mesh);
      batches.push({mesh,slots});
    });
    dress();
    const shadow = new T.InstancedMesh(new T.CircleGeometry(.34,12).rotateX(-Math.PI/2),
      new T.MeshBasicMaterial({color:0x352027,transparent:true,opacity:.26,depthWrite:false}),duty.workers.length);
    duty.workers.forEach(({x,y,z},i) => shadow.setMatrixAt(i,new T.Matrix4().makeTranslation(x,y+.012,z)));
    root.add(shadow);
  },undefined,error => console.error('Bus stand staff unavailable',error));

  return {
    root,
    get duty() { return duty; },
    update() {
      const next = roster(elapsedHours());
      if (next === duty) return;
      duty = next;
      dress();
    },
    pick(ray: T.Raycaster) {
      if (!root.parent) return;
      // Check the nearest surface, so a tap on a bus cannot select someone behind it.
      const hit = ray.intersectObject(root.parent,true)[0];
      if (hit?.instanceId === undefined) return;
      return batches.find(b => b.mesh === hit.object)?.slots[hit.instanceId];
    },
  };
}

type Staff = ReturnType<typeof addStaff>;

export function staffDirectory(panel: HTMLElement, canvas: HTMLCanvasElement, signal: AbortSignal,
    camera: T.PerspectiveCamera, focus: (worker: Worker | undefined) => void) {
  const directory = document.createElement('div');
  directory.className = 'staff-directory';
  directory.hidden = true;
  directory.innerHTML = '<div class="staff-heading"><b>On duty</b><small></small><button aria-label="Close staff list">×</button></div><div class="staff-tabs"></div><div class="staff-list"></div>';
  const card = document.createElement('div');
  card.className = 'staff-card';
  card.hidden = true;
  card.innerHTML = '<b></b><span></span><small></small><button aria-label="Close profile">×</button>';
  panel.append(directory,card);
  let staff: Staff | undefined;
  let previous: Staff['duty'] | undefined;
  let section: typeof sections[number] = 'Buses';
  let selected: number | undefined;

  function show(slot: number) {
    if (!staff) return;
    selected = slot;
    const w = staff.duty.workers[slot];
    section = w.section;
    card.querySelector('b')!.textContent = w.name;
    card.querySelector('span')!.textContent = w.job;
    card.querySelector('small')!.textContent = w.location;
    card.hidden = false;
    directory.hidden = true;
    focus(w);
  }
  function list() {
    if (!staff) return;
    const {week,shift,workers} = staff.duty;
    directory.querySelector('small')!.textContent = 'Week '+week+' · '+shift;
    const tabs = directory.querySelector('.staff-tabs')!;
    tabs.replaceChildren();
    for (const label of sections) {
      const tab = document.createElement('button');
      tab.textContent = label;
      tab.classList.toggle('chosen',label===section);
      tab.onclick = () => { section = label; list(); };
      tabs.append(tab);
    }
    const rows = directory.querySelector('.staff-list')!;
    rows.replaceChildren();
    workers.forEach((w,i) => {
      if (w.section !== section) return;
      const row = document.createElement('button');
      row.innerHTML = '<b></b><span></span><small></small>';
      row.querySelector('b')!.textContent = w.name;
      row.querySelector('span')!.textContent = w.job;
      row.querySelector('small')!.textContent = w.location;
      row.onclick = () => show(i);
      rows.append(row);
    });
    directory.hidden = false;
  }
  function close() {
    directory.hidden = card.hidden = true;
    selected = undefined;
  }
  directory.querySelector('button')!.onclick = close;
  card.querySelector('button')!.onclick = () => { close(); focus(undefined); };
  canvas.addEventListener('click',e => {
    if (!staff || !panel.classList.contains('bus-detail')) return;
    const rect = canvas.getBoundingClientRect();
    const ray = new T.Raycaster();
    ray.setFromCamera(new T.Vector2(2*(e.clientX-rect.left)/rect.width-1,1-2*(e.clientY-rect.top)/rect.height),camera);
    const slot = staff.pick(ray);
    if (slot !== undefined) show(slot);
  },{signal});
  return {
    close,
    toggle() {
      if (!directory.hidden) return close();
      if (!card.hidden) { close(); focus(undefined); }
      list();
    },
    update(next: Staff) {
      staff = next;
      if (previous === next.duty) return;
      previous = next.duty;
      if (!directory.hidden) list();
      if (selected !== undefined) show(selected);
    },
  };
}
