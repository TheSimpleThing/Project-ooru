import { stationAngle } from './railway';
import { palette } from './diorama';
import data from './mohanur.json';

type Box = (
  x: number,
  y: number,
  z: number,
  w: number,
  h: number,
  d: number,
  color: string,
  angle?: number,
) => void;
const bus = '1106092622',
  station = '3533387280',
  temple = '3485010302';
export const pinHeights: Record<string, number> = {
  [bus]: 8,
  [station]: 10,
  [temple]: 23,
};
const { plaster: cream, clay: red, shadow: glass, jade } = palette;
const gold = '#e5a64e';
const point = (id: string) => data.places.find((p) => p.id === id)!.point;

// Local X follows the frontage. Positive Z points out towards the street.
function local(box: Box, [cx, cz]: number[], angle: number): Box {
  const u = Math.cos(angle),
    v = Math.sin(angle);
  return (x, y, z, w, h, d, color, turn = 0) =>
    box(
      cx + x * u + z * v,
      y,
      cz - x * v + z * u,
      w,
      h,
      d,
      color,
      angle + turn,
    );
}

function railway(b: Box) {
  // Raised entrance and steps above the station forecourt.
  b(0, .52, -1.9, 34, .82, 12, '#b77856');
  for (let i = 0; i < 4; i++)
    b(0, .25 + .2*i, 5.52 - .4*i, 7.4, .2, .42, cream);
  // Parked coaches on the outer face of the shared island.
  const train: Box = (x,y,z,w,h,d,color) => b(x,y,z-37.2,w,h,d,color);
  for (const x of [-38, -20, -2]) {
    train(x, 2.55, 0, 17.7, 3.1, 3.1, '#286395');
    train(x, 4.23, 0, 17.8, 0.35, 3.25, '#e1e3d6');
    train(x, 3, 0, 17.7, 1.35, 3.18, '#9bd1d9');
    for (let i = -7; i <= 7; i += 2) train(x + i, 3, 0, 1.45, 1, 3.24, glass);
    for (const i of [-6, 6]) train(x + i, 0.85, 0, 3, 0.9, 2.55, '#333840');
  }
}

function shrine(b: Box) {
  b(0, 0.12, 35, 5, 0.04, 22, '#f2d197');
  // A stepped hill and south-facing gateway, illustrative rather than surveyed.
  for (let i = 0; i < 4; i++)
    b(
      0,
      0.78 + i * 1.5,
      0,
      49 - i * 5,
      1.5,
      43 - i * 4,
      i % 2 ? '#91ad60' : '#729855',
    );
  for (let i = 0; i < 14; i++)
    b(0, 0.3 + i * 0.43, 24 - i, 5, 0.5, 1.1, '#ead1a2');
  b(0, 6.2, 0, 32, 0.4, 28, cream);
  for (const side of [-1, 1]) {
    b(15 * side, 7.5, 0, 1, 2.3, 27, cream);
    for (let j = -12; j <= 12; j += 2)
      b(15 * side, 7.5, j, 1.1, 2.35, 0.85, red);
    b(9 * side, 7.5, 13, 12, 2.3, 1, cream);
    for (let j = 4; j <= 14; j += 2) b(j * side, 7.5, 13, 1, 2.35, 1.1, red);
    b(4 * side, 9, 12, 3, 5.5, 5, '#e4ad68');
  }
  b(0, 8.55, -4, 16, 4.35, 14, '#e2a560');
  b(0, 11, -4, 18, 0.7, 16, red);
  b(0, 8.5, 3, 4, 4.2, 0.25, glass);
  for (let i = 0; i < 5; i++) {
    b(
      0,
      12.3 + i * 1.8,
      12,
      11 - i * 1.55,
      1.65,
      5 - i * 0.5,
      i % 2 ? red : jade,
    );
    b(0, 13.1 + i * 1.8, 12, 12 - i * 1.55, 0.45, 5.6 - i * 0.5, cream);
    for (let j = -2; j <= 2; j++)
      b(
        j * (2 - i * 0.3),
        12.35 + i * 1.8,
        14.5 - i * 0.25,
        0.55,
        1,
        0.4,
        gold,
      );
    b(0, 11.7 + i * 1.2, -5, 11 - i * 2, 1.2, 11 - i * 2, i % 2 ? gold : cream);
  }
  for (let j = -2; j <= 2; j++) b(j, 21.1, 12, 0.45, 1.4, 0.6, gold);
}

export function addLandmarks(box: Box) {
  railway(local(box, point(station), stationAngle));
  shrine(local(box, point(temple), 0.16));
  return [
    [...point(bus), 25],
    [-46, -116, 10],
    [-55, -120, 7],
    [500, -608, 9],
    [...point(station), 28],
    [...point(temple), 33],
  ];
}
