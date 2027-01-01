import { describe, expect, it } from 'vitest';
import { LOOP } from '../../src/core/settings';
import { createBike, stepBike, type BikeState } from '../../src/player/bike';
import { bikeContacts, clearDistance, forwardOf, type Wall } from '../../src/player/collision';
import { NO_CONTROLS, type Controls } from '../../src/player/controls';
import { BIKE } from '../../src/player/settings';
import { CONE_SPOTS, START, TEST_WALLS } from '../../src/world/testArea/layout';

const press = (keys: Partial<Controls>): Controls => ({ ...NO_CONTROLS, ...keys });
const degrees = (value: number): number => (value * Math.PI) / 180;

/** A very thin wall running east-west, 10 m north of the start. */
const thinWall: Wall = { x: 0, z: -10, width: 400, depth: 0.05, angle: 0, height: 2 };

function ride(
  bike: BikeState,
  controls: Controls,
  walls: readonly Wall[],
  seconds: number,
  check?: (bike: BikeState) => void,
): BikeState {
  let state = bike;
  for (let i = 0; i < Math.round(seconds / LOOP.stepSeconds); i++) {
    state = stepBike(state, controls, walls, LOOP.stepSeconds);
    check?.(state);
  }
  return state;
}

describe('walls', () => {
  it('cannot be passed at top speed, at any angle', () => {
    for (let angle = -85; angle <= 85; angle += 5) {
      const bike = { ...createBike(0, 0, degrees(angle)), speed: BIKE.topSpeed };
      ride(bike, press({ throttle: 1 }), [thinWall], 6, (state) => {
        expect(state.z, `at ${angle} degrees`).toBeGreaterThan(thinWall.z);
      });
    }
  });

  it('stop the bike on a direct hit', () => {
    const bike = { ...createBike(0, 0, 0), speed: BIKE.topSpeed };
    expect(ride(bike, press({ throttle: 1 }), [thinWall], 2).speed).toBeLessThan(0.1);
  });

  it.each([-20, 20])('let the bike slide along at %i degrees to the wall', (angle) => {
    const heading = Math.sign(angle) * degrees(90 - Math.abs(angle));
    const bike = { ...createBike(0, -6, heading), speed: 12 };
    const after = ride(bike, press({ throttle: 1 }), [thinWall], 3);
    expect(after.speed).toBeGreaterThan(9);
    expect(Math.abs(Math.cos(after.heading))).toBeLessThan(0.05);
    expect(Math.sign(after.x)).toBe(-Math.sign(angle));
  });

  it('let the bike back away after a direct hit', () => {
    const bike = { ...createBike(0, 0, 0), speed: 10 };
    const stuck = ride(bike, press({ throttle: 1 }), [thinWall], 2);
    expect(ride(stuck, press({ back: 1 }), [thinWall], 3).z).toBeGreaterThan(stuck.z + 3);
  });

  it.each([-1, 1])('let the bike turn away within two seconds of a hit, steering %i', (steer) => {
    for (const angle of [-30, -15, 0, 15, 30]) {
      const bike = { ...createBike(0, 0, degrees(angle)), speed: 10 };
      const hit = ride(bike, press({ throttle: 1 }), [thinWall], 1.1);
      const free = ride(hit, press({ throttle: 1, steer }), [thinWall], 2);
      expect(free.speed, `hit at ${angle} degrees`).toBeGreaterThan(2);
    }
  });

  it('never overlap the bike during ten minutes of wild riding', () => {
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let bike = createBike(START.x, START.z, START.heading);
    let distance = 0;
    for (let i = 0; i < 1200; i++) {
      const controls = press({
        throttle: random() < 0.75 ? 1 : 0,
        back: random() < 0.25 ? 1 : 0,
        steer: Math.round(random() * 2 - 1),
      });
      bike = ride(bike, controls, TEST_WALLS, 0.5, (state) => {
        distance += Math.abs(state.speed) * LOOP.stepSeconds;
        if (bikeContacts(state, TEST_WALLS).length > 0) throw new Error(`overlap at step ${i}`);
      });
    }
    expect(distance).toBeGreaterThan(1000);
  });
});

describe('camera line', () => {
  it('stops at a tall wall and ignores a low one', () => {
    const line = (minHeight: number): number =>
      clearDistance(0, 0, 0, -1, 30, [thinWall], minHeight);
    expect(line(1.5)).toBeCloseTo(9.975);
    expect(line(3)).toBe(30);
  });
});

describe('test area', () => {
  it('starts the bike clear of walls and cones', () => {
    expect(bikeContacts(START, TEST_WALLS)).toEqual([]);
    for (const [x, z] of CONE_SPOTS) {
      expect(Math.hypot(x - START.x, z - START.z)).toBeGreaterThan(3);
    }
  });

  it('has a clear straight long enough to reach top speed', () => {
    let bike: BikeState = createBike(START.x, START.z, START.heading);
    while (bike.speed < BIKE.topSpeed) {
      bike = stepBike(bike, press({ throttle: 1 }), TEST_WALLS, LOOP.stepSeconds);
      expect(bikeContacts(bike, TEST_WALLS)).toEqual([]);
    }
    const forward = forwardOf(START.heading);
    const left = clearDistance(bike.x, bike.z, forward.x, forward.z, 500, TEST_WALLS, 0);
    expect(left).toBeGreaterThan(30);
  });
});
