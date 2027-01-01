/**
 * Splits uneven frame times into equal small steps, so movement is identical
 * at 30 and 120 frames per second.
 */
export class FixedStep {
  private waiting = 0;

  constructor(readonly stepSeconds: number) {}

  /** Runs every step that is due. Returns how far we are into the next one, 0 to 1. */
  advance(seconds: number, onStep: (stepSeconds: number) => void): number {
    this.waiting += seconds;
    // The tiny allowance stops rounding errors from delaying a step by one frame.
    while (this.waiting >= this.stepSeconds - 1e-9) {
      onStep(this.stepSeconds);
      this.waiting -= this.stepSeconds;
    }
    return clamp01(this.waiting / this.stepSeconds);
  }
}

function clamp01(value: number): number {
  return Math.min(Math.max(value, 0), 1);
}
