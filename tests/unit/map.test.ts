import { describe, expect, it } from 'vitest';
import { convertMap, joinRings } from '../../scripts/convert-map.mjs';
import { downloadBox, ORIGIN, toMetres } from '../../scripts/lib/area.mjs';
import { clipLine, clipRing, ringsOverlap } from '../../scripts/lib/geometry.mjs';

describe('coordinates', () => {
  it('put Janaki Mandir at the origin', () => {
    const { x, z } = toMetres(ORIGIN.lat, ORIGIN.lon);
    expect([Math.abs(x), Math.abs(z)]).toEqual([0, 0]);
  });

  it('make north -Z and east +X', () => {
    const north = toMetres(ORIGIN.lat + 0.001, ORIGIN.lon);
    expect(north.z).toBeCloseTo(-111.2, 1);
    expect(north.x).toBeCloseTo(0);
    const east = toMetres(ORIGIN.lat, ORIGIN.lon + 0.001);
    expect(east.x).toBeCloseTo(99.3, 1);
    expect(Math.abs(east.z)).toBeCloseTo(0);
  });

  it('agree with the real distance over the globe to within 10 cm per kilometre', () => {
    const lat = ORIGIN.lat + 0.006;
    const lon = ORIGIN.lon + 0.007;
    const rad = Math.PI / 180;
    const a =
      Math.sin(((lat - ORIGIN.lat) * rad) / 2) ** 2 +
      Math.cos(lat * rad) * Math.cos(ORIGIN.lat * rad) * Math.sin(((lon - ORIGIN.lon) * rad) / 2) ** 2;
    const globe = 2 * 6371008.8 * Math.asin(Math.sqrt(a));
    const { x, z } = toMetres(lat, lon);
    expect(Math.abs(Math.hypot(x, z) - globe)).toBeLessThan(0.1);
  });

  it('download a box that reaches 1 km each way', () => {
    const [south, west, north, east] = downloadBox() as [number, number, number, number];
    expect(toMetres(north, east).x).toBeCloseTo(1000, 0);
    expect(toMetres(north, east).z).toBeCloseTo(-1000, 0);
    expect(toMetres(south, west).x).toBeCloseTo(-1000, 0);
    expect(toMetres(south, west).z).toBeCloseTo(1000, 0);
  });
});

describe('shapes', () => {
  it('are cut at the edge of the map', () => {
    expect(clipLine([[-20, 0], [20, 0]], 10)).toEqual([[[-10, 0], [10, 0]]]);
    expect(clipLine([[0, 0], [20, 0], [20, 5], [0, 5]], 10)).toHaveLength(2);
    expect(clipRing([[0, 0], [20, 0], [20, 5], [0, 5]], 10)).toHaveLength(4);
  });

  it('notice overlaps, including one shape fully inside another', () => {
    const big = [[0, 0], [10, 0], [10, 10], [0, 10]];
    expect(ringsOverlap(big, [[4, 4], [5, 4], [5, 5], [4, 5]])).toBe(true);
    expect(ringsOverlap(big, [[11, 0], [12, 0], [12, 1]])).toBe(false);
  });

  it('join the separate lines of one outline, in any direction', () => {
    const rings = joinRings([[[0, 0], [5, 0]], [[0, 5], [5, 5], [5, 0]], [[0, 5], [0, 0]]]);
    expect(rings).toHaveLength(1);
    expect(rings[0]).toHaveLength(4);
  });
});

describe('convertMap', () => {
  const at = (x: number, z: number): { lat: number; lon: number } => ({
    lat: ORIGIN.lat - z / 111195,
    lon: ORIGIN.lon + x / 99312,
  });
  const square = (x: number, z: number, size: number): { lat: number; lon: number }[] =>
    [[0, 0], [size, 0], [size, size], [0, size], [0, 0]].map(([dx, dz]) => at(x + dx!, z + dz!));
  const way = (id: number, tags: object, geometry: object[]): object => ({ type: 'way', id, tags, geometry });

  const { city, removed } = convertMap({
    elements: [
      way(1, { highway: 'residential', name: 'Test Road' }, [at(-50, 0), at(50, 0)]),
      way(2, { building: 'yes', 'building:levels': '2' }, square(0, 2, 8)),
      way(3, { building: 'house', name: 'A private home' }, square(20, 10, 8)),
      way(4, { building: 'yes' }, square(-30, -4, 8)),
      way(5, { natural: 'water', name: 'Test Pond' }, square(0, 50, 40)),
      way(6, { building: 'yes' }, square(10, 60, 5)),
      { type: 'node', id: 7, ...at(30, 30), tags: { shop: 'tea', name: 'A real shop' } },
    ],
  });

  it('uses floors from the map and marks the ones it guessed', () => {
    const [known, guessed] = city.buildings;
    expect(known).toMatchObject({ id: 'way/2', floors: 2, floorsGuessed: undefined });
    expect(guessed!.floorsGuessed).toBe(true);
  });

  it('leaves out buildings drawn on a road or in a pond', () => {
    expect(city.buildings.map(({ id }: { id: string }) => id)).toEqual(['way/2', 'way/3']);
    expect(removed.onRoad.map(({ id }: { id: string }) => id)).toEqual(['way/4']);
    expect(removed.inPond.map(({ id }) => id)).toEqual(['way/6']);
  });

  it('narrows a road beside a building', () => {
    const halves = city.roads[0]!.points.filter((_: number, i: number) => i % 3 === 2);
    expect(Math.max(...halves)).toBeGreaterThan(2.1);
    expect(Math.min(...halves)).toBeLessThan(1.9);
  });

  it('never keeps the names of homes and shops', () => {
    expect(city.places.map(({ names }) => names.en)).toEqual(['Test Pond']);
    expect(JSON.stringify(city)).not.toMatch(/private|shop/);
  });
});
