import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { TicketRecord } from '../adapters/printer/types.js';
import { config } from '../config.js';

interface StoreFile {
  tickets: TicketRecord[];
}

export class TicketStore {
  private memory: TicketRecord[] = [];
  private loaded = false;

  constructor(private readonly filePath = config.ticketsPath) {}

  async load(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as StoreFile;
      this.memory = Array.isArray(parsed.tickets) ? parsed.tickets : [];
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code !== 'ENOENT') throw err;
      this.memory = [];
    }
    this.loaded = true;
  }

  async append(record: TicketRecord): Promise<TicketRecord> {
    await this.load();
    this.memory.push(record);
    await this.persist();
    return record;
  }

  async list(): Promise<TicketRecord[]> {
    await this.load();
    return [...this.memory];
  }

  async get(id: string): Promise<TicketRecord | null> {
    await this.load();
    return this.memory.find((t) => t.id === id) ?? null;
  }

  private async persist(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const body: StoreFile = { tickets: this.memory };
    await fs.writeFile(this.filePath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  }
}
