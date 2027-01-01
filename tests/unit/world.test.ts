import { Box3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createRandom } from '../../src/core/random';
import { createBike } from '../../src/player/bike';
import { BikeModel } from '../../src/player/bikeModel';
import { fitFieldOfView } from '../../src/player/followCamera';
import { World } from '../../src/world/world';

describe('World', () => {
  it('has completely flat ground at height 0', () => {
    const ground = new World().scene.getObjectByName('ground') as Mesh;
    const bounds = new Box3().setFromObject(ground);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.y).toBeCloseTo(0);
  });
});

describe('BikeModel', () => {
  it('stands on the ground at a real size, facing north', () => {
    const model = new BikeModel();
    model.update(createBike(0, 0, 0), 0);
    model.root.updateMatrixWorld(true);
    const bounds = new Box3().setFromObject(model.root, true);
    expect(bounds.min.y).toBeCloseTo(0, 1);
    expect(bounds.max.y).toBeGreaterThan(1.6);
    expect(bounds.max.y).toBeLessThan(1.9);
    expect(bounds.max.z - bounds.min.z).toBeGreaterThan(1.7);
    expect(bounds.max.z - bounds.min.z).toBeLessThan(2.2);
  });
});

describe('fitFieldOfView', () => {
  it('leaves wide screens alone and widens tall ones', () => {
    expect(fitFieldOfView(60, 16 / 9)).toBe(60);
    expect(fitFieldOfView(60, 9 / 19)).toBeGreaterThan(75);
  });
});

describe('createRandom', () => {
  it('gives the same numbers for the same seed, all from 0 to 1', () => {
    const a = createRandom(5);
    const b = createRandom(5);
    const numbers = Array.from({ length: 200 }, () => a());
    expect(numbers).toEqual(Array.from({ length: 200 }, () => b()));
    expect(Math.min(...numbers)).toBeGreaterThanOrEqual(0);
    expect(Math.max(...numbers)).toBeLessThan(1);
    expect(createRandom(6)()).not.toBe(numbers[0]);
  });
});
