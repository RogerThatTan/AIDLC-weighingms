import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { fileURLToPath } from 'node:url';
import { createApp } from './app.js';
import { DummyOrgaTexAdapter } from './adapters/orgatex/DummyOrgaTexAdapter.js';
import { ConsumptionStore } from './storage/consumptionStore.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const seedPath = path.join(root, 'data', 'orgatex-seed.json');

const REQUIRED_QUEUE = ['B-24187', 'B-24188', 'B-24190', 'B-24191'];

const RECIPE_NAMES = [
  'Remazol Brill. Blue RSPL',
  'Remazol Red RB',
  'Remazol Yellow RGB',
  'Sodium Sulphate',
  'Soda Ash',
];

describe('Dummy OrgaTEX batch APIs', () => {
  let tempDir: string;
  let consumptionPath: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'weighingms-orgatex-'));
    consumptionPath = path.join(tempDir, 'consumption.json');
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function buildApp(opts?: { forceUnavailable?: boolean; forceWritebackFailure?: boolean }) {
    const store = new ConsumptionStore(consumptionPath);
    const adapter = new DummyOrgaTexAdapter(store, {
      seedPath,
      forceUnavailable: opts?.forceUnavailable ?? false,
      forceWritebackFailure: opts?.forceWritebackFailure ?? false,
    });
    return createApp({ store, adapter });
  }

  it('GET /api/batches returns seeded queue including required training batches', async () => {
    const res = await request(buildApp()).get('/api/batches').expect(200);
    const ids = res.body.batches.map((b: { id: string }) => b.id);
    for (const id of REQUIRED_QUEUE) {
      expect(ids).toContain(id);
    }
    const sample = res.body.batches.find((b: { id: string }) => b.id === 'B-24187');
    expect(sample).toMatchObject({
      order: 'SO-9931',
      machine: 'JET-04',
      shade: 'Teal 4C',
      status: 'WEIGHING',
      componentCount: 5,
    });
  });

  it('GET /api/batches returns 503 when Dummy OrgaTEX is forced unavailable', async () => {
    const res = await request(buildApp({ forceUnavailable: true }))
      .get('/api/batches')
      .expect(503);
    expect(res.body.error).toBe('ORGATEX_UNAVAILABLE');
  });

  it('GET /api/batches/B-24187 returns batch detail', async () => {
    const res = await request(buildApp()).get('/api/batches/B-24187').expect(200);
    expect(res.body.batch).toMatchObject({
      id: 'B-24187',
      order: 'SO-9931',
      machine: 'JET-04',
      shade: 'Teal 4C',
      recipeId: 'RCP-TEAL-4C',
    });
  });

  it('GET /api/batches/:id/recipe returns five ordered components with required fields', async () => {
    const res = await request(buildApp()).get('/api/batches/B-24187/recipe').expect(200);
    const components = res.body.recipe.components;
    expect(components).toHaveLength(5);
    expect(components.map((c: { name: string }) => c.name)).toEqual(RECIPE_NAMES);
    expect(components.map((c: { order: number }) => c.order)).toEqual([1, 2, 3, 4, 5]);

    for (const c of components) {
      expect(c).toEqual(
        expect.objectContaining({
          code: expect.any(String),
          target: expect.any(Number),
          unit: expect.stringMatching(/^(g|kg)$/),
          tolerance: expect.any(Number),
          lot: expect.any(String),
          container: expect.any(String),
          tare: expect.any(Number),
          order: expect.any(Number),
        }),
      );
    }

    expect(components[0].unit).toBe('g');
    expect(components[3].unit).toBe('kg');
    expect(components[2]).toMatchObject({
      code: 'DYE-4471',
      target: 94,
      unit: 'g',
      tolerance: 0.5,
      min: 93.5,
      max: 94.5,
    });
  });

  it('GET detail/recipe for unknown batch returns 404', async () => {
    await request(buildApp()).get('/api/batches/NO-SUCH-BATCH').expect(404);
    await request(buildApp()).get('/api/batches/NO-SUCH-BATCH/recipe').expect(404);
  });

  it('POST /api/batches/B-24187/consumption persists and is re-readable after reload', async () => {
    const app = buildApp();
    const payload = {
      operator: 'test-op',
      components: [
        {
          componentId: 'DYE-4471-Y',
          code: 'DYE-4471',
          name: 'Remazol Yellow RGB',
          actualWeight: 94.1,
          unit: 'g',
          lot: '2026-0387',
          container: 'C-12',
          tare: 214,
          weighingResult: 'within_range',
        },
      ],
    };

    const post = await request(app)
      .post('/api/batches/B-24187/consumption')
      .send(payload)
      .expect(200);

    expect(post.body.ok).toBe(true);
    expect(post.body.consumption.batchId).toBe('B-24187');
    expect(post.body.consumption.id).toBeTruthy();

    const onDisk = JSON.parse(await readFile(consumptionPath, 'utf8')) as {
      records: unknown[];
    };
    expect(onDisk.records).toHaveLength(1);

    // Fresh store/app simulates process reload from JSON
    const reloaded = createApp({
      store: new ConsumptionStore(consumptionPath),
      adapter: new DummyOrgaTexAdapter(new ConsumptionStore(consumptionPath), { seedPath }),
    });
    const inspect = await request(reloaded)
      .get('/api/batches/B-24187/consumption')
      .expect(200);
    expect(inspect.body.records).toHaveLength(1);
    expect(inspect.body.records[0].components[0].actualWeight).toBe(94.1);
  });

  it('POST consumption fails for training force-failure batch', async () => {
    const res = await request(buildApp())
      .post('/api/batches/B-FAIL-WRITEBACK/consumption')
      .send({
        operator: 'test-op',
        components: [
          {
            componentId: 'DYE-FAIL',
            code: 'DYE-0000',
            actualWeight: 100,
            unit: 'g',
          },
        ],
      })
      .expect(502);
    expect(res.body.error).toBe('ORGATEX_WRITEBACK_FAILED');
  });

  it('POST consumption fails when global force-writeback flag is set', async () => {
    const res = await request(buildApp({ forceWritebackFailure: true }))
      .post('/api/batches/B-24187/consumption')
      .send({
        operator: 'test-op',
        components: [
          {
            componentId: 'DYE-4471-Y',
            code: 'DYE-4471',
            actualWeight: 94,
            unit: 'g',
          },
        ],
      })
      .expect(502);
    expect(res.body.error).toBe('ORGATEX_WRITEBACK_FAILED');
  });
});
