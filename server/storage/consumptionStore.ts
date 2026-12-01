import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { ConsumptionRecord } from '../adapters/orgatex/types.js';
import { config } from '../config.js';

interface StoreFile {
  records: ConsumptionRecord[];
}

export class ConsumptionStore {
  private memory: ConsumptionRecord[] = [];
  private loaded = false;

  constructor(private readonly filePath = config.consumptionPath) {}

  async load(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as StoreFile;
      this.memory = Array.isArray(parsed.records) ? parsed.records : [];
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') throw err;
      this.memory = [];
    }
    this.loaded = true;
  }

  async append(record: ConsumptionRecord): Promise<ConsumptionRecord> {
    await this.load();
    this.memory.push(record);
    await this.persist();
    return record;
  }

  async list(): Promise<ConsumptionRecord[]> {
    await this.load();
    return [...this.memory];
  }

  async listForBatch(batchId: string): Promise<ConsumptionRecord[]> {
    await this.load();
    return this.memory.filter((r) => r.batchId === batchId);
  }

  async findByIdempotencyKey(key: string): Promise<ConsumptionRecord | null> {
    await this.load();
    return this.memory.find((r) => r.idempotencyKey === key) ?? null;
  }

  private async persist(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const body: StoreFile = { records: this.memory };
    await fs.writeFile(this.filePath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  }
}
