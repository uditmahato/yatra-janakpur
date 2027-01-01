import { FixedStep } from '../core/fixedStep';
import { angleBetween, lerp } from '../core/math';
import { LOOP } from '../core/settings';
import { createBike, stepBike, type BikeState } from './bike';
import type { Placement } from './collision';
import type { Controls } from './controls';
import type { SolidMap } from './solids';

/** Everything that moves, with no drawing. */
export class Simulation {
  bike!: BikeState;
  private previous!: BikeState;
  private readonly clock = new FixedStep(LOOP.stepSeconds);

  constructor(
    readonly solids: SolidMap,
    start: Placement,
  ) {
    this.placeBike(start);
  }

  /** Puts the bike somewhere, standing still. */
  placeBike({ x, z, heading }: Placement): void {
    this.bike = createBike(x, z, heading);
    this.previous = this.bike;
  }

  /** Moves everything on. Returns the bike as it should be drawn right now. */
  update(seconds: number, controls: Controls): BikeState {
    const between = this.clock.advance(seconds, (dt) => {
      this.previous = this.bike;
      this.bike = stepBike(this.bike, controls, this.solids, dt);
    });
    return blend(this.previous, this.bike, between);
  }
}

/** A point between two steps, so the picture is smooth at any frame rate. */
function blend(a: BikeState, b: BikeState, amount: number): BikeState {
  return {
    x: lerp(a.x, b.x, amount),
    z: lerp(a.z, b.z, amount),
    heading: a.heading + angleBetween(a.heading, b.heading) * amount,
    speed: lerp(a.speed, b.speed, amount),
    steer: lerp(a.steer, b.steer, amount),
    lean: lerp(a.lean, b.lean, amount),
    pitch: lerp(a.pitch, b.pitch, amount),
    stoppedFor: b.stoppedFor,
  };
}
