import { Mesh, MeshStandardMaterial, PlaneGeometry } from 'three';
import { GROUND } from './settings';

/** Janakpur is on the Terai plain, so the ground is one flat sheet at y = 0. */
export function createGround(): Mesh {
  const geometry = new PlaneGeometry(GROUND.size, GROUND.size);
  geometry.rotateX(-Math.PI / 2);

  const ground = new Mesh(
    geometry,
    new MeshStandardMaterial({ color: GROUND.color, roughness: 1 }),
  );
  ground.name = 'ground';
  ground.receiveShadow = true;
  return ground;
}
