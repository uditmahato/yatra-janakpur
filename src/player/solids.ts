/** Anything the bike cannot ride through: an outline on the ground, with a height. */
export interface Solid {
  /** Corner points as x, z, x, z, ... The last corner joins back to the first. */
  points: readonly number[];
  height: number;
}

interface BoxedSolid extends Solid {
  minX: number;
  minZ: number;
  maxX: number;
  maxZ: number;
}

const CELL = 24;
/** Solids this close to a square are listed in it, so one look-up is enough. */
const MARGIN = 2;
const NOTHING: readonly BoxedSolid[] = [];

/** Every solid in the city, sorted into squares so only nearby ones are checked. */
export class SolidMap {
  private readonly cells = new Map<number, BoxedSolid[]>();

  constructor(solids: readonly Solid[]) {
    for (const solid of solids) this.add(withBounds(solid));
  }

  /** Solids within 2 m of a point, and some others close by. */
  near(x: number, z: number): readonly BoxedSolid[] {
    return this.cells.get(cellKey(Math.floor(x / CELL), Math.floor(z / CELL))) ?? NOTHING;
  }

  private add(solid: BoxedSolid): void {
    const lastX = Math.floor((solid.maxX + MARGIN) / CELL);
    const lastZ = Math.floor((solid.maxZ + MARGIN) / CELL);
    for (let x = Math.floor((solid.minX - MARGIN) / CELL); x <= lastX; x++) {
      for (let z = Math.floor((solid.minZ - MARGIN) / CELL); z <= lastZ; z++) {
        const key = cellKey(x, z);
        const cell = this.cells.get(key);
        if (cell) cell.push(solid);
        else this.cells.set(key, [solid]);
      }
    }
  }
}

export type { BoxedSolid };

export function withBounds(solid: Solid): BoxedSolid {
  const { points, height } = solid;
  let [minX, minZ, maxX, maxZ] = [Infinity, Infinity, -Infinity, -Infinity];
  for (let i = 0; i < points.length; i += 2) {
    minX = Math.min(minX, points[i]!);
    maxX = Math.max(maxX, points[i]!);
    minZ = Math.min(minZ, points[i + 1]!);
    maxZ = Math.max(maxZ, points[i + 1]!);
  }
  return { points, height, minX, minZ, maxX, maxZ };
}

/** A box seen from above, turned by `angle` the same way as a heading. */
export function boxSolid(
  x: number,
  z: number,
  width: number,
  depth: number,
  height: number,
  angle = 0,
): Solid {
  const cos = Math.cos(angle);
  const sin = Math.sin(angle);
  const points = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ].flatMap(([sideX, sideZ]) => {
    const dx = (sideX! * width) / 2;
    const dz = (sideZ! * depth) / 2;
    return [x + dx * cos + dz * sin, z - dx * sin + dz * cos];
  });
  return { points, height };
}

function cellKey(x: number, z: number): number {
  return (x + 4096) * 8192 + (z + 4096);
}
