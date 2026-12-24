import { saveClock } from './world_clock';
// Coordinates follow scripts/build_bus_stand.py, before the map rotation.
const drivers = ['Kali','Chandran','Ilavarasan','Shajeedh','Ansar Bhai','Netaji'];
const conductors = ['Sebastian','Muthu','Vigneshwar','Ramaraj','Shadiq','Srinivasan'];
const cleaners = ['Revathi','Sakthi','Lakshmi','Murugan','Kavitha','Senthil'];
export const fleet = [
  [-3.9,-17,-.292,'Trichy → Mohanur'],
  [-8.7,-1,-.292,'Mohanur → Namakkal'],
  [-13.5,15,-.292,'Mohanur → Karur'],
  [6,-.2,-1.89,'Mohanur → Salem'],
  [8,6,-1.89,'Velur → Mohanur'],
  [10,12.2,-1.89,'Vangal → Namakkal'],
] as const;
export const autos = [[-5,25,-1.84],[0,23.5,-1.8],[17,18,-1.88],[22,15,-2.2],[24,10,-1.94]];
export const sections = ['Buses','Market','Hotel','Restroom','Autos'] as const;
type Section = typeof sections[number];
export type Worker = {
  name: string; job: string; location: string; section: Section; model: string;
  x: number; y: number; z: number; yaw: number;
};

function shuffled(pool: string[], previous?: string[]) {
  const order = pool.slice();
  do {
    for (let i = order.length-1; i > 0; i--) {
      const j = Math.floor(Math.random()*(i+1));
      [order[i],order[j]] = [order[j],order[i]];
    }
  } while (previous && order.some((name,i) => previous[i] === name));
  return order;
}

const autoPool = ['Saravanan','Balu','Kumar','Ravi','Prakash','Mani','Velu','Raja'];
const rosterKey = 'ooru.stand.roster.v1';
type SavedRoster = {
  autoNames: string[]; driving: string[]; tickets: string[]; cleaner: string;
  week: number; shift: number;
};

function restore(): SavedRoster | undefined {
  try {
    const data = JSON.parse(localStorage.getItem(rosterKey) ?? 'null');
    const valid = (list: string[],pool: string[]) => Array.isArray(list) &&
      list.length === pool.length && new Set(list).size === pool.length &&
      list.every(name => pool.includes(name));
    if (data && valid(data.autoNames,autoPool) && valid(data.driving,drivers) &&
        valid(data.tickets,conductors) && cleaners.includes(data.cleaner) &&
        Number.isSafeInteger(data.week) && Number.isSafeInteger(data.shift)) return data;
  } catch { /* A corrupt save must not prevent entering the stand. */ }
}

export function createRoster() {
  const saved = restore();
  const autoNames = saved?.autoNames ?? shuffled(autoPool);
  let lastWeek = saved?.week ?? -1, lastShift = saved?.shift ?? -1;
  let driving = saved?.driving ?? [], tickets = saved?.tickets ?? [], cleaner = saved?.cleaner ?? '';
  let current: {week: number; shift: string; workers: Worker[]};
  return (elapsed: number) => {
    // The game begins at 08:00 on day one. The night shift spans midnight.
    const hour = elapsed + 8;
    const week = Math.floor(hour / 168);
    const shift = Math.floor((hour-6)/8);
    if (current && shift === lastShift && week === lastWeek) return current;
    const changed = week !== lastWeek || shift !== lastShift;
    if (week !== lastWeek) {
      driving = shuffled(drivers,driving);
      tickets = shuffled(conductors,tickets);
      lastWeek = week;
    }
    if (shift !== lastShift) {
      cleaner = shuffled(cleaners.filter(name => name !== cleaner))[0];
      lastShift = shift;
    }
    if (changed) {
      saveClock();
      try {
        const data: SavedRoster = { autoNames, driving, tickets, cleaner, week, shift };
        localStorage.setItem(rosterKey,JSON.stringify(data));
      } catch { /* Retain this session's assignments without storage. */ }
    }
    const period = ['6 am – 2 pm','2 pm – 10 pm','10 pm – 6 am'][shift%3];
    const workers: Worker[] = [];
    function place(section: Section,location: string,x: number,z: number,yaw: number,y=0) {
      const c = Math.cos(yaw), s = Math.sin(yaw);
      return (name: string,job: string,model: string,across: number,forward: number,turn=0) =>
        workers.push({name,job,model,section,location,x:x+c*across+s*forward,
          y,z:z-s*across+c*forward,yaw:yaw+turn});
    }
    fleet.forEach(([x,z,a,route],i) => {
      const bus = place('Buses', 'Bus '+(i+1)+' · '+route,x,z,a);
      bus(driving[i],'Driver','Driver',.66,6.37,-.24);
      bus(tickets[i],'Conductor','Conductor',-.66,6.37,.24);
    });
    const east = -Math.atan2(1,.46);
    const stall = (section: Section,label: string) => place(section,label,17,-2,east,.2);
    const flowers = stall('Market','Flower shop');
    flowers('Chitradevi','Flower vendor','Florist',-13.83,.89);
    flowers('Shobika','Flower vendor','Florist',-10.13,1.83);
    const fruit = stall('Market','Fruit shop');
    fruit('Manickam','Fruit vendor','Vendor',-6.23,1.08);
    fruit('Selvan','Fruit vendor','Vendor',-2.43,1.84);
    const hotel = stall('Hotel','Hotel Kaveri');
    hotel('Desinghu','Owner','Proprietor',1.06,1.78);
    hotel('Ganesh','Dosa master','Cook',2.66,1.84);
    hotel('Rahul','Tea & coffee master','Cook',4.19,1.84);
    hotel('Farooq','Barotta master','Cook',5.68,1.84);
    hotel('Ranjani','Kitchen staff','Kitchen',1.39,.55);
    hotel('Shailaja','Kitchen staff','Kitchen',6.65,1.81);
    const restroom = stall('Restroom','Public restroom');
    restroom('Pandi','Manager','Attendant',8.64,1.58);
    restroom(cleaner,'Cleaner · '+period,'Cleaner',11.41,1.42);
    autos.forEach(([x,z,a],i) =>
      place('Autos','Auto '+(i+1),x,z,a)(autoNames[i],'Auto driver','Auto',i===4 ? 2.2 : 1.17,i===4 ? 1.9 : .51,i===4 ? .8 : .66));
    return current = {week: week+1, shift: period, workers};
  };
}
