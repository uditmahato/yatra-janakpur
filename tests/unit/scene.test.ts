import { Box3, type Mesh } from 'three';
import { describe, expect, it } from 'vitest';
import { createScene } from '../../src/world/scene';

describe('createScene', () => {
  const scene = createScene();

  it('has ground, sky, sunlight and one box', () => {
    const names = scene.children.map((child) => child.name).sort();
    expect(names).toEqual(['ground', 'sky', 'sunlight', 'test-box']);
  });

  it('has completely flat ground at height 0', () => {
    const bounds = new Box3().setFromObject(scene.getObjectByName('ground') as Mesh);
    expect(bounds.min.y).toBeCloseTo(0);
    expect(bounds.max.y).toBeCloseTo(0);
  });

  it('stands the box on the ground', () => {
    const bounds = new Box3().setFromObject(scene.getObjectByName('test-box') as Mesh);
    expect(bounds.min.y).toBeCloseTo(0);
  });
});
