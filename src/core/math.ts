export function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max);
}

export function lerp(from: number, to: number, amount: number): number {
  return from + (to - from) * amount;
}

/** Moves towards a target by at most `maxStep`. */
export function moveTowards(value: number, target: number, maxStep: number): number {
  return value + clamp(target - value, -maxStep, maxStep);
}

/** Eases towards a target. Gives the same curve at every frame rate. */
export function damp(value: number, target: number, rate: number, seconds: number): number {
  return lerp(target, value, Math.exp(-rate * seconds));
}

/** The shortest turn, in radians, from one heading to another. */
export function angleBetween(from: number, to: number): number {
  return Math.atan2(Math.sin(to - from), Math.cos(to - from));
}
