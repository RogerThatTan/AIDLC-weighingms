import { promises as fs } from 'node:fs';
import { randomUUID } from 'node:crypto';
import type { OrgaTexAdapter } from './OrgaTexAdapter.js';
import type { ConsumptionStore } from '../../storage/consumptionStore.js';
import { config } from '../../config.js';
import type {
  BatchSummary,
  ConsumptionPayload,
  ConsumptionRecord,
  OrgaTexSeedFile,
  Recipe,
} from './types.js';
import {
  OrgaTexNotFoundError,
  OrgaTexUnavailableError,
  OrgaTexWritebackError,
} from './types.js';

export class DummyOrgaTexAdapter implements OrgaTexAdapter {
  private seed: OrgaTexSeedFile | null = null;

  constructor(
    private readonly store: ConsumptionStore,
    private readonly options: {
      seedPath?: string;
      forceWritebackFailure?: boolean;
      forceUnavailable?: boolean;
    } = {},
  ) {}

  private get forceWritebackFailure(): boolean {
    return this.options.forceWritebackFailure ?? config.forceWritebackFailure;
  }

  private get forceUnavailable(): boolean {
    return this.options.forceUnavailable ?? config.forceUnavailable;
  }

  private async loadSeed(): Promise<OrgaTexSeedFile> {
    if (this.seed) return this.seed;
    const seedPath = this.options.seedPath ?? config.seedPath;
    const raw = await fs.readFile(seedPath, 'utf8');
    this.seed = JSON.parse(raw) as OrgaTexSeedFile;
    return this.seed;
  }

  private assertAvailable(): void {
    if (this.forceUnavailable) {
      throw new OrgaTexUnavailableError('Dummy OrgaTEX is unavailable (training flag)');
    }
  }

  async listBatches(): Promise<BatchSummary[]> {
    this.assertAvailable();
    const seed = await this.loadSeed();
    return seed.batches.map(({ forceWritebackFailure: _f, ...rest }) => rest);
  }

  async getBatch(batchId: string): Promise<BatchSummary> {
    this.assertAvailable();
    const seed = await this.loadSeed();
    const batch = seed.batches.find((b) => b.id === batchId);
    if (!batch) {
      throw new OrgaTexNotFoundError(`Batch not found: ${batchId}`);
    }
    const { forceWritebackFailure: _f, ...rest } = batch;
    return rest;
  }

  async getRecipe(batchId: string): Promise<Recipe> {
    this.assertAvailable();
    const seed = await this.loadSeed();
    const recipe = seed.recipes[batchId];
    if (!recipe) {
      throw new OrgaTexNotFoundError(`Recipe not found for batch: ${batchId}`);
    }
    const components = [...recipe.components].sort((a, b) => a.order - b.order);
    return { ...recipe, components };
  }

  async postConsumption(payload: ConsumptionPayload): Promise<ConsumptionRecord> {
    this.assertAvailable();
    const seed = await this.loadSeed();
    const batch = seed.batches.find((b) => b.id === payload.batchId);
    if (!batch) {
      throw new OrgaTexNotFoundError(`Batch not found: ${payload.batchId}`);
    }

    if (this.forceWritebackFailure || batch.forceWritebackFailure) {
      throw new OrgaTexWritebackError(
        `Dummy OrgaTEX write-back failed for batch ${payload.batchId} (training failure)`,
      );
    }

    if (!Array.isArray(payload.components) || payload.components.length === 0) {
      throw new OrgaTexWritebackError('Consumption payload requires at least one component');
    }
    for (const line of payload.components) {
      if (!line || typeof line !== 'object' || !line.componentId || !line.code || line.actualWeight == null || !line.unit) {
        throw new OrgaTexWritebackError(
          'Each consumption line requires componentId, code, actualWeight, and unit',
        );
      }
    }

    if (payload.idempotencyKey) {
      const existing = await this.store.findByIdempotencyKey(payload.idempotencyKey);
      if (existing) return existing;
    }

    const record: ConsumptionRecord = {
      ...payload,
      id: randomUUID(),
      writtenAt: new Date().toISOString(),
    };
    await this.store.append(record);
    return record;
  }
}
