import {
  BufferGeometry,
  CanvasTexture,
  Color,
  Float32BufferAttribute,
  Group,
  Mesh,
  MeshLambertMaterial,
  RepeatWrapping,
  ShapeUtils,
  SRGBColorSpace,
} from 'three';
import { createRandom } from '../../core/random';
import type { CityData } from './cityData';
import { toVectors } from './groundPaint';
import { CITY, COLORS } from './settings';

/** A solid block with flat sides and a flat top. */
interface Block {
  points: readonly number[];
  holes: readonly (readonly number[])[];
  height: number;
  wall: number;
  roof: number;
  windows: boolean;
}

/** One window takes about this much wall. */
const BAY = 3;
/** A part of the wall picture with no window in it. */
const PLAIN = 0.06;
/** Walls are a little darker near the dusty ground. */
const BASE_SHADE = 0.84;

/** Draws every building, in tiles, so far away tiles can be switched off. */
export class Buildings {
  readonly root = new Group();
  private readonly tiles: { mesh: Mesh; x: number; z: number }[] = [];

  constructor(city: CityData) {
    this.root.name = 'buildings';
    const builders = new Map<string, TileBuilder>();
    for (const block of blocksOf(city)) {
      const column = Math.floor(block.points[0]! / CITY.tileSize);
      const row = Math.floor(block.points[1]! / CITY.tileSize);
      const key = `${column},${row}`;
      let builder = builders.get(key);
      if (!builder) builders.set(key, (builder = new TileBuilder(column, row)));
      builder.add(block);
    }

    const material = new MeshLambertMaterial({ vertexColors: true, map: createWallPicture() });
    for (const builder of builders.values()) {
      const mesh = new Mesh(builder.build(), material);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      this.root.add(mesh);
      const middle = (index: number): number => (index + 0.5) * CITY.tileSize;
      this.tiles.push({ mesh, x: middle(builder.column), z: middle(builder.row) });
    }
  }

  /** Hides tiles that are too far away to see through the haze. */
  update(x: number, z: number): void {
    const reach = CITY.drawDistance + CITY.tileSize * 0.75;
    for (const tile of this.tiles) {
      tile.mesh.visible = Math.hypot(tile.x - x, tile.z - z) < reach;
    }
  }
}

function blocksOf(city: CityData): Block[] {
  const buildings = city.buildings.map((building): Block => {
    const temple = building.kind === 'temple';
    const pick = createRandom(seedFrom(building.id))();
    return {
      points: building.points,
      holes: building.holes ?? [],
      height: building.floors * CITY.floorHeight,
      wall: temple ? COLORS.temple : COLORS.walls[Math.floor(pick * COLORS.walls.length)]!,
      roof: temple ? COLORS.templeRoof : COLORS.roof,
      windows: !temple,
    };
  });
  const platforms = city.platforms.map(
    ({ points }): Block => ({
      points,
      holes: [],
      height: CITY.platformHeight,
      wall: COLORS.platform,
      roof: COLORS.platform,
      windows: false,
    }),
  );
  return [...buildings, ...platforms];
}

function seedFrom(id: string): number {
  let seed = 7;
  for (const letter of id) seed = (Math.imul(seed, 31) + letter.charCodeAt(0)) | 0;
  return seed;
}

class TileBuilder {
  private readonly positions: number[] = [];
  private readonly normals: number[] = [];
  private readonly uvs: number[] = [];
  private readonly colors: number[] = [];

  constructor(
    readonly column: number,
    readonly row: number,
  ) {}

  add(block: Block): void {
    this.walls(block.points, block, true);
    for (const hole of block.holes) this.walls(hole, block, false);
    this.roof(block);
  }

  build(): BufferGeometry {
    return new BufferGeometry()
      .setAttribute('position', new Float32BufferAttribute(this.positions, 3))
      .setAttribute('normal', new Float32BufferAttribute(this.normals, 3))
      .setAttribute('uv', new Float32BufferAttribute(this.uvs, 2))
      .setAttribute('color', new Float32BufferAttribute(this.colors, 3));
  }

  private walls(ring: readonly number[], block: Block, outside: boolean): void {
    // Walking this way round keeps the outside of the wall on the same hand.
    const turned = ShapeUtils.area(toVectors(ring)) < 0 === outside;
    const top = new Color(block.wall);
    const base = top.clone().multiplyScalar(BASE_SHADE);
    const floors = block.height / CITY.floorHeight;

    for (let i = 0; i < ring.length; i += 2) {
      const next = (i + 2) % ring.length;
      const [from, to] = turned ? [next, i] : [i, next];
      const ax = ring[from]!;
      const az = ring[from + 1]!;
      const bx = ring[to]!;
      const bz = ring[to + 1]!;
      const length = Math.hypot(bx - ax, bz - az);
      if (length < 0.05) continue;
      const nx = (bz - az) / length;
      const nz = -(bx - ax) / length;
      const bays = block.windows && length > BAY * 0.7 ? Math.round(length / BAY) : 0;
      const [left, right] = bays > 0 ? [0, bays] : [PLAIN, PLAIN];

      const corner = (x: number, y: number, z: number, u: number, shade: Color): void => {
        this.positions.push(x, y, z);
        this.normals.push(nx, 0, nz);
        this.uvs.push(u, (y / block.height) * floors);
        this.colors.push(shade.r, shade.g, shade.b);
      };
      corner(bx, 0, bz, right, base);
      corner(ax, 0, az, left, base);
      corner(ax, block.height, az, left, top);
      corner(bx, 0, bz, right, base);
      corner(ax, block.height, az, left, top);
      corner(bx, block.height, bz, right, top);
    }
  }

  private roof({ points, holes, height, roof }: Block): void {
    const ring = toVectors(points);
    const gaps = holes.map(toVectors);
    const all = [ring, ...gaps].flat();
    const shade = new Color(roof);
    for (const [a, b, c] of ShapeUtils.triangulateShape(ring, gaps)) {
      const [p, q, s] = [all[a!]!, all[b!]!, all[c!]!];
      const up = (q.y - p.y) * (s.x - p.x) - (q.x - p.x) * (s.y - p.y) > 0;
      for (const { x, y: z } of up ? [p, q, s] : [p, s, q]) {
        this.positions.push(x, height, z);
        this.normals.push(0, 1, 0);
        this.uvs.push(PLAIN, 0.5);
        this.colors.push(shade.r, shade.g, shade.b);
      }
    }
  }
}

/** One window and the edge of one floor. Step 4 replaces this with real house fronts. */
function createWallPicture(): CanvasTexture {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#ffffff';
  context.fillRect(0, 0, size, size);
  context.fillStyle = '#c9c4bb';
  context.fillRect(0, size - 5, size, 5);
  context.fillStyle = '#f7f3ea';
  context.fillRect(40, 32, 48, 58);
  context.fillStyle = '#4b5359';
  context.fillRect(44, 36, 40, 50);
  context.fillStyle = '#8b8377';
  context.fillRect(62, 36, 4, 50);
  context.fillRect(38, 90, 52, 4);

  const texture = new CanvasTexture(canvas);
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}
