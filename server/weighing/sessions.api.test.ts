import { mkdtemp, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { DummyOrgaTexAdapter } from '../adapters/orgatex/DummyOrgaTexAdapter.js';
import { DummyScaleAdapter } from '../adapters/scale/DummyScaleAdapter.js';
import { ConsumptionStore } from '../storage/consumptionStore.js';
import { JsonSessionStore } from './infra/JsonSessionStore.js';
import { JsonWeighingRecordStore } from './infra/JsonWeighingRecordStore.js';

describe('Weighing sessions API (STEPS 22–25)', () => {
  let tempDir: string;
  let scale: DummyScaleAdapter;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'wms-sess-'));
    scale = new DummyScaleAdapter();
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function app() {
    const cons = new ConsumptionStore(path.join(tempDir, 'c.json'));
    return createApp({
      store: cons,
      adapter: new DummyOrgaTexAdapter(cons),
      scaleAdapter: scale,
      sessionStore: new JsonSessionStore(path.join(tempDir, 'sessions.json')),
      weighingRecordStore: new JsonWeighingRecordStore(path.join(tempDir, 'records.json')),
    });
  }

  async function start(a = app()) {
    const res = await request(a)
      .post('/api/sessions')
      .send({ batchId: 'B-24187', operator: 'R. Karim' })
      .expect(201);
    return { a, sid: res.body.session.sessionId as string, body: res.body };
  }

  it('rejects session start without operator (FR-19)', async () => {
    const res = await request(app())
      .post('/api/sessions')
      .send({ batchId: 'B-24187' })
      .expect(400);
    expect(res.body.error).toBe('OPERATOR_REQUIRED');
  });

  it('starts session with operator and progress view', async () => {
    const { body } = await start();
    expect(body.operator).toBe('R. Karim');
    expect(body.progress.current.code).toBe('DYE-1180');
    expect(body.progress.outstanding.length).toBe(4);
    expect(body.progress.completed).toHaveLength(0);
  });

  it('STEP 25: confirm within_range persists weighingResult + operator; reload restores progress', async () => {
    const { a, sid } = await start();
    await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({
        mode: 'within',
        range: { min: 1234, target: 1240, max: 1246, unit: 'g' },
      })
      .expect(200);

    const confirm = await request(a).post(`/api/sessions/${sid}/confirm`).expect(200);
    expect(confirm.body.record.weighingResult).toBe('within_range');
    expect(confirm.body.record.operator).toBe('R. Karim');
    expect(confirm.body.progress.completed).toHaveLength(1);
    expect(confirm.body.progress.current.code).toBe('DYE-2204');

    // New app instance = reload from JSON snapshot
    const reloadedApp = createApp({
      store: new ConsumptionStore(path.join(tempDir, 'c2.json')),
      adapter: new DummyOrgaTexAdapter(new ConsumptionStore(path.join(tempDir, 'c2.json'))),
      scaleAdapter: new DummyScaleAdapter(),
      sessionStore: new JsonSessionStore(path.join(tempDir, 'sessions.json')),
      weighingRecordStore: new JsonWeighingRecordStore(path.join(tempDir, 'records.json')),
    });
    const loaded = await request(reloadedApp).get(`/api/sessions/${sid}`).expect(200);
    expect(loaded.body.operator).toBe('R. Karim');
    expect(loaded.body.progress.completed).toHaveLength(1);
    expect(loaded.body.progress.current.code).toBe('DYE-2204');
    expect(loaded.body.records).toHaveLength(1);
    expect(loaded.body.records[0].weighingResult).toBe('within_range');
  });

  it('rejects confirm when overweight; Option B flags; no progression', async () => {
    const { a, sid } = await start();
    await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
    await request(a)
      .post('/api/scales/precision/simulator')
      .send({
        mode: 'over',
        range: { min: 1234, target: 1240, max: 1246, unit: 'g' },
      })
      .expect(200);

    const ev = await request(a).get(`/api/sessions/${sid}/evaluation`).expect(200);
    expect(ev.body.evaluation.resultState).toBe('overweight');
    expect(ev.body.evaluation.confirmEnabled).toBe(false);
    expect(ev.body.evaluation.compensationEnabled).toBe(false);
    expect(ev.body.evaluation.messages.join(' ')).toMatch(/DISABLED/i);

    const confirm = await request(a).post(`/api/sessions/${sid}/confirm`).expect(409);
    expect(confirm.body.error).toBe('CONFIRM_REJECTED');

    const snap = await request(a).get(`/api/sessions/${sid}`).expect(200);
    expect(snap.body.progress.completed).toHaveLength(0);
    expect(snap.body.progress.current.code).toBe('DYE-1180');
  });

  it('TareGuard: tare blocked when net not near zero', async () => {
    const { a, sid } = await start();
    await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
    await request(a)
      .post('/api/scales/precision/simulator')
      .send({
        mode: 'within',
        range: { min: 1234, target: 1240, max: 1246, unit: 'g' },
      })
      .expect(200);

    const tare = await request(a).post(`/api/sessions/${sid}/tare`).expect(409);
    expect(tare.body.error).toBe('TARE_BLOCKED_NOT_EMPTY');
    expect(tare.body.message).toMatch(/near zero/i);
  });

  it('quit leaves component unconfirmed (no record, no advance)', async () => {
    const { a, sid } = await start();
    await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
    await request(a)
      .post('/api/scales/precision/simulator')
      .send({
        mode: 'over',
        range: { min: 1234, target: 1240, max: 1246, unit: 'g' },
      })
      .expect(200);

    await request(a).post(`/api/sessions/${sid}/quit-attempt`).expect(200);
    const snap = await request(a).get(`/api/sessions/${sid}`).expect(200);
    expect(snap.body.progress.completed).toHaveLength(0);
    expect(snap.body.progress.current.code).toBe('DYE-1180');
    expect(snap.body.records).toHaveLength(0);
  });

  it('Yellow RGB evaluation table via domain band after advancing', async () => {
    const { a, sid } = await start();
    // Complete Blue then Red quickly with within sims
    for (const range of [
      { min: 1234, target: 1240, max: 1246, unit: 'g' },
      { min: 384, target: 386, max: 388, unit: 'g' },
    ]) {
      await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
      const sel = await request(a).get(`/api/sessions/${sid}/evaluation`);
      const scaleId = sel.body.evaluation.scaleId;
      await request(a)
        .post(`/api/scales/${scaleId}/simulator`)
        .send({ mode: 'within', range })
        .expect(200);
      await request(a).post(`/api/sessions/${sid}/confirm`).expect(200);
    }

    await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
    const yellowBand = { min: 93.5, target: 94, max: 94.5, unit: 'g' as const };

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'below', range: yellowBand })
      .expect(200);
    let ev = await request(a).get(`/api/sessions/${sid}/evaluation`).expect(200);
    expect(ev.body.evaluation.resultState).toBe('underweight');
    expect(ev.body.evaluation.confirmEnabled).toBe(false);

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'within', range: yellowBand })
      .expect(200);
    ev = await request(a).get(`/api/sessions/${sid}/evaluation`).expect(200);
    expect(ev.body.evaluation.resultState).toBe('within_range');
    expect(ev.body.evaluation.confirmEnabled).toBe(true);

    await request(a)
      .post('/api/scales/precision/simulator')
      .send({ mode: 'over', range: yellowBand })
      .expect(200);
    ev = await request(a).get(`/api/sessions/${sid}/evaluation`).expect(200);
    expect(ev.body.evaluation.resultState).toBe('overweight');
    expect(ev.body.evaluation.confirmEnabled).toBe(false);
  });
});
