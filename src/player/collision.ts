import { COLLISION } from './settings';

/** A solid box seen from above. `angle` turns it the same way as a heading. */
export interface Wall {
  x: number;
  z: number;
  /** Full size along its own x and z sides. */
  width: number;
  depth: number;
  angle: number;
  height: number;
}

/** Points out of the wall, with how deep the circle is inside it. */
export interface Contact {
  nx: number;
  nz: number;
  depth: number;
}

export interface Placement {
  x: number;
  z: number;
  heading: number;
}

/** Overlap too small to matter. */
const TOUCHING = 1e-4;

export function forwardOf(heading: number): { x: number; z: number } {
  return { x: -Math.sin(heading), z: -Math.cos(heading) };
}

export function circleContact(x: number, z: number, radius: number, wall: Wall): Contact | null {
  const cos = Math.cos(wall.angle);
  const sin = Math.sin(wall.angle);
  const dx = x - wall.x;
  const dz = z - wall.z;
  // The circle's centre, measured along the wall's own sides.
  const localX = dx * cos - dz * sin;
  const localZ = dx * sin + dz * cos;
  const halfX = wall.width / 2;
  const halfZ = wall.depth / 2;
  const gapX = localX - Math.min(Math.max(localX, -halfX), halfX);
  const gapZ = localZ - Math.min(Math.max(localZ, -halfZ), halfZ);

  let nx: number;
  let nz: number;
  let depth: number;
  const gap = Math.hypot(gapX, gapZ);
  if (gap > 0) {
    if (gap >= radius) return null;
    nx = gapX / gap;
    nz = gapZ / gap;
    depth = radius - gap;
  } else {
    // The centre is inside the box: leave by the nearest side.
    const outX = halfX - Math.abs(localX);
    const outZ = halfZ - Math.abs(localZ);
    nx = outX < outZ ? Math.sign(localX) || 1 : 0;
    nz = outX < outZ ? 0 : Math.sign(localZ) || 1;
    depth = Math.min(outX, outZ) + radius;
  }
  return { nx: nx * cos + nz * sin, nz: -nx * sin + nz * cos, depth };
}

/** Every place where the bike is touching a wall, or is within `skin` of it. */
export function bikeContacts(bike: Placement, walls: readonly Wall[], skin = 0): Contact[] {
  const forward = forwardOf(bike.heading);
  const contacts: Contact[] = [];
  for (const offset of [COLLISION.probeOffset, -COLLISION.probeOffset]) {
    const x = bike.x + forward.x * offset;
    const z = bike.z + forward.z * offset;
    for (const wall of walls) {
      const contact = circleContact(x, z, COLLISION.probeRadius + skin, wall);
      if (contact && contact.depth > TOUCHING) contacts.push(contact);
    }
  }
  return contacts;
}

/** Moves the bike out of walls. Returns null if there is no room for it. */
export function pushOut(bike: Placement, walls: readonly Wall[]): Placement | null {
  let { x, z } = bike;
  const { heading } = bike;
  for (let attempt = 0; attempt < 8; attempt++) {
    const contacts = bikeContacts({ x, z, heading }, walls);
    if (contacts.length === 0) return { x, z, heading };
    const deepest = contacts.reduce((a, b) => (b.depth > a.depth ? b : a));
    x += deepest.nx * deepest.depth;
    z += deepest.nz * deepest.depth;
  }
  return bikeContacts({ x, z, heading }, walls).length === 0 ? { x, z, heading } : null;
}

/** How far a straight line can go before a wall at least `minHeight` tall blocks it. */
export function clearDistance(
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  maxDistance: number,
  walls: readonly Wall[],
  minHeight: number,
): number {
  let nearest = maxDistance;
  for (const wall of walls) {
    if (wall.height < minHeight) continue;
    const cos = Math.cos(wall.angle);
    const sin = Math.sin(wall.angle);
    const dx = x - wall.x;
    const dz = z - wall.z;
    const start = [dx * cos - dz * sin, dx * sin + dz * cos];
    const dir = [dirX * cos - dirZ * sin, dirX * sin + dirZ * cos];
    const half = [wall.width / 2, wall.depth / 2];

    let enter = 0;
    let leave = nearest;
    for (let axis = 0; axis < 2; axis++) {
      const s = start[axis]!;
      const d = dir[axis]!;
      const h = half[axis]!;
      if (Math.abs(d) < 1e-9) {
        if (Math.abs(s) > h) leave = -1;
        continue;
      }
      const a = (-h - s) / d;
      const b = (h - s) / d;
      enter = Math.max(enter, Math.min(a, b));
      leave = Math.min(leave, Math.max(a, b));
    }
    if (enter <= leave) nearest = enter;
  }
  return nearest;
}
