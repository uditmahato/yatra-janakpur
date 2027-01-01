/** Averages the frame rate over a short time so the number is easy to read. */
export class FrameRateMeter {
  private frames = 0;
  private elapsed = 0;

  constructor(private readonly windowSeconds = 0.5) {}

  /** Adds one frame. Returns a new average when the window is full, else null. */
  addFrame(seconds: number): number | null {
    this.frames += 1;
    this.elapsed += seconds;
    if (this.elapsed < this.windowSeconds) return null;

    const average = this.frames / this.elapsed;
    this.frames = 0;
    this.elapsed = 0;
    return average;
  }
}
