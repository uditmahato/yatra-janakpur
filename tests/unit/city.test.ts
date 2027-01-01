import { describe, expect, it } from 'vitest';
import { distanceToRing, isInside, RingGrid, ringsOverlap } from '../../scripts/lib/geometry.mjs';
import { angleBetween, clamp } from '../../src/core/math';
import { LOOP } from '../../src/core/settings';
import { createBike, stepBike } from '../../src/player/bike';
import { bikeContacts } from '../../src/player/collision';
import { NO_CONTROLS } from '../../src/player/controls';
import { whereAmI } from '../../src/world/city/whereAmI';
import { loadTestCity } from './testCity';

const { city, solids, streets, start } = loadTestCity();
type Point = [x: number, z: number];

function toRing(points: readonly number[]): Point[] {
  const ring: Point[] = [];
  for (let i = 0; i < points.length; i += 2) ring.push([points[i]!, points[i + 1]!]);
  return ring;
}

const landmark = (name: string): { x: number; z: number; size: number } => {
  const found = city.places.find((place) => place.landmark && place.names.en === name);
  if (!found) throw new Error(`${name} is missing`);
  return found;
};

describe('the map of Janakpur', () => {
  it('has the six landmarks', () => {
    const names = city.places.filter((place) => place.landmark).map(({ names: { en } }) => en);
    expect(names.sort()).toEqual([
      'Dhanush Sagar',
      'Ganga Sagar',
      'Janaki Mandir',
      'Janakpur Dham Railway Station',
      'Ram Mandir',
      'Vivah Mandap',
    ]);
  });

  it('has Ganga Sagar and Dhanush Sagar as ponds, east of Janaki Mandir', () => {
    for (const name of ['Ganga Sagar', 'Dhanush Sagar']) {
      const pond = city.water.find(({ names }) => names?.en === name);
      const { x, z } = landmark(name);
      expect(isInside(x, z, toRing(pond!.points)), name).toBe(true);
      expect(x).toBeGreaterThan(landmark('Janaki Mandir').x + 200);
    }
  });

  it('has no building on a rideable road or in a pond', () => {
    const rings = city.buildings.map(({ id, kind, points }) => ({ id, kind, ring: toRing(points) }));
    const grid = new RingGrid(rings, ({ ring }: { ring: Point[] }) => ring, 6);
    const problems = new Set<string>();
    for (const road of city.roads) {
      if (!road.ride) continue;
      const { points } = road;
      for (let i = 0; i + 3 < points.length; i += 3) {
        for (let t = 0; t <= 1; t += 0.25) {
          const at = (k: number): number => points[i + k]! + (points[i + 3 + k]! - points[i + k]!) * t;
          for (const { id, ring } of grid.near(at(0), at(1))) {
            if (distanceToRing(at(0), at(1), ring) < at(2) - 0.05) problems.add(`${road.id} ${id}`);
          }
        }
      }
    }
    const ponds = city.water.map(({ points }) => toRing(points));
    for (const { id, ring } of rings) {
      if (ponds.some((pond) => ringsOverlap(ring, pond))) problems.add(`pond ${id}`);
    }
    expect([...problems]).toEqual([]);
  });

  it('marks every height that is a guess', () => {
    expect(city.buildings.length).toBeGreaterThan(6000);
    const known = city.buildings.filter(({ floorsGuessed }) => !floorsGuessed);
    expect(known.length).toBeLessThan(20);
  });
});

describe('streets', () => {
  it('start the bike on a clear road beside Janaki Mandir', () => {
    expect(bikeContacts(start, solids)).toEqual([]);
    expect(Math.hypot(start.x, start.z)).toBeLessThan(220);
    expect(streets.nearest(start.x, start.z, 5)).not.toBeNull();
  });

  it('find a clear place to put the bike back from anywhere', () => {
    for (let x = -950; x <= 950; x += 190) {
      for (let z = -950; z <= 950; z += 190) {
        const spot = streets.parkingSpot(x, z, 1, solids);
        expect(bikeContacts(spot, solids), `${x}, ${z}`).toEqual([]);
        expect(streets.nearest(spot.x, spot.z, 6), `${x}, ${z}`).not.toBeNull();
      }
    }
  });

  it('know where the player is', () => {
    const { x, z } = landmark('Ganga Sagar');
    expect(whereAmI(x, z, streets, city.places).place).toBe('Ganga Sagar');
  });
});

