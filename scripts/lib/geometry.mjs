/** Small helpers for shapes on the ground. A point is [x, z]; a ring is a list of points. */

export function signedArea(ring) {
  let sum = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    sum += ax * bz - bx * az;
  }
  return sum / 2;
}

export function centre(ring) {
  const area = signedArea(ring);
  if (Math.abs(area) < 0.01) return ring[0];
  let x = 0;
  let z = 0;
  for (let i = 0; i < ring.length; i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[(i + 1) % ring.length];
    const cross = ax * bz - bx * az;
    x += (ax + bx) * cross;
    z += (az + bz) * cross;
  }
  return [x / (6 * area), z / (6 * area)];
}

export function bounds(ring) {
  const xs = ring.map(([x]) => x);
  const zs = ring.map(([, z]) => z);
  return [Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs)];
}

export function isInside(x, z, ring) {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, az] = ring[i];
    const [bx, bz] = ring[j];
    if (az > z !== bz > z && x < ((bx - ax) * (z - az)) / (bz - az) + ax) inside = !inside;
  }
  return inside;
}

function distanceToSegment(x, z, [ax, az], [bx, bz]) {
  const dx = bx - ax;
  const dz = bz - az;
  const length = dx * dx + dz * dz;
  const t = length === 0 ? 0 : Math.min(Math.max(((x - ax) * dx + (z - az) * dz) / length, 0), 1);
  return Math.hypot(x - ax - dx * t, z - az - dz * t);
}

/** Distance to the edge of a ring, or 0 anywhere inside it. */
export function distanceToRing(x, z, ring) {
  if (isInside(x, z, ring)) return 0;
  let nearest = Infinity;
  for (let i = 0; i < ring.length; i++) {
    nearest = Math.min(nearest, distanceToSegment(x, z, ring[i], ring[(i + 1) % ring.length]));
  }
  return nearest;
}

function segmentsCross(a, b, c, d) {
  const side = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]);
  return side(a, b, c) * side(a, b, d) < 0 && side(c, d, a) * side(c, d, b) < 0;
}

/** True if two rings share any ground. */
export function ringsOverlap(a, b) {
  const [ax0, az0, ax1, az1] = bounds(a);
  const [bx0, bz0, bx1, bz1] = bounds(b);
  if (ax0 > bx1 || bx0 > ax1 || az0 > bz1 || bz0 > az1) return false;
  for (let i = 0; i < a.length; i++) {
    for (let j = 0; j < b.length; j++) {
      if (segmentsCross(a[i], a[(i + 1) % a.length], b[j], b[(j + 1) % b.length])) return true;
    }
  }
  return isInside(...centre(a), b) || isInside(...centre(b), a);
}

/** Cuts a ring to the square map area. */
export function clipRing(ring, reach) {
  const sides = [
    { inside: ([x]) => x <= reach, axis: 0, at: reach },
    { inside: ([x]) => x >= -reach, axis: 0, at: -reach },
    { inside: ([, z]) => z <= reach, axis: 1, at: reach },
    { inside: ([, z]) => z >= -reach, axis: 1, at: -reach },
  ];
  let points = ring;
  for (const { inside, axis, at } of sides) {
    const kept = [];
    for (let i = 0; i < points.length; i++) {
      const from = points[i];
      const to = points[(i + 1) % points.length];
      if (inside(from)) kept.push(from);
      if (inside(from) !== inside(to)) kept.push(cutAt(from, to, axis, at));
    }
    points = kept;
  }
  return points;
}

/** Cuts a line to the square map area. It can come back in several pieces. */
export function clipLine(line, reach) {
  const pieces = [];
  let piece = [];
  for (let i = 0; i < line.length - 1; i++) {
    const part = clipSegment(line[i], line[i + 1], reach);
    if (!part) continue;
    const [from, to] = part;
    const last = piece.at(-1);
    if (!last || last[0] !== from[0] || last[1] !== from[1]) {
      if (piece.length > 1) pieces.push(piece);
      piece = [from];
    }
    piece.push(to);
  }
  if (piece.length > 1) pieces.push(piece);
  return pieces;
}

function clipSegment(from, to, reach) {
  let start = 0;
  let end = 1;
  for (const axis of [0, 1]) {
    const step = to[axis] - from[axis];
    for (const [gap, slope] of [
      [from[axis] + reach, -step],
      [reach - from[axis], step],
    ]) {
      if (slope === 0) {
        if (gap < 0) return null;
      } else if (slope < 0) start = Math.max(start, gap / slope);
      else end = Math.min(end, gap / slope);
    }
  }
  if (start >= end) return null;
  const at = (t) => [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  return [start === 0 ? from : at(start), end === 1 ? to : at(end)];
}

function cutAt(from, to, axis, at) {
  const t = (at - from[axis]) / (to[axis] - from[axis]);
  const point = [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  point[axis] = at;
  return point;
}

/** Finds shapes near a point quickly, by sorting them into squares. */
export class RingGrid {
  constructor(items, ringOf, margin, cell = 25) {
    this.cell = cell;
    this.cells = new Map();
    for (const item of items) {
      const [x0, z0, x1, z1] = bounds(ringOf(item)).map((value, i) =>
        Math.floor((value + (i < 2 ? -margin : margin)) / cell),
      );
      for (let x = x0; x <= x1; x++) {
        for (let z = z0; z <= z1; z++) {
          const key = `${x},${z}`;
          if (!this.cells.has(key)) this.cells.set(key, []);
          this.cells.get(key).push(item);
        }
      }
    }
  }

  near(x, z) {
    return this.cells.get(`${Math.floor(x / this.cell)},${Math.floor(z / this.cell)}`) ?? [];
  }
}
