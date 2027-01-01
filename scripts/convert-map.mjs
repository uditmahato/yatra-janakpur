// Turns the downloaded OpenStreetMap data into the small file the game uses.
import { readFile, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { ORIGIN, REACH, toMetres } from './lib/area.mjs';
import {
  centre,
  clipLine,
  clipRing,
  distanceToRing,
  isInside,
  RingGrid,
  ringsOverlap,
  signedArea,
} from './lib/geometry.mjs';
import * as rules from './lib/rules.mjs';
import { CACHE_FILE } from './fetch-map.mjs';

export const OUTPUT_FILE = fileURLToPath(new URL('../src/data/janakpur.json', import.meta.url));

const round = (value) => Math.round(value * 10) / 10;
const flat = (ring) => ring.flatMap(([x, z]) => [round(x), round(z)]);
const keyOf = (element) => `${element.type}/${element.id}`;

function toLine(geometry) {
  return geometry.filter(Boolean).map(({ lat, lon }) => {
    const { x, z } = toMetres(lat, lon);
    return [round(x), round(z)];
  });
}

/** Removes the repeated last point and any doubled points. */
function toRing(line) {
  return line.filter(([x, z], i) => {
    const [nextX, nextZ] = line[(i + 1) % line.length];
    return x !== nextX || z !== nextZ;
  });
}

/** Joins the separate ways of a relation into closed rings. */
export function joinRings(lines) {
  const same = (a, b) => a[0] === b[0] && a[1] === b[1];
  const waiting = lines.map((line) => [...line]);
  const rings = [];
  while (waiting.length > 0) {
    const ring = waiting.shift();
    while (!same(ring[0], ring.at(-1))) {
      const end = ring.at(-1);
      const next = waiting.findIndex((line) => same(line[0], end) || same(line.at(-1), end));
      if (next < 0) break;
      const [line] = waiting.splice(next, 1);
      ring.push(...(same(line[0], end) ? line : line.reverse()).slice(1));
    }
    if (same(ring[0], ring.at(-1))) rings.push(toRing(ring));
  }
  return rings.filter((ring) => ring.length > 2);
}

/** The outlines of a closed way or a relation, each with its holes. */
function shapesOf(element) {
  if (element.type === 'way') {
    const line = toLine(element.geometry);
    const ring = toRing(line);
    const closed = line[0][0] === line.at(-1)[0] && line[0][1] === line.at(-1)[1];
    return closed && ring.length > 2 ? [{ ring, holes: [] }] : [];
  }
  if (element.type !== 'relation') return [];
  const members = (role) =>
    joinRings(
      (element.members ?? [])
        .filter((member) => member.geometry && (member.role || 'outer') === role)
        .map((member) => toLine(member.geometry)),
    );
  const holes = members('inner');
  return members('outer').map((ring) => ({
    ring,
    holes: holes.filter((hole) => isInside(...hole[0], ring)),
  }));
}

function namesOf(tags) {
  const { name = '' } = tags;
  const nepaliLetters = /[\u0900-\u097F]/.test(name);
  const names = {
    en: nepaliLetters ? tags['name:en'] : name || tags['name:en'],
    ne: tags['name:ne'] ?? (nepaliLetters ? name : undefined),
    mai: tags['name:mai'],
  };
  const kept = Object.entries(names).filter(([, value]) => value);
  return kept.length > 0 ? Object.fromEntries(kept) : undefined;
}

/** The same "random" number from 0 to 1 every time for the same map item. */
function steadyRandom(id) {
  const mixed = Math.imul(id ^ (id >>> 13), 0x5bd1e995);
  return ((mixed ^ (mixed >>> 15)) >>> 0) / 4294967296;
}

function guessFloors(id, area) {
  const pick = steadyRandom(id);
  if (area < 25) return 1;
  if (area < 60) return pick < 0.6 ? 1 : 2;
  if (pick < 0.3) return 1;
  if (pick < 0.72) return 2;
  return pick < 0.94 ? 3 : 4;
}

function convertWater(elements) {
  const ponds = [];
  // Ponds tagged as real water come first, so odd duplicates only add a name.
  const shapes = elements
    .filter(({ type, tags = {} }) => type !== 'node' && rules.isPond(tags))
    .sort((a, b) => Number(b.tags.natural === 'water') - Number(a.tags.natural === 'water'))
    .flatMap((element) => shapesOf(element).map((shape) => ({ ...shape, element })));

  for (const { ring, holes, element } of shapes) {
    const clipped = clipRing(ring, REACH);
    if (clipped.length < 3 || Math.abs(signedArea(clipped)) < 20) continue;
    const names = namesOf(element.tags);
    const twin = ponds.find((pond) => isInside(...centre(clipped), pond.ring));
    if (twin) twin.names ??= names;
    else ponds.push({ id: keyOf(element), ring: clipped, holes, names });
  }
  // A name on a separate point inside a pond belongs to that pond.
  for (const { type, lat, lon, tags = {} } of elements) {
    if (type !== 'node' || !rules.isPond(tags)) continue;
    const { x, z } = toMetres(lat, lon);
    const pond = ponds.find(({ ring }) => isInside(x, z, ring));
    if (pond) pond.names = { ...pond.names, ...namesOf(tags) };
  }
  return ponds;
}

function convertBuildings(elements) {
  return elements
    .filter(({ type, tags }) => type !== 'node' && tags?.building && tags.building !== 'no')
    .flatMap((element) =>
      shapesOf(element).map(({ ring, holes }, part) => {
        const levels =
          rules.OWNER_FLOORS[keyOf(element)] ??
          Number.parseInt(element.tags['building:levels'], 10);
        const temple = rules.isTemple(element.tags);
        return {
          id: part === 0 ? keyOf(element) : `${keyOf(element)}/${part}`,
          ring,
          holes,
          kind: temple ? 'temple' : undefined,
          floors: levels > 0 ? levels : guessFloors(element.id, Math.abs(signedArea(ring))),
          floorsGuessed: levels > 0 ? undefined : true,
        };
      }),
    )
    .filter(({ ring }) => {
      const [x, z] = centre(ring);
      const limit = REACH - 6;
      return Math.abs(x) < limit && Math.abs(z) < limit && Math.abs(signedArea(ring)) > 3;
    });
}

function convertRoads(elements) {
  return elements
    .filter(({ type, tags }) => type === 'way' && rules.ROADS[tags?.highway] && tags.area !== 'yes')
    .flatMap((element) => {
      const { tags } = element;
      return clipLine(toLine(element.geometry), REACH).map((line) => ({
        id: keyOf(element),
        kind: tags.highway,
        ride: rules.ROADS[tags.highway].ride && tags.motor_vehicle !== 'no',
        surface: rules.surfaceOf(tags),
        oneway: tags.oneway === 'yes' ? true : undefined,
        names: namesOf(tags),
        half: rules.widthOf(tags) / 2,
        line: line.map(([x, z]) => [round(x), round(z)]),
      }));
    });
}

/** Adds points along a line, so its width can change beside buildings. */
function sampleLine(line) {
  const points = [line[0]];
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i];
    const [bx, bz] = line[i + 1];
    const parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / rules.ROAD_SAMPLE));
    for (let k = 1; k <= parts; k++) {
      const t = k / parts;
      points.push(t === 1 ? [bx, bz] : [round(ax + (bx - ax) * t), round(az + (bz - az) * t)]);
    }
  }
  return points;
}

