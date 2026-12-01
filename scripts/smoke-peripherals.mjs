import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createApp } from '../server/app.ts';
import { DummyScannerAdapter } from '../server/adapters/scanner/DummyScannerAdapter.ts';
import { DummyPrinterAdapter } from '../server/adapters/printer/DummyPrinterAdapter.ts';
import { TicketStore } from '../server/storage/ticketStore.ts';
import path from 'node:path';
import os from 'node:os';

const tmp = path.join(os.tmpdir(), `tickets-smoke-${Date.now()}.json`);
const scanner = new DummyScannerAdapter();
const printer = new DummyPrinterAdapter(new TicketStore(tmp));
const app = createApp({ scannerAdapter: scanner, printerAdapter: printer });
const server = createServer(app);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

async function j(p, init) {
  const res = await fetch(base + p, init);
  return { status: res.status, body: await res.json() };
}

const fixture = JSON.parse(await readFile(new URL('../data/ticket-fixture.json', import.meta.url)));

console.log('material ok', await j('/api/scanner/verify', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ kind: 'material', expectedCode: 'DYE-4471', scannedCode: 'DYE-4471' }),
}));
console.log('material mismatch', await j('/api/scanner/verify', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ kind: 'material', expectedCode: 'DYE-4471', scannedCode: 'WRONG' }),
}));
console.log('batch ok', await j('/api/scanner/verify', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ kind: 'batch', expectedCode: 'B-24187', scannedCode: 'B-24187' }),
}));
console.log('ticket', await j('/api/tickets', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify(fixture),
}));
console.log('ticket bad', await j('/api/tickets', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ batchId: 'X' }),
}));
await j('/api/printer/training-status', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ status: 'UNAVAILABLE' }),
});
console.log('printer down', await j('/api/tickets', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify(fixture),
}));
await j('/api/scanner/training-status', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ status: 'FAULT' }),
});
console.log('scanner down', await j('/api/scanner/verify', {
  method: 'POST', headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ kind: 'batch', expectedCode: 'B-24187', scannedCode: 'B-24187' }),
}));
console.log('scanner status', await j('/api/scanner/status'));
console.log('printer status', await j('/api/printer/status'));
server.close();
