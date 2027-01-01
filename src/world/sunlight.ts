import { DirectionalLight, Group, HemisphereLight, Vector3 } from 'three';
import { RENDER } from '../core/settings';
import { GROUND, SUN } from './settings';

/** The sun, which casts shadows, plus soft light from the sky and ground. */
export function createSunlight(): Group {
  const sun = new DirectionalLight(SUN.color, SUN.intensity);
  sun.position.copy(new Vector3(...SUN.direction).setLength(SUN.distance));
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

  const lights = new Group();
  lights.name = 'sunlight';
  lights.add(sun, new HemisphereLight(SUN.skyLightColor, GROUND.color, SUN.skyLightIntensity));
  return lights;
}
