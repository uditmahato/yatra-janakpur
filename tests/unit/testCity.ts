import { readFileSync } from 'node:fs';
import type { Placement } from '../../src/player/collision';
import { SolidMap } from '../../src/player/solids';
import type { CityData } from '../../src/world/city/cityData';
import { START } from '../../src/world/city/settings';
import { citySolids } from '../../src/world/city/solids';
import { Streets } from '../../src/world/city/streets';

export interface TestCity {
  city: CityData;
  solids: SolidMap;
  streets: Streets;
  start: Placement;
}

/** The real city, loaded the same way as in the game. */
export function loadTestCity(): TestCity {
  const city = JSON.parse(readFileSync('src/data/janakpur.json', 'utf8')) as CityData;
  const solids = new SolidMap(citySolids(city));
  const streets = new Streets(city.roads);
  const start = streets.parkingSpot(START.x, START.z, START.heading, solids);
  return { city, solids, streets, start };
}
