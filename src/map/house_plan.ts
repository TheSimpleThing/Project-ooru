import plan from './home_plan.json';

// Reference image coordinates, aligned to the fixed 8.9 × 7 m main roof slab.
// Blender reads the same rectangles to build the partitions and furniture.
export const planX = (u: number) => ((u - 238) * 8.9) / 758 - 4.9;
export const planZ = (v: number) => ((v - 363) * 7) / 579 - 5.5;
export const grille = {
  x: planX(plan.grille[0]),
  start: planZ(plan.grille[1]),
  end: planZ(plan.grille[2]),
};
export const rearDoor = {
  x: planX(plan.backDoor[2]),
  z: planZ(plan.backDoor[1]),
  width: planX(plan.backDoor[2]) - planX(plan.backDoor[0]),
};

function bounds([left, back, right, front]: number[]) {
  return { left: planX(left), right: planX(right), back: planZ(back), front: planZ(front) };
}

const walls = [...plan.walls, plan.porchPost].map(bounds);
const furniture = Object.values(plan.fixtures).map(bounds);
const rooms = Object.entries(plan.rooms).map(([name, rect]) => ({ name, ...bounds(rect) }));

export function roomAt(x: number, z: number) {
  return rooms.find(
    (r) => x >= r.left && x <= r.right && z >= r.back && z <= r.front,
  )?.name;
}

function overlaps(boxes: typeof walls, x: number, z: number, radius: number) {
  for (const b of boxes) {
    const dx = Math.max(0, b.left - x, x - b.right);
    const dz = Math.max(0, b.back - z, z - b.front);
    if (dx * dx + dz * dz < radius * radius) return true;
  }
  return false;
}

export function blockedByPlan(x: number, z: number) {
  // The torso clears low furniture closer than the head clears a wall.
  return overlaps(walls, x, z, 0.30) || overlaps(furniture, x, z, 0.245);
}
