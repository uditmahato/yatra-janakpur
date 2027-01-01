import { describe, expect, it } from 'vitest';
import { FrameRateMeter } from '../../src/ui/frameRate';

function firstAverage(framesPerSecond: number): number | null {
  const meter = new FrameRateMeter(0.5);
  for (let i = 0; i < framesPerSecond; i++) {
    const average = meter.addFrame(1 / framesPerSecond);
    if (average !== null) return average;
  }
  return null;
}

describe('FrameRateMeter', () => {
  it.each([30, 60, 120])('reports a steady %i fps', (fps) => {
    expect(firstAverage(fps)).toBeCloseTo(fps);
  });

  it('waits until it has enough frames', () => {
    expect(new FrameRateMeter(0.5).addFrame(0.1)).toBeNull();
  });

  it('reports very slow frames honestly', () => {
    expect(new FrameRateMeter(0.5).addFrame(2)).toBeCloseTo(0.5);
  });
});
