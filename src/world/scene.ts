import { Scene } from 'three';
import { createGround } from './ground';
import { createHaze, createSky } from './sky';
import { createSunlight } from './sunlight';
import { createTestBox } from './testBox';

/** Puts the whole world together. 1 unit = 1 m, +X east, -Z north, +Y up. */
export function createScene(): Scene {
  const scene = new Scene();
  scene.fog = createHaze();
  scene.add(createSky(), createSunlight(), createGround(), createTestBox());
  return scene;
}
