import { DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';
import { RENDER } from '../core/settings';
import { GROUND, SUN } from './settings';

const TOWARDS_SUN = new Vector3(...SUN.direction).normalize();

/** The sun, which casts shadows, plus soft light from the sky and ground. */
export class Sunlight {
  readonly root = new Group();
  private readonly sun = new DirectionalLight(SUN.color, SUN.intensity);

  constructor() {
    const { sun } = this;
    sun.castShadow = true;
    sun.shadow.mapSize.set(RENDER.shadowMapSize, RENDER.shadowMapSize);
    sun.shadow.normalBias = 0.03;

    const area = sun.shadow.camera;
    area.left = -SUN.shadowRange;
    area.right = SUN.shadowRange;
    area.top = SUN.shadowRange;
    area.bottom = -SUN.shadowRange;
    area.near = 1;
    area.far = SUN.distance * 2;

    const skyLight = new HemisphereLight(SUN.skyLightColor, GROUND.color, SUN.skyLightIntensity);
    this.root.name = 'sunlight';
    this.root.add(sun, sun.target, skyLight);
    this.follow(0, 0);
  }

  /** Keeps the sharp shadow area around the player. */
  follow(x: number, z: number): void {
    const centre = snapToShadowPixels(new Vector3(x, 0, z));
    this.sun.target.position.copy(centre);
    this.sun.position.copy(centre).addScaledVector(TOWARDS_SUN, SUN.distance);
  }
}

/** Moving in whole shadow pixels stops shadow edges from crawling. */
function snapToShadowPixels(point: Vector3): Vector3 {
  const pixel = (SUN.shadowRange * 2) / RENDER.shadowMapSize;
  const right = new Vector3(0, 1, 0).cross(TOWARDS_SUN).normalize();
  const up = new Vector3().crossVectors(TOWARDS_SUN, right);
  const snapped = new Vector3();
  for (const axis of [right, up, TOWARDS_SUN]) {
    snapped.addScaledVector(axis, Math.round(point.dot(axis) / pixel) * pixel);
  }
  return snapped;
}
