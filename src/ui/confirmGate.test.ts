import { describe, expect, it } from 'vitest';
import { isConfirmEnabled, showCompensationDisabled } from './confirmGate';

describe('UI confirm gating helpers', () => {
  it('enables confirm only when server says so', () => {
    expect(isConfirmEnabled({ confirmEnabled: true })).toBe(true);
    expect(isConfirmEnabled({ confirmEnabled: false })).toBe(false);
    expect(isConfirmEnabled(null)).toBe(false);
  });

  it('shows Option B compensation-disabled only when overweight', () => {
    expect(
      showCompensationDisabled({ resultState: 'overweight', compensationEnabled: false }),
    ).toBe(true);
    expect(
      showCompensationDisabled({ resultState: 'within_range', compensationEnabled: false }),
    ).toBe(false);
  });
});
