import { describe, expect, it } from 'vitest';
import {
  buildEvaluationFlags,
  evaluateResultState,
  isCompensationEnabled,
  isTareAllowed,
} from './policies.js';
import type { ToleranceBand } from './types.js';

/** Yellow RGB training band (STEP 22). */
const yellow: ToleranceBand = { min: 93.5, target: 94.0, max: 94.5, unit: 'g' };

describe('STEP 22 — tolerance / result states (Yellow RGB)', () => {
  const cases: Array<{ w: number; state: string; confirm: boolean }> = [
    { w: 93.4, state: 'underweight', confirm: false },
    { w: 93.5, state: 'within_range', confirm: true },
    { w: 94.0, state: 'within_range', confirm: true },
    { w: 94.5, state: 'within_range', confirm: true },
    { w: 94.6, state: 'overweight', confirm: false },
  ];

  for (const c of cases) {
    it(`${c.w} g → ${c.state}; confirm=${c.confirm}`, () => {
      expect(evaluateResultState(c.w, yellow)).toBe(c.state);
      const flags = buildEvaluationFlags(c.w, yellow);
      expect(flags.confirmEnabled).toBe(c.confirm);
      expect(flags.resultState).toBe(c.state);
    });
  }

  it('does not hard-code band inside evaluate (uses injected min/target/max)', () => {
    const custom = { min: 10, target: 11, max: 12, unit: 'g' as const };
    expect(evaluateResultState(9.9, custom)).toBe('underweight');
    expect(evaluateResultState(12.1, custom)).toBe('overweight');
  });
});

describe('STEP 24 — overshoot Option B + TareGuard', () => {
  it('overweight sets compensationEnabled false and disabled messaging', () => {
    const flags = buildEvaluationFlags(94.6, yellow);
    expect(flags.resultState).toBe('overweight');
    expect(flags.compensationEnabled).toBe(false);
    expect(isCompensationEnabled()).toBe(false);
    expect(flags.messages.some((m) => /DISABLED/i.test(m))).toBe(true);
  });

  it('tare allowed only near zero (g and kg)', () => {
    expect(isTareAllowed(0, 'g')).toBe(true);
    expect(isTareAllowed(0.04, 'g')).toBe(true);
    expect(isTareAllowed(0.06, 'g')).toBe(false);
    expect(isTareAllowed(94.6, 'g')).toBe(false);
    expect(isTareAllowed(0, 'kg')).toBe(true);
    expect(isTareAllowed(0.00004, 'kg')).toBe(true);
    expect(isTareAllowed(0.1, 'kg')).toBe(false);
  });
});
