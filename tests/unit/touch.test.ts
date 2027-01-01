import { describe, expect, it } from 'vitest';
import { combineControls, NO_CONTROLS } from '../../src/player/controls';
import { steerAmount } from '../../src/ui/touchControls';

describe('steerAmount', () => {
  it('ignores tiny movements and reaches full steering at the end', () => {
    expect(steerAmount(0.05)).toBe(0);
    expect(steerAmount(1)).toBeCloseTo(1);
    expect(steerAmount(-3)).toBeCloseTo(-1);
  });

  it('is gentler near the middle', () => {
    expect(steerAmount(0.5)).toBeGreaterThan(0.2);
    expect(steerAmount(0.5)).toBeLessThan(0.5);
  });
});

describe('combineControls', () => {
  it('uses both the keyboard and the touch screen, within limits', () => {
    const keys = { ...NO_CONTROLS, throttle: 1, steer: 1 };
    const touch = { ...NO_CONTROLS, back: 1, steer: 0.5 };
    expect(combineControls(keys, touch)).toEqual({ throttle: 1, back: 1, brake: 0, steer: 1 });
  });
});
