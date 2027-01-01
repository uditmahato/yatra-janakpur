import { clamp } from '../core/math';

/** What the player is asking for. Every value except steer is 0 to 1. */
export interface Controls {
  throttle: number;
  /** Brakes first, then reverses once the bike has stopped. */
  back: number;
  /** Brakes only. Never reverses. */
  brake: number;
  /** -1 is full left, +1 is full right. */
  steer: number;
}

export const NO_CONTROLS: Controls = { throttle: 0, back: 0, brake: 0, steer: 0 };

/** Lets the keyboard and the touch screen work together. */
export function combineControls(a: Controls, b: Controls): Controls {
  return {
    throttle: Math.max(a.throttle, b.throttle),
    back: Math.max(a.back, b.back),
    brake: Math.max(a.brake, b.brake),
    steer: clamp(a.steer + b.steer, -1, 1),
  };
}
