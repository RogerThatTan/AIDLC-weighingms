import { mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import request from 'supertest';
import { createApp } from './app.js';
import { DummyScannerAdapter } from './adapters/scanner/DummyScannerAdapter.js';
import { DummyPrinterAdapter } from './adapters/printer/DummyPrinterAdapter.js';
import { TicketStore } from './storage/ticketStore.js';
import type { TicketPayload } from './adapters/printer/types.js';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const fixturePath = path.join(root, 'data', 'ticket-fixture.json');

describe('Dummy Printer / tickets APIs', () => {
  let tempDir: string;
  let ticketsPath: string;
  let printer: DummyPrinterAdapter;
  let fixture: TicketPayload;

  beforeEach(async () => {
    tempDir = await mkdtemp(path.join(os.tmpdir(), 'weighingms-tickets-'));
    ticketsPath = path.join(tempDir, 'tickets.json');
    printer = new DummyPrinterAdapter(new TicketStore(ticketsPath));
    fixture = JSON.parse(await readFile(fixturePath, 'utf8')) as TicketPayload;
  });

  afterEach(async () => {
    await rm(tempDir, { recursive: true, force: true });
  });

  function app() {
    return createApp({
      scannerAdapter: new DummyScannerAdapter(),
      printerAdapter: printer,
      ticketStore: new TicketStore(ticketsPath),
    });
  }

  it('POST /api/tickets prints fixture and returns id, printStatus, preview', async () => {
    const res = await request(app()).post('/api/tickets').send(fixture).expect(200);
    expect(res.body.ok).toBe(true);
    expect(res.body.ticketId).toBeTruthy();
    expect(res.body.printStatus).toBe('printed');
    expect(res.body.preview).toEqual(
      expect.objectContaining({
        title: expect.stringContaining('WEIGHING TICKET'),
        barcode: 'B-24187',
        lines: expect.any(Array),
      }),
    );
    expect(res.body.preview.lines.join('\n')).toMatch(/B-24187/);
    expect(res.body.preview.lines.join('\n')).toMatch(/SO-9931/);
    expect(res.body.ticket.payload.components).toHaveLength(5);

    const onDisk = JSON.parse(await readFile(ticketsPath, 'utf8')) as { tickets: unknown[] };
    expect(onDisk.tickets).toHaveLength(1);

    const listed = await request(app()).get('/api/tickets').expect(200);
    expect(listed.body.tickets).toHaveLength(1);
  });

  it('POST /api/tickets returns 400 for incomplete payload', async () => {
    const res = await request(app())
      .post('/api/tickets')
      .send({ batchId: 'B-24187', order: 'SO-9931' })
      .expect(400);
    expect(res.body.error).toBe('TICKET_VALIDATION');
  });

  it('POST /api/tickets returns 400 when components missing', async () => {
    const { components: _c, ...rest } = fixture;
    const res = await request(app()).post('/api/tickets').send(rest).expect(400);
    expect(res.body.message).toMatch(/components/i);
  });

  it('FR-20: printer training-status UNAVAILABLE → print 503; status reflects', async () => {
    const a = app();
    await request(a)
      .post('/api/printer/training-status')
      .send({ status: 'UNAVAILABLE' })
      .expect(200);

    const status = await request(a).get('/api/printer/status').expect(200);
    expect(status.body.printer.status).toBe('UNAVAILABLE');

    const print = await request(a).post('/api/tickets').send(fixture).expect(503);
    expect(print.body.error).toBe('PRINTER_UNAVAILABLE');
  });

  it('FR-20: printer FAULT → print 503', async () => {
    const a = app();
    await request(a)
      .post('/api/printer/training-status')
      .send({ status: 'FAULT' })
      .expect(200);
    await request(a).post('/api/tickets').send(fixture).expect(503);
  });
});

describe('Peripheral isolation from weighing domain', () => {
  it('scanner/printer modules do not import OrgaTEX, scale, or weighing paths', async () => {
    const { readdir, readFile: rf } = await import('node:fs/promises');
    const dirs = [
      path.join(root, 'server', 'adapters', 'scanner'),
      path.join(root, 'server', 'adapters', 'printer'),
      path.join(root, 'server', 'routes', 'scanner.ts'),
      path.join(root, 'server', 'routes', 'tickets.ts'),
      path.join(root, 'server', 'storage', 'ticketStore.ts'),
    ];

    const files: string[] = [];
    for (const entry of dirs) {
      const st = await import('node:fs/promises').then((fs) => fs.stat(entry));
      if (st.isDirectory()) {
        const names = await readdir(entry);
        for (const n of names) files.push(path.join(entry, n));
      } else {
        files.push(entry);
      }
    }

    const forbiddenImports = [
      /from\s+['"][^'"]*adapters\/orgatex/,
      /from\s+['"][^'"]*DummyOrgaTex/,
      /from\s+['"][^'"]*adapters\/scale/,
      /from\s+['"][^'"]*consumptionStore/,
      /from\s+['"][^'"]*004-weighing/,
    ];

    for (const file of files) {
      if (!file.endsWith('.ts')) continue;
      const src = await rf(file, 'utf8');
      const importLines = src
        .split(/\r?\n/)
        .filter((line) => /^\s*import\b/.test(line))
        .join('\n');
      for (const pattern of forbiddenImports) {
        expect(importLines, `${file} import matches ${pattern}`).not.toMatch(pattern);
      }
    }
  });
});
