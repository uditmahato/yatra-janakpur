/** Tuning numbers for drawing. Distances are in metres. */
export const RENDER = {
  maxPixelRatio: 2,
  shadowMapSize: 1024,
} as const;

export const CAMERA = {
  fieldOfView: 60,
  near: 0.1,
  far: 2000,
  /** Stands south-east of the box, about 1.7 m above the ground. */
  position: [5, 1.7, 7],
  lookAt: [0, 1.2, 0],
} as const;

export const LOOP = {
  /** Longest time one frame may cover, so a paused tab does not cause a jump. */
  maxDeltaSeconds: 0.1,
} as const;
