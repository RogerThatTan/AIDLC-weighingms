import { promises as fs } from 'node:fs';
import path from 'node:path';
import type { WeighingSession } from '../domain/types.js';
import type { SessionRepository } from '../ports/ports.js';
import { config } from '../../config.js';

interface FileShape {
  sessions: WeighingSession[];
}

export class JsonSessionStore implements SessionRepository {
  private memory = new Map<string, WeighingSession>();
  private loaded = false;

  constructor(private readonly filePath = config.sessionsPath) {}

  private async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    try {
      const raw = await fs.readFile(this.filePath, 'utf8');
      const parsed = JSON.parse(raw) as FileShape;
      for (const s of parsed.sessions ?? []) {
        this.memory.set(s.sessionId, normalizeSession(s));
      }
    } catch (err) {
      if ((err as NodeJS.ErrnoException).code !== 'ENOENT') throw err;
    }
    this.loaded = true;
  }

  private async persist(): Promise<void> {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const body: FileShape = { sessions: [...this.memory.values()] };
    await fs.writeFile(this.filePath, `${JSON.stringify(body, null, 2)}\n`, 'utf8');
  }

  async save(session: WeighingSession): Promise<void> {
    await this.ensureLoaded();
    this.memory.set(session.sessionId, session);
    await this.persist();
  }

  async get(sessionId: string): Promise<WeighingSession | null> {
    await this.ensureLoaded();
    const s = this.memory.get(sessionId);
    return s ? normalizeSession(s) : null;
  }

  async list(): Promise<WeighingSession[]> {
    await this.ensureLoaded();
    return [...this.memory.values()].map(normalizeSession);
  }
}

/** Hydrate bolt-004 snapshots missing completion fields (ADR-001/003). */
function normalizeSession(s: WeighingSession): WeighingSession {
  const allDone =
    s.components?.length > 0 && s.components.every((c) => c.progress === 'completed');
  return {
    ...s,
    completionReady: s.completionReady ?? allDone,
    writeBackStatus: s.writeBackStatus ?? 'not_started',
    printStatus: s.printStatus ?? 'not_started',
    consumptionIdempotencyKey: s.consumptionIdempotencyKey ?? s.sessionId,
    consumptionId: s.consumptionId ?? null,
    ticketId: s.ticketId ?? null,
    summary: s.summary ?? null,
    completedAt: s.completedAt ?? null,
    // Legacy: all confirms used to set status=completed before write-back existed
    status:
      s.writeBackStatus === 'succeeded'
        ? 'completed'
        : s.status === 'completed' && (s.writeBackStatus ?? 'not_started') !== 'succeeded'
          ? 'active'
          : s.status,
  };
}
