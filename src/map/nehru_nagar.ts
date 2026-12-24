import { forecourt, stationPoint } from './railway';
import data from './mohanur.json';
import { palette } from './diorama';

// Approximate traces of the supplied 2898 × 1570 north-up reference.
// Anchor on the star, with scale estimated from the temple and highway.
// Keep these local edits separate from the regenerable OSM extract.
type Pair = [number, number];
type Way = (typeof data.ways)[number];
const home = data.places.find(p => p.id === '14498370832')!.point;
const scale = 3.55;
function local([u, v]: Pair): Pair {
  return [home[0] + (u - 563) / scale, home[1] + (v - 1460) / scale];
}
const way = (id: string) => data.ways.find(w => w.id === id)!;
const original = way('341411870');
const [west, east] = way('346890454').points;
const bends: Pair[] = [[306,1220],[475,1065],[688,862],[893,665],[981,540],[1032,440],[1074,350]];
export const stationRoad = {
  ...original,
  points: [...original.points.slice(0, -1), ...bends.map(local), stationPoint(forecourt.x, forecourt.z), stationPoint(18, forecourt.z)],
};

// Snap the ends of traced lanes to the centre lines of existing roads.
function snap(p: Pair, points: number[][]) {
  const [x,z] = local(p);
  let best = Infinity, result = [x,z];
  for (let i = 1; i < points.length; i++) {
    const [a,b] = points[i-1], [c,d] = points[i];
    const u = c-a, v = d-b;
    const t = Math.max(0, Math.min(1, ((x-a)*u+(z-b)*v)/(u*u+v*v)));
    const distance = Math.hypot(x-a-t*u,z-b-t*v);
    if (distance < best) {
      best = distance;
      result = [a+t*u,b+t*v];
    }
  }
  return result;
}
const station = (p: Pair) => snap(p, stationRoad.points);
const highway = (p: Pair) => snap(p, way('22837271').points);
const frontage = (p: Pair) => snap(p, [west,east,...way('341411871').points.slice(1)]);
const lane = (id: string, ...points: number[][]): Way => ({
  id: 'nehru_' + id, kind:'road', road:'lane', ref:'', points,
});
const westLink = [frontage([411,1462]),local([488,1211]),local([546,1079]),station([493,1050])];
const eastLink = [frontage([706,1554]),local([782,1260]),local([842,1084]),local([912,1028]),local([958,878])];
const middle = [station([475,1065]),local([546,1079]),local([842,1084]),local([1073,1137]),local([1374,1230]),highway([1784,1410])];
const upper = [station([824,735]),local([1084,783]),local([1350,867]),local([1770,1010]),highway([1945,1080])];
const north = [station([1083,485]),local([1221,533]),local([1340,580]),local([1430,565]),highway([2035,760])];
const inner = [station([962,598]),local([1194,656]),local([1495,755]),highway([1978,930])];
const cross = [station([663,890]),local([827,944]),local([912,1028]),local([1270,1080]),local([1555,1172]),highway([1860,1300])];
export const lanes = [
  lane('west', ...westLink),
  lane('east', ...eastLink),
  lane('back', snap([455,1325],westLink),snap([746,1398],eastLink)),
  lane('court', snap([488,1211],westLink),snap([782,1260],eastLink)),
  lane('middle', ...middle),
  lane('cross', ...cross),
  lane('upper', ...upper),
  lane('inner', ...inner),
  lane('north', ...north),
  lane('north_link',north[1],inner[1],snap([1152,804],upper)),
  lane('fish_farm',eastLink[4],upper[1]),
  lane('fish_farm_east',eastLink[4],snap([1140,814],upper)),
  lane('south_link',snap([1050,1400],way('346891360').points),middle[3],snap([1100,1055],cross)),
  lane('temple_link',snap([1290,1518],way('346891360').points),middle[4],snap([1430,1132],cross),snap([1515,922],upper)),
  lane('clinic',station([1120,382]),local([1355,459]),local([1542,467]),highway([2100,660])),
  lane('station_east', station([1190,262]),local([1432,322]),local([1720,414]),highway([2150,557])),
  lane('clinic_link',north[2],local([1355,459]),local([1432,322])),
  lane('upper_link',snap([1495,755],inner),snap([1540,601],north)),
  lane('east_end',snap([1730,1010],upper),snap([1700,1224],cross),snap([1630,1342],middle)),
];

