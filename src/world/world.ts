import { PMREMGenerator, Scene, type Mesh, type Texture, type Vector3, type WebGLRenderer } from 'three';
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

  /** The sky as a reflection, for water. */
  skyReflection(renderer: WebGLRenderer): Texture {
    const generator = new PMREMGenerator(renderer);
    const skyOnly = new Scene();
    skyOnly.add(createSky());
    const { texture } = generator.fromScene(skyOnly, 0, 1, 3000);
    generator.dispose();
    return texture;
  }

  /** Keeps the sky around the camera and the shadows around the bike. */
  update(bike: BikeState, camera: Vector3): void {
    this.sky.position.set(camera.x, 0, camera.z);
    this.sunlight.follow(bike.x, bike.z);
  }
}
