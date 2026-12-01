import { NEAR_ZERO_G, type MassUnit, type ToleranceBand, type WeighingResultState } from './types.js';

export function toGrams(value: number, unit: MassUnit): number {
  return unit === 'kg' ? value * 1000 : value;
}

export function evaluateResultState(actual: number, band: ToleranceBand): WeighingResultState {
  // Compare in band unit (recipe min/target/max already share unit)
  if (actual < band.min) return 'underweight';
  if (actual > band.max) return 'overweight';
  return 'within_range';
}

export function remainingToTarget(actual: number, band: ToleranceBand): number {
  return Math.max(0, band.target - actual);
}

export function surplusVsTarget(actual: number, band: ToleranceBand): number {
  return Math.max(0, actual - band.target);
}

export function surplusVsMax(actual: number, band: ToleranceBand): number {
  return Math.max(0, actual - band.max);
}

export function isConfirmEnabled(state: WeighingResultState): boolean {
  return state === 'within_range';
}

/** Option B: compensation never enabled in training. */
export function isCompensationEnabled(): false {
  return false;
}

export function overshootMessages(state: WeighingResultState): string[] {
  if (state !== 'overweight') return [];
  return [
    'OVERWEIGHT — surplus above max',
    'Recipe compensation / remaining-target recalculation is DISABLED for this training build',
    'Remove surplus until within range to enable Confirm. Quit leaves the component unconfirmed.',
  ];
}

/**
 * Tare allowed only when net is near zero (empty / container swap).
 * Epsilon expressed in grams of absolute mass.
 */
export function isTareAllowed(net: number, unit: MassUnit, epsilonG = NEAR_ZERO_G): boolean {
  return toGrams(Math.abs(net), unit) <= epsilonG;
}

export function buildEvaluationFlags(actual: number, band: ToleranceBand) {
  const resultState = evaluateResultState(actual, band);
  return {
    resultState,
    remaining: remainingToTarget(actual, band),
    surplusVsTarget: surplusVsTarget(actual, band),
    surplusVsMax: surplusVsMax(actual, band),
    confirmEnabled: isConfirmEnabled(resultState),
    tareAllowed: isTareAllowed(actual, band.unit),
    compensationEnabled: isCompensationEnabled(),
    messages: overshootMessages(resultState),
  };
}
