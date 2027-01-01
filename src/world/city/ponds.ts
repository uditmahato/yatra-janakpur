import { Group, Mesh, MeshLambertMaterial, MeshStandardMaterial, type Texture } from 'three';
import { box, join } from '../../core/shapes';
import type { CityData } from './cityData';
import { GroundPaint } from './groundPaint';
import { CITY, COLORS } from './settings';

/** Pond water, with a low wall around it. Step 4 adds the steps (ghats). */
export function createPonds(city: CityData, skyReflection: Texture): Group {
  const paint = new GroundPaint();
  for (const { points, holes } of city.water) paint.polygon(points, holes, COLORS.water);
  const water = new Mesh(
    paint.build(),
    new MeshStandardMaterial({
      vertexColors: true,
      roughness: 0.2,
      metalness: 0,
      envMap: skyReflection,
      envMapIntensity: 0.42,
      depthTest: false,
      depthWrite: false,
    }),
  );
  water.renderOrder = CITY.order.water;
  water.receiveShadow = true;

  const walls = new Mesh(
    join(city.water.flatMap(({ points, holes = [] }) => [points, ...holes].flatMap(pondWall))),
    new MeshLambertMaterial({ vertexColors: true }),
  );
  walls.receiveShadow = true;

  const ponds = new Group();
  ponds.name = 'ponds';
  ponds.add(water, walls);
  return ponds;
}

function pondWall(ring: readonly number[]): ReturnType<typeof box>[] {
  const { height, thickness, color } = CITY.pondWall;
  const pieces: ReturnType<typeof box>[] = [];
  for (let i = 0; i < ring.length; i += 2) {
    const next = (i + 2) % ring.length;
    const dx = ring[next]! - ring[i]!;
    const dz = ring[next + 1]! - ring[i + 1]!;
    const length = Math.hypot(dx, dz);
    if (length < 0.05) continue;
    pieces.push(
      box([thickness, height, length + thickness], [0, height / 2, 0], color)
        .rotateY(Math.atan2(dx, dz))
        .translate(ring[i]! + dx / 2, 0, ring[i + 1]! + dz / 2),
    );
  }
  return pieces;
}