describe('a ride through the real streets', () => {
  /** The shortest way by road, using the corners where roads meet. */
  function findRoute(from: { x: number; z: number }, to: { x: number; z: number }): Point[] {
    const links = new Map<string, Map<string, number>>();
    const keyOf = (x: number, z: number): string => `${x},${z}`;
    const link = (a: string, b: string, length: number): void => {
      if (!links.has(a)) links.set(a, new Map());
      links.get(a)!.set(b, length);
    };
    for (const { ride, points } of city.roads) {
      if (!ride) continue;
      for (let i = 0; i + 3 < points.length; i += 3) {
        const [ax, az, , bx, bz] = points.slice(i, i + 5) as [number, number, number, number, number];
        const length = Math.hypot(bx - ax, bz - az);
        link(keyOf(ax, az), keyOf(bx, bz), length);
        link(keyOf(bx, bz), keyOf(ax, az), length);
      }
    }
    const pointOf = (key: string): Point => key.split(',').map(Number) as Point;
    const closest = ({ x, z }: { x: number; z: number }, keys: Iterable<string>): string => {
      let best = '';
      let gap = Infinity;
      for (const key of keys) {
        const [px, pz] = pointOf(key);
        const distance = Math.hypot(px - x, pz - z);
        if (distance < gap) [best, gap] = [key, distance];
      }
      return best;
    };

    const first = closest(from, links.keys());
    const cost = new Map([[first, 0]]);
    const before = new Map<string, string>();
    const open = new Set([first]);
    while (open.size > 0) {
      let current = '';
      let least = Infinity;
      for (const key of open) if (cost.get(key)! < least) [current, least] = [key, cost.get(key)!];
      open.delete(current);
      for (const [next, length] of links.get(current)!) {
        if (least + length >= (cost.get(next) ?? Infinity)) continue;
        cost.set(next, least + length);
        before.set(next, current);
        open.add(next);
      }
    }
    const route: Point[] = [];
    for (let key: string | undefined = closest(to, cost.keys()); key; key = before.get(key)) {
      route.unshift(pointOf(key));
    }
    return route;
  }

  /** Follows a route with the normal controls. Returns the seconds it took. */
  function rideRoute(route: Point[]): number {
    const [first, second] = route as [Point, Point];
    const heading = Math.atan2(first[0] - second[0], first[1] - second[1]);
    let bike = createBike(first[0], first[1], heading);
    let next = 1;
    let steps = 0;
    const limit = 600 / LOOP.stepSeconds;
    while (next < route.length && steps < limit) {
      const ahead = 2.5 + Math.abs(bike.speed) * 0.45;
      while (next < route.length && Math.hypot(route[next]![0] - bike.x, route[next]![1] - bike.z) < ahead) next++;
      const [x, z] = route[Math.min(next, route.length - 1)]!;
      const turn = angleBetween(bike.heading, Math.atan2(bike.x - x, bike.z - z));
      const wanted = Math.abs(turn) > 0.5 ? 3 : 8;
      const controls = {
        ...NO_CONTROLS,
        steer: clamp(-turn * 2.5, -1, 1),
        throttle: bike.speed < wanted ? 1 : 0,
        brake: bike.speed > wanted + 1.5 ? 1 : 0,
      };
      bike = stepBike(bike, controls, solids, LOOP.stepSeconds);
      steps++;
    }
    return next >= route.length ? steps * LOOP.stepSeconds : Infinity;
  }

  it.each(['Vivah Mandap', 'Ganga Sagar', 'Dhanush Sagar', 'Ram Mandir', 'Janakpur Dham Railway Station'])(
    'can go from Janaki Mandir to %s',
    (name) => {
      const goal = landmark(name);
      const route = findRoute(start, goal);
      const [x, z] = route.at(-1)!;
      expect(Math.hypot(x - goal.x, z - goal.z)).toBeLessThan(goal.size + 60);
      expect(rideRoute(route)).toBeLessThan(600);
    },
  );
});
