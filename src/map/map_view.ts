import { createStandWalk } from './stand_walk';
import { createRoadWalk } from './road_walk';
import { frontagePoint } from './construction_boards';
import { busId, busViews } from './bus_stand';
import { createStationView } from './station_view';
import { createGameMenu, type Screen } from './game_menu';
import { createHomeView } from './home_view';
import { OrthographicCamera, Vector3 } from 'three/webgpu';
import { pinHeights } from './landmarks';
import data from './mohanur.json';
import { buildTown } from './town';
import './map.css';
import { worldHour, clockLabel } from './world_clock';

// User-provided neighbourhood anchor, kept separate from the OSM extract.
const [longitude, latitude] = data.origin;
const neighbourhood = {
  id: 'nehru_nagar',
  name: 'Nehru Nagar / E.B. Colony',
  kind: 'neighbourhood',
  point: [
    (78.1383 - longitude) * 111320 * Math.cos((latitude * Math.PI) / 180),
    (latitude - 11.065681) * 110615,
  ],
};

const priority = [
  neighbourhood.name,
  'Mohanur Bus Stand',
  'My House',
  'Mohanur Railway Station',
  'Thursday Market',
  'Kandhamalai Murugan Temple',
  'Railway Station Road',
  'Mohanur–Namakkal Road',
  'Primary School',
  'Mohanur Police Station',
];
const order = (name: string) =>
  priority.includes(name) ? priority.indexOf(name) : 99;

