import {
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  MeshLambertMaterial,
  ShapeUtils,
  Vector2,
} from 'three';
import { createSpeckles, SPECKLE_METRES } from '../speckles';
import type { CityData, Road } from './cityData';
import { CITY, COLORS } from './settings';

/** Order in which roads are painted, so main roads end up on top. */
const ROAD_ORDER = [
  ['path', 'footway', 'steps', 'cycleway', 'pedestrian'],
  ['track', 'service', 'living_street'],
  ['residential', 'unclassified'],
  ['tertiary', 'secondary', 'primary', 'trunk'],
];
const LINED_ROADS = new Set(['tertiary', 'secondary', 'primary', 'trunk']);
const SHOULDER = 0.7;
const DASH = { length: 2, gap: 4, half: 0.06, minRoadHalf: 2.6 };

/** Half the distance between the rails: the line here is 1,676 mm wide. */
const RAIL_OFFSET = 1.676 / 2;

/**
 * Collects flat shapes. The ground is flat, so everything is painted at height 0
 * in order, like layers of paint, and nothing can flicker through anything else.
 */
export class GroundPaint {
  private readonly positions: number[] = [];
  private readonly colors: number[] = [];
  private readonly color = new Color();

  polygon(points: readonly number[], holes: readonly number[][] = [], color = 0): void {
    const ring = toVectors(points);
    const gaps = holes.map(toVectors);
    const all = [ring, ...gaps].flat();
    this.color.set(color);
    for (const [a, b, c] of ShapeUtils.triangulateShape(ring, gaps)) {
      const [p, q, r] = [all[a!]!, all[b!]!, all[c!]!];
      this.triangle(p.x, p.y, q.x, q.y, r.x, r.y);
    }
  }

  /** A strip along a line of x, z, half-width points, with round ends and corners. */
  ribbon(points: readonly number[], color: number, grow = 0): void {
    this.color.set(color);
    for (let i = 0; i + 3 < points.length; i += 3) {
      const [ax, az, aHalf, bx, bz, bHalf] = points.slice(i, i + 6) as Six;
      const own = Math.atan2(bz - az, bx - ax);
      if (ax === bx && az === bz) continue;
      // On gentle bends both pieces share one edge, so no gap can show between them.
      const start = own - gentleBend(points, i) / 2;
      const end = own + gentleBend(points, i + 3) / 2;
      this.strip(ax, az, aHalf + grow, bx, bz, bHalf + grow, start, end);
    }
    for (let i = 0; i < points.length; i += 3) {
      if (gentleBend(points, i) !== 0 || isStraight(points, i)) continue;
      this.disc(points[i]!, points[i + 1]!, points[i + 2]! + grow);
    }
  }

  /** Short dashes along the middle of a line. */
  dashes(points: readonly number[], color: number): void {
    this.color.set(color);
    let along = 0;
    const cycle = DASH.length + DASH.gap;
    for (let i = 0; i + 3 < points.length; i += 3) {
      const [ax, az, aHalf, bx, bz, bHalf] = points.slice(i, i + 6) as Six;
      const length = Math.hypot(bx - ax, bz - az);
      if (length === 0) continue;
      const wide = Math.min(aHalf, bHalf) >= DASH.minRoadHalf;
      for (let start = -(along % cycle); wide && start < length; start += cycle) {
        const from = Math.max(start, 0) / length;
        const to = Math.min(start + DASH.length, length) / length;
        if (to <= from) continue;
        const at = (t: number): [number, number] => [ax + (bx - ax) * t, az + (bz - az) * t];
        this.strip(...at(from), DASH.half, ...at(to), DASH.half);
      }
      along += length;
    }
  }

