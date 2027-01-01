import type { Wall } from '../../player/collision';
import { PAD } from './settings';

/** Where the bike starts: south end of the straight, in the left lane, facing north. */
export const START = { x: -PAD.laneWidth / 2, z: PAD.length / 2 - 20, heading: 0 } as const;

type Spot = readonly [x: number, z: number];

const degrees = (value: number): number => (value * Math.PI) / 180;

function slalom(): Spot[] {
  return Array.from({ length: 10 }, (_, i) => [22, 100 - i * 13] as const);
}

function ring(x: number, z: number, radius: number, count: number): Spot[] {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return [x + Math.cos(angle) * radius, z + Math.sin(angle) * radius] as const;
  });
}

/** Pairs of cones to brake between, at the end of the straight. */
function brakingBox(): Spot[] {
  return [-92, -98, -104].flatMap((z): Spot[] => [
    [-4.6, z],
    [0.6, z],
  ]);
}

export const CONE_SPOTS: readonly Spot[] = [
  ...slalom(),
  ...ring(-45, 70, 6, 8),
  ...brakingBox(),
];

function boundary(): Wall[] {
  const { width, length, wallHeight: height, wallThickness: thick } = PAD;
  return [
    { x: 0, z: -length / 2, width, depth: thick, angle: 0, height },
    { x: 0, z: length / 2, width, depth: thick, angle: 0, height },
    { x: -width / 2, z: 0, width: thick, depth: length, angle: 0, height },
    { x: width / 2, z: 0, width: thick, depth: length, angle: 0, height },
  ];
}

export const TEST_WALLS: readonly Wall[] = [
  ...boundary(),
  // A long wall to slide along.
  { x: -40, z: -10, width: 0.5, depth: 50, angle: degrees(18), height: 2.2 },
  // A square block to hit straight on.
  { x: 50, z: 70, width: 6, depth: 6, angle: 0, height: 2.6 },
  // A narrow lane, 3 m wide, like a side street.
  { x: 48.25, z: -40, width: 0.5, depth: 36, angle: 0, height: 2.8 },
  { x: 51.75, z: -40, width: 0.5, depth: 36, angle: 0, height: 2.8 },
  // An inside corner.
  { x: -55, z: -90, width: 24, depth: 0.5, angle: 0, height: 2.2 },
  { x: -67, z: -80, width: 0.5, depth: 20.5, angle: 0, height: 2.2 },
];
