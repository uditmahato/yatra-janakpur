import { describe, expect, it } from 'vitest';
import { LOOP } from '../../src/core/settings';
import { createBike, stepBike, type BikeState } from '../../src/player/bike';
import { bikeContacts, clearDistance } from '../../src/player/collision';
import { NO_CONTROLS, type Controls } from '../../src/player/controls';
import { BIKE } from '../../src/player/settings';
import { boxSolid, SolidMap } from '../../src/player/solids';
import { loadTestCity } from './testCity';

const press = (keys: Partial<Controls>): Controls => ({ ...NO_CONTROLS, ...keys });
const degrees = (value: number): number => (value * Math.PI) / 180;

/** A very thin wall running east-west, 10 m north of the start. */
const WALL_Z = -10;
const thinWall = new SolidMap([boxSolid(0, WALL_Z, 400, 0.05, 2)]);

function ride(
  bike: BikeState,
  controls: Controls,
  solids: SolidMap,
  seconds: number,
  check?: (bike: BikeState) => void,
): BikeState {
  let state = bike;
  for (let i = 0; i < Math.round(seconds / LOOP.stepSeconds); i++) {
    state = stepBike(state, controls, solids, LOOP.stepSeconds);
    check?.(state);
  }
  return state;
}

describe('walls', () => {
  it('cannot be passed at top speed, at any angle', () => {
    for (let angle = -85; angle <= 85; angle += 5) {
      const bike = { ...createBike(0, 0, degrees(angle)), speed: BIKE.topSpeed };
      ride(bike, press({ throttle: 1 }), thinWall, 6, (state) => {
        expect(state.z, `at ${angle} degrees`).toBeGreaterThan(WALL_Z);
      });
    }
  });

  it('stop the bike on a direct hit', () => {
    const bike = { ...createBike(0, 0, 0), speed: BIKE.topSpeed };
    expect(ride(bike, press({ throttle: 1 }), thinWall, 2).speed).toBeLessThan(0.1);
  });

  it.each([-20, 20])('let the bike slide along at %i degrees to the wall', (angle) => {
    const heading = Math.sign(angle) * degrees(90 - Math.abs(angle));
    const bike = { ...createBike(0, -6, heading), speed: 12 };
    const after = ride(bike, press({ throttle: 1 }), thinWall, 3);
    expect(after.speed).toBeGreaterThan(9);
    expect(Math.abs(Math.cos(after.heading))).toBeLessThan(0.05);
    expect(Math.sign(after.x)).toBe(-Math.sign(angle));
  });

  it('let the bike back away after a direct hit', () => {
    const bike = { ...createBike(0, 0, 0), speed: 10 };
    const stuck = ride(bike, press({ throttle: 1 }), thinWall, 2);
    expect(ride(stuck, press({ back: 1 }), thinWall, 3).z).toBeGreaterThan(stuck.z + 3);
  });

  it.each([-1, 1])('let the bike turn away within two seconds of a hit, steering %i', (steer) => {
    for (const angle of [-30, -15, 0, 15, 30]) {
      const bike = { ...createBike(0, 0, degrees(angle)), speed: 10 };
      const hit = ride(bike, press({ throttle: 1 }), thinWall, 1.1);
      const free = ride(hit, press({ throttle: 1, steer }), thinWall, 2);
      expect(free.speed, `hit at ${angle} degrees`).toBeGreaterThan(2);
    }
  });

  it('never overlap the bike during ten minutes of wild riding in the city', () => {
    const { solids, start } = loadTestCity();
    let seed = 7;
    const random = (): number => (seed = (seed * 16807) % 2147483647) / 2147483647;
    let bike = createBike(start.x, start.z, start.heading);
    let distance = 0;
    for (let i = 0; i < 1200; i++) {
      const controls = press({
        throttle: random() < 0.75 ? 1 : 0,
        back: random() < 0.25 ? 1 : 0,
        steer: Math.round(random() * 2 - 1),
      });
      bike = ride(bike, controls, solids, 0.5, (state) => {
        distance += Math.abs(state.speed) * LOOP.stepSeconds;
        if (bikeContacts(state, solids).length > 0) throw new Error(`overlap at step ${i}`);
      });
    }
    expect(distance).toBeGreaterThan(1000);
  });
});

describe('camera line', () => {
  it('stops at a tall wall and ignores a low one', () => {
    const line = (minHeight: number): number =>
      clearDistance(0, 0, 0, -1, 30, thinWall, minHeight);
    expect(line(1.5)).toBeCloseTo(9.975);
    expect(line(3)).toBe(30);
  });
});

describe('solids', () => {
  it('push the bike out of an L-shaped building, including its inside corner', () => {
    const corner = new SolidMap([{ points: [0, 0, 10, 0, 10, 4, 4, 4, 4, 10, 0, 10], height: 3 }]);
    expect(bikeContacts({ x: 7, z: 7, heading: 0 }, corner)).toEqual([]);
    expect(bikeContacts({ x: 5, z: 5, heading: 0 }, corner)).toHaveLength(1);
    const [contact] = bikeContacts({ x: 7, z: 5, heading: 0 }, corner);
    expect(contact!.nz).toBeCloseTo(1);
  });
});
