import type {
  MassUnit,
  ScaleInfo,
  ScaleSelectionInput,
  ScaleSelectionResult,
} from '../adapters/scale/types.js';
import { ScaleValidationError } from '../adapters/scale/types.js';

/** Convert a mass to kilograms for threshold comparison. */
export function toKilograms(value: number, unit: MassUnit): number {
  if (unit === 'kg') return value;
  if (unit === 'g') return value / 1000;
  throw new ScaleValidationError(`Unsupported mass unit: ${String(unit)}`);
}

/**
 * Lab training rule: targetKg <= precisionMaxKg → precision, else floor.
 * Exact boundary (e.g. 3.000 kg with threshold 3) uses precision.
 */
export function selectScale(
  input: ScaleSelectionInput,
  precisionMaxKg: number,
  scales: ScaleInfo[],
): ScaleSelectionResult {
  if (input.target == null || Number.isNaN(Number(input.target))) {
    throw new ScaleValidationError('selectScale requires numeric target');
  }
  if (input.unit !== 'g' && input.unit !== 'kg') {
    throw new ScaleValidationError('selectScale requires unit g or kg');
  }
  if (precisionMaxKg == null || Number.isNaN(Number(precisionMaxKg))) {
    throw new ScaleValidationError('precisionMaxKg must be configured');
  }

  const targetKg = toKilograms(Number(input.target), input.unit);
  const preferredClass = targetKg <= precisionMaxKg ? 'precision' : 'floor';
  const scale = scales.find((s) => s.class === preferredClass);
  if (!scale) {
    throw new ScaleValidationError(`No scale configured for class ${preferredClass}`);
  }

  return {
    scaleId: scale.id,
    label: scale.label,
    class: scale.class,
    targetKg,
    precisionMaxKg,
    rule: 'targetKg <= precisionMaxKg → precision; else floor (lab training)',
  };
}
