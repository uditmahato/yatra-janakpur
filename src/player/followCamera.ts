import type { PerspectiveCamera } from 'three';
import { angleBetween, clamp, damp } from '../core/math';
import type { BikeState } from './bike';
import { clearDistance, forwardOf } from './collision';
import { BIKE, CAMERA } from './settings';
import type { SolidMap } from './solids';

export type CameraView = 'chase' | 'rider';

const RADIANS = Math.PI / 180;

/** Follows the bike from behind, or looks out from the rider's eyes. */
export class FollowCamera {
  view: CameraView = 'chase';
  private heading = 0;
  private distance = 0;

  constructor(
    private readonly camera: PerspectiveCamera,
    private readonly solids: SolidMap,
  ) {
    camera.far = CAMERA.far;
    camera.rotation.order = 'YXZ';
  }

  /** Jumps straight behind the bike, with no easing. */
  snapTo(bike: BikeState): void {
    this.heading = bike.heading;
    this.distance = this.roomBehind(bike);
  }

  switchView(): void {
    this.view = this.view === 'chase' ? 'rider' : 'chase';
  }

  update(bike: BikeState, seconds: number): void {
    const speed = clamp(Math.abs(bike.speed) / BIKE.topSpeed, 0, 1);
    this.followHeading(bike, seconds);
    this.followDistance(bike, speed, seconds);

    if (this.view === 'chase') this.placeBehind(bike);
    else this.placeAtEyes(bike);

    const { fieldOfView, speedFieldOfView } = CAMERA;
    this.camera.fov = fitFieldOfView(fieldOfView + speedFieldOfView * speed, this.camera.aspect);
    this.camera.near = CAMERA[this.view].near;
    this.camera.updateProjectionMatrix();
  }

  private followHeading(bike: BikeState, seconds: number): void {
    const behind = angleBetween(this.heading, bike.heading);
    this.heading += behind - damp(behind, 0, CAMERA.chase.turnRate, seconds);
  }

  private followDistance(bike: BikeState, speed: number, seconds: number): void {
    const { distance, speedDistance, distanceRate, wallRate } = CAMERA.chase;
    const wanted = distance + speedDistance * speed;
    const target = Math.min(wanted, this.roomBehind(bike));
    const rate = target < this.distance ? wallRate : distanceRate;
    this.distance = damp(this.distance, target, rate, seconds);
  }

  /** How far back the camera can sit before a tall wall gets in the way. */
  private roomBehind(bike: BikeState): number {
    const { distance, speedDistance, height, wallGap, minDistance } = CAMERA.chase;
    const back = forwardOf(this.heading);
    const limit = distance + speedDistance + wallGap;
    const room = clearDistance(bike.x, bike.z, -back.x, -back.z, limit, this.solids, height - 0.2);
    return Math.max(room - wallGap, minDistance);
  }

  private placeBehind(bike: BikeState): void {
    const { height, lookHeight, lookAhead } = CAMERA.chase;
    const forward = forwardOf(this.heading);
    this.camera.position.set(
      bike.x - forward.x * this.distance,
      height,
      bike.z - forward.z * this.distance,
    );
    const down = Math.atan2(height - lookHeight, this.distance + lookAhead);
    this.camera.rotation.set(-down, this.heading, 0);
  }

  private placeAtEyes(bike: BikeState): void {
    const { height, forward: reach, lookDown, leanShare, steerLook } = CAMERA.rider;
    const forward = forwardOf(bike.heading);
    const side = Math.sin(bike.lean) * height;
    this.camera.position.set(
      bike.x + forward.x * reach - forward.z * side,
      Math.cos(bike.lean) * height,
      bike.z + forward.z * reach + forward.x * side,
    );
    this.camera.rotation.set(
      -lookDown + bike.pitch / 2,
      bike.heading - bike.steer * steerLook,
      -bike.lean * leanShare,
    );
  }
}

/** Widens the view on tall phone screens, so the sides of the road stay visible. */
export function fitFieldOfView(degrees: number, aspect: number): number {
  const side = Math.tan((CAMERA.minSideFieldOfView * RADIANS) / 2);
  const needed = (2 * Math.atan(side / aspect)) / RADIANS;
  return clamp(needed, degrees, CAMERA.maxFieldOfView);
}
