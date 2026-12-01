import { describe, expect, it, beforeEach } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { DummyScannerAdapter } from './adapters/scanner/DummyScannerAdapter.js';
import { DummyPrinterAdapter } from './adapters/printer/DummyPrinterAdapter.js';
import { TicketStore } from './storage/ticketStore.js';
import path from 'node:path';
import os from 'node:os';

describe('Dummy Scanner APIs', () => {
  let scanner: DummyScannerAdapter;

  beforeEach(() => {
    scanner = new DummyScannerAdapter();
  });

  function app() {
    const ticketsPath = path.join(os.tmpdir(), `scan-tickets-${Date.now()}-${Math.random()}.json`);
    return createApp({
      scannerAdapter: scanner,
      printerAdapter: new DummyPrinterAdapter(new TicketStore(ticketsPath)),
    });
  }

  it('verifies material match for DYE-4471 (FR-04)', async () => {
    const res = await request(app())
      .post('/api/scanner/verify')
      .send({ kind: 'material', expectedCode: 'DYE-4471', scannedCode: 'DYE-4471' })
      .expect(200);
    expect(res.body).toMatchObject({ ok: true, kind: 'material', matched: true });
  });

  it('rejects material mismatch without silent success', async () => {
    const res = await request(app())
      .post('/api/scanner/verify')
      .send({ kind: 'material', expectedCode: 'DYE-4471', scannedCode: 'DYE-9999' })
      .expect(409);
    expect(res.body.error).toBe('SCANNER_MISMATCH');
  });

  it('verifies batch-code scan (FR-02)', async () => {
    const res = await request(app())
      .post('/api/scanner/verify')
      .send({ kind: 'batch', expectedCode: 'B-24187', scannedCode: 'B-24187' })
      .expect(200);
    expect(res.body).toMatchObject({ ok: true, kind: 'batch', matched: true });
  });

  it('rejects batch mismatch', async () => {
    const res = await request(app())
      .post('/api/scanner/verify')
      .send({ kind: 'batch', expectedCode: 'B-24187', scannedCode: 'B-00000' })
      .expect(409);
    expect(res.body.error).toBe('SCANNER_MISMATCH');
  });

  it('returns 400 for invalid verify payload', async () => {
    await request(app())
      .post('/api/scanner/verify')
      .send({ kind: 'material', expectedCode: 'DYE-4471' })
      .expect(400);
  });

  it('FR-20: training-status UNAVAILABLE/FAULT → verify 503; status reflects', async () => {
    const a = app();
    await request(a)
      .post('/api/scanner/training-status')
      .send({ status: 'UNAVAILABLE' })
      .expect(200);

    const status = await request(a).get('/api/scanner/status').expect(200);
    expect(status.body.scanner.status).toBe('UNAVAILABLE');

    const verify = await request(a)
      .post('/api/scanner/verify')
      .send({ kind: 'material', expectedCode: 'DYE-4471', scannedCode: 'DYE-4471' })
      .expect(503);
    expect(verify.body.error).toBe('SCANNER_UNAVAILABLE');

    await request(a)
      .post('/api/scanner/training-status')
      .send({ status: 'FAULT' })
      .expect(200);
    const faultStatus = await request(a).get('/api/scanner/status').expect(200);
    expect(faultStatus.body.scanner.status).toBe('FAULT');
    await request(a)
      .post('/api/scanner/verify')
      .send({ kind: 'batch', expectedCode: 'B-24187', scannedCode: 'B-24187' })
      .expect(503);
  });
});
