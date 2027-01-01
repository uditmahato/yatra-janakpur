import { boxSolid, type Solid } from '../../player/solids';
import type { CityData } from './cityData';
import { CITY } from './settings';

/** Everything the player cannot ride through: buildings, temples, ponds and the map edge. */
export function citySolids(city: CityData): Solid[] {
  const edge = city.about.reach - CITY.edge;
  const long = edge * 2 + 20;
  return [
    ...city.buildings.map(({ points, floors }) => ({
      points,
      height: floors * CITY.floorHeight,
    })),
    ...city.platforms.map(({ points }) => ({ points, height: CITY.platformHeight })),
    ...city.water.map(({ points }) => ({ points, height: CITY.pondWall.height })),
    boxSolid(0, -edge - 5, long, 10, 1),
    boxSolid(0, edge + 5, long, 10, 1),
    boxSolid(-edge - 5, 0, 10, long, 1),
    boxSolid(edge + 5, 0, 10, long, 1),
  ];
}
