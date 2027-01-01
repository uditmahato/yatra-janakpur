/** How OpenStreetMap tags become game data. Change the guesses here. */

/** Full road width in metres, used when the map does not give one. */
export const ROADS = {
  trunk: { width: 10, ride: true },
  primary: { width: 9, ride: true },
  secondary: { width: 8, ride: true },
  tertiary: { width: 7, ride: true },
  unclassified: { width: 5.5, ride: true },
  residential: { width: 4.5, ride: true },
  living_street: { width: 4, ride: true },
  service: { width: 3.5, ride: true },
  track: { width: 3, ride: true },
  pedestrian: { width: 3, ride: false },
  cycleway: { width: 2, ride: false },
  footway: { width: 1.8, ride: false },
  path: { width: 1.4, ride: false },
  steps: { width: 1.8, ride: false },
};

export const LANE_WIDTH = 3.2;

/** Roads are measured this often, so they can narrow beside buildings. */
export const ROAD_SAMPLE = 6;

/** Every road the player can ride keeps at least this much room each side of its middle. */
export const CLEAR_MIDDLE = 0.7;

/** Space left between the edge of a road and a building. */
export const WALL_GAP = 0.15;

const DIRT = new Set(['unpaved', 'ground', 'dirt', 'earth', 'mud', 'sand', 'gravel', 'grass']);

/** Floors the owner gave us, for buildings where the map has no number. */
export const OWNER_FLOORS = {
  // Janaki Mandir, "a three-storey white building" in docs/BUILD_PLAN.md.
  'relation/7081543': 3,
};

export function surfaceOf(tags) {
  if (DIRT.has(tags.surface)) return 'dirt';
  if (tags.surface === 'asphalt') return 'asphalt';
  if (tags.surface) return 'concrete';
  if (tags.highway === 'track' || tags.highway === 'path') return 'dirt';
  const main = ['trunk', 'primary', 'secondary', 'tertiary'];
  return main.includes(tags.highway) ? 'asphalt' : 'concrete';
}

export function widthOf(tags) {
  const width = Number.parseFloat(tags.width);
  if (width > 1 && width < 30) return width;
  const lanes = Number.parseInt(tags.lanes, 10);
  if (lanes > 0 && lanes < 9) return Math.max(lanes * LANE_WIDTH, 3);
  return ROADS[tags.highway].width;
}

export function greenKind(tags) {
  if (tags.landuse === 'farmland') return 'field';
  if (tags.natural === 'wood' || tags.landuse === 'forest' || tags.landuse === 'orchard') return 'wood';
  const park = ['park', 'garden', 'pitch', 'playground'];
  const grass = ['grass', 'meadow', 'recreation_ground', 'village_green'];
  if (park.includes(tags.leisure) || grass.includes(tags.landuse)) return 'park';
  if (tags.natural === 'scrub' || tags.natural === 'grassland') return 'park';
  return null;
}

/** Some ponds here are tagged in other ways, such as "water park". */
export function isPond(tags) {
  if (tags.natural === 'water' || tags.landuse === 'reservoir' || tags.landuse === 'basin') return true;
  const named = /pond|pokhari|sagar/i.test(tags.name ?? '');
  return (named && tags.leisure === 'water_park') || tags.water_source === 'pond';
}

export function isTemple(tags) {
  const religion = tags.religion ?? 'hindu';
  return tags.building === 'temple' || (tags.amenity === 'place_of_worship' && religion === 'hindu');
}

/**
 * Places worth naming. Shops, banks, hotels and private homes are left out on purpose:
 * the game uses invented shop names, and homes should stay private.
 */
export function placeKind(tags) {
  if (tags.building === 'house' || tags.shop) return null;
  if (isTemple(tags) || tags.amenity === 'place_of_worship') return 'temple';
  if (isPond(tags)) return /pond|pokhari|sagar|pand$/i.test(tags.name) ? 'pond' : null;
  if (tags.amenity === 'school') return 'school';
  if (tags.place === 'locality' || /\bchow?k$/i.test(tags.name)) return 'chowk';
  if (tags.public_transport === 'station' || tags.amenity === 'bus_station') return 'station';
  if (tags.leisure === 'park') return 'park';
  if (tags.amenity === 'hospital') return 'hospital';
  if (tags.amenity === 'cinema') return 'cinema';
  if (['college', 'university', 'polling_station'].includes(tags.amenity)) return 'school';
  if (['police', 'courthouse'].includes(tags.amenity) || /\boffice$/i.test(tags.name)) return 'office';
  return null;
}

/**
 * The landmarks of step 5. `id` is the outline in OpenStreetMap. `name` is the
 * spelling used in the build plan, where OpenStreetMap spells it another way.
 * `parts` are other outlines of the same place, which need no name of their own.
 */
export const LANDMARKS = [
  { id: 'relation/7081539', name: 'Janaki Mandir' },
  { id: 'relation/7081540', name: 'Vivah Mandap', kind: 'temple', parts: ['way/415014511'] },
  { id: 'way/89406697', name: 'Ganga Sagar' },
  { id: 'way/89406696', name: 'Dhanush Sagar' },
  { id: 'way/353720405', name: 'Ram Mandir' },
  { id: 'way/842053284', name: 'Janakpur Dham Railway Station' },
];
