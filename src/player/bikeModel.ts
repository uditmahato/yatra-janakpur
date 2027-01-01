import {
  CylinderGeometry,
  Group,
  Mesh,
  MeshBasicMaterial,
  MeshStandardMaterial,
  SphereGeometry,
  TorusGeometry,
  type BufferGeometry,
} from 'three';
import { box, join, paint, rod, type Point } from '../core/shapes';
import { turnCurve, type BikeState } from './bike';
import { BIKE } from './settings';

const COLORS = {
  paint: 0x9e1f26,
  paintDark: 0x6d1419,
  metal: 0x8d9196,
  engine: 0x4a4d51,
  rubber: 0x1b1b1c,
  seat: 0x242222,
  light: 0xfff3cf,
  tailLight: 0xc4161c,
  shirt: 0x2f6f8f,
  trousers: 0x3a3a42,
  skin: 0x8a5a3c,
  shoe: 0x2a211c,
  helmet: 0xe8e2d2,
  visor: 0x1d2328,
} as const;

const WHEEL_RADIUS = 0.3;
const FRONT_Z = -0.68;
const REAR_Z = FRONT_Z + BIKE.wheelBase;
/** Top of the steering column, and how far it leans back. */
const STEER_HEAD: Point = [0, 0.86, -0.42];
const RAKE = 0.42;

/** The bike and rider, made from simple shapes. The origin is on the ground. */
export class BikeModel {
  readonly root = new Group();
  private readonly leaning = new Group();
  private readonly steering = new Group();
  private readonly frontWheel: Mesh;
  private readonly rearWheel: Mesh;
  private readonly upperBody: Mesh;
  private readonly material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.55 });
  /** Draws nothing, but the mesh still casts its shadow. */
  private readonly unseen = new MeshBasicMaterial({ colorWrite: false, depthWrite: false });

  constructor() {
    this.root.name = 'bike';
    this.root.rotation.order = 'YXZ';
    this.root.add(this.leaning);

    // Parts of the steering group are placed relative to the steering head.
    this.steering.position.set(...STEER_HEAD);
    this.steering.rotation.order = 'XYZ';
    this.steering.rotation.x = RAKE;
    this.frontWheel = this.mesh(wheelShape(0.045));
    this.frontWheel.position.copy(frontAxle());
    this.steering.add(this.mesh(steeringShape()), this.frontWheel);

    this.rearWheel = this.mesh(wheelShape(0.055));
    this.rearWheel.position.set(0, WHEEL_RADIUS, REAR_Z);

    this.upperBody = this.mesh(join([torsoShape(), headShape()]));
    this.leaning.add(
      this.mesh(join([frameShape(), limbsShape()])),
      this.upperBody,
      this.steering,
      this.rearWheel,
    );
  }

  /** In the rider view the camera is inside the rider, so hide the head and body. */
  showUpperBody(visible: boolean): void {
    this.upperBody.material = visible ? this.material : this.unseen;
  }

  update(bike: BikeState, seconds: number): void {
    this.root.position.set(bike.x, 0, bike.z);
    this.root.rotation.y = bike.heading;
    this.leaning.rotation.set(bike.pitch, 0, -bike.lean);

    const roll = (bike.speed * seconds) / WHEEL_RADIUS;
    this.frontWheel.rotation.x -= roll;
    this.rearWheel.rotation.x -= roll;

    const turn = Math.atan(BIKE.wheelBase * turnCurve(bike.speed) * bike.steer);
    this.steering.rotation.y = -turn;
  }

  private mesh(geometry: BufferGeometry): Mesh {
    const mesh = new Mesh(geometry, this.material);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return mesh;
  }
}

/** The front axle as seen from the tilted steering head. */
function frontAxle(): { x: number; y: number; z: number } {
  const down = WHEEL_RADIUS - STEER_HEAD[1];
  const ahead = FRONT_Z - STEER_HEAD[2];
  const cos = Math.cos(RAKE);
  const sin = Math.sin(RAKE);
  return { x: 0, y: down * cos + ahead * sin, z: -down * sin + ahead * cos } as const;
}