// Suppress generated infill only in the traced neighbourhood. The station
// approach has a planted strip on the rail side and vacant plots opposite.
export function inNeighbourhood(x: number, z: number) {
  const u = 563 + (x-home[0])*scale, v = 1460 + (z-home[1])*scale;
  return v >= 225 && v <= 1570 && u > 1340 - .98*v && u < 2440 - .47*v;
}

// Roof centre, width and depth in reference pixels. Obscured edges, storey
// counts and finishes are illustrative. Gaps between clusters remain open.
type Roof = [number,number,number,number];
const roofs: Roof[] = [
  [563,1460,49,34],[468,1422,52,49],[515,1420,22,47],[565,1404,43,25],
  [623,1436,37,44],[669,1446,37,59],[612,1476,32,25],[477,1523,36,40],
  [513,1296,38,37],[565,1307,39,51],[616,1331,40,45],[667,1340,38,49],
  [711,1349,35,49],[603,1263,35,31],[675,1284,39,31],[723,1282,35,33],
  [567,1165,46,68],[620,1166,38,63],[671,1180,43,66],[725,1188,40,57],
  [770,1181,33,69],[796,1119,30,34],[732,1109,43,21],[615,1112,54,29],
  [760,1484,47,75],[815,1500,43,77],[920,1479,37,82],[971,1498,35,78],
  [1022,1519,41,65],[1075,1541,44,50],[801,1385,26,51],[864,1401,42,44],
  [915,1415,37,32],[982,1437,37,31],[822,1280,33,64],[885,1299,42,54],
  [934,1316,40,58],[989,1332,40,54],[1014,1381,29,29],[1036,1268,18,35],
  [862,1153,54,65],[917,1171,35,72],[971,1185,45,57],[1026,1204,41,58],
  [1089,1360,40,86],[1146,1397,44,58],[1192,1416,36,55],[1241,1428,39,46],
  [1122,1238,40,58],[1180,1266,47,58],[1237,1280,39,53],[1300,1300,46,51],
  [1350,1416,42,65],[1410,1438,48,62],[1475,1450,58,58],[1549,1495,64,60],
  [1583,1421,53,51],[1501,1370,46,49],[1438,1339,48,54],[1681,1435,24,61],
  [980,983,37,57],[1040,984,40,69],[1091,995,41,62],[1146,1013,45,48],
  [1211,1016,44,56],[1253,1030,28,43],[1297,1047,30,49],[1365,1058,38,61],
  [1445,1028,26,66],[1465,962,37,57],[1394,937,36,52],[1329,948,43,63],
  [996,1088,50,30],[1165,1128,43,38],[1218,1142,39,35],[1301,1170,48,41],
  [1362,1186,37,30],[1473,1213,40,45],[1544,1233,42,56],[1612,1253,46,56],
  [1549,1013,46,54],[1603,1056,46,68],[1656,1071,43,52],[1743,1109,27,46],
  [1811,1134,50,66],[1852,1126,19,40],[1766,1229,42,35],[1816,1201,32,41],
  [1078,701,43,64],[1132,718,43,70],[1196,732,27,51],[1244,751,43,63],
  [1291,774,40,65],[1352,803,44,58],[1406,824,39,58],[1487,856,53,59],
  [1552,870,43,60],[1610,893,46,58],[1662,918,44,59],[1734,943,42,53],
  [1796,974,35,58],[1862,985,40,57],[1916,992,20,40],[1111,578,58,57],
  [1250,479,41,40],[1299,492,32,46],[1416,427,48,37],[1450,658,51,82],
  [1569,701,49,78],[1620,723,34,65],[1683,736,43,67],[1745,767,41,63],
  [1797,787,44,58],[1862,812,48,61],[1924,847,40,53],[1194,377,38,29],
  [1249,399,38,24],[1307,413,41,36],[1488,396,43,47],[1551,418,40,46],
  [1615,441,45,40],[1710,474,48,42],[1782,499,39,43],[1833,490,39,54],
  [1895,522,51,59],[1962,554,41,58],[2030,585,40,49],[1616,526,39,44],
  [1691,559,36,57],[1770,598,44,64],[1827,613,39,49],[1895,643,44,49],
  [1968,674,48,44],[2016,685,33,42],[1360,245,43,51],[1428,261,46,45],
  [1481,273,39,48],[1540,295,45,54],[1604,309,44,43],[1673,335,48,61],
  [1742,346,54,62],[1812,367,49,54],[1878,397,40,58],[1946,424,50,63],
  [2009,445,51,63],[2070,472,43,63],
];

