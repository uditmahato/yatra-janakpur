import { Mesh, MeshLambertMaterial } from 'three';
import { box, join } from '../../core/shapes';
import type { CityData } from './cityData';
import { CITY, COLORS } from './settings';

const STRIPE = 1;

/** Striped barriers where roads leave the map, so the edge is never a surprise. */
export function createBarriers(city: CityData): Mesh {
  const { reach } = city.about;
  const edge = reach - CITY.edge;
  const pieces = city.roads.flatMap(({ ride, points }) => {
    if (!ride) return [];
    return [0, points.length - 3].flatMap((i) => {
      const [x, z, half] = points.slice(i, i + 3) as [number, number, number];
      const acrossX = Math.abs(z) >= reach - 0.5;
      if (!acrossX && Math.abs(x) < reach - 0.5) return [];
      const count = Math.max(2, Math.ceil(((half + 0.8) * 2) / STRIPE));
      return Array.from({ length: count }, (_, k) => {
        const along = (k - (count - 1) / 2) * STRIPE;
        const color = k % 2 === 0 ? COLORS.barrierStripe : COLORS.barrier;
        return acrossX
          ? box([STRIPE, 1, 0.3], [x + along, 0.5, Math.sign(z) * edge], color)
          : box([0.3, 1, STRIPE], [Math.sign(x) * edge, 0.5, z + along], color);
      });
    });
  });
  const barriers = new Mesh(join(pieces), new MeshLambertMaterial({ vertexColors: true }));
  barriers.name = 'barriers';
  barriers.castShadow = true;
  return barriers;
}
