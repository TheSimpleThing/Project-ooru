import * as T from 'three/webgpu';
import data from './mohanur.json';
import type { streets } from './town';

const homeId = '14498370832';
const home = data.places.find(place => place.id === homeId)!;
const [west, east] = data.ways.find(way => way.id === '346890454')!.points;
const continuation = data.ways.find(way => way.id === '341411871')!.points[1];
const frontage = new T.CurvePath<T.Vector2>();
const start = new T.Vector2(...west);
const bend = new T.Vector2(...east);
frontage.add(new T.LineCurve(start, bend));
frontage.add(new T.LineCurve(bend, new T.Vector2(...continuation)));
const homeDistance = new T.Vector2(...home.point).sub(start).dot(bend.clone().sub(start).normalize());

export function frontagePoint(offset: number) {
  const point = frontage.getPoint((homeDistance + offset) / frontage.getLength());
  return { x: point.x, z: point.y };
}

const excluded = new Set([homeId, '1106092622', '3533387280', '3485010302', '7463031549', '11841210266', '11841210268']);
const pending = data.places.filter(place => !excluded.has(place.id) && place.kind !== 'atm');
for (const way of data.ways) {
  if (way.kind !== 'building' || pending.some(place => place.id === way.id)) continue;
  const point = [0, 1].map(axis => way.points.reduce((sum, vertex) => sum + vertex[axis], 0) / way.points.length);
  pending.push({ id: way.id, kind: way.kind, name: 'Building', point });
}

export function roadsideSites(streetList: typeof streets) {
  const roads = streetList.filter(segment => segment.way.kind === 'road');
  const sites: { x: number; z: number; radius: number; name: string; home: boolean; id: string }[] = [];
  for (const place of [home, ...pending]) {
    const [x, z] = place.point;
    let best = Infinity;
    let anchor;
    for (const road of roads) {
      const { a, b, u, v, len, r } = road;
      if (place === home && road.way.id !== '346890454') continue;
      const along = T.MathUtils.clamp((x - a) * u + (z - b) * v + (place === home ? 3.75 : 0), 0, len);
      const side = Math.sign((z - b) * u - (x - a) * v) || 1;
      for (const shift of place === home ? [0] : [0, -4, 4, -8, 8, -12, 12]) {
        const at = along + shift;
        if (at < 0 || at > len) continue;
        const sx = a + u * at - side * v * (r + 1.4);
        const sz = b + v * at + side * u * (r + 1.4);
        const score = Math.hypot(sx - x, sz - z);
        if (score >= best || sites.some(site => Math.hypot(site.x - sx, site.z - sz) < 3.5)) continue;
        if (roads.some(other => {
          const dx = sx - other.a, dz = sz - other.b;
          const projection = T.MathUtils.clamp(dx * other.u + dz * other.v, 0, other.len);
          return Math.hypot(dx - projection * other.u, dz - projection * other.v) < other.r + 1.3;
        })) continue;
        best = score;
        anchor = { x: sx, z: sz, radius: r + 3.5, name: place.name, home: place === home, id: place.id };
      }
    }
    if (anchor) sites.push(anchor);
  }
  return sites;
}

function face(home: boolean) {
  const canvas = document.createElement('canvas');
  canvas.width = 768;
  canvas.height = 320;
  const paint = canvas.getContext('2d')!;
  paint.fillStyle = '#563f30';
  paint.fillRect(0, 0, 768, 320);
  paint.fillStyle = '#fff1ce';
  paint.fillRect(10, 10, 748, 300);
  paint.fillStyle = home ? '#20584e' : '#ae482b';
  paint.fillRect(23, 23, 722, 137);
  paint.textAlign = 'center';
  paint.fillStyle = '#fff7dc';
  paint.font = 'bold 110px sans-serif';
  paint.fillText(home ? 'MY HOUSE' : 'UNDER', 384, 130, 680);
  paint.fillStyle = '#362e27';
  paint.font = 'bold 84px sans-serif';
  paint.fillText(home ? 'NEHRU NAGAR' : 'CONSTRUCTIONS', 384, 257, 695);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  return new T.MeshBasicMaterial({ map: texture });
}

const plane = new T.PlaneGeometry(1, 1);
let construction: T.MeshBasicMaterial | undefined;

export function updateNotices(block: T.Group) {
  for (const notice of block.children.filter(part => part.name.startsWith('Notice_'))) {
    const sign = new T.Mesh(plane, construction ??= face(false));
    sign.position.copy(notice.position);
    sign.position.y += 1.405;
    sign.position.z += .12;
    sign.scale.set(2.26, 1.04, 1);
    block.add(sign);
  }
}

export function addBoards(scene: T.Scene, sites: ReturnType<typeof roadsideSites>) {
  const posts = new T.InstancedMesh(new T.BoxGeometry(.1, 1.55, .1), new T.MeshLambertMaterial({color: '#70513d'}), sites.length * 2);
  const boards = new T.InstancedMesh(plane, construction ??= face(false), sites.length - 1);
  const marker = new T.Mesh(plane, face(true));
  const transform = new T.Object3D();
  const yaw = Math.atan2(18, 35);
  sites.forEach((site, index) => {
    for (const [post, offset] of [-.86, .86].entries()) {
      posts.setMatrixAt(index * 2 + post, new T.Matrix4().makeTranslation(
        site.x + offset * Math.cos(yaw), .775, site.z - offset * Math.sin(yaw),
      ));
    }
    transform.rotation.set(-.52, yaw, 0, 'YXZ');
    transform.scale.set(2.6, 1.1, 1);
    transform.position.set(site.x, 1.78, site.z);
    transform.updateMatrix();
    if (site.home) marker.applyMatrix4(transform.matrix);
    else boards.setMatrixAt(index - 1, transform.matrix);
  });
  scene.add(posts, boards, marker);
}
