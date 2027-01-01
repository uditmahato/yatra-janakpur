import { FixedStep } from '../core/fixedStep';
import { angleBetween, lerp } from '../core/math';
import { LOOP } from '../core/settings';
import { createCones, stepCones, type Cone } from '../world/testArea/cones';
import { CONE_SPOTS, START, TEST_WALLS } from '../world/testArea/layout';
import { CONES } from '../world/testArea/settings';
import { createBike, stepBike, type BikeState } from './bike';
import type { Controls } from './controls';

/** Everything that moves, with no drawing. */
export class Simulation {
  readonly walls = TEST_WALLS;
  bike!: BikeState;
  cones!: Cone[];
  private previous!: BikeState;
  private readonly clock = new FixedStep(LOOP.stepSeconds);

  constructor() {
    this.reset();
  }

  reset(): void {
    this.bike = createBike(START.x, START.z, START.heading);
    this.previous = this.bike;
    this.cones = createCones(CONE_SPOTS);
  }

  /** Moves everything on. Returns the bike as it should be drawn right now. */
  update(seconds: number, controls: Controls): BikeState {
    const between = this.clock.advance(seconds, (dt) => {
      this.previous = this.bike;
      this.bike = stepBike(this.bike, controls, this.walls, dt);
      const knocked = stepCones(this.cones, this.bike, this.walls, dt);
      if (knocked > 0) this.bike.speed *= CONES.speedKept ** knocked;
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