function wheelShape(tyre: number): BufferGeometry {
  const ring = WHEEL_RADIUS - tyre;
  const sideways = Math.PI / 2;
  const spokes = [0, 1, 2].map((i) => {
    const angle = (i * Math.PI) / 3;
    const y = Math.cos(angle) * ring;
    const z = Math.sin(angle) * ring;
    return rod([0, -y, -z], [0, y, z], 0.012, COLORS.metal);
  });
  return join([
    paint(new TorusGeometry(ring, tyre, 8, 24).rotateY(sideways), COLORS.rubber),
    paint(new TorusGeometry(ring - tyre, 0.014, 6, 24).rotateY(sideways), COLORS.metal),
    paint(new CylinderGeometry(0.05, 0.05, 0.12, 10).rotateZ(sideways), COLORS.engine),
    ...spokes,
  ]);
}

/** Forks, handlebars, headlight, mirrors and front mudguard. */
function steeringShape(): BufferGeometry {
  const axle = frontAxle();
  const forks = [-0.085, 0.085].map((x) =>
    rod([x, 0.02, 0], [x, axle.y, axle.z], 0.022, COLORS.metal),
  );
  const mirrors = [-1, 1].flatMap((side) => [
    rod([side * 0.25, 0.2, 0.08], [side * 0.32, 0.37, 0.04], 0.008, COLORS.rubber),
    box([0.12, 0.075, 0.02], [side * 0.34, 0.4, 0.04], COLORS.rubber),
  ]);
  return join([
    ...forks,
    ...mirrors,
    rod([-0.33, 0.2, 0.16], [-0.2, 0.2, 0.05], 0.016, COLORS.metal),
    rod([-0.2, 0.2, 0.05], [-0.06, 0.1, 0.02], 0.016, COLORS.metal),
    rod([0.2, 0.2, 0.05], [0.06, 0.1, 0.02], 0.016, COLORS.metal),
    rod([0.2, 0.2, 0.05], [0.33, 0.2, 0.16], 0.016, COLORS.metal),
    rod([-0.36, 0.2, 0.185], [-0.28, 0.2, 0.118], 0.024, COLORS.rubber),
    rod([0.28, 0.2, 0.118], [0.36, 0.2, 0.185], 0.024, COLORS.rubber),
    box([0.16, 0.05, 0.1], [0, 0.11, -0.01], COLORS.rubber),
    paint(
      new SphereGeometry(0.1, 12, 8).scale(1, 1, 0.8).translate(0, 0.0, -0.1),
      COLORS.paint,
    ),
    paint(
      new CylinderGeometry(0.082, 0.082, 0.03, 14).rotateX(Math.PI / 2).translate(0, 0, -0.17),
      COLORS.light,
    ),
    box([0.1, 0.02, 0.36], [0, axle.y + WHEEL_RADIUS + 0.03, axle.z], COLORS.paint, -RAKE),
  ]);
}

