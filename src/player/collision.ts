import { COLLISION } from './settings';
import type { BoxedSolid, SolidMap } from './solids';

/** Points out of a solid, with how deep the circle is inside it. */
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

export function circleContact(
  x: number,
  z: number,
  radius: number,
  solid: BoxedSolid,
): Contact | null {
  if (x < solid.minX - radius || x > solid.maxX + radius) return null;
  if (z < solid.minZ - radius || z > solid.maxZ + radius) return null;

  const { points } = solid;
  let inside = false;
  let nearest = Infinity;
  let gapX = 0;
  let gapZ = 0;
  let edgeX = 0;
  let edgeZ = 0;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    const ax = points[j]!;
    const az = points[j + 1]!;
    const bx = points[i]!;
    const bz = points[i + 1]!;
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;

    const dx = bx - ax;
    const dz = bz - az;
    const length = dx * dx + dz * dz;
    if (length === 0) continue;
    const t = Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / length, 0), 1);
    const toX = x - ax - dx * t;
    const toZ = z - az - dz * t;
    const gap = toX * toX + toZ * toZ;
    if (gap < nearest) {
      nearest = gap;
      gapX = toX;
      gapZ = toZ;
      edgeX = dx;
      edgeZ = dz;
    }
  }

  const gap = Math.sqrt(nearest);
  if (!inside && gap >= radius) return null;
  const depth = inside ? radius + gap : radius - gap;
  if (gap < 1e-6) {
    // Exactly on an edge: go straight out from it.
    const length = Math.hypot(edgeX, edgeZ);
    const way = windsClockwise(points) ? 1 : -1;
    return { nx: (edgeZ / length) * way, nz: (-edgeX / length) * way, depth };
  }
  const way = inside ? -1 : 1;
  return { nx: (gapX / gap) * way, nz: (gapZ / gap) * way, depth };
}

function windsClockwise(points: readonly number[]): boolean {
  let sum = 0;
  for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
    sum += points[j]! * points[i + 1]! - points[i]! * points[j + 1]!;
  }
  return sum > 0;
}

/** Every place where the bike is touching a solid, or is within `skin` of it. */
export function bikeContacts(bike: Placement, solids: SolidMap, skin = 0): Contact[] {
  const forward = forwardOf(bike.heading);
  const nearby = solids.near(bike.x, bike.z);
  const contacts: Contact[] = [];
  for (const offset of [COLLISION.probeOffset, -COLLISION.probeOffset]) {
    const x = bike.x + forward.x * offset;
    const z = bike.z + forward.z * offset;
    for (const solid of nearby) {
      const contact = circleContact(x, z, COLLISION.probeRadius + skin, solid);
      if (contact && contact.depth > TOUCHING) contacts.push(contact);
    }
  }
  return contacts;
}

/** Moves the bike out of solids. Returns null if there is no room for it. */
export function pushOut(bike: Placement, solids: SolidMap): Placement | null {
  let { x, z } = bike;
  const { heading } = bike;
  for (let attempt = 0; attempt < 8; attempt++) {
    const contacts = bikeContacts({ x, z, heading }, solids);
    if (contacts.length === 0) return { x, z, heading };
    const deepest = contacts.reduce((a, b) => (b.depth > a.depth ? b : a));
    x += deepest.nx * deepest.depth;
    z += deepest.nz * deepest.depth;
  }
  return bikeContacts({ x, z, heading }, solids).length === 0 ? { x, z, heading } : null;
}

/** How far a straight line can go before a solid at least `minHeight` tall blocks it. */
export function clearDistance(
  x: number,
  z: number,
  dirX: number,
  dirZ: number,
  maxDistance: number,
  solids: SolidMap,
  minHeight: number,
): number {
  let nearest = maxDistance;
  // Solids are listed 2 m around themselves, so looking every 3 m finds them all.
  for (let along = 0; along < maxDistance + 3; along += 3) {
    for (const { points, height } of solids.near(x + dirX * along, z + dirZ * along)) {
      if (height < minHeight) continue;
      for (let i = 0, j = points.length - 2; i < points.length; j = i, i += 2) {
        const ax = points[j]! - x;
        const az = points[j + 1]! - z;
        const ex = points[i]! - points[j]!;
        const ez = points[i + 1]! - points[j + 1]!;
        const cross = dirX * ez - dirZ * ex;
        if (Math.abs(cross) < 1e-9) continue;
        const distance = (ax * ez - az * ex) / cross;
        const onEdge = (ax * dirZ - az * dirX) / cross;
        if (distance >= 0 && distance < nearest && onEdge >= 0 && onEdge <= 1) nearest = distance;
      }
    }
  }
  return nearest;
}
