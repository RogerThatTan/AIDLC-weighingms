import { mkdtemp, rm, readFile } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { DummyOrgaTexAdapter } from '../adapters/orgatex/DummyOrgaTexAdapter.js';
import { DummyScaleAdapter } from '../adapters/scale/DummyScaleAdapter.js';
import { DummyPrinterAdapter } from '../adapters/printer/DummyPrinterAdapter.js';
import { ConsumptionStore } from '../storage/consumptionStore.js';
import { TicketStore } from '../storage/ticketStore.js';
import { JsonSessionStore } from './infra/JsonSessionStore.js';
import { JsonWeighingRecordStore } from './infra/JsonWeighingRecordStore.js';

const rangesB24187 = [
  { min: 1234, target: 1240, max: 1246, unit: 'g' as const },
  { min: 384, target: 386, max: 388, unit: 'g' as const },
  { min: 93.5, target: 94, max: 94.5, unit: 'g' as const },
  { min: 23.88, target: 24, max: 24.12, unit: 'kg' as const },
  { min: 9.552, target: 9.6, max: 9.648, unit: 'kg' as const },
];

describe('Bolt 005 — complete / write-back / print (STEPS 26–27)', () => {
  let tempDir: string;
  let scale: DummyScaleAdapter;
  let printer: DummyPrinterAdapter;
  let consPath: string;
  let ticketsPath: string;
  let sessionsPath: string;
  let recordsPath: string;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'wms-005-'));
    scale = new DummyScaleAdapter();
    consPath = path.join(tempDir, 'c.json');
    ticketsPath = path.join(tempDir, 't.json');
    sessionsPath = path.join(tempDir, 'sessions.json');
    recordsPath = path.join(tempDir, 'records.json');
    printer = new DummyPrinterAdapter(new TicketStore(ticketsPath));
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function app(opts?: { forceWritebackFailure?: boolean }) {
    const cons = new ConsumptionStore(consPath);
    return createApp({
      store: cons,
      adapter: new DummyOrgaTexAdapter(cons, {
        forceWritebackFailure: opts?.forceWritebackFailure,
      }),
      scaleAdapter: scale,
      printerAdapter: printer,
      ticketStore: new TicketStore(ticketsPath),
      sessionStore: new JsonSessionStore(sessionsPath),
      weighingRecordStore: new JsonWeighingRecordStore(recordsPath),
    });
  }

  async function start(a = app(), batchId = 'B-24187') {
    const res = await request(a)
      .post('/api/sessions')
      .send({ batchId, operator: 'R. Karim' })
      .expect(201);
    return { a, sid: res.body.session.sessionId as string };
  }

  async function confirmAll(a: ReturnType<typeof app>, sid: string, ranges = rangesB24187) {
    for (const range of ranges) {
      await request(a).post(`/api/sessions/${sid}/select-scale`).expect(200);
      const ev = await request(a).get(`/api/sessions/${sid}/evaluation`).expect(200);
      const scaleId = ev.body.evaluation.scaleId as string;
      await request(a)
        .post(`/api/scales/${scaleId}/simulator`)
        .send({ mode: 'within', range })
        .expect(200);
      await request(a).post(`/api/sessions/${sid}/confirm`).expect(200);
    }
  }

  it('blocks complete while components outstanding (FR-16)', async () => {
    const { a, sid } = await start();
    const res = await request(a).post(`/api/sessions/${sid}/complete`).expect(409);
    expect(res.body.error).toBe('BATCH_INCOMPLETE');
  });

  it('STEP 26: 5/5 complete posts consumption once; summary + CONFIRMED; reload survives', async () => {
    const { a, sid } = await start();
    await confirmAll(a, sid);

    const complete = await request(a).post(`/api/sessions/${sid}/complete`).expect(200);
    expect(complete.body.writeBackStatus).toBe('succeeded');
    expect(complete.body.orgatexConfirmed).toBe(true);
    expect(complete.body.message).toMatch(/Written to OrgaTEX CONFIRMED/i);
    expect(complete.body.summary.lines).toHaveLength(5);
    expect(complete.body.summary.lines[0]).toMatchObject({
      target: expect.any(Number),
      actual: expect.any(Number),
      weighingResult: 'within_range',
    });
    expect(complete.body.session.status).toBe('completed');
    const consumptionId = complete.body.consumptionId as string;
    expect(consumptionId).toBeTruthy();

    const again = await request(a).post(`/api/sessions/${sid}/complete`).expect(200);
    expect(again.body.consumptionId).toBe(consumptionId);

    const listed = await request(a).get('/api/batches/B-24187/consumption').expect(200);
    expect(listed.body.records).toHaveLength(1);
    expect(listed.body.records[0].idempotencyKey).toBe(sid);

    const reloaded = createApp({
      store: new ConsumptionStore(consPath),
      adapter: new DummyOrgaTexAdapter(new ConsumptionStore(consPath)),
      scaleAdapter: new DummyScaleAdapter(),
      printerAdapter: new DummyPrinterAdapter(new TicketStore(ticketsPath)),
      ticketStore: new TicketStore(ticketsPath),
      sessionStore: new JsonSessionStore(sessionsPath),
      weighingRecordStore: new JsonWeighingRecordStore(recordsPath),
    });
    const snap = await request(reloaded).get(`/api/sessions/${sid}`).expect(200);
    expect(snap.body.orgatexConfirmed).toBe(true);
    expect(snap.body.summary.lines).toHaveLength(5);
    expect(snap.body.writeBackStatus).toBe('succeeded');

    const summary = await request(reloaded).get(`/api/sessions/${sid}/summary`).expect(200);
    expect(summary.body.orgatexConfirmed).toBe(true);
    expect(summary.body.summary.lines).toHaveLength(5);
  });

  it('print blocked until write-back succeeded; then prints ticket (STEP 27 / FR-18)', async () => {
    const { a, sid } = await start();
    await confirmAll(a, sid);

    const blocked = await request(a).post(`/api/sessions/${sid}/print`).expect(409);
    expect(blocked.body.error).toBe('WRITEBACK_REQUIRED');

    await request(a).post(`/api/sessions/${sid}/complete`).expect(200);

    const printed = await request(a).post(`/api/sessions/${sid}/print`).expect(200);
    expect(printed.body.printStatus).toBe('succeeded');
    expect(printed.body.ticketId).toBeTruthy();
    expect(printed.body.preview.lines?.length || printed.body.preview.title).toBeTruthy();

    const again = await request(a).post(`/api/sessions/${sid}/print`).expect(200);
    expect(again.body.ticketId).toBe(printed.body.ticketId);

    const onDisk = JSON.parse(await readFile(ticketsPath, 'utf8')) as { tickets: unknown[] };
    expect(onDisk.tickets).toHaveLength(1);
  });

  it('write-back failure: no print; retry succeeds without duplicate (FR-20 / ADR-002)', async () => {
    const failing = app({ forceWritebackFailure: true });
    const startRes = await request(failing)
      .post('/api/sessions')
      .send({ batchId: 'B-24187', operator: 'R. Karim' })
      .expect(201);
    const sid = startRes.body.session.sessionId as string;
    await confirmAll(failing, sid);

    const fail = await request(failing).post(`/api/sessions/${sid}/complete`).expect(503);
    expect(fail.body.error).toBe('WRITEBACK_FAILED');

    const snap = await request(failing).get(`/api/sessions/${sid}`).expect(200);
    expect(snap.body.writeBackStatus).toBe('failed');
    expect(snap.body.orgatexConfirmed).toBe(false);
    expect(snap.body.session.status).toBe('active');

    const printBlocked = await request(failing).post(`/api/sessions/${sid}/print`).expect(409);
    expect(printBlocked.body.error).toBe('WRITEBACK_REQUIRED');

    // Recover with non-failing adapter on same stores
    const okApp = app({ forceWritebackFailure: false });
    const retry = await request(okApp).post(`/api/sessions/${sid}/writeback`).expect(200);
    expect(retry.body.orgatexConfirmed).toBe(true);
    expect(retry.body.writeBackStatus).toBe('succeeded');

    const listed = await request(okApp).get('/api/batches/B-24187/consumption').expect(200);
    expect(listed.body.records).toHaveLength(1);

    await request(okApp).post(`/api/sessions/${sid}/writeback`).expect(200);
    const listed2 = await request(okApp).get('/api/batches/B-24187/consumption').expect(200);
    expect(listed2.body.records).toHaveLength(1);
  });

  it('print failure after successful write-back retries print only (ADR-001)', async () => {
    const { a, sid } = await start();
    await confirmAll(a, sid);
    await request(a).post(`/api/sessions/${sid}/complete`).expect(200);

    await printer.setTrainingStatus('FAULT');
    const failPrint = await request(a).post(`/api/sessions/${sid}/print`).expect(503);
    expect(failPrint.body.error).toBe('PRINT_FAILED');

    const mid = await request(a).get(`/api/sessions/${sid}`).expect(200);
    expect(mid.body.writeBackStatus).toBe('succeeded');
    expect(mid.body.orgatexConfirmed).toBe(true);
    expect(mid.body.printStatus).toBe('failed');

    const cons = await request(a).get('/api/batches/B-24187/consumption').expect(200);
    expect(cons.body.records).toHaveLength(1);

    await printer.setTrainingStatus('READY');
    const okPrint = await request(a).post(`/api/sessions/${sid}/print`).expect(200);
    expect(okPrint.body.printStatus).toBe('succeeded');
    expect(okPrint.body.ticketId).toBeTruthy();

    const cons2 = await request(a).get('/api/batches/B-24187/consumption').expect(200);
    expect(cons2.body.records).toHaveLength(1);
  });
});