type Box = (x:number,y:number,z:number,w:number,h:number,d:number,color:string,angle?:number) => void;
export function addNeighbourhood(
  box: Box, ground: Box, tree: Box,
  nearRoad: (x: number, z: number, radius: number) => boolean,
) {
  const angle = -.30;
  const c = Math.cos(angle), s = Math.sin(angle);
  function plot(u:number,v:number,w:number,d:number,color:string) {
    const [x,z] = local([u,v]);
    ground(x,.055,z,w/scale,.018,d/scale,color,angle);
  }
  plot(352,1380,100,74,'#c6ac81');
  plot(1286,608,103,68,'#c39c72');
  plot(1489,519,127,46,'#b7906c');
  plot(979,832,98,62,'#bfa67a');
  plot(913,964,38,46,'#af996d');
  const colors = [palette.plaster,palette.mint,palette.rose,palette.blue,'#efc287'];
  roofs.forEach(([u,v,w,d],i) => {
    const [x,z] = local([u,v]);
    const width = w/scale, depth = d/scale;
    const h = i % 5 === 0 || i % 13 === 0 ? 6.6 : 3.5;
    const color = i === 0 ? palette.jade : colors[i%colors.length];
    box(x,h/2,z,width,h,depth,color,angle);
    box(x,h+.12,z,width+.22,.25,depth+.22,i===1?'#799cb9':'#f1e3c9',angle);
    const offset = width*.26;
    box(x+c*offset,h+.88,z-s*offset,2.1,1.3,2.1,'#698387',angle);
    for (const side of [-1,1]) {
      const edge = side*(depth/2-.1);
      box(x+s*edge,h+.46,z+c*edge,width,.5,.2,color,angle);
      for (const j of [-1,0,1]) {
        const along = j*width*.28;
        box(x+c*along+s*edge,1.85,z-s*along+c*edge,1.65,1.6,.27,palette.shadow,angle);
      }
    }
  });
  function plant(x: number, z: number, radius: number) {
    if (nearRoad(x,z,radius)) return;
    if (roofs.some(([u,v,w,d]) => {
      const [a,b] = local([u,v]);
      const dx = Math.abs((x-a)*c - (z-b)*s);
      const dz = Math.abs((x-a)*s + (z-b)*c);
      return dx < w/(2*scale)+radius && dz < d/(2*scale)+radius;
    })) return;
    const color = ['#527e55','#73904c','#809d59','#578354'][Math.floor(Math.abs(x+z))%4];
    box(x,1.7,z,.58,3.4,.58,'#956b45');
    tree(x,3.6,z,radius, radius*.9, radius*1.08,color);
  }
  // Small clusters around vacant plots, with a continuous belt on the
  // railway side of Station Road. Keep crowns clear of both rails and lanes.
  for (const [u,v] of [[388,1411],[522,1365],[640,1382],[825,1328],[864,1224],[1080,1277],
    [1138,1325],[1414,1030],[1040,846],[1320,903],[1723,1036],[1321,343],[1524,330],
    [412,1204],[555,1055],[821,1065],[942,933],[1420,969],[1620,1117],[1220,562],
    [514,1391],[756,1152],[697,1448],[1027,1142],[1360,1390],[935,777],[885,834]]) {
    const [x,z] = local([u,v]);
    for (const offset of [-5,0,4]) plant(x+offset,z+offset*.5,2.45);
  }
  stationRoad.points.slice(3).forEach(([x,z],i) => {
    const [a,b] = stationRoad.points[i+2];
    const length = Math.hypot(x-a,z-b);
    for (let j=0; j<length; j+=5) {
      for (const row of [10,17,24]) {
        const offset = row + 1.6*Math.sin(j+row);
        const px = a + ((x-a)*j + (z-b)*offset)/length;
        const pz = b + ((z-b)*j - (x-a)*offset)/length;
        if (pz > -858) plant(px,pz,3.4+.7*Math.cos(j+row));
      }
    }
  });
}
