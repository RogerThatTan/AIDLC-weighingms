import { describe, expect, it } from 'vitest';
import { createSessionFromRecipe, markComponentCompleted } from './session.js';
import { buildBatchSummary } from './summary.js';
import type { RecipeLineSeed, WeighingRecord } from './types.js';

const lines: RecipeLineSeed[] = [
  {
    id: 'c1',
    order: 1,
    name: 'Blue',
    code: 'DYE-1180',
    target: 1240,
    unit: 'g',
    min: 1234,
    max: 1246,
    lot: 'L1',
    container: 'C1',
    tare: 214,
  },
  {
    id: 'c2',
    order: 2,
    name: 'Red',
    code: 'DYE-2204',
    target: 386,
    unit: 'g',
    min: 384,
    max: 388,
    lot: 'L2',
    container: 'C2',
    tare: 214,
  },
];

describe('FR-21 summary builder', () => {
  it('builds required/actual/final status from session records', () => {
    let session = createSessionFromRecipe(
      { batchId: 'B-24187', order: 'SO-9931', machine: 'JET-04', shade: 'Teal 4C' },
      'R. Karim',
      lines,
    );
    session = markComponentCompleted(session, 'c1', 'r1');
    session = markComponentCompleted(session, 'c2', 'r2');

    const records: WeighingRecord[] = [
      {
        id: 'r1',
        sessionId: session.sessionId,
        batchId: 'B-24187',
        componentId: 'c1',
        code: 'DYE-1180',
        name: 'Blue',
        actualWeight: 1241,
        unit: 'g',
        weighingResult: 'within_range',
        operator: 'R. Karim',
        lot: 'L1',
        container: 'C1',
        tare: 214,
        scaleId: 'precision',
        target: 1240,
        min: 1234,
        max: 1246,
        timestamp: '2026-10-29T00:00:00Z',
      },
      {
        id: 'r2',
        sessionId: session.sessionId,
        batchId: 'B-24187',
        componentId: 'c2',
        code: 'DYE-2204',
        name: 'Red',
        actualWeight: 385.5,
        unit: 'g',
        weighingResult: 'within_range',
        operator: 'R. Karim',
        lot: 'L2',
        container: 'C2',
        tare: 214,
        scaleId: 'precision',
        target: 386,
        min: 384,
        max: 388,
        timestamp: '2026-10-29T00:01:00Z',
      },
    ];

    const summary = buildBatchSummary(session, records);
    expect(summary.lines).toHaveLength(2);
    expect(summary.lines[0]).toMatchObject({
      code: 'DYE-1180',
      target: 1240,
      actual: 1241,
      weighingResult: 'within_range',
    });
    expect(summary.operator).toBe('R. Karim');
  });

  it('rejects summary when components incomplete', () => {
    const session = createSessionFromRecipe(
      { batchId: 'B-24187', order: 'SO-9931', machine: 'JET-04', shade: 'Teal 4C' },
      'R. Karim',
      lines,
    );
    expect(() => buildBatchSummary(session, [])).toThrow(/SUMMARY_NOT_READY|Summary/);
  });
});
