/** Look and behaviour of the flat test area. Distances are in metres. */
export const PAD = {
  width: 200,
  length: 320,
  color: 0x6f6d69,
  lineColor: 0xe9e4d4,
  lineWidth: 0.18,
  laneWidth: 4,
  wallHeight: 1.1,
  wallThickness: 0.6,
} as const;

export const WALLS = {
  color: 0xc9b48f,
  capColor: 0x9c5a3c,
  capHeight: 0.12,
} as const;

export const CONES = {
  height: 0.7,
  radius: 0.2,
  /** Half the bike's width when it brushes a cone. */
  bikeRadius: 0.28,
  minHitSpeed: 0.3,
  forwardPush: 0.75,
  sidePush: 0.35,
  friction: 7,
  /** Falls over in 1 / fallRate seconds. */
  fallRate: 4,
  /** Share of speed the bike keeps for each cone it knocks over. */
  speedKept: 0.97,
} as const;
