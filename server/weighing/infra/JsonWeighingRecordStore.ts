import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { WeighingRecord } from '../domain/types.js';
import type { WeighingRecordRepository } from '../ports/ports.js';
import { config } from '../../config.js';

interface FileShape {
  records: WeighingRecord[];
}

export class JsonWeighingRecordStore implements WeighingRecordRepository {
  private memory: WeighingRecord[] = [];
  private loaded = false;

  constructor(private readonly filePath = config.weighingRecordsPath) {}

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as FileShape;
      this.memory = Array.isArray(parsed.records) ? parsed.records : [];
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
      this.memory = [];
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const body: FileShape = { records: this.memory };
    await fs.writeFile(this.filePath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  }

  async append(record: WeighingRecord): Promise<void> {
    await this.ensureLoaded();
    this.memory.push(record);
    await this.persist();
  }

  async listForSession(sessionId: string): Promise<WeighingRecord[]> {
    await this.ensureLoaded();
    return this.memory.filter((r) => r.sessionId === sessionId);
  }

  async listAll(): Promise<WeighingRecord[]> {
    await this.ensureLoaded();
    return [...this.memory];
  }
}
