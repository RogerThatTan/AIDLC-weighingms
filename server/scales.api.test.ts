import { mkdtemp, readFile, writeFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { DummyScaleAdapter } from './adapters/scale/DummyScaleAdapter.js';
import type { ScaleConfigFile } from './adapters/scale/types.js';
import { toKilograms } from './services/selectScale.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const committedConfigPath = path.join(root, 'data', 'scale-config.json');

const PRECISION_RANGE = { min: 93.5, target: 94, max: 94.5, unit: 'g' as const };
const FLOOR_RANGE = { min: 23.88, target: 24, max: 24.12, unit: 'kg' as const };

function readingInRange(
  net: number,
  unit: 'g' | 'kg',
  range: { min: number; target: number; max: number; unit: 'g' | 'kg' },
  region: 'below' | 'within' | 'over',
): boolean {
  const valueKg = toKilograms(net, unit);
  const minKg = toKilograms(range.min, range.unit);
  const maxKg = toKilograms(range.max, range.unit);
  if (region === 'below') return valueKg < minKg;
  if (region === 'within') return valueKg >= minKg && valueKg <= maxKg;
  return valueKg > maxKg;
}

describe('Dummy Scale APIs', () => {
  let tempDir: string;
  let adapter: DummyScaleAdapter;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'weighingms-scale-'));
    adapter = new DummyScaleAdapter({ configPath: committedConfigPath });
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function app() {
    return createApp({ scaleAdapter: adapter });
  }

  it('GET /api/scales lists precision and floor with status and precisionMaxKg from config file', async () => {
    const file = JSON.parse(await readFile(committedConfigPath, 'utf8')) as ScaleConfigFile;
    const res = await request(app()).get('/api/scales').expect(200);
    expect(res.body.precisionMaxKg).toBe(file.precisionMaxKg);
    const ids = res.body.scales.map((s: { id: string }) => s.id);
    expect(ids).toEqual(expect.arrayContaining(['precision', 'floor']));
    for (const s of res.body.scales) {
      expect(s.status).toBe('READY');
      expect(s.displayUnit).toMatch(/^(g|kg)$/);
    }
  });

  it('GET /api/scales/:id/status returns readiness', async () => {
    const res = await request(app()).get('/api/scales/precision/status').expect(200);
    expect(res.body.scale).toMatchObject({ id: 'precision', status: 'READY', displayUnit: 'g' });
  });

  it('POST /api/scales/select applies boundaries and g→kg normalisation', async () => {
    const cases = [
      { target: 2.999, unit: 'kg', expectId: 'precision' },
      { target: 3.0, unit: 'kg', expectId: 'precision' },
      { target: 3.001, unit: 'kg', expectId: 'floor' },
      { target: 94, unit: 'g', expectId: 'precision' },
      { target: 3000, unit: 'g', expectId: 'precision' },
      { target: 24, unit: 'kg', expectId: 'floor' },
    ] as const;

    for (const c of cases) {
      const res = await request(app())
        .post('/api/scales/select')
        .send({ target: c.target, unit: c.unit })
        .expect(200);
      expect(res.body.selection.scaleId, `${c.target}${c.unit}`).toBe(c.expectId);
      expect(res.body.selection.precisionMaxKg).toBe(3);
    }
  });

  it('precisionMaxKg comes from scale-config.json (override file changes selection)', async () => {
    const base = JSON.parse(await readFile(committedConfigPath, 'utf8')) as ScaleConfigFile;
    const altPath = path.join(tempDir, 'scale-config.json');
    await writeFile(
      altPath,
      JSON.stringify({ ...base, precisionMaxKg: 5 }, null, 2),
      'utf8',
    );
    const altApp = createApp({
      scaleAdapter: new DummyScaleAdapter({ configPath: altPath }),
    });

    const listed = await request(altApp).get('/api/scales').expect(200);
    expect(listed.body.precisionMaxKg).toBe(5);

    const sel = await request(altApp)
      .post('/api/scales/select')
      .send({ target: 4, unit: 'kg' })
      .expect(200);
    expect(sel.body.selection.scaleId).toBe('precision');
    expect(sel.body.selection.precisionMaxKg).toBe(5);
  });

  it('GET weight payload states unit explicitly per scale', async () => {
    const p = await request(app()).get('/api/scales/precision/weight').expect(200);
    expect(p.body.weight).toEqual(
      expect.objectContaining({
        scaleId: 'precision',
        unit: 'g',
        net: expect.any(Number),
      }),
    );

    const f = await request(app()).get('/api/scales/floor/weight').expect(200);
    expect(f.body.weight).toEqual(
      expect.objectContaining({
        scaleId: 'floor',
        unit: 'kg',
        net: expect.any(Number),
      }),
    );
  });

  it('POST tare resets net path', async () => {
    await request(app())
      .post('/api/scales/precision/simulator')
      .send({ mode: 'within', range: PRECISION_RANGE })
      .expect(200);
    const before = await request(app()).get('/api/scales/precision/weight').expect(200);
    expect(before.body.weight.net).toBeGreaterThan(0);

    await request(app()).post('/api/scales/precision/tare').expect(200);
    const after = await request(app()).get('/api/scales/precision/weight').expect(200);
    expect(after.body.weight.net).toBe(0);
    expect(after.body.weight.unit).toBe('g');
  });

  it('simulator below/within/over + gradual rise on precision scale', async () => {
    const a = app();

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'below', range: PRECISION_RANGE })
      .expect(200);
    let w = await request(a).get('/api/scales/precision/weight').expect(200);
    expect(w.body.weight.unit).toBe('g');
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, PRECISION_RANGE, 'below')).toBe(true);

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'within', range: PRECISION_RANGE })
      .expect(200);
    w = await request(a).get('/api/scales/precision/weight').expect(200);
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, PRECISION_RANGE, 'within')).toBe(true);

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'over', range: PRECISION_RANGE })
      .expect(200);
    w = await request(a).get('/api/scales/precision/weight').expect(200);
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, PRECISION_RANGE, 'over')).toBe(true);

    await request(a).post('/api/scales/precision/tare').expect(200);
    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'rise', range: PRECISION_RANGE })
      .expect(200);

    const samples: number[] = [];
    for (let i = 0; i < 6; i++) {
      w = await request(a).get('/api/scales/precision/weight').expect(200);
      samples.push(w.body.weight.net);
    }
    expect(samples[samples.length - 1]).toBeGreaterThan(samples[0]);
    expect(samples[samples.length - 1]).toBeLessThanOrEqual(PRECISION_RANGE.target);

    for (let i = 0; i < 10; i++) {
      w = await request(a).get('/api/scales/precision/weight').expect(200);
    }
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, PRECISION_RANGE, 'within')).toBe(true);
  });

  it('simulator below/within/over + gradual rise on floor scale', async () => {
    const a = app();

    await request(a)
      .post('/api/scales/floor/simulator')
      .send({ mode: 'below', range: FLOOR_RANGE })
      .expect(200);
    let w = await request(a).get('/api/scales/floor/weight').expect(200);
    expect(w.body.weight.unit).toBe('kg');
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, FLOOR_RANGE, 'below')).toBe(true);

    await request(a)
      .post('/api/scales/floor/simulator')
      .send({ mode: 'within', range: FLOOR_RANGE })
      .expect(200);
    w = await request(a).get('/api/scales/floor/weight').expect(200);
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, FLOOR_RANGE, 'within')).toBe(true);

    await request(a)
      .post('/api/scales/floor/simulator')
      .send({ mode: 'over', range: FLOOR_RANGE })
      .expect(200);
    w = await request(a).get('/api/scales/floor/weight').expect(200);
    expect(readingInRange(w.body.weight.net, w.body.weight.unit, FLOOR_RANGE, 'over')).toBe(true);

    await request(a).post('/api/scales/floor/tare').expect(200);
    await request(a)
      .post('/api/scales/floor/simulator')
      .send({ mode: 'rise', range: FLOOR_RANGE })
      .expect(200);

    const samples: number[] = [];
    for (let i = 0; i < 6; i++) {
      w = await request(a).get('/api/scales/floor/weight').expect(200);
      samples.push(w.body.weight.net);
    }
    expect(samples[samples.length - 1]).toBeGreaterThan(samples[0]);
    expect(w.body.weight.unit).toBe('kg');
  });

  it('FR-20: offline/fault scale returns clear error and status reflects it', async () => {
    const a = app();

    const set = await request(a)
      .post('/api/scales/precision/training-status')
      .send({ status: 'UNAVAILABLE' })
      .expect(200);
    expect(set.body.scale.status).toBe('UNAVAILABLE');

    const status = await request(a).get('/api/scales/precision/status').expect(200);
    expect(status.body.scale.status).toBe('UNAVAILABLE');

    const listed = await request(a).get('/api/scales').expect(200);
    const precision = listed.body.scales.find((s: { id: string }) => s.id === 'precision');
    expect(precision.status).toBe('UNAVAILABLE');

    const weight = await request(a).get('/api/scales/precision/weight').expect(503);
    expect(weight.body.error).toBe('SCALE_UNAVAILABLE');
    expect(weight.body.message).toMatch(/UNAVAILABLE/);

    await request(a)
      .post('/api/scales/precision/training-status')
      .send({ status: 'FAULT' })
      .expect(200);
    const faultWeight = await request(a).get('/api/scales/precision/weight').expect(503);
    expect(faultWeight.body.error).toBe('SCALE_UNAVAILABLE');

    // Restore does not affect other scale
    const floorOk = await request(a).get('/api/scales/floor/weight').expect(200);
    expect(floorOk.body.weight.unit).toBe('kg');
  });

  it('unknown scaleId → 404', async () => {
    await request(app()).get('/api/scales/nope/weight').expect(404);
    await request(app()).get('/api/scales/nope/status').expect(404);
  });

  it('global SCALE force-unavailable returns 503 (no silent empty 200)', async () => {
    const forced = createApp({
      scaleAdapter: new DummyScaleAdapter({
        configPath: committedConfigPath,
        forceUnavailable: true,
      }),
    });
    const res = await request(forced).get('/api/scales').expect(503);
    expect(res.body.error).toBe('SCALE_UNAVAILABLE');
  });
});
