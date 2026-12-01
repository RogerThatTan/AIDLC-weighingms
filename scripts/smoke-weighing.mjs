import { createServer } from 'node:http';
import path from 'node:path';
import os from 'node:os';
import { createApp } from '../server/app.ts';
import { DummyOrgaTexAdapter } from '../server/adapters/orgatex/DummyOrgaTexAdapter.ts';
import { DummyScaleAdapter } from '../server/adapters/scale/DummyScaleAdapter.ts';
import { ConsumptionStore } from '../server/storage/consumptionStore.ts';
import { JsonSessionStore } from '../server/weighing/infra/JsonSessionStore.ts';
import { JsonWeighingRecordStore } from '../server/weighing/infra/JsonWeighingRecordStore.ts';

const tmp = path.join(os.tmpdir(), `wms-${Date.now()}`);
const app = createApp({
  store: new ConsumptionStore(path.join(tmp, 'c.json')),
  adapter: new DummyOrgaTexAdapter(new ConsumptionStore(path.join(tmp, 'c.json'))),
  scaleAdapter: new DummyScaleAdapter(),
  sessionStore: new JsonSessionStore(path.join(tmp, 'sessions.json')),
  weighingRecordStore: new JsonWeighingRecordStore(path.join(tmp, 'records.json')),
});

const server = createServer(app);
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

async function j(p, init) {
  const res = await fetch(base + p, init);
  return { status: res.status, body: await res.json() };
}

const start = await j('/api/sessions', {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ batchId: 'B-24187', operator: 'R. Karim' }),
});
console.log('start', start.status, start.body.progress?.current?.code, start.body.operator);

const sid = start.body.session.sessionId;
const scale = await j(`/api/sessions/${sid}/select-scale`, { method: 'POST' });
console.log('scale', scale.status, scale.body.selection);

await j(`/api/scales/${scale.body.selection.scaleId}/simulator`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({
    mode: 'within',
    range: { min: 1234, target: 1240, max: 1246, unit: 'g' },
  }),
});
const ev = await j(`/api/sessions/${sid}/evaluation`);
console.log('eval within', ev.status, ev.body.evaluation.resultState, ev.body.evaluation.confirmEnabled);

const tareBad = await j(`/api/sessions/${sid}/tare`, { method: 'POST' });
console.log('tare while not empty', tareBad.status, tareBad.body.error);

const confirm = await j(`/api/sessions/${sid}/confirm`, { method: 'POST' });
console.log('confirm', confirm.status, confirm.body.record?.weighingResult, confirm.body.progress?.current?.code);

const reload = await j(`/api/sessions/${sid}`);
console.log('reload progress', reload.body.progress.completed.length, reload.body.operator);

await j(`/api/scales/precision/simulator`, {
  method: 'POST',
  headers: { 'content-type': 'application/json' },
  body: JSON.stringify({ mode: 'over', range: { min: 384, target: 386, max: 388, unit: 'g' } }),
});
await j(`/api/sessions/${sid}/select-scale`, { method: 'POST' });
const over = await j(`/api/sessions/${sid}/evaluation`);
console.log(
  'over',
  over.body.evaluation.resultState,
  over.body.evaluation.confirmEnabled,
  over.body.evaluation.compensationEnabled,
  over.body.evaluation.messages?.[1],
);

server.close();