function frameShape(): BufferGeometry {
  const sides = [-1, 1].flatMap((side) => [
    rod([side * 0.07, 0.34, 0.2], [side * 0.1, WHEEL_RADIUS, REAR_Z], 0.024, COLORS.metal),
    rod([side * 0.13, 0.66, 0.44], [side * 0.12, WHEEL_RADIUS, REAR_Z], 0.022, COLORS.metal),
    box([0.03, 0.16, 0.3], [side * 0.12, 0.6, 0.28], COLORS.paint, 0.12),
    rod([side * 0.1, 0.28, 0.1], [side * 0.24, 0.28, 0.1], 0.018, COLORS.rubber),
  ]);
  return join([
    ...sides,
    rod([0, 0.82, -0.36], [0, 0.34, -0.2], 0.026, COLORS.engine),
    rod([0, 0.34, -0.2], [0, 0.3, 0.24], 0.026, COLORS.engine),
    rod([0, 0.8, -0.34], [0, 0.68, 0.5], 0.03, COLORS.engine),
    // Engine with cooling fins, and the exhaust on the right.
    box([0.24, 0.2, 0.3], [0, 0.4, 0.04], COLORS.engine),
    box([0.2, 0.03, 0.2], [0, 0.53, -0.05], COLORS.metal, 0.3),
    box([0.2, 0.03, 0.2], [0, 0.58, -0.065], COLORS.metal, 0.3),
    box([0.2, 0.03, 0.2], [0, 0.63, -0.08], COLORS.metal, 0.3),
    rod([0.1, 0.5, -0.16], [0.14, 0.27, 0], 0.022, COLORS.metal),
    rod([0.14, 0.27, 0], [0.17, 0.36, 0.72], 0.036, COLORS.metal),
    // Fuel tank, seat, tail and number plate (left blank).
    paint(
      new SphereGeometry(0.2, 14, 10).scale(0.78, 0.62, 1.3).translate(0, 0.84, -0.14),
      COLORS.paint,
    ),
    box([0.24, 0.08, 0.66], [0, 0.8, 0.4], COLORS.seat, 0.02),
    box([0.16, 0.08, 0.24], [0, 0.74, 0.74], COLORS.paintDark, 0.15),
    box([0.1, 0.05, 0.03], [0, 0.75, 0.87], COLORS.tailLight),
    box([0.12, 0.02, 0.34], [0, 0.64, 0.78], COLORS.paintDark, -0.35),
    box([0.16, 0.1, 0.01], [0, 0.6, 0.93], COLORS.helmet, 0.2),
  ]);
}

function limbsShape(): BufferGeometry {
  const limbs = [-1, 1].flatMap((side) => [
    // Arm: shoulder, elbow, hand.
    rod([side * 0.19, 1.34, 0.17], [side * 0.3, 1.13, -0.04], 0.05, COLORS.shirt),
    rod([side * 0.3, 1.13, -0.04], [side * 0.32, 1.01, -0.2], 0.038, COLORS.skin),
    // Leg: hip, knee, foot.
    rod([side * 0.1, 0.9, 0.28], [side * 0.2, 0.74, -0.12], 0.078, COLORS.trousers),
    rod([side * 0.2, 0.74, -0.12], [side * 0.19, 0.36, 0.1], 0.056, COLORS.trousers),
    box([0.09, 0.07, 0.24], [side * 0.2, 0.31, 0.04], COLORS.shoe),
  ]);
  return join([
    ...limbs,
    paint(
      new SphereGeometry(0.2, 12, 10).scale(0.95, 0.7, 0.9).translate(0, 0.93, 0.32),
      COLORS.trousers,
    ),
  ]);
}

function torsoShape(): BufferGeometry {
  return join([
    rod([0, 1.0, 0.31], [0, 1.28, 0.2], 0.165, COLORS.shirt),
    rod([-0.13, 1.35, 0.18], [0.13, 1.35, 0.18], 0.075, COLORS.shirt),
  ]);
}

function headShape(): BufferGeometry {
  return join([
    rod([0, 1.4, 0.17], [0, 1.5, 0.14], 0.055, COLORS.skin),
    paint(
      new SphereGeometry(0.15, 16, 12).scale(0.92, 1, 1.08).translate(0, 1.61, 0.12),
      COLORS.helmet,
    ),
    paint(
      new SphereGeometry(0.15, 12, 6, Math.PI * 1.15, Math.PI * 0.7, Math.PI * 0.38, Math.PI * 0.25)
        .scale(0.95, 1, 1.12)
        .translate(0, 1.61, 0.115),
      COLORS.visor,
    ),
  ]);
}
