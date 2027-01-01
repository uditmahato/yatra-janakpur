// Downloads the map of Janakpur from OpenStreetMap, once, and keeps a copy.
// Use `npm run map -- --fresh` to download it again.
import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { downloadBox } from './lib/area.mjs';

export const CACHE_FILE = fileURLToPath(new URL('./cache/janakpur-osm.json', import.meta.url));

const SERVER = 'https://overpass-api.de/api/interpreter';
const USER_AGENT = 'mithila-ride-map-tool/0.1 (single download for a free game)';
const TRIES = 3;
const WAIT_SECONDS = 30;

function query() {
  const box = downloadBox().join(',');
  return `[out:json][timeout:90][bbox:${box}];
(
  way[highway];
  way[building]; relation[building];
  way[natural=water]; relation[natural=water];
  way[waterway];
  way[landuse=reservoir]; way[landuse=basin];
  way[railway];
  way[leisure~"^(park|garden|pitch|playground)$"]; relation[leisure~"^(park|garden)$"];
  way[landuse~"^(grass|forest|farmland|orchard|meadow|recreation_ground|village_green|religious)$"];
  relation[landuse~"^(grass|forest|farmland|orchard|meadow|recreation_ground|village_green|religious)$"];
  way[natural~"^(wood|scrub|grassland)$"];
  way[amenity=place_of_worship]; relation[amenity=place_of_worship];
  nwr[name];
);
out body geom;`;
}

const wait = (seconds) => new Promise((done) => setTimeout(done, seconds * 1000));

async function download() {
  for (let attempt = 1; attempt <= TRIES; attempt++) {
    console.log(`Asking OpenStreetMap for the Janakpur map (try ${attempt} of ${TRIES})...`);
    let problem;
    try {
      const response = await fetch(SERVER, {
        method: 'POST',
        headers: { 'User-Agent': USER_AGENT, 'Content-Type': 'application/x-www-form-urlencoded' },
        body: new URLSearchParams({ data: query() }),
        signal: AbortSignal.timeout(100_000),
      });
      if (response.ok) {
        const map = await response.json();
        // The server can run out of time and still answer "OK" with half a map.
        if (!map.remark && map.elements?.length > 0) return map;
        problem = map.remark ?? 'the answer was empty';
      } else {
        problem = `the server answered ${response.status}`;
      }
    } catch (error) {
      problem = error.message;
    }
    console.log(`That did not work: ${problem}.`);
    if (attempt < TRIES) {
      console.log(`Waiting ${WAIT_SECONDS * attempt} seconds before trying again.`);
      await wait(WAIT_SECONDS * attempt);
    }
  }
  throw new Error('The map could not be downloaded. Please try again in a few minutes.');
}

/** Makes sure the raw map is on this computer. */
export async function fetchMap({ fresh = false } = {}) {
  if (existsSync(CACHE_FILE) && !fresh) {
    console.log('Using the map already on this computer.');
    return;
  }
  const map = await download();
  await mkdir(new URL('./cache/', import.meta.url), { recursive: true });
  await writeFile(CACHE_FILE, JSON.stringify(map));
  console.log(`Saved ${map.elements.length} map items.`);
}
