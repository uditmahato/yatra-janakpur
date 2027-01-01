import { BoxGeometry, Mesh, MeshStandardMaterial } from 'three';
import { TEST_BOX } from './settings';

/** A 2 m box at the origin, used to check light, shadow and scale in step 1. */
export function createTestBox(): Mesh {
  const box = new Mesh(
    new BoxGeometry(TEST_BOX.size, TEST_BOX.size, TEST_BOX.size),
    new MeshStandardMaterial({ color: TEST_BOX.color, roughness: 0.85 }),
  );
  box.name = 'test-box';
  box.position.y = TEST_BOX.size / 2;
  box.castShadow = true;
  box.receiveShadow = true;
  return box;
}
