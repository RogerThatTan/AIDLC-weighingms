import { createServer } from 'node:http';
import { createApp } from '../server/app.ts';
import { DummyScaleAdapter } from '../server/adapters/scale/DummyScaleAdapter.ts';

const app = createApp({ scaleAdapter: new DummyScaleAdapter() });
const server = createServer(app);
await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
const { port } = server.address();
const base = `http://127.0.0.1:${port}`;

async function j(path, init) {
  const res = await fetch(base + path, init);
  const body = await res.json();
  return { status: res.status, body };
}

console.log('scales', await j('/api/scales'));
console.log(
  'select 94g',
  await j('/api/scales/select', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ target: 94, unit: 'g' }),
  }),
);
console.log(
  'select 24kg',
  await j('/api/scales/select', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ target: 24, unit: 'kg' }),
  }),
);
console.log(
  'select 3kg',
  await j('/api/scales/select', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ target: 3, unit: 'kg' }),
  }),
);
const range = { min: 93.5, target: 94, max: 94.5, unit: 'g' };
console.log(
  'sim within',
  await j('/api/scales/precision/simulator', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'within', range }),
  }),
);
console.log('weight', await j('/api/scales/precision/weight'));
console.log(
  'sim over',
  await j('/api/scales/precision/simulator', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ mode: 'over', range }),
  }),
);
console.log('weight over', await j('/api/scales/precision/weight'));
console.log('tare', await j('/api/scales/precision/tare', { method: 'POST' }));
console.log('weight after tare', await j('/api/scales/precision/weight'));
console.log('404', await j('/api/scales/nope/weight'));
server.close();