/** Calls `visit` every half metre along a line. */
function walkLine(line, visit) {
  for (let i = 0; i < line.length - 1; i++) {
    const [ax, az] = line[i];
    const [bx, bz] = line[i + 1];
    const steps = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) * 2));
    for (let k = 0; k <= steps; k++) {
      const t = k / steps;
      visit(ax + (bx - ax) * t, az + (bz - az) * t, i);
    }
  }
}

/** Takes out buildings drawn on top of a rideable road or a pond. */
function removeBlockers(buildings, roads, ponds) {
  const grid = new RingGrid(buildings, ({ ring }) => ring, 2);
  const onRoad = new Set();
  for (const road of roads) {
    if (!road.ride) continue;
    walkLine(road.line, (x, z) => {
      for (const building of grid.near(x, z)) {
        if (building.kind === 'temple' || onRoad.has(building)) continue;
        if (distanceToRing(x, z, building.ring) < rules.CLEAR_MIDDLE) onRoad.add(building);
      }
    });
  }
  const inPond = new Set(
    buildings.filter(({ ring }) => ponds.some((pond) => ringsOverlap(ring, pond.ring))),
  );
  return {
    kept: buildings.filter((building) => !onRoad.has(building) && !inPond.has(building)),
    onRoad: [...onRoad],
    inPond: [...inPond],
  };
}

