import { addHotel } from './hotel_kaveri';
import { addStaff, staffDirectory } from './stand_staff';
import * as T from 'three/webgpu';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

export const busId = '1106092622';
// Align the plan's entrance with SH95 and its exit with MDR547.
const origin = new T.Vector3(-19, .23, -116);
export const standAngle = -1.43;
const up = new T.Vector3(0,1,0);
export function standPoint(x: number, h: number, z: number) {
  return new T.Vector3(x,h,z).applyAxisAngle(up,standAngle).add(origin);
}

export function inBusStand(x: number, z: number, r: number) {
  const p = new T.Vector3(x,0,z).sub(origin).applyAxisAngle(up,-standAngle);
  return (Math.abs(p.x)<31+r && Math.abs(p.z)<32+r)
    || (Math.abs(p.x)<10+r && p.z < -30 && p.z > -64-r)
    || (Math.abs(p.x+19)<10+r && p.z > 30 && p.z < 51+r);
}

export function addBusStand(parent: T.Group) {
  const staff = addStaff();
  const lamps: T.MeshStandardMaterial[] = [];
  const signs: T.MeshStandardMaterial[] = [];
  const lights: T.PointLight[] = [];
  new GLTFLoader().load('/assets/models/landmarks/mohanur_bus_stand.glb', ({scene}) => {
    scene.position.copy(origin);
    scene.rotation.y = standAngle;
    scene.traverse(obj => {
      if (!(obj instanceof T.Mesh)) return;
      const mat = obj.material;
      if (mat.name === 'Depot fffcec') {
        mat.emissive.setHex(0xfffaf0);
        lamps.push(mat);
      }
      if (mat.name === 'Depot Signs') {
        mat.map.anisotropy = 4;
        mat.emissiveMap = mat.map;
        mat.emissive.setHex(0xfff9eb);
        signs.push(mat);
      }
    });
    for (const [x,z] of [[-8,-13],[-12,0],[-16,13],[14,-2]]) {
      const light = new T.PointLight(0xffedd2,0,14);
      light.position.set(x,4,z);
      scene.add(light);
      lights.push(light);
    }
    addHotel(scene);
    scene.add(staff.root);
    parent.add(scene);
  }, undefined, error => console.error('Bus stand unavailable', error));
  function update(night: number) {
    staff.update();
    for (const mat of lamps) mat.emissiveIntensity = night*3;
    for (const mat of signs) mat.emissiveIntensity = .15 + night*.55;
    for (const light of lights) light.intensity = night*55;
  }
  return { staff, update };
}

export function busViews(panel: HTMLElement, mount: HTMLElement, canvas: HTMLCanvasElement, signal: AbortSignal, walk: () => void) {
  const camera = new T.PerspectiveCamera(51,1,.15,1250);
  const controls = document.createElement('div');
  controls.className = 'station-controls bus-views';
  controls.hidden = true;
  const views = [
    ['Yard', standPoint(42,57,47),standPoint(0,1,3)],
    ['Exit', standPoint(-15,2.15,33),standPoint(-6,2.5,1)],
    ['Shops', standPoint(-1,2.1,10),standPoint(-14,2.55,-3)],
    ['Market', standPoint(2,2,-12),standPoint(17,2,-3)],
  ] as const;
  let active = -1;
  let night = false;
  function button(label: string, click: () => void) {
    const el = document.createElement('button');
    el.textContent = label;
    el.onclick = click;
    controls.append(el);
    return el;
  }
  const buttons = views.map(([label],i) => button(label, () => select(i)));
  let portrait = false;
  const directory = staffDirectory(panel,canvas,signal,camera,worker => {
    if (!worker) return select(active);
    portrait = true;
    const {x,y,z,yaw} = worker;
    const distance = worker.section === 'Autos' ? 1.95 : 2.48;
    camera.position.copy(standPoint(x+Math.sin(yaw)*distance,y+1.64,z+Math.cos(yaw)*distance));
    camera.lookAt(standPoint(x,y+.99,z));
    resize();
  });
  button('Walk', walk);
  button('Staff', directory.toggle);
  const preview = button('Night preview', () => {
    night = !night;
    preview.classList.toggle('chosen',night);
    preview.setAttribute('aria-pressed', String(night));
  });
  button('Back to map', () => select(-1));
  panel.append(controls);
  function resize() {
    // Keep the shallow road, paving and markings distinct on 16-bit depth buffers.
    camera.near = portrait ? .23 : active === 0 ? 25 : .65;
    camera.aspect = mount.clientWidth/mount.clientHeight;
    camera.fov = portrait ? 65 : active === 0 ? Math.max(51, 2*Math.atan(.66/camera.aspect)*180/Math.PI) : 57;
    camera.updateProjectionMatrix();
  }
  function select(index: number) {
    directory.close();
    portrait = false;
    active = index;
    controls.hidden = index < 0;
    panel.classList.toggle('bus-detail', index >= 0);
    if (index < 0) {
      if (night) preview.click();
      return;
    }
    buttons.forEach((el,i) => el.classList.toggle('chosen',i===index));
    const [,eye,target] = views[index];
    camera.position.copy(eye);
    camera.lookAt(target);
    resize();
  }
  return { resize, select, update: directory.update, get camera() { return active >= 0 ? camera : undefined; },
    get night() { return night; } };
}
