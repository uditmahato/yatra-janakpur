import {
  CanvasTexture,
  ConeGeometry,
  CylinderGeometry,
  Group,
  InstancedMesh,
  Matrix4,
  Mesh,
  MeshStandardMaterial,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  SRGBColorSpace,
  Vector3,
  type BufferGeometry,
} from 'three';
import { box, join, paint } from '../../core/shapes';
import { createRandom } from '../../core/random';
import { type Cone } from './cones';
import { TEST_WALLS } from './layout';
import { CONES, PAD, WALLS } from './settings';

/** Draws the pad, its painted lines, the walls and the cones. */
export class TestArea {
  readonly root = new Group();
  private readonly coneMesh: InstancedMesh;

  constructor(cones: readonly Cone[]) {
    this.root.name = 'test-area';
    this.coneMesh = new InstancedMesh(
      coneShape(),
      new MeshStandardMaterial({ vertexColors: true, roughness: 0.7 }),
      cones.length,
    );
    this.coneMesh.castShadow = true;
    // Cones move, so the saved outline of the group would be wrong.
    this.coneMesh.frustumCulled = false;
    this.root.add(createPad(), createLines(), createWalls(), this.coneMesh);
    this.update(cones);
  }

  update(cones: readonly Cone[]): void {
    const matrix = new Matrix4();
    const turn = new Quaternion();
    const axis = new Vector3();
    const place = new Vector3();
    const size = new Vector3(1, 1, 1);
    cones.forEach((cone, i) => {
      const tilt = cone.fall * LYING_ANGLE;
      axis.set(Math.cos(cone.fallDirection), 0, -Math.sin(cone.fallDirection));
      turn.setFromAxisAngle(axis, tilt);
      place.set(cone.x, Math.sin(tilt) * CONES.radius, cone.z);
      this.coneMesh.setMatrixAt(i, matrix.compose(place, turn, size));
    });
    this.coneMesh.instanceMatrix.needsUpdate = true;
  }
}

/** A fallen cone rests on the edge of its base and its tip. */
const LYING_ANGLE = Math.PI / 2 + Math.atan(CONES.radius / CONES.height);

function coneShape(): BufferGeometry {
  const orange = 0xe2591f;
  const white = 0xf3efe6;
  const { height, radius } = CONES;
  const slope = radius * 0.78;
  return join([
    box([radius * 2, 0.04, radius * 2], [0, 0.02, 0], orange),
    paint(new ConeGeometry(slope, height, 14).translate(0, height / 2, 0), orange),
    paint(stripe(slope, height, 0.42, 0.62), white),
  ]);
}

/** A band around a cone, between two heights given as shares of its height. */
function stripe(radius: number, height: number, from: number, to: number): BufferGeometry {
  const grow = 0.006;
  const top = radius * (1 - to) + grow;
  const bottom = radius * (1 - from) + grow;
  return new CylinderGeometry(top, bottom, (to - from) * height, 14, 1, true).translate(
    0,
    ((from + to) / 2) * height,
    0,
  );
}

/** Worn tarmac. The speckles help the eye judge speed. */
function createPad(): Mesh {
  const geometry = new PlaneGeometry(PAD.width, PAD.length).rotateX(-Math.PI / 2);
  const texture = new CanvasTexture(speckles());
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  texture.repeat.set(PAD.width / 8, PAD.length / 8);
  texture.colorSpace = SRGBColorSpace;
  texture.anisotropy = 8;
  const pad = new Mesh(
    geometry,
    new MeshStandardMaterial({
      color: PAD.color,
      map: texture,
      roughness: 0.95,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -2,
    }),
  );
  pad.position.y = 0.005;
  pad.receiveShadow = true;
  return pad;
}

function speckles(): HTMLCanvasElement {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const context = canvas.getContext('2d')!;
  context.fillStyle = '#e6e6e6';
  context.fillRect(0, 0, size, size);
  const random = createRandom(11);
  for (let i = 0; i < 9000; i++) {
    const shade = Math.round(175 + random() * 80);
    context.fillStyle = `rgba(${shade}, ${shade}, ${shade}, 0.55)`;
    const dot = 1 + random() * 2;
    context.fillRect(random() * size, random() * size, dot, dot);
  }
  return canvas;
}

/** Painted road lines for the straight, as one mesh. */
function createLines(): Mesh {
  const { laneWidth, lineWidth, length } = PAD;
  const end = length / 2 - 12;
  const strips: [x: number, z: number, width: number, length: number][] = [
    [-laneWidth, 0, lineWidth, end * 2],
    [laneWidth, 0, lineWidth, end * 2],
  ];
  for (let z = -end + 3; z < end; z += 8) strips.push([0, z, lineWidth, 3]);

  const shapes = strips.map(([x, z, width, depth]) =>
    paint(new PlaneGeometry(width, depth).rotateX(-Math.PI / 2).translate(x, 0, z), PAD.lineColor),
  );
  const lines = new Mesh(
    join(shapes),
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.9,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -4,
    }),
  );
  lines.position.y = 0.01;
  lines.receiveShadow = true;
  return lines;
}

function createWalls(): Mesh {
  const shapes = TEST_WALLS.flatMap(({ x, z, width, depth, angle, height }) =>
    [
      box([width, height, depth], [0, height / 2, 0], WALLS.color),
      box(
        [width + 0.1, WALLS.capHeight, depth + 0.1],
        [0, height + WALLS.capHeight / 2, 0],
        WALLS.capColor,
      ),
    ].map((shape) => shape.rotateY(angle).translate(x, 0, z)),
  );
  const walls = new Mesh(
    join(shapes),
    new MeshStandardMaterial({ vertexColors: true, roughness: 0.9 }),
  );
  walls.castShadow = true;
  walls.receiveShadow = true;
  return walls;
}