/** Narrows each road where a building or pond is close to it. */
function fitRoad(road, grid) {
  const points = sampleLine(road.line);
  const room = points.map(() => road.half);
  walkLine(points, (x, z, i) => {
    for (const { ring } of grid.near(x, z)) {
      const free = Math.max(distanceToRing(x, z, ring) - rules.WALL_GAP, 0.3);
      room[i] = Math.min(room[i], free);
      room[i + 1] = Math.min(room[i + 1], free);
    }
  });
  return points.flatMap(([x, z], i) => [x, z, Math.floor(room[i] * 10) / 10]);
}

function convertPlaces(elements, ponds) {
  const places = [];
  for (const element of elements) {
    const { type, tags = {} } = element;
    const landmark = rules.LANDMARKS.find(({ id }) => id === keyOf(element));
    const kind = landmark?.kind ?? (tags.name ? rules.placeKind(tags) : null);
    const isPart = rules.LANDMARKS.some(({ parts }) => parts?.includes(keyOf(element)));
    if (!kind || isPart) continue;

    const rings = shapesOf(element).map(({ ring }) => ring);
    const ring = rings.sort((a, b) => Math.abs(signedArea(b)) - Math.abs(signedArea(a)))[0];
    if (!ring && type !== 'node') continue;
    let [x, z] = ring ? centre(ring) : Object.values(toMetres(element.lat, element.lon));
    if (landmark && Math.max(Math.abs(x), Math.abs(z)) > REACH - 20) {
      // The station reaches past the edge, so mark the part inside the map.
      const inside = clipRing(ring, REACH);
      if (inside.length > 2) [x, z] = centre(inside);
    }
    if (Math.abs(x) > REACH || Math.abs(z) > REACH) continue;

    const pond = ponds.find(({ id }) => id === keyOf(element));
    const names = { ...(pond?.names ?? namesOf(tags)) };
    if (landmark) names.en = landmark.name;
    places.push({
      kind,
      landmark: landmark ? true : undefined,
      names,
      x: round(x),
      z: round(z),
      size: ring ? Math.round(Math.sqrt(Math.abs(signedArea(ring)) / Math.PI)) : 0,
    });
  }
  return withoutRepeats(places);
}

/** The same place is often in the map as both a point and an outline. Keeps one. */
function withoutRepeats(places) {
  const plain = ({ names }) =>
    (names.en ?? names.ne ?? '').toLowerCase().replace(/area|temple|mandir|pond|a?\s*chow?k|[^a-z\u0900-\u097f]/g, '');
  const ordered = [...places].sort(
    (a, b) => Number(Boolean(b.landmark)) - Number(Boolean(a.landmark)) || b.size - a.size,
  );
  const kept = [];
  for (const place of ordered) {
    const twin = kept.find(
      (other) =>
        other.kind === place.kind &&
        plain(other) === plain(place) &&
        Math.hypot(other.x - place.x, other.z - place.z) < other.size + 120,
    );
    if (twin) twin.names = { ...place.names, ...twin.names };
    else kept.push(place);
  }
  return kept;
}

