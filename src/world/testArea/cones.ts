import type { BikeState } from '../../player/bike';
import { circleContact, forwardOf, type Wall } from '../../player/collision';
import { COLLISION } from '../../player/settings';
import { clamp, moveTowards } from '../../core/math';
import { CONES } from './settings';

/** A traffic cone. It falls over and slides when the bike hits it. */
export interface Cone {
  x: number;
  z: number;
  vx: number;
  vz: number;
  /** 0 is standing, 1 is lying down. */
  fall: number;
  fallen: boolean;
  /** Direction it fell, as an angle around +Y. */
  fallDirection: number;
}

export function createCones(spots: readonly (readonly [number, number])[]): Cone[] {
  return spots.map(([x, z]) => ({
    x,
    z,
    vx: 0,
    vz: 0,
    fall: 0,
    fallen: false,
    fallDirection: 0,
  }));
}

/** Moves the cones in place. Returns how many standing cones were knocked over. */
export function stepCones(
  cones: readonly Cone[],
  bike: BikeState,
  walls: readonly Wall[],
  dt: number,
): number {
  const forward = forwardOf(bike.heading);
  const reach = CONES.radius + CONES.bikeRadius;
  let knocked = 0;

  for (const cone of cones) {
    const along = clamp(
      (cone.x - bike.x) * forward.x + (cone.z - bike.z) * forward.z,
      -COLLISION.probeOffset,
      COLLISION.probeOffset,
    );
    const awayX = cone.x - (bike.x + forward.x * along);
    const awayZ = cone.z - (bike.z + forward.z * along);
    const distance = Math.hypot(awayX, awayZ);

    if (distance < reach && Math.abs(bike.speed) > CONES.minHitSpeed) {
      const sideways = (Math.abs(bike.speed) * CONES.sidePush) / Math.max(distance, 0.05);
      cone.vx = forward.x * bike.speed * CONES.forwardPush + awayX * sideways;
      cone.vz = forward.z * bike.speed * CONES.forwardPush + awayZ * sideways;
      cone.fallDirection = Math.atan2(cone.vx, cone.vz);
      if (!cone.fallen) knocked += 1;
      cone.fallen = true;
    }
    if (!cone.fallen) continue;

    cone.fall = moveTowards(cone.fall, 1, CONES.fallRate * dt);
    const speed = Math.hypot(cone.vx, cone.vz);
    if (speed === 0) continue;
    const slower = moveTowards(speed, 0, CONES.friction * dt) / speed;
    cone.vx *= slower;
    cone.vz *= slower;
    cone.x += cone.vx * dt;
    cone.z += cone.vz * dt;
    for (const wall of walls) {
      const contact = circleContact(cone.x, cone.z, CONES.radius, wall);
      if (!contact) continue;
      cone.x += contact.nx * contact.depth;
      cone.z += contact.nz * contact.depth;
    }
  }
  return knocked;
}
