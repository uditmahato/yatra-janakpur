import { Scene, type Mesh, type Vector3 } from 'three';
import type { BikeState } from '../player/bike';
import { createGround } from './ground';
import { createHaze, createSky } from './sky';
import { Sunlight } from './sunlight';

/** Ground, sky and sun. 1 unit = 1 m, +X east, -Z north, +Y up. */
export class World {
  readonly scene = new Scene();
  private readonly sky: Mesh = createSky();
  private readonly sunlight = new Sunlight();

  constructor() {
    this.scene.fog = createHaze();
    this.scene.add(this.sky, this.sunlight.root, createGround());
  }

  /** Keeps the sky around the camera and the shadows around the bike. */
  update(bike: BikeState, camera: Vector3): void {
    this.sky.position.set(camera.x, 0, camera.z);
    this.sunlight.follow(bike.x, bike.z);
  }
}
