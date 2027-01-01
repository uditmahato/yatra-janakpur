/** Tuning numbers for drawing. Distances are in metres. */
export const RENDER = {
  maxPixelRatio: 2,
  shadowMapSize: 1024,
} as const;

export const LOOP = {
  /** Longest time one frame may cover, so a paused tab does not cause a jump. */
  maxDeltaSeconds: 0.1,
  /** Movement always runs in steps of this size, whatever the frame rate. */
  stepSeconds: 1 / 120,
} as const;
