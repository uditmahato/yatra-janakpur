import { angleBetween, clamp } from '../../core/math';
import { forwardOf, pushOut, type Placement } from '../../player/collision';
import type { SolidMap } from '../../player/solids';
import type { Road } from './cityData';

interface Piece {
  road: Road;
  ax: number;
  az: number;
  bx: number;
  bz: number;
  half: number;
}

export interface StreetPoint {
  road: Road;
  /** The nearest point on the middle of the road. */
  x: number;
  z: number;
  /** Along the road, in one of its two directions. */
  heading: number;
  half: number;
  distance: number;
}

const CELL = 50;
/** Keeps the bike this far from the edge of the road. */
const EDGE_GAP = 0.6;

/** Answers "which street is this?" and "where can I ride near here?". */
export class Streets {
  private readonly cells = new Map<string, Piece[]>();

  constructor(roads: readonly Road[]) {
    for (const road of roads) {
      if (!road.ride) continue;
      const { points } = road;
      for (let i = 0; i + 3 < points.length; i += 3) {
        this.add({
          road,
          ax: points[i]!,
          az: points[i + 1]!,
          bx: points[i + 3]!,
          bz: points[i + 4]!,
          half: Math.min(points[i + 2]!, points[i + 5]!),
        });
      }
    }
  }

  nearest(x: number, z: number, maxDistance: number): StreetPoint | null {
    let best: StreetPoint | null = null;
    const first = (value: number): number => Math.floor((value - maxDistance) / CELL);
    const last = (value: number): number => Math.floor((value + maxDistance) / CELL);
    for (let cx = first(x); cx <= last(x); cx++) {
      for (let cz = first(z); cz <= last(z); cz++) {
        for (const piece of this.cells.get(`${cx},${cz}`) ?? []) {
          const { ax, az, bx, bz } = piece;
          const dx = bx - ax;
          const dz = bz - az;
          const length = dx * dx + dz * dz;
          if (length === 0) continue;
          const t = clamp(((x - ax) * dx + (z - az) * dz) / length, 0, 1);
          const px = ax + dx * t;
          const pz = az + dz * t;
          const distance = Math.hypot(x - px, z - pz);
          if (distance > (best?.distance ?? maxDistance)) continue;
          const heading = Math.atan2(-dx, -dz);
          best = { road: piece.road, x: px, z: pz, heading, half: piece.half, distance };
        }
      }
    }
    return best;
  }

  /** A clear spot on the left side of the closest road, facing roughly the same way. */
  parkingSpot(x: number, z: number, heading: number, solids: SolidMap): Placement {
    for (const distance of [40, 150, 600, 3000]) {
      const street = this.nearest(x, z, distance);
      if (!street) continue;
      const sameWay = Math.abs(angleBetween(street.heading, heading)) <= Math.PI / 2;
      const facing = sameWay ? street.heading : street.heading + Math.PI;
      const forward = forwardOf(facing);
      const left = clamp(street.half / 2, 0, Math.max(street.half - EDGE_GAP, 0));
      const spot = { x: street.x + forward.z * left, z: street.z - forward.x * left, heading: facing };
      const clear = pushOut(spot, solids) ?? pushOut({ ...street, heading: facing }, solids);
      if (clear) return clear;
    }
    return { x, z, heading };
  }

  private add(piece: Piece): void {
    const cell = (value: number): number => Math.floor(value / CELL);
    for (let x = cell(Math.min(piece.ax, piece.bx)); x <= cell(Math.max(piece.ax, piece.bx)); x++) {
      for (let z = cell(Math.min(piece.az, piece.bz)); z <= cell(Math.max(piece.az, piece.bz)); z++) {
        const key = `${x},${z}`;
        const list = this.cells.get(key);
        if (list) list.push(piece);
        else this.cells.set(key, [piece]);
      }
    }
  }
}