export function convertMap(raw) {
  const { elements } = raw;
  const ponds = convertWater(elements);
  const allRoads = convertRoads(elements);
  const allBuildings = convertBuildings(elements);
  const { kept: buildings, onRoad, inPond } = removeBlockers(allBuildings, allRoads, ponds);

  const obstacles = new RingGrid([...buildings, ...ponds], ({ ring }) => ring, 7);
  const roads = allRoads.map(({ line, half, ...road }) => ({
    ...road,
    points: fitRoad({ line, half }, obstacles),
  }));

  const green = elements
    .filter(({ type, tags }) => type !== 'node' && tags && rules.greenKind(tags) && !rules.isPond(tags))
    .flatMap((element) =>
      shapesOf(element).map(({ ring }) => ({
        kind: rules.greenKind(element.tags),
        ring: clipRing(ring, REACH),
      })),
    )
    .filter(({ ring }) => ring.length > 2);

  const railways = elements
    .filter(({ type, tags }) => type === 'way' && tags?.railway === 'rail')
    .flatMap((element) => clipLine(toLine(element.geometry), REACH));
  const platforms = elements
    .filter(({ type, tags }) => type === 'way' && tags?.railway === 'platform')
    .flatMap((element) => shapesOf(element).map(({ ring }) => clipRing(ring, REACH)))
    .filter((ring) => ring.length > 2);

  const city = {
    about: {
      source: '© OpenStreetMap contributors, https://www.openstreetmap.org/copyright',
      licence: 'Open Database License (ODbL) 1.0',
      mapDate: raw.osm3s?.timestamp_osm_base,
      origin: ORIGIN,
      reach: REACH,
      units: 'Metres from the origin. +x is east, -z is north. Road points are x, z, half width.',
    },
    roads,
    buildings: buildings.map(({ ring, holes, ...building }) => ({
      ...building,
      points: flat(ring),
      holes: holes.length > 0 ? holes.map(flat) : undefined,
    })),
    water: ponds.map(({ ring, holes, ...pond }) => ({
      ...pond,
      points: flat(ring),
      holes: holes.length > 0 ? holes.map(flat) : undefined,
    })),
    green: green.map(({ kind, ring }) => ({ kind, points: flat(ring) })),
    railways: railways.map((line) => ({ points: flat(line) })),
    platforms: platforms.map((ring) => ({ points: flat(ring) })),
    places: convertPlaces(elements, ponds),
  };
  return { city, removed: { onRoad, inPond } };
}

function report({ city, removed }) {
  const { roads, buildings, water, places } = city;
  const length = (kinds) =>
    roads.filter(kinds).reduce((sum, { points }) => {
      let metres = 0;
      for (let i = 3; i < points.length; i += 3) {
        metres += Math.hypot(points[i] - points[i - 3], points[i + 1] - points[i - 2]);
      }
      return sum + metres;
    }, 0) / 1000;
  const named = (list) => list.filter(({ names }) => names).length;
  const lines = [
    '',
    `Janakpur map, OpenStreetMap data from ${city.about.mapDate}`,
    `  Roads        ${roads.length} pieces, ${length(({ ride }) => ride).toFixed(1)} km to ride, ${length(({ ride }) => !ride).toFixed(1)} km of footpaths`,
    `               ${named(roads)} pieces have a street name`,
    `  Buildings    ${buildings.length}, of which ${buildings.filter((b) => b.floorsGuessed).length} have a guessed height`,
    `               left out: ${removed.onRoad.length} drawn on a road, ${removed.inPond.length} drawn in a pond`,
    `  Ponds        ${water.length}, of which ${named(water)} have a name`,
    `  Railway      ${city.railways.length} lines, ${city.platforms.length} platforms`,
    `  Green areas  ${city.green.length}`,
    `  Named places ${places.length}`,
  ];
  for (const { name } of rules.LANDMARKS) {
    const found = places.some((place) => place.landmark && place.names.en === name);
    lines.push(`  ${found ? 'found  ' : 'MISSING'} ${name}`);
  }
  console.log(lines.join('\n'));
}

export async function convertFile() {
  const result = convertMap(JSON.parse(await readFile(CACHE_FILE, 'utf8')));
  // One item on each line keeps the file readable and future changes easy to see.
  const body = Object.entries(result.city).map(([key, value]) =>
    Array.isArray(value)
      ? `${JSON.stringify(key)}:[\n${value.map((item) => JSON.stringify(item)).join(',\n')}\n]`
      : `${JSON.stringify(key)}:${JSON.stringify(value)}`,
  );
  await writeFile(OUTPUT_FILE, `{\n${body.join(',\n')}\n}\n`);
  report(result);
  return result;
}
