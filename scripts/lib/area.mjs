/** The part of Janakpur in the game. The origin is Janaki Mandir. */
export const ORIGIN = { lat: 26.73056, lon: 85.92556 };

/** How far the map reaches from the origin in each direction, in metres. */
export const REACH = 1000;

const EARTH_RADIUS = 6371008.8;
const METRES_PER_DEGREE = (Math.PI / 180) * EARTH_RADIUS;
const LON_SCALE = Math.cos((ORIGIN.lat * Math.PI) / 180);

/** Latitude and longitude to game metres: +X is east, -Z is north. */
export function toMetres(lat, lon) {
  return {
    x: (lon - ORIGIN.lon) * METRES_PER_DEGREE * LON_SCALE,
    z: -(lat - ORIGIN.lat) * METRES_PER_DEGREE,
  };
}

/** The download box as south, west, north, east. */
export function downloadBox() {
  const lat = REACH / METRES_PER_DEGREE;
  const lon = lat / LON_SCALE;
  return [ORIGIN.lat - lat, ORIGIN.lon - lon, ORIGIN.lat + lat, ORIGIN.lon + lon].map((value) =>
    Number(value.toFixed(6)),
  );
}
