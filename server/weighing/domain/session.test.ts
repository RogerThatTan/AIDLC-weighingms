import { describe, expect, it } from 'vitest';
import {
  createSessionFromRecipe,
  markComponentCompleted,
  progressView,
} from './session.js';
import type { RecipeLineSeed } from './types.js';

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
  {
    id: 'c3',
    order: 3,
    name: 'Yellow',
    code: 'DYE-4471',
    target: 94,
    unit: 'g',
    min: 93.5,
    max: 94.5,
    lot: 'L3',
    container: 'C3',
    tare: 214,
  },
];

describe('STEP 23 — component progression', () => {
  it('starts with first current and rest outstanding', () => {
    const session = createSessionFromRecipe(
      { batchId: 'B-24187', order: 'SO-9931', machine: 'JET-04', shade: 'Teal 4C' },
      'R. Karim',
      lines,
    );
    const p = progressView(session);
    expect(p.current?.id).toBe('c1');
    expect(p.completed).toHaveLength(0);
    expect(p.outstanding.map((c) => c.id)).toEqual(['c2', 'c3']);
  });

  it('confirm advances current; completed stays locked as completed', () => {
    let session = createSessionFromRecipe(
      { batchId: 'B-24187', order: 'SO-9931', machine: 'JET-04', shade: 'Teal 4C' },
      'R. Karim',
      lines,
    );
    session = markComponentCompleted(session, 'c1', 'rec-1');
    let p = progressView(session);
    expect(p.completed.map((c) => c.id)).toEqual(['c1']);
    expect(p.current?.id).toBe('c2');
    expect(p.outstanding.map((c) => c.id)).toEqual(['c3']);

    expect(() => markComponentCompleted(session, 'c1', 'rec-x')).toThrow(/current component/i);

    session = markComponentCompleted(session, 'c2', 'rec-2');
    session = markComponentCompleted(session, 'c3', 'rec-3');
    p = progressView(session);
    expect(p.completed).toHaveLength(3);
    expect(p.current).toBeNull();
    expect(session.completionReady).toBe(true);
    expect(session.status).toBe('active'); // completed only after OrgaTEX write-back
  });
});
