import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();

app.listen(config.apiPort, '127.0.0.1', () => {
  console.log(`[api] Dummy OrgaTEX listening on http://127.0.0.1:${config.apiPort}`);
});
