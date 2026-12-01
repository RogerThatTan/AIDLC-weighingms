import { readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { describe, expect, it } from 'vitest';
import { selectScale, toKilograms } from './selectScale.js';
import type { ScaleConfigFile, ScaleInfo } from '../adapters/scale/types.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const committedConfig = JSON.parse(
  readFileSync(path.join(root, 'data', 'scale-config.json'), 'utf8'),
) as ScaleConfigFile;

const scales: ScaleInfo[] = committedConfig.scales;

describe('selectScale / toKilograms', () => {
  it('reads precisionMaxKg from data/scale-config.json (not a hard-coded 3 in the rule caller)', () => {
    expect(committedConfig.precisionMaxKg).toBeTypeOf('number');
    expect(committedConfig.precisionMaxKg).toBe(3);
    // Rule function takes threshold as argument — no literal dependency on 3 inside call site.
    const atBoundary = selectScale({ target: committedConfig.precisionMaxKg, unit: 'kg' }, committedConfig.precisionMaxKg, scales);
    expect(atBoundary.class).toBe('precision');
  });

  it('normalises grams to kg (94 g → 0.094 kg → precision)', () => {
    expect(toKilograms(94, 'g')).toBeCloseTo(0.094, 6);
    const result = selectScale({ target: 94, unit: 'g' }, committedConfig.precisionMaxKg, scales);
    expect(result).toMatchObject({ scaleId: 'precision', class: 'precision', targetKg: 0.094 });
  });

  it('normalises 3000 g to exactly 3 kg → precision at boundary', () => {
    expect(toKilograms(3000, 'g')).toBeCloseTo(3, 6);
    const result = selectScale({ target: 3000, unit: 'g' }, committedConfig.precisionMaxKg, scales);
    expect(result.class).toBe('precision');
    expect(result.scaleId).toBe('precision');
  });

  it('boundary 2.999 kg → precision', () => {
    const result = selectScale({ target: 2.999, unit: 'kg' }, committedConfig.precisionMaxKg, scales);
    expect(result.class).toBe('precision');
  });

  it('boundary exactly 3.000 kg → precision (lab rule)', () => {
    const result = selectScale({ target: 3.0, unit: 'kg' }, committedConfig.precisionMaxKg, scales);
    expect(result.class).toBe('precision');
  });

  it('boundary 3.001 kg → floor', () => {
    const result = selectScale({ target: 3.001, unit: 'kg' }, committedConfig.precisionMaxKg, scales);
    expect(result.class).toBe('floor');
    expect(result.scaleId).toBe('floor');
  });

  it('24 kg auxiliary → floor', () => {
    const result = selectScale({ target: 24, unit: 'kg' }, committedConfig.precisionMaxKg, scales);
    expect(result.class).toBe('floor');
  });

  it('uses overridden precisionMaxKg from config argument (proves not hard-coded)', () => {
    const withFive = selectScale({ target: 4, unit: 'kg' }, 5, scales);
    expect(withFive.class).toBe('precision');
    const withThree = selectScale({ target: 4, unit: 'kg' }, 3, scales);
    expect(withThree.class).toBe('floor');
  });
});
