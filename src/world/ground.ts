import { Mesh, MeshLambertMaterial, PlaneGeometry } from 'three';
import { GROUND } from './settings';

/** Janakpur is on the Terai plain, so the ground is one flat sheet at y = 0. */
export function createGround(): Mesh {
  const geometry = new PlaneGeometry(GROUND.size, GROUND.size);
  geometry.rotateX(-Math.PI / 2);

  const ground = new Mesh(
    geometry,
    // Nothing is ever below the ground, so it is painted first and needs no depth.
    new MeshLambertMaterial({ color: GROUND.color, depthTest: false, depthWrite: false }),
  );
  ground.name = 'ground';
  ground.renderOrder = -90;
  ground.receiveShadow = true;
  return ground;
}
