/** Look of the city. Distances are in metres, colours are plain hex. */
export const CITY = {
  floorHeight: 3.1,
  tileSize: 200,
  /** Buildings further away than this are not drawn. The haze hides the change. */
  drawDistance: 620,
  /** The player turns back this far before the edge of the map. */
  edge: 5,
  edgeWarning: 30,
  pondWall: { height: 0.4, thickness: 0.3, color: 0xa99c86 },
  platformHeight: 0.9,
  /** Flat things are painted first, in this order, and everything else goes on top. */
  order: { paint: -80, water: -70 },
} as const;

/** The ride starts on the road closest to here, east of Janaki Mandir and facing it. */
export const START = { x: 115, z: 20, heading: Math.PI / 2 } as const;

/** Plain colours for now. Step 4 replaces these using the owner's photos. */
export const COLORS = {
  walls: [0xd9c9a8, 0xcdb891, 0xe3dccb, 0xc9a98a, 0xb9c2b4, 0xd8b3a0, 0xbfc8cf, 0xddd0a0, 0xc8beb0],
  roof: 0xa39c90,
  temple: 0xf1ece0,
  templeRoof: 0xded7c8,
  platform: 0xa9a59c,
  asphalt: 0x5b5a58,
  concrete: 0x8d877c,
  dirt: 0x9c8561,
  shoulder: 0x99876a,
  path: 0xa59a86,
  line: 0xe4dfcf,
  park: 0x77854f,
  field: 0x97915a,
  wood: 0x5f7340,
  water: 0x4f6652,
  ballast: 0x77706a,
  rail: 0x3c3a39,
  barrier: 0xd8d2c4,
  barrierStripe: 0xb5382c,
} as const;
