import { describe, expect, it } from 'vitest';
import { LOOP } from '../../src/core/settings';
import { createBike } from '../../src/player/bike';
import { createCones, stepCones } from '../../src/world/testArea/cones';

describe('cones', () => {
  it('stay standing when the bike misses them', () => {
    const cones = createCones([[3, 0]]);
    expect(stepCones(cones, { ...createBike(0, 0, 0), speed: 10 }, [], LOOP.stepSeconds)).toBe(0);
    expect(cones[0]!.fallen).toBe(false);
  });

  it('fall over, slide forwards and come to rest when hit', () => {
    const cones = createCones([[0.1, -0.9]]);
    const bike = { ...createBike(0, 0, 0), speed: 10 };
    expect(stepCones(cones, bike, [], LOOP.stepSeconds)).toBe(1);

    const gone = createBike(50, 50, 0);
    for (let i = 0; i < 360; i++) stepCones(cones, gone, [], LOOP.stepSeconds);
    const cone = cones[0]!;
    expect(cone.fall).toBe(1);
    expect(cone.z).toBeLessThan(-2);
    expect(Math.hypot(cone.vx, cone.vz)).toBe(0);
  });
});
