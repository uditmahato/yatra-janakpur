import { describe, expect, it } from 'vitest';
import { LOOP } from '../../src/core/settings';
import { createBike, stepBike, turnCurve, type BikeState } from '../../src/player/bike';
import { NO_CONTROLS, type Controls } from '../../src/player/controls';
import { BIKE } from '../../src/player/settings';
import { Simulation } from '../../src/player/simulation';
import { SolidMap } from '../../src/player/solids';
import { loadTestCity } from './testCity';

const KMH = 3.6;
const OPEN_GROUND = new SolidMap([]);
const { solids, start } = loadTestCity();
const press = (keys: Partial<Controls>): Controls => ({ ...NO_CONTROLS, ...keys });

function ride(bike: BikeState, controls: Controls, seconds: number): BikeState {
  let state = bike;
  for (let i = 0; i < Math.round(seconds / LOOP.stepSeconds); i++) {
    state = stepBike(state, controls, OPEN_GROUND, LOOP.stepSeconds);
  }
  return state;
}

const parked = createBike(0, 0, 0);
const fast: BikeState = { ...parked, speed: BIKE.topSpeed };

describe('speed', () => {
  it('reaches 30 km/h in two to three seconds', () => {
    expect(ride(parked, press({ throttle: 1 }), 2).speed * KMH).toBeLessThan(30);
    expect(ride(parked, press({ throttle: 1 }), 3).speed * KMH).toBeGreaterThan(30);
  });

  it('tops out at 70 km/h', () => {
    expect(ride(parked, press({ throttle: 1 }), 30).speed * KMH).toBeCloseTo(70);
  });

  it('brakes from top speed to a stop, and Space never reverses', () => {
    const stopped = ride(fast, press({ brake: 1 }), 5);
    expect(stopped.speed).toBe(0);
    expect(-stopped.z).toBeLessThan(25);
  });

  it('brakes first, then reverses slowly, with the back key', () => {
    const reversing = ride(fast, press({ back: 1 }), 8);
    expect(reversing.speed).toBeCloseTo(-BIKE.reverseSpeed);
  });

  it('rolls to a stop with no keys pressed', () => {
    expect(ride({ ...parked, speed: 8 }, NO_CONTROLS, 10).speed).toBe(0);
  });
});

describe('steering', () => {
  it('moves north (-Z) when facing heading 0', () => {
    const state = ride(parked, press({ throttle: 1 }), 2);
    expect(state.z).toBeLessThan(-3);
    expect(state.x).toBeCloseTo(0);
  });

  it('steers right towards east (+X) and leans right', () => {
    const state = ride({ ...parked, speed: 8 }, press({ throttle: 1, steer: 1 }), 0.8);
    expect(state.x).toBeGreaterThan(0);
    expect(state.lean).toBeGreaterThan(0.2);
  });

  it('steers left towards west (-X) and leans left', () => {
    const state = ride({ ...parked, speed: 8 }, press({ throttle: 1, steer: -1 }), 0.8);
    expect(state.x).toBeLessThan(0);
    expect(state.lean).toBeLessThan(-0.2);
  });

  it('gets gentler at speed', () => {
    const curves = [10, 30, 50, 70].map((kmh) => turnCurve(kmh / KMH));
    expect(curves).toEqual([...curves].sort((a, b) => b - a));
    expect(curves[0]!).toBeGreaterThan(curves[3]! * 5);
  });

  it('does not turn while standing still', () => {
    expect(ride(parked, press({ steer: 1 }), 1).heading).toBeCloseTo(0);
  });
});

describe('frame rate', () => {
  /** The same ten-second ride through real streets, bumping into houses, at a given rate. */
  function rideAt(framesPerSecond: number): Simulation {
    const game = new Simulation(solids, start);
    for (let frame = 0; frame < framesPerSecond * 10; frame++) {
      const second = Math.floor(frame / framesPerSecond);
      const steer = [0, 0, 1, 0, 0, -1, 0, 1, 0, 0][second]!;
      const keys = second === 8 ? { back: 1 } : { throttle: 1 };
      game.update(1 / framesPerSecond, press({ ...keys, steer }));
    }
    return game;
  }

  it.each([30, 60])('a ride at %i fps ends exactly like one at 120 fps', (fps) => {
    const a = rideAt(fps);
    const b = rideAt(120);
    expect(a.bike.speed).toBeGreaterThan(1);
    for (const key of ['x', 'z', 'heading', 'speed', 'lean'] as const) {
      expect(a.bike[key]).toBeCloseTo(b.bike[key], 6);
    }
  });

  it('also copes with uneven frames', () => {
    const steady = new Simulation(solids, start);
    const uneven = new Simulation(solids, start);
    for (let i = 0; i < 600; i++) steady.update(1 / 120, press({ throttle: 1 }));
    for (let i = 0; i < 100; i++) {
      uneven.update(0.013, press({ throttle: 1 }));
      uneven.update(0.037, press({ throttle: 1 }));
    }
    expect(uneven.bike.z).toBeCloseTo(steady.bike.z, 6);
  });
});
