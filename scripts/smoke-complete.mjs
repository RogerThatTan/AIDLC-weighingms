/**
 * Bolt 005 Implement smoke: 5/5 confirm → complete (WB) → print; idempotency; incomplete block.
 * Run: npx tsx scripts/smoke-complete.mjs
 */
import { createServer } from 'node:http';
import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import os from 'node:os';
import { createApp } from '../server/app.ts';
import { DummyOrgaTexAdapter } from '../server/adapters/orgatex/DummyOrgaTexAdapter.ts';
import { DummyScaleAdapter } from '../server/adapters/scale/DummyScaleAdapter.ts';
import { DummyPrinterAdapter } from '../server/adapters/printer/DummyPrinterAdapter.ts';
import { ConsumptionStore } from '../server/storage/consumptionStore.ts';
import { TicketStore } from '../server/storage/ticketStore.ts';
import { JsonSessionStore } from '../server/weighing/infra/JsonSessionStore.ts';
import { JsonWeighingRecordStore } from '../server/weighing/infra/JsonWeighingRecordStore.ts';

const evidenceDir = path.join(process.cwd(), 'evidence');
const tmp = path.join(os.tmpdir(), `wms-005-${Date.now()}`);
const consPath = path.join(tmp, 'c.json');
const cons = new ConsumptionStore(consPath);
const tickets = new TicketStore(path.join(tmp, 't.json'));

const app = createApp({
  store: cons,
  adapter: new DummyOrgaTexAdapter(cons),
  scaleAdapter: new DummyScaleAdapter(),
  printerAdapter: new DummyPrinterAdapter(tickets),
  ticketStore: tickets,
  sessionStore: new JsonSessionStore(path.join(tmp, 'sessions.json')),
  weighingRecordStore: new JsonWeighingRecordStore(path.join(tmp, 'records.json')),
});

const server = createServer(app);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

const ranges = [
  { min: 1234, target: 1240, max: 1246, unit: 'g' },
  { min: 384, target: 386, max: 388, unit: 'g' },
  { min: 93.5, target: 94, max: 94.5, unit: 'g' },
  { min: 23.88, target: 24, max: 24.12, unit: 'kg' },
  { min: 9.552, target: 9.6, max: 9.648, unit: 'kg' },
];

async function j(p, init) {
  const res = await fetch(base + p, init);
  const body = await res.json();
  return { status: res.status, body };
}

await mkdir(evidenceDir, { recursive: true });

const start = await j('/api/sessions', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ batchId: 'B-24187', operator: 'R. Karim' }),
});
const sid = start.body.session.sessionId;

const earlyComplete = await j(`/api/sessions/${sid}/complete`, { method: 'POST' });
console.log('incomplete complete', earlyComplete.status, earlyComplete.body.error);

for (const range of ranges) {
  await j(`/api/sessions/${sid}/select-scale`, { method: 'POST' });
  const ev = await j(`/api/sessions/${sid}/evaluation`);
  const scaleId = ev.body.evaluation.scaleId;
  await j(`/api/scales/${scaleId}/simulator`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'within', range }),
  });
  const conf = await j(`/api/sessions/${sid}/confirm`, { method: 'POST' });
  if (conf.status !== 200) {
    console.error('confirm fail', conf);
    process.exit(1);
  }
  console.log('confirmed', conf.body.record.code);
}

const printBeforeWb = await j(`/api/sessions/${sid}/print`, { method: 'POST' });
console.log('print before WB', printBeforeWb.status, printBeforeWb.body.error);

const complete = await j(`/api/sessions/${sid}/complete`, { method: 'POST' });
console.log(
  'complete',
  complete.status,
  complete.body.writeBackStatus,
  complete.body.message,
  complete.body.consumptionId,
);

await writeFile(
  path.join(evidenceDir, 'STEP-26-request.json'),
  `${JSON.stringify({ method: 'POST', path: `/api/sessions/${sid}/complete` }, null, 2)}\n`,
);
await writeFile(
  path.join(evidenceDir, 'STEP-26-response.json'),
  `${JSON.stringify(complete.body, null, 2)}\n`,
);

const stored = await j('/api/batches/B-24187/consumption');
await writeFile(
  path.join(evidenceDir, 'STEP-26-data.json'),
  `${JSON.stringify(stored.body, null, 2)}\n`,
);

const complete2 = await j(`/api/sessions/${sid}/complete`, { method: 'POST' });
const stored2 = await j('/api/batches/B-24187/consumption');
console.log(
  'idempotent WB',
  complete2.status,
  'records',
  stored.body.records.length,
  '→',
  stored2.body.records.length,
);

const printed = await j(`/api/sessions/${sid}/print`, { method: 'POST' });
console.log('print', printed.status, printed.body.ticketId, printed.body.printStatus);
await writeFile(
  path.join(evidenceDir, 'STEP-27-printer-api.json'),
  `${JSON.stringify(printed.body, null, 2)}\n`,
);
await writeFile(
  path.join(evidenceDir, 'STEP-27-ticket.json'),
  `${JSON.stringify(printed.body.preview, null, 2)}\n`,
);

const printed2 = await j(`/api/sessions/${sid}/print`, { method: 'POST' });
console.log('print idempotent same ticketId', printed2.body.ticketId === printed.body.ticketId);

const summary = await j(`/api/sessions/${sid}/summary`);
console.log('summary lines', summary.body.summary.lines.length, summary.body.orgatexConfirmed);

const ok =
  earlyComplete.status === 409 &&
  printBeforeWb.status === 409 &&
  complete.status === 200 &&
  complete.body.orgatexConfirmed === true &&
  stored2.body.records.length === 1 &&
  printed.status === 200 &&
  printed2.body.ticketId === printed.body.ticketId;

server.close();
if (!ok) {
  console.error('SMOKE FAILED');
  process.exit(1);
}
console.log('SMOKE OK bolt 005');