export function createMapView(mount: HTMLElement, canvas: HTMLCanvasElement, setVillageTime: (hour: number) => void) {
  const camera = new OrthographicCamera(-1, 1, 1, -1, 1, 26000);
  const panel = document.createElement('section');
  panel.className = 'town-map';
  panel.innerHTML = `
    <div class="view-links" hidden>
      <button class="menu-link">Menu</button>
      <button class="map-toggle"></button>
    </div>
    <div class="world-clock" hidden><time></time><small></small></div>
    <div class="map-content" hidden>
      <header><small>மோகனூர் &nbsp; / &nbsp; TAMIL NADU</small><strong>Mohanur</strong>
      <select aria-label="Go to place"><option value="">Explore places</option></select>
      <label><input type="checkbox" checked> Illustrative scenery</label></header>
      <div class="markers"></div>
      <button class="street-site" hidden></button>
      <nav aria-label="Map controls">
        <button aria-label="Zoom in">+</button><button aria-label="Zoom out">−</button>
        <button>Overview</button><button>Centre</button>
        <button class="walk-roads">Walk roads</button>
      </nav>
      <footer><span>Drag to pan · Scroll to zoom</span>
      <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">© OpenStreetMap contributors</a></footer>
    </div>`;
  mount.append(panel);
  const controller = new AbortController();
  const { signal } = controller;
  const home = createHomeView(panel, canvas, signal, offset => {
    const frontage = frontagePoint(offset);
    home.returnToGate();
    x = frontage.x;
    z = frontage.z;
    navigate('map');
    walkRoads.click();
  });
  const roads = createRoadWalk(mount);
  const visitStand = () => navigate('bus-stand');
  const station = createStationView(panel, () => navigate('house'), visitStand);
  const walk = createStandWalk(panel, signal, home.needs, () => navigate('house'), () => {
    navigate('map');
    focusPlace(busId);
  });
  const destinations = document.createElement('select');
  destinations.setAttribute('aria-label','Destinations');
  destinations.add(new Option('Destinations',''));
  destinations.add(new Option('Bus Stand','bus-stand'));
  destinations.add(new Option('Railway Station','station'));
  destinations.onchange = () => {
    const next = destinations.value;
    destinations.value = '';
    destinations.blur();
    if (next === 'station' || next === 'bus-stand') navigate(next);
  };
  panel.querySelector('.home-view header')!.append(destinations);
  const links = panel.querySelector<HTMLElement>('.view-links')!;
  const menuLink = links.querySelector<HTMLButtonElement>('.menu-link')!;
  const toggle = links.querySelector<HTMLButtonElement>('.map-toggle')!;
  const content = panel.querySelector<HTMLElement>('.map-content')!;
  const streetSite = content.querySelector<HTMLButtonElement>('.street-site')!;
  const select = panel.querySelector('select')!;
  const extra = panel.querySelector('input')!;
  const mapClock = panel.querySelector<HTMLElement>(':scope > .world-clock')!;
  const mapClockTime = mapClock.querySelector('time')!;
  const mapClockPeriod = mapClock.querySelector('small')!;
  const places = [
    neighbourhood,
    ...data.places.map((p) =>
      p.id === '3485010302' ? { ...p, name: 'Kandhamalai Murugan Temple' } : p,
    ),
    ...data.ways
      .filter((w) => ['341411870', '22837271'].includes(w.id))
      .map((w) => ({
        id: w.id,
        kind: 'road',
        name:
          w.ref === 'SH95' ? 'Mohanur–Namakkal Road' : 'Railway Station Road',
        point: w.ref === 'SH95' ? w.points[28] : w.points[2],
      })),
  ].sort(
    (a, b) => order(a.name) - order(b.name) || a.name.localeCompare(b.name),
  );
  const bus = busViews(panel, mount, canvas, signal, visitStand);
  const markers = places.map((p) => {
    select.add(new Option(p.name + (p.kind === 'atm' ? ' (ATM)' : ''), p.id));
    const el = document.createElement('button');
    el.textContent = p.name.replace(/^Mohanur /, '');
    el.onclick = () => focusPlace(p.id);
    panel.querySelector('.markers')!.append(el);
    return { p, el };
  });
  let town: ReturnType<typeof buildTown> | undefined;
  let x = 0,
    z = -115,
    span = 355;
  let drag: PointerEvent | undefined;
  const tilt = 0.85;
  const yaw = 0.48;
  const sin = Math.sin(yaw),
    cos = Math.cos(yaw);
  function refresh() {
    if (content.hidden) return;
    if (roads.active) return roads.frame();
    bus.resize();
    const w = mount.clientWidth,
      h = mount.clientHeight;
    camera.top = span / 2;
    camera.right = (span * w) / h / 2;
    camera.left = -camera.right;
    camera.bottom = -camera.top;
    camera.position.set(
      x + sin * Math.cos(tilt) * 8000,
      Math.sin(tilt) * 8000,
      z + cos * Math.cos(tilt) * 8000,
    );
    camera.lookAt(x, 0, z);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    const used: number[][] = [];
    for (const { p, el } of [...markers].sort(
      (a, b) =>
        Number(b.p.id === select.value) - Number(a.p.id === select.value),
    )) {
      const selected = p.id === select.value;
      // At street scale prefer the house, while wider views identify the district.
      if (!selected && p === neighbourhood && span < 120) {
        el.hidden = true;
        continue;
      }
      const v = new Vector3(
        p.point[0],
        (extra.checked ? pinHeights[p.id] : undefined) ??
          (p.kind === 'building' ? 8 : 0),
        p.point[1],
      ).project(camera);
      // Separate the near-coincident home and neighbourhood labels at local scale.
      const homeOffset =
        p.id === '14498370832' && span >= 120 && span <= 400 ? 56 : 0;
      const left = ((1 + v.x) * w) / 2,
        top = ((1 - v.y) * h) / 2 - 10 + homeOffset;
      el.classList.toggle('below', homeOffset > 0);
      const half = el.textContent!.length * 3.6 + 19;
      el.hidden =
        !selected &&
        ((span > 500 && order(p.name) >= priority.length) ||
          left < half ||
          left > w - half ||
          top < 55 ||
          top > h - 30 ||
          (left < 225 + half && top < 212) ||
          (left > w - 155 - half && top < 100) ||
          (left > w - 345 - half && top > h - 119) ||
          used.some(
            ([a, b, c]) =>
              Math.abs(top - b) < 48 && Math.abs(left - a) < half + c,
          ));
      if (el.hidden) continue;
      used.push([left, top, half]);
      el.classList.toggle('chosen', selected);
      el.style.left = left + 'px';
      el.style.top = top + 'px';
    }
  }
  let mapSelection = '';
  function focusPlace(id: string) {
    const place = places.find((p) => p.id === id);
    if (!place) return;
    if (place.id === '3533387280') {
      select.value = mapSelection;
      navigate('station');
      return;
    }
    if (place.id === '14498370832') {
      select.value = mapSelection;
      navigate('house');
      return;
    }
    mapSelection = select.value = id;
    [x, z] = place.point;
    span =
      place === neighbourhood
        ? 270
        : place.kind === 'road'
          ? 650
          : pinHeights[id]
            ? 105
            : 155;
    if (id === busId && town) {
      extra.checked = town.scenery.visible = true;
      bus.update(town.staff);
      bus.select(0);
    }
    refresh();
  }
  function zoom(factor: number) {
    span = Math.max(55, Math.min(5500, span * factor));
    refresh();
  }
  select.onchange = () => {
    if (select.value) focusPlace(select.value);
    else {
      mapSelection = '';
      refresh();
    }
    select.blur();
  };
  extra.onchange = () => {
    if (town) town.scenery.visible = extra.checked;
    refresh();
  };
  const [plus, minus, overview, centre, walkRoads] = Array.from(
    panel.querySelectorAll<HTMLButtonElement>('nav button'),
  );
  function stopRoadWalk() {
    streetSite.hidden = true;
    if (roads.active) {
      x = roads.position.x;
      z = roads.position.z;
      mapSelection = select.value = '';
    }
    roads.stop();
    content.classList.remove('walking-roads');
    walkRoads.disabled = false;
    walkRoads.textContent = 'Walk roads';
    walkRoads.title = 'Start on the road nearest the map centre';
  }
  function nearbySite() {
    let best = Infinity;
    let nearest;
    for (const site of town!.sites) {
      const distance = Math.hypot(site.x - roads.position.x, site.z - roads.position.z);
      if (distance <= site.radius && distance < best) {
        best = distance;
        nearest = site;
      }
    }
    return nearest;
  }
  streetSite.onclick = () => {
    if (!roads.active || !nearbySite()?.home) return;
    station.leaveStation();
    home.returnToGate();
    navigate('house');
  };
  walkRoads.onclick = async () => {
    if (!town) return;
    if (roads.active) {
      stopRoadWalk();
      refresh();
      return;
    }
    walkRoads.disabled = true;
    content.inert = true;
    walkRoads.textContent = 'Loading…';
    try {
      await roads.start(town.scene, x, z);
      if (!roads.active) return;
      drag = undefined;
      content.classList.add('walking-roads');
      walkRoads.textContent = 'WASD · Walk  |  M · Back to map';
      walkRoads.title = 'Back to map';
    } catch (error) {
      walkRoads.textContent = 'Retry walking';
      console.error(error);
    } finally {
      content.inert = false;
      walkRoads.disabled = false;
    }
  };
  plus.onclick = () => zoom(0.7);
  minus.onclick = () => zoom(1 / 0.7);
  overview.onclick = () => {
    mapSelection = select.value = '';
    x = 150;
    z = -265;
    span = Math.max(2450, (2450 * mount.clientHeight) / mount.clientWidth);
    refresh();
  };
  centre.onclick = () => {
    mapSelection = select.value = '';
    x = 0;
    z = -115;
    span = 355;
    refresh();
  };
  let screen: Screen = 'menu';
  const menu = createGameMenu(mount, navigate, extra, home.changeProfile);
  function route(): Screen {
    switch (location.hash) {
      case '#bus-stand': return 'bus-stand';
      case '#station': return 'station';
      case '#house':
        return 'house';
      case '#map':
        return 'map';
      case '#settings':
        return 'settings';
      case '#village':
        return 'village';
      default:
        return 'menu';
    }
  }
  function applyScreen() {
    stopRoadWalk();
    bus.select(-1);
    const previous = screen;
    walk.hide();
    screen = route();
    panel.dataset.screen = screen;
    drag = undefined;
    const backdrop = screen === 'menu' || screen === 'settings';
    content.hidden = screen !== 'map';
    links.hidden = backdrop;
    toggle.hidden = screen === 'village';
    toggle.textContent = screen === 'house' || screen === 'station' || screen === 'bus-stand' ? '3D map · M' : 'My House';
    canvas.classList.toggle('mapping', screen === 'map');
    canvas.style.cursor = '';
    menu.show(screen);
    station.stop();
    station.controls.hidden = screen !== 'station';
    if (screen === 'bus-stand') {
      station.leaveStation();
      home.hide();
      town ??= buildTown();
      town.scenery.visible = true;
      town.setLightingTime(worldHour());
      return walk.show(town.staff, town.scene, previous === 'house');
    }
    if (screen === 'house' && previous === 'bus-stand') return home.arriveByCar();
    if (screen === 'house' && station.atStation && town) {
      town.scenery.visible = true;
      town.setLightingTime(worldHour());
      station.driveHome(() => {
        station.controls.hidden = true;
        void home.arriveByCar();
      });
      return;
    }
    if (screen === 'station') {
      home.hide();
      town ??= buildTown();
      town.scenery.visible = true;
      town.setLightingTime(worldHour());
      return station.show(town.scene);
    }
    if (screen === 'map') {
      town ??= buildTown();
      town.scenery.visible = extra.checked;
      refresh();
    }
    if (screen === 'house' || backdrop) return home.show(backdrop);
    home.hide();
  }
  function navigate(next: Screen) {
    if (next === screen) return;
    const hash = next === 'menu' ? '' : '#' + next;
    history.pushState(
      { from: screen },
      '',
      location.pathname + location.search + hash,
    );
    void applyScreen();
  }
  menuLink.onclick = () => navigate('menu');
  toggle.onclick = () => navigate(screen === 'house' || screen === 'station' || screen === 'bus-stand' ? 'map' : 'house');
  window.addEventListener('hashchange', applyScreen, { signal });
  const key = (e: KeyboardEvent) => {
    if (e.target instanceof Element && e.target.closest('.game-over, .kaveri-menu')) return;
    if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
    if (roads.active && e.code === 'KeyE') {
      streetSite.click();
      return;
    }
    if (roads.active && (e.key === 'Escape' || e.code === 'KeyM')) {
      walkRoads.click();
      return;
    }
    if (screen === 'menu') {
      menu.key(e);
      return;
    }
    if (e.key === 'Escape') {
      if (bus.camera) bus.select(-1);
      else if (history.state?.from) history.back();
      else navigate('menu');
    } else if (
      (screen === 'house' || screen === 'station' || screen === 'bus-stand' || screen === 'map') &&
      e.code === 'KeyM' &&
      !(e.target instanceof HTMLSelectElement)
    ) {
      toggle.click();
    }
  };
  window.addEventListener('keydown', key, { signal });
  window.addEventListener('resize', refresh, { signal });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (content.hidden || bus.camera || roads.active) return;
      e.preventDefault();
      zoom(Math.exp(e.deltaY * 0.0016));
    },
    { passive: false, signal },
  );
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (content.hidden || bus.camera || roads.active) return;
      canvas.setPointerCapture(e.pointerId);
      drag = e;
    },
    { signal },
  );
  canvas.addEventListener('lostpointercapture', () => (drag = undefined), {
    signal,
  });
  canvas.addEventListener(
    'pointermove',
    (e) => {
      if (!drag || e.pointerId !== drag.pointerId) return;
      const dx = ((drag.clientX - e.clientX) * span) / mount.clientHeight;
      const dz =
        ((drag.clientY - e.clientY) * span) /
        mount.clientHeight /
        Math.sin(tilt);
      x = Math.max(-11300, Math.min(2050, x + dx * cos + dz * sin));
      z = Math.max(-5800, Math.min(1100, z - dx * sin + dz * cos));
      drag = e;
      refresh();
    },
    { signal },
  );
  const ready = applyScreen();
  return {
    ready,
    get camera() {
      if (roads.active) return roads.camera;
      if (screen === 'bus-stand') return walk.camera;
      if (screen === 'station' || station.returning) return station.camera;
      return screen === 'map' ? bus.camera ?? camera : home.camera;
    },
    update(dt: number, input: Parameters<typeof home.update>[1], distance = 0) {
      const hour = worldHour();
      mapClock.hidden = !(screen === 'map' || screen === 'village' || screen === 'station' || station.returning || walk.scene);
      const clock = clockLabel(hour);
      if (mapClockTime.textContent !== clock.time) mapClockTime.textContent = clock.time;
      if (mapClockPeriod.textContent !== clock.period) mapClockPeriod.textContent = clock.period;
      if (screen === 'village') setVillageTime(hour);
      town?.setLightingTime(bus.night ? 21 : hour);
      if (screen === 'station' || station.returning) {
        const driving = station.driving;
        const distance = station.update(dt,input,hour) ?? 0;
        return home.update(dt,input,hour,{activity:driving ? 'driving' : distance ? 'walking' : 'idle', distance});
      }
      if (screen === 'bus-stand') {
        const distance = walk.update(dt,input,hour) ?? 0;
        home.update(dt,input,hour,{activity:walk.activity ?? (distance ? 'walking' : 'idle'),distance});
      } else if (screen === 'map' || screen === 'village') {
        if (roads.active) {
          distance = roads.update(dt, input, home.needs.pace());
          const site = nearbySite();
          streetSite.hidden = !site;
          if (site) {
            streetSite.disabled = !site.home;
            const text = site.home ? 'E · Return to My House gate' : `${site.name} · UNDER CONSTRUCTIONS`;
            if (streetSite.textContent !== text) streetSite.textContent = text;
          }
        }
        home.update(dt,input,hour,{activity:distance ? 'walking' : 'idle',distance});
      } else home.update(dt,input,hour);
      if (town && bus.camera) bus.update(town.staff);
    },
    get scene() {
      if (screen === 'bus-stand' && walk.scene) return walk.scene;
      if (screen === 'station' || station.returning) return station.scene;
      if (screen === 'village') return undefined;
      return screen === 'map' || screen === 'bus-stand' ? town?.scene : home.scene;
    },
    dispose() {
      roads.stop();
      controller.abort();
      menu.dispose();
      panel.remove();
    },
  };
}
