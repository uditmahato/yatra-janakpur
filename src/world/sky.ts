import {
  BackSide,
  Color,
  Float32BufferAttribute,
  Fog,
  Mesh,
  MeshBasicMaterial,
  SphereGeometry,
} from 'three';
import { SKY } from './settings';

/** A dome coloured from haze at the horizon to blue overhead. */
export function createSky(): Mesh {
  const geometry = new SphereGeometry(SKY.radius, 32, 24);
  const positions = geometry.getAttribute('position');
  const horizon = new Color(SKY.horizonColor);
  const zenith = new Color(SKY.zenithColor);
  const mixed = new Color();
  const colors: number[] = [];

  for (let i = 0; i < positions.count; i++) {
    const height = Math.max(positions.getY(i) / SKY.radius, 0);
    mixed.lerpColors(horizon, zenith, Math.sqrt(height));
    colors.push(mixed.r, mixed.g, mixed.b);
  }
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3));

  const sky = new Mesh(
    geometry,
    new MeshBasicMaterial({ vertexColors: true, side: BackSide, fog: false, depthTest: false, depthWrite: false }),
  );
  sky.name = 'sky';
  sky.renderOrder = -100;
  return sky;
}

/** Haze that hides the far edge of the ground by matching the horizon. */
export function createHaze(): Fog {
  return new Fog(SKY.horizonColor, SKY.hazeStart, SKY.hazeEnd);
}
