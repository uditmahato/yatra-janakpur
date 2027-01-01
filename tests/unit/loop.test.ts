import { describe, expect, it } from 'vitest';
import { frameDelta } from '../../src/core/loop';
import { LOOP } from '../../src/core/settings';

describe('frameDelta', () => {
  it('turns milliseconds into seconds', () => {
    expect(frameDelta(1000, 1016)).toBeCloseTo(0.016);
  });

  it('limits a long pause, such as a hidden tab', () => {
    expect(frameDelta(0, 60_000)).toBe(LOOP.maxDeltaSeconds);
  });

  it('never goes backwards', () => {
    expect(frameDelta(1000, 990)).toBe(0);
  });
});
