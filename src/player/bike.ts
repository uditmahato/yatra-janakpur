import { clamp, damp, lerp, moveTowards } from '../core/math';
import { bikeContacts, forwardOf, pushOut, type Contact } from './collision';
import type { Controls } from './controls';
import { BIKE, COLLISION } from './settings';
import type { SolidMap } from './solids';

export interface BikeState {
  x: number;
  z: number;
  /** 0 faces north (-Z). Turning left makes it larger. */
  heading: number;
  /** Metres per second. Negative is reverse. */
  speed: number;
  /** Where the handlebars are: -1 left, +1 right. */
  steer: number;
  /** Radians. Positive leans right. */
  lean: number;
  /** Radians. Positive lifts the nose. */
  pitch: number;
  stoppedFor: number;
}

const GRAVITY = 9.81;

export function createBike(x: number, z: number, heading: number): BikeState {
  return { x, z, heading, speed: 0, steer: 0, lean: 0, pitch: 0, stoppedFor: 0 };
}

/** Moves the bike by one small step. Call it with a fixed step size. */
export function stepBike(
  bike: BikeState,
  controls: Controls,
  solids: SolidMap,
  dt: number,
): BikeState {
  let speed = nextSpeed(bike, controls, dt);

  const quickness = lerp(
    BIKE.steerRateSlow,
    BIKE.steerRateFast,
    Math.abs(speed) / BIKE.topSpeed,
  );
  const steer = moveTowards(bike.steer, controls.steer, quickness * dt);
  const curve = turnCurve(speed) * steer;

  const turn = -speed * curve * dt;
  const middle = forwardOf(bike.heading + turn / 2);
  let heading = bike.heading + turn;
  let moved = { x: bike.x + middle.x * speed * dt, z: bike.z + middle.z * speed * dt };

  const contacts = bikeContacts({ ...moved, heading }, solids, COLLISION.skin);
  if (contacts.length > 0) {
    const way = Math.sign(speed);
    const response = hitWalls(contacts, heading, speed, controls, steer, dt);
    if (response.speed === 0) moved = swingRound(moved, heading, response.heading, way);
    heading = response.heading;
    speed = response.speed;
  }

  // If there is no room at all, stay at the last place that was clear.
  let place = pushOut({ ...moved, heading }, solids);
  if (!place) {
    place = { x: bike.x, z: bike.z, heading: bike.heading };
    speed = 0;
  }

  const lean = speed > 0 ? Math.atan((speed * speed * curve) / GRAVITY) : 0;
  const acceleration = (speed - bike.speed) / dt;
  const pitch = clamp(acceleration * BIKE.pitchPerAcceleration, -BIKE.maxPitch, BIKE.maxPitch);

  return {
    ...place,
    speed,
    steer,
    lean: damp(bike.lean, lean, BIKE.leanRate, dt),
    pitch: damp(bike.pitch, pitch, BIKE.pitchRate, dt),
    stoppedFor: speed === 0 ? bike.stoppedFor + dt : 0,
  };
}

/** Turns a blocked bike about the wheel that is against the wall, not about its middle. */
function swingRound(
  place: { x: number; z: number },
  before: number,
  after: number,
  way: number,
): { x: number; z: number } {
  const from = forwardOf(before);
  const to = forwardOf(after);
  const reach = COLLISION.probeOffset * way;
  return { x: place.x + (from.x - to.x) * reach, z: place.z + (from.z - to.z) * reach };
}

/** Sharpest curve (1 / radius) the bike can hold. It gets gentler at speed. */
export function turnCurve(speed: number): number {
  return Math.min(1 / BIKE.minTurnRadius, BIKE.grip / Math.max(speed * speed, 0.01));
}

function nextSpeed(bike: BikeState, controls: Controls, dt: number): number {
  const { throttle, back, brake } = controls;
  const { speed } = bike;

  if (speed < 0) {
    const stopping = Math.max(throttle, brake) * BIKE.brakePower;
    if (stopping > 0 || back === 0) {
      return Math.min(0, speed + (stopping + BIKE.coastSlowdown) * dt);
    }
    return Math.max(-BIKE.reverseSpeed * back, speed - BIKE.reverseAcceleration * back * dt);
  }

  if (speed === 0 && back > 0 && throttle === 0 && brake === 0) {
    const ready = bike.stoppedFor >= BIKE.reverseDelay;
    return ready ? -BIKE.reverseAcceleration * back * dt : 0;
  }

  const pull = throttle * BIKE.acceleration * (1 - speed / BIKE.fadeSpeed);
  const slowing = Math.max(back, brake) * BIKE.brakePower + (1 - throttle) * BIKE.coastSlowdown;
  return clamp(speed + (pull - slowing) * dt, 0, BIKE.topSpeed);
}

/** Stops on a direct hit. At a shallow angle, turns the bike to slide along. */
function hitWalls(
  contacts: readonly Contact[],
  heading: number,
  speed: number,
  controls: Controls,
  steer: number,
  dt: number,
): { heading: number; speed: number } {
  const way = Math.sign(speed);
  const forward = forwardOf(heading);
  const dirX = forward.x * way;
  const dirZ = forward.z * way;

  // 0 is moving along the wall, 1 is straight into it.
  let impact = 0;
  let hit: Contact | null = null;
  for (const contact of contacts) {
    const into = -(dirX * contact.nx + dirZ * contact.nz);
    if (into > impact) {
      impact = Math.min(into, 1);
      hit = contact;
    }
  }
  if (!hit) return { heading, speed };

  const angle = Math.asin(impact);
  // Which way along the wall we are already going.
  const side = Math.sign(dirX * hit.nz - dirZ * hit.nx);

  if (angle > COLLISION.directHitAngle) {
    const push = Math.max(controls.throttle, controls.back);
    const drift = side * Math.cos(angle) * (1 - Math.abs(steer)) * COLLISION.driftRate;
    const swing = steer * way * COLLISION.pivotRate + drift;
    return { heading: heading - swing * push * dt, speed: 0 };
  }

  const turn = Math.min(angle, COLLISION.alignRate * dt);
  const alongWall = (speed * Math.cos(angle)) / Math.cos(angle - turn);
  return {
    heading: heading - side * turn,
    speed: moveTowards(alongWall, 0, COLLISION.scrapeSlowdown * dt),
  };
}