  build(): BufferGeometry {
    const count = this.positions.length / 3;
    const normals = new Float32Array(count * 3);
    const uvs = new Float32Array(count * 2);
    for (let i = 0; i < count; i++) {
      normals[i * 3 + 1] = 1;
      uvs[i * 2] = this.positions[i * 3]! / SPECKLE_METRES;
      uvs[i * 2 + 1] = this.positions[i * 3 + 2]! / SPECKLE_METRES;
    }
    return new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(this.positions, 3))
      .setAttribute('normal', new Float32BufferAttribute(normals, 3))
      .setAttribute('uv', new Float32BufferAttribute(uvs, 2))
      .setAttribute('color', new Float32BufferAttribute(this.colors, 3));
  }

  /** One piece of a line. The angles are the directions of travel at each end. */
  private strip(
    ax: number,
    az: number,
    aHalf: number,
    bx: number,
    bz: number,
    bHalf: number,
    start = Math.atan2(bz - az, bx - ax),
    end = start,
  ): void {
    const a = [-Math.sin(start) * aHalf, Math.cos(start) * aHalf] as const;
    const b = [-Math.sin(end) * bHalf, Math.cos(end) * bHalf] as const;
    this.triangle(ax + a[0], az + a[1], ax - a[0], az - a[1], bx - b[0], bz - b[1]);
    this.triangle(ax + a[0], az + a[1], bx - b[0], bz - b[1], bx + b[0], bz + b[1]);
  }

  private disc(x: number, z: number, radius: number): void {
    const sides = 8;
    for (let i = 1; i < sides - 1; i++) {
      const at = (k: number): [number, number] => {
        const angle = (k / sides) * Math.PI * 2;
        return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius];
      };
      this.triangle(...at(0), ...at(i), ...at(i + 1));
    }
  }

  /** Adds a triangle that faces up, whichever way round it was given. */
  private triangle(ax: number, az: number, bx: number, bz: number, cx: number, cz: number): void {
    const up = (bz - az) * (cx - ax) - (bx - ax) * (cz - az) > 0;
    this.positions.push(ax, 0, az, ...(up ? [bx, 0, bz, cx, 0, cz] : [cx, 0, cz, bx, 0, bz]));
    const { r, g, b } = this.color;
    this.colors.push(r, g, b, r, g, b, r, g, b);
  }
}

/** Bends up to this angle, in radians, are drawn without a round corner. */
const GENTLE = 0.35;

/** How far a line turns at a point, or null at its ends. */
function bendAt(points: readonly number[], i: number): number | null {
  if (i === 0 || i + 3 >= points.length) return null;
  const inX = points[i]! - points[i - 3]!;
  const inZ = points[i + 1]! - points[i - 2]!;
  const outX = points[i + 3]! - points[i]!;
  const outZ = points[i + 4]! - points[i + 1]!;
  return Math.atan2(inX * outZ - inZ * outX, inX * outX + inZ * outZ);
}

function gentleBend(points: readonly number[], i: number): number {
  const bend = bendAt(points, i);
  return bend !== null && Math.abs(bend) < GENTLE ? bend : 0;
}

function isStraight(points: readonly number[], i: number): boolean {
  return bendAt(points, i) === 0;
}

type Six = [number, number, number, number, number, number];

/** Green areas, roads, road lines and the railway, as one mesh. */
export function createGroundPaint(city: CityData): Mesh {
  const paint = new GroundPaint();
  for (const { kind, points } of city.green) paint.polygon(points, [], COLORS[kind]);

  const roads = [...city.roads].sort((a, b) => orderOf(a) - orderOf(b));
  for (const road of roads) {
    if (orderOf(road) > 0) paint.ribbon(road.points, COLORS.shoulder, SHOULDER);
  }
  for (const road of roads) {
    paint.ribbon(road.points, orderOf(road) === 0 ? COLORS.path : COLORS[road.surface]);
  }
  for (const road of roads) {
    if (LINED_ROADS.has(road.kind)) paint.dashes(road.points, COLORS.line);
  }
  for (const { points } of city.railways) paintRailway(paint, points);

  const mesh = new Mesh(
    paint.build(),
    new MeshLambertMaterial({
      vertexColors: true,
      map: createSpeckles(),
      depthTest: false,
      depthWrite: false,
    }),
  );
  mesh.name = 'ground-paint';
  mesh.renderOrder = CITY.order.paint;
  mesh.receiveShadow = true;
  return mesh;
}

function orderOf(road: Road): number {
  return Math.max(ROAD_ORDER.findIndex((kinds) => kinds.includes(road.kind)), 0);
}

function paintRailway(paint: GroundPaint, points: readonly number[]): void {
  paint.ribbon(withHalf(points, 1.9), COLORS.ballast);
  for (const side of [-1, 1]) {
    paint.ribbon(withHalf(shifted(points, side * RAIL_OFFSET), 0.045), COLORS.rail);
  }
}

function withHalf(points: readonly number[], half: number): number[] {
  const result: number[] = [];
  for (let i = 0; i < points.length; i += 2) result.push(points[i]!, points[i + 1]!, half);
  return result;
}

/** Moves a line sideways. */
function shifted(points: readonly number[], offset: number): number[] {
  const result: number[] = [];
  const last = points.length - 2;
  for (let i = 0; i < points.length; i += 2) {
    const from = Math.max(i - 2, 0);
    const to = Math.min(i + 2, last);
    const dx = points[to]! - points[from]!;
    const dz = points[to + 1]! - points[from + 1]!;
    const length = Math.hypot(dx, dz) || 1;
    result.push(points[i]! - (dz / length) * offset, points[i + 1]! + (dx / length) * offset);
  }
  return result;
}

export function toVectors(points: readonly number[]): Vector2[] {
  const vectors: Vector2[] = [];
  for (let i = 0; i < points.length; i += 2) vectors.push(new Vector2(points[i]!, points[i + 1]!));
  return vectors;
}
