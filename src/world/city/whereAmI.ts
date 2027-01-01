import { localName, mainName, type Place } from './cityData';
import type { Streets } from './streets';

/** Places named on screen as the player passes. Schools and offices are only on the map. */
const SPOKEN = new Set(['temple', 'pond', 'chowk', 'station', 'park', 'hospital']);
const NEARBY = 45;
const LANDMARK_NEARBY = 70;

export interface Whereabouts {
  street?: string;
  place?: string;
  /** The place name in Devanagari. */
  local?: string;
}

/** The street the player is on, and the closest place worth naming. */
export function whereAmI(
  x: number,
  z: number,
  streets: Streets,
  places: readonly Place[],
): Whereabouts {
  const street = streets.nearest(x, z, 8)?.road.names;
  let nearest: Place | undefined;
  let best = Infinity;
  for (const place of places) {
    if (!place.landmark && !SPOKEN.has(place.kind)) continue;
    const gap = Math.hypot(place.x - x, place.z - z) - place.size;
    if (gap > (place.landmark ? LANDMARK_NEARBY : NEARBY)) continue;
    // A landmark wins over a small place that is a little closer.
    const rank = gap - (place.landmark ? 40 : 0);
    if (rank < best) {
      best = rank;
      nearest = place;
    }
  }
  return {
    street: street && mainName(street),
    place: nearest && mainName(nearest.names),
    local: nearest && localName(nearest.names),
  };
}
