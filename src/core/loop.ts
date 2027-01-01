import { LOOP } from './settings';

/** Seconds since the last frame, never negative and never above the limit. */
export function frameDelta(previousMs: number, nowMs: number): number {
  const seconds = (nowMs - previousMs) / 1000;
  return Math.min(Math.max(seconds, 0), LOOP.maxDeltaSeconds);
}

/**
 * Calls `onFrame` once per screen refresh.
 * `delta` is limited and is for movement. `rawDelta` is the real time passed,
 * and is for measuring speed.
 */
export function startLoop(onFrame: (delta: number, rawDelta: number) => void): void {
  let previous = performance.now();

  const tick = (now: number): void => {
    onFrame(frameDelta(previous, now), Math.max((now - previous) / 1000, 0));
    previous = now;
    requestAnimationFrame(tick);
  };
  requestAnimationFrame(tick);
}
